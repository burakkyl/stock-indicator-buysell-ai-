import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Candle, SignalResult, SymbolDef, Timeframe, AssetClass } from './lib/types';
import { SYMBOLS, TIMEFRAMES, generateCandles, loadCandles, fmtPrice } from './lib/data';
import { computeIndicators } from './lib/indicators';
import { generateSignal } from './lib/signals';
import { generateAIReport } from './lib/ai';
import { computeRating } from './lib/rating';
import { fetchLiveHeadlines, generateMarketBrief, translateNewsItems, type NewsItem } from './lib/news';
import { cachedTfVerdicts } from './lib/multiTf';
import { marketStatus, isMarketOpen } from './lib/marketHours';
import SymbolDetail, { type OverlayVisibility } from './components/SymbolDetail';
import RatingGauge from './components/RatingGauge';
import RatingPill from './components/RatingPill';
import Sparkline from './components/Sparkline';
import NewsHub, { NewsCard } from './components/NewsHub';
import Tour, { hasSeenTour } from './components/Tour';
import CryptoPulse from './components/CryptoPulse';
import LanguagePicker from './components/LanguagePicker';
import MarketHeatmap, { type HeatmapRow } from './components/MarketHeatmap';
import { computeMarketConfidence, type BreadthRow } from './lib/fearGreed';
import { ALERT_KIND_LABEL, evaluateAlerts, loadAlerts, notifyBrowserAlert, saveAlerts, type AlertKind, type PriceAlert } from './lib/alerts';
import { loadPortfolio, savePortfolio, type PortfolioPosition } from './lib/portfolio';
import {
  detectInitialLanguage,
  ensureUiTranslations,
  getCachedUiDict,
  isRtlLanguage,
  saveLanguage,
  translateAIReport,
  translateSignalAction,
  type UiDict,
} from './lib/i18n';

type Tab = 'home' | 'hisse' | 'kripto' | 'forex' | 'emtia' | 'endeks' | 'signals' | 'ai' | 'news' | 'watch';
type MarketTab = 'hisse' | 'kripto' | 'forex' | 'emtia' | 'endeks';
type ScreenerFilter = 'tümü' | 'strongBuy' | 'strongSell' | 'rsiLow' | 'rsiHigh' | 'highVol' | 'strongTrend';
type WatchSubTab = 'watch' | 'portfolio' | 'alerts';

const LS_KEY = 'stockai-watchlist';
const LS_THEME = 'stockai-theme';

function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(LS_THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch { /* ignore */ }
  return 'light';
}

const SCREENER_FILTERS: { id: ScreenerFilter; label: string }[] = [
  { id: 'tümü', label: 'Tüm Stratejiler' },
  { id: 'strongBuy', label: 'Güçlü Al' },
  { id: 'strongSell', label: 'Güçlü Sat' },
  { id: 'rsiLow', label: 'RSI < 35 (Dip)' },
  { id: 'rsiHigh', label: 'RSI > 70 (Tepe)' },
  { id: 'highVol', label: 'Hacim > 1.5x' },
  { id: 'strongTrend', label: 'Güçlü Trend (ADX > 25)' },
];

function matchesScreener(r: { signal: SignalResult; rsi: number | null; adx: number | null; volumeRatio: number | null }, f: ScreenerFilter): boolean {
  if (f === 'tümü') return true;
  if (f === 'strongBuy') return r.signal.action === 'GÜÇLÜ AL';
  if (f === 'strongSell') return r.signal.action === 'GÜÇLÜ SAT';
  if (f === 'rsiLow') return r.rsi !== null && r.rsi < 35;
  if (f === 'rsiHigh') return r.rsi !== null && r.rsi > 70;
  if (f === 'highVol') return r.volumeRatio !== null && r.volumeRatio >= 1.5;
  if (f === 'strongTrend') return r.adx !== null && r.adx >= 25;
  return true;
}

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
  hisse: { icon: 'H', title: 'Hisseler', desc: 'BIST, NYSE · NASDAQ, XETRA, Euronext, LSE, SIX, OMX Nordic, TSE, HKEX, KRX, NSE, TSX, ASX ve B3 — 14 küresel borsa tek terminalde.', empty: 'Hisse verisi yükleniyor…' },
  kripto: { icon: 'K', title: 'Kripto Paralar', desc: 'Bitcoin, Ethereum, BNB, Solana, TON, Sui ve majör altcoinler — Binance canlı verisiyle.', empty: 'Kripto verisi yükleniyor…' },
  forex: { icon: 'F', title: 'Forex', desc: 'EUR/USD, GBP/USD, USD/JPY, USD/TRY, EUR/TRY, GBP/TRY ve majör/egzotik pariteler.', empty: 'Forex verisi yükleniyor…' },
  emtia: { icon: 'E', title: 'Emtialar', desc: 'Altın, gümüş, platin, paladyum, Brent/WTI petrol, doğalgaz ve bakır.', empty: 'Emtia verisi yükleniyor…' },
  endeks: { icon: 'EN', title: 'Dünya Endeksleri', desc: 'S&P 500, Nasdaq, Dow, Russell 2000, BIST 100, DAX, MDAX, CAC 40, FTSE 100, Euro Stoxx 50, FTSE MIB, IBEX 35, SMI, OMX 30, Nikkei, Hang Seng, KOSPI, Nifty 50, TSX, ASX 200, Bovespa.', empty: 'Endeks verisi yükleniyor…' },
};

type MarketPlace = 'tümü' | 'bist' | 'us' | 'xetra' | 'euronext' | 'lse' | 'six' | 'omx' | 'tse' | 'hkex' | 'krx' | 'nse' | 'tsx' | 'asx' | 'b3';
type MarketSort = 'rating' | 'changeDesc' | 'changeAsc' | 'priceAsc' | 'priceDesc' | 'alpha';

const MARKET_FILTERS: Record<MarketTab, { label: string; value: MarketPlace }[]> = {
  hisse: [
    { label: 'Tümü', value: 'tümü' },
    { label: 'BIST', value: 'bist' },
    { label: 'NYSE · NASDAQ', value: 'us' },
    { label: 'XETRA', value: 'xetra' },
    { label: 'Euronext', value: 'euronext' },
    { label: 'LSE', value: 'lse' },
    { label: 'SIX', value: 'six' },
    { label: 'OMX Nordic', value: 'omx' },
    { label: 'TSE', value: 'tse' },
    { label: 'HKEX', value: 'hkex' },
    { label: 'KRX', value: 'krx' },
    { label: 'NSE', value: 'nse' },
    { label: 'TSX', value: 'tsx' },
    { label: 'ASX', value: 'asx' },
    { label: 'B3', value: 'b3' },
  ],
  endeks: [
    { label: 'Tümü', value: 'tümü' },
    { label: 'BIST', value: 'bist' },
    { label: 'NYSE · NASDAQ', value: 'us' },
    { label: 'XETRA', value: 'xetra' },
    { label: 'Euronext', value: 'euronext' },
    { label: 'LSE', value: 'lse' },
    { label: 'SIX', value: 'six' },
    { label: 'OMX Nordic', value: 'omx' },
    { label: 'TSE', value: 'tse' },
    { label: 'HKEX', value: 'hkex' },
    { label: 'KRX', value: 'krx' },
    { label: 'NSE', value: 'nse' },
    { label: 'TSX', value: 'tsx' },
    { label: 'ASX', value: 'asx' },
    { label: 'B3', value: 'b3' },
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
  const [theme, setTheme] = useState<'light' | 'dark'>(loadTheme);
  const [alerts, setAlerts] = useState<PriceAlert[]>(loadAlerts);
  const [alertToast, setAlertToast] = useState<PriceAlert | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioPosition[]>(loadPortfolio);
  const [watchSubTab, setWatchSubTab] = useState<WatchSubTab>('watch');
  const [screener, setScreener] = useState<ScreenerFilter>('tümü');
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
  const [lang, setLang] = useState<string>(detectInitialLanguage);
  const [dict, setDict] = useState<UiDict>(() => getCachedUiDict(detectInitialLanguage()));
  const [langModalOpen, setLangModalOpen] = useState(false);

  const def = SYMBOLS.find((s) => s.symbol === symbol) || SYMBOLS[0];

  useEffect(() => {
    saveLanguage(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtlLanguage(lang) ? 'rtl' : 'ltr';
    let alive = true;
    setDict(getCachedUiDict(lang));
    ensureUiTranslations(lang).then((d) => { if (alive) setDict(d); });
    return () => { alive = false; };
  }, [lang]);

  useEffect(() => { localStorage.setItem(LS_KEY, JSON.stringify(watch)); }, [watch]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(LS_THEME, theme); } catch { /* ignore */ }
  }, [theme]);
  useEffect(() => { saveAlerts(alerts); }, [alerts]);
  useEffect(() => { savePortfolio(portfolio); }, [portfolio]);

  // Tarama güncellendikçe aktif alarmları kontrol et
  useEffect(() => {
    if (!alerts.some((a) => a.active)) return;
    const evalRows = scan.map((r) => ({ symbol: r.def.symbol, price: r.signal.price, rsi: r.rsi, action: r.signal.action }));
    const { updated, newlyTriggered } = evaluateAlerts(evalRows, alerts);
    if (newlyTriggered.length > 0) {
      setAlerts(updated);
      setAlertToast(newlyTriggered[0]);
      newlyTriggered.forEach(notifyBrowserAlert);
    }
  }, [scan]);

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
    loadCandles(def, tf, { bypassBreaker: true, fullHistory: true }).then((d) => { if (alive) { setCandles(d.candles); setSource(d.source); setLoading(false); } });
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
  const [translatedAi, setTranslatedAi] = useState(ai);
  useEffect(() => {
    if (!ai || lang === 'tr') { setTranslatedAi(ai); return; }
    let alive = true;
    translateAIReport(ai, lang).then((res) => { if (alive) setTranslatedAi(res); });
    return () => { alive = false; };
  }, [ai, lang]);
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
    if (screener !== 'tümü') rows = rows.filter((r) => matchesScreener(r, screener));
    return [...rows].sort((a, b) => Math.abs(b.signal.score) - Math.abs(a.signal.score));
  }, [scan, assetFilter, signalFilter, screener]);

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
  const rawHomeNews = useMemo(() => (liveNews.length ? liveNews : briefTeaser).slice(0, 8), [liveNews, briefTeaser]);
  const [homeNews, setHomeNews] = useState<NewsItem[]>(rawHomeNews);
  useEffect(() => {
    setHomeNews(rawHomeNews);
    if (!rawHomeNews.length) return;
    let alive = true;
    translateNewsItems(rawHomeNews, lang).then((tr) => { if (alive) setHomeNews(tr); });
    return () => { alive = false; };
  }, [rawHomeNews, lang]);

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
    setScreener('tümü');
  };
  const openSymbol = (s: string) => { setSymbol(s); setDetailOpen(true); };
  const toggleWatch = (s: string) => setWatch((w) => (w.includes(s) ? w.filter((x) => x !== s) : [...w, s]));
  const toggleShow = (k: keyof OverlayVisibility) => setShow((s) => ({ ...s, [k]: !s[k] }));
  const openAIReport = () => { setDetailOpen(false); switchTab('ai'); };
  const addAlert = (kind: AlertKind, targetValue?: number) => {
    setAlerts((prev) => [
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, symbol, kind, targetValue, active: true, createdAt: Date.now() },
      ...prev,
    ]);
  };
  const removeAlert = (id: string) => setAlerts((prev) => prev.filter((a) => a.id !== id));
  const addPosition = (qty: number, entryPrice: number, stopLoss: number, takeProfit: number, side: 'LONG' | 'SHORT') => {
    setPortfolio((prev) => [
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, symbol, currency: def.currency, side, qty, entryPrice, stopLoss, takeProfit, createdAt: Date.now() },
      ...prev,
    ]);
  };
  const removePosition = (id: string) => setPortfolio((prev) => prev.filter((p) => p.id !== id));

  const detailProps = {
    symbol, onSymbolChange: setSymbol, tf, onTfChange: setTf,
    candles, source, loading, def, signal, ind, ai,
    show, onToggleShow: toggleShow, watch, onToggleWatch: toggleWatch, onOpenAIReport: openAIReport,
    theme, alerts, onAddAlert: addAlert, onAddPosition: addPosition,
    lang, dict,
  };

  const fmt = (n: number | null, d = 2) => (n === null || n === undefined ? '—' : n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }));

  const heatmapRows = useMemo<HeatmapRow[]>(
    () => scan.map((r) => ({ def: r.def, price: r.signal.price, changePct: r.changePct })),
    [scan]
  );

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
    if (screener !== 'tümü') rows = rows.filter((r) => matchesScreener(r, screener));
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
            <h1 className="page-title" style={{ margin: 0 }}>{cat === 'hisse' ? dict.navStocks : cat === 'kripto' ? dict.navCrypto : cat === 'forex' ? dict.navForex : cat === 'emtia' ? dict.navCommodities : dict.navIndices} <small className="muted" style={{ fontSize: 13, fontWeight: 600 }}>({allCatRows.length})</small></h1>
            <p className="muted small" style={{ margin: '4px 0 0' }}>{meta.desc}</p>
          </div>
        </div>
        {rows.length > 0 && !rows.some((r) => isMarketOpen(r.def, now)) && (
          <p className="closed-strip" role="status">{dict.closed}</p>
        )}
        <div className="stat-strip" aria-label={dict.marketConf}>
          <div className="stat-cell"><span className="stat-num up mono">{ups}</span><span className="muted small">{dict.gainers}</span></div>
          <div className="stat-cell"><span className="stat-num down mono">{downs}</span><span className="muted small">{dict.losers}</span></div>
          <div className="stat-cell"><span className={`stat-num mono ${avg >= 0 ? 'up' : 'down'}`}>%{fmt(avg)}</span><span className="muted small">{dict.average}</span></div>
        </div>
        {mFilters.length > 0 && (
          <div className="tf-row" style={{ marginTop: 4 }}>
            {mFilters.map((f) => {
              const cnt = f.value === 'tümü' ? allCatRows.length : (countsByExchange.get(f.value) ?? 0);
              return (
                <button key={f.value} className={marketFilter === f.value ? 'chip active' : 'chip'} onClick={() => setMarketFilter(f.value)}>
                  {f.value === 'tümü' ? dict.all : f.label} ({cnt})
                </button>
              );
            })}
          </div>
        )}
        <div className="tf-row chip-scroll" style={{ marginTop: 4 }}>
          {TIMEFRAMES.map((t) => (
            <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
          ))}
        </div>
        <div className="tf-row chip-scroll" aria-label={dict.allStrategies}>
          {SCREENER_FILTERS.map((f) => {
            const lbl = f.id === 'tümü' ? dict.allStrategies : f.id === 'strongBuy' ? dict.strongBuy : f.id === 'strongSell' ? dict.strongSell : f.id === 'rsiLow' ? dict.rsiLow : f.id === 'rsiHigh' ? dict.rsiHigh : f.id === 'highVol' ? dict.highVol : dict.strongTrend;
            return (
              <button key={f.id} className={screener === f.id ? 'chip active' : 'chip'} onClick={() => setScreener(f.id)}>{lbl}</button>
            );
          })}
        </div>
        <div className="market-tools">
          <input
            type="text"
            className="market-filter-input"
            value={marketQuery}
            onChange={(e) => setMarketQuery(e.target.value)}
            placeholder={dict.searchPlaceholder}
            aria-label={dict.searchPlaceholder}
          />
          <select className="market-sort-select" value={marketSort} onChange={(e) => setMarketSort(e.target.value as MarketSort)} aria-label={dict.sortRating}>
            <option value="rating">{dict.sortRating}</option>
            <option value="changeDesc">{dict.sortChangeDesc}</option>
            <option value="changeAsc">{dict.sortChangeAsc}</option>
            <option value="priceAsc">{dict.sortPriceAsc}</option>
            <option value="priceDesc">{dict.sortPriceDesc}</option>
            <option value="alpha">{dict.sortAlpha}</option>
          </select>
        </div>
        {scanning && rows.length === 0 && (
          <div className="list" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton-card"><div className="skeleton skeleton-line w-60" /><div className="skeleton skeleton-line w-90" /></div>
            ))}
          </div>
        )}
        <p className="muted small" style={{ margin: '6px 2px 8px' }}>{rows.length} {dict.listedUnits}</p>
        <MarketHeatmap
          rows={rows.map((r) => ({ def: r.def, price: r.signal.price, changePct: r.changePct }))}
          onOpenSymbol={openSymbol}
          dict={dict}
          lockedExchange={marketFilter !== 'tümü' ? marketFilter : 'all'}
          title={dict.heatmapTitle}
        />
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
                {!isMarketOpen(r.def, now) && <span className="pill sm closed-pill">{dict.closed}</span>}
                <RatingPill value={r.rating.value} />
                <span className="pill sm" style={{ color: actionColor(r.signal.action) }}>{translateSignalAction(r.signal.action, dict)}</span>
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
          <svg className="logo-mark" viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">
            <defs>
              <linearGradient id="sbBg" x1="3" y1="2" x2="37" y2="38" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#101e3a" />
                <stop offset="60%" stopColor="#091224" />
                <stop offset="100%" stopColor="#050a14" />
              </linearGradient>
              <linearGradient id="sbWingA" x1="8" y1="27" x2="22" y2="12" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#60a5fa" />
              </linearGradient>
              <linearGradient id="sbWingB" x1="22" y1="11" x2="31" y2="16" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#059669" />
                <stop offset="100%" stopColor="#34d399" />
              </linearGradient>
            </defs>
            <rect x="1" y="1" width="38" height="38" rx="9.5" fill="url(#sbBg)" stroke="rgba(148,163,184,0.28)" strokeWidth="1" />
            <path d="M9 26.5 L15.2 17 L19.8 21 L14 29.5 Z" fill="url(#sbWingA)" />
            <path d="M16.8 29.5 L26 11.5 L31 11.5 L22 29.5 Z" fill="#f8fafc" />
            <path d="M22.2 11.5 L31 11.5 L29 16 L25.6 16 Z" fill="url(#sbWingB)" />
            <path d="M9 31.2 L31 31.2" stroke="rgba(148,163,184,0.32)" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <span className="logo-text">
            <span className="logo-word">Stock<b>AI</b></span>
            <em>BUYSELL</em>
          </span>
        </div>
        <div className="top-actions">
          <span className="badge"><i className={source === 'canlı' ? 'live-dot' : 'live-dot sim'} aria-hidden="true" />{source === 'canlı' ? dict.liveData : dict.simData} · {tf}</span>
          <button
            className="lang-pill"
            onClick={() => setLangModalOpen(true)}
            title={dict.chooseLanguage}
            aria-label={dict.chooseLanguage}
          >
            🌐 {lang.toUpperCase()}
          </button>
          <button
            className="icon-btn"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            title={theme === 'dark' ? 'Light' : 'Dark'}
            aria-label="Theme"
          >
            {theme === 'dark' ? (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>
            )}
          </button>
          <button className="icon-btn" onClick={runScan} title={dict.refresh} aria-label={dict.refresh}>↻</button>
          <button className="icon-btn" onClick={() => setShowTour(true)} title="?" aria-label="?">?</button>
        </div>
      </header>

      {alertToast && (
        <div className="alert-toast" role="status">
          <button className="alert-toast-main" onClick={() => { openSymbol(alertToast.symbol); setAlertToast(null); }}>
            <strong>🔔 Alarm Tetiklendi: {alertToast.symbol}</strong>
            <span>{ALERT_KIND_LABEL[alertToast.kind]} {alertToast.triggeredPrice ? `• Fiyat ${fmtPrice(alertToast.triggeredPrice)}` : ''}</span>
          </button>
          <button className="icon-btn" onClick={() => setAlertToast(null)} aria-label="Kapat">✕</button>
        </div>
      )}

      <main className="content">
        {/* Üstte arama */}
        <div className="search-wrap">
          <div className="search-box">
            <span className="search-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.searchPlaceholder}
              aria-label={dict.searchPlaceholder}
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
              <span className="hero-eyebrow">{dict.heroEyebrow}</span>
              <h1>{dict.heroTitleA} <em>{dict.heroTitleB}</em></h1>
              <p>{SYMBOLS.length} {dict.heroSubSuffix}</p>
              {closedTitles.length > 0 && (
                <p className="closed-strip" role="status">{dict.currentlyClosed} <strong>{closedTitles.join(', ')}</strong></p>
              )}
              <div className="tf-row">
                {TIMEFRAMES.map((t) => (
                  <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
                ))}
              </div>
            </section>

            {confidence && (
              <section className="conf-panel" aria-label={dict.marketConf}>
                <div className="conf-head">
                  <div>
                    <span className="conf-title">{dict.marketConf}</span>
                    <span className="conf-sub">{dict.marketConfSub}</span>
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
              <section className="summary-panel" aria-label={dict.aiSummaryTitle}>
                <div className="summary-head">
                  <span className="summary-title">{dict.aiSummaryTitle}</span>
                  <span className="summary-note">{homeSummary.rows} · {tf}</span>
                </div>
                <div className="summary-stats">
                  <div className={`summary-cell ${homeSummary.pctBuy >= homeSummary.pctSell ? 'up' : 'down'}`}>
                    <div className="summary-num">%{homeSummary.pctBuy}</div><div className="summary-label">{dict.buy}</div>
                  </div>
                  <div className={`summary-cell ${homeSummary.pctSell >= homeSummary.pctBuy ? 'down' : 'up'}`}>
                    <div className="summary-num">%{homeSummary.pctSell}</div><div className="summary-label">{dict.sell}</div>
                  </div>
                  <div className="summary-cell">
                    <div className="summary-num">%{homeSummary.pctNeu}</div><div className="summary-label">{dict.neutral}</div>
                  </div>
                  <div className="summary-cell">
                    <div className="summary-num">{homeSummary.rows}</div><div className="summary-label">Σ</div>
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
            <div className="quick-actions" aria-label="Quick actions">
              {([
                ['signals', dict.quickSignals, <path key="i" d="M3 12h4l2-7 4 14 2-7h6" />],
                ['ai', dict.quickAi, <g key="i"><rect x="7" y="7" width="10" height="10" rx="2.5" /><path d="M9 2v2.5M15 2v2.5M9 19.5V22M15 19.5V22M2 9h2.5M2 15h2.5M19.5 9H22M19.5 15H22" /></g>],
                ['news', dict.quickNews, <g key="i"><path d="M4 6h16M4 12h16M4 18h10" /></g>],
                ['watch', dict.quickWatch, <path key="i" d="M12 3l2.7 5.6 6.1.7-4.6 4.1 1.2 6-5.4-3-5.4 3 1.2-6L4.2 9.3l6.1-.7L12 3z" strokeLinejoin="round" />],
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
            <h2 className="section-title">{dict.gainersLosers}</h2>
            <div className="movers">
              <div className="movers-col">
                <div className="movers-head up"><span>▲ {dict.gainers}</span><small>{tf}</small></div>
                {movers.gainers.map((r) => (
                  <button key={r.def.symbol} className="mover-row" onClick={() => openSymbol(r.def.symbol)}>
                    <span className="mover-sym"><strong>{r.def.symbol}</strong><small>{r.def.name}</small></span>
                    <span className="pct-pill up">▲ %{fmt(Math.abs(r.changePct ?? 0))}</span>
                  </button>
                ))}
                {!scanning && movers.gainers.length === 0 && <p className="muted small">—</p>}
              </div>
              <div className="movers-col">
                <div className="movers-head down"><span>▼ {dict.losers}</span><small>{tf}</small></div>
                {movers.losers.map((r) => (
                  <button key={r.def.symbol} className="mover-row" onClick={() => openSymbol(r.def.symbol)}>
                    <span className="mover-sym"><strong>{r.def.symbol}</strong><small>{r.def.name}</small></span>
                    <span className="pct-pill down">▼ %{fmt(Math.abs(r.changePct ?? 0))}</span>
                  </button>
                ))}
                {!scanning && movers.losers.length === 0 && <p className="muted small">—</p>}
              </div>
            </div>

            {/* Piyasa Genel Görünümü — Tüm Borsalar Yeşil / Kırmızı Isı Haritası */}
            <h2 className="section-title">{dict.heatmapTitle} <small>({dict.heatmapExchanges})</small></h2>
            <MarketHeatmap rows={heatmapRows} onOpenSymbol={openSymbol} dict={dict} />

            {/* Kripto nabzı */}
            <h2 className="section-title">{dict.cryptoPulse}</h2>
            <CryptoPulse onOpenSymbol={openSymbol} />

            <h2 className="section-title">{dict.signalsToday} <small>({tf})</small></h2>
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
                      <span className="pill" style={{ background: actionColor(r.signal.action) + '22', color: actionColor(r.signal.action) }}>{translateSignalAction(r.signal.action, dict)}</span>
                      <RatingPill value={computeRating(r.signal).value} />
                    </div>
                  </div>
                  <div className="price-row">
                    <span className="price">{fmtPrice(r.signal.price)} {r.def.currency}</span>
                    <span className={r.changePct !== null && r.changePct >= 0 ? 'up' : 'down'}>{r.changePct !== null ? `%${fmt(r.changePct)}` : ''}</span>
                  </div>
                  <div className="opp-sparkline"><Sparkline prices={r.candles.map((c) => c.close)} color={r.changePct !== null && r.changePct >= 0 ? '#0f7a4d' : '#b4233a'} /></div>
                  <div className="meter"><i style={{ width: `${r.signal.confidence}%`, background: actionColor(r.signal.action) }} /></div>
                  <div className="muted small">{dict.confidence} %{r.signal.confidence} • {dict.score} {r.signal.score} • SL {fmtPrice(r.signal.stopLoss)} • TP {fmtPrice(r.signal.takeProfit)}</div>
                </button>
              ))}
            </div>

            <h2 className="section-title">{dict.cheapestStocks}</h2>
            {!scanning && cheapest.length === 0 && <p className="muted">—</p>}
            <div className="list">
              {cheapest.map((r) => (
                <button key={r.def.symbol} className="row" onClick={() => openSymbol(r.def.symbol)}>
                  <div><strong>{r.def.symbol}</strong><span className="muted">{r.def.name}</span></div>
                <div className="row-right">
                  <strong>{fmtPrice(r.signal.price)} {r.def.currency}</strong>
                  <RatingPill value={computeRating(r.signal).value} />
                  <span className="pill sm" style={{ color: actionColor(r.signal.action) }}>{translateSignalAction(r.signal.action, dict)}</span>
                </div>
                </button>
              ))}
            </div>
            </div>
            <aside className="home-side" aria-label={dict.marketNews}>
              <section className="side-panel side-sell">
                <div className="side-head">
                  <span className="side-title">▼ {dict.strongSells}</span>
                  <small>{allTfLists.strictSell.length ? `${allTfLists.strictSell.length} · 6/6` : '5/6'}</small>
                </div>
                {(allTfLists.strictSell.length ? allTfLists.strictSell : allTfLists.softSell).slice(0, 5).map((r) => renderAlignmentPill(r, 'sell'))}
                {!allTfLists.strictSell.length && !allTfLists.softSell.length && <p className="muted small side-empty">—</p>}
              </section>

              <section className="side-panel side-buy">
                <div className="side-head">
                  <span className="side-title">▲ {dict.strongBuys}</span>
                  <small>{allTfLists.strictBuy.length ? `${allTfLists.strictBuy.length} · 6/6` : '5/6'}</small>
                </div>
                {(allTfLists.strictBuy.length ? allTfLists.strictBuy : allTfLists.softBuy).slice(0, 5).map((r) => renderAlignmentPill(r, 'buy'))}
                {!allTfLists.strictBuy.length && !allTfLists.softBuy.length && <p className="muted small side-empty">—</p>}
              </section>

              <section className="side-panel side-news" aria-label={dict.marketNews}>
                <div className="side-head">
                  <span className="side-title"><span className="live-dot" aria-hidden="true" /> {dict.marketNews}</span>
                  <button className="side-all" onClick={() => switchTab('news')}>{dict.allBtn}</button>
                </div>
                <div className="side-news-list">
                  {homeNews.length === 0 && <p className="muted small">{dict.loading}</p>}
                  {homeNews.map((item) => <NewsCard key={item.id} item={item} onOpenSymbol={openSymbol} lang={lang} dict={dict} />)}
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
            <h1 className="page-title">{dict.allSignalsTitle}</h1>
            <p className="page-hint">{SYMBOLS.length} · {dict.allSignalsHint}</p>
            <div className="tf-row">
              {TIMEFRAMES.map((t) => (
                <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
              ))}
            </div>
            <div className="tf-row">
              {(['tümü', 'kripto', 'forex', 'hisse', 'emtia', 'endeks'] as const).map((a) => (
                <button key={a} className={assetFilter === a ? 'chip active' : 'chip'} onClick={() => setAssetFilter(a)}>{a === 'tümü' ? dict.all : a}</button>
              ))}
            </div>
            <div className="tf-row">
              {(['tümü', 'AL', 'SAT'] as const).map((a) => (
                <button key={a} className={signalFilter === a ? 'chip active' : 'chip'} onClick={() => setSignalFilter(a)}>{a === 'tümü' ? dict.all : a === 'AL' ? dict.buy : dict.sell}</button>
              ))}
            </div>
            <div className="tf-row chip-scroll" aria-label={dict.allStrategies}>
              {SCREENER_FILTERS.map((f) => {
                const lbl = f.id === 'tümü' ? dict.allStrategies : f.id === 'strongBuy' ? dict.strongBuy : f.id === 'strongSell' ? dict.strongSell : f.id === 'rsiLow' ? dict.rsiLow : f.id === 'rsiHigh' ? dict.rsiHigh : f.id === 'highVol' ? dict.highVol : dict.strongTrend;
                return (
                  <button key={f.id} className={screener === f.id ? 'chip active' : 'chip'} onClick={() => setScreener(f.id)}>{lbl}</button>
                );
              })}
            </div>
            <div className="list">
              {filteredScan.map((r) => (
                <button key={r.def.symbol} className="row" onClick={() => openSymbol(r.def.symbol)}>
                  <div><strong>{r.def.symbol}{!isMarketOpen(r.def, now) && <em className="closed-inline">{dict.closed}</em>}</strong><span className="muted">{r.def.name} • {r.def.asset} • {dict.confidence} %{r.signal.confidence}</span></div>
                  <div className="row-right">
                    <strong>{fmtPrice(r.signal.price)}</strong>
                    <RatingPill value={computeRating(r.signal).value} />
                    <span className="pill sm" style={{ color: actionColor(r.signal.action) }}>{translateSignalAction(r.signal.action, dict)}</span>
                    {!isMarketOpen(r.def, now) && <span className="pill sm closed-pill">{dict.closed}</span>}
                  </div>
                </button>
              ))}
              {filteredScan.length === 0 && <p className="muted">—</p>}
            </div>
          </>
        )}

        {tab === 'news' && (
          <NewsHub rows={newsRows} tf={tf} onOpenSymbol={openSymbol} initialLive={liveNews} onLiveLoaded={setLiveNews} lang={lang} dict={dict} />
        )}

        {tab === 'ai' && (
          <>
            <h1 className="page-title">{dict.aiEvalTitle}</h1>
            <p className="page-hint">{dict.aiEvalHint}</p>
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
            {!translatedAi || !signal || !rating ? <p className="muted">{dict.loading}</p> : (
              <div className="ai-report">
                <div className="ai-score">
                  <div className="score-ring" style={{ '--p': translatedAi.score } as any}><strong>{translatedAi.score}</strong><span>/100</span></div>
                  <div>
                    <h2>{translatedAi.verdict}</h2>
                    <p className="muted">{def.symbol} • {def.name}</p>
                    <span className="pill">{translatedAi.riskLevel}</span>
                  </div>
                </div>

                <div className="rating-panel">
                  <RatingGauge rating={rating.value} />
                  <div className="rating-panel-info">
                    <h3>5/5</h3>
                    <p className="rating-panel-text" style={{ color: rating.band.color }}>{rating.text}</p>
                    <p className="muted small">{rating.band.description}</p>
                  </div>
                </div>

                <p className="ai-summary">{translatedAi.summary}</p>
                <div className="ai-block highlight"><pre className="plan-text">{translatedAi.planText}</pre></div>
                <div className="ai-block"><h3>{dict.trend}</h3><p>{translatedAi.trendText}</p></div>
                <div className="ai-block"><h3>Momentum</h3><p>{translatedAi.momentumText}</p></div>
                <div className="ai-block"><h3>{dict.volatility}</h3><p>{translatedAi.volatilityText}</p></div>
                <div className="ai-block"><p>{translatedAi.levelsText}</p></div>
                <div className="ai-cols">
                  <div className="ai-block"><h3>{dict.pros}</h3><ul>{translatedAi.pros.map((p) => <li key={p}>{p}</li>)}</ul></div>
                  <div className="ai-block"><h3>{dict.cons}</h3><ul>{translatedAi.cons.map((p) => <li key={p}>{p}</li>)}</ul></div>
                </div>
                <div className="ai-block highlight"><h3>{dict.suggestedApproach}</h3><p>{translatedAi.suggestedAction}</p></div>
                <button className="btn-primary" onClick={() => openSymbol(symbol)}>{dict.openChartBtn}</button>
              </div>
            )}
          </>
        )}

        {tab === 'watch' && (
          <>
            <h1 className="page-title">{dict.watchTitle}</h1>
            <p className="page-hint">{dict.watchHint}</p>
            <div className="segmented-tabs" role="tablist" aria-label={dict.watchTitle}>
              <button role="tab" aria-selected={watchSubTab === 'watch'} className={watchSubTab === 'watch' ? 'seg-btn active' : 'seg-btn'} onClick={() => setWatchSubTab('watch')}>
                {dict.tabWatch} ({watch.length})
              </button>
              <button role="tab" aria-selected={watchSubTab === 'portfolio'} className={watchSubTab === 'portfolio' ? 'seg-btn active' : 'seg-btn'} onClick={() => setWatchSubTab('portfolio')}>
                {dict.tabPortfolio} ({portfolio.length})
              </button>
              <button role="tab" aria-selected={watchSubTab === 'alerts'} className={watchSubTab === 'alerts' ? 'seg-btn active' : 'seg-btn'} onClick={() => setWatchSubTab('alerts')}>
                {dict.tabAlerts} ({alerts.filter((a) => a.active).length})
              </button>
            </div>

            {watchSubTab === 'watch' && (
              <>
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
                        <button className="icon-btn" onClick={() => toggleWatch(s)} aria-label="Listeden çıkar">✕</button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {watchSubTab === 'portfolio' && (
              <>
                {portfolio.length === 0 && (
                  <p className="muted">Henüz sanal pozisyon yok. Herhangi bir sembolün detay sayfasında “Pozisyon & Risk Hesaplayıcı” üzerinden pozisyon ekleyebilirsiniz.</p>
                )}
                <div className="list">
                  {portfolio.map((p) => {
                    const r = scan.find((x) => x.def.symbol === p.symbol);
                    const curPrice = r?.signal.price ?? p.entryPrice;
                    const diff = p.side === 'LONG' ? curPrice - p.entryPrice : p.entryPrice - curPrice;
                    const pnl = diff * p.qty;
                    const pnlPct = p.entryPrice > 0 ? (diff / p.entryPrice) * 100 : 0;
                    return (
                      <div key={p.id} className="row static">
                        <button className="row-main" onClick={() => openSymbol(p.symbol)}>
                          <strong>{p.symbol} <em className={`side-badge ${p.side.toLowerCase()}`}>{p.side}</em></strong>
                          <span className="muted">{p.qty} adet · Giriş {fmtPrice(p.entryPrice)} · Güncel {fmtPrice(curPrice)} {p.currency}</span>
                        </button>
                        <div className="row-tags">
                          <span className={`pill sm mono ${pnl >= 0 ? 'up' : 'down'}`}>
                            {pnl >= 0 ? '+' : '−'}{fmtPrice(Math.abs(pnl))} ({pnlPct >= 0 ? '+' : ''}{fmt(pnlPct)}%)
                          </span>
                        </div>
                        <button className="icon-btn" onClick={() => removePosition(p.id)} aria-label="Pozisyonu kapat">✕</button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {watchSubTab === 'alerts' && (
              <>
                {alerts.length === 0 && (
                  <p className="muted">Henüz alarm yok. Herhangi bir sembolün detay sayfasında 🔔 simgesine dokunarak fiyat veya RSI/sinyal alarmı kurabilirsiniz.</p>
                )}
                <div className="list">
                  {alerts.map((a) => (
                    <div key={a.id} className="row static">
                      <button className="row-main" onClick={() => openSymbol(a.symbol)}>
                        <strong>{a.symbol} {!a.active && <em className="closed-inline">TETİKLENDİ</em>}</strong>
                        <span className="muted">
                          {ALERT_KIND_LABEL[a.kind]}
                          {a.targetValue !== undefined ? ` (${fmtPrice(a.targetValue)})` : ''}
                          {a.triggeredPrice !== undefined ? ` · Tetik fiyatı: ${fmtPrice(a.triggeredPrice)}` : ''}
                        </span>
                      </button>
                      <span className={`pill sm ${a.active ? 'up' : ''}`}>{a.active ? 'Aktif' : 'Tamamlandı'}</span>
                      <button className="icon-btn" onClick={() => removeAlert(a.id)} aria-label="Alarmı sil">✕</button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        <p className="disclaimer">{dict.disclaimerText}</p>
      </main>

      {/* Tam ekran detay sayfası */}
      {detailOpen && (
        <div className="detail-overlay" role="dialog" aria-modal="true" aria-label={`${def.symbol}`}>
          <div className="detail-overlay-bar">
            <button className="back-btn" onClick={() => setDetailOpen(false)}>{dict.back}</button>
            <strong>{def.symbol} • {def.name}</strong>
            <button className="icon-btn" onClick={() => toggleWatch(symbol)} title={dict.tabWatch}>
              {watch.includes(symbol) ? '★' : '☆'}
            </button>
          </div>
          <div className="detail-overlay-body">
            <SymbolDetail {...detailProps} />
          </div>
        </div>
      )}

      {/* Dil Seçici (77 Google Play Store dili) */}
      <LanguagePicker
        open={langModalOpen}
        currentLang={lang}
        title={dict.chooseLanguage}
        searchPlaceholder={dict.languageSearch}
        onSelect={setLang}
        onClose={() => setLangModalOpen(false)}
      />

      {/* İlk açılış rehberi */}
      {showTour && <Tour onClose={() => setShowTour(false)} lang={lang} />}

      {/* Yüzen hap alt navigasyon — piyasalar elinizin altında */}
      <nav className="bottom-nav" aria-label="Main navigation">
        {([
          ['home', 'home', dict.navHome],
          ['hisse', 'hisse', dict.navStocks],
          ['kripto', 'kripto', dict.navCrypto],
          ['forex', 'forex', dict.navForex],
          ['emtia', 'emtia', dict.navCommodities],
          ['endeks', 'endeks', dict.navIndices],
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
