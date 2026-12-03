import type { AIReport, Candle, SymbolDef } from './types';
import { computeIndicators } from './indicators';
import { generateSignal } from './signals';

/**
 * Yerel "AI" değerlendirme motoru (kural tabanlı, açıklanabilir):
 * Trend, momentum, volatilite ve seviye analizini birleştirip
 * Türkçe özet + somut işlem planı üretir.
 *
 * SKOR DİSİPLİNİ: 90+ nadir olmalı — ham skor sıkıştırılır ve
 * 50'ye çekilir; 30–70 bandı "normal" sonuçtur.
 */
export function generateAIReport(candles: Candle[], def: SymbolDef): AIReport {
  const ind = computeIndicators(candles);
  const sig = generateSignal(candles);
  const price = sig.price;
  const fmt = (n: number | null, d = 2) => (n === null ? '—' : n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const distPct = (to: number) => (Math.abs(to - price) / price * 100).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  // 0-100 AI skoru: sıkıştırılmış, 90+ zor ve nadir
  let raw = 50 + sig.score * 0.32;
  if (ind.rsi !== null) raw += ind.rsi > 45 && ind.rsi < 65 ? 5 : ind.rsi > 78 || ind.rsi < 22 ? -6 : 0;
  if (ind.adx !== null && ind.adx > 25) raw += 4;
  const score = Math.max(8, Math.min(88, Math.round(50 + (raw - 50) * 0.82)));

  const riskLevel: AIReport['riskLevel'] =
    (ind.atrPct ?? 1) > 4 ? 'Çok Yüksek' : (ind.atrPct ?? 1) > 2.5 ? 'Yüksek' : (ind.atrPct ?? 1) > 1 ? 'Orta' : 'Düşük';

  const verdict =
    score >= 72 ? 'Güçlü Pozitif' : score >= 58 ? 'Pozitif' : score >= 44 ? 'Nötr / Kararsız' : score >= 30 ? 'Negatif' : 'Güçlü Negatif';

  const trendText =
    sig.trend === 'Yükseliş'
      ? `Fiyat EMA20 (${fmt(ind.ema20)}) ve EMA50 (${fmt(ind.ema50)}) üzerinde; kısa ve orta vadeli trend yukarı. ADX ${fmt(ind.adx, 1)} — trend ${ind.adx !== null && ind.adx > 25 ? 'güçlü, sinyal daha güvenilir' : 'zayıf, kırılıma teyit gerekir'}.`
      : sig.trend === 'Düşüş'
        ? `Fiyat EMA20 (${fmt(ind.ema20)}) ve EMA50 (${fmt(ind.ema50)}) altında; trend aşağı. ADX ${fmt(ind.adx, 1)} — ${ind.adx !== null && ind.adx > 25 ? 'düşüş trendi teyitte' : 'zayıf, dip arayışı erken'}.`
        : `Trend yatay; fiyat EMA20 (${fmt(ind.ema20)}) etrafında dalgalanıyor. Yön için hacim ve net kırılım bekleyin.`;

  const momentumText = `RSI ${fmt(ind.rsi, 1)} — ${ind.rsi !== null && ind.rsi > 70 ? 'aşırı alım, düzeltme riski' : ind.rsi !== null && ind.rsi < 30 ? 'aşırı satım, tepki ihtimali' : 'orta bölgede'}. MACD histogramı ${fmt(ind.macdHist, 4)}, momentum ${ind.macdHist !== null && ind.macdHist > 0 ? 'pozitif' : 'negatif'}. Stochastic K ${fmt(ind.stochasticK, 1)} — %${fmt(ind.stochasticK, 0)} ${ind.stochasticK !== null && ind.stochasticK > 80 ? 'aşırı alımda' : ind.stochasticK !== null && ind.stochasticK < 20 ? 'aşırı satımda' : 'dengeli'}.`;

  const volatilityText = `ATR ${fmt(ind.atr)} (%${fmt(ind.atrPct)}). Rejim: ${sig.volatilityRegime}. ${riskLevel === 'Çok Yüksek' || riskLevel === 'Yüksek' ? 'Pozisyonu küçük tutun; stop-loss zorunlu.' : riskLevel === 'Düşük' ? 'Sakin piyasa — kırılım sert gelebilir.' : 'Standart risk yönetimi yeterli.'}`;

  const support = ind.support ?? price * 0.94;
  const resistance = ind.resistance ?? price * 1.06;
  let range = resistance - support;
  if (!(range > 0)) range = (ind.atr ?? price * 0.02) * 2.5;
  const atr = ind.atr ?? range / 2.5;
  const tp2 = resistance + range * 0.618;
  const breakdownTarget = support - range * 0.618;

  const levelsText = `Fiyat ${fmt(price)} • Destek ${fmt(support)} • Direnç ${fmt(resistance)} • VWAP ${fmt(ind.vwap)} — fiyat VWAP ${price >= (ind.vwap ?? price) ? 'üzerinde (gün içi alıcılar kârda)' : 'altında (gün içi satıcılar baskın)'}.`;

  // ——— Somut işlem planı: alım bölgesi, direnç senaryosu, destek senaryosu ———
  const emaMid = ind.ema20 ?? ind.sma20 ?? price;
  const entryLow = Math.min(emaMid, price) - atr * 0.35;
  const entryHigh = Math.max(emaMid, price) + atr * 0.35;
  const stretched = price > entryHigh * 1.02;
  const stretchedPct = ((price / entryHigh - 1) * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  const slDist = distPct(sig.stopLoss);
  const tp1Dist = distPct(sig.takeProfit);
  const tp2Dist = distPct(tp2);
  const planText = [
    `1) ALIM BÖLGESİ: ${fmt(entryLow)} – ${fmt(entryHigh)} (EMA20/SMA20 bandı ± 0,35 ATR). Bölgeye girilmeden alım yapılmaz; kovalamak yok.`,
    stretched
      ? `   Uyarı: fiyat alım bölgesinden ~%${stretchedPct} uzakta — kovalamayın; ${fmt(entryHigh)} altına geri çekilme bekleyin.`
      : `   Fiyat bölgenin içinde/yakınında — kademeli giriş uygun.`,
    `2) STOP-LOSS: ${fmt(sig.stopLoss)} (fiyatın %${slDist} altı). Kapanışla altına inerse tez geçersizdir, pozisyonu kapatın.`,
    `3) HEDEFLER: Hedef 1 ${fmt(sig.takeProfit)} (+%${tp1Dist}) • Hedef 2 ${fmt(tp2)} (+%${tp2Dist}, direnç + 0,618 projeksiyon).`,
    `4) DİRENÇ SENARYOSU: ${fmt(resistance)} üzerinde net kırılım + hacim varsa → ${fmt(tp2)} açılımı beklenir. Kırılım sahteyse (kapanış direnç altında) ${fmt(entryHigh)}'e geri çekilme riski yüksek.`,
    `5) DESTEK SENARYOSU: ${fmt(support)} altında kapanış → satış hızlanır, ilk durak ${fmt(breakdownTarget)} (aralığın 0,618'i). Destek tutarsa tepki ${fmt(emaMid)}'e gelebilir.`,
    `6) R/R: 1:${sig.riskReward} • ATR ${fmt(atr)} (%${fmt(ind.atrPct)}) • Güven %${sig.confidence}.`,
  ].join('\n');

  const pros: string[] = [];
  const cons: string[] = [];
  if (sig.bullVotes > sig.bearVotes) pros.push(`${sig.bullVotes} indikatör al yönünde oy verdi (${sig.bearVotes} satış oyu)`);
  if (sig.bearVotes > sig.bullVotes) cons.push(`${sig.bearVotes} indikatör sat yönünde oy verdi (${sig.bullVotes} alış oyu)`);
  if (ind.rsi !== null && ind.rsi < 40) pros.push(`RSI ${fmt(ind.rsi, 1)} — dip bölgesinde, tepki potansiyeli`);
  if (ind.rsi !== null && ind.rsi > 65) cons.push(`RSI ${fmt(ind.rsi, 1)} — aşırı alım, düzeltme riski`);
  if (ind.adx !== null && ind.adx > 25) pros.push(`ADX ${fmt(ind.adx, 1)} — trend güçlü`);
  if (ind.adx !== null && ind.adx < 18) cons.push(`ADX ${fmt(ind.adx, 1)} — trend zayıf, yatay`);
  if (ind.volumeRatio !== null && ind.volumeRatio > 1.4) pros.push(`Hacim ortalamanın ${fmt(ind.volumeRatio, 1)} katı`);
  if (ind.volumeRatio !== null && ind.volumeRatio < 0.6) cons.push(`Hacim ortalamanın ${fmt(ind.volumeRatio, 1)}x'i — hareket cılız`);
  if (ind.mfi !== null && ind.mfi > 60) pros.push(`MFI ${fmt(ind.mfi, 1)} — para akışı pozitif`);
  if (ind.mfi !== null && ind.mfi < 40) cons.push(`MFI ${fmt(ind.mfi, 1)} — para akışı negatif`);
  if (ind.bollingerLower !== null && price <= ind.bollingerLower * 1.01) pros.push('Fiyat alt Bollinger bandında — klasik tepki bölgesi');
  if (ind.bollingerUpper !== null && price >= ind.bollingerUpper * 0.99) cons.push('Fiyat üst Bollinger bandında — kâr alım riski');
  if (riskLevel === 'Yüksek' || riskLevel === 'Çok Yüksek') cons.push(`Volatilite yüksek (%${fmt(ind.atrPct)}) — düşük pozisyon boyutu şart`);
  if (ind.changePct !== null && ind.changePct > 8) cons.push(`Son dönemde %${fmt(ind.changePct)} yükseldi — geç kalma riski`);
  if (ind.changePct !== null && ind.changePct < -8) pros.push(`Son dönemde %${fmt(ind.changePct)} düştü — ucuzlama alanı`);
  if (!pros.length) pros.push('Teknik görünüm dengeli');
  if (!cons.length) cons.push('Belirgin olumsuz sinyal yok');

  const summary = `${def.name} (${def.symbol}) — AI skoru ${score}/100 (${verdict}). Sinyal: ${sig.action}, güven %${sig.confidence}. ${stretched ? `Fiyat alım bölgesinden uzak; geri çekilme bekleyin (${fmt(entryLow)} – ${fmt(entryHigh)}).` : `Alım bölgesi: ${fmt(entryLow)} – ${fmt(entryHigh)}.`} Bu değerlendirme teknik veriden üretilir; temel analiz ve haber akışı ayrıca doğrulanmalıdır.`;

  const suggestedAction =
    sig.action === 'GÜÇLÜ AL' || sig.action === 'AL'
      ? `Kademeli alımı ${fmt(entryLow)} – ${fmt(entryHigh)} bölgesinden değerlendirin. Stop ${fmt(sig.stopLoss)} kapanışla altındaysa çıkın. Hedefler ${fmt(sig.takeProfit)} ve ${fmt(tp2)}.`
      : sig.action === 'GÜÇLÜ SAT' || sig.action === 'SAT'
        ? `Uzun pozisyon açmayın / kâr alımı değerlendirin. ${fmt(support)} altı kapanış ${fmt(breakdownTarget)} kapısını açar; ${fmt(resistance)} üzeri kapanış senaryoyu bozar.`
        : `Beklemede kalın. Alım için ${fmt(entryLow)} – ${fmt(entryHigh)} bölgesi + hacimli tepki; satım için ${fmt(support)} altı kapanış bekleyin.`;

  return { score, verdict, riskLevel, trendText, momentumText, volatilityText, levelsText, planText, pros, cons, summary, suggestedAction };
}
