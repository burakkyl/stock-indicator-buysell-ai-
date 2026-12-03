import { useEffect, useMemo, useState } from 'react';
import type { Candle, SignalResult, SymbolDef, Timeframe } from './lib/types';
import { SYMBOLS, TIMEFRAMES, generateCandles, loadCandles, fmtPrice } from './lib/data';
import { computeIndicators } from './lib/indicators';
import { generateSignal } from './lib/signals';
import { generateAIReport } from './lib/ai';
import { computeRating } from './lib/rating';
import SymbolDetail, { type OverlayVisibility } from './components/SymbolDetail';
import RatingGauge from './components/RatingGauge';

type Tab = 'home' | 'chart' | 'signals' | 'ai' | 'watch';

const LS_KEY = 'stockai-watchlist';

function loadWatch(): string[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '["BTC/USDT","XAU/USD","THYAO"]'); } catch { return ['BTC/USDT', 'XAU/USD', 'THYAO']; }
}

function actionColor(a: string) {
  if (a.includes('GÜÇLÜ AL')) return '#22c55e';
  if (a === 'AL') return '#4ade80';
  if (a.includes('GÜÇLÜ SAT')) return '#ef4444';
  if (a === 'SAT') return '#f87171';
  return '#94a3b8';
}

interface ScanRow { def: SymbolDef; candles: Candle[]; signal: SignalResult; changePct: number | null }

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
  // Herhangi bir birime dokununca açılan tam ekran detay sayfası
  const [detailOpen, setDetailOpen] = useState(false);

  const def = SYMBOLS.find((s) => s.symbol === symbol) || SYMBOLS[0];

  useEffect(() => { localStorage.setItem(LS_KEY, JSON.stringify(watch)); }, [watch]);

  // Escape ile detay sayfasını kapat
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

  // Tüm piyasayı tara (günün fırsatları + en ucuz hisseler)
  const runScan = () => {
    setScanning(true);
    // Ağır taramayı parçalı yap ki arayüz donmasın
    const rows: ScanRow[] = [];
    let i = 0;
    const step = () => {
      const batch = SYMBOLS.slice(i, i + 6);
      for (const d of batch) {
        const c = generateCandles(d, tf);
        const s = generateSignal(c);
        const ind = computeIndicators(c);
        rows.push({ def: d, candles: c, signal: s, changePct: ind.changePct });
      }
      i += 6;
      if (i < SYMBOLS.length) setTimeout(step, 0);
      else { setScan(rows); setScanning(false); }
    };
    step();
  };
  useEffect(() => { runScan(); }, [tf]);

  const signal = useMemo(() => (candles.length >= 60 ? generateSignal(candles) : null), [candles]);
  const ind = useMemo(() => (candles.length >= 60 ? computeIndicators(candles) : null), [candles]);
  const ai = useMemo(() => (candles.length >= 60 ? generateAIReport(candles, def) : null), [candles, def]);
  const rating = useMemo(() => (signal ? computeRating(signal) : null), [signal]);

  const opportunities = useMemo(
    () => [...scan].filter((r) => r.signal.action !== 'BEKLE').sort((a, b) => b.signal.confidence - a.signal.confidence).slice(0, 6),
    [scan]
  );
  const cheapest = useMemo(
    () => [...scan].filter((r) => r.def.asset === 'hisse').sort((a, b) => a.signal.price - b.signal.price).slice(0, 8),
    [scan]
  );
  const filteredScan = useMemo(() => {
    let rows = scan;
    if (assetFilter !== 'tümü') rows = rows.filter((r) => r.def.asset === assetFilter);
    if (signalFilter === 'AL') rows = rows.filter((r) => r.signal.action.includes('AL'));
    if (signalFilter === 'SAT') rows = rows.filter((r) => r.signal.action.includes('SAT'));
    return [...rows].sort((a, b) => Math.abs(b.signal.score) - Math.abs(a.signal.score));
  }, [scan, assetFilter, signalFilter]);

  // Herhangi bir birime dokununca tam ekran detay sayfasını aç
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

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo">📈 StockAI <span>BuySell</span></div>
        <div className="top-actions">
          <span className="badge">{tf} • {source === 'canlı' ? '🟢 Canlı (Binance)' : '🟡 Simüle veri'}</span>
          <button className="icon-btn" onClick={runScan} title="Yenile">↻</button>
        </div>
      </header>

      <main className="content">
        {tab === 'home' && (
          <>
            <section className="hero">
              <h1>Günün Fırsatları</h1>
              <p>32 sembol • 20+ indikatör • AI destekli skorlama. {scanning ? 'Piyasalar taranıyor…' : 'Tarama tamamlandı.'}</p>
              <div className="tf-row">
                {TIMEFRAMES.map((t) => (
                  <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
                ))}
              </div>
            </section>

            <h2 className="section-title">🔥 Günün Fırsatları <small>({tf} vade)</small></h2>
            {opportunities.length === 0 && <p className="muted">Şu an güçlü sinyal yok — piyasalar yatay. Sinyaller sekmesinden tüm skorları inceleyin.</p>}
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

            <h2 className="section-title">💸 En Ucuz Hisseler</h2>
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

            <h2 className="section-title">🌍 Piyasalar</h2>
            <div className="list">
              {scan.slice(0, 10).map((r) => (
                <button key={r.def.symbol} className="row" onClick={() => openSymbol(r.def.symbol)}>
                  <div><strong>{r.def.symbol}</strong><span className="muted">{r.def.name} • {r.def.asset}</span></div>
                  <div className="row-right">
                    <strong>{fmtPrice(r.signal.price)}</strong>
                    <span className={r.changePct !== null && r.changePct >= 0 ? 'up' : 'down'}>{r.changePct !== null ? `%${fmt(r.changePct)}` : ''}</span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {tab === 'chart' && <SymbolDetail {...detailProps} />}

        {tab === 'signals' && (
          <>
            <h1 className="page-title">📡 Tüm Sinyaller</h1>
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
                  <div><strong>{r.def.symbol}</strong><span className="muted">{r.def.name} • {r.def.asset} • güven %{r.signal.confidence}</span></div>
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

        {tab === 'ai' && (
          <>
            <h1 className="page-title">🤖 AI Değerlendirme</h1>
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

                {/* ⭐ 5 üzerinden puan */}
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
                <button className="btn-primary" onClick={() => setTab('chart')}>Grafikte Aç →</button>
              </div>
            )}
          </>
        )}

        {tab === 'watch' && (
          <>
            <h1 className="page-title">⭐ İzleme Listem</h1>
            {watch.length === 0 && <p className="muted">Henüz sembol eklemediniz. Grafikte ☆ simgesine dokunun.</p>}
            <div className="list">
              {watch.map((s) => {
                const r = scan.find((x) => x.def.symbol === s);
                return (
                  <div key={s} className="row static">
                    <button className="row-main" onClick={() => openSymbol(s)}>
                      <strong>{s}</strong>
                      <span className="muted">{r ? `${r.def.name} • ${fmtPrice(r.signal.price)} ${r.def.currency}` : ''}</span>
                    </button>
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

      {/* Herhangi bir birime dokununca açılan tam ekran detay sayfası */}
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

      <nav className="bottom-nav">
        {([['home', '🏠', 'Ana Sayfa'], ['chart', '📊', 'Grafik'], ['signals', '📡', 'Sinyaller'], ['ai', '🤖', 'AI Analiz'], ['watch', '⭐', 'İzleme']] as [Tab, string, string][]).map(([id, icon, label]) => (
          <button key={id} className={tab === id ? 'nav-btn active' : 'nav-btn'} onClick={() => setTab(id)}>
            <span>{icon}</span><small>{label}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}
