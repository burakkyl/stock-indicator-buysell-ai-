import type { Exchange, SymbolDef } from './types';

/**
 * Piyasa saati motoru — hangi piyasa şu an açık?
 *  • binance   → 7/24 açık
 *  • us        → NYSE/Nasdaq: hafta içi 09:30–16:00 (New York)
 *  • bist      → Borsa İstanbul: hafta içi 10:00–18:10 (Europe/Istanbul)
 *  • fx        → Spot forex: NY Pazar 17:00 → Cuma 17:00
 *  • commodity → COMEX/NYMEX vadeli: NY Pazar 18:00 → Cuma 17:00,
 *                Pzt–Per 17:00–18:00 günlük mola
 * NOT: Resmi tatiller hesaba katılmaz (yalnız haftalık takvim + gün içi seans).
 */

export interface MarketStatus {
  open: boolean;
  exchange: Exchange;
  title: string;      // 'Borsa İstanbul' vb.
  hoursText: string;  // seans saatleri, kısa
  note: string;       // kapalıyken gösterilecek tam cümle
}

const TITLES: Record<Exchange, string> = {
  binance: 'Kripto (7/24)',
  us: 'ABD Borsası (NYSE/Nasdaq)',
  bist: 'Borsa İstanbul',
  fx: 'Spot Forex',
  commodity: 'Emtia Vadeli İşlemleri (COMEX/NYMEX)',
};

const HOURS: Record<Exchange, string> = {
  binance: '7/24 açık',
  us: 'Hafta içi 09:30–16:00 New York (≈16:30–23:00 TSİ)',
  bist: 'Hafta içi 10:00–18:10 TSİ',
  fx: 'NY Pazar 17:00 → Cuma 17:00 arası',
  commodity: 'NY Pazar 18:00 → Cuma 17:00 • Pzt–Per 17:00–18:00 mola',
};

const TZ: Record<Exchange, string> = {
  binance: 'UTC',
  us: 'America/New_York',
  bist: 'Europe/Istanbul',
  fx: 'America/New_York',
  commodity: 'America/New_York',
};

const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function localParts(now: Date, tz: string): { wd: number; minutes: number } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  const wd = WD[parts.weekday as string] ?? 0;
  const hour = parseInt(parts.hour as string, 10) % 24;
  const minute = parseInt(parts.minute as string, 10);
  return { wd, minutes: hour * 60 + minute };
}

function isOpenLocal(exchange: Exchange, wd: number, minutes: number): boolean {
  switch (exchange) {
    case 'binance':
      return true;
    case 'us':
      return wd >= 1 && wd <= 5 && minutes >= 570 && minutes < 960; // 09:30–16:00
    case 'bist':
      return wd >= 1 && wd <= 5 && minutes >= 600 && minutes < 1090; // 10:00–18:10
    case 'fx':
      if (wd === 6) return false;
      if (wd === 0) return minutes >= 17 * 60;
      if (wd === 5) return minutes < 17 * 60;
      return true;
    case 'commodity':
      if (wd === 6) return false;
      if (wd === 0) return minutes >= 18 * 60;
      if (wd >= 1 && wd <= 4) return !(minutes >= 17 * 60 && minutes < 18 * 60);
      if (wd === 5) return minutes < 17 * 60;
      return true;
  }
}

export function marketStatus(def: SymbolDef, now: Date = new Date()): MarketStatus {
  const exchange = def.exchange;
  const { wd, minutes } = localParts(now, TZ[exchange]);
  const open = isOpenLocal(exchange, wd, minutes);
  const title = TITLES[exchange];
  const hoursText = HOURS[exchange];
  const note = open
    ? `${title} şu an açık — ${hoursText}`
    : `${title} şu an kapalı — ${hoursText} arası açık (resmi tatiller hariç)`;
  return { open, exchange, title, hoursText, note };
}

export function isMarketOpen(def: SymbolDef, now: Date = new Date()): boolean {
  return marketStatus(def, now).open;
}
