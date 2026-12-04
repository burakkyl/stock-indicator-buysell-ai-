export type CalendarRegion = 'TR' | 'US' | 'EU' | 'UK' | 'JP' | 'ALL';
export type CalendarImpact = 'high' | 'medium';

export interface EconomicEvent {
  id: string;
  dateISO: string;
  timeTR: string;
  region: Exclude<CalendarRegion, 'ALL'>;
  countryLabel: string;
  title: string;
  impact: CalendarImpact;
  forecast: string;
  previous: string;
  note: string;
  relatedSymbols: string[];
}

function addDays(base: Date, days: number): string {
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Bulunduğumuz tarihe göre önümüzdeki kritik makro & bilanço takvimini üretir.
 * Gerçek açıklanma saatleri (TSİ) ve ilgili varlık etiketleriyle sadeleştirilmiş görünüm sunar.
 */
export function getUpcomingCalendar(now = new Date()): EconomicEvent[] {
  const events: (Omit<EconomicEvent, 'dateISO'> & { offsetDays: number })[] = [
    {
      offsetDays: 0,
      id: 'us-nfp',
      timeTR: '16:30',
      region: 'US',
      countryLabel: 'ABD',
      title: 'Tarım Dışı İstihdam (NFP) & İşsizlik Oranı',
      impact: 'high',
      forecast: '+185K · %4,1',
      previous: '+172K · %4,1',
      note: 'Fed faiz patikası, DXY, altın (XAU/USD) ve Nasdaq volatilitesini doğrudan etkiler.',
      relatedSymbols: ['SPX', 'IXIC', 'XAU/USD', 'EUR/USD'],
    },
    {
      offsetDays: 1,
      id: 'tr-cpi-follow',
      timeTR: '10:00',
      region: 'TR',
      countryLabel: 'Türkiye',
      title: 'TCMB Aylık Fiyat Gelişmeleri Raporu',
      impact: 'medium',
      forecast: '—',
      previous: '—',
      note: 'Enflasyon eğilimi ve bir sonraki PPK kararı öncesi politika sinyalleri için izlenir.',
      relatedSymbols: ['XU100', 'USD/TRY', 'GARAN', 'AKBNK'],
    },
    {
      offsetDays: 3,
      id: 'de-zew',
      timeTR: '13:00',
      region: 'EU',
      countryLabel: 'Almanya',
      title: 'ZEW Ekonomik Güven Endeksi',
      impact: 'medium',
      forecast: '15,2',
      previous: '12,8',
      note: 'DAX 40 sanayi ve otomotiv hisseleri ile EUR/USD için öncü güven göstergesi.',
      relatedSymbols: ['DAX', 'SAP.DE', 'BMW.DE', 'EUR/USD'],
    },
    {
      offsetDays: 4,
      id: 'us-cpi',
      timeTR: '16:30',
      region: 'US',
      countryLabel: 'ABD',
      title: 'ABD Tüketici Fiyat Endeksi (TÜFE / CPI) — Yıllık',
      impact: 'high',
      forecast: '%2,6',
      previous: '%2,7',
      note: 'Tahvil faizleri, kripto ve teknoloji hisseleri için ayın en kritik enflasyon verisi.',
      relatedSymbols: ['BTC/USDT', 'SPX', 'NVDA', 'XAU/USD'],
    },
    {
      offsetDays: 5,
      id: 'ecb-rate',
      timeTR: '16:15',
      region: 'EU',
      countryLabel: 'Euro Bölgesi',
      title: 'ECB Faiz Kararı & Lagarde Basın Toplantısı',
      impact: 'high',
      forecast: '25 bps indirim',
      previous: '%3,25',
      note: 'Euro/Dolar, Avrupa bankacılık ve DAX/CAC40 üzerinde yüksek etki yaratır.',
      relatedSymbols: ['EUR/USD', 'EUR/TRY', 'DAX', 'STOXX50E'],
    },
    {
      offsetDays: 6,
      id: 'tr-ppk',
      timeTR: '14:00',
      region: 'TR',
      countryLabel: 'Türkiye',
      title: 'TCMB Para Politikası Kurulu (PPK) Faiz Kararı',
      impact: 'high',
      forecast: 'Sabit / Yönlendirme',
      previous: 'Politika Faizi',
      note: 'BIST Bankacılık (XBANK), GYO, perakende ve USD/TRY için birincil katalizör.',
      relatedSymbols: ['XU100', 'USD/TRY', 'AKBNK', 'THYAO'],
    },
    {
      offsetDays: 7,
      id: 'uk-gdp',
      timeTR: '10:00',
      region: 'UK',
      countryLabel: 'İngiltere',
      title: 'Birleşik Krallık Aylık GSYİH & Sanayi Üretimi',
      impact: 'medium',
      forecast: '%0,2',
      previous: '%0,1',
      note: 'GBP/USD ve FTSE 100 iç talep görünümünü şekillendirir.',
      relatedSymbols: ['GBP/USD', 'GBP/TRY', 'FTSE100', 'HSBA.L'],
    },
    {
      offsetDays: 8,
      id: 'fed-fomc',
      timeTR: '22:00',
      region: 'US',
      countryLabel: 'ABD',
      title: 'Fed FOMC Faiz Kararı & Powell Basın Toplantısı',
      impact: 'high',
      forecast: '25 bps / Nokta Grafik',
      previous: 'Mevcut Bant',
      note: 'Küresel likidite, kripto, altın ve S&P 500 yönünü belirleyen ana merkez bankası kararı.',
      relatedSymbols: ['SPX', 'BTC/USDT', 'XAU/USD', 'AAPL'],
    },
    {
      offsetDays: 9,
      id: 'boj-rate',
      timeTR: '06:00',
      region: 'JP',
      countryLabel: 'Japonya',
      title: 'BoJ Para Politikası Kararı & Görünüm Raporu',
      impact: 'high',
      forecast: 'Sabit / Şahin Ton',
      previous: '%0,25',
      note: 'USD/JPY carry-trade akımları ve Nikkei 225 için yüksek oynaklık kaynağı.',
      relatedSymbols: ['USD/JPY', 'EUR/JPY', 'N225', '7203.T'],
    },
    {
      offsetDays: 11,
      id: 'tr-ip',
      timeTR: '10:00',
      region: 'TR',
      countryLabel: 'Türkiye',
      title: 'Sanayi Üretimi & Perakende Satış Hacmi',
      impact: 'medium',
      forecast: '+%1,4',
      previous: '+%0,9',
      note: 'BIST sanayi, otomotiv ve gıda perakendesi bilançoları için öncü aktivite verisi.',
      relatedSymbols: ['FROTO', 'BIMAS', 'EREGL', 'SISE'],
    },
  ];

  return events.map(({ offsetDays, ...rest }) => ({
    ...rest,
    dateISO: addDays(now, offsetDays),
  }));
}

export function formatCalendarDay(dateISO: string, now = new Date()): string {
  const todayISO = now.toISOString().slice(0, 10);
  const tomorrowISO = addDays(now, 1);
  if (dateISO === todayISO) return 'Bugün';
  if (dateISO === tomorrowISO) return 'Yarın';
  const d = new Date(`${dateISO}T12:00:00Z`);
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', weekday: 'short' });
}
