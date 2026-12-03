import type { SignalResult, SymbolDef, Timeframe } from './types';
import { TIMEFRAMES, generateCandles } from './data';
import { generateSignal } from './signals';

/**
 * Çoklu zaman dilimi hakemi:
 * Bir sembolün 6 vadesinin (1dk→1g) AL/SAT skorlarını senkron hesaplar.
 * Sonuçlar sembol başına 60 sn önbellekte tutulur (sentetik seri deterministiktir).
 * Detay sayfası bunu anında gösterir; kriptolar için arka planda canlı veriyle
 * üstüne yazılır (SymbolDetail içinde).
 */

export interface TfVerdict {
  tf: Timeframe;
  action: SignalResult['action'];
  score: number;
}

const cache = new Map<string, { at: number; verdicts: TfVerdict[] }>();
const TTL_MS = 60_000;

export function cachedTfVerdicts(def: SymbolDef): TfVerdict[] {
  const hit = cache.get(def.symbol);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.verdicts;
  const verdicts = TIMEFRAMES.map((t) => {
    const candles = generateCandles(def, t.id);
    const s = generateSignal(candles);
    return { tf: t.id as Timeframe, action: s.action, score: s.score };
  });
  cache.set(def.symbol, { at: Date.now(), verdicts });
  return verdicts;
}

/** Tüm vadelerde aynı yönde olan semboller için hizalanma özeti */
export interface AlignmentRow {
  def: SymbolDef;
  buyCount: number;
  sellCount: number;
  minBuyScore: number;
  maxSellScore: number;
}

export function alignmentFor(def: SymbolDef): AlignmentRow {
  const v = cachedTfVerdicts(def);
  const buyScores = v.map((x) => x.score);
  const buyCount = v.filter((x) => x.score >= 15).length;
  const sellCount = v.filter((x) => x.score <= -15).length;
  return { def, buyCount, sellCount, minBuyScore: Math.min(...buyScores), maxSellScore: Math.max(...buyScores) };
}

export function verdictClass(score: number): 'buy' | 'sell' | 'flat' {
  return score >= 15 ? 'buy' : score <= -15 ? 'sell' : 'flat';
}
