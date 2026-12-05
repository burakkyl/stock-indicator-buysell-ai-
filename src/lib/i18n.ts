import type { AIReport } from './types';

export interface LangDef {
  code: string;
  native: string;
  english: string;
  rtl?: boolean;
}

/**
 * Google Play Store tarafından desteklenen 77 dilin tam listesi.
 * İlk seçilen dillerde anlık yerleşik sözlük kullanılır; diğer tüm diller
 * `/api/translate` üzerinden çevrilip `localStorage`'da önbelleklenir.
 */
export const PLAY_STORE_LANGUAGES: LangDef[] = [
  { code: 'tr', native: 'Türkçe', english: 'Turkish' },
  { code: 'en', native: 'English', english: 'English' },
  { code: 'de', native: 'Deutsch', english: 'German' },
  { code: 'fr', native: 'Français', english: 'French' },
  { code: 'es', native: 'Español', english: 'Spanish' },
  { code: 'it', native: 'Italiano', english: 'Italian' },
  { code: 'pt', native: 'Português (BR)', english: 'Portuguese (Brazil)' },
  { code: 'pt-PT', native: 'Português (PT)', english: 'Portuguese (Portugal)' },
  { code: 'ru', native: 'Русский', english: 'Russian' },
  { code: 'ar', native: 'العربية', english: 'Arabic', rtl: true },
  { code: 'zh-CN', native: '简体中文', english: 'Chinese (Simplified)' },
  { code: 'zh-TW', native: '繁體中文', english: 'Chinese (Traditional)' },
  { code: 'ja', native: '日本語', english: 'Japanese' },
  { code: 'ko', native: '한국어', english: 'Korean' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { code: 'id', native: 'Bahasa Indonesia', english: 'Indonesian' },
  { code: 'ms', native: 'Bahasa Melayu', english: 'Malay' },
  { code: 'vi', native: 'Tiếng Việt', english: 'Vietnamese' },
  { code: 'th', native: 'ไทย', english: 'Thai' },
  { code: 'nl', native: 'Nederlands', english: 'Dutch' },
  { code: 'pl', native: 'Polski', english: 'Polish' },
  { code: 'uk', native: 'Українська', english: 'Ukrainian' },
  { code: 'ro', native: 'Română', english: 'Romanian' },
  { code: 'cs', native: 'Čeština', english: 'Czech' },
  { code: 'el', native: 'Ελληνικά', english: 'Greek' },
  { code: 'sv', native: 'Svenska', english: 'Swedish' },
  { code: 'da', native: 'Dansk', english: 'Danish' },
  { code: 'no', native: 'Norsk', english: 'Norwegian' },
  { code: 'fi', native: 'Suomi', english: 'Finnish' },
  { code: 'hu', native: 'Magyar', english: 'Hungarian' },
  { code: 'bg', native: 'Български', english: 'Bulgarian' },
  { code: 'hr', native: 'Hrvatski', english: 'Croatian' },
  { code: 'sk', native: 'Slovenčina', english: 'Slovak' },
  { code: 'sl', native: 'Slovenščina', english: 'Slovenian' },
  { code: 'sr', native: 'Српски', english: 'Serbian' },
  { code: 'lt', native: 'Lietuvių', english: 'Lithuanian' },
  { code: 'lv', native: 'Latviešu', english: 'Latvian' },
  { code: 'et', native: 'Eesti', english: 'Estonian' },
  { code: 'he', native: 'עברית', english: 'Hebrew', rtl: true },
  { code: 'fa', native: 'فارسی', english: 'Persian', rtl: true },
  { code: 'ur', native: 'اردو', english: 'Urdu', rtl: true },
  { code: 'bn', native: 'বাংলা', english: 'Bengali' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu' },
  { code: 'mr', native: 'मराठी', english: 'Marathi' },
  { code: 'gu', native: 'ગુજરાતી', english: 'Gujarati' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada' },
  { code: 'ml', native: 'മലയാളം', english: 'Malayalam' },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', english: 'Punjabi' },
  { code: 'sw', native: 'Kiswahili', english: 'Swahili' },
  { code: 'af', native: 'Afrikaans', english: 'Afrikaans' },
  { code: 'am', native: 'አማርኛ', english: 'Amharic' },
  { code: 'az', native: 'Azərbaycan', english: 'Azerbaijani' },
  { code: 'ka', native: 'ქართული', english: 'Georgian' },
  { code: 'hy', native: 'Հայերեն', english: 'Armenian' },
  { code: 'kk', native: 'Қазақша', english: 'Kazakh' },
  { code: 'uz', native: 'Oʻzbekcha', english: 'Uzbek' },
  { code: 'ky', native: 'Кыргызча', english: 'Kyrgyz' },
  { code: 'mn', native: 'Монгол', english: 'Mongolian' },
  { code: 'ne', native: 'नेपाली', english: 'Nepali' },
  { code: 'si', native: 'සිංහල', english: 'Sinhala' },
  { code: 'km', native: 'ខ្មែរ', english: 'Khmer' },
  { code: 'lo', native: 'ລາວ', english: 'Lao' },
  { code: 'my', native: 'မြန်မာ', english: 'Burmese' },
  { code: 'tl', native: 'Filipino', english: 'Filipino' },
  { code: 'ca', native: 'Català', english: 'Catalan' },
  { code: 'eu', native: 'Euskara', english: 'Basque' },
  { code: 'gl', native: 'Galego', english: 'Galician' },
  { code: 'is', native: 'Íslenska', english: 'Icelandic' },
  { code: 'sq', native: 'Shqip', english: 'Albanian' },
  { code: 'mk', native: 'Македонски', english: 'Macedonian' },
  { code: 'be', native: 'Беларуская', english: 'Belarusian' },
  { code: 'zu', native: 'isiZulu', english: 'Zulu' },
  { code: 'xh', native: 'isiXhosa', english: 'Xhosa' },
  { code: 'yo', native: 'Yorùbá', english: 'Yoruba' },
  { code: 'ig', native: 'Igbo', english: 'Igbo' },
  { code: 'ha', native: 'Hausa', english: 'Hausa' },
];

export const LS_LANG_KEY = 'stockai-lang';

export function getLangMeta(code: string): LangDef {
  return PLAY_STORE_LANGUAGES.find((l) => l.code === code) || PLAY_STORE_LANGUAGES[0];
}

export function isRtlLanguage(code: string): boolean {
  return Boolean(getLangMeta(code).rtl);
}

export function saveLanguage(code: string): void {
  try { localStorage.setItem(LS_LANG_KEY, code); } catch { /* ignore */ }
}

export function detectInitialLanguage(): string {
  try {
    const saved = localStorage.getItem(LS_LANG_KEY);
    if (saved && PLAY_STORE_LANGUAGES.some((l) => l.code === saved)) return saved;
    if (typeof navigator !== 'undefined' && navigator.language) {
      const nav = navigator.language;
      const exact = PLAY_STORE_LANGUAGES.find((l) => l.code.toLowerCase() === nav.toLowerCase());
      if (exact) return exact.code;
      const base = nav.split('-')[0].toLowerCase();
      const baseMatch = PLAY_STORE_LANGUAGES.find((l) => l.code.toLowerCase() === base);
      if (baseMatch) return baseMatch.code;
    }
  } catch { /* ignore */ }
  return 'tr';
}

const TR_STRINGS = {
  // Topbar & Nav
  liveData: 'Canlı veri',
  simData: 'Simüle veri',
  searchPlaceholder: 'Sembol veya isim ara… (ör. THYAO, BTC, Apple, altın)',
  noResults: 'sonuç bulunamadı.',
  navHome: 'Ana Sayfa',
  navStocks: 'Hisseler',
  navCrypto: 'Kripto',
  navForex: 'Forex',
  navCommodities: 'Emtia',
  navIndices: 'Endeks',

  // Home
  heroEyebrow: 'Teknik Sinyal Radarı',
  heroTitleA: 'Günün',
  heroTitleB: 'Sinyalleri',
  heroSubSuffix: 'sembol · dünya borsaları ve kripto canlı taranıyor. Kapalı piyasalar ana ekranda gizlenir.',
  currentlyClosed: 'Şu an kapalı:',
  marketConf: 'Piyasa Güveni',
  marketConfSub: 'StockAI Piyasa Güveni · 0–100 · açık piyasalar üzerinden hesaplanır',
  aiSummaryTitle: 'Piyasanın AI Özeti',
  quickSignals: 'Sinyaller',
  quickAi: 'AI Analiz',
  quickNews: 'Haberler',
  quickWatch: 'İzleme',
  gainersLosers: 'Yükselenler ve Düşenler',
  openMarkets: 'açık piyasalar',
  gainers: 'Yükselenler',
  losers: 'Düşenler',
  cryptoPulse: 'Kripto Nabzı',
  signalsToday: 'Günün Sinyalleri',
  cheapestStocks: 'En Ucuz Hisseler',
  strongSells: 'Güçlü Sat\'lar',
  strongBuys: 'Güçlü Al\'lar',
  marketNews: 'Piyasa Haberleri',
  allBtn: 'Tümü →',

  // Market & Signals
  rising: 'Yükselen',
  falling: 'Düşen',
  average: 'Ortalama',
  all: 'Tümü',
  sortRating: 'Sırala: AI Puanı',
  sortChangeDesc: 'En çok yükselen',
  sortChangeAsc: 'En çok düşen',
  sortPriceAsc: 'Fiyat (Artan)',
  sortPriceDesc: 'Fiyat (Azalan)',
  sortAlpha: 'Alfabetik (A–Z)',
  listedUnits: 'birim listeleniyor',
  closed: 'Kapalı',
  allSignalsTitle: 'Tüm Sinyaller',
  allStrategies: 'Tüm Stratejiler',
  strongBuy: 'Güçlü Al',
  strongSell: 'Güçlü Sat',
  buy: 'Al',
  sell: 'Sat',
  neutral: 'Nötr',
  hold: 'Bekle',
  rsiLow: 'RSI < 35 (Dip)',
  rsiHigh: 'RSI > 70 (Tepe)',
  highVol: 'Hacim > 1.5x',
  strongTrend: 'Güçlü Trend (ADX > 25)',
  allSignalsHint: 'Vade ve varlık sınıfını seçin; AL / SAT filtreleyin; satıra dokunun.',
  aiEvalTitle: 'AI Değerlendirme',
  aiEvalHint: 'Bir sembol seçin — AI trend, momentum, volatilite ve seviyeleri özetlesin.',
  pros: 'Artılar',
  cons: 'Eksiler',
  suggestedApproach: 'Önerilen Yaklaşım',
  openChartBtn: 'Grafiği & sinyalleri aç →',

  // Detail
  back: '← Geri',
  compareNone: 'Karşılaştır: Yok',
  signalLabel: 'SİNYAL',
  confidence: 'Güven',
  score: 'Skor',
  trend: 'Trend',
  volatility: 'Volatilite',
  stopLoss: 'Stop-Loss',
  takeProfit: 'Take-Profit',
  riskReward: 'Risk / Ödül',
  fundamentalsTitle: 'Temel Analiz Özeti',
  riskCalcTitle: 'Pozisyon & Risk Hesaplayıcı',
  addPortfolio: '+ Sanal Portföye Ekle',
  aiCommentTitle: 'AI Yorumu',
  detailedReport: 'Detaylı rapor →',
  indPanelTitle: 'İndikatör Paneli',
  settings: 'Ayarlar',
  votesTitle: 'Al / Sat Oyları',
  recentBars: 'Son 110',
  allBars: 'Tümü',

  // Watch / Portfolio / Alerts
  watchTitle: 'İzleme, Portföy & Alarmlar',
  watchHint: 'Takip listesi, sanal portföy kâr/zarar durumu ve kurduğunuz fiyat/sinyal alarmları tek sekmede.',
  tabWatch: 'İzleme',
  tabPortfolio: 'Sanal Portföy',
  tabAlerts: 'Alarmlar',
  alertSetupTitle: 'için Alarm Kur',
  alertAddBtn: 'Alarm Ekle',
  alertSaved: 'Alarm kaydedildi',

  // News & Calendar
  newsTitle: 'Piyasa Haberleri & Takvim',
  newsHint: 'Canlı finans manşetleri otomatik olarak seçili dilinize çevrilir; yaklaşan kritik makro kararlar ve StockAI teknik bülteni tek yerde.',
  newsTabAll: 'Tümü',
  newsTabLive: 'Manşetler',
  newsTabCal: 'Takvim',
  newsTabBrief: 'Bülten',
  allCategories: 'Tüm Kategoriler',
  allSources: 'Tüm Kaynaklar',
  liveHeadlines: 'Kaynaklardan Canlı Manşetler',
  techBrief: 'StockAI Teknik Bülten',
  refresh: '↻ Yenile',
  loading: 'Yükleniyor…',
  translatedBadge: 'Çevrildi',
  showOriginal: 'Orijinali gör',
  showTranslated: 'Çeviriyi gör',
  readMoreAt: 'Haberin devamını oku →',
  highImpactOnly: 'Sadece Yüksek Etki',
  highImpact: 'Yüksek Etki',
  mediumImpact: 'Orta Etki',
  forecast: 'Beklenti',
  previous: 'Önceki',

  // Language Picker
  chooseLanguage: 'Dil Seçin (Google Play Dilleri)',
  languageSearch: 'Dil ara… (ör. English, Deutsch, العربية, 日本語)',
  translatingNews: 'Haberler dilinize çevrililiyor…',
  heatmapTitle: 'Piyasa Isı Haritası',
  heatmapExchanges: 'Borsalar Tablosu',
  heatmapTiles: 'Yeşil / Kırmızı Harita',

  // Disclaimer
  disclaimerTitle: 'Yasal uyarı:',
  disclaimerText: 'StockAI BuySell bir analiz ve eğitim aracıdır; yatırım danışmanlığı hizmeti vermez. Sinyaller ile AI skorları teknik göstergelere dayanır; veriler gecikmeli, eksik veya simüle olabilir. Geçmiş performans gelecekteki sonuçların garantisi değildir.',
};

export type UiKey = keyof typeof TR_STRINGS;
export type UiDict = Record<UiKey, string>;

const EN_STRINGS: UiDict = {
  liveData: 'Live data',
  simData: 'Simulated',
  searchPlaceholder: 'Search symbol or name… (e.g. AAPL, BTC, Gold, SAP)',
  noResults: 'no results found.',
  navHome: 'Home',
  navStocks: 'Stocks',
  navCrypto: 'Crypto',
  navForex: 'Forex',
  navCommodities: 'Commodities',
  navIndices: 'Indices',

  heroEyebrow: 'Technical Signal Radar',
  heroTitleA: "Today's",
  heroTitleB: 'Signals',
  heroSubSuffix: 'symbols · global exchanges and crypto scanned live. Closed markets are hidden on Home.',
  currentlyClosed: 'Currently closed:',
  marketConf: 'Market Confidence',
  marketConfSub: 'StockAI Market Confidence · 0–100 · computed across open markets',
  aiSummaryTitle: 'Market AI Summary',
  quickSignals: 'Signals',
  quickAi: 'AI Analysis',
  quickNews: 'News',
  quickWatch: 'Watchlist',
  gainersLosers: 'Gainers & Losers',
  openMarkets: 'open markets',
  gainers: 'Gainers',
  losers: 'Losers',
  cryptoPulse: 'Crypto Pulse',
  signalsToday: "Today's Signals",
  cheapestStocks: 'Lowest-Priced Stocks',
  strongSells: 'Strong Sells',
  strongBuys: 'Strong Buys',
  marketNews: 'Market News',
  allBtn: 'All →',

  rising: 'Advancing',
  falling: 'Declining',
  average: 'Average',
  all: 'All',
  sortRating: 'Sort: AI Rating',
  sortChangeDesc: 'Top Gainers',
  sortChangeAsc: 'Top Losers',
  sortPriceAsc: 'Price (Low–High)',
  sortPriceDesc: 'Price (High–Low)',
  sortAlpha: 'Alphabetical (A–Z)',
  listedUnits: 'assets listed',
  closed: 'Closed',
  allSignalsTitle: 'All Signals',
  allStrategies: 'All Strategies',
  strongBuy: 'Strong Buy',
  strongSell: 'Strong Sell',
  buy: 'Buy',
  sell: 'Sell',
  neutral: 'Neutral',
  hold: 'Hold',
  rsiLow: 'RSI < 35 (Oversold)',
  rsiHigh: 'RSI > 70 (Overbought)',
  highVol: 'Volume > 1.5x',
  strongTrend: 'Strong Trend (ADX > 25)',
  allSignalsHint: 'Pick timeframe and asset class; filter BUY / SELL; tap any row.',
  aiEvalTitle: 'AI Assessment',
  aiEvalHint: 'Choose a symbol — AI summarizes trend, momentum, volatility, and key levels.',
  pros: 'Pros',
  cons: 'Cons',
  suggestedApproach: 'Suggested Approach',
  openChartBtn: 'Open chart & signals →',

  back: '← Back',
  compareNone: 'Compare: None',
  signalLabel: 'SIGNAL',
  confidence: 'Confidence',
  score: 'Score',
  trend: 'Trend',
  volatility: 'Volatility',
  stopLoss: 'Stop-Loss',
  takeProfit: 'Take-Profit',
  riskReward: 'Risk / Reward',
  fundamentalsTitle: 'Fundamentals Summary',
  riskCalcTitle: 'Position & Risk Calculator',
  addPortfolio: '+ Add to Paper Portfolio',
  aiCommentTitle: 'AI Commentary',
  detailedReport: 'Full report →',
  indPanelTitle: 'Indicators Panel',
  settings: 'Settings',
  votesTitle: 'Buy / Sell Votes',
  recentBars: 'Last 110',
  allBars: 'All',

  watchTitle: 'Watchlist, Portfolio & Alerts',
  watchHint: 'Your tracked symbols, paper portfolio P&L, and price/signal alerts in one place.',
  tabWatch: 'Watchlist',
  tabPortfolio: 'Paper Portfolio',
  tabAlerts: 'Alerts',
  alertSetupTitle: 'Set Alert',
  alertAddBtn: 'Add Alert',
  alertSaved: 'Alert saved',

  newsTitle: 'Market News & Calendar',
  newsHint: 'Live financial headlines are automatically translated into your language, alongside upcoming macro events and the StockAI technical brief.',
  newsTabAll: 'All',
  newsTabLive: 'Headlines',
  newsTabCal: 'Calendar',
  newsTabBrief: 'Brief',
  allCategories: 'All Categories',
  allSources: 'All Sources',
  liveHeadlines: 'Live Headlines from Sources',
  techBrief: 'StockAI Technical Brief',
  refresh: '↻ Refresh',
  loading: 'Loading…',
  translatedBadge: 'Translated',
  showOriginal: 'Show original',
  showTranslated: 'Show translation',
  readMoreAt: 'Read full story →',
  highImpactOnly: 'High Impact Only',
  highImpact: 'High Impact',
  mediumImpact: 'Medium Impact',
  forecast: 'Forecast',
  previous: 'Previous',

  chooseLanguage: 'Select Language (Google Play Languages)',
  languageSearch: 'Search language… (e.g. Türkçe, Deutsch, العربية, 日本語)',
  translatingNews: 'Translating headlines into your language…',
  heatmapTitle: 'Market Heatmap',
  heatmapExchanges: 'Exchanges Table',
  heatmapTiles: 'Green / Red Map',

  disclaimerTitle: 'Disclaimer:',
  disclaimerText: 'StockAI BuySell is an analysis and educational tool, not financial advice. Signals and AI scores are based on technical indicators; data may be delayed or simulated. Past performance does not guarantee future results.',
};

const CORE_OVERRIDES: Record<string, Partial<UiDict>> = {
  tr: TR_STRINGS,
  en: EN_STRINGS,
  de: {
    liveData: 'Live-Daten', simData: 'Simuliert', navHome: 'Start', navStocks: 'Aktien', navCrypto: 'Krypto',
    navForex: 'Forex', navCommodities: 'Rohstoffe', navIndices: 'Indizes', heroEyebrow: 'Technisches Signalradar',
    heroTitleA: 'Signale', heroTitleB: 'des Tages', signalsToday: 'Signale des Tages', gainers: 'Gewinner',
    losers: 'Verlierer', marketNews: 'Marktnachrichten', newsTitle: 'Marktnachrichten & Kalender',
    newsTabLive: 'Schlagzeilen', newsTabCal: 'Kalender', newsTabBrief: 'Briefing', strongBuy: 'Stark Kaufen',
    strongSell: 'Stark Verkaufen', buy: 'Kaufen', sell: 'Verkaufen', hold: 'Halten', back: '← Zurück',
    chooseLanguage: 'Sprache wählen (Google Play Sprachen)', translatedBadge: 'Übersetzt',
  },
  es: {
    liveData: 'Datos en vivo', simData: 'Simulado', navHome: 'Inicio', navStocks: 'Acciones', navCrypto: 'Cripto',
    navForex: 'Forex', navCommodities: 'Materias', navIndices: 'Índices', heroEyebrow: 'Radar Técnico',
    heroTitleA: 'Señales', heroTitleB: 'del Día', signalsToday: 'Señales del Día', gainers: 'Alzas',
    losers: 'Bajas', marketNews: 'Noticias', newsTitle: 'Noticias y Calendario Económico',
    newsTabLive: 'Titulares', newsTabCal: 'Calendario', newsTabBrief: 'Resumen', strongBuy: 'Compra Fuerte',
    strongSell: 'Venta Fuerte', buy: 'Comprar', sell: 'Vender', hold: 'Mantener', back: '← Atrás',
    chooseLanguage: 'Seleccionar idioma', translatedBadge: 'Traducido',
  },
  fr: {
    liveData: 'Données live', simData: 'Simulé', navHome: 'Accueil', navStocks: 'Actions', navCrypto: 'Crypto',
    navForex: 'Forex', navCommodities: 'Matières', navIndices: 'Indices', heroEyebrow: 'Radar Technique',
    heroTitleA: 'Signaux', heroTitleB: 'du Jour', signalsToday: 'Signaux du Jour', gainers: 'Hausses',
    losers: 'Baisses', marketNews: 'Actualités', newsTitle: 'Actualités & Calendrier',
    newsTabLive: 'Titres', newsTabCal: 'Calendrier', newsTabBrief: 'Bulletin', strongBuy: 'Achat Fort',
    strongSell: 'Vente Forte', buy: 'Acheter', sell: 'Vendre', hold: 'Conserver', back: '← Retour',
    chooseLanguage: 'Choisir la langue', translatedBadge: 'Traduit',
  },
  ar: {
    liveData: 'بيانات مباشرة', simData: 'محاكاة', navHome: 'الرئيسية', navStocks: 'الأسهم', navCrypto: 'العملات',
    navForex: 'الفوركس', navCommodities: 'السلع', navIndices: 'المؤشرات', heroEyebrow: 'رادار الإشارات الفنية',
    heroTitleA: 'إشارات', heroTitleB: 'اليوم', signalsToday: 'إشارات اليوم', gainers: 'الرابحون',
    losers: 'الخاسرون', marketNews: 'أخبار السوق', newsTitle: 'أخبار السوق والتقويم الاقتصادي',
    newsTabLive: 'العناوين', newsTabCal: 'التقويم', newsTabBrief: 'النشرة', strongBuy: 'شراء قوي',
    strongSell: 'بيع قوي', buy: 'شراء', sell: 'بيع', hold: 'انتظار', back: '← رجوع',
    chooseLanguage: 'اختر اللغة', translatedBadge: 'مترجم',
  },
  ru: {
    liveData: 'Онлайн', simData: 'Симуляция', navHome: 'Главная', navStocks: 'Акции', navCrypto: 'Крипто',
    navForex: 'Форекс', navCommodities: 'Сырьё', navIndices: 'Индексы', heroEyebrow: 'Технический радар',
    heroTitleA: 'Сигналы', heroTitleB: 'дня', signalsToday: 'Сигналы дня', gainers: 'Лидеры роста',
    losers: 'Лидеры падения', marketNews: 'Новости рынка', newsTitle: 'Новости и календарь',
    newsTabLive: 'Заголовки', newsTabCal: 'Календарь', newsTabBrief: 'Сводка', strongBuy: 'Активно покупать',
    strongSell: 'Активно продавать', buy: 'Покупать', sell: 'Продавать', hold: 'Держать', back: '← Назад',
    chooseLanguage: 'Выберите язык', translatedBadge: 'Переведено',
  },
  pt: {
    liveData: 'Ao vivo', simData: 'Simulado', navHome: 'Início', navStocks: 'Ações', navCrypto: 'Cripto',
    navForex: 'Forex', navCommodities: 'Commodities', navIndices: 'Índices', heroTitleA: 'Sinais',
    heroTitleB: 'do Dia', signalsToday: 'Sinais do Dia', marketNews: 'Notícias', newsTitle: 'Notícias e Calendário',
    strongBuy: 'Compra Forte', strongSell: 'Venda Forte', buy: 'Comprar', sell: 'Vender', hold: 'Manter',
    back: '← Voltar', chooseLanguage: 'Escolher idioma', translatedBadge: 'Traduzido',
  },
  ja: {
    liveData: 'ライブ', simData: 'シミュレート', navHome: 'ホーム', navStocks: '株式', navCrypto: '暗号資産',
    navForex: '為替', navCommodities: '商品', navIndices: '指数', heroTitleA: '今日の', heroTitleB: 'シグナル',
    signalsToday: '今日のシグナル', marketNews: '市場ニュース', newsTitle: 'ニュース・経済カレンダー',
    strongBuy: '強い買い', strongSell: '強い売り', buy: '買い', sell: '売り', hold: '様子見',
    back: '← 戻る', chooseLanguage: '言語を選択', translatedBadge: '翻訳済み',
  },
  ko: {
    liveData: '실시간', simData: '시뮬레이션', navHome: '홈', navStocks: '주식', navCrypto: '암호화폐',
    navForex: '외환', navCommodities: '원자재', navIndices: '지수', heroTitleA: '오늘의', heroTitleB: '시그널',
    signalsToday: '오늘의 시그널', marketNews: '시장 뉴스', newsTitle: '뉴스 & 경제 캘린더',
    strongBuy: '강력 매수', strongSell: '강력 매도', buy: '매수', sell: '매도', hold: '관망',
    back: '← 뒤로', chooseLanguage: '언어 선택', translatedBadge: '번역됨',
  },
  'zh-CN': {
    liveData: '实时数据', simData: '模拟', navHome: '首页', navStocks: '股票', navCrypto: '加密',
    navForex: '外汇', navCommodities: '大宗商品', navIndices: '指数', heroTitleA: '今日', heroTitleB: '信号',
    signalsToday: '今日信号', marketNews: '市场新闻', newsTitle: '市场新闻与财经日历',
    strongBuy: '强烈买入', strongSell: '强烈卖出', buy: '买入', sell: '卖出', hold: '观望',
    back: '← 返回', chooseLanguage: '选择语言', translatedBadge: '已翻译',
  },
};

export function getStaticDict(lang: string): UiDict {
  if (lang === 'tr') return TR_STRINGS;
  const cached = loadCachedUi(lang);
  return { ...EN_STRINGS, ...(CORE_OVERRIDES[lang] || {}), ...cached };
}

export const getCachedUiDict = getStaticDict;

function loadCachedUi(lang: string): Partial<UiDict> {
  try {
    const raw = localStorage.getItem(`stockai-ui-v1-${lang}`);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<UiDict>;
  } catch {
    return {};
  }
}

export async function ensureUiTranslations(lang: string): Promise<UiDict> {
  if (lang === 'tr') return TR_STRINGS;
  if (lang === 'en') return EN_STRINGS;
  const cached = loadCachedUi(lang);
  const base = { ...EN_STRINGS, ...(CORE_OVERRIDES[lang] || {}), ...cached };
  const keys = Object.keys(EN_STRINGS) as UiKey[];
  const missing = keys.filter((k) => !cached[k] && !(CORE_OVERRIDES[lang]?.[k]));
  if (missing.length === 0) return base;

  const sourceTexts = missing.map((k) => EN_STRINGS[k]);
  const translated = await translateTexts(sourceTexts, lang);
  const next: Partial<UiDict> = { ...cached };
  let changed = false;
  missing.forEach((k, idx) => {
    const val = translated[idx];
    if (val && val !== EN_STRINGS[k]) {
      next[k] = val;
      changed = true;
    }
  });
  if (changed) {
    try { localStorage.setItem(`stockai-ui-v1-${lang}`, JSON.stringify(next)); } catch { /* ignore */ }
  }
  return { ...EN_STRINGS, ...(CORE_OVERRIDES[lang] || {}), ...next };
}

const memTransCache = new Map<string, string>();

function loadPersistedTrans(lang: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(`stockai-tr-v1-${lang}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function savePersistedTrans(lang: string, map: Record<string, string>) {
  try {
    const entries = Object.entries(map);
    const trimmed = entries.length > 400 ? Object.fromEntries(entries.slice(-400)) : map;
    localStorage.setItem(`stockai-tr-v1-${lang}`, JSON.stringify(trimmed));
  } catch { /* ignore */ }
}

export async function translateTexts(texts: string[], targetLang: string): Promise<string[]> {
  if (!texts.length) return texts;
  const persisted = loadPersistedTrans(targetLang);
  const result = new Array<string>(texts.length);
  const uncachedIndices: number[] = [];
  const uncachedTexts: string[] = [];

  for (let i = 0; i < texts.length; i++) {
    const t = texts[i];
    const clean = t?.trim();
    if (!clean) {
      result[i] = t;
      continue;
    }
    const mk = `${targetLang}::${clean}`;
    if (memTransCache.has(mk)) {
      result[i] = memTransCache.get(mk)!;
    } else if (persisted[clean]) {
      memTransCache.set(mk, persisted[clean]);
      result[i] = persisted[clean];
    } else {
      result[i] = t;
      uncachedIndices.push(i);
      uncachedTexts.push(clean);
    }
  }

  if (uncachedTexts.length === 0) return result;

  try {
    // 60'lık gruplar halinde sunucu endpoint'ine gönder
    for (let offset = 0; offset < uncachedTexts.length; offset += 60) {
      const sliceTexts = uncachedTexts.slice(offset, offset + 60);
      const sliceIndices = uncachedIndices.slice(offset, offset + 60);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: targetLang, texts: sliceTexts }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const json = await res.json();
      const out: string[] = Array.isArray(json?.translations) ? json.translations : [];
      sliceIndices.forEach((origIdx, j) => {
        const trText = typeof out[j] === 'string' && out[j].trim() ? out[j].trim() : sliceTexts[j];
        result[origIdx] = trText;
        memTransCache.set(`${targetLang}::${sliceTexts[j]}`, trText);
        persisted[sliceTexts[j]] = trText;
      });
    }
    savePersistedTrans(targetLang, persisted);
  } catch {
    // Çeviri başarısız olursa orijinal metinler korunur
  }

  return result;
}

export function translateSignalAction(action: string, dict: UiDict): string {
  if (action === 'GÜÇLÜ AL') return dict.strongBuy;
  if (action === 'GÜÇLÜ SAT') return dict.strongSell;
  if (action === 'AL') return dict.buy;
  if (action === 'SAT') return dict.sell;
  if (action === 'BEKLE') return dict.hold;
  return action;
}

export async function translateAIReport(report: AIReport, lang: string): Promise<AIReport> {
  if (lang === 'tr') return report;
  const flat = [
    report.verdict,
    report.riskLevel,
    report.summary,
    report.suggestedAction,
    report.trendText,
    report.momentumText,
    report.volatilityText,
    report.levelsText,
    report.planText,
    ...report.pros,
    ...report.cons,
  ];
  const tr = await translateTexts(flat, lang);
  let k = 0;
  const verdict = tr[k++] || report.verdict;
  const riskLevel = (tr[k++] || report.riskLevel) as AIReport['riskLevel'];
  const summary = tr[k++] || report.summary;
  const suggestedAction = tr[k++] || report.suggestedAction;
  const trendText = tr[k++] || report.trendText;
  const momentumText = tr[k++] || report.momentumText;
  const volatilityText = tr[k++] || report.volatilityText;
  const levelsText = tr[k++] || report.levelsText;
  const planText = tr[k++] || report.planText;
  const pros = report.pros.map((p) => tr[k++] || p);
  const cons = report.cons.map((c) => tr[k++] || c);
  return { ...report, verdict, riskLevel, summary, suggestedAction, trendText, momentumText, volatilityText, levelsText, planText, pros, cons };
}
