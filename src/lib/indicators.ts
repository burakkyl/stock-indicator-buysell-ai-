import type { Candle, IndicatorSnapshot } from './types';

/**
 * 20+ teknik indikatör — tamamı istemcide, gerçek mum verisiyle hesaplanır.
 * Hiçbir indikatör "geleceği garanti etmez"; sinyal motoru bunları
 * ağırlıklı oylamayla birleştirir (bkz. signals.ts).
 */

const closes = (c: Candle[]) => c.map((x) => x.close);
const highs = (c: Candle[]) => c.map((x) => x.high);
const lows = (c: Candle[]) => c.map((x) => x.low);
const vols = (c: Candle[]) => c.map((x) => x.volume);

export function sma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function ema(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period) return out;
  const k = 2 / (period + 1);
  let prev = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  out[period - 1] = prev;
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

function last<T>(arr: (T | null)[]): T | null {
  for (let i = arr.length - 1; i >= 0; i--) if (arr[i] !== null) return arr[i];
  return null;
}

export function rsiSeries(values: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period + 1) return out;
  let gain = 0, loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = values[i] - values[i - 1];
    if (d >= 0) gain += d; else loss -= d;
  }
  let avgGain = gain / period, avgLoss = loss / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(d, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-d, 0)) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

function atrSeries(candles: Candle[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  const tr: number[] = [];
  for (let i = 0; i < candles.length; i++) {
    if (i === 0) { tr.push(candles[i].high - candles[i].low); continue; }
    const pc = candles[i - 1].close;
    tr.push(Math.max(candles[i].high - candles[i].low, Math.abs(candles[i].high - pc), Math.abs(candles[i].low - pc)));
  }
  const s = sma(tr, period);
  return s;
}

function macdSeries(values: number[]) {
  const e12 = ema(values, 12), e26 = ema(values, 26);
  const macd = values.map((_, i) => (e12[i] !== null && e26[i] !== null ? (e12[i] as number) - (e26[i] as number) : null));
  const clean = macd.map((v) => v ?? 0);
  const sig = ema(clean, 9);
  const hist = macd.map((v, i) => (v !== null && sig[i] !== null ? v - (sig[i] as number) : null));
  return { macd, signal: sig, hist };
}

function bollinger(values: number[], period = 20, mult = 2) {
  const mid = sma(values, period);
  const n = values.length;
  const upper: (number | null)[] = new Array(n).fill(null);
  const lower: (number | null)[] = new Array(n).fill(null);
  for (let i = period - 1; i < n; i++) {
    const mean = mid[i];
    if (mean === null) continue;
    let sumSq = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = values[j] - mean;
      sumSq += diff * diff;
    }
    const sd = Math.sqrt(sumSq / period);
    upper[i] = mean + mult * sd;
    lower[i] = mean - mult * sd;
  }
  return { upper, lower, mid };
}

function stochastic(candles: Candle[], period = 14, dPeriod = 3) {
  const n = candles.length;
  const k: (number | null)[] = new Array(n).fill(null);
  for (let i = period - 1; i < n; i++) {
    let hh = -Infinity, ll = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      if (candles[j].high > hh) hh = candles[j].high;
      if (candles[j].low < ll) ll = candles[j].low;
    }
    k[i] = hh === ll ? 50 : ((candles[i].close - ll) / (hh - ll)) * 100;
  }
  const d = sma(k.map((v) => v ?? 0), dPeriod).map((v, i) => (k[i] === null ? null : v));
  return { k, d };
}

function vwapSeries(candles: Candle[]): (number | null)[] {
  const out: (number | null)[] = [];
  let pv = 0, vv = 0;
  for (const c of candles) {
    const tp = (c.high + c.low + c.close) / 3;
    pv += tp * c.volume; vv += c.volume;
    out.push(vv > 0 ? pv / vv : null);
  }
  return out;
}

function ichimoku(candles: Candle[]) {
  const n = candles.length;
  const mid = (p: number) => {
    const out: (number | null)[] = new Array(n).fill(null);
    for (let i = p - 1; i < n; i++) {
      let hh = -Infinity, ll = Infinity;
      for (let j = i - p + 1; j <= i; j++) {
        if (candles[j].high > hh) hh = candles[j].high;
        if (candles[j].low < ll) ll = candles[j].low;
      }
      out[i] = (hh + ll) / 2;
    }
    return out;
  };
  const tenkan = mid(9), kijun = mid(26);
  const senkouA = tenkan.map((v, i) => (v !== null && kijun[i] !== null ? (v + (kijun[i] as number)) / 2 : null));
  const senkouB = mid(52);
  const chikou = closes(candles);
  return { tenkan, kijun, senkouA, senkouB, chikou };
}

function sarSeries(candles: Candle[], step = 0.02, maxAf = 0.2): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length < 2) return out;
  let trendUp = candles[1].close >= candles[0].close;
  let sar = trendUp ? candles[0].low : candles[0].high;
  let ep = trendUp ? candles[0].high : candles[0].low;
  let af = step;
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    out[i] = sar;
    if (trendUp) {
      if (c.low < sar) { trendUp = false; sar = ep; ep = c.low; af = step; }
      else { sar = Math.min(sar + af * (ep - sar), candles[i - 1].low, i >= 2 ? candles[i - 2].low : sar); if (c.high > ep) { ep = c.high; af = Math.min(af + step, maxAf); } }
    } else {
      if (c.high > sar) { trendUp = true; sar = ep; ep = c.high; af = step; }
      else { sar = Math.max(sar + af * (ep - sar), candles[i - 1].high, i >= 2 ? candles[i - 2].high : sar); if (c.low < ep) { ep = c.low; af = Math.min(af + step, maxAf); } }
    }
  }
  return out;
}

function obvSeries(candles: Candle[]): number[] {
  const out: number[] = [0];
  for (let i = 1; i < candles.length; i++) {
    const d = candles[i].close - candles[i - 1].close;
    out.push(out[i - 1] + (d > 0 ? candles[i].volume : d < 0 ? -candles[i].volume : 0));
  }
  return out;
}

function cciSeries(candles: Candle[], period = 20): (number | null)[] {
  const n = candles.length;
  const tp = new Array<number>(n);
  for (let i = 0; i < n; i++) tp[i] = (candles[i].high + candles[i].low + candles[i].close) / 3;
  const out: (number | null)[] = new Array(n).fill(null);
  for (let i = period - 1; i < n; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += tp[j];
    const mean = sum / period;
    let mdSum = 0;
    for (let j = i - period + 1; j <= i; j++) mdSum += Math.abs(tp[j] - mean);
    const md = mdSum / period;
    out[i] = md === 0 ? 0 : (tp[i] - mean) / (0.015 * md);
  }
  return out;
}

function williamsSeries(candles: Candle[], period = 14): (number | null)[] {
  const n = candles.length;
  const out: (number | null)[] = new Array(n).fill(null);
  for (let i = period - 1; i < n; i++) {
    let hh = -Infinity, ll = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      if (candles[j].high > hh) hh = candles[j].high;
      if (candles[j].low < ll) ll = candles[j].low;
    }
    out[i] = hh === ll ? -50 : ((hh - candles[i].close) / (hh - ll)) * -100;
  }
  return out;
}

function adxSeries(candles: Candle[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length < period * 2) return out;
  const plusDM: number[] = [0], minusDM: number[] = [0], tr: number[] = [0];
  for (let i = 1; i < candles.length; i++) {
    const up = candles[i].high - candles[i - 1].high;
    const down = candles[i - 1].low - candles[i].low;
    plusDM.push(up > down && up > 0 ? up : 0);
    minusDM.push(down > up && down > 0 ? down : 0);
    const pc = candles[i - 1].close;
    tr.push(Math.max(candles[i].high - candles[i].low, Math.abs(candles[i].high - pc), Math.abs(candles[i].low - pc)));
  }
  const sTR = sma(tr, period), sP = sma(plusDM, period), sM = sma(minusDM, period);
  const dx: (number | null)[] = [];
  for (let i = 0; i < candles.length; i++) {
    if (sTR[i] && sP[i] !== null && sM[i] !== null) {
      const p = (sP[i] as number) / (sTR[i] as number) * 100;
      const m = (sM[i] as number) / (sTR[i] as number) * 100;
      dx.push(p + m === 0 ? 0 : Math.abs(p - m) / (p + m) * 100);
    } else dx.push(null);
  }
  const adx = sma(dx.map((v) => v ?? 0), period);
  for (let i = 0; i < candles.length; i++) out[i] = dx[i] === null ? null : adx[i];
  return out;
}

function mfiSeries(candles: Candle[], period = 14): (number | null)[] {
  const out: (number | null)[] = [];
  for (let i = 0; i < candles.length; i++) {
    if (i < period) { out.push(null); continue; }
    let pos = 0, neg = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const tp = (candles[j].high + candles[j].low + candles[j].close) / 3;
      const prevTp = (candles[j - 1].high + candles[j - 1].low + candles[j - 1].close) / 3;
      const mf = tp * candles[j].volume;
      if (tp > prevTp) pos += mf; else if (tp < prevTp) neg += mf;
    }
    out.push(neg === 0 ? 100 : 100 - 100 / (1 + pos / neg));
  }
  return out;
}

export function computeIndicators(candles: Candle[]): IndicatorSnapshot {
  const cl = closes(candles);
  const s20 = sma(cl, 20), s50 = sma(cl, 50);
  const e20 = ema(cl, 20), e50 = ema(cl, 50), e200 = ema(cl, 200);
  const rsi = rsiSeries(cl, 14);
  const macd = macdSeries(cl);
  const bb = bollinger(cl, 20, 2);
  const stoch = stochastic(candles, 14, 3);
  const atr = atrSeries(candles, 14);
  const vwap = vwapSeries(candles);
  const ichi = ichimoku(candles);
  const sar = sarSeries(candles);
  const obv = obvSeries(candles);
  const cci = cciSeries(candles, 20);
  const willr = williamsSeries(candles, 14);
  const rocArr = cl.map((v, i) => (i >= 12 ? ((v - cl[i - 12]) / cl[i - 12]) * 100 : null));
  const momArr = cl.map((v, i) => (i >= 10 ? v - cl[i - 10] : null));
  const adx = adxSeries(candles, 14);
  const mfi = mfiSeries(candles, 14);
  const hs = highs(candles);
  const ls = lows(candles);
  const donU: (number | null)[] = new Array(candles.length).fill(null);
  const donL: (number | null)[] = new Array(candles.length).fill(null);
  for (let i = 20; i < candles.length; i++) {
    let hh = -Infinity, ll = Infinity;
    for (let j = i - 19; j <= i; j++) {
      if (hs[j] > hh) hh = hs[j];
      if (ls[j] < ll) ll = ls[j];
    }
    donU[i] = hh;
    donL[i] = ll;
  }
  const atrLast = last(atr);
  const keltU = e20.map((v, i) => (v !== null && atrLast !== null ? v + 2 * (atr[i] ?? atrLast) : null));
  const keltL = e20.map((v, i) => (v !== null && atrLast !== null ? v - 2 * (atr[i] ?? atrLast) : null));
  const volMA = sma(vols(candles), 20);
  const lastClose = cl[cl.length - 1];
  const support = candles.length >= 20 ? Math.min(...ls.slice(-20)) : null;
  const resistance = candles.length >= 20 ? Math.max(...hs.slice(-20)) : null;
  const first = cl[Math.max(0, cl.length - 21)];
  const obvTrend = obv.length > 20 ? (obv[obv.length - 1] - obv[obv.length - 21]) / (Math.abs(obv[obv.length - 21]) + 1) * 100 : null;

  return {
    sma20: last(s20), sma50: last(s50), ema20: last(e20), ema50: last(e50), ema200: last(e200),
    rsi: last(rsi), macd: last(macd.macd), macdSignal: last(macd.signal), macdHist: last(macd.hist),
    bollingerUpper: last(bb.upper), bollingerLower: last(bb.lower), bollingerMid: last(bb.mid),
    stochasticK: last(stoch.k), stochasticD: last(stoch.d),
    atr: atrLast, atrPct: atrLast !== null ? (atrLast / lastClose) * 100 : null,
    vwap: last(vwap),
    ichimokuTenkan: last(ichi.tenkan), ichimokuKijun: last(ichi.kijun),
    ichimokuSenkouA: last(ichi.senkouA), ichimokuSenkouB: last(ichi.senkouB), ichimokuChikou: lastClose,
    sar: last(sar), obv: obv[obv.length - 1], obvTrend,
    cci: last(cci), williamsR: last(willr), roc: last(rocArr), momentum: last(momArr),
    adx: last(adx), mfi: last(mfi),
    donchianUpper: last(donU), donchianLower: last(donL),
    keltnerUpper: last(keltU), keltnerLower: last(keltL),
    volumeMA: last(volMA),
    volumeRatio: last(volMA) ? candles[candles.length - 1].volume / (last(volMA) as number) : null,
    support, resistance,
    changePct: first ? ((lastClose - first) / first) * 100 : null,
  };
}

/** Grafik üzerinde çizilecek seriler (EMA, Bollinger, VWAP, Ichimoku, SAR) */
export function chartOverlays(candles: Candle[]) {
  const cl = closes(candles);
  const bb = bollinger(cl, 20, 2);
  const ichi = ichimoku(candles);
  const toLine = (arr: (number | null)[]) =>
    candles.map((c, i) => (arr[i] !== null ? { time: c.time as any, value: arr[i] as number } : null)).filter(Boolean) as { time: any; value: number }[];
  return {
    ema20: toLine(ema(cl, 20)),
    ema50: toLine(ema(cl, 50)),
    bbUpper: toLine(bb.upper),
    bbLower: toLine(bb.lower),
    bbMid: toLine(bb.mid),
    vwap: toLine(vwapSeries(candles)),
    tenkan: toLine(ichi.tenkan),
    kijun: toLine(ichi.kijun),
    senkouA: toLine(ichi.senkouA),
    senkouB: toLine(ichi.senkouB),
    sar: toLine(sarSeries(candles)),
  };
}
