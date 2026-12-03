import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Timeframe } from '../lib/types';
import { fetchLiveHeadlines, formatRelativeTime, generateMarketBrief, type NewsItem, type NewsSentiment, type NewsTag, type NewsSourceRow } from '../lib/news';

/**
 * Haberler — iki akış:
 *  1) Canlı piyasa manşetleri (CryptoCompare, anahtarsız) — karta dokun → haberin kaynağında tam metni açılır
 *  2) AI Piyasa Bülteni — taranan sembollerin verisinden masabaşı bülteni
 * Akış sayfa kaydırmasıyla uzar; her kart dokunulabilirdir.
 */

type Filter = 'tümü' | NewsTag;
type LiveStatus = 'loading' | 'ok' | 'unavailable';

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

export default function NewsHub({ rows, tf, onOpenSymbol }: { rows: NewsSourceRow[]; tf: Timeframe; onOpenSymbol: (s: string) => void }) {
  const [filter, setFilter] = useState<Filter>('tümü');
  const [live, setLive] = useState<NewsItem[]>([]);
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('loading');

  const loadLive = useCallback(() => {
    let alive = true;
    setLiveStatus('loading');
    fetchLiveHeadlines().then((items) => {
      if (!alive) return;
      setLive(items);
      setLiveStatus(items.length > 0 ? 'ok' : 'unavailable');
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => { const cleanup = loadLive(); return cleanup; }, [loadLive]);

  const brief = useMemo(() => generateMarketBrief(rows, tf), [rows, tf]);

  const applyFilter = (items: NewsItem[]) => (filter === 'tümü' ? items : items.filter((i) => i.tag === filter));
  const filteredLive = applyFilter(live);
  const filteredBrief = applyFilter(brief);

  return (
    <div className="news-hub">
      <h1 className="page-title">Piyasa Haberleri</h1>
      <p className="page-hint">Kaydırarak tüm haberleri okuyun. Bir habere <strong>dokunun</strong> → haberi yapan sitenin tam metni açılır. Sembol etiketlerine dokunun → o birime ait grafik, 5/5 puanı ve AI yorumunu görün.</p>

      <div className="tf-row" role="tablist" aria-label="Varlık sınıfı filtresi">
        {(['tümü', 'Kripto', 'Forex', 'Hisse', 'Emtia', 'Endeks', 'Genel'] as Filter[]).map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'chip active' : 'chip'} onClick={() => setFilter(f)}>
            {f === 'tümü' ? 'Tümü' : f}
          </button>
        ))}
      </div>

      {/* Canlı manşetler */}
      <div className="news-section-head">
        <h2><span className="live-dot" aria-hidden="true" /> Canlı Manşetler</h2>
        <button className="chip" onClick={loadLive} aria-label="Haberleri yenile">↻ Yenile</button>
      </div>

      {liveStatus === 'loading' && (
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

      {liveStatus === 'unavailable' && (
        <div className="news-fallback">
          <strong>Canlı manşet servisine şu an ulaşılamadı.</strong>
          <span>Bağlantı düzelince burası kendiliğinden dolar. AI bülteni tamamen çalışıyor — taranan canlı verilerinizden üretilir.</span>
        </div>
      )}

      {liveStatus === 'ok' && filteredLive.length === 0 && <p className="muted">Bu filtrede manşet yok — “Tümü”nü deneyin.</p>}
      <div className="news-list">
        {filteredLive.map((item) => <NewsCard key={item.id} item={item} onOpenSymbol={onOpenSymbol} />)}
      </div>

      {/* AI bülten */}
      <div className="news-section-head" style={{ marginTop: 22 }}>
        <h2>AI Piyasa Bülteni</h2>
        <span className="muted small">Taranan veriden üretilir • {tf} vade</span>
      </div>
      {filteredBrief.length === 0 && <p className="muted">Bu filtrede bülten kalemi yok — “Tümü”nü deneyin.</p>}
      <div className="news-list">
        {filteredBrief.map((item) => <NewsCard key={item.id} item={item} onOpenSymbol={onOpenSymbol} />)}
      </div>

      <p className="disclaimer" style={{ marginTop: 18 }}>Haberler yatırım tavsiyesi değildir; bülten yalnızca teknik veriden üretilir ve gecikmeli olabilir.</p>
    </div>
  );
}
