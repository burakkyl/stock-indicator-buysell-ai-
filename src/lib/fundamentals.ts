import type { Candle, SymbolDef } from './types';

export interface StockFundamentals {
  symbol: string;
  source: 'canlı' | 'seri';
  pe: number | null;
  forwardPe: number | null;
  pb: number | null;
  marketCap: number | null;
  currency: string | null;
  dividendYield: number | null;
  week52High: number | null;
  week52Low: number | null;
  targetPrice: number | null;
  recommendation: string | null;
  revenueGrowth: number | null;
  profitMargins: number | null;
  roe: number | null;
  nextEarnings: string | null;
}

const cache = new Map<string, { at: number; data: StockFundamentals | null }>();
const TTL = 300_000;

export async function fetchFundamentals(def: SymbolDef, candles?: Candle[]): Promise<StockFundamentals | null> {
  if (def.asset !== 'hisse' || !def.yahoo) return null;
  const hit = cache.get(def.symbol);
  if (hit && Date.now() - hit.at < TTL) return hit.data;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(`/api/quotes?mode=fundamentals&symbol=${encodeURIComponent(def.yahoo)}`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      if (json?.fundamentals) {
        const f = json.fundamentals as StockFundamentals;
        cache.set(def.symbol, { at: Date.now(), data: f });
        return f;
      }
    }
  } catch {
    // Fallback below
  }

  // Sunucu verisi alınamazsa mevcut mumlardan en yüksek / en düşük aralığını döndür
  if (candles && candles.length >= 20) {
    let hi = -Infinity;
    let lo = Infinity;
    for (const c of candles) {
      if (c.high > hi) hi = c.high;
      if (c.low < lo) lo = c.low;
    }
    const fallback: StockFundamentals = {
      symbol: def.symbol,
      source: 'seri',
      pe: null,
      forwardPe: null,
      pb: null,
      marketCap: null,
      currency: def.currency,
      dividendYield: null,
      week52High: Number.isFinite(hi) ? hi : null,
      week52Low: Number.isFinite(lo) ? lo : null,
      targetPrice: null,
      recommendation: null,
      revenueGrowth: null,
      profitMargins: null,
      roe: null,
      nextEarnings: null,
    };
    cache.set(def.symbol, { at: Date.now() - 240_000, data: fallback });
    return fallback;
  }

  return null;
}

export function fmtMarketCap(n: number | null, currency?: string | null): string {
  if (n === null || !Number.isFinite(n)) return '—';
  const cur = currency ? ` ${currency}` : '';
  if (n >= 1e12) return `${(n / 1e12).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} T${cur}`;
  if (n >= 1e9) return `${(n / 1e9).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} Mr${cur}`;
  if (n >= 1e6) return `${(n / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 0 })} Mn${cur}`;
  return `${n.toLocaleString('tr-TR')}${cur}`;
}
