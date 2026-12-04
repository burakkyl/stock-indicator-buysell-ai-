import { useEffect, useMemo, useState } from 'react';
import type { AIReport, Candle, IndicatorSnapshot, SignalResult, SymbolDef, Timeframe } from '../lib/types';
import { SYMBOLS, TIMEFRAMES, fmtPrice, loadCandles } from '../lib/data';
import { computeRating } from '../lib/rating';
import { cachedTfVerdicts, verdictClass, type TfVerdict } from '../lib/multiTf';
import { marketStatus } from '../lib/marketHours';
import { generateSignal } from '../lib/signals';
import { fetchFundamentals, fmtMarketCap, type StockFundamentals } from '../lib/fundamentals';
import { calcPositionSizing } from '../lib/portfolio';
import { ALERT_KIND_LABEL, type AlertKind, type PriceAlert } from '../lib/alerts';
import { translateAIReport, translateSignalAction, type UiDict } from '../lib/i18n';
import CandleChart from './CandleChart';
import RatingGauge from './RatingGauge';

/**
 * Sembol detay sayfası — trader'ın "kokpit"i:
 *  • vade çipleri AL/SAT skoruna göre yeşil/kırmızı boyanır
 *  • kompakt komut paneli + kadran + SL/TP
 *  • grafik karşılaştırma (opsiyonel ikinci sembol % getirisi)
 *  • alarm kurma, pozisyon/risk hesaplayıcı ve hisse temel analizi (katlanır/sade)
 */

function actionColor(a: string) {
  if (a.includes('GÜÇLÜ AL')) return 'var(--up)';
  if (a === 'AL') return '#128a5c';
  if (a.includes('GÜÇLÜ SAT')) return 'var(--down)';
  if (a === 'SAT') return '#c94a5e';
  return 'var(--muted)';
}

const fmt = (n: number | null, d = 2) =>
  n === null || n === undefined ? '—' : n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });

type IndicatorGroup = 'Trend' | 'Momentum' | 'Volatilite & Seviyeler' | 'Hacim';
interface IndicatorDef { key: string; label: string; group: IndicatorGroup; desc: string; get: (i: IndicatorSnapshot) => string }

const INDICATOR_DEFS: IndicatorDef[] = [
  { key: 'ema20', label: 'EMA20', group: 'Trend', desc: 'Son 20 mumun üstel ortalaması — kısa vadeli yön. Fiyat üstündeyse alıcılar güçlü.', get: (i) => fmt(i.ema20) },
  { key: 'ema50', label: 'EMA50', group: 'Trend', desc: '50 mumun üstel ortalaması — orta vadeli yön. EMA20 üstündeyse trend olgunlaşır.', get: (i) => fmt(i.ema50) },
  { key: 'ema200', label: 'EMA200', group: 'Trend', desc: '200 mumun ortalaması — uzun vadeli barometre. Üzeri boğa, altı ayı piyasası.', get: (i) => fmt(i.ema200) },
  { key: 'sma20', label: 'SMA20', group: 'Trend', desc: '20 mumun basit ortalaması — piyasanın "denge fiyatı".', get: (i) => fmt(i.sma20) },
  { key: 'sma50', label: 'SMA50', group: 'Trend', desc: '50 mumun basit ortalaması — orta vade dengesi.', get: (i) => fmt(i.sma50) },
  { key: 'ichimokuT', label: 'Ichimoku T', group: 'Trend', desc: 'Tenkan (dönüşüm çizgisi) — kısa vadeli momentum hızı.', get: (i) => fmt(i.ichimokuTenkan) },
  { key: 'ichimokuK', label: 'Ichimoku K', group: 'Trend', desc: 'Kijun (baz çizgisi) — trend üstündeki dinamik destek/direnç.', get: (i) => fmt(i.ichimokuKijun) },
  { key: 'sar', label: 'SAR', group: 'Trend', desc: 'Parabolic SAR — trend dönüş işareti; nokta fiyatın altındaysa yükseliş konumu.', get: (i) => fmt(i.sar) },
  { key: 'adx', label: 'ADX', group: 'Trend', desc: 'Trend gücü 0–100 (yön değil!). 25 üzeri güçlü, 20 altı yatay piyasa.', get: (i) => fmt(i.adx, 1) },
  { key: 'rsi', label: 'RSI(14)', group: 'Momentum', desc: '0–100 al/sat baskısı. 70 üzeri aşırı alım (kâr satışı), 30 altı aşırı satım (tepki).', get: (i) => fmt(i.rsi, 1) },
  { key: 'macd', label: 'MACD', group: 'Momentum', desc: 'MACD çizgisi — momentumun yönü ve hızı.', get: (i) => fmt(i.macd, 4) },
  { key: 'macdSignal', label: 'MACD Sinyal', group: 'Momentum', desc: 'MACD’nin 9 mumluk ortalaması — kesişimler alım/satım üretir.', get: (i) => fmt(i.macdSignal, 4) },
  { key: 'stochK', label: 'Stochastic K', group: 'Momentum', desc: '0–100 stokastik — kısa vadeli aşırılıklar; K’nın D’yi yukarı kesmesi al sinyali.', get: (i) => fmt(i.stochasticK, 1) },
  { key: 'stochD', label: 'Stochastic D', group: 'Momentum', desc: 'K çizgisinin ortalaması — sinyal teyidi.', get: (i) => fmt(i.stochasticD, 1) },
  { key: 'cci', label: 'CCI(20)', group: 'Momentum', desc: '±100 bandı — +100 üzeri güçlü alım, −100 altı güçlü satım bölgesi.', get: (i) => fmt(i.cci, 1) },
  { key: 'williamsR', label: 'Williams %R', group: 'Momentum', desc: '0 ile −100 arası. −80 altı aşırı satım, −20 üzeri aşırı alım.', get: (i) => fmt(i.williamsR, 1) },
  { key: 'roc', label: 'ROC %', group: 'Momentum', desc: 'Fiyatın 12 mum öncesine göre yüzde değişimi — hız göstergesi.', get: (i) => fmt(i.roc) },
  { key: 'momentum', label: 'Momentum', group: 'Momentum', desc: 'Fiyat − 10 mum önceki fiyat — yönün mutlak gücü.', get: (i) => fmt(i.momentum, 4) },
  { key: 'mfi', label: 'MFI', group: 'Momentum', desc: 'Hacim ağırlıklı RSI — paranın nereye aktığı. 20 altı aşırı satım, 80 üzeri aşırı alım.', get: (i) => fmt(i.mfi, 1) },
  { key: 'bollingerUpper', label: 'Bollinger Üst', group: 'Volatilite & Seviyeler', desc: 'Oynaklık bandının üstü — fiyat değerse zenginleşme/düzeltme riski.', get: (i) => fmt(i.bollingerUpper) },
  { key: 'bollingerLower', label: 'Bollinger Alt', group: 'Volatilite & Seviyeler', desc: 'Oynaklık bandının altı — fiyat değerse tepki alımı ihtimali.', get: (i) => fmt(i.bollingerLower) },
  { key: 'atr', label: 'ATR', group: 'Volatilite & Seviyeler', desc: 'Ortalama gerçek mum büyüklüğü — stop-loss ve hedef mesafesi buradan hesaplanır.', get: (i) => fmt(i.atr) },
  { key: 'keltnerUpper', label: 'Keltner Ü', group: 'Volatilite & Seviyeler', desc: 'ATR tabanlı kanal üstü — trend kırılımı teyidi (Bollinger ile birlikte güçlenir).', get: (i) => fmt(i.keltnerUpper) },
  { key: 'keltnerLower', label: 'Keltner A', group: 'Volatilite & Seviyeler', desc: 'ATR tabanlı kanal altı — trend dönüş uyarısı.', get: (i) => fmt(i.keltnerLower) },
  { key: 'donchianUpper', label: 'Donchian Ü', group: 'Volatilite & Seviyeler', desc: 'Son 20 mumun en yüksek fiyatı — yukarı kırılım referansı.', get: (i) => fmt(i.donchianUpper) },
  { key: 'donchianLower', label: 'Donchian A', group: 'Volatilite & Seviyeler', desc: 'Son 20 mumun en düşük fiyatı — aşağı kırılım uyarısı.', get: (i) => fmt(i.donchianLower) },
  { key: 'support', label: 'Destek', group: 'Volatilite & Seviyeler', desc: 'Alıcıların savunduğu seviye — kırılırsa satış hızlanır, ilk durak bir alt destektir.', get: (i) => fmt(i.support) },
  { key: 'resistance', label: 'Direnç', group: 'Volatilite & Seviyeler', desc: 'Satıcıların savunduğu seviye — hacimli kırılımda yukarı açılım beklenir.', get: (i) => fmt(i.resistance) },
  { key: 'vwap', label: 'VWAP', group: 'Hacim', desc: 'Hacim ağırlıklı ortalama fiyat — gün içi denge; kurumlar referans alır.', get: (i) => fmt(i.vwap) },
  { key: 'obvTrend', label: 'OBV Eğilim %', group: 'Hacim', desc: 'Hacim dengesinin yönü — fiyatla çelişiyorsa dikkat (yön değişimi habercisi).', get: (i) => fmt(i.obvTrend) + '%' },
  { key: 'volumeRatio', label: 'Hacim Oranı', group: 'Hacim', desc: 'Son mumun hacmi ÷ ortalama hacim. 1.5x üzeri = yüksek ilgi.', get: (i) => fmt(i.volumeRatio) + 'x' },
];

const INDICATOR_GROUPS: IndicatorGroup[] = ['Trend', 'Momentum', 'Volatilite & Seviyeler', 'Hacim'];
const DEFAULT_HIDDEN = ['ema200', 'sma50', 'ichimokuT', 'ichimokuK', 'sar', 'cci', 'williamsR', 'roc', 'momentum', 'mfi', 'keltnerUpper', 'keltnerLower', 'donchianUpper', 'donchianLower', 'obvTrend'];
const LS_HIDDEN_KEY = 'stockai-hidden-indicators';

const COMPARE_SUGGESTIONS = ['XU100', 'SPX', 'DAX', 'BTC/USDT', 'XAU/USD', 'USD/TRY', 'EUR/USD'];

function loadHidden(): Set<string> {
  try {
    const raw = localStorage.getItem(LS_HIDDEN_KEY);
    if (raw === null) return new Set(DEFAULT_HIDDEN);
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set(DEFAULT_HIDDEN);
  }
}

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
  theme: 'light' | 'dark';
  alerts: PriceAlert[];
  onAddAlert: (kind: AlertKind, targetValue?: number) => void;
  onAddPosition: (qty: number, entryPrice: number, stopLoss: number, takeProfit: number, side: 'LONG' | 'SHORT') => void;
  lang: string;
  dict: UiDict;
}

export default function SymbolDetail({
  symbol, onSymbolChange, tf, onTfChange, candles, source, loading, def,
  signal, ind, ai, show, onToggleShow, watch, onToggleWatch, onOpenAIReport,
  theme, alerts, onAddAlert, onAddPosition, lang, dict,
}: Props) {
  const rating = signal ? computeRating(signal) : null;
  const [translatedAi, setTranslatedAi] = useState<AIReport | null>(ai);
  useEffect(() => {
    if (!ai || lang === 'tr') { setTranslatedAi(ai); return; }
    let alive = true;
    translateAIReport(ai, lang).then((res) => { if (alive) setTranslatedAi(res); });
    return () => { alive = false; };
  }, [ai, lang]);
  const [showAllIndicators, setShowAllIndicators] = useState(true);
  const [showAllVotes, setShowAllVotes] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hidden, setHidden] = useState<Set<string>>(() => loadHidden());
  const [now, setNow] = useState(() => new Date());

  // #2 Alarm drawer
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertKind, setAlertKind] = useState<AlertKind>('priceAbove');
  const [alertTarget, setAlertTarget] = useState('');
  const [alertSavedNote, setAlertSavedNote] = useState('');

  // #5 Risk & Pozisyon hesaplayıcı
  const [balanceInput, setBalanceInput] = useState('100000');
  const [riskPctInput, setRiskPctInput] = useState('2');
  const [posSavedNote, setPosSavedNote] = useState('');

  // #6 Temel Analiz (hisse)
  const [fundamentals, setFundamentals] = useState<StockFundamentals | null>(null);

  // #10 Grafik karşılaştırma
  const [compareSym, setCompareSym] = useState<string>('');
  const [compareCandles, setCompareCandles] = useState<Candle[] | null>(null);

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => { try { localStorage.setItem(LS_HIDDEN_KEY, JSON.stringify([...hidden])); } catch { /* ignore */ } }, [hidden]);
  const mStatus = useMemo(() => marketStatus(def, now), [def, now]);

  // Reset compare & alert defaults on symbol switch
  useEffect(() => {
    setAlertOpen(false);
    setAlertSavedNote('');
    setPosSavedNote('');
    setFundamentals(null);
    if (signal) setAlertTarget(String(Number((signal.price * 1.03).toFixed(signal.price < 1 ? 4 : 2))));
  }, [symbol]);

  useEffect(() => {
    if (signal && !alertTarget) {
      setAlertTarget(String(Number((signal.price * 1.03).toFixed(signal.price < 1 ? 4 : 2))));
    }
  }, [signal?.price]);

  // #6 Temel analiz yükle (sadece hisse)
  useEffect(() => {
    if (def.asset !== 'hisse') { setFundamentals(null); return; }
    let alive = true;
    fetchFundamentals(def, candles).then((f) => { if (alive) setFundamentals(f); });
    return () => { alive = false; };
  }, [def, candles.length]);

  // #10 Karşılaştırma sembolü mumlarını yükle
  useEffect(() => {
    if (!compareSym || compareSym === symbol) { setCompareCandles(null); return; }
    const cmpDef = SYMBOLS.find((x) => x.symbol === compareSym);
    if (!cmpDef) { setCompareCandles(null); return; }
    let alive = true;
    loadCandles(cmpDef, tf, { fullHistory: true }).then(({ candles: c }) => { if (alive) setCompareCandles(c); });
    return () => { alive = false; };
  }, [compareSym, tf, symbol]);

  // 6 vade için AL/SAT hakemleri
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

  const toggleIndicator = (key: string) => setHidden((prev) => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });
  const showAllIndicatorsSet = () => setHidden(new Set());
  const showCoreIndicators = () => setHidden(new Set(DEFAULT_HIDDEN));

  const visibleDefs = INDICATOR_DEFS.filter((d) => !hidden.has(d.key));
  const visibleVotes = signal ? (showAllVotes ? signal.votes : signal.votes.slice(0, 8)) : [];

  const bullPct = signal && signal.votes.length ? Math.round((signal.bullVotes / signal.votes.length) * 100) : 0;
  const bearPct = signal && signal.votes.length ? Math.round((signal.bearVotes / signal.votes.length) * 100) : 0;
  const flatPct = Math.max(0, 100 - bullPct - bearPct);

  const activeAlertsCount = alerts.filter((a) => a.symbol === symbol && a.active).length;

  const sizing = useMemo(() => {
    if (!signal) return null;
    const bal = parseFloat(balanceInput.replace(',', '.')) || 0;
    const rp = parseFloat(riskPctInput.replace(',', '.')) || 2;
    return calcPositionSizing(bal, rp, signal.price, signal.stopLoss, signal.takeProfit);
  }, [balanceInput, riskPctInput, signal]);

  const handleSaveAlert = () => {
    const needsValue = alertKind === 'priceAbove' || alertKind === 'priceBelow';
    const val = needsValue ? parseFloat(alertTarget.replace(',', '.')) : undefined;
    if (needsValue && (!val || !Number.isFinite(val) || val <= 0)) return;
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    onAddAlert(alertKind, val);
    setAlertSavedNote('Alarm kaydedildi');
    setTimeout(() => setAlertSavedNote(''), 2500);
  };

  const handleAddPosition = () => {
    if (!signal || !sizing || sizing.qty <= 0) return;
    const side = signal.action.includes('SAT') ? 'SHORT' : 'LONG';
    onAddPosition(sizing.qty, signal.price, signal.stopLoss, signal.takeProfit, side);
    setPosSavedNote('Sanal portföye eklendi');
    setTimeout(() => setPosSavedNote(''), 2500);
  };

  const rangePos = useMemo(() => {
    if (!fundamentals?.week52Low || !fundamentals?.week52High || !signal) return null;
    const span = fundamentals.week52High - fundamentals.week52Low;
    if (span <= 0) return null;
    return Math.max(0, Math.min(100, ((signal.price - fundamentals.week52Low) / span) * 100));
  }, [fundamentals, signal]);

  return (
    <div className="symbol-detail">
      {!mStatus.open && (
        <div className="market-closed" role="status">
          <div className="mc-body">
            <strong>Piyasa şu an kapalı{source === 'simüle' ? ' — gösterilen seri simüle' : ' — son kapanış verisi gösteriliyor'}</strong>
            <small>{mStatus.note}. Sinyaller taze işlem verisine değil, kapanış verisine dayanır — seans açılınca yenileyin.</small>
          </div>
        </div>
      )}

      {/* Sembol seçici + izleme listesi + alarm */}
      <div className="picker">
        <select value={symbol} onChange={(e) => onSymbolChange(e.target.value)} aria-label="Sembol seç">
          {SYMBOLS.map((s) => <option key={s.symbol} value={s.symbol}>{s.symbol} — {s.name}</option>)}
        </select>
        <button className="icon-btn" onClick={() => setAlertOpen((v) => !v)} title="Alarm kur" aria-label="Alarm kur">
          {activeAlertsCount > 0 ? '🔔' : '🔕'}
        </button>
        <button className="icon-btn" onClick={() => onToggleWatch(symbol)} title="İzleme listesi" aria-label="İzleme listesine ekle/çıkar">
          {watch.includes(symbol) ? '★' : '☆'}
        </button>
      </div>

      {/* Kompakt alarm kurma çekmecesi */}
      {alertOpen && (
        <div className="inline-drawer fade-up" role="region" aria-label={dict.alertSetupTitle}>
          <div className="inline-drawer-head">
            <strong>{symbol} — {dict.alertSetupTitle}</strong>
            {activeAlertsCount > 0 && <span className="pill sm">{activeAlertsCount}</span>}
          </div>
          <div className="inline-drawer-row">
            <select value={alertKind} onChange={(e) => setAlertKind(e.target.value as AlertKind)} aria-label="Alarm koşulu">
              {(Object.keys(ALERT_KIND_LABEL) as AlertKind[]).map((k) => (
                <option key={k} value={k}>{ALERT_KIND_LABEL[k]}</option>
              ))}
            </select>
            {(alertKind === 'priceAbove' || alertKind === 'priceBelow') && (
              <input
                type="number"
                step="any"
                value={alertTarget}
                onChange={(e) => setAlertTarget(e.target.value)}
                placeholder="Hedef fiyat"
                aria-label="Hedef fiyat"
              />
            )}
            <button className="mini-btn primary" onClick={handleSaveAlert}>{dict.alertAddBtn}</button>
          </div>
          {alertSavedNote && <small className="up" style={{ fontWeight: 700 }}>{dict.alertSaved} ✓</small>}
        </div>
      )}

      {/* Vade çipleri */}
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

      {/* Grafik katmanları + Karşılaştır */}
      <div className="overlay-row">
        {(['ema', 'bb', 'vwap', 'ichimoku', 'sar'] as const).map((k) => (
          <label key={k} className="check">
            <input type="checkbox" checked={show[k]} onChange={() => onToggleShow(k)} disabled={Boolean(compareCandles)} />
            {k === 'ema' ? 'EMA' : k === 'bb' ? 'Bollinger' : k === 'vwap' ? 'VWAP' : k === 'ichimoku' ? 'Ichimoku' : 'SAR'}
          </label>
        ))}
        <select
          className="cmp-select"
          value={compareSym}
          onChange={(e) => setCompareSym(e.target.value)}
          aria-label="Grafikte sembol karşılaştır"
        >
          <option value="">{dict.compareNone}</option>
          {COMPARE_SUGGESTIONS.filter((s) => s !== symbol).map((s) => (
            <option key={s} value={s}>vs {s}</option>
          ))}
        </select>
      </div>

      {loading || !signal || !ind || !rating ? <p className="muted">{dict.loading}</p> : (
        <>
          {/* KOMPAKT KOMUT PANELİ */}
          <div className="cmd-panel">
            <div className="cmd-top">
              <div className="cmd-left">
                <span className="cmd-symbol">{def.symbol}<em>{def.name}</em></span>
                <span className="cmd-price mono">{fmtPrice(signal.price)}<small>{def.currency}</small></span>
                <span className={`cmd-change mono ${(ind.changePct ?? 0) >= 0 ? 'up' : 'down'}`}>
                  {(ind.changePct ?? 0) >= 0 ? '▲' : '▼'} %{fmt(Math.abs(ind.changePct ?? 0))} · {!mStatus.open ? dict.closed : source === 'canlı' ? dict.liveData : dict.simData}
                </span>
              </div>
              <div className="cmd-action" style={{ color: actionColor(signal.action) }}>
                <span className="cmd-action-label">{dict.signalLabel}</span>
                {translateSignalAction(signal.action, dict)}
              </div>
            </div>
            <div className="cmd-sub">
              <span>{dict.confidence} <b className="mono">%{signal.confidence}</b></span>
              <span>{dict.score} <b className="mono">{signal.score > 0 ? '+' : ''}{signal.score}</b></span>
              <span>{dict.trend} <b>{signal.trend}</b></span>
              <span>{dict.volatility} <b>{signal.volatilityRegime}</b></span>
            </div>
            <div className="vote-bar" aria-label={`${signal.bullVotes} / ${signal.neutralVotes} / ${signal.bearVotes}`}>
              <i className="vote-bull" style={{ width: `${bullPct}%` }} />
              <i className="vote-flat" style={{ width: `${flatPct}%` }} />
              <i className="vote-bear" style={{ width: `${bearPct}%` }} />
              <span className="vote-bar-label mono">{signal.bullVotes}▲ {signal.neutralVotes}• {signal.bearVotes}▼</span>
            </div>
          </div>

          {/* Kadran + SL/TP YANYANA */}
          <div className="duo-panel">
            <RatingGauge rating={rating.value} />
            <div className="sltp-col">
              <div className="sltp-item">
                <span className="muted small">{dict.stopLoss}</span>
                <strong className="mono down">{fmtPrice(signal.stopLoss)}</strong>
              </div>
              <div className="sltp-item">
                <span className="muted small">{dict.takeProfit}</span>
                <strong className="mono up">{fmtPrice(signal.takeProfit)}</strong>
              </div>
              <div className="sltp-item">
                <span className="muted small">{dict.riskReward}</span>
                <strong className="mono">1:{signal.riskReward}</strong>
              </div>
              <div className="sltp-note muted small">{rating.text}</div>
            </div>
          </div>

          {/* Grafik (mumlar veya % karşılaştırma) */}
          <CandleChart
            candles={candles}
            show={show}
            theme={theme}
            symbol={def.symbol}
            compare={compareCandles ? { symbol: compareSym, candles: compareCandles } : null}
            labels={{ recent: dict.recentBars, all: dict.allBars }}
          />

          {/* #6 Temel Analiz Kartı */}
          {def.asset === 'hisse' && fundamentals && (
            <details className="tool-card" open>
              <summary className="tool-summary">
                <span>{dict.fundamentalsTitle}</span>
                <small className="muted">{fundamentals.source === 'canlı' ? 'Yahoo' : '52H'}</small>
              </summary>
              <div className="fund-grid">
                <div className="fund-cell"><span>F/K (P/E)</span><strong className="mono">{fmt(fundamentals.pe)}</strong></div>
                <div className="fund-cell"><span>PD/DD</span><strong className="mono">{fmt(fundamentals.pb)}</strong></div>
                <div className="fund-cell"><span>Piyasa Değeri</span><strong className="mono">{fmtMarketCap(fundamentals.marketCap, fundamentals.currency)}</strong></div>
                <div className="fund-cell"><span>Temettü</span><strong className="mono">{fundamentals.dividendYield !== null ? `%${fmt(fundamentals.dividendYield * 100)}` : '—'}</strong></div>
                <div className="fund-cell"><span>Hedef Fiyat</span><strong className="mono">{fundamentals.targetPrice !== null ? fmtPrice(fundamentals.targetPrice) : '—'}</strong></div>
                <div className="fund-cell"><span>Kâr Marjı</span><strong className="mono">{fundamentals.profitMargins !== null ? `%${fmt(fundamentals.profitMargins * 100)}` : '—'}</strong></div>
                <div className="fund-cell"><span>ROE</span><strong className="mono">{fundamentals.roe !== null ? `%${fmt(fundamentals.roe * 100)}` : '—'}</strong></div>
                <div className="fund-cell"><span>Bilanço</span><strong className="mono">{fundamentals.nextEarnings ?? '—'}</strong></div>
              </div>
              {fundamentals.week52Low !== null && fundamentals.week52High !== null && rangePos !== null && (
                <div className="range52">
                  <div className="range52-head">
                    <span className="muted small">52H / Dönem Dip: <b className="mono">{fmtPrice(fundamentals.week52Low)}</b></span>
                    <span className="muted small">Zirve: <b className="mono">{fmtPrice(fundamentals.week52High)}</b></span>
                  </div>
                  <div className="range52-track">
                    <div className="range52-fill" style={{ width: `${rangePos}%` }} />
                    <span className="range52-dot" style={{ left: `${rangePos}%` }} />
                  </div>
                </div>
              )}
            </details>
          )}

          {/* #5 Pozisyon Büyüklüğü & Risk Hesaplayıcı */}
          {sizing && (
            <details className="tool-card">
              <summary className="tool-summary">
                <span>{dict.riskCalcTitle}</span>
                <small className="muted">{dict.riskReward}</small>
              </summary>
              <div className="risk-inputs">
                <label>
                  <span>Bakiye ({def.currency})</span>
                  <input type="number" min="0" value={balanceInput} onChange={(e) => setBalanceInput(e.target.value)} />
                </label>
                <label>
                  <span>Risk (%)</span>
                  <input type="number" min="0.1" max="25" step="0.5" value={riskPctInput} onChange={(e) => setRiskPctInput(e.target.value)} />
                </label>
              </div>
              <div className="fund-grid">
                <div className="fund-cell"><span>Adet / Lot</span><strong className="mono">{sizing.qty}</strong></div>
                <div className="fund-cell"><span>Pozisyon</span><strong className="mono">{fmtPrice(sizing.positionValue)}</strong></div>
                <div className="fund-cell"><span>{dict.stopLoss}</span><strong className="mono down">−{fmtPrice(sizing.riskAmount)}</strong></div>
                <div className="fund-cell"><span>{dict.takeProfit}</span><strong className="mono up">+{fmtPrice(sizing.potentialProfit)}</strong></div>
              </div>
              <div className="risk-actions">
                <button className="mini-btn primary" onClick={handleAddPosition} disabled={sizing.qty <= 0}>
                  {dict.addPortfolio} ({signal.action.includes('SAT') ? 'SHORT' : 'LONG'})
                </button>
                {posSavedNote && <small className="up" style={{ fontWeight: 700 }}>{posSavedNote} ✓</small>}
              </div>
            </details>
          )}

          {/* AI yorumu (özet) */}
          {translatedAi && (
            <div className="ai-inline">
              <div className="ai-inline-head">
                <h2 className="section-title" style={{ margin: 0 }}>{dict.aiCommentTitle}</h2>
                <button className="chip" onClick={onOpenAIReport}>{dict.detailedReport}</button>
              </div>
              <div className="ai-inline-body">
                <div className="ai-mini-score">{translatedAi.score}<small>/100</small></div>
                <div>
                  <div className="ai-inline-verdict">
                    <strong>{translatedAi.verdict}</strong>
                    <span className="pill sm">{translatedAi.riskLevel}</span>
                  </div>
                  <p className="muted small" style={{ margin: '6px 0 0', lineHeight: 1.5 }}>{translatedAi.summary}</p>
                  <p className="ai-suggested">{translatedAi.suggestedAction}</p>
                  <details className="ai-plan-details">
                    <summary>{dict.riskReward} Plan</summary>
                    <pre className="plan-text" style={{ marginTop: 8 }}>{translatedAi.planText}</pre>
                  </details>
                </div>
              </div>
            </div>
          )}

          {/* İndikatör paneli */}
          <div className="ind-head">
            <button className="collapse-toggle" style={{ flex: 1, borderTop: '1px solid var(--border)' }} onClick={() => setShowAllIndicators((v) => !v)} aria-expanded={showAllIndicators}>
              <span className="section-title" style={{ margin: 0 }}>{dict.indPanelTitle} <small>({visibleDefs.length}/{INDICATOR_DEFS.length})</small></span>
              <span className="chev">{showAllIndicators ? '▴' : '▾'}</span>
            </button>
            <button className="icon-text-btn" aria-expanded={settingsOpen} aria-controls="ind-settings-panel" onClick={() => setSettingsOpen((v) => !v)}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
              {dict.settings}
            </button>
          </div>
          {settingsOpen && (
            <div className="ind-settings" id="ind-settings-panel" role="region" aria-label="İndikatör ayarları">
              <h4>İndikatörleri Yönet — istemediğini kapat</h4>
              <p className="muted small" style={{ margin: '2px 0 0' }}>Kapattıkların bu cihazda hatırlanır; kimseye görünmez.</p>
              <div className="ind-settings-grid">
                {INDICATOR_DEFS.map((d) => (
                  <label key={d.key} className="ind-check">
                    <input type="checkbox" checked={!hidden.has(d.key)} onChange={() => toggleIndicator(d.key)} />
                    <span>{d.label}</span>
                  </label>
                ))}
              </div>
              <div className="ind-settings-actions">
                <button className="mini-btn" onClick={showAllIndicatorsSet}>Tümünü göster</button>
                <button className="mini-btn" onClick={showCoreIndicators}>Temel seti yükle</button>
              </div>
            </div>
          )}
          {showAllIndicators && INDICATOR_GROUPS.map((g) => {
            const list = visibleDefs.filter((d) => d.group === g);
            if (list.length === 0) return null;
            return (
              <div key={g} role="group" aria-label={g}>
                <div className="ind-group-title">{g}</div>
                {list.map((d) => (
                  <div key={d.key} className="ind-row">
                    <span className="ind-row-name">{d.label}</span>
                    <span className="ind-row-val">{ind ? d.get(ind) : '—'}</span>
                    <span className="ind-row-desc">{d.desc}</span>
                  </div>
                ))}
              </div>
            );
          })}

          {/* İndikatör oyları */}
          <button className="collapse-toggle" onClick={() => setShowAllVotes((v) => !v)} aria-expanded={showAllVotes}>
            <span className="section-title" style={{ margin: 0 }}>{dict.votesTitle}</span>
            <span className="chev">{showAllVotes ? '▴' : `▾ (${signal.votes.length})`}</span>
          </button>
          <div className="list">
            {visibleVotes.map((x) => (
              <div key={x.name} className="row static vote-row">
                <div><strong>{x.name}</strong><span className="muted">{x.detail}</span></div>
                <span className="pill sm" style={{ color: x.vote > 0 ? 'var(--up)' : x.vote < 0 ? 'var(--down)' : 'var(--muted)' }}>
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
