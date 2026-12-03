import type { Candle, IndicatorSnapshot, SignalResult } from './types';
import { computeIndicators } from './indicators';

/**
 * Gerçekçi sinyal motoru:
 * - Her indikatör bağımsız oy verir (-1 / 0 / +1), ağırlıkları farklıdır.
 * - Tek indikatöre güvenilmez: sinyal ancak birden çok indikatör
 *   aynı yöndeyse güçlenir. Çelişkide "BEKLE" döner.
 * - Güven skoru = oy birliği + trend gücü (ADX) + volatilite filtresi.
 * - Stop-loss / take-profit ATR tabanlıdır (sabit % değil).
 * Bu bir yatırım tavsiyesi değildir; eğitim amaçlıdır.
 */

interface Vote { name: string; vote: number; weight: number; detail: string }

function fmt(n: number, digits = 2) {
  return n.toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function generateSignal(candles: Candle[]): SignalResult {
  const ind: IndicatorSnapshot = computeIndicators(candles);
  const price = candles[candles.length - 1].close;
  const votes: Vote[] = [];
  const v = (name: string, vote: number, weight: number, detail: string) => votes.push({ name, vote, weight, detail });
  const cmp = (a: number | null, b: number | null) => (a === null || b === null ? null : a > b ? 1 : a < b ? -1 : 0);

  // Trend oyları
  const c1 = cmp(price, ind.ema20); if (c1 !== null) v('Fiyat vs EMA20', c1, 1.2, `Fiyat ${fmt(price)} vs EMA20 ${fmt(ind.ema20!)}`);
  const c2 = cmp(ind.ema20, ind.ema50); if (c2 !== null) v('EMA20 vs EMA50', c2, 1.5, `EMA20 ${fmt(ind.ema20!)} / EMA50 ${fmt(ind.ema50!)}`);
  const c3 = cmp(ind.ema50, ind.ema200); if (c3 !== null) v('EMA50 vs EMA200', c3, 1.5, `EMA50 ${fmt(ind.ema50!)} / EMA200 ${fmt(ind.ema200!)}`);
  const c4 = cmp(price, ind.sma50); if (c4 !== null) v('Fiyat vs SMA50', c4, 1.0, `Fiyat vs SMA50 ${fmt(ind.sma50!)}`);
  const c5 = cmp(price, ind.vwap); if (c5 !== null) v('Fiyat vs VWAP', c5, 1.2, `VWAP ${fmt(ind.vwap!)}`);
  const c6 = cmp(ind.ichimokuTenkan, ind.ichimokuKijun); if (c6 !== null) v('Ichimoku TK', c6, 1.0, `Tenkan ${fmt(ind.ichimokuTenkan!)} / Kijun ${fmt(ind.ichimokuKijun!)}`);
  const cloudTop = ind.ichimokuSenkouA !== null && ind.ichimokuSenkouB !== null ? Math.max(ind.ichimokuSenkouA, ind.ichimokuSenkouB) : null;
  const cloudBot = ind.ichimokuSenkouA !== null && ind.ichimokuSenkouB !== null ? Math.min(ind.ichimokuSenkouA, ind.ichimokuSenkouB) : null;
  if (cloudTop !== null && price > cloudTop) v('Ichimoku Bulut', 1, 1.2, 'Fiyat bulutun üzerinde');
  else if (cloudBot !== null && price < cloudBot) v('Ichimoku Bulut', -1, 1.2, 'Fiyat bulutun altında');
  const c7 = cmp(price, ind.sar); if (c7 !== null) v('Parabolic SAR', c7, 0.8, `SAR ${fmt(ind.sar!)}`);
  const c8 = cmp(ind.macd, ind.macdSignal); if (c8 !== null) v('MACD', c8, 1.5, `MACD ${fmt(ind.macd!, 4)} / Sinyal ${fmt(ind.macdSignal!, 4)}`);

  // Momentum / osilatör oyları (aşırı alım/satım tersine dönüş olarak okunur)
  if (ind.rsi !== null) {
    const vote = ind.rsi < 35 ? 1 : ind.rsi > 65 ? -1 : ind.rsi > 50 ? 1 : ind.rsi < 50 ? -1 : 0;
    v('RSI(14)', vote, 1.4, `RSI ${fmt(ind.rsi, 1)}`);
  }
  if (ind.stochasticK !== null && ind.stochasticD !== null) {
    const vote = ind.stochasticK < 25 ? 1 : ind.stochasticK > 75 ? -1 : cmp(ind.stochasticK, ind.stochasticD) ?? 0;
    v('Stochastic', vote, 0.9, `K ${fmt(ind.stochasticK, 1)} / D ${fmt(ind.stochasticD, 1)}`);
  }
  if (ind.cci !== null) v('CCI(20)', ind.cci < -100 ? 1 : ind.cci > 100 ? -1 : ind.cci > 0 ? 1 : -1, 0.8, `CCI ${fmt(ind.cci, 1)}`);
  if (ind.williamsR !== null) v('Williams %R', ind.williamsR < -80 ? 1 : ind.williamsR > -20 ? -1 : 0, 0.7, `%R ${fmt(ind.williamsR, 1)}`);
  if (ind.roc !== null) v('ROC(12)', ind.roc > 0 ? 1 : -1, 0.8, `ROC %${fmt(ind.roc, 2)}`);
  if (ind.momentum !== null) v('Momentum(10)', ind.momentum > 0 ? 1 : -1, 0.7, `Mom ${fmt(ind.momentum, 4)}`);
  if (ind.mfi !== null) v('MFI(14)', ind.mfi < 30 ? 1 : ind.mfi > 70 ? -1 : ind.mfi > 50 ? 1 : -1, 0.9, `MFI ${fmt(ind.mfi, 1)}`);

  // Bollinger / kanal konumu
  if (ind.bollingerLower !== null && ind.bollingerUpper !== null) {
    if (price <= ind.bollingerLower * 1.005) v('Bollinger', 1, 0.9, 'Alt banda yakın (tepki ihtimali)');
    else if (price >= ind.bollingerUpper * 0.995) v('Bollinger', -1, 0.9, 'Üst banda yakın (düzeltme ihtimali)');
    else v('Bollinger', cmp(price, ind.bollingerMid) ?? 0, 0.5, 'Bant içinde');
  }
  if (ind.donchianUpper !== null && ind.donchianLower !== null) {
    const range = ind.donchianUpper - ind.donchianLower;
    const pos = range > 0 ? (price - ind.donchianLower) / range : 0.5;
    v('Donchian(20)', pos > 0.8 ? 1 : pos < 0.2 ? -1 : 0, 0.6, `Kanal konumu %${fmt(pos * 100, 0)}`);
  }

  // Hacim / OBV
  if (ind.obvTrend !== null && ind.obvTrend !== 0) v('OBV', ind.obvTrend > 0 ? 1 : -1, 0.8, `OBV eğilim %${fmt(ind.obvTrend, 2)}`);
  if (ind.volumeRatio !== null && ind.volumeRatio > 1.5) {
    const dir = (ind.changePct ?? 0) >= 0 ? 1 : -1;
    v('Hacim', dir, 0.9, `Hacim ortalamanın ${fmt(ind.volumeRatio, 1)}x üzerinde`);
  }

  const totalWeight = votes.reduce((a, x) => a + x.weight, 0) || 1;
  const weighted = votes.reduce((a, x) => a + x.vote * x.weight, 0);
  const score = Math.round((weighted / totalWeight) * 100);
  const bull = votes.filter((x) => x.vote > 0).length;
  const bear = votes.filter((x) => x.vote < 0).length;
  const neutral = votes.length - bull - bear;
  const agreement = Math.max(bull, bear) / Math.max(1, votes.length);

  // Güven: birliği + ADX trend gücü + volatilite cezası
  const adx = ind.adx ?? 20;
  const atrPct = ind.atrPct ?? 1;
  let confidence = Math.round(agreement * 70 + Math.min(adx, 50) * 0.5);
  if (atrPct > 4) confidence -= 12; // aşırı volatilitede sinyal zayıflar
  if (atrPct < 0.3) confidence -= 8; // ölü piyasada sinyal zayıflar
  confidence = Math.max(5, Math.min(96, confidence));

  const trend: SignalResult['trend'] = score > 15 ? 'Yükseliş' : score < -15 ? 'Düşüş' : 'Yatay';
  const volatilityRegime: SignalResult['volatilityRegime'] = atrPct > 3 ? 'Yüksek' : atrPct < 0.8 ? 'Düşük' : 'Normal';

  let action: SignalResult['action'] = 'BEKLE';
  if (score >= 48 && confidence >= 62) action = 'GÜÇLÜ AL';
  else if (score >= 17) action = 'AL';
  else if (score <= -48 && confidence >= 62) action = 'GÜÇLÜ SAT';
  else if (score <= -17) action = 'SAT';

  // ATR tabanlı SL/TP — gerçekçi risk yönetimi
  const atr = ind.atr ?? price * 0.01;
  const isBuy = score >= 0;
  const stopLoss = isBuy ? price - atr * 1.5 : price + atr * 1.5;
  const takeProfit = isBuy ? price + atr * 2.5 : price - atr * 2.5;
  const risk = Math.abs(price - stopLoss) || atr;
  const reward = Math.abs(takeProfit - price);
  const riskReward = Math.round((reward / risk) * 10) / 10;

  const summary =
    action === 'BEKLE'
      ? `İndikatörler çelişkili (${bull} al / ${bear} sat oyu). Net bir yön yok; beklemek daha gerçekçi.`
      : `${votes.length} indikatörün ${Math.max(bull, bear)} tanesi ${isBuy ? 'al' : 'sat'} yönünde. Skor ${score}, güven %${confidence}. ATR bazlı SL/TP uygulandı.`;

  return {
    action, score, confidence, price, stopLoss, takeProfit, riskReward,
    votes, bullVotes: bull, bearVotes: bear, neutralVotes: neutral,
    trend, volatilityRegime, summary,
  };
}
