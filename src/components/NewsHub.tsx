import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Timeframe } from '../lib/types';
import { fetchLiveHeadlines, formatRelativeTime, generateMarketBrief, type NewsItem, type NewsSentiment, type NewsTag, type NewsSourceRow } from '../lib/news';

/**
 * Haberler — Canlı kaynak manşetleri öncelikli + StockAI Teknik Bülten:
 *  1) Canlı piyasa manşetleri (Reuters, Bloomberg, CNBC, MarketWatch, Yahoo Finance, BBC Business, Bloomberg HT, CoinDesk, CryptoCompare)
 *     Her zaman en üstte gösterilir — yapay bülten zaman damgalarının arkasında kaybolmaz.
 *  2) StockAI Bülten — taranan sembollerin verisinden masabaşı teknik bülteni.
 */

type Filter = 'tümü' | NewsTag;
type SourceMode = 'tümü' | 'kaynak' | 'bülten';

function sentimentPill(s: NewsSentiment) {
  if (s === 'positive') return { label: '▲ Pozitif', color: '#0f7a4d' };
  if (s === 'negative') return { label: '▼ Negatif', color: '#b4233a' };
  return { label: '● Nötr', color: '#5f6f87' };
}

export function NewsCard({ item, onOpenSymbol }: { item: NewsItem; onOpenSymbol: (s: string) => void }) {
  const sent = sentimentPill(item.sentiment);
  const url = ('url' in item && typeof (item as { url?: unknown }).url === 'string') ? (item as unknown as { url: string }).url : undefined;

  const inner = (
    <>
      <div className="news-meta">
        <span className="news-source">{item.source}</span>
        <span className="news-dot">•</span>
        <span>{formatRelativeTime(item.time)}</span>
        <span className="news-tag">{item.tag}</span>
        <span className="news-sentiment" style={{ color: sent.color }}>{sent.label}</span>
      </div>
      <h3 className="news-title">{item.title}{url && <span className="news-ext"> ↗</span>}</h3>
      {item.summary && <p className="news-summary">{item.summary}</p>}
      <div className="news-foot">
        {item.symbols.length > 0 && (
          <div className="news-symbols">
            {item.symbols.map((s) => (
              <button key={s} className="news-chip" onClick={(e) => { e.stopPropagation(); e.preventDefault(); onOpenSymbol(s); }}>{s} →</button>
            ))}
          </div>
        )}
        {url && <span className="news-cta">Haberin devamını {item.source} sitesinde oku →</span>}
      </div>
    </>
  );

  if (url) {
    return (
      <a className="news-card fade-up news-card-link" href={url} target="_blank" rel="noopener noreferrer" aria-label={`${item.title} — ${item.source} sitesinde tam metin`}>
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
}: {
  rows: NewsSourceRow[];
  tf: Timeframe;
  onOpenSymbol: (s: string) => void;
  initialLive?: NewsItem[];
  onLiveLoaded?: (items: NewsItem[]) => void;
}) {
  const [filter, setFilter] = useState<Filter>('tümü');
  const [sourceMode, setSourceMode] = useState<SourceMode>('tümü');
  const [selectedSource, setSelectedSource] = useState<string>('tümü');
  const [live, setLive] = useState<NewsItem[]>(initialLive);
  const [liveLoaded, setLiveLoaded] = useState(initialLive.length > 0);
  const [refreshing, setRefreshing] = useState(false);

  const loadLive = useCallback((force = false) => {
    let alive = true;
    if (force) setRefreshing(true);
    fetchLiveHeadlines(6, 45, 12000, force).then((items) => {
      if (!alive) return;
      setLive(items);
      setLiveLoaded(true);
      setRefreshing(false);
      onLiveLoaded?.(items);
    });
    return () => { alive = false; };
  }, [onLiveLoaded]);

  useEffect(() => { const cleanup = loadLive(false); return cleanup; }, [loadLive]);

  const brief = useMemo(() => generateMarketBrief(rows, tf), [rows, tf]);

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
  const showBrief = sourceMode === 'tümü' || sourceMode === 'bülten';

  return (
    <div className="news-hub">
      <h1 className="page-title">Piyasa Haberleri</h1>
      <p className="page-hint">
        Canlı finans manşetleri (Reuters, Bloomberg, CNBC, MarketWatch, Yahoo Finance, BBC Business, Bloomberg HT, CoinDesk, CryptoCompare) en üstte yer alır; altında StockAI teknik bülteni bulunur. Karta dokunarak orijinal kaynakta tam haberi okuyabilirsiniz.
      </p>
      <p className="muted small" style={{ marginTop: 8 }}>
        Takip edilen kaynaklar: <strong>Reuters · Bloomberg · CNBC · MarketWatch · Yahoo Finance · BBC Business · Bloomberg HT · CoinDesk · CryptoCompare</strong>.{' '}
        {liveLoaded && live.length > 0 && (
          <span style={{ color: '#0f7a4d', fontWeight: 600 }}> {live.length} canlı kaynak haberi yüklendi ({availableSources.length} farklı kaynak).</span>
        )}
        {liveLoaded && live.length === 0 && (
          <span style={{ color: '#b4233a' }}> Canlı manşetlere şu an ulaşılamıyor — StockAI Bülten kalemleri gösteriliyor.</span>
        )}
      </p>

      <div className="tf-row" role="tablist" aria-label="Kaynak türü filtresi">
        <button role="tab" aria-selected={sourceMode === 'tümü'} className={sourceMode === 'tümü' ? 'chip active' : 'chip'} onClick={() => setSourceMode('tümü')}>
          Tümü ({live.length + brief.length})
        </button>
        <button role="tab" aria-selected={sourceMode === 'kaynak'} className={sourceMode === 'kaynak' ? 'chip active' : 'chip'} onClick={() => setSourceMode('kaynak')}>
          Kaynak Haberleri ({live.length})
        </button>
        <button role="tab" aria-selected={sourceMode === 'bülten'} className={sourceMode === 'bülten' ? 'chip active' : 'chip'} onClick={() => setSourceMode('bülten')}>
          StockAI Bülten ({brief.length})
        </button>
      </div>

      <div className="tf-row" role="tablist" aria-label="Varlık sınıfı filtresi">
        {(['tümü', 'Kripto', 'Forex', 'Hisse', 'Emtia', 'Endeks', 'Genel'] as Filter[]).map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'chip active' : 'chip'} onClick={() => setFilter(f)}>
            {f === 'tümü' ? 'Tüm Kategoriler' : f}
          </button>
        ))}
      </div>

      {showLive && availableSources.length > 1 && (
        <div className="tf-row" aria-label="Haber kaynağı filtresi">
          <button className={selectedSource === 'tümü' ? 'chip active' : 'chip'} onClick={() => setSelectedSource('tümü')}>
            Tüm Kaynaklar
          </button>
          {availableSources.map(([src, cnt]) => (
            <button key={src} className={selectedSource === src ? 'chip active' : 'chip'} onClick={() => setSelectedSource(src)}>
              {src} ({cnt})
            </button>
          ))}
        </div>
      )}

      {showLive && (
        <>
          <div className="news-section-head">
            <h2><span className="live-dot" aria-hidden="true" /> Kaynaklardan Canlı Manşetler <small className="muted" style={{ fontWeight: 500, marginLeft: 6 }}>({filteredLive.length})</small></h2>
            <button className="chip" onClick={() => loadLive(true)} disabled={refreshing} aria-label="Haberleri yenile">
              {refreshing ? 'Yükleniyor…' : '↻ Yenile'}
            </button>
          </div>

          {!liveLoaded && (
            <div className="news-list" aria-busy="true" aria-label="Haberler yükleniyor">
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton skeleton-line w-40" />
                  <div className="skeleton skeleton-line w-90" />
                  <div className="skeleton skeleton-line w-70" />
                </div>
              ))}
            </div>
          )}

          {liveLoaded && filteredLive.length === 0 && (
            <p className="muted">Bu filtrede kaynak haberi yok — farklı bir kaynak veya “Tüm Kategoriler” seçin.</p>
          )}
          <div className="news-list">
            {filteredLive.map((item) => <NewsCard key={item.id} item={item} onOpenSymbol={onOpenSymbol} />)}
          </div>
        </>
      )}

      {showBrief && (
        <>
          <div className="news-section-head" style={{ marginTop: 22 }}>
            <h2>StockAI Teknik Bülten <small className="muted" style={{ fontWeight: 500, marginLeft: 6 }}>({filteredBrief.length})</small></h2>
            {!showLive && (
              <button className="chip" onClick={() => loadLive(true)} disabled={refreshing} aria-label="Haberleri yenile">
                {refreshing ? 'Yükleniyor…' : '↻ Yenile'}
              </button>
            )}
          </div>
          {filteredBrief.length === 0 && <p className="muted">Bu filtrede teknik bülten kalemi yok.</p>}
          <div className="news-list">
            {filteredBrief.map((item) => <NewsCard key={item.id} item={item} onOpenSymbol={onOpenSymbol} />)}
          </div>
        </>
      )}

      <p className="disclaimer" style={{ marginTop: 18 }}>Haberler yatırım tavsiyesi değildir; bülten yalnızca teknik veriden üretilir ve gecikmeli olabilir.</p>
    </div>
  );
}
