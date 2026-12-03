import { useEffect, useMemo, useState } from 'react';
import type { Candle, SignalResult, SymbolDef, Timeframe, AssetClass } from './lib/types';
import { SYMBOLS, TIMEFRAMES, loadCandles, fmtPrice } from './lib/data';
import { computeIndicators } from './lib/indicators';
import { generateSignal } from './lib/signals';
import { generateAIReport } from './lib/ai';
import { computeRating } from './lib/rating';
import { fetchLiveHeadlines, generateMarketBrief, type NewsItem } from './lib/news';
import { cachedTfVerdicts } from './lib/multiTf';
import { marketStatus, isMarketOpen } from './lib/marketHours';
import SymbolDetail, { type OverlayVisibility } from './components/SymbolDetail';
import RatingGauge from './components/RatingGauge';
import NewsHub, { NewsCard } from './components/NewsHub';
import Tour, { hasSeenTour } from './components/Tour';

type Tab = 'home' | 'hisse' | 'kripto' | 'forex' | 'emtia' | 'signals' | 'ai' | 'news' | 'watch';
type MarketTab = 'hisse' | 'kripto' | 'forex' | 'emtia';

const LS_KEY = 'stockai-watchlist';

function loadWatch(): string[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '["BTC/USDT","XAU/USD","THYAO"]'); } catch { return ['BTC/USDT', 'XAU/USD', 'THYAO']; }
}

function actionColor(a: string) {
  if (a.includes('GÜÇLÜ AL')) return '#34d399';
  if (a === 'AL') return '#6ee7b7';
  if (a.includes('GÜÇLÜ SAT')) return '#fb7185';
  if (a === 'SAT') return '#fda4af';
  return '#8b98af';
}

const MARKET_META: Record<MarketTab, { icon: string; title: string; desc: string; empty: string }> = {
  hisse: { icon: '📈', title: 'Hisseler', desc: 'ABD ve BIST büyükleri — fiyat, değişim, 5/5 AI puanı ve sinyal tek satırda.', empty: 'Hisse verisi yükleniyor…' },
  kripto: { icon: '₿', title: 'Kripto Paralar', desc: 'Bitcoin, Ethereum ve büyük coinler — Binance canlı verisiyle (mümkünse).', empty: 'Kripto verisi yükleniyor…' },
  forex: { icon: '💱', title: 'Forex', desc: 'EUR/USD, GBP/USD, USD/JPY, USD/TRY, EUR/TRY — majör pariteler.', empty: 'Forex verisi yükleniyor…' },
  emtia: { icon: '🛢️', title: 'Emtialar', desc: 'Altın, gümüş ve Brent petrol — güvenli liman ve enerji nabzı.', empty: 'Emtia verisi yükleniyor…' },
};

interface ScanRow { def: SymbolDef; candles: Candle[]; signal: SignalResult; changePct: number | null; rsi: number | null; adx: number | null; volumeRatio: number | null; atrPct: number | null }
interface AlignmentEntry { def: SymbolDef; buyCount: number; sellCount: number; strength: number }

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [symbol, setSymbol] = useState('BTC/USDT');
  const [tf, setTf] = useState<Timeframe>('1h');
  const [candles, setCandles] = useState<Candle[]>([]);
  const [source, setSource] = useState<'canlı' | 'simüle'>('simüle');
  const [loading, setLoading] = useState(false);
  const [scan, setScan] = useState<ScanRow[]>([]);
  const [scanning, setScanning] = useState(false);
  const [watch, setWatch] = useState<string[]>(loadWatch);
  const [show, setShow] = useState<OverlayVisibility>({ ema: true, bb: true, vwap: false, ichimoku: false, sar: false });
  const [assetFilter, setAssetFilter] = useState<'tümü' | 'kripto' | 'forex' | 'hisse' | 'emtia'>('tümü');
  const [signalFilter, setSignalFilter] = useState<'tümü' | 'AL' | 'SAT'>('tümü');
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
    loadCandles(def, tf).then((d) => { if (alive) { setCandles(d.candles); setSource(d.source); setLoading(false); } });
    return () => { alive = false; };
  }, [symbol, tf]);

  // Tüm piyasayı GERÇEK veriyle tara (Binance + Yahoo; olmazsa sentetik) — 90sn önbellekli
  const runScan = () => setScanNonce((n) => n + 1);
  useEffect(() => {
    let alive = true;
    setScanning(true);
    const rows: ScanRow[] = [];
    let i = 0;
    const step = async () => {
      if (!alive) return;
      const batch = SYMBOLS.slice(i, i + 6);
      const results = await Promise.all(batch.map(async (d) => {
        const { candles: c } = await loadCandles(d, tf);
        const s = generateSignal(c);
        const ind = computeIndicators(c);
        return { def: d, candles: c, signal: s, changePct: ind.changePct, rsi: ind.rsi, adx: ind.adx, volumeRatio: ind.volumeRatio, atrPct: ind.atrPct } as ScanRow;
      }));
      rows.push(...results);
      i += 6;
      if (!alive) return;
      setScan([...rows]);
      if (i < SYMBOLS.length) setTimeout(step, 0);
      else setScanning(false);
    };
    step();
    return () => { alive = false; };
  }, [tf, scanNonce]);

  // 6/6 vade uyumunu tüm semboller için (bir kez, parçalı)
  useEffect(() => {
    let cancelled = false;
    const out: Record<string, AlignmentEntry> = {};
    let i = 0;
    const step = () => {
      const batch = SYMBOLS.slice(i, i + 6);
      for (const d of batch) {
        const v = cachedTfVerdicts(d);
        const buyCount = v.filter((x) => x.score >= 15).length;
        const sellCount = v.filter((x) => x.score <= -15).length;
        const strength = buyCount >= sellCount ? Math.min(...v.map((x) => x.score)) : Math.max(...v.map((x) => x.score));
        out[d.symbol] = { def: d, buyCount, sellCount, strength };
      }
      i += 6;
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
  const opportunities = useMemo(
    () => [...openRows].filter((r) => r.signal.action !== 'BEKLE').sort((a, b) => b.signal.confidence - a.signal.confidence).slice(0, 6),
    [openRows]
  );
  const cheapest = useMemo(
    () => [...openRows].filter((r) => r.def.asset === 'hisse').sort((a, b) => a.signal.price - b.signal.price).slice(0, 8),
    [openRows]
  );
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
  const rankedOpen = useMemo(() => ranked.filter((r) => isMarketOpen(r.def, now)), [ranked, now]);
  const strongBuys = useMemo(() => rankedOpen.filter((r) => r.rating.value >= 4).slice(0, 6), [rankedOpen]);
  const spotlight = useMemo(
    () => rankedOpen.find((r) => r.signal.action !== 'BEKLE' && r.rating.value >= 4)
      ?? rankedOpen.find((r) => r.signal.action !== 'BEKLE')
      ?? rankedOpen[0] ?? null,
    [rankedOpen]
  );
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
  const homeNews = useMemo(() => (liveNews.length ? liveNews : briefTeaser).slice(0, 4), [liveNews, briefTeaser]);

  // 6/6 (veya 5/6) vade uyumu listeleri
  const allTfLists = useMemo(() => {
    const rows = Object.values(align).filter((r) => isMarketOpen(r.def, now));
    const strictBuy = rows.filter((r) => r.buyCount === 6).sort((a, b) => b.strength - a.strength);
    const strictSell = rows.filter((r) => r.sellCount === 6).sort((a, b) => a.strength - b.strength);
    const softBuy = strictBuy.length === 0 ? rows.filter((r) => r.buyCount >= 5).sort((a, b) => b.buyCount - a.buyCount || b.strength - a.strength) : [];
    const softSell = strictSell.length === 0 ? rows.filter((r) => r.sellCount >= 5).sort((a, b) => b.sellCount - a.sellCount || a.strength - b.strength) : [];
    return { strictBuy, strictSell, softBuy, softSell };
  }, [align, now]);

  const openSymbol = (s: string) => { setSymbol(s); setDetailOpen(true); };
  const toggleWatch = (s: string) => setWatch((w) => (w.includes(s) ? w.filter((x) => x !== s) : [...w, s]));
  const toggleShow = (k: keyof OverlayVisibility) => setShow((s) => ({ ...s, [k]: !s[k] }));
  const openAIReport = () => { setDetailOpen(false); setTab('ai'); };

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
    const rows = ranked.filter((r) => r.def.asset === cat as AssetClass);
    const ups = rows.filter((r) => (r.changePct ?? 0) >= 0).length;
    const downs = rows.length - ups;
    const avg = rows.length ? rows.reduce((a, r) => a + (r.changePct ?? 0), 0) / rows.length : 0;
    return (
      <>
        <div className="market-hero">
          <span className="market-hero-icon">{meta.icon}</span>
          <div className="market-hero-text">
            <h1 className="page-title" style={{ margin: 0 }}>{meta.title}</h1>
            <p className="muted small" style={{ margin: '4px 0 0' }}>{meta.desc}</p>
          </div>
        </div>
        {!rows.some((r) => isMarketOpen(r.def, now)) && (
          <p className="closed-strip" role="status">🔒 Bu piyasa şu an kapalı — gösterilen fiyatlar son kapanış verisidir, sinyaller gün içi taze değildir.</p>
        )}
        <div className="stat-strip" aria-label="Piyasa özeti">
          <div className="stat-cell"><span className="stat-num up mono">{ups}</span><span className="muted small">Yükselen</span></div>
          <div className="stat-cell"><span className="stat-num down mono">{downs}</span><span className="muted small">Düşen</span></div>
          <div className="stat-cell"><span className={`stat-num mono ${avg >= 0 ? 'up' : 'down'}`}>%{fmt(avg)}</span><span className="muted small">Ortalama</span></div>
        </div>
        <div className="tf-row" style={{ marginTop: 4 }}>
          {TIMEFRAMES.map((t) => (
            <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
          ))}
        </div>
        {scanning && rows.length === 0 && (
          <div className="list" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton-card"><div className="skeleton skeleton-line w-60" /><div className="skeleton skeleton-line w-90" /></div>
            ))}
          </div>
        )}
        <div className="list">
          {rows.map((r) => (
            <button key={r.def.symbol} className="row market-row" onClick={() => openSymbol(r.def.symbol)}>
              <div className="market-row-id">
                <strong>{r.def.symbol}</strong>
                <span className="muted">{r.def.name}</span>
              </div>
              <div className="market-row-mid">
                <span className={`mono market-price ${(r.changePct ?? 0) >= 0 ? 'up' : 'down'}`}>{fmtPrice(r.signal.price)}</span>
                <span className={`muted small mono ${(r.changePct ?? 0) >= 0 ? 'up' : 'down'}`}>{(r.changePct ?? 0) >= 0 ? '▲' : '▼'} %{fmt(Math.abs(r.changePct ?? 0))}</span>
              </div>
              <div className="market-row-right">
                {!isMarketOpen(r.def, now) && <span className="pill sm closed-pill">Kapalı</span>}
                <span className="pill sm" style={{ background: r.rating.band.color + '22', color: r.rating.band.color }}>
                  {r.rating.value.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5
                </span>
                <span className="pill sm" style={{ color: actionColor(r.signal.action) }}>{r.signal.action}</span>
              </div>
            </button>
          ))}
          {!scanning && rows.length === 0 && <p className="muted">{meta.empty}</p>}
        </div>
        <p className="muted small" style={{ marginTop: 10 }}>Sıralama: 5 üzerinden AI puanına göre. Bir birime dokunun → grafik + AI yorumu + 6 vade AL/SAT renkleri.</p>
      </>
    );
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo" aria-label="StockAI BuySell">
          <svg className="logo-mark" viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
            <rect x="2" y="2" width="36" height="36" rx="11" fill="#f0b90b" />
            <path d="M12 25.5 18 19l5 5 8.5-9.5" fill="none" stroke="#0b0e11" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="31.5" cy="14.5" r="2.3" fill="#0b0e11" />
          </svg>
          <span className="logo-text">StockAI<em>BuySell</em></span>
        </div>
        <div className="top-actions">
          <span className="badge"><i className={source === 'canlı' ? 'live-dot' : 'live-dot sim'} aria-hidden="true" />{source === 'canlı' ? 'Canlı · Binance' : 'Simüle veri'} · {tf}</span>
          <button className="icon-btn" onClick={runScan} title="Yenile" aria-label="Verileri yenile">↻</button>
          <button className="icon-btn" onClick={() => setShowTour(true)} title="Nasıl kullanılır?" aria-label="Nasıl kullanılır?">?</button>
        </div>
      </header>

      <main className="content">
        {/* 🔍 Üstte arama */}
        <div className="search-wrap">
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Sembol veya isim ara… (ör. THYAO, BTC, Apple, altın)"
              aria-label="Sembol ara"
              autoComplete="off"
            />
            {search && <button className="search-clear" onClick={() => setSearch('')} aria-label="Temizle">✕</button>}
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
              <span className="hero-eyebrow">⚡ AI destekli piyasa radarı</span>
              <h1>Günün <em>Fırsatları</em></h1>
              <p>32 sembol • 20+ indikatör • 5 üzerinden AI puanı. {scanning ? 'Piyasalar gerçek verilerle taranıyor…' : 'Tarama tamamlandı.'} Yalnız açık piyasalar listelenir.</p>
              {closedTitles.length > 0 && (
                <p className="closed-strip" role="status">🔒 Şu an kapalı: <strong>{closedTitles.join(', ')}</strong> — kapalı piyasaların sembolleri ana ekranda gösterilmez. Kripto 7/24 açık.</p>
              )}
              <div className="tf-row">
                {TIMEFRAMES.map((t) => (
                  <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
                ))}
              </div>
            </section>

            {/* Hızlı erişim — büyük yuvarlak ikonlar */}
            <div className="quick-actions" aria-label="Hızlı erişim">
              {([['signals', '📡', 'Sinyaller'], ['ai', '🤖', 'AI Analiz'], ['news', '📰', 'Haberler'], ['watch', '⭐', 'İzleme']] as [Tab, string, string][]).map(([id, icon, label]) => (
                <button key={id} className="quick-btn" onClick={() => setTab(id)} aria-label={label}>
                  <span className="quick-icon" aria-hidden="true">{icon}</span>
                  <small>{label}</small>
                </button>
              ))}
            </div>

            {/* 🔥 ANIN FIRSATI */}
            <h2 className="section-title">🔥 Anın Fırsatı <small>(5 üzerinden en yüksek puan)</small></h2>
            {scanning && !spotlight && <p className="muted">Piyasalar taranıyor…</p>}
            {!scanning && !spotlight && <p className="muted">Şu an açık hiçbir piyasada sinyal üreten fırsat yok. Kripto 7/24 açık — çip filtresini deneyin.</p>}
            {spotlight && (
              <div className="moment">
                <button className="moment-card" onClick={() => openSymbol(spotlight.def.symbol)}>
                  <RatingGauge rating={spotlight.rating.value} />
                  <div className="moment-info">
                    <div className="card-head">
                      <div><strong>{spotlight.def.symbol}</strong><span className="muted">{spotlight.def.name} • {spotlight.def.asset}</span></div>
                      <span className="pill" style={{ background: actionColor(spotlight.signal.action) + '22', color: actionColor(spotlight.signal.action) }}>{spotlight.signal.action}</span>
                    </div>
                    <div className="price-row" style={{ margin: 0 }}>
                      <span className="price">{fmtPrice(spotlight.signal.price)} {spotlight.def.currency}</span>
                      <span className={spotlight.changePct !== null && spotlight.changePct >= 0 ? 'up' : 'down'}>{spotlight.changePct !== null ? `%${fmt(spotlight.changePct)}` : ''}</span>
                    </div>
                    <div className="muted small">
                      {spotlight.rating.value >= 4
                        ? 'Güçlü Alış bölgesi — 5/5’e yakın lider aday.'
                        : 'Şu an 4.0+ (Güçlü Alış) fırsat yok — en güçlü aday bu.'}
                      {' '}Güven %{spotlight.signal.confidence} • Skor {spotlight.signal.score}
                    </div>
                    <span className="btn-mini">Grafiği & AI yorumunu gör →</span>
                  </div>
                </button>
                {strongBuys.length > 0 && (
                  <div className="moment-list">
                    <div className="muted small moment-list-title">⭐ 5 üzerinden 4.0+ alanlar (5/5’ler en üstte)</div>
                    {strongBuys.map((r) => (
                      <button key={r.def.symbol} className="moment-row" onClick={() => openSymbol(r.def.symbol)}>
                        <span className="moment-row-sym"><strong>{r.def.symbol}</strong><span className="muted">{r.def.name}</span></span>
                        <span className="moment-row-right">
                          <strong>{fmtPrice(r.signal.price)} {r.def.currency}</strong>
                          <span className="pill sm" style={{ background: r.rating.band.color + '22', color: r.rating.band.color }}>
                            {r.rating.value.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/5 {r.rating.band.label}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <h2 className="section-title">🔥 Günün Fırsatları <small>({tf} vade)</small></h2>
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
                    <span className="pill" style={{ background: actionColor(r.signal.action) + '22', color: actionColor(r.signal.action) }}>{r.signal.action}</span>
                  </div>
                  <div className="price-row">
                    <span className="price">{fmtPrice(r.signal.price)} {r.def.currency}</span>
                    <span className={r.changePct !== null && r.changePct >= 0 ? 'up' : 'down'}>{r.changePct !== null ? `%${fmt(r.changePct)}` : ''}</span>
                  </div>
                  <div className="meter"><i style={{ width: `${r.signal.confidence}%`, background: actionColor(r.signal.action) }} /></div>
                  <div className="muted small">Güven %{r.signal.confidence} • Skor {r.signal.score} • SL {fmtPrice(r.signal.stopLoss)} • TP {fmtPrice(r.signal.takeProfit)}</div>
                </button>
              ))}
            </div>

            <h2 className="section-title">💸 En Ucuz Hisseler <small>(yalnız açık borsalar)</small></h2>
            {!scanning && cheapest.length === 0 && <p className="muted">Şu an açık hisse piyasası yok (ABD & BIST kapalı). Mumlar son kapanış verisiyle detaydan izlenebilir.</p>}
            <div className="list">
              {cheapest.map((r) => (
                <button key={r.def.symbol} className="row" onClick={() => openSymbol(r.def.symbol)}>
                  <div><strong>{r.def.symbol}</strong><span className="muted">{r.def.name}</span></div>
                  <div className="row-right">
                    <strong>{fmtPrice(r.signal.price)} ₺</strong>
                    <span className="pill sm" style={{ color: actionColor(r.signal.action) }}>{r.signal.action}</span>
                  </div>
                </button>
              ))}
            </div>
            </div>
            <aside className="home-side" aria-label="Güçlü sinyaller ve piyasa haberleri">
              <section className="side-panel side-sell" aria-label="Tüm vadelerde sat verenler">
                <div className="side-head">
                  <span className="side-title">🔻 Güçlü Sat'lar</span>
                  <small>{allTfLists.strictSell.length ? `${allTfLists.strictSell.length} sembol • 6/6 vadede SAT` : '6/6 uyumu yok — en yakınlar 5/6'}</small>
                </div>
                {(allTfLists.strictSell.length ? allTfLists.strictSell : allTfLists.softSell).slice(0, 5).map((r) => renderAlignmentPill(r, 'sell'))}
                {!allTfLists.strictSell.length && !allTfLists.softSell.length && <p className="muted small side-empty">Şu an tüm vadelerde hemfikir SATIŞ sembolü yok — piyasalar sat baskısında değil.</p>}
              </section>

              <section className="side-panel side-buy" aria-label="Tüm vadelerde al verenler">
                <div className="side-head">
                  <span className="side-title">🔺 Güçlü Al'lar</span>
                  <small>{allTfLists.strictBuy.length ? `${allTfLists.strictBuy.length} sembol • 6/6 vadede AL` : '6/6 uyumu yok — en yakınlar 5/6'}</small>
                </div>
                {(allTfLists.strictBuy.length ? allTfLists.strictBuy : allTfLists.softBuy).slice(0, 5).map((r) => renderAlignmentPill(r, 'buy'))}
                {!allTfLists.strictBuy.length && !allTfLists.softBuy.length && <p className="muted small side-empty">Şu an tüm vadelerde hemfikir ALIŞ sembolü yok.</p>}
              </section>

              <section className="side-panel side-news" aria-label="Piyasa haberleri">
                <div className="side-head">
                  <span className="side-title"><span className="live-dot" aria-hidden="true" /> Piyasa Haberleri</span>
                  <button className="side-all" onClick={() => setTab('news')}>Tümü →</button>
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

        {tab === 'signals' && (
          <>
            <h1 className="page-title">📡 Tüm Sinyaller</h1>
            <p className="page-hint">32 sembolün AI skoru büyükten küçüğe sıralı. Vade ve varlık sınıfını seçin; AL / SAT filtreleyin; satıra dokunun.</p>
            <div className="tf-row">
              {TIMEFRAMES.map((t) => (
                <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
              ))}
            </div>
            <div className="tf-row">
              {(['tümü', 'kripto', 'forex', 'hisse', 'emtia'] as const).map((a) => (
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
                    <span className="pill sm" style={{ color: actionColor(r.signal.action) }}>{r.signal.action}</span>
                  </div>
                </button>
              ))}
              {filteredScan.length === 0 && <p className="muted">Bu filtrede sinyal yok.</p>}
            </div>
          </>
        )}

        {tab === 'news' && (
          <NewsHub rows={newsRows} tf={tf} onOpenSymbol={openSymbol} />
        )}

        {tab === 'ai' && (
          <>
            <h1 className="page-title">🤖 AI Değerlendirme</h1>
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
                    <h3>⭐ 5 Üzerinden Puan</h3>
                    <p className="rating-panel-text" style={{ color: rating.band.color }}>{rating.text}</p>
                    <p className="muted small">{rating.band.description}</p>
                    <p className="muted small">0 = Güçlü Satış • 2.5 = Nötr • 5 = Güçlü Alış</p>
                  </div>
                </div>

                <p className="ai-summary">{ai.summary}</p>
                <div className="ai-block"><h3>📊 Trend</h3><p>{ai.trendText}</p></div>
                <div className="ai-block"><h3>⚡ Momentum</h3><p>{ai.momentumText}</p></div>
                <div className="ai-block"><h3>🌊 Volatilite</h3><p>{ai.volatilityText}</p></div>
                <div className="ai-block"><h3>🎯 Seviyeler</h3><p>{ai.levelsText}</p></div>
                <div className="ai-cols">
                  <div className="ai-block"><h3>✅ Artılar</h3><ul>{ai.pros.map((p) => <li key={p}>{p}</li>)}</ul></div>
                  <div className="ai-block"><h3>⚠️ Eksiler</h3><ul>{ai.cons.map((p) => <li key={p}>{p}</li>)}</ul></div>
                </div>
                <div className="ai-block highlight"><h3>💡 Önerilen Yaklaşım</h3><p>{ai.suggestedAction}</p></div>
                <button className="btn-primary" onClick={() => openSymbol(symbol)}>Grafiği & sinyalleri aç →</button>
              </div>
            )}
          </>
        )}

        {tab === 'watch' && (
          <>
            <h1 className="page-title">⭐ İzleme Listem</h1>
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
                    {!isMarketOpen(SYMBOLS.find((x) => x.symbol === s) || def, now) && <span className="pill sm closed-pill">Kapalı</span>}
                    {r && <span className="pill sm" style={{ color: actionColor(r.signal.action) }}>{r.signal.action}</span>}
                    <button className="icon-btn" onClick={() => toggleWatch(s)}>✕</button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <p className="disclaimer">
          ⚠️ Bu uygulama eğitim amaçlıdır, yatırım tavsiyesi değildir. Sinyaller teknik indikatörlere dayanır;
          geçmiş performans geleceği garanti etmez. Kripto verileri Binance üzerinden canlı çekilir; diğer sembollerde
          simüle veri kullanılır. Kendi risk yönetiminizi yapın.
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
          ['home', '🏠', 'Ana Sayfa'],
          ['hisse', '📈', 'Hisseler'],
          ['kripto', '₿', 'Kripto'],
          ['forex', '💱', 'Forex'],
          ['emtia', '🛢️', 'Emtia'],
        ] as [Tab, string, string][]).map(([id, icon, label]) => (
          <button key={id} className={tab === id ? 'nav-btn active' : 'nav-btn'} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined} aria-label={label}>
            <span className="nav-icon" aria-hidden="true">{icon}</span>
            <small>{label}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}
