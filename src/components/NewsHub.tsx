import { useEffect, useMemo, useState } from 'react';
import type { Timeframe } from '../lib/types';
import { fetchLiveHeadlines, formatRelativeTime, generateMarketBrief, type NewsItem, type NewsSentiment, type NewsTag, type NewsSourceRow } from '../lib/news';

/**
 * 📰 Haberler sekmesi — iki akış:
 *  1) Canlı piyasa manşetleri (CryptoCompare, anahtarsız; erişilemezse bülten devrede kalır)
 *  2) AI Piyasa Bülteni — taranan 32 sembolün verisinden üretilen masabaşı bülteni
 */

type Filter = 'tümü' | NewsTag;
type LiveStatus = 'loading' | 'ok' | 'unavailable';

function sentimentPill(s: NewsSentiment) {
  if (s === 'positive') return { label: '▲ Pozitif', color: '#34d399' };
  if (s === 'negative') return { label: '▼ Negatif', color: '#fb7185' };
  return { label: '● Nötr', color: '#9aa7bd' };
}

function NewsCard({ item, onOpenSymbol }: { item: NewsItem; onOpenSymbol: (s: string) => void }) {
  const sent = sentimentPill(item.sentiment);
  return (
    <article className="news-card fade-up">
      <div className="news-meta">
        <span className="news-source">{item.source}</span>
        <span className="news-dot">•</span>
        <span>{formatRelativeTime(item.time)}</span>
        <span className="news-tag">{item.tag}</span>
        <span className="news-sentiment" style={{ color: sent.color }}>{sent.label}</span>
      </div>
      <h3 className="news-title">
        {'url' in item && item.url
          ? <a href={item.url as string} target="_blank" rel="noreferrer">{item.title} <span className="news-ext">↗</span></a>
          : item.title}
      </h3>
      {item.summary && <p className="news-summary">{item.summary}</p>}
      {item.symbols.length > 0 && (
        <div className="news-symbols">
          {item.symbols.map((s) => (
            <button key={s} className="news-chip" onClick={() => onOpenSymbol(s)}>{s} <span aria-hidden>→</span></button>
          ))}
        </div>
      )}
    </article>
  );
}

export default function NewsHub({ rows, tf, onOpenSymbol }: { rows: NewsSourceRow[]; tf: Timeframe; onOpenSymbol: (s: string) => void }) {
  const [filter, setFilter] = useState<Filter>('tümü');
  const [live, setLive] = useState<NewsItem[]>([]);
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('loading');

  useEffect(() => {
    let alive = true;
    setLiveStatus('loading');
    fetchLiveHeadlines().then((items) => {
      if (!alive) return;
      setLive(items);
      setLiveStatus(items.length > 0 ? 'ok' : 'unavailable');
    });
    return () => { alive = false; };
  }, []);

  const brief = useMemo(() => generateMarketBrief(rows, tf), [rows, tf]);

  const applyFilter = (items: NewsItem[]) => (filter === 'tümü' ? items : items.filter((i) => i.tag === filter));
  const filteredLive = applyFilter(live);
  const filteredBrief = applyFilter(brief);

  return (
    <div className="news-hub">
      <h1 className="page-title">📰 Piyasa Haberleri</h1>
      <p className="page-hint">Kripto, hisse, forex ve emtiada neler oluyor? Yukarıda canlı manşetler, aşağıda AI’nın taranan veriden ürettiği bülten var. Bir sembole dokun → grafiğini, 5/5 puanını ve AI yorumunu gör.</p>

      <div className="tf-row" role="tablist" aria-label="Varlık sınıfı filtresi">
        {(['tümü', 'Kripto', 'Forex', 'Hisse', 'Emtia', 'Genel'] as Filter[]).map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'chip active' : 'chip'} onClick={() => setFilter(f)}>
            {f === 'tümü' ? 'Tümü' : f}
          </button>
        ))}
      </div>

      {/* 🔴 Canlı manşetler */}
      <div className="news-section-head">
        <h2><span className="live-dot" aria-hidden="true" /> Canlı Piyasa Manşetleri</h2>
        <span className="muted small">Kaynak: CryptoCompare</span>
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
          <span>Bağlantı düzelince burası kendiliğinden dolar. Bu arada AI bülteni tamamen çalışıyor — taranan canlı verilerinizden üretilir.</span>
        </div>
      )}

      {liveStatus === 'ok' && filteredLive.length === 0 && <p className="muted">Bu filtrede manşet yok — “Tümü”nü deneyin.</p>}
      <div className="news-list">
        {filteredLive.map((item) => <NewsCard key={item.id} item={item} onOpenSymbol={onOpenSymbol} />)}
      </div>

      {/* 🤖 AI bülten */}
      <div className="news-section-head" style={{ marginTop: 22 }}>
        <h2>🤖 AI Piyasa Bülteni</h2>
        <span className="muted small">Taranan 32 sembolün verisinden üretilir • {tf} vade</span>
      </div>
      {filteredBrief.length === 0 && <p className="muted">Bu filtrede bülten kalemi yok — “Tümü”nü deneyin.</p>}
      <div className="news-list">
        {filteredBrief.map((item) => <NewsCard key={item.id} item={item} onOpenSymbol={onOpenSymbol} />)}
      </div>

      <p className="disclaimer" style={{ marginTop: 18 }}>Haberler yatırım tavsiyesi değildir; bülten yalnızca teknik veriden üretilir ve gecikmeli olabilir.</p>
    </div>
  );
}
