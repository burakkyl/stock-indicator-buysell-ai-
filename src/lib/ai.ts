import type { AIReport, Candle, SymbolDef } from './types';
import { computeIndicators } from './indicators';
import { generateSignal } from './signals';

/**
 * Yerel "AI" değerlendirme motoru (kural tabanlı, açıklanabilir):
 * Trend, momentum, volatilite ve seviye analizini birleştirip
 * Türkçe özet + artı/eksi listesi üretir. İleride bir LLM API
 * anahtarı eklenirse bu raporun üstüne doğal dil katmanı eklenebilir.
 */
export function generateAIReport(candles: Candle[], def: SymbolDef): AIReport {
  const ind = computeIndicators(candles);
  const sig = generateSignal(candles);
  const price = sig.price;
  const fmt = (n: number | null, d = 2) => (n === null ? '—' : n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }));

  // 0-100 AI skoru: sinyal skoru + RSI sağlığı + trend hizası
  let score = 50 + sig.score * 0.45;
  if (ind.rsi !== null) score += ind.rsi > 45 && ind.rsi < 65 ? 6 : ind.rsi > 75 || ind.rsi < 25 ? -6 : 0;
  if (ind.adx !== null && ind.adx > 25) score += 5;
  score = Math.max(2, Math.min(98, Math.round(score)));

  const riskLevel: AIReport['riskLevel'] =
    (ind.atrPct ?? 1) > 4 ? 'Çok Yüksek' : (ind.atrPct ?? 1) > 2.5 ? 'Yüksek' : (ind.atrPct ?? 1) > 1 ? 'Orta' : 'Düşük';

  const verdict =
    score >= 75 ? 'Güçlü Pozitif' : score >= 60 ? 'Pozitif' : score >= 45 ? 'Nötr / Kararsız' : score >= 30 ? 'Negatif' : 'Güçlü Negatif';

  const trendText =
    sig.trend === 'Yükseliş'
      ? `Fiyat EMA20 (${fmt(ind.ema20)}) ve EMA50 (${fmt(ind.ema50)}) üzerinde; kısa ve orta vadeli trend yukarı yönlü. ADX ${fmt(ind.adx, 1)} trend gücünü ${ind.adx && ind.adx > 25 ? 'destekliyor' : 'zayıf gösteriyor'}.`
      : sig.trend === 'Düşüş'
        ? `Fiyat EMA20 (${fmt(ind.ema20)}) ve EMA50 (${fmt(ind.ema50)}) altında; trend aşağı yönlü. ADX ${fmt(ind.adx, 1)}.`
        : `Trend yatay; fiyat EMA20 (${fmt(ind.ema20)}) civarında dalgalanıyor. Net yön için hacim artışı beklenmeli.`;

  const momentumText = `RSI ${fmt(ind.rsi, 1)} (${ind.rsi !== null && ind.rsi > 70 ? 'aşırı alım bölgesinde, düzeltme riski var' : ind.rsi !== null && ind.rsi < 30 ? 'aşırı satım bölgesinde, tepki ihtimali var' : 'nötr bölgede'}). MACD histogramı ${fmt(ind.macdHist, 4)} — momentum ${ind.macdHist !== null && ind.macdHist > 0 ? 'pozitif' : 'negatif'}. Stochastic K ${fmt(ind.stochasticK, 1)}.`;

  const volatilityText = `ATR ${fmt(ind.atr)} (%${fmt(ind.atrPct)}). Volatilite rejimi: ${sig.volatilityRegime}. ${riskLevel === 'Çok Yüksek' ? 'Pozisyon büyüklüğünü küçük tut, stop-loss şart.' : riskLevel === 'Düşük' ? 'Sakin piyasa; kırılım sonrası hareket sert olabilir.' : 'Normal risk yönetimi yeterli.'}`;

  const levelsText = `Destek ${fmt(ind.support)} / Direnç ${fmt(ind.resistance)}. Fiyat ${fmt(price)}. VWAP ${fmt(ind.vwap)} — fiyat VWAP ${price > (ind.vwap ?? price) ? 'üzerinde (gün içi alıcılar kârda)' : 'altında (gün içi satıcılar baskın)'}.`;

  const pros: string[] = [];
  const cons: string[] = [];
  if (sig.bullVotes > sig.bearVotes) pros.push(`${sig.bullVotes} indikatör al yönünde oy verdi`);
  if (sig.bearVotes > sig.bullVotes) cons.push(`${sig.bearVotes} indikatör sat yönünde oy verdi`);
  if (ind.rsi !== null && ind.rsi < 40) pros.push(`RSI ${fmt(ind.rsi, 1)} — dip bölgesinde, tepki potansiyeli`);
  if (ind.rsi !== null && ind.rsi > 65) cons.push(`RSI ${fmt(ind.rsi, 1)} — aşırı alım, düzeltme riski`);
  if (ind.adx !== null && ind.adx > 25) pros.push(`ADX ${fmt(ind.adx, 1)} — trend güçlü, sinyal daha güvenilir`);
  if (ind.adx !== null && ind.adx < 18) cons.push(`ADX ${fmt(ind.adx, 1)} — trend zayıf, yatay piyasa`);
  if (ind.volumeRatio !== null && ind.volumeRatio > 1.4) pros.push(`Hacim ortalamanın ${fmt(ind.volumeRatio, 1)} katı — ilgi yüksek`);
  if (ind.mfi !== null && ind.mfi > 60) pros.push(`MFI ${fmt(ind.mfi, 1)} — para akışı pozitif`);
  if (ind.mfi !== null && ind.mfi < 40) cons.push(`MFI ${fmt(ind.mfi, 1)} — para akışı negatif`);
  if (ind.bollingerLower !== null && price <= ind.bollingerLower * 1.01) pros.push('Fiyat alt banda yakın — klasik tepki bölgesi');
  if (ind.bollingerUpper !== null && price >= ind.bollingerUpper * 0.99) cons.push('Fiyat üst banda yakın — kâr alım riski');
  if (riskLevel === 'Yüksek' || riskLevel === 'Çok Yüksek') cons.push(`Yüksek volatilite (%${fmt(ind.atrPct)}) — ani hareket riski`);
  if (ind.changePct !== null && ind.changePct > 8) cons.push(`Son dönemde %${fmt(ind.changePct)} yükseldi — geç kalma riski`);
  if (ind.changePct !== null && ind.changePct < -8) pros.push(`Son dönemde %${fmt(ind.changePct)} düştü — ucuzlama fırsatı olabilir`);
  if (!pros.length) pros.push('Teknik görünüm dengeli');
  if (!cons.length) cons.push('Belirgin olumsuz sinyal yok');

  const summary = `${def.name} (${def.symbol}) için AI skoru ${score}/100 — ${verdict}. Sinyal: ${sig.action} (güven %${sig.confidence}). ${sig.summary} Bu değerlendirme teknik indikatörlere dayanır; temel analiz ve haber akışı ayrıca kontrol edilmelidir.`;

  const suggestedAction =
    sig.action === 'GÜÇLÜ AL' || sig.action === 'AL'
      ? `Kademeli alım düşünülebilir. Stop: ${fmt(sig.stopLoss)}, Hedef: ${fmt(sig.takeProfit)} (R:R 1:${sig.riskReward}).`
      : sig.action === 'GÜÇLÜ SAT' || sig.action === 'SAT'
        ? `Uzun pozisyondan kaçınma / kâr alımı. Stop: ${fmt(sig.stopLoss)}, Hedef: ${fmt(sig.takeProfit)}.`
        : 'Şu an bekle; sinyal netleşince tekrar değerlendir.';

  return { score, verdict, riskLevel, trendText, momentumText, volatilityText, levelsText, pros, cons, summary, suggestedAction };
}
