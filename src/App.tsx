import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Candle, SignalResult, SymbolDef, Timeframe, AssetClass } from './lib/types';
import { SYMBOLS, TIMEFRAMES, generateCandles, loadCandles, fmtPrice } from './lib/data';
import { computeIndicators } from './lib/indicators';
import { generateSignal } from './lib/signals';
import { generateAIReport } from './lib/ai';
import { computeRating } from './lib/rating';
import { fetchLiveHeadlines, generateMarketBrief, type NewsItem } from './lib/news';
import { cachedTfVerdicts } from './lib/multiTf';
import { marketStatus, isMarketOpen } from './lib/marketHours';
import SymbolDetail, { type OverlayVisibility } from './components/SymbolDetail';
import RatingGauge from './components/RatingGauge';
import RatingPill from './components/RatingPill';
import Sparkline from './components/Sparkline';
import NewsHub, { NewsCard } from './components/NewsHub';
import Tour, { hasSeenTour } from './components/Tour';
import CryptoPulse from './components/CryptoPulse';
import { computeMarketConfidence, type BreadthRow } from './lib/fearGreed';

type Tab = 'home' | 'hisse' | 'kripto' | 'forex' | 'emtia' | 'endeks' | 'signals' | 'ai' | 'news' | 'watch';
type MarketTab = 'hisse' | 'kripto' | 'forex' | 'emtia' | 'endeks';

const LS_KEY = 'stockai-watchlist';

function loadWatch(): string[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '["BTC/USDT","XAU/USD","THYAO"]'); } catch { return ['BTC/USDT', 'XAU/USD', 'THYAO']; }
}

function actionColor(a: string) {
  if (a.includes('GÜÇLÜ AL')) return '#0f7a4d';
  if (a === 'AL') return '#128a5c';
  if (a.includes('GÜÇLÜ SAT')) return '#b4233a';
  if (a === 'SAT') return '#c94a5e';
  return '#64748b';
}

const MARKET_META: Record<MarketTab, { icon: string; title: string; desc: string; empty: string }> = {
  hisse: { icon: 'H', title: 'Hisseler', desc: 'BIST, ABD, Almanya (XETRA), Avrupa (AB), İngiltere, İsviçre, İskandinavya, Japonya, Çin/HK, G. Kore, Hindistan, Kanada, Avustralya ve Brezilya — yüzlerce küresel hisse.', empty: 'Hisse verisi yükleniyor…' },
  kripto: { icon: 'K', title: 'Kripto Paralar', desc: 'Bitcoin, Ethereum, BNB, Solana, TON, Sui ve büyük altcoinler — Binance canlı verisiyle.', empty: 'Kripto verisi yükleniyor…' },
  forex: { icon: 'F', title: 'Forex', desc: 'EUR/USD, GBP/USD, USD/JPY, USD/TRY, EUR/TRY, GBP/TRY ve majör/egzotik çapraz pariteler.', empty: 'Forex verisi yükleniyor…' },
  emtia: { icon: 'E', title: 'Emtialar', desc: 'Altın, gümüş, platin, paladyum, Brent/WTI petrol, doğalgaz ve bakır.', empty: 'Emtia verisi yükleniyor…' },
  endeks: { icon: 'EN', title: 'Dünya Endeksleri', desc: 'S&P 500, Nasdaq, Dow, Russell 2000, BIST 100, DAX, MDAX, CAC 40, FTSE 100, Euro Stoxx 50, FTSE MIB, IBEX 35, SMI, OMX 30, Nikkei, Hang Seng, KOSPI, Nifty 50, TSX, ASX 200, Bovespa.', empty: 'Endeks verisi yükleniyor…' },
};

type MarketPlace = 'tümü' | 'bist' | 'us' | 'xetra' | 'euronext' | 'lse' | 'six' | 'omx' | 'tse' | 'hkex' | 'krx' | 'nse' | 'tsx' | 'asx' | 'b3';
type MarketSort = 'rating' | 'changeDesc' | 'changeAsc' | 'priceAsc' | 'priceDesc' | 'alpha';

const MARKET_FILTERS: Record<MarketTab, { label: string; value: MarketPlace }[]> = {
  hisse: [
    { label: 'Tümü', value: 'tümü' },
    { label: 'BIST', value: 'bist' },
    { label: 'ABD', value: 'us' },
    { label: 'Almanya', value: 'xetra' },
    { label: 'Avrupa (AB)', value: 'euronext' },
    { label: 'İngiltere', value: 'lse' },
    { label: 'İsviçre', value: 'six' },
    { label: 'İskandinavya', value: 'omx' },
    { label: 'Japonya', value: 'tse' },
    { label: 'Çin / HK', value: 'hkex' },
    { label: 'G. Kore', value: 'krx' },
    { label: 'Hindistan', value: 'nse' },
    { label: 'Kanada', value: 'tsx' },
    { label: 'Avustralya', value: 'asx' },
    { label: 'Brezilya', value: 'b3' },
  ],
  endeks: [
    { label: 'Tümü', value: 'tümü' },
    { label: 'BIST', value: 'bist' },
    { label: 'ABD', value: 'us' },
    { label: 'Almanya', value: 'xetra' },
    { label: 'Avrupa (AB)', value: 'euronext' },
    { label: 'İngiltere', value: 'lse' },
    { label: 'İsviçre', value: 'six' },
    { label: 'İskandinavya', value: 'omx' },
    { label: 'Japonya', value: 'tse' },
    { label: 'Çin / HK', value: 'hkex' },
    { label: 'G. Kore', value: 'krx' },
    { label: 'Hindistan', value: 'nse' },
    { label: 'Kanada', value: 'tsx' },
    { label: 'Avustralya', value: 'asx' },
    { label: 'Brezilya', value: 'b3' },
  ],
  forex: [], emtia: [], kripto: [],
};

interface ScanRow { def: SymbolDef; candles: Candle[]; signal: SignalResult; changePct: number | null; rsi: number | null; adx: number | null; volumeRatio: number | null; atrPct: number | null; ema50: number | null }
interface AlignmentEntry { def: SymbolDef; buyCount: number; sellCount: number; strength: number }

function NavGlyph({ name }: { name: string }) {
  const common = { viewBox: '0 0 24 24', width: 21, height: 21, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  switch (name) {
    case 'home': return <svg {...common}><path d="M4 11 12 4l8 7" /><path d="M6.5 9.5V20h11V9.5" /></svg>;
    case 'hisse': return <svg {...common}><path d="M4 17l6-6 4 4 6.5-7" /><path d="M20 8v4h-4" /></svg>;
    case 'kripto': return <svg {...common}><circle cx="12" cy="12" r="8.5" /><path d="M9.5 9h4a1.8 1.8 0 0 1 0 3.6h-4zM9.5 12.6h4.6a1.8 1.8 0 0 1 0 3.6H9.5zM11 6.8v2.2M11 15v2.2M14 6.8v2.2M14 15v2.2" strokeWidth="1.3" /></svg>;
    case 'forex': return <svg {...common}><path d="M4 9h13" /><path d="M13.5 5.5 17.5 9l-4 3.5" /><path d="M20 15H7" /><path d="M10.5 11.5 6.5 15l4 3.5" /></svg>;
    case 'emtia': return <svg {...common}><path d="M12 3.5s5.5 6.2 5.5 10.4a5.5 5.5 0 1 1-11 0C6.5 9.7 12 3.5 12 3.5z" /></svg>;
    case 'endeks': return <svg {...common}><path d="M4 20h16" /><path d="M6.5 20v-7" /><path d="M11 20V6" /><path d="M15.5 20v-9" /><path d="M20 20v-5" /></svg>;
    default: return null;
  }
}

function buildScanRow(d: SymbolDef, c: Candle[]): ScanRow {
  const s = generateSignal(c);
  const ind = computeIndicators(c);
  return { def: d, candles: c, signal: s, changePct: ind.changePct, rsi: ind.rsi, adx: ind.adx, volumeRatio: ind.volumeRatio, atrPct: ind.atrPct, ema50: ind.ema50 };
}

function buildBaselineScan(tf: Timeframe): ScanRow[] {
  return SYMBOLS.map((d) => buildScanRow(d, generateCandles(d, tf)));
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [symbol, setSymbol] = useState('BTC/USDT');
  const [tf, setTf] = useState<Timeframe>('1h');
  const [candles, setCandles] = useState<Candle[]>([]);
  const [source, setSource] = useState<'canlı' | 'simüle'>('simüle');
  const [loading, setLoading] = useState(false);
  const [scan, setScan] = useState<ScanRow[]>(() => buildBaselineScan('1h'));
  const [scanning, setScanning] = useState(false);
  const [watch, setWatch] = useState<string[]>(loadWatch);
  const [show, setShow] = useState<OverlayVisibility>({ ema: true, bb: true, vwap: false, ichimoku: false, sar: false });
  const [assetFilter, setAssetFilter] = useState<'tümü' | AssetClass>('tümü');
  const [signalFilter, setSignalFilter] = useState<'tümü' | 'AL' | 'SAT'>('tümü');
  const [marketFilter, setMarketFilter] = useState<MarketPlace>('tümü');
  const [marketQuery, setMarketQuery] = useState('');
  const [marketSort, setMarketSort] = useState<MarketSort>('rating');
  const [search, setSearch] = useState('');
  const [align, setAlign] = useState<Record<string, AlignmentEntry>>({});
  const [detailOpen, setDetailOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const [scanNonce, setScanNonce] = useState(0);
  const [liveNews, setLiveNews] = useState<NewsItem[]>([]);
  useEffect(() => { fetchLiveHeadlines().then(setLiveNews); }, []);
  const [showTour, setShowTour] = useState(() => !hasSeenTour());

  const def = SYMBOLS.find((s) => s.symbol === symbol) || SYMBOLS[0];

  useEffect(() => { localStorage.setItem(LS_KEY, JSON.stringify(watch)); }, [watch]);

  useEffect(() => {
    if (!detailOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDetailOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailOpen]);

  // Seçili sembol + vade yükle
  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadCandles(def, tf, { bypassBreaker: true }).then((d) => { if (alive) { setCandles(d.candles); setSource(d.source); setLoading(false); } });
    return () => { alive = false; };
  }, [symbol, tf]);

  // Tüm piyasayı tara: anında temel satırlar + arka planda canlı veri güncellemesi (Binance + Yahoo)
  const runScan = () => setScanNonce((n) => n + 1);
  useEffect(() => {
    let alive = true;
    setScanning(true);
    const baseline = buildBaselineScan(tf);
    const rowMap = new Map<string, ScanRow>(baseline.map((r) => [r.def.symbol, r]));
    setScan(baseline);

    let liveIdx = 0;
    const liveStep = async () => {
      if (!alive) return;
      const batch = SYMBOLS.slice(liveIdx, liveIdx + 12);
      const results = await Promise.all(batch.map(async (d) => {
        const { candles: c } = await loadCandles(d, tf);
        return buildScanRow(d, c);
      }));
      if (!alive) return;
      for (const r of results) rowMap.set(r.def.symbol, r);
      liveIdx += 12;
      setScan([...rowMap.values()]);
      if (liveIdx < SYMBOLS.length) setTimeout(liveStep, 0);
      else setScanning(false);
    };
    liveStep();
    return () => { alive = false; };
  }, [tf, scanNonce]);

  // 6/6 vade uyumunu tüm semboller için (bir kez, parçalı)
  useEffect(() => {
    let cancelled = false;
    const out: Record<string, AlignmentEntry> = {};
    let i = 0;
    const step = () => {
      const batch = SYMBOLS.slice(i, i + 18);
      for (const d of batch) {
        const v = cachedTfVerdicts(d);
        const buyCount = v.filter((x) => x.score >= 15).length;
        const sellCount = v.filter((x) => x.score <= -15).length;
        const strength = buyCount >= sellCount ? Math.min(...v.map((x) => x.score)) : Math.max(...v.map((x) => x.score));
        out[d.symbol] = { def: d, buyCount, sellCount, strength };
      }
      i += 18;
      if (i < SYMBOLS.length) setTimeout(step, 0);
      else if (!cancelled) setAlign(out);
    };
    step();
    return () => { cancelled = true; };
  }, []);

  const signal = useMemo(() => (candles.length >= 60 ? generateSignal(candles) : null), [candles]);
  const ind = useMemo(() => (candles.length >= 60 ? computeIndicators(candles) : null), [candles]);
  const ai = useMemo(() => (candles.length >= 60 ? generateAIReport(candles, def) : null), [candles, def]);
  const rating = useMemo(() => (signal ? computeRating(signal) : null), [signal]);

  const openRows = useMemo(() => scan.filter((r) => isMarketOpen(r.def, now)), [scan, now]);
  const closedTitles = useMemo(() => {
    const t = new Set<string>();
    for (const d of SYMBOLS) {
      const st = marketStatus(d, now);
      if (!st.open && d.exchange !== 'binance') t.add(st.title);
    }
    return [...t];
  }, [now]);
  const breadthRows = useMemo<BreadthRow[]>(() => openRows.map((r) => ({
    symbol: r.def.symbol, asset: r.def.asset,
    closeAboveEMA50: r.ema50 !== null && r.signal.price > r.ema50,
    rsi: r.rsi, changePct: r.changePct, score: r.signal.score,
  })), [openRows]);
  const confidence = useMemo(() => computeMarketConfidence(breadthRows), [breadthRows]);
  const opportunities = useMemo(
    () => [...openRows].filter((r) => r.signal.action !== 'BEKLE').sort((a, b) => b.signal.confidence - a.signal.confidence).slice(0, 4),
    [openRows]
  );
  // "En ucuz" yalnızca aynı para biriminde anlamlı — tek para biriminden tek liste
  const cheapest = useMemo(() => {
    const stocks = openRows.filter((r) => r.def.asset === 'hisse');
    for (const cur of ['TRY', 'USD', 'EUR', 'CHF', 'DKK', 'SEK', 'NOK', 'JPY', 'HKD', 'KRW', 'INR', 'CAD', 'AUD', 'BRL', 'GBp']) {
      const rows = stocks.filter((r) => r.def.currency === cur);
      if (rows.length) return [...rows].sort((a, b) => a.signal.price - b.signal.price).slice(0, 5);
    }
    return [];
  }, [openRows]);
  const homeSummary = useMemo(() => {
    const rows = openRows;
    const buy = rows.filter((r) => r.signal.action.includes('AL')).length;
    const sell = rows.filter((r) => r.signal.action.includes('SAT')).length;
    const neu = rows.length - buy - sell;
    const pct = (n: number) => rows.length ? Math.round((n / rows.length) * 100) : 0;
    let direction: 'yüksek' | 'temkinli' | 'kaçış' = 'temkinli';
    const threshold = Math.max(4, Math.round(rows.length * 0.15));
    if (buy - sell >= threshold) direction = 'yüksek';
    else if (sell - buy >= threshold) direction = 'kaçış';
    const strongest = rows.length ? [...rows].sort((a, b) => b.signal.score - a.signal.score)[0] : null;
    const riskiest = rows.length ? [...rows].sort((a, b) => a.signal.score - b.signal.score)[0] : null;
    return { rows: rows.length, buy, sell, neu, pctBuy: pct(buy), pctSell: pct(sell), pctNeu: pct(neu), direction, strongest, riskiest };
  }, [openRows]);
  const filteredScan = useMemo(() => {
    let rows = scan;
    if (assetFilter !== 'tümü') rows = rows.filter((r) => r.def.asset === assetFilter);
    if (signalFilter === 'AL') rows = rows.filter((r) => r.signal.action.includes('AL'));
    if (signalFilter === 'SAT') rows = rows.filter((r) => r.signal.action.includes('SAT'));
    return [...rows].sort((a, b) => Math.abs(b.signal.score) - Math.abs(a.signal.score));
  }, [scan, assetFilter, signalFilter]);

  const ranked = useMemo(
    () => scan
      .map((r) => ({ ...r, rating: computeRating(r.signal) }))
      .sort((a, b) => b.rating.value - a.rating.value || b.signal.confidence - a.signal.confidence),
    [scan]
  );
  const movers = useMemo(() => {
    const withChg = openRows.filter((r) => r.changePct !== null);
    const gainers = [...withChg].sort((a, b) => (b.changePct ?? 0) - (a.changePct ?? 0)).slice(0, 5);
    const losers = [...withChg].sort((a, b) => (a.changePct ?? 0) - (b.changePct ?? 0)).slice(0, 5);
    return { gainers, losers };
  }, [openRows]);
  const searchResults = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr');
    if (!q) return [];
    return SYMBOLS.filter((s) =>
      s.symbol.toLocaleLowerCase('tr').includes(q) || s.name.toLocaleLowerCase('tr').includes(q)
    ).slice(0, 8);
  }, [search]);
  const newsRows = useMemo(
    () => scan.map((r) => ({ def: r.def, signal: r.signal, changePct: r.changePct, rsi: r.rsi, adx: r.adx, volumeRatio: r.volumeRatio, atrPct: r.atrPct })),
    [scan]
  );
  const briefTeaser = useMemo(() => generateMarketBrief(newsRows, tf).slice(0, 4), [newsRows, tf]);
  const homeNews = useMemo(() => (liveNews.length ? liveNews : briefTeaser).slice(0, 8), [liveNews, briefTeaser]);

  // 6/6 (veya 5/6) vade uyumu listeleri
  const allTfLists = useMemo(() => {
    const rows = Object.values(align).filter((r) => isMarketOpen(r.def, now));
    const strictBuy = rows.filter((r) => r.buyCount === 6).sort((a, b) => b.strength - a.strength);
    const strictSell = rows.filter((r) => r.sellCount === 6).sort((a, b) => a.strength - b.strength);
    const softBuy = strictBuy.length === 0 ? rows.filter((r) => r.buyCount >= 5).sort((a, b) => b.buyCount - a.buyCount || b.strength - a.strength) : [];
    const softSell = strictSell.length === 0 ? rows.filter((r) => r.sellCount >= 5).sort((a, b) => b.sellCount - a.sellCount || a.strength - b.strength) : [];
    return { strictBuy, strictSell, softBuy, softSell };
  }, [align, now]);

  const switchTab = (next: Tab) => {
    setTab(next);
    setMarketFilter('tümü');
    setMarketQuery('');
  };
  const openSymbol = (s: string) => { setSymbol(s); setDetailOpen(true); };
  const toggleWatch = (s: string) => setWatch((w) => (w.includes(s) ? w.filter((x) => x !== s) : [...w, s]));
  const toggleShow = (k: keyof OverlayVisibility) => setShow((s) => ({ ...s, [k]: !s[k] }));
  const openAIReport = () => { setDetailOpen(false); switchTab('ai'); };

  const detailProps = {
    symbol, onSymbolChange: setSymbol, tf, onTfChange: setTf,
    candles, source, loading, def, signal, ind, ai,
    show, onToggleShow: toggleShow, watch, onToggleWatch: toggleWatch, onOpenAIReport: openAIReport,
  };

  const fmt = (n: number | null, d = 2) => (n === null || n === undefined ? '—' : n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }));

  const renderAlignmentPill = (r: AlignmentEntry, side: 'buy' | 'sell') => (
    <button key={r.def.symbol} className={`align-row ${side}`} onClick={() => openSymbol(r.def.symbol)}>
      <span className="align-sym"><strong>{r.def.symbol}</strong><small>{side === 'buy' ? `${r.buyCount}/6 vadede AL` : `${r.sellCount}/6 vadede SAT`}</small></span>
      <span className="align-score mono">{side === 'buy' ? `+${Math.max(0, r.strength)}` : r.strength}</span>
    </button>
  );

  const renderMarketPage = (cat: MarketTab) => {
    const meta = MARKET_META[cat];
    const allCatRows = ranked.filter((r) => r.def.asset === cat as AssetClass);
    const mFilters = MARKET_FILTERS[cat];
    const countsByExchange = new Map<string, number>();
    for (const r of allCatRows) {
      countsByExchange.set(r.def.exchange, (countsByExchange.get(r.def.exchange) ?? 0) + 1);
    }

    let rows = allCatRows;
    if (mFilters.length && marketFilter !== 'tümü') rows = rows.filter((r) => r.def.exchange === marketFilter);
    const q = marketQuery.trim().toLocaleLowerCase('tr');
    if (q) {
      rows = rows.filter((r) =>
        r.def.symbol.toLocaleLowerCase('tr').includes(q) ||
        r.def.name.toLocaleLowerCase('tr').includes(q)
      );
    }
    if (marketSort === 'changeDesc') rows = [...rows].sort((a, b) => (b.changePct ?? -999) - (a.changePct ?? -999));
    else if (marketSort === 'changeAsc') rows = [...rows].sort((a, b) => (a.changePct ?? 999) - (b.changePct ?? 999));
    else if (marketSort === 'priceAsc') rows = [...rows].sort((a, b) => a.signal.price - b.signal.price);
    else if (marketSort === 'priceDesc') rows = [...rows].sort((a, b) => b.signal.price - a.signal.price);
    else if (marketSort === 'alpha') rows = [...rows].sort((a, b) => a.def.symbol.localeCompare(b.def.symbol, 'tr'));

    const ups = rows.filter((r) => (r.changePct ?? 0) >= 0).length;
    const downs = rows.length - ups;
    const avg = rows.length ? rows.reduce((a, r) => a + (r.changePct ?? 0), 0) / rows.length : 0;
    return (
      <>
        <div className="market-hero">
          <span className="market-hero-icon">{meta.icon}</span>
          <div className="market-hero-text">
            <h1 className="page-title" style={{ margin: 0 }}>{meta.title} <small className="muted" style={{ fontSize: 13, fontWeight: 600 }}>({allCatRows.length})</small></h1>
            <p className="muted small" style={{ margin: '4px 0 0' }}>{meta.desc}</p>
          </div>
        </div>
        {rows.length > 0 && !rows.some((r) => isMarketOpen(r.def, now)) && (
          <p className="closed-strip" role="status">Bu piyasa şu an kapalı — gösterilen fiyatlar son kapanış verisidir, sinyaller gün içi taze değildir.</p>
        )}
        <div className="stat-strip" aria-label="Piyasa özeti">
          <div className="stat-cell"><span className="stat-num up mono">{ups}</span><span className="muted small">Yükselen</span></div>
          <div className="stat-cell"><span className="stat-num down mono">{downs}</span><span className="muted small">Düşen</span></div>
          <div className="stat-cell"><span className={`stat-num mono ${avg >= 0 ? 'up' : 'down'}`}>%{fmt(avg)}</span><span className="muted small">Ortalama</span></div>
        </div>
        {mFilters.length > 0 && (
          <div className="tf-row" style={{ marginTop: 4 }}>
            {mFilters.map((f) => {
              const cnt = f.value === 'tümü' ? allCatRows.length : (countsByExchange.get(f.value) ?? 0);
              return (
                <button key={f.value} className={marketFilter === f.value ? 'chip active' : 'chip'} onClick={() => setMarketFilter(f.value)}>
                  {f.label} ({cnt})
                </button>
              );
            })}
          </div>
        )}
        <div className="tf-row" style={{ marginTop: 4 }}>
          {TIMEFRAMES.map((t) => (
            <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
          ))}
        </div>
        <div className="market-tools">
          <input
            type="text"
            className="market-filter-input"
            value={marketQuery}
            onChange={(e) => setMarketQuery(e.target.value)}
            placeholder={`${meta.title} içinde ara… (ör. SAP, BMW, THYAO, Tencent)`}
            aria-label={`${meta.title} içinde ara`}
          />
          <select className="market-sort-select" value={marketSort} onChange={(e) => setMarketSort(e.target.value as MarketSort)} aria-label="Sıralama">
            <option value="rating">Sırala: AI Puanı</option>
            <option value="changeDesc">En çok yükselen</option>
            <option value="changeAsc">En çok düşen</option>
            <option value="priceAsc">Fiyat (Artan)</option>
            <option value="priceDesc">Fiyat (Azalan)</option>
            <option value="alpha">Alfabetik (A–Z)</option>
          </select>
        </div>
        {scanning && rows.length === 0 && (
          <div className="list" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton-card"><div className="skeleton skeleton-line w-60" /><div className="skeleton skeleton-line w-90" /></div>
            ))}
          </div>
        )}
        <p className="muted small" style={{ margin: '6px 2px 8px' }}>{rows.length} birim listeleniyor</p>
        <div className="list">
          {rows.map((r) => (
            <button key={r.def.symbol} className="row market-row" onClick={() => openSymbol(r.def.symbol)}>
              <div className="market-row-id">
                <strong>{r.def.symbol}</strong>
                <span className="muted">{r.def.name}</span>
                <div className="market-sparkline"><Sparkline prices={r.candles.map((c) => c.close)} width={64} height={14} color={(r.changePct ?? 0) >= 0 ? '#0f7a4d' : '#b4233a'} /></div>
              </div>
              <div className="market-row-mid">
                <span className={`mono market-price ${(r.changePct ?? 0) >= 0 ? 'up' : 'down'}`}>{fmtPrice(r.signal.price)} <small style={{ fontSize: 10, opacity: 0.75 }}>{r.def.currency}</small></span>
                <span className={`muted small mono ${(r.changePct ?? 0) >= 0 ? 'up' : 'down'}`}>{(r.changePct ?? 0) >= 0 ? '▲' : '▼'} %{fmt(Math.abs(r.changePct ?? 0))}</span>
              </div>
              <div className="market-row-right">
                {!isMarketOpen(r.def, now) && <span className="pill sm closed-pill">Kapalı</span>}
                <RatingPill value={r.rating.value} />
                <span className="pill sm" style={{ color: actionColor(r.signal.action) }}>{r.signal.action}</span>
              </div>
            </button>
          ))}
          {!scanning && rows.length === 0 && <p className="muted">{q ? `“${marketQuery.trim()}” ile eşleşen birim bulunamadı.` : meta.empty}</p>}
        </div>
        <p className="muted small" style={{ marginTop: 10 }}>Bir birime dokunun → grafik + AI yorumu + 6 vade AL/SAT renkleri.</p>
      </>
    );
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo" aria-label="StockAI BuySell">
          <svg className="logo-mark" viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
            <rect x="2" y="2" width="36" height="36" rx="9" fill="#1d5fd1" />
            <path d="M12 25.5 18 19l5 5 8.5-9.5" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="31.5" cy="14.5" r="2.3" fill="#ffffff" />
          </svg>
          <span className="logo-text">StockAI<em>BuySell</em></span>
        </div>
        <div className="top-actions">
          <span className="badge"><i className={source === 'canlı' ? 'live-dot' : 'live-dot sim'} aria-hidden="true" />{source === 'canlı' ? 'Canlı veri' : 'Simüle veri'} · {tf}</span>
          <button className="icon-btn" onClick={runScan} title="Yenile" aria-label="Verileri yenile">↻</button>
          <button className="icon-btn" onClick={() => setShowTour(true)} title="Nasıl kullanılır?" aria-label="Nasıl kullanılır?">?</button>
        </div>
      </header>

      <main className="content">
        {/* Üstte arama */}
        <div className="search-wrap">
          <div className="search-box">
            <span className="search-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Sembol veya isim ara… (ör. THYAO, BTC, Apple, altın)"
              aria-label="Sembol ara"
              autoComplete="off"
            />
            {search && <button className="search-clear" onClick={() => setSearch('')} aria-label="Temizle">×</button>}
          </div>
          {search.trim() && (
            <div className="search-dropdown" role="listbox">
              {searchResults.map((s) => (
                <button key={s.symbol} className="search-item" onClick={() => { openSymbol(s.symbol); setSearch(''); }}>
                  <span><strong>{s.symbol}</strong><span className="muted" style={{ marginLeft: 8 }}>{s.name}</span></span>
                  <span className="muted small">{s.asset} →</span>
                </button>
              ))}
              {searchResults.length === 0 && <div className="search-empty">“{search.trim()}” için sonuç bulunamadı.</div>}
            </div>
          )}
        </div>

        {tab === 'home' && (
          <div className="home-grid">
            <div className="home-main">
            <section className="hero">
              <span className="hero-eyebrow">Teknik Sinyal Radarı</span>
              <h1>Günün <em>Sinyalleri</em></h1>
              <p>{SYMBOLS.length} sembol · dünya borsaları ve kripto canlı taranıyor. {scanning ? 'Veriler işleniyor…' : 'Tarama tamam.'} Kapalı piyasalar ana ekranda gizlenir.</p>
              {closedTitles.length > 0 && (
                <p className="closed-strip" role="status">Şu an kapalı: <strong>{closedTitles.join(', ')}</strong> — kapalı piyasalar listelenmez; detayında grafik açık + uyarı gösterilir. Kripto 7/24 açık.</p>
              )}
              <div className="tf-row">
                {TIMEFRAMES.map((t) => (
                  <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
                ))}
              </div>
            </section>

            {confidence && (
              <section className="conf-panel" aria-label="Piyasa güveni endeksi">
                <div className="conf-head">
                  <div>
                    <span className="conf-title">Piyasa Güveni</span>
                    <span className="conf-sub">StockAI Piyasa Güveni · 0–100 · açık piyasalar üzerinden hesaplanır</span>
                  </div>
                  <div className="conf-value" style={{ color: confidence.color }}>{confidence.value}</div>
                  <span className="conf-pill" style={{ background: confidence.color + '22', color: confidence.color, border: `1px solid ${confidence.color}55` }}>{confidence.label}</span>
                </div>
                <div className="conf-meters">
                  <div className="conf-meter">
                    <span className="conf-meter-label">EMA50\'nin üzerinde</span>
                    <span className="conf-meter-bar"><span style={{ width: `${confidence.components.breadth}%`, background: confidence.color }} /></span>
                    <span className="conf-meter-num">{confidence.components.breadth}%</span>
                  </div>
                  <div className="conf-meter">
                    <span className="conf-meter-label">Ortalama RSI</span>
                    <span className="conf-meter-bar"><span style={{ width: `${confidence.components.rsi}%`, background: confidence.color }} /></span>
                    <span className="conf-meter-num">{confidence.components.rsi}</span>
                  </div>
                  <div className="conf-meter">
                    <span className="conf-meter-label">Yön (değişim)</span>
                    <span className="conf-meter-bar"><span style={{ width: `${confidence.components.direction}%`, background: confidence.color }} /></span>
                    <span className="conf-meter-num">{confidence.components.direction}</span>
                  </div>
                  <div className="conf-meter">
                    <span className="conf-meter-label">Trend yönü (skor)</span>
                    <span className="conf-meter-bar"><span style={{ width: `${confidence.components.trend}%`, background: confidence.color }} /></span>
                    <span className="conf-meter-num">{confidence.components.trend}</span>
                  </div>
                </div>
                <p className="conf-note">
                  Formül: %35 EMA50\'nin üzerinde olan oranı + %25 ortalama RSI + %25 ortalama % değişim + %15 ortalama AI skoru yönü.<br />
                  0–20 Aşırı Korku · 20–40 Korku · 40–60 Nötr · 60–80 Güven · 80–100 Aşırı Güven. Veri: şu an açık piyasalardaki taranan semboller — harici API yok.
                </p>
              </section>
            )}
            {homeSummary.rows > 0 && (
              <section className="summary-panel" aria-label="Piyasa AI özeti">
                <div className="summary-head">
                  <span className="summary-title">Piyasanın AI Özeti</span>
                  <span className="summary-note">{homeSummary.rows} sembol · {tf} vade · açık piyasalar</span>
                </div>
                <div className="summary-stats">
                  <div className={`summary-cell ${homeSummary.pctBuy >= homeSummary.pctSell ? 'up' : 'down'}`}>
                    <div className="summary-num">%{homeSummary.pctBuy}</div><div className="summary-label">AL</div>
                  </div>
                  <div className={`summary-cell ${homeSummary.pctSell >= homeSummary.pctBuy ? 'down' : 'up'}`}>
                    <div className="summary-num">%{homeSummary.pctSell}</div><div className="summary-label">SAT</div>
                  </div>
                  <div className="summary-cell">
                    <div className="summary-num">%{homeSummary.pctNeu}</div><div className="summary-label">NÖTR</div>
                  </div>
                  <div className="summary-cell">
                    <div className="summary-num">{homeSummary.rows}</div><div className="summary-label">sembol</div>
                  </div>
                </div>
                <div className="summary-bottom">
                  {(function () {
                    const d = homeSummary.direction;
                    const lbl = d === 'yüksek' ? 'Risk iştahı yüksek' : d === 'kaçış' ? 'Riskten kaçış' : 'Temkinli';
                    const c = d === 'yüksek' ? '#0f7a4d' : d === 'kaçış' ? '#b4233a' : '#5f6f87';
                    return (
                      <>
                        <span className="pill" style={{ background: c + '22', color: c, border: `1px solid ${c}55` }}>{lbl}</span>
                        <span className="summary-line"><strong>En güçlü kurulum:</strong> {homeSummary.strongest!.def.symbol} — {homeSummary.strongest!.signal.action} (skor {homeSummary.strongest!.signal.score})</span>
                        <span className="summary-line"><strong>En riskli bölge:</strong> {homeSummary.riskiest!.def.symbol} — {homeSummary.riskiest!.signal.action} (skor {homeSummary.riskiest!.signal.score})</span>
                      </>
                    );
                  })()}
                </div>
              </section>
            )}
            {homeSummary.rows === 0 && !scanning && <p className="muted">Tarama verisi bekleniyor…</p>}

            {/* Hızlı erişim — büyük yuvarlak ikonlar */}
            <div className="quick-actions" aria-label="Hızlı erişim">
              {([
                ['signals', 'Sinyaller', <path key="i" d="M3 12h4l2-7 4 14 2-7h6" />],
                ['ai', 'AI Analiz', <g key="i"><rect x="7" y="7" width="10" height="10" rx="2.5" /><path d="M9 2v2.5M15 2v2.5M9 19.5V22M15 19.5V22M2 9h2.5M2 15h2.5M19.5 9H22M19.5 15H22" /></g>],
                ['news', 'Haberler', <g key="i"><path d="M4 6h16M4 12h16M4 18h10" /></g>],
                ['watch', 'İzleme', <path key="i" d="M12 3l2.7 5.6 6.1.7-4.6 4.1 1.2 6-5.4-3-5.4 3 1.2-6L4.2 9.3l6.1-.7L12 3z" strokeLinejoin="round" />],
              ] as [Tab, string, ReactNode][]).map(([id, label, icon]) => (
                <button key={id} className="quick-btn" onClick={() => switchTab(id)} aria-label={label}>
                  <span className="quick-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">{icon}</svg>
                  </span>
                  <small>{label}</small>
                </button>
              ))}
            </div>

            {/* Yükselenler / Düşenler — tek bakışta piyasa */}
            <h2 className="section-title">Yükselenler ve Düşenler <small>(açık piyasalar)</small></h2>
            <div className="movers">
              <div className="movers-col">
                <div className="movers-head up"><span>▲ Yükselenler</span><small>{tf}</small></div>
                {movers.gainers.map((r) => (
                  <button key={r.def.symbol} className="mover-row" onClick={() => openSymbol(r.def.symbol)}>
                    <span className="mover-sym"><strong>{r.def.symbol}</strong><small>{r.def.name}</small></span>
                    <span className="pct-pill up">▲ %{fmt(Math.abs(r.changePct ?? 0))}</span>
                  </button>
                ))}
                {!scanning && movers.gainers.length === 0 && <p className="muted small">Yükselen açık piyasa yok.</p>}
              </div>
              <div className="movers-col">
                <div className="movers-head down"><span>▼ Düşenler</span><small>{tf}</small></div>
                {movers.losers.map((r) => (
                  <button key={r.def.symbol} className="mover-row" onClick={() => openSymbol(r.def.symbol)}>
                    <span className="mover-sym"><strong>{r.def.symbol}</strong><small>{r.def.name}</small></span>
                    <span className="pct-pill down">▼ %{fmt(Math.abs(r.changePct ?? 0))}</span>
                  </button>
                ))}
                {!scanning && movers.losers.length === 0 && <p className="muted small">Düşen açık piyasa yok.</p>}
              </div>
            </div>

            {/* Kripto nabzı — kendini 60 sn'de bir günceller */}
            <h2 className="section-title">Kripto Nabzı <small>(7/24 · 60 sn'de bir yenilenir)</small></h2>
            <CryptoPulse onOpenSymbol={openSymbol} />

            <h2 className="section-title">Günün Sinyalleri <small>({tf} vade)</small></h2>
            {scanning && opportunities.length === 0 && (
              <div className="cards" aria-busy="true" aria-label="Fırsatlar yükleniyor">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton-card">
                    <div className="skeleton skeleton-line w-60" />
                    <div className="skeleton skeleton-line w-90" />
                    <div className="skeleton skeleton-line w-40" />
                  </div>
                ))}
              </div>
            )}
            {!scanning && opportunities.length === 0 && <p className="muted">Şu an güçlü sinyal yok — piyasalar yatay ya da kapalı (kapalı piyasalar gizlenir).</p>}
            <div className="cards">
              {opportunities.map((r) => (
                <button key={r.def.symbol} className="card opp" onClick={() => openSymbol(r.def.symbol)}>
                  <div className="card-head">
                    <div><strong>{r.def.symbol}</strong><span className="muted">{r.def.name} • {r.def.asset}</span></div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                      <span className="pill" style={{ background: actionColor(r.signal.action) + '22', color: actionColor(r.signal.action) }}>{r.signal.action}</span>
                      <RatingPill value={computeRating(r.signal).value} />
                    </div>
                  </div>
                  <div className="price-row">
                    <span className="price">{fmtPrice(r.signal.price)} {r.def.currency}</span>
                    <span className={r.changePct !== null && r.changePct >= 0 ? 'up' : 'down'}>{r.changePct !== null ? `%${fmt(r.changePct)}` : ''}</span>
                  </div>
                  <div className="opp-sparkline"><Sparkline prices={r.candles.map((c) => c.close)} color={r.changePct !== null && r.changePct >= 0 ? '#0f7a4d' : '#b4233a'} /></div>
                  <div className="meter"><i style={{ width: `${r.signal.confidence}%`, background: actionColor(r.signal.action) }} /></div>
                  <div className="muted small">Güven %{r.signal.confidence} • Skor {r.signal.score} • SL {fmtPrice(r.signal.stopLoss)} • TP {fmtPrice(r.signal.takeProfit)}</div>
                </button>
              ))}
            </div>

            <h2 className="section-title">En Ucuz Hisseler <small>(tek para biriminde, en düşük fiyata göre)</small></h2>
            {!scanning && cheapest.length === 0 && <p className="muted">Şu an açık hisse piyasası yok (ABD & BIST kapalı). Mumlar son kapanış verisiyle detaydan izlenebilir.</p>}
            <div className="list">
              {cheapest.map((r) => (
                <button key={r.def.symbol} className="row" onClick={() => openSymbol(r.def.symbol)}>
                  <div><strong>{r.def.symbol}</strong><span className="muted">{r.def.name}</span></div>
                <div className="row-right">
                  <strong>{fmtPrice(r.signal.price)} {r.def.currency}</strong>
                  <RatingPill value={computeRating(r.signal).value} />
                  <span className="pill sm" style={{ color: actionColor(r.signal.action) }}>{r.signal.action}</span>
                </div>
                </button>
              ))}
            </div>
            </div>
            <aside className="home-side" aria-label="Güçlü sinyaller ve piyasa haberleri">
              <section className="side-panel side-sell" aria-label="Tüm vadelerde sat verenler">
                <div className="side-head">
                  <span className="side-title">▼ Güçlü Sat'lar</span>
                  <small>{allTfLists.strictSell.length ? `${allTfLists.strictSell.length} sembol • 6/6 vadede SAT` : '6/6 uyumu yok — en yakınlar 5/6'}</small>
                </div>
                {(allTfLists.strictSell.length ? allTfLists.strictSell : allTfLists.softSell).slice(0, 5).map((r) => renderAlignmentPill(r, 'sell'))}
                {!allTfLists.strictSell.length && !allTfLists.softSell.length && <p className="muted small side-empty">Şu an tüm vadelerde hemfikir SATIŞ sembolü yok — piyasalar sat baskısında değil.</p>}
              </section>

              <section className="side-panel side-buy" aria-label="Tüm vadelerde al verenler">
                <div className="side-head">
                  <span className="side-title">▲ Güçlü Al'lar</span>
                  <small>{allTfLists.strictBuy.length ? `${allTfLists.strictBuy.length} sembol • 6/6 vadede AL` : '6/6 uyumu yok — en yakınlar 5/6'}</small>
                </div>
                {(allTfLists.strictBuy.length ? allTfLists.strictBuy : allTfLists.softBuy).slice(0, 5).map((r) => renderAlignmentPill(r, 'buy'))}
                {!allTfLists.strictBuy.length && !allTfLists.softBuy.length && <p className="muted small side-empty">Şu an tüm vadelerde hemfikir ALIŞ sembolü yok.</p>}
              </section>

              <section className="side-panel side-news" aria-label="Piyasa haberleri">
                <div className="side-head">
                  <span className="side-title"><span className="live-dot" aria-hidden="true" /> Piyasa Haberleri</span>
                  <button className="side-all" onClick={() => switchTab('news')}>Tümü →</button>
                </div>
                <div className="side-news-list">
                  {homeNews.length === 0 && <p className="muted small">Haberler yükleniyor…</p>}
                  {homeNews.map((item) => <NewsCard key={item.id} item={item} onOpenSymbol={openSymbol} />)}
                </div>
              </section>
            </aside>
          </div>
        )}

        {tab === 'hisse' && renderMarketPage('hisse')}
        {tab === 'kripto' && renderMarketPage('kripto')}
        {tab === 'forex' && renderMarketPage('forex')}
        {tab === 'emtia' && renderMarketPage('emtia')}
        {tab === 'endeks' && renderMarketPage('endeks')}

        {tab === 'signals' && (
          <>
            <h1 className="page-title">Tüm Sinyaller</h1>
            <p className="page-hint">{SYMBOLS.length} sembolün AI skoru büyükten küçüğe sıralı. Vade ve varlık sınıfını seçin; AL / SAT filtreleyin; satıra dokunun.</p>
            <div className="tf-row">
              {TIMEFRAMES.map((t) => (
                <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
              ))}
            </div>
            <div className="tf-row">
              {(['tümü', 'kripto', 'forex', 'hisse', 'emtia', 'endeks'] as const).map((a) => (
                <button key={a} className={assetFilter === a ? 'chip active' : 'chip'} onClick={() => setAssetFilter(a)}>{a === 'tümü' ? 'Tümü' : a}</button>
              ))}
            </div>
            <div className="tf-row">
              {(['tümü', 'AL', 'SAT'] as const).map((a) => (
                <button key={a} className={signalFilter === a ? 'chip active' : 'chip'} onClick={() => setSignalFilter(a)}>{a === 'tümü' ? 'Tümü' : a + ' sinyalleri'}</button>
              ))}
            </div>
            <div className="list">
              {filteredScan.map((r) => (
                <button key={r.def.symbol} className="row" onClick={() => openSymbol(r.def.symbol)}>
                  <div><strong>{r.def.symbol}{!isMarketOpen(r.def, now) && <em className="closed-inline">KAPALI</em>}</strong><span className="muted">{r.def.name} • {r.def.asset} • güven %{r.signal.confidence}</span></div>
                  <div className="row-right">
                    <strong>{fmtPrice(r.signal.price)}</strong>
                    <RatingPill value={computeRating(r.signal).value} />
                    <span className="pill sm" style={{ color: actionColor(r.signal.action) }}>{r.signal.action}</span>
                    {!isMarketOpen(r.def, now) && <span className="pill sm closed-pill">Kapalı</span>}
                  </div>
                </button>
              ))}
              {filteredScan.length === 0 && <p className="muted">Bu filtrede sinyal yok.</p>}
            </div>
          </>
        )}

        {tab === 'news' && (
          <NewsHub rows={newsRows} tf={tf} onOpenSymbol={openSymbol} initialLive={liveNews} onLiveLoaded={setLiveNews} />
        )}

        {tab === 'ai' && (
          <>
            <h1 className="page-title">AI Değerlendirme</h1>
            <p className="page-hint">Bir sembol seçin — AI trend, momentum, volatilite ve seviyeleri Türkçe özetlesin; 0–100 skor ve 5 üzerinden puan versin.</p>
            <div className="picker">
              <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
                {SYMBOLS.map((s) => <option key={s.symbol} value={s.symbol}>{s.symbol} — {s.name}</option>)}
              </select>
            </div>
            <div className="tf-row">
              {TIMEFRAMES.map((t) => (
                <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
              ))}
            </div>
            {!ai || !signal || !rating ? <p className="muted">AI raporu hazırlanıyor…</p> : (
              <div className="ai-report">
                <div className="ai-score">
                  <div className="score-ring" style={{ '--p': ai.score } as any}><strong>{ai.score}</strong><span>/100</span></div>
                  <div>
                    <h2>{ai.verdict}</h2>
                    <p className="muted">{def.symbol} • {def.name}</p>
                    <span className="pill">Risk: {ai.riskLevel}</span>
                  </div>
                </div>

                <div className="rating-panel">
                  <RatingGauge rating={rating.value} />
                  <div className="rating-panel-info">
                    <h3>5 Üzerinden Puan</h3>
                    <p className="rating-panel-text" style={{ color: rating.band.color }}>{rating.text}</p>
                    <p className="muted small">{rating.band.description}</p>
                    <p className="muted small">0 = Güçlü Satış • 2.5 = Nötr • 5 = Güçlü Alış</p>
                  </div>
                </div>

                <p className="ai-summary">{ai.summary}</p>
                <div className="ai-block highlight"><h3>Alım Bölgesi ve Senaryolar</h3><pre className="plan-text">{ai.planText}</pre></div>
                <div className="ai-block"><h3>Trend</h3><p>{ai.trendText}</p></div>
                <div className="ai-block"><h3>Momentum</h3><p>{ai.momentumText}</p></div>
                <div className="ai-block"><h3>Volatilite</h3><p>{ai.volatilityText}</p></div>
                <div className="ai-block"><h3>Seviyeler ve Senaryolar</h3><p>{ai.levelsText}</p></div>
                <div className="ai-cols">
                  <div className="ai-block"><h3>Artılar</h3><ul>{ai.pros.map((p) => <li key={p}>{p}</li>)}</ul></div>
                  <div className="ai-block"><h3>Eksiler</h3><ul>{ai.cons.map((p) => <li key={p}>{p}</li>)}</ul></div>
                </div>
                <div className="ai-block highlight"><h3>Önerilen Yaklaşım</h3><p>{ai.suggestedAction}</p></div>
                <button className="btn-primary" onClick={() => openSymbol(symbol)}>Grafiği & sinyalleri aç →</button>
              </div>
            )}
          </>
        )}

        {tab === 'watch' && (
          <>
            <h1 className="page-title">İzleme Listem</h1>
            <p className="page-hint">Takip ettiğiniz semboller burada. Bir satıra dokunun → detay sayfası; ✕ ile listeden çıkarın.</p>
            {watch.length === 0 && <p className="muted">Henüz sembol eklemediniz. Detay sayfasındaki ☆ simgesine dokunun.</p>}
            <div className="list">
              {watch.map((s) => {
                const r = scan.find((x) => x.def.symbol === s);
                return (
                  <div key={s} className="row static">
                    <button className="row-main" onClick={() => openSymbol(s)}>
                      <strong>{s}</strong>
                      <span className="muted">{r ? `${r.def.name} • ${fmtPrice(r.signal.price)} ${r.def.currency}` : ''}</span>
                    </button>
                    <div className="row-tags">
                      {!isMarketOpen(SYMBOLS.find((x) => x.symbol === s) || def, now) && <span className="pill sm closed-pill">Kapalı</span>}
                      {r && <RatingPill value={computeRating(r.signal).value} />}
                      {r && <span className="pill sm" style={{ color: actionColor(r.signal.action) }}>{r.signal.action}</span>}
                    </div>
                    <button className="icon-btn" onClick={() => toggleWatch(s)}>✕</button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <p className="disclaimer">
          <strong>Yasal uyarı:</strong> StockAI BuySell bir analiz ve eğitim aracıdır; yatırım danışmanlığı hizmeti vermez.
          Sinyaller ile AI skorları teknik göstergelere dayanır; veriler gecikmeli, eksik veya simüle olabilir.
          Geçmiş performans gelecekteki sonuçların garantisi değildir. Kararlarınızı kendi araştırmanızla ve risk toleransınızla verin; gerekirse lisanslı bir danışmana başvurun.
        </p>
      </main>

      {/* Tam ekran detay sayfası */}
      {detailOpen && (
        <div className="detail-overlay" role="dialog" aria-modal="true" aria-label={`${def.symbol} detay sayfası`}>
          <div className="detail-overlay-bar">
            <button className="back-btn" onClick={() => setDetailOpen(false)}>← Geri</button>
            <strong>{def.symbol} • {def.name}</strong>
            <button className="icon-btn" onClick={() => toggleWatch(symbol)} title="İzleme listesi">
              {watch.includes(symbol) ? '★' : '☆'}
            </button>
          </div>
          <div className="detail-overlay-body">
            <SymbolDetail {...detailProps} />
          </div>
        </div>
      )}

      {/* İlk açılış rehberi */}
      {showTour && <Tour onClose={() => setShowTour(false)} />}

      {/* Yüzen hap alt navigasyon — piyasalar elinizin altında */}
      <nav className="bottom-nav" aria-label="Ana gezinme">
        {([
          ['home', 'home', 'Ana Sayfa'],
          ['hisse', 'hisse', 'Hisseler'],
          ['kripto', 'kripto', 'Kripto'],
          ['forex', 'forex', 'Forex'],
          ['emtia', 'emtia', 'Emtia'],
          ['endeks', 'endeks', 'Endeks'],
        ] as [Tab, string, string][]).map(([id, icon, label]) => (
          <button key={id} className={tab === id ? 'nav-btn active' : 'nav-btn'} onClick={() => switchTab(id)} aria-current={tab === id ? 'page' : undefined} aria-label={label}>
            <span className="nav-icon" aria-hidden="true"><NavGlyph name={icon} /></span>
            <small>{label}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}
