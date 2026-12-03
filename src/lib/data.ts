import type { Candle, SymbolDef, Timeframe } from './types';

/**
 * Veri katmanı:
 * 1) Kripto için Binance canlı klines API'si denenir (CORS açık).
 * 2) Başarısız olursa (offline / CORS / API yok) tohumlu sentetik
 *    üretim devreye girer — uygulama her zaman çalışır.
 * Sentetik üretim: geometrik Brownian hareketi + rejim değişimi +
 * gün içi sezonsallık; sembol başına deterministik (aynı sembol
 * aynı grafiği verir, backtest hissi korunur).
 */

export const TIMEFRAMES: { id: Timeframe; label: string; seconds: number; binance: string }[] = [
  { id: '1m', label: '1dk', seconds: 60, binance: '1m' },
  { id: '5m', label: '5dk', seconds: 300, binance: '5m' },
  { id: '15m', label: '15dk', seconds: 900, binance: '15m' },
  { id: '1h', label: '1sa', seconds: 3600, binance: '1h' },
  { id: '4h', label: '4sa', seconds: 14400, binance: '4h' },
  { id: '1D', label: '1gün', seconds: 86400, binance: '1d' },
];

export const SYMBOLS: SymbolDef[] = [
  // Kripto (Binance canlı)
  { symbol: 'BTC/USDT', name: 'Bitcoin', asset: 'kripto', basePrice: 97400, volatility: 0.011, drift: 0.0004, binance: 'BTCUSDT', currency: 'USDT' },
  { symbol: 'ETH/USDT', name: 'Ethereum', asset: 'kripto', basePrice: 3420, volatility: 0.014, drift: 0.0004, binance: 'ETHUSDT', currency: 'USDT' },
  { symbol: 'SOL/USDT', name: 'Solana', asset: 'kripto', basePrice: 214, volatility: 0.02, drift: 0.0005, binance: 'SOLUSDT', currency: 'USDT' },
  { symbol: 'XRP/USDT', name: 'Ripple', asset: 'kripto', basePrice: 2.38, volatility: 0.022, drift: 0.0003, binance: 'XRPUSDT', currency: 'USDT' },
  { symbol: 'DOGE/USDT', name: 'Dogecoin', asset: 'kripto', basePrice: 0.32, volatility: 0.026, drift: 0.0002, binance: 'DOGEUSDT', currency: 'USDT' },
  { symbol: 'ADA/USDT', name: 'Cardano', asset: 'kripto', basePrice: 0.98, volatility: 0.02, drift: 0.0003, binance: 'ADAUSDT', currency: 'USDT' },
  { symbol: 'AVAX/USDT', name: 'Avalanche', asset: 'kripto', basePrice: 38.5, volatility: 0.022, drift: 0.0003, binance: 'AVAXUSDT', currency: 'USDT' },
  { symbol: 'LINK/USDT', name: 'Chainlink', asset: 'kripto', basePrice: 22.4, volatility: 0.02, drift: 0.0003, binance: 'LINKUSDT', currency: 'USDT' },
  // Forex + emtia
  { symbol: 'EUR/USD', name: 'Euro / Dolar', asset: 'forex', basePrice: 1.058, volatility: 0.0016, drift: 0.00002, currency: 'USD' },
  { symbol: 'GBP/USD', name: 'Sterlin / Dolar', asset: 'forex', basePrice: 1.267, volatility: 0.0018, drift: 0.00002, currency: 'USD' },
  { symbol: 'USD/TRY', name: 'Dolar / TL', asset: 'forex', basePrice: 34.6, volatility: 0.0022, drift: 0.00008, currency: 'TRY' },
  { symbol: 'EUR/TRY', name: 'Euro / TL', asset: 'forex', basePrice: 36.6, volatility: 0.0022, drift: 0.00008, currency: 'TRY' },
  { symbol: 'USD/JPY', name: 'Dolar / Yen', asset: 'forex', basePrice: 154.2, volatility: 0.002, drift: 0.00002, currency: 'JPY' },
  { symbol: 'XAU/USD', name: 'Altın (Ons)', asset: 'emtia', basePrice: 2645, volatility: 0.004, drift: 0.0001, currency: 'USD' },
  { symbol: 'XAG/USD', name: 'Gümüş (Ons)', asset: 'emtia', basePrice: 30.8, volatility: 0.007, drift: 0.0001, currency: 'USD' },
  { symbol: 'BRENT', name: 'Brent Petrol', asset: 'emtia', basePrice: 72.4, volatility: 0.008, drift: 0.00005, currency: 'USD' },
  // ABD hisseleri
  { symbol: 'AAPL', name: 'Apple', asset: 'hisse', basePrice: 232, volatility: 0.008, drift: 0.00015, currency: 'USD' },
  { symbol: 'MSFT', name: 'Microsoft', asset: 'hisse', basePrice: 428, volatility: 0.007, drift: 0.00015, currency: 'USD' },
  { symbol: 'NVDA', name: 'NVIDIA', asset: 'hisse', basePrice: 138, volatility: 0.016, drift: 0.0004, currency: 'USD' },
  { symbol: 'TSLA', name: 'Tesla', asset: 'hisse', basePrice: 342, volatility: 0.02, drift: 0.0002, currency: 'USD' },
  { symbol: 'AMZN', name: 'Amazon', asset: 'hisse', basePrice: 201, volatility: 0.009, drift: 0.00015, currency: 'USD' },
  { symbol: 'META', name: 'Meta', asset: 'hisse', basePrice: 585, volatility: 0.011, drift: 0.0002, currency: 'USD' },
  { symbol: 'GOOGL', name: 'Alphabet', asset: 'hisse', basePrice: 172, volatility: 0.009, drift: 0.00012, currency: 'USD' },
  { symbol: 'AMD', name: 'AMD', asset: 'hisse', basePrice: 122, volatility: 0.014, drift: 0.0002, currency: 'USD' },
  // BIST hisseleri (fiyatlar TL, yaklaşık referans)
  { symbol: 'THYAO', name: 'Türk Hava Yolları', asset: 'hisse', basePrice: 312, volatility: 0.014, drift: 0.0002, currency: 'TRY' },
  { symbol: 'ASELS', name: 'Aselsan', asset: 'hisse', basePrice: 78.5, volatility: 0.016, drift: 0.0003, currency: 'TRY' },
  { symbol: 'BIMAS', name: 'BİM Mağazaları', asset: 'hisse', basePrice: 585, volatility: 0.009, drift: 0.00012, currency: 'TRY' },
  { symbol: 'KRDMD', name: 'Kardemir', asset: 'hisse', basePrice: 28.4, volatility: 0.018, drift: 0.0001, currency: 'TRY' },
  { symbol: 'SISE', name: 'Şişecam', asset: 'hisse', basePrice: 41.2, volatility: 0.013, drift: 0.0001, currency: 'TRY' },
  { symbol: 'FROTO', name: 'Ford Otosan', asset: 'hisse', basePrice: 1045, volatility: 0.011, drift: 0.00015, currency: 'TRY' },
  { symbol: 'TUPRS', name: 'Tüpraş', asset: 'hisse', basePrice: 142, volatility: 0.012, drift: 0.0001, currency: 'TRY' },
  { symbol: 'AKBNK', name: 'Akbank', asset: 'hisse', basePrice: 62.8, volatility: 0.013, drift: 0.00015, currency: 'TRY' },
];

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rnd: () => number) {
  let u = 0, v = 0;
  while (!u) u = rnd();
  while (!v) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function generateCandles(def: SymbolDef, tf: Timeframe, count = 220): Candle[] {
  const meta = TIMEFRAMES.find((t) => t.id === tf)!;
  const rnd = mulberry32(hashSeed(def.symbol + tf));
  const now = Math.floor(Date.now() / 1000);
  const end = now - (now % meta.seconds);
  const candles: Candle[] = [];
  // Başlangıç fiyatı: son fiyat referanstan geri hesaplanır
  let price = def.basePrice * (1 - def.drift * count * 0.5);
  let regime = def.drift;
  for (let i = 0; i < count; i++) {
    // Rejim değişimi: her ~40 mumda trend yönü/sıklığı değişir
    if (i % 40 === 0) regime = def.drift + (rnd() - 0.5) * def.volatility * 0.9;
    const seasonal = tf === '1D' ? 0 : Math.sin((i / count) * Math.PI * 2) * def.volatility * 0.15;
    const ret = regime + seasonal + gauss(rnd) * def.volatility;
    const open = price;
    const close = Math.max(open * (1 + ret), open * 0.5);
    const high = Math.max(open, close) * (1 + Math.abs(gauss(rnd)) * def.volatility * 0.55);
    const low = Math.min(open, close) * (1 - Math.abs(gauss(rnd)) * def.volatility * 0.55);
    const volume = (0.5 + rnd() * 1.5) * (1 + Math.abs(ret) / def.volatility) * 1000;
    candles.push({ time: end - (count - 1 - i) * meta.seconds, open, high, low, close, volume });
    price = close;
  }
  // Son fiyatı baz fiyata yaklaştır (ölçekleme)
  const scale = def.basePrice / candles[candles.length - 1].close;
  return candles.map((c) => ({ ...c, open: c.open * scale, high: c.high * scale, low: c.low * scale, close: c.close * scale }));
}

async function fetchBinance(def: SymbolDef, tf: Timeframe): Promise<Candle[] | null> {
  if (!def.binance) return null;
  const meta = TIMEFRAMES.find((t) => t.id === tf)!;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(
      `https://api.binance.com/api/v3/klines?symbol=${def.binance}&interval=${meta.binance}&limit=220`,
      { signal: ctrl.signal }
    );
    clearTimeout(t);
    if (!res.ok) return null;
    const rows: any[] = await res.json();
    if (!Array.isArray(rows) || rows.length < 30) return null;
    return rows.map((r) => ({
      time: Math.floor(r[0] / 1000),
      open: parseFloat(r[1]), high: parseFloat(r[2]), low: parseFloat(r[3]), close: parseFloat(r[4]),
      volume: parseFloat(r[5]),
    }));
  } catch {
    return null;
  }
}

export interface LoadedData { candles: Candle[]; source: 'canlı' | 'simüle'; }

export async function loadCandles(def: SymbolDef, tf: Timeframe): Promise<LoadedData> {
  const live = await fetchBinance(def, tf);
  if (live && live.length >= 30) return { candles: live, source: 'canlı' };
  return { candles: generateCandles(def, tf), source: 'simüle' };
}

export function fmtPrice(n: number): string {
  const digits = n < 1 ? 4 : n < 100 ? 2 : 2;
  return n.toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtTime(unixSec: number, tf: Timeframe): string {
  const d = new Date(unixSec * 1000);
  if (tf === '1D') return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
  return d.toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
