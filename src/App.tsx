import { useEffect, useMemo, useState } from 'react';
import type { Candle, SignalResult, SymbolDef, Timeframe } from './lib/types';
import { SYMBOLS, TIMEFRAMES, generateCandles, loadCandles, fmtPrice } from './lib/data';
import { computeIndicators } from './lib/indicators';
import { generateSignal } from './lib/signals';
import { generateAIReport } from './lib/ai';
import CandleChart from './components/CandleChart';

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
  const [show, setShow] = useState({ ema: true, bb: true, vwap: false, ichimoku: false, sar: false });
  const [assetFilter, setAssetFilter] = useState<'tümü' | 'kripto' | 'forex' | 'hisse' | 'emtia'>('tümü');
  const [signalFilter, setSignalFilter] = useState<'tümü' | 'AL' | 'SAT'>('tümü');

  const def = SYMBOLS.find((s) => s.symbol === symbol) || SYMBOLS[0];

  useEffect(() => { localStorage.setItem(LS_KEY, JSON.stringify(watch)); }, [watch]);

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

  const openSymbol = (s: string, goTab: Tab = 'chart') => { setSymbol(s); setTab(goTab); };

  const toggleWatch = (s: string) => setWatch((w) => (w.includes(s) ? w.filter((x) => x !== s) : [...w, s]));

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

        {tab === 'chart' && (
          <>
            <div className="picker">
              <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
                {SYMBOLS.map((s) => <option key={s.symbol} value={s.symbol}>{s.symbol} — {s.name}</option>)}
              </select>
              <button className="icon-btn" onClick={() => toggleWatch(symbol)} title="İzleme listesi">{watch.includes(symbol) ? '★' : '☆'}</button>
            </div>
            <div className="tf-row">
              {TIMEFRAMES.map((t) => (
                <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => setTf(t.id)}>{t.label}</button>
              ))}
            </div>
            <div className="overlay-row">
              {(['ema', 'bb', 'vwap', 'ichimoku', 'sar'] as const).map((k) => (
                <label key={k} className="check"><input type="checkbox" checked={show[k]} onChange={() => setShow((s) => ({ ...s, [k]: !s[k] }))} />{k === 'ema' ? 'EMA' : k === 'bb' ? 'Bollinger' : k === 'vwap' ? 'VWAP' : k === 'ichimoku' ? 'Ichimoku' : 'SAR'}</label>
              ))}
            </div>

            {loading || !signal || !ind ? <p className="muted">Grafik yükleniyor…</p> : (
              <>
                <div className="signal-banner" style={{ borderColor: actionColor(signal.action) }}>
                  <div>
                    <span className="muted small">{def.symbol} • {def.name} • {source === 'canlı' ? 'Canlı veri' : 'Simüle veri'}</span>
                    <div className="signal-action" style={{ color: actionColor(signal.action) }}>{signal.action}</div>
                    <div className="muted small">{signal.summary}</div>
                  </div>
                  <div className="signal-nums">
                    <div><span className="muted small">Fiyat</span><strong>{fmtPrice(signal.price)}</strong></div>
                    <div><span className="muted small">Güven</span><strong>%{signal.confidence}</strong></div>
                    <div><span className="muted small">Skor</span><strong>{signal.score}</strong></div>
                    <div><span className="muted small">Trend</span><strong>{signal.trend}</strong></div>
                  </div>
                </div>

                <div className="sltp">
                  <div><span className="muted small">Stop-Loss (ATR)</span><strong className="down">{fmtPrice(signal.stopLoss)}</strong></div>
                  <div><span className="muted small">Take-Profit (ATR)</span><strong className="up">{fmtPrice(signal.takeProfit)}</strong></div>
                  <div><span className="muted small">Risk/Ödül</span><strong>1:{signal.riskReward}</strong></div>
                  <div><span className="muted small">Oylar</span><strong>{signal.bullVotes} AL / {signal.bearVotes} SAT</strong></div>
                </div>

                <CandleChart candles={candles} show={show} />

                <h2 className="section-title">🧮 İndikatör Paneli <small>(20+ indikatör)</small></h2>
                <div className="ind-grid">
                  {[
                    ['EMA20', fmt(ind.ema20)], ['EMA50', fmt(ind.ema50)], ['EMA200', fmt(ind.ema200)],
                    ['SMA20', fmt(ind.sma20)], ['SMA50', fmt(ind.sma50)],
                    ['RSI(14)', fmt(ind.rsi, 1)], ['MACD', fmt(ind.macd, 4)], ['MACD Sinyal', fmt(ind.macdSignal, 4)],
                    ['Bollinger Üst', fmt(ind.bollingerUpper)], ['Bollinger Alt', fmt(ind.bollingerLower)],
                    ['Stochastic K', fmt(ind.stochasticK, 1)], ['Stochastic D', fmt(ind.stochasticD, 1)],
                    ['ATR', fmt(ind.atr)], ['VWAP', fmt(ind.vwap)],
                    ['Ichimoku Tenkan', fmt(ind.ichimokuTenkan)], ['Ichimoku Kijun', fmt(ind.ichimokuKijun)],
                    ['Parabolic SAR', fmt(ind.sar)], ['OBV Eğilim %', fmt(ind.obvTrend)],
                    ['CCI(20)', fmt(ind.cci, 1)], ['Williams %R', fmt(ind.williamsR, 1)],
                    ['ROC %', fmt(ind.roc)], ['Momentum', fmt(ind.momentum, 4)],
                    ['ADX', fmt(ind.adx, 1)], ['MFI', fmt(ind.mfi, 1)],
                    ['Donchian Üst', fmt(ind.donchianUpper)], ['Donchian Alt', fmt(ind.donchianLower)],
                    ['Keltner Üst', fmt(ind.keltnerUpper)], ['Keltner Alt', fmt(ind.keltnerLower)],
                    ['Hacim Oranı', fmt(ind.volumeRatio) + 'x'], ['Destek', fmt(ind.support)], ['Direnç', fmt(ind.resistance)],
                  ].map(([k, val]) => (
                    <div key={k} className="ind-cell"><span className="muted small">{k}</span><strong>{val}</strong></div>
                  ))}
                </div>

                <h2 className="section-title">🗳️ İndikatör Oyları</h2>
                <div className="list">
                  {signal.votes.map((x) => (
                    <div key={x.name} className="row static">
                      <div><strong>{x.name}</strong><span className="muted">{x.detail}</span></div>
                      <span className="pill sm" style={{ color: x.vote > 0 ? '#22c55e' : x.vote < 0 ? '#ef4444' : '#94a3b8' }}>
                        {x.vote > 0 ? '▲ AL' : x.vote < 0 ? '▼ SAT' : '— NÖTR'} (ağırlık {x.weight})
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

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
            {!ai || !signal ? <p className="muted">AI raporu hazırlanıyor…</p> : (
              <div className="ai-report">
                <div className="ai-score">
                  <div className="score-ring" style={{ '--p': ai.score } as any}><strong>{ai.score}</strong><span>/100</span></div>
                  <div>
                    <h2>{ai.verdict}</h2>
                    <p className="muted">{def.symbol} • {def.name}</p>
                    <span className="pill">Risk: {ai.riskLevel}</span>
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
