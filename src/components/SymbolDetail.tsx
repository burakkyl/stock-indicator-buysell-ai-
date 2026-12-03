import { useEffect, useMemo, useState } from 'react';
import type { AIReport, Candle, IndicatorSnapshot, SignalResult, SymbolDef, Timeframe } from '../lib/types';
import { SYMBOLS, TIMEFRAMES, fmtPrice, loadCandles } from '../lib/data';
import { computeRating } from '../lib/rating';
import { cachedTfVerdicts, verdictClass, type TfVerdict } from '../lib/multiTf';
import { marketStatus } from '../lib/marketHours';
import { generateSignal } from '../lib/signals';
import CandleChart from './CandleChart';
import RatingGauge from './RatingGauge';

/**
 * Sembol detay sayfası — trader'ın "kokpit"i:
 *  • vade çipleri AL/SAT skoruna göre yeşil/kırmızı boyanır (6 vade aynı anda görünür)
 *  • kompakt komut paneli (fiyat + sinyal + güven + oy barı)
 *  • kadran ve SL/TP yan yana, her şey tek bakışta
 *  • indikatörler & oylar daraltılabilir (sayfa uzamasın)
 */

function actionColor(a: string) {
  if (a.includes('GÜÇLÜ AL')) return '#34d399';
  if (a === 'AL') return '#6ee7b7';
  if (a.includes('GÜÇLÜ SAT')) return '#fb7185';
  if (a === 'SAT') return '#fda4af';
  return '#8b98af';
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
  const [showAllIndicators, setShowAllIndicators] = useState(false);
  const [showAllVotes, setShowAllVotes] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const mStatus = useMemo(() => marketStatus(def, now), [def, now]);

  // 6 vade için AL/SAT hakemleri: önce önbellekten anında, kriptolarda canlıyla güncellenir
  const [verdicts, setVerdicts] = useState<TfVerdict[]>(() => cachedTfVerdicts(def));
  useEffect(() => { setVerdicts(cachedTfVerdicts(def)); }, [def.symbol]);
  useEffect(() => {
    let alive = true;
    Promise.all(
      TIMEFRAMES.map(async (t) => {
        try {
          const { candles: c } = await loadCandles(def, t.id);
          const s = generateSignal(c);
          return { tf: t.id as Timeframe, action: s.action, score: s.score };
        } catch {
          return cachedTfVerdicts(def).find((v) => v.tf === t.id)!;
        }
      })
    ).then((v) => { if (alive) setVerdicts(v); });
    return () => { alive = false; };
  }, [def, symbol]);

  const verdictMap = useMemo(() => new Map(verdicts.map((v) => [v.tf, v])), [verdicts]);

  const indexCells: [string, string][] = ind ? [
    ['EMA20', fmt(ind.ema20)], ['EMA50', fmt(ind.ema50)], ['EMA200', fmt(ind.ema200)],
    ['SMA20', fmt(ind.sma20)], ['SMA50', fmt(ind.sma50)],
    ['RSI(14)', fmt(ind.rsi, 1)], ['MACD', fmt(ind.macd, 4)], ['MACD Sinyal', fmt(ind.macdSignal, 4)],
    ['Bollinger Üst', fmt(ind.bollingerUpper)], ['Bollinger Alt', fmt(ind.bollingerLower)],
    ['Stochastic K', fmt(ind.stochasticK, 1)], ['Stochastic D', fmt(ind.stochasticD, 1)],
    ['ATR', fmt(ind.atr)], ['VWAP', fmt(ind.vwap)],
    ['Ichimoku T', fmt(ind.ichimokuTenkan)], ['Ichimoku K', fmt(ind.ichimokuKijun)],
    ['SAR', fmt(ind.sar)], ['OBV Eğilim %', fmt(ind.obvTrend)],
    ['CCI(20)', fmt(ind.cci, 1)], ['Williams %R', fmt(ind.williamsR, 1)],
    ['ROC %', fmt(ind.roc)], ['Momentum', fmt(ind.momentum, 4)],
    ['ADX', fmt(ind.adx, 1)], ['MFI', fmt(ind.mfi, 1)],
    ['Donchian Ü', fmt(ind.donchianUpper)], ['Donchian A', fmt(ind.donchianLower)],
    ['Keltner Ü', fmt(ind.keltnerUpper)], ['Keltner A', fmt(ind.keltnerLower)],
    ['Hacim Oranı', fmt(ind.volumeRatio) + 'x'], ['Destek', fmt(ind.support)], ['Direnç', fmt(ind.resistance)],
  ] : [];
  const visibleCells = showAllIndicators ? indexCells : indexCells.slice(0, 12);
  const visibleVotes = signal ? (showAllVotes ? signal.votes : signal.votes.slice(0, 8)) : [];

  const bullPct = signal && signal.votes.length ? Math.round((signal.bullVotes / signal.votes.length) * 100) : 0;
  const bearPct = signal && signal.votes.length ? Math.round((signal.bearVotes / signal.votes.length) * 100) : 0;
  const flatPct = Math.max(0, 100 - bullPct - bearPct);

  return (
    <div className="symbol-detail">
      {/* Piyasa kapalıysa net uyarı */}
      {!mStatus.open && (
        <div className="market-closed" role="status">
          <span className="mc-icon" aria-hidden="true">🔒</span>
          <div className="mc-body">
            <strong>Piyasa şu an kapalı{source === 'simüle' ? ' — gösterilen seri simüle' : ' — son kapanış verisi gösteriliyor'}</strong>
            <small>{mStatus.note}. Sinyaller taze işlem verisine değil, kapatış verisine dayanır — seans açılınca yenileyin.</small>
          </div>
        </div>
      )}

      {/* Sembol seçici + izleme listesi */}
      <div className="picker">
        <select value={symbol} onChange={(e) => onSymbolChange(e.target.value)} aria-label="Sembol seç">
          {SYMBOLS.map((s) => <option key={s.symbol} value={s.symbol}>{s.symbol} — {s.name}</option>)}
        </select>
        <button className="icon-btn" onClick={() => onToggleWatch(symbol)} title="İzleme listesi" aria-label="İzleme listesine ekle/çıkar">
          {watch.includes(symbol) ? '★' : '☆'}
        </button>
      </div>

      {/* Vade çipleri — AL/SAT skoruna göre YEŞİL/KIRMIZI */}
      <div className="tf-row" role="tablist" aria-label="Zaman dilimi — rengi vade sinyalini gösterir">
        {TIMEFRAMES.map((t) => {
          const v = verdictMap.get(t.id);
          const cls = v ? verdictClass(v.score) : 'flat';
          const active = tf === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              title={v ? `${t.label}: ${v.action} (skor ${v.score})` : t.label}
              className={`tf-chip tf-${cls}${active ? ' chip active' : ' chip'}`}
              onClick={() => onTfChange(t.id)}
            >
              {t.label}{v && <em className="tf-dot" aria-hidden="true">{v.score >= 15 ? '▲' : v.score <= -15 ? '▼' : '•'}</em>}
            </button>
          );
        })}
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
          {/* KOMPAKT KOMUT PANELİ — fiyat, sinyal, güven, oy barı tek bakışta */}
          <div className="cmd-panel">
            <div className="cmd-top">
              <div className="cmd-left">
                <span className="cmd-symbol">{def.symbol}<em>{def.name}</em></span>
                <span className="cmd-price mono">{fmtPrice(signal.price)}<small>{def.currency}</small></span>
                <span className={`cmd-change mono ${(ind.changePct ?? 0) >= 0 ? 'up' : 'down'}`}>
                  {(ind.changePct ?? 0) >= 0 ? '▲' : '▼'} %{fmt(Math.abs(ind.changePct ?? 0))} · {!mStatus.open ? 'Kapanış' : source === 'canlı' ? 'Canlı' : 'Simüle'}
                </span>
              </div>
              <div className="cmd-action" style={{ color: actionColor(signal.action) }}>
                <span className="cmd-action-label">SİNYAL</span>
                {signal.action}
              </div>
            </div>
            <div className="cmd-sub">
              <span>Güven <b className="mono">%{signal.confidence}</b></span>
              <span>Skor <b className="mono">{signal.score > 0 ? '+' : ''}{signal.score}</b></span>
              <span>Trend <b>{signal.trend}</b></span>
              <span>Volatilite <b>{signal.volatilityRegime}</b></span>
            </div>
            <div className="vote-bar" aria-label={`${signal.bullVotes} alış, ${signal.neutralVotes} nötr, ${signal.bearVotes} satış oyu`} title={`${signal.bullVotes} AL • ${signal.neutralVotes} NÖTR • ${signal.bearVotes} SAT`}>
              <i className="vote-bull" style={{ width: `${bullPct}%` }} />
              <i className="vote-flat" style={{ width: `${flatPct}%` }} />
              <i className="vote-bear" style={{ width: `${bearPct}%` }} />
              <span className="vote-bar-label mono">{signal.bullVotes}▲ {signal.neutralVotes}• {signal.bearVotes}▼</span>
            </div>
          </div>

          {/* Kadran + SL/TP YANYANA — her şey tek bakışta */}
          <div className="duo-panel">
            <RatingGauge rating={rating.value} />
            <div className="sltp-col">
              <div className="sltp-item">
                <span className="muted small">Stop-Loss</span>
                <strong className="mono down">{fmtPrice(signal.stopLoss)}</strong>
              </div>
              <div className="sltp-item">
                <span className="muted small">Take-Profit</span>
                <strong className="mono up">{fmtPrice(signal.takeProfit)}</strong>
              </div>
              <div className="sltp-item">
                <span className="muted small">Risk / Ödül</span>
                <strong className="mono">1:{signal.riskReward}</strong>
              </div>
              <div className="sltp-note muted small">{rating.text}</div>
            </div>
          </div>

          {/* Grafik */}
          <CandleChart candles={candles} show={show} />

          {/* AI yorumu (özet) */}
          {ai && (
            <div className="ai-inline">
              <div className="ai-inline-head">
                <h2 className="section-title" style={{ margin: 0 }}>🤖 AI Yorumu</h2>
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

          {/* İndikatör paneli — daraltılabilir */}
          <button className="collapse-toggle" onClick={() => setShowAllIndicators((v) => !v)} aria-expanded={showAllIndicators}>
            <span className="section-title" style={{ margin: 0 }}>🧮 İndikatör Paneli <small>({indexCells.length} ölçü)</small></span>
            <span className="chev">{showAllIndicators ? '▴ Daralt' : '▾ Tümü'}</span>
          </button>
          <div className="ind-grid">
            {visibleCells.map(([k, val]) => (
              <div key={k} className="ind-cell"><span className="muted small">{k}</span><strong>{val}</strong></div>
            ))}
          </div>

          {/* İndikatör oyları — daraltılabilir */}
          <button className="collapse-toggle" onClick={() => setShowAllVotes((v) => !v)} aria-expanded={showAllVotes}>
            <span className="section-title" style={{ margin: 0 }}>🗳️ Al / Sat Oyları</span>
            <span className="chev">{showAllVotes ? '▴ Daralt' : `▾ Tümü (${signal.votes.length})`}</span>
          </button>
          <div className="list">
            {visibleVotes.map((x) => (
              <div key={x.name} className="row static vote-row">
                <div><strong>{x.name}</strong><span className="muted">{x.detail}</span></div>
                <span className="pill sm" style={{ color: x.vote > 0 ? '#34d399' : x.vote < 0 ? '#fb7185' : '#8b98af' }}>
                  {x.vote > 0 ? '▲ AL' : x.vote < 0 ? '▼ SAT' : '— NÖTR'} (w {x.weight})
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
