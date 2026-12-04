import type { Exchange, SymbolDef } from './types';

/**
 * Piyasa saati motoru — hangi piyasa şu an açık?
 * Saat dilimleri tarayıcının Intl API'si ile çözülür (yaz/kış saati otomatik).
 *  • binance   → 7/24 açık
 *  • us        → NYSE/Nasdaq: hafta içi 09:30–16:00 (New York)
 *  • bist      → Borsa İstanbul: hafta içi 10:00–18:10 (Europe/Istanbul)
 *  • xetra     → Almanya (XETRA): hafta içi 09:00–17:30 (Europe/Berlin)
 *  • euronext  → Fransa/Euro Stoxx (Paris): hafta içi 09:00–17:30 (Europe/Paris)
 *  • lse       → İngiltere (LSE): hafta içi 08:00–16:30 (Europe/London)
 *  • tse       → Japonya (Tokyo): hafta içi 09:00–11:30 ve 12:30–15:00 (Asia/Tokyo)
 *  • fx        → Spot forex: NY Pazar 17:00 → Cuma 17:00
 *  • commodity → COMEX/NYMEX vadeli: NY Pazar 18:00 → Cuma 17:00, Pzt–Per 17:00–18:00 mola
 * NOT: Resmi tatiller hesaba katılmaz (yalnız haftalık takvim + seans saatleri).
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
  xetra: 'Almanya Borsası (XETRA)',
  euronext: 'Avrupa Borsaları (Euronext/AB)',
  lse: 'İngiltere Borsası (LSE)',
  tse: 'Tokyo Borsası (TSE)',
  six: 'İsviçre Borsası (SIX)',
  hkex: 'Hong Kong Borsası (HKEX)',
  krx: 'Güney Kore Borsası (KRX)',
  nse: 'Hindistan Borsası (NSE)',
  tsx: 'Kanada Borsası (TSX)',
  asx: 'Avustralya Borsası (ASX)',
  b3: 'Brezilya Borsası (B3)',
  omx: 'İskandinav Borsası (OMX)',
  fx: 'Spot Forex',
  commodity: 'Emtia Vadeli İşlemleri (COMEX/NYMEX)',
};

const HOURS: Record<Exchange, string> = {
  binance: '7/24 açık',
  us: 'Hafta içi 09:30–16:00 New York',
  bist: 'Hafta içi 10:00–18:10 TSİ',
  xetra: 'Hafta içi 09:00–17:30 (Frankfurt)',
  euronext: 'Hafta içi 09:00–17:30 (CET)',
  lse: 'Hafta içi 08:00–16:30 (Londra)',
  tse: 'Hafta içi 09:00–11:30 ve 12:30–15:00 (Tokyo)',
  six: 'Hafta içi 09:00–17:30 (Zürih)',
  hkex: 'Hafta içi 09:30–12:00 ve 13:00–16:00 (Hong Kong)',
  krx: 'Hafta içi 09:00–15:30 (Seul)',
  nse: 'Hafta içi 09:15–15:30 (Mumbai)',
  tsx: 'Hafta içi 09:30–16:00 (Toronto)',
  asx: 'Hafta içi 10:00–16:00 (Sidney)',
  b3: 'Hafta içi 10:00–17:00 (São Paulo)',
  omx: 'Hafta içi 09:00–17:30 (Stockholm)',
  fx: 'NY Pazar 17:00 → Cuma 17:00 arası',
  commodity: 'NY Pazar 18:00 → Cuma 17:00 • Pzt–Per 17:00–18:00 mola',
};

const TZ: Record<Exchange, string> = {
  binance: 'UTC',
  us: 'America/New_York',
  bist: 'Europe/Istanbul',
  xetra: 'Europe/Berlin',
  euronext: 'Europe/Paris',
  lse: 'Europe/London',
  tse: 'Asia/Tokyo',
  six: 'Europe/Zurich',
  hkex: 'Asia/Hong_Kong',
  krx: 'Asia/Seoul',
  nse: 'Asia/Kolkata',
  tsx: 'America/Toronto',
  asx: 'Australia/Sydney',
  b3: 'America/Sao_Paulo',
  omx: 'Europe/Stockholm',
  fx: 'America/New_York',
  commodity: 'America/New_York',
};

/** Hafta içi açık olduğu [başlangıç, bitiş) dakika aralıkları; yerel saat */
const WINDOWS: Record<Exchange, [number, number][]> = {
  binance: [[0, 1440]],
  us: [[570, 960]],
  bist: [[600, 1090]],
  xetra: [[540, 1050]],
  euronext: [[540, 1050]],
  lse: [[480, 990]],
  tse: [[540, 690], [750, 900]],
  six: [[540, 1050]],
  hkex: [[570, 720], [780, 960]],
  krx: [[540, 930]],
  nse: [[555, 930]],
  tsx: [[570, 960]],
  asx: [[600, 960]],
  b3: [[600, 1020]],
  omx: [[540, 1050]],
  fx: [], // özel kural (aşağıda)
  commodity: [], // özel kural (aşağıda)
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
    default: {
      if (wd < 1 || wd > 5) return false;
      return WINDOWS[exchange].some(([a, b]) => minutes >= a && minutes < b);
    }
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
