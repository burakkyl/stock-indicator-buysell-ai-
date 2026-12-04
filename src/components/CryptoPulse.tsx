import { useCallback, useEffect, useState } from 'react';
import { fmtPrice } from '../lib/data';

/**
 * Kripto Nabzı — Binance'ten canlı veri, 60 saniyede bir otomatik yenilenir.
 *  • Hızlı Çıkanlar / Hızlı Düşenler : 24sa ticker (kaldıraçlı tokenler hariç, en az 2 Mn USDT hacim)
 *                                        Sadece uygulamada grafiği açılabilen coinler listelenir (klines kontrolü).
 *  • Yeni Girenler                    : Binance duyuruları — harici bağlantı, açıkça işaretlenir.
 * Not: Binance duyuru ucu yanıt vermezse dürüst bir hata mesajı gösterilir (uydurma liste yok).
 */

type PulseTab = 'gainers' | 'fallers' | 'new';

interface TickerRow { symbol: string; lastPrice: string; priceChangePercent: string; quoteVolume: string }
interface PulseRow { symbol: string; price: number; changePct: number; quoteVol: number }
interface ListingItem { id: string; title: string; date: number | null; code: string | null }

const EXCLUDE = /(UP|DOWN|BULL|BEAR)USDT$/; // kaldıraçlı tokenler
const MIN_QUOTE_VOL = 2_000_000; // ölü coinleri ele — en az 2 Mn USDT 24s hacim
const MIN_KLINES = 30;           // grafik açılabilmesi için minimum mum sayısı
const CHARTABLE_TTL = 5 * 60 * 1000; // chartabilirlik önbelleği (5 dk)

const chartableCache = new Map<string, { ok: boolean; at: number }>();

async function isChartable(symbol: string): Promise<boolean> {
  const at = Date.now();
  const hit = chartableCache.get(symbol);
  if (hit && at - hit.at < CHARTABLE_TTL) return hit.ok;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=1h&limit=100`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) { chartableCache.set(symbol, { ok: false, at }); return false; }
    const rows = await res.json();
    const ok = Array.isArray(rows) && rows.length >= MIN_KLINES;
    chartableCache.set(symbol, { ok, at });
    return ok;
  } catch {
    chartableCache.set(symbol, { ok: false, at });
    return false;
  }
}

function parseTickers(all: TickerRow[]): PulseRow[] {
  return all
    .filter((r) => r.symbol.endsWith('USDT') && !EXCLUDE.test(r.symbol))
    .map((r) => ({
      symbol: r.symbol,
      price: parseFloat(r.lastPrice),
      changePct: parseFloat(r.priceChangePercent),
      quoteVol: parseFloat(r.quoteVolume),
    }))
    .filter((r) => Number.isFinite(r.price) && Number.isFinite(r.changePct) && r.quoteVol >= MIN_QUOTE_VOL)
    .sort((a, b) => b.changePct - a.changePct); // büyükten küçüğe değişime göre
}

/** Adaylardan sırayla grafiklenebilen ilk `max` kadarını döndür (sıralı kalır). */
async function pickChartable(cands: PulseRow[], max: number): Promise<PulseRow[]> {
  const out: PulseRow[] = [];
  const checked = await Promise.all(cands.map(async (r) => ({ r, ok: await isChartable(r.symbol) })));
  for (const { r, ok } of checked) {
    if (ok) { out.push(r); if (out.length >= max) break; }
  }
  return out;
}

/** Duyuru JSON'u içindeki "title + tarih" kayıtlarını yapısı ne olursa olsun bul */
function findAnnouncementObjects(node: unknown, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const item of node) findAnnouncementObjects(item, out);
    return out;
  }
  const o = node as Record<string, unknown>;
  const hasTitle = typeof o.title === 'string' && (o.title as string).length > 8;
  const hasDate = ['releaseDate', 'publishDate', 'releaseTime', 'displayDate', 'created', 'publishedAt']
    .some((k) => o[k] !== undefined && o[k] !== null);
  if (hasTitle && hasDate) out.push(o);
  for (const v of Object.values(o)) findAnnouncementObjects(v, out);
  return out;
}

function parseListings(json: unknown): ListingItem[] {
  const objs = findAnnouncementObjects(json);
  const seen = new Set<string>();
  const out: ListingItem[] = [];
  for (const o of objs) {
    const title = String(o.title).trim();
    if (!/list/i.test(title)) continue; // yalnızca listeleme duyuruları
    const rawDate = o.releaseDate ?? o.publishDate ?? o.releaseTime ?? o.displayDate ?? o.created ?? o.publishedAt;
    let date: number | null = null;
    const n = Number(rawDate);
    if (Number.isFinite(n) && n > 0) date = n < 1e12 ? n * 1000 : n;
    else { const d = Date.parse(String(rawDate)); if (!Number.isNaN(d)) date = d; }
    if (seen.has(title)) continue;
    seen.add(title);
    out.push({ id: title, title, date, code: typeof o.code === 'string' ? o.code : null });
  }
  return out.slice(0, 8);
}

function fmtQuoteVol(v: number): string {
  if (v >= 1e9) return `${(v / 1e9).toFixed(2)} Mr USDT`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)} Mn USDT`;
  return `${Math.round(v / 1e3)} B USDT`;
}

function fmtPct(v: number): string {
  return `%${Math.abs(v).toFixed(2)}`;
}

function fmtDate(ms: number | null): string {
  if (!ms) return 'Yakında';
  return new Date(ms).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
}

function pairName(symbol: string): string {
  return symbol.replace(/USDT$/, '/USDT');
}

export default function CryptoPulse({ onOpenSymbol }: { onOpenSymbol?: (symbol: string) => void }) {
  const [tab, setTab] = useState<PulseTab>('gainers');
  const [gainers, setGainers] = useState<PulseRow[] | null>(null);
  const [fallers, setFallers] = useState<PulseRow[] | null>(null);
  const [listings, setListings] = useState<ListingItem[] | null>(null);
  const [listingsFailed, setListingsFailed] = useState(false);
  const [tickerFailed, setTickerFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const loadTickers = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await fetch('https://api.binance.com/api/v3/ticker/24hr');
      if (!res.ok) throw new Error('ticker');
      const all: TickerRow[] = await res.json();
      const ranked = parseTickers(all);
      const gainersCands = ranked.filter((r) => r.changePct > 0).slice(0, 10);
      const fallersCands = [...ranked].reverse().filter((r) => r.changePct < 0).slice(0, 10);
      const [g, f] = await Promise.all([pickChartable(gainersCands, 5), pickChartable(fallersCands, 5)]);
      setGainers(g);
      setFallers(f);
      setTickerFailed(false);
    } catch {
      setTickerFailed(true);
    } finally {
      if (!silent) setRefreshing(false);
      setUpdatedAt(new Date());
    }
  }, []);

  const loadListings = useCallback(async () => {
    try {
      const res = await fetch('https://www.binance.com/bapi/composite/v1/public/cms/article/list/query?type=1&catalogId=48&pageNo=1&pageSize=12');
      if (!res.ok) throw new Error('announcements');
      const json = await res.json();
      const items = parseListings(json);
      if (items.length === 0) throw new Error('empty');
      setListings(items);
      setListingsFailed(false);
    } catch {
      setListingsFailed(true);
    }
  }, []);

  useEffect(() => {
    loadTickers();
    loadListings();
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') { loadTickers(true); loadListings(); }
    }, 60_000);
    return () => clearInterval(t);
  }, [loadTickers, loadListings]);

  const renderTickerRows = (rows: PulseRow[] | null, dir: 'up' | 'down') => {
    if (!rows) {
      return [0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="pulse-row" aria-hidden="true"><div className="skeleton skeleton-line w-60" style={{ margin: 0 }} /></div>
      ));
    }
    if (rows.length === 0) return <p className="muted small">Grafiklenebilir coin bulunamadı (Binance klines erişimi bekleniyor).</p>;
    return rows.map((r, i) => (
      <button
        key={r.symbol}
        className="pulse-row"
        onClick={() => onOpenSymbol?.(pairName(r.symbol))}
        aria-label={`${pairName(r.symbol)} — uygulama içi grafik, sinyal ve AI yorumu`}
      >
        <span className="pulse-pair">
          <span className="pulse-rank">#{i + 1}</span>
          <span>
            <strong>{pairName(r.symbol)}</strong>
            <small>24s hacim {fmtQuoteVol(r.quoteVol)}</small>
          </span>
        </span>
        <span className="pulse-right">
          <span className="pulse-price">{fmtPrice(r.price)}</span>
          <span className={`pct-pill ${dir === 'up' ? 'up' : 'down'}`}>{dir === 'up' ? '▲' : '▼'} {fmtPct(r.changePct)}</span>
        </span>
      </button>
    ));
  };

  const renderListings = () => {
    if (listingsFailed && !listings) {
      return (
        <div className="pulse-error">
          Binance duyuru akışına şu an ulaşılamıyor (CORS/erişim kısıtı olabilir).{' '}
          <a href="https://www.binance.com/en/support/announcement" target="_blank" rel="noopener noreferrer">Yeni listelemeler Binance duyurular sayfasında →</a>
        </div>
      );
    }
    if (!listings) {
      return [0, 1, 2].map((i) => (
        <div key={i} className="pulse-row" aria-hidden="true"><div className="skeleton skeleton-line w-90" style={{ margin: 0 }} /></div>
      ));
    }
    return listings.map((l, i) => (
      <a
        key={l.id}
        className="pulse-row"
        href={l.code ? `https://www.binance.com/en/support/announcement/${l.code}` : 'https://www.binance.com/en/support/announcement'}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={l.title}
      >
        <span className="pulse-pair">
          <span className="pulse-rank">#{i + 1}</span>
          <span>
            <strong style={{ fontWeight: 600, fontSize: 11.5, lineHeight: 1.35 }}>{l.title}</strong>
            <span className="pulse-tag">Binance duyurusu · harici</span>
          </span>
        </span>
        <span className="pulse-right"><span className="pulse-price" style={{ fontSize: 10, color: 'var(--muted)' }}>{fmtDate(l.date)}</span></span>
      </a>
    ));
  };

  const rowsForTab = tab === 'gainers' ? gainers : tab === 'fallers' ? fallers : null;

  return (
    <section className="pulse" aria-label="Kripto gündemi">
      <div className="pulse-head">
        <span className="pulse-title"><span className="live-dot" aria-hidden="true" /> Kripto Nabzı</span>
        <span className="pulse-meta">
          {updatedAt && <span>Son güncelleme {updatedAt.toLocaleTimeString('tr-TR')}</span>}
          <button className="pulse-refresh" onClick={() => { loadTickers(); loadListings(); }} aria-label="Kripto verilerini yenile" title="Yenile">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M20 11a8 8 0 0 0-14.9-3M4 5v4h4M4 13a8 8 0 0 0 14.9 3M20 19v-4h-4" />
            </svg>
          </button>
        </span>
      </div>

      <div className="pulse-tabs" role="tablist" aria-label="Kripto gündem filtresi">
        {([
          ['gainers', 'Hızlı Çıkanlar'],
          ['fallers', 'Hızlı Düşenler'],
          ['new', 'Yeni Girenler'],
        ] as [PulseTab, string][]).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'pulse-tab active' : 'pulse-tab'} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      {refreshing && !gainers && <p className="muted small" style={{ margin: '4px 2px 8px' }}>Binance'ten çekiliyor…</p>}
      {tickerFailed && !gainers && (
        <div className="pulse-error">Binance ticker akışına ulaşılamıyor — bağlantı düzelince liste kendiliğinden dolar (60 sn'de bir yeniden dener).</div>
      )}
      {tab === 'new' && renderListings()}
      {tab === 'gainers' && renderTickerRows(gainers, 'up')}
      {tab === 'fallers' && renderTickerRows(fallers, 'down')}
      {tab !== 'new' && rowsForTab && rowsForTab.length === 0 && !tickerFailed && (
        <p className="muted small">Listelenecek coin bulunamadı.</p>
      )}

      <p className="pulse-note">Kaynak: Binance 24s ticker ve Binance duyuruları ("New Listing"). Kaldıraçlı tokenler listelenmez; 2 Mn USDT altı hacimli coinler elenir. Hızlı çıkan/düşenlerde sadece uygulamada grafiği açılabilen coinler gösterilir; bir birime dokunup grafik, sinyal ve AI yorumu görüntüleyebilirsiniz. Yeni Girenler şu henüz işlemde olmayabilir ve Binance'nin duyuru sayfasına giden harici bağlantılardır. Bu bir yatırım tavsiyesi değildir.</p>
    </section>
  );
}
