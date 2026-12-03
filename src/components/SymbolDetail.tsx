import type { AIReport, Candle, IndicatorSnapshot, SignalResult, SymbolDef, Timeframe } from '../lib/types';
import { SYMBOLS, TIMEFRAMES, fmtPrice } from '../lib/data';
import { computeRating } from '../lib/rating';
import CandleChart from './CandleChart';
import RatingGauge from './RatingGauge';

/**
 * Sembol detay sayfası — tek bir hisse/coin/emtiaya/forexe dokununca açılan
 * eksiksiz inceleme ekranı: grafik + 5 üzerinden puan + 20+ indikatör +
 * indikatör başına AL/SAT/BEKLE oyları + AI yorumu.
 * Hem tıklanan sembollerde tam ekran katman olarak, hem de "Grafik" sekmesinde gömülü kullanılır.
 */

function actionColor(a: string) {
  if (a.includes('GÜÇLÜ AL')) return '#22c55e';
  if (a === 'AL') return '#4ade80';
  if (a.includes('GÜÇLÜ SAT')) return '#ef4444';
  if (a === 'SAT') return '#f87171';
  return '#94a3b8';
}

const fmt = (n: number | null, d = 2) =>
  n === null || n === undefined ? '—' : n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });

export interface OverlayVisibility {
  ema: boolean;
  bb: boolean;
  vwap: boolean;
  ichimoku: boolean;
  sar: boolean;
}

interface Props {
  symbol: string;
  onSymbolChange: (s: string) => void;
  tf: Timeframe;
  onTfChange: (t: Timeframe) => void;
  candles: Candle[];
  source: 'canlı' | 'simüle';
  loading: boolean;
  def: SymbolDef;
  signal: SignalResult | null;
  ind: IndicatorSnapshot | null;
  ai: AIReport | null;
  show: OverlayVisibility;
  onToggleShow: (k: keyof OverlayVisibility) => void;
  watch: string[];
  onToggleWatch: (s: string) => void;
  onOpenAIReport: () => void;
}

export default function SymbolDetail({
  symbol, onSymbolChange, tf, onTfChange, candles, source, loading, def,
  signal, ind, ai, show, onToggleShow, watch, onToggleWatch, onOpenAIReport,
}: Props) {
  const rating = signal ? computeRating(signal) : null;

  return (
    <div className="symbol-detail">
      {/* Sembol seçici + izleme listesi */}
      <div className="picker">
        <select value={symbol} onChange={(e) => onSymbolChange(e.target.value)}>
          {SYMBOLS.map((s) => <option key={s.symbol} value={s.symbol}>{s.symbol} — {s.name}</option>)}
        </select>
        <button className="icon-btn" onClick={() => onToggleWatch(symbol)} title="İzleme listesi">
          {watch.includes(symbol) ? '★' : '☆'}
        </button>
      </div>

      {/* Vade dilimleri */}
      <div className="tf-row">
        {TIMEFRAMES.map((t) => (
          <button key={t.id} className={tf === t.id ? 'chip active' : 'chip'} onClick={() => onTfChange(t.id)}>{t.label}</button>
        ))}
      </div>

      {/* Grafik katmanları */}
      <div className="overlay-row">
        {(['ema', 'bb', 'vwap', 'ichimoku', 'sar'] as const).map((k) => (
          <label key={k} className="check">
            <input type="checkbox" checked={show[k]} onChange={() => onToggleShow(k)} />
            {k === 'ema' ? 'EMA' : k === 'bb' ? 'Bollinger' : k === 'vwap' ? 'VWAP' : k === 'ichimoku' ? 'Ichimoku' : 'SAR'}
          </label>
        ))}
      </div>

      {loading || !signal || !ind || !rating ? <p className="muted">Grafik yükleniyor…</p> : (
        <>
          {/* Sinyal afişi */}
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

          {/* ⭐ 5 ÜZERİNDEN PUAN — ibreli gösterge */}
          <div className="rating-panel">
            <RatingGauge rating={rating.value} />
            <div className="rating-panel-info">
              <h3>⭐ 5 Üzerinden Anlık Puan</h3>
              <p className="rating-panel-text" style={{ color: rating.band.color }}>{rating.text}</p>
              <p className="muted small">{rating.band.description}</p>
              <p className="muted small">0 = Güçlü Satış • 2.5 = Nötr • 5 = Güçlü Alış</p>
            </div>
          </div>

          {/* SL/TP + risk/ödül */}
          <div className="sltp">
            <div><span className="muted small">Stop-Loss (ATR)</span><strong className="down">{fmtPrice(signal.stopLoss)}</strong></div>
            <div><span className="muted small">Take-Profit (ATR)</span><strong className="up">{fmtPrice(signal.takeProfit)}</strong></div>
            <div><span className="muted small">Risk/Ödül</span><strong>1:{signal.riskReward}</strong></div>
            <div><span className="muted small">Oylar</span><strong>{signal.bullVotes} AL / {signal.bearVotes} SAT</strong></div>
          </div>

          {/* Grafik */}
          <CandleChart candles={candles} show={show} />

          {/* AI yorumu (özet) */}
          {ai && (
            <div className="ai-inline">
              <div className="ai-inline-head">
                <h2 className="section-title">🤖 AI Yorumu</h2>
                <button className="chip" onClick={onOpenAIReport}>Detaylı rapor →</button>
              </div>
              <div className="ai-inline-body">
                <div className="ai-mini-score">{ai.score}<small>/100</small></div>
                <div>
                  <div className="ai-inline-verdict">
                    <strong>{ai.verdict}</strong>
                    <span className="pill sm">Risk: {ai.riskLevel}</span>
                  </div>
                  <p className="muted small" style={{ margin: '6px 0 0', lineHeight: 1.5 }}>{ai.summary}</p>
                  <p className="ai-suggested">💡 {ai.suggestedAction}</p>
                </div>
              </div>
            </div>
          )}

          {/* İndikatör paneli */}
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

          {/* İndikatör başına AL / SAT / BEKLE oyları */}
          <h2 className="section-title">🗳️ İndikatörlerin Al / Sat Sinyalleri</h2>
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
    </div>
  );
}
