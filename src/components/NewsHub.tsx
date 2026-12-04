import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Timeframe } from '../lib/types';
import {
  fetchLiveHeadlines,
  formatRelativeTime,
  generateMarketBrief,
  translateNewsItems,
  type NewsItem,
  type NewsSentiment,
  type NewsTag,
  type NewsSourceRow,
} from '../lib/news';
import { formatCalendarDay, getUpcomingCalendar, type CalendarRegion, type EconomicEvent } from '../lib/calendar';
import { translateTexts, type UiDict } from '../lib/i18n';

type Filter = 'tümü' | NewsTag;
type SourceMode = 'tümü' | 'kaynak' | 'takvim' | 'bülten';

function sentimentPill(s: NewsSentiment) {
  if (s === 'positive') return { label: '▲', color: 'var(--up)' };
  if (s === 'negative') return { label: '▼', color: 'var(--down)' };
  return { label: '●', color: 'var(--muted)' };
}

export function NewsCard({
  item,
  onOpenSymbol,
  lang = 'tr',
  dict,
}: {
  item: NewsItem;
  onOpenSymbol: (s: string) => void;
  lang?: string;
  dict?: UiDict;
}) {
  const [showOrig, setShowOrig] = useState(false);
  const sent = sentimentPill(item.sentiment);
  const url = ('url' in item && typeof (item as { url?: unknown }).url === 'string') ? (item as unknown as { url: string }).url : undefined;
  const isTranslated = Boolean(item.translatedTo && item.originalTitle && item.originalTitle !== item.title);

  const displayTitle = showOrig && item.originalTitle ? item.originalTitle : item.title;
  const displaySummary = showOrig && item.originalSummary ? item.originalSummary : item.summary;

  const inner = (
    <>
      <div className="news-meta">
        <span className="news-source">{item.source}</span>
        <span className="news-dot">•</span>
        <span>{formatRelativeTime(item.time, lang)}</span>
        {isTranslated && (
          <button
            type="button"
            className="news-tr-badge"
            onClick={(e) => { e.stopPropagation(); e.preventDefault(); setShowOrig((v) => !v); }}
            title={showOrig ? (dict?.showTranslated ?? 'Çeviriyi gör') : (dict?.showOriginal ?? 'Orijinali gör')}
          >
            🌐 {showOrig ? 'ORIG' : item.translatedTo?.toUpperCase()}
          </button>
        )}
        <span className="news-tag">{item.tag}</span>
        <span className="news-sentiment" style={{ color: sent.color }}>{sent.label}</span>
      </div>
      <h3 className="news-title">{displayTitle}{url && <span className="news-ext"> ↗</span>}</h3>
      {displaySummary && <p className="news-summary">{displaySummary}</p>}
      <div className="news-foot">
        {item.symbols.length > 0 && (
          <div className="news-symbols">
            {item.symbols.map((s) => (
              <button key={s} className="news-chip" onClick={(e) => { e.stopPropagation(); e.preventDefault(); onOpenSymbol(s); }}>{s} →</button>
            ))}
          </div>
        )}
        {url && <span className="news-cta">{dict?.readMoreAt ?? `${item.source} →`}</span>}
      </div>
    </>
  );

  if (url) {
    return (
      <a className="news-card fade-up news-card-link" href={url} target="_blank" rel="noopener noreferrer" aria-label={`${displayTitle} — ${item.source}`}>
        {inner}
      </a>
    );
  }
  return <article className="news-card fade-up">{inner}</article>;
}

export default function NewsHub({
  rows,
  tf,
  onOpenSymbol,
  initialLive = [],
  onLiveLoaded,
  lang,
  dict,
}: {
  rows: NewsSourceRow[];
  tf: Timeframe;
  onOpenSymbol: (s: string) => void;
  initialLive?: NewsItem[];
  onLiveLoaded?: (items: NewsItem[]) => void;
  lang: string;
  dict: UiDict;
}) {
  const [filter, setFilter] = useState<Filter>('tümü');
  const [sourceMode, setSourceMode] = useState<SourceMode>('tümü');
  const [selectedSource, setSelectedSource] = useState<string>('tümü');
  const [calRegion, setCalRegion] = useState<CalendarRegion>('ALL');
  const [calHighOnly, setCalHighOnly] = useState(false);
  const [live, setLive] = useState<NewsItem[]>(initialLive);
  const [liveLoaded, setLiveLoaded] = useState(initialLive.length > 0);
  const [refreshing, setRefreshing] = useState(false);
  const [translating, setTranslating] = useState(false);

  const loadLive = useCallback((force = false) => {
    let alive = true;
    if (force) setRefreshing(true);
    fetchLiveHeadlines(6, 45, 12000, force).then(async (items) => {
      if (!alive) return;
      setLive(items);
      setLiveLoaded(true);
      setRefreshing(false);
      onLiveLoaded?.(items);
      if (items.length > 0) {
        setTranslating(true);
        const trItems = await translateNewsItems(items, lang);
        if (alive) {
          setLive(trItems);
          setTranslating(false);
          onLiveLoaded?.(trItems);
        }
      }
    });
    return () => { alive = false; };
  }, [onLiveLoaded, lang]);

  useEffect(() => { const cleanup = loadLive(false); return cleanup; }, [loadLive]);

  // Dil değişirse mevcut canlı haberleri anında yeni dile çevir
  useEffect(() => {
    if (!live.length) return;
    let alive = true;
    setTranslating(true);
    translateNewsItems(live, lang).then((trItems) => {
      if (alive) {
        setLive(trItems);
        setTranslating(false);
        onLiveLoaded?.(trItems);
      }
    });
    return () => { alive = false; };
  }, [lang]);

  const rawBrief = useMemo(() => generateMarketBrief(rows, tf), [rows, tf]);
  const [brief, setBrief] = useState<NewsItem[]>(rawBrief);
  useEffect(() => {
    if (lang === 'tr') { setBrief(rawBrief); return; }
    let alive = true;
    translateNewsItems(rawBrief, lang).then((tr) => { if (alive) setBrief(tr); });
    return () => { alive = false; };
  }, [rawBrief, lang]);

  const rawCalendar = useMemo(() => getUpcomingCalendar(), []);
  const [calendar, setCalendar] = useState<EconomicEvent[]>(rawCalendar);
  useEffect(() => {
    if (lang === 'tr') { setCalendar(rawCalendar); return; }
    let alive = true;
    const flat = rawCalendar.flatMap((c) => [c.countryLabel, c.title, c.note, c.forecast, c.previous]);
    translateTexts(flat, lang).then((tr) => {
      if (!alive) return;
      setCalendar(rawCalendar.map((c, idx) => {
        const base = idx * 5;
        return {
          ...c,
          countryLabel: tr[base] || c.countryLabel,
          title: tr[base + 1] || c.title,
          note: tr[base + 2] || c.note,
          forecast: tr[base + 3] || c.forecast,
          previous: tr[base + 4] || c.previous,
        };
      }));
    });
    return () => { alive = false; };
  }, [rawCalendar, lang]);

  const filteredCalendar = useMemo(
    () => calendar.filter((ev) => (calRegion === 'ALL' || ev.region === calRegion) && (!calHighOnly || ev.impact === 'high')),
    [calendar, calRegion, calHighOnly]
  );

  const availableSources = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of live) {
      counts.set(item.source, (counts.get(item.source) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [live]);

  const applyFilter = (items: NewsItem[], isLiveList = false) =>
    items.filter((i) => {
      if (filter !== 'tümü' && i.tag !== filter) return false;
      if (isLiveList && selectedSource !== 'tümü' && i.source !== selectedSource) return false;
      return true;
    });

  const filteredLive = applyFilter(live, true);
  const filteredBrief = applyFilter(brief, false);
  const showLive = sourceMode === 'tümü' || sourceMode === 'kaynak';
  const showCalendar = sourceMode === 'takvim';
  const showBrief = sourceMode === 'tümü' || sourceMode === 'bülten';

  return (
    <div className="news-hub">
      <h1 className="page-title">{dict.newsTitle}</h1>
      <p className="page-hint">{dict.newsHint}</p>

      <div className="segmented-tabs" role="tablist" aria-label={dict.newsTitle}>
        <button role="tab" aria-selected={sourceMode === 'tümü'} className={sourceMode === 'tümü' ? 'seg-btn active' : 'seg-btn'} onClick={() => setSourceMode('tümü')}>
          {dict.newsTabAll}
        </button>
        <button role="tab" aria-selected={sourceMode === 'kaynak'} className={sourceMode === 'kaynak' ? 'seg-btn active' : 'seg-btn'} onClick={() => setSourceMode('kaynak')}>
          {dict.newsTabLive} ({live.length})
        </button>
        <button role="tab" aria-selected={sourceMode === 'takvim'} className={sourceMode === 'takvim' ? 'seg-btn active' : 'seg-btn'} onClick={() => setSourceMode('takvim')}>
          {dict.newsTabCal} ({calendar.length})
        </button>
        <button role="tab" aria-selected={sourceMode === 'bülten'} className={sourceMode === 'bülten' ? 'seg-btn active' : 'seg-btn'} onClick={() => setSourceMode('bülten')}>
          {dict.newsTabBrief} ({brief.length})
        </button>
      </div>

      {!showCalendar && (
        <>
          <div className="tf-row chip-scroll" role="tablist" aria-label={dict.allCategories}>
            {(['tümü', 'Kripto', 'Forex', 'Hisse', 'Emtia', 'Endeks', 'Genel'] as Filter[]).map((f) => (
              <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'chip active' : 'chip'} onClick={() => setFilter(f)}>
                {f === 'tümü' ? dict.allCategories : f}
              </button>
            ))}
          </div>

          {showLive && availableSources.length > 1 && (
            <div className="tf-row chip-scroll" aria-label={dict.allSources}>
              <button className={selectedSource === 'tümü' ? 'chip active' : 'chip'} onClick={() => setSelectedSource('tümü')}>
                {dict.allSources}
              </button>
              {availableSources.map(([src, cnt]) => (
                <button key={src} className={selectedSource === src ? 'chip active' : 'chip'} onClick={() => setSelectedSource(src)}>
                  {src} ({cnt})
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {showCalendar && (
        <section aria-label={dict.newsTabCal}>
          <div className="tf-row chip-scroll" style={{ marginTop: 10 }}>
            {([
              ['ALL', dict.all],
              ['TR', 'TR'],
              ['US', 'US'],
              ['EU', 'EU'],
              ['UK', 'UK'],
              ['JP', 'JP'],
            ] as [CalendarRegion, string][]).map(([code, lbl]) => (
              <button key={code} className={calRegion === code ? 'chip active' : 'chip'} onClick={() => setCalRegion(code)}>
                {lbl}
              </button>
            ))}
            <button className={calHighOnly ? 'chip active' : 'chip'} onClick={() => setCalHighOnly((v) => !v)}>
              {dict.highImpactOnly}
            </button>
          </div>
          <div className="cal-list">
            {filteredCalendar.map((ev) => (
              <article key={ev.id} className="cal-card fade-up">
                <div className="cal-head">
                  <div className="cal-date">
                    <span className="cal-region">{ev.region}</span>
                    <strong>{formatCalendarDay(ev.dateISO)}</strong>
                    <span className="mono muted small">{ev.timeTR} TSİ</span>
                  </div>
                  <span className={`cal-impact ${ev.impact}`}>
                    {ev.impact === 'high' ? `● ${dict.highImpact}` : `◐ ${dict.mediumImpact}`}
                  </span>
                </div>
                <h3 className="cal-title">{ev.countryLabel} — {ev.title}</h3>
                <p className="muted small" style={{ margin: 0, lineHeight: 1.5 }}>{ev.note}</p>
                <div className="cal-meta">
                  <span>{dict.forecast}: <strong className="mono">{ev.forecast}</strong></span>
                  <span>{dict.previous}: <strong className="mono">{ev.previous}</strong></span>
                </div>
                <div className="news-symbols">
                  {ev.relatedSymbols.map((s) => (
                    <button key={s} className="news-chip" onClick={() => onOpenSymbol(s)}>{s} →</button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {showLive && (
        <>
          <div className="news-section-head">
            <h2>
              <span className="live-dot" aria-hidden="true" /> {dict.liveHeadlines}
              <small className="muted" style={{ fontWeight: 500, marginLeft: 6 }}>({filteredLive.length})</small>
            </h2>
            <button className="chip" onClick={() => loadLive(true)} disabled={refreshing} aria-label={dict.refresh}>
              {refreshing ? dict.loading : dict.refresh}
            </button>
          </div>

          {translating && (
            <p className="muted small" style={{ margin: '0 0 8px' }}>🌐 {dict.translatingNews}</p>
          )}

          {!liveLoaded && (
            <div className="news-list" aria-busy="true" aria-label={dict.loading}>
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton skeleton-line w-40" />
                  <div className="skeleton skeleton-line w-90" />
                  <div className="skeleton skeleton-line w-70" />
                </div>
              ))}
            </div>
          )}

          <div className="news-list">
            {filteredLive.map((item) => <NewsCard key={item.id} item={item} onOpenSymbol={onOpenSymbol} lang={lang} dict={dict} />)}
          </div>
        </>
      )}

      {showBrief && (
        <>
          <div className="news-section-head" style={{ marginTop: 22 }}>
            <h2>{dict.techBrief} <small className="muted" style={{ fontWeight: 500, marginLeft: 6 }}>({filteredBrief.length})</small></h2>
            {!showLive && (
              <button className="chip" onClick={() => loadLive(true)} disabled={refreshing} aria-label={dict.refresh}>
                {refreshing ? dict.loading : dict.refresh}
              </button>
            )}
          </div>
          <div className="news-list">
            {filteredBrief.map((item) => <NewsCard key={item.id} item={item} onOpenSymbol={onOpenSymbol} lang={lang} dict={dict} />)}
          </div>
        </>
      )}

      <p className="disclaimer" style={{ marginTop: 18 }}>{dict.disclaimerText}</p>
    </div>
  );
}
