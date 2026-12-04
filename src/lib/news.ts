import type { SymbolDef, SignalResult, Timeframe, AssetClass } from './types';
import { SYMBOLS } from './data';
import { translateTexts } from './i18n';

/**
 * Haber motoru — iki ana katman:
 * 1) Canlı kaynak manşetleri:
 *    - Önce aynı kökendeki /api/news ucu denenir (Vercel serverless & Vite dev sunucusunda CORS olmadan
 *      Reuters, Bloomberg, CNBC, MarketWatch, Yahoo Finance, BBC Business, Bloomberg HT, Investing, CoinDesk vb. çeker).
 *    - Sunucu ucu yoksa (ör. Capacitor mobil paket / statik barındırma) tarayıcıdan doğrudan:
 *      rss2json + CORS proxy zinciri (AllOrigins, CodeTabs, CorsProxy) + CryptoCompare JSON API ile çeker.
 * 2) StockAI Bülten: taranan canlı/simüle veriden üretilen masabaşı bülteni (her zaman çalışır).
 */

export type NewsSentiment = 'positive' | 'negative' | 'neutral';
export type NewsTag = 'Kripto' | 'Forex' | 'Hisse' | 'Emtia' | 'Endeks' | 'Genel';

export interface NewsItem {
  id: string;
  source: string;
  tag: NewsTag;
  title: string;
  summary: string;
  sentiment: NewsSentiment;
  time: number; // unix ms
  symbols: string[];
  weight: number;
  url?: string;
  originalTitle?: string;
  originalSummary?: string;
  translatedTo?: string;
}

const TAG_OF: Record<AssetClass, NewsTag> = { kripto: 'Kripto', forex: 'Forex', hisse: 'Hisse', emtia: 'Emtia', endeks: 'Endeks' };

export interface NewsSourceRow {
  def: SymbolDef;
  signal: SignalResult;
  changePct: number | null;
  rsi: number | null;
  adx: number | null;
  volumeRatio: number | null;
  atrPct: number | null;
}

const fmtPct = (n: number) => `%${Math.abs(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const now = () => Date.now();

export function generateMarketBrief(rows: NewsSourceRow[], tf: Timeframe): NewsItem[] {
  const items: NewsItem[] = [];
  const push = (tag: NewsTag, title: string, summary: string, sentiment: NewsSentiment, symbols: string[], weight: number, url?: string) =>
    items.push({ id: `brief-${items.length}`, source: 'StockAI Bülten', tag, title, summary, sentiment, symbols, weight, time: now(), url });

  const tfLabel = tf === '1D' ? 'günlük' : `${tf} vadede`;

  // 1) Hareket liderleri (mutlak değişim)
  const movers = [...rows]
    .filter((r) => r.changePct !== null)
    .sort((a, b) => Math.abs(b.changePct!) - Math.abs(a.changePct!))
    .slice(0, 4);
  for (const r of movers) {
    const chg = r.changePct!;
    if (Math.abs(chg) < 1) continue;
    const up = chg >= 0;
    const volNote = r.volumeRatio && r.volumeRatio >= 1.5 ? ` Hacim ortalamanın ${r.volumeRatio.toFixed(1)}x üzerinde — hareketin arkasında para var.` : '';
    const rsiNote = r.rsi !== null ? ` RSI ${r.rsi.toFixed(0)}${r.atrPct !== null ? `, ATR %${r.atrPct.toFixed(1)}` : ''}.` : '.';
    push(
      TAG_OF[r.def.asset],
      `${r.def.symbol} ${tfLabel} ${fmtPct(chg)} ${up ? 'yükseldi' : 'düştü'}`,
      `${r.def.name} ${tfLabel} ${fmtPct(chg)} ${up ? 'prim' : 'gerileme'} yaptı, fiyat ${r.signal.price.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.${volNote}${rsiNote} AI ${r.signal.score > 0 ? '+' : ''}${r.signal.score} puan, sinyal ${r.signal.action}, güven %${r.signal.confidence}.`,
      up ? 'positive' : 'negative',
      [r.def.symbol],
      Math.abs(chg) * 1.3 + (r.volumeRatio && r.volumeRatio >= 1.5 ? 1.2 : 0),
    );
  }

  // 2) Güçlü sinyaller
  for (const r of rows) {
    if (r.signal.action !== 'GÜÇLÜ AL' && r.signal.action !== 'GÜÇLÜ SAT') continue;
    const slDist = (Math.abs(r.signal.price - r.signal.stopLoss) / r.signal.price) * 100;
    const tpDist = (Math.abs(r.signal.takeProfit - r.signal.price) / r.signal.price) * 100;
    if (r.signal.action === 'GÜÇLÜ AL') {
      push(TAG_OF[r.def.asset], `${r.def.symbol}: GÜÇLÜ AL — +${r.signal.score} skor`,
        `${r.signal.bullVotes} AL / ${r.signal.bearVotes} SAT oyu, güven %${r.signal.confidence}. SL ${r.signal.stopLoss.toFixed(2)} (-%${slDist.toFixed(1)}), TP ${r.signal.takeProfit.toFixed(2)} (+%${tpDist.toFixed(1)}), 1:${r.signal.riskReward} R/R.`,
        'positive', [r.def.symbol], 5);
    } else {
      push(TAG_OF[r.def.asset], `${r.def.symbol}: GÜÇLÜ SAT — ${r.signal.score} skor`,
        `${r.signal.bearVotes} SAT / ${r.signal.bullVotes} AL oyu, güven %${r.signal.confidence}. SL ${r.signal.stopLoss.toFixed(2)} (+%${slDist.toFixed(1)}), TP ${r.signal.takeProfit.toFixed(2)} (-%${tpDist.toFixed(1)}). Long pozisyonlar için dikkat.`,
        'negative', [r.def.symbol], 5);
    }
  }

  // 3) Hacim patlamaları
  const volSpikes = rows.filter((r) => (r.volumeRatio ?? 0) >= 2).slice(0, 2);
  for (const r of volSpikes) {
    const dir = (r.changePct ?? 0) >= 0 ? 'alım' : 'satım';
    push(TAG_OF[r.def.asset], `${r.def.symbol}: Hacim patlaması — ortalama hacmin ${r.volumeRatio!.toFixed(1)}x'i`,
      `${r.def.name} üzerinde ${dir} ağırlıklı olağandışı hacim. Kurumsal iz bırakıyor olabilir; kırılım/tepkiler için fiyat ${r.signal.price.toFixed(2)} seviyesi takip edilmeli.`,
      (r.changePct ?? 0) >= 0 ? 'positive' : 'negative', [r.def.symbol], 3.2);
  }

  // 4) Aşırı alım / aşırı satım (RSI)
  for (const r of rows) {
    if (r.rsi === null) continue;
    if (r.rsi >= 70) {
      push(TAG_OF[r.def.asset], `${r.def.symbol}: RSI ${r.rsi.toFixed(0)} — aşırı alım bölgesinde`,
        `Kısa vadede düzeltme riski yükseliyor. Momentum hâlâ pozitif olabilir; yeni pozisyonda kademe ve sıkı stop mantıklı.`,
        'neutral', [r.def.symbol], 2.4);
    } else if (r.rsi <= 30) {
      push(TAG_OF[r.def.asset], `${r.def.symbol}: RSI ${r.rsi.toFixed(0)} — aşırı satım, tepki alımı ihtimali`,
        `Satıcının yorulduğu bölgedeyiz; ilk güçlü destek tutarsa teknik tepki gelebilir. Yine de düşen bıçağı yakalamayın: teyitli mum kapanışı bekleyin.`,
        'neutral', [r.def.symbol], 2.4);
    }
  }

  // 5) ADX ile güçlü trend teyidi
  for (const r of rows) {
    if ((r.adx ?? 0) >= 32 && Math.abs(r.signal.score) >= 25) {
      const up = r.signal.score > 0;
      push(TAG_OF[r.def.asset], `${r.def.symbol}: ADX ${r.adx!.toFixed(0)} — ${up ? 'güçlü yükseliş' : 'güçlü düşüş'} trendi teyitte`,
        `Trend gücü (ADX) yüksek ve indikatör çoğunluğu aynı yönde (skor ${r.signal.score}). Trend geri çekilmeleri genellikle alım/satım fırsatı olarak çalışır.`,
        up ? 'positive' : 'negative', [r.def.symbol], 2.1);
    }
  }

  // 6) Piyasa geneli hissiyat
  const bull = rows.filter((r) => r.signal.score > 0).length;
  const bear = rows.filter((r) => r.signal.score < 0).length;
  const avg = rows.reduce((a, r) => a + (r.changePct ?? 0), 0) / Math.max(1, rows.length);
  const strong = rows.filter((r) => Math.abs(r.signal.score) >= 60).length;
  const mood = bull >= bear ? (bull - bear >= 10 ? 'topyekûn alım iştahı' : 'ılımlı pozitif hava') : (bear - bull >= 10 ? 'topyekûn satış baskısı' : 'ılımlı negatif hava');
  push('Genel', `Piyasa nabzı: ${mood}`,
    `Taranan ${rows.length} sembolün ${bull}'unda alış, ${bear}'sinde satış baskısı; ${strong} sembolde güçlü (±60) sinyal. Ortalama ${tfLabel} değişim ${avg >= 0 ? '+' : ''}%${avg.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}. Bu bülten yatırım tavsiyesi değildir.`,
    avg >= 0 ? 'positive' : 'negative', [], 1.5);

  const perSymbol = new Map<string, number>();
  const seenTitles = new Set<string>();
  return items
    .sort((a, b) => b.weight - a.weight)
    .filter((it) => {
      if (seenTitles.has(it.title)) return false;
      seenTitles.add(it.title);
      const key = it.symbols[0] ?? 'Genel';
      const n = perSymbol.get(key) ?? 0;
      if (it.symbols.length && n >= 2) return false;
      perSymbol.set(key, n + 1);
      return true;
    })
    .slice(0, 12);
}

/* ============ Gerçek finans manşetleri ============ */

const POSITIVE = [
  'surge', 'jump', 'rally', 'breakout', 'soar', 'gain', 'record', 'beat', 'upgrade', 'bullish', 'approval',
  'partnership', 'adoption', 'outperform', 'tops', 'hits high', 'rise', 'rises', 'climb', 'climbs', 'jumps',
  'gains', 'record high', 'boost', 'beats', 'soars', 'higher', 'rebound', 'advance',
  'yüksel', 'rekor', 'ralli', 'artış', 'kazanç', 'prim', 'toparlan', 'pozitif', 'büyüme', 'güçlen',
];
const NEGATIVE = [
  'plunge', 'crash', 'slump', 'fall', 'tumble', 'miss', 'downgrade', 'bearish', 'sell-off', 'selloff', 'hack',
  'exploit', 'lawsuit', 'sec rejects', 'liquidation', 'outflow', 'underperform', 'drop', 'drops', 'falls',
  'decline', 'declines', 'cut', 'cuts', 'worry', 'worries', 'risk', 'risks', 'concern', 'concerns', 'lower',
  'slides', 'sinks', 'loss', 'recession', 'tariff', 'warn', 'warning',
  'düşüş', 'gerile', 'kayıp', 'satış', 'çöküş', 'kriz', 'uyarı', 'enflasyon', 'zarar', 'baskı',
];

export function sentimentOf(text: string): NewsSentiment {
  const t = text.toLowerCase();
  let pos = 0, neg = 0;
  for (const w of POSITIVE) if (t.includes(w)) pos++;
  for (const w of NEGATIVE) if (t.includes(w)) neg++;
  if (pos > neg) return 'positive';
  if (neg > pos) return 'negative';
  return 'neutral';
}

export function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\s+/g, ' ')
    .trim();
}

export interface RawRssItem { title: string; link: string; description: string; pubDate: string; sourceName?: string }

function extractTag(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? m[1] : '';
}

export function parseRss(xml: string): RawRssItem[] {
  const items: RawRssItem[] = [];
  const blocks = [
    ...(xml.match(/<item[\s\S]*?<\/item>/gi) || []),
    ...(xml.match(/<entry[\s\S]*?<\/entry>/gi) || []),
  ];
  for (const block of blocks) {
    let title = stripHtml(extractTag(block, 'title'));
    if (!title) continue;
    const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i);
    const link = hrefMatch?.[1]?.trim() || stripHtml(extractTag(block, 'link'));
    const description = stripHtml(
      extractTag(block, 'description') ||
      extractTag(block, 'summary') ||
      extractTag(block, 'content')
    );
    const pubDate = stripHtml(
      extractTag(block, 'pubDate') ||
      extractTag(block, 'published') ||
      extractTag(block, 'updated') ||
      extractTag(block, 'dc:date')
    );
    const sourceName = stripHtml(extractTag(block, 'source')) || undefined;
    if (sourceName && title.endsWith(` - ${sourceName}`)) {
      title = title.slice(0, -(` - ${sourceName}`).length).trim();
    }
    items.push({ title, link, description, pubDate, sourceName });
  }
  return items;
}

interface NewsSource { url: string; tag: NewsTag; name: string; }

const NEWS_SOURCES: NewsSource[] = [
  { url: 'https://news.google.com/rss/search?q=site:reuters.com+(markets+OR+stocks+OR+economy+OR+forex)&hl=en-US&gl=US&ceid=US:en', tag: 'Genel', name: 'Reuters' },
  { url: 'https://news.google.com/rss/search?q=site:bloomberg.com+(markets+OR+stocks+OR+fed+OR+economy)&hl=en-US&gl=US&ceid=US:en', tag: 'Genel', name: 'Bloomberg' },
  { url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114', tag: 'Genel', name: 'CNBC' },
  { url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664', tag: 'Genel', name: 'CNBC' },
  { url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories', tag: 'Genel', name: 'MarketWatch' },
  { url: 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5EGSPC,%5EIXIC,AAPL,NVDA,TSLA,MSFT,SAP.DE,BTC-USD,EURUSD=X,GC=F&region=US&lang=en-US', tag: 'Genel', name: 'Yahoo Finance' },
  { url: 'https://feeds.bbci.co.uk/news/business/rss.xml', tag: 'Genel', name: 'BBC Business' },
  { url: 'https://www.bloomberght.com/rss', tag: 'Genel', name: 'Bloomberg HT' },
  { url: 'https://www.coindesk.com/arc/outboundfeeds/rss/', tag: 'Kripto', name: 'CoinDesk' },
  { url: 'https://cointelegraph.com/rss', tag: 'Kripto', name: 'Cointelegraph' },
  { url: 'https://news.google.com/rss/search?q=borsa+istanbul+OR+bist+100+OR+dolar+OR+alt%C4%B1n+when:2d&hl=tr&gl=TR&ceid=TR:tr', tag: 'Genel', name: 'Piyasa Basını' },
];

const CORS_PROXIES = [
  (u: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
  (u: string) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`,
  (u: string) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`,
];

async function fetchRssViaRss2Json(url: string, timeoutMs = 8000): Promise<RawRssItem[] | null> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(url)}`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return null;
    const json: any = await res.json();
    if (json?.status !== 'ok' || !Array.isArray(json?.items)) return null;
    return json.items.map((r: any) => ({
      title: stripHtml(String(r?.title || '')),
      link: String(r?.link || '').trim(),
      description: stripHtml(String(r?.description || r?.content || '')),
      pubDate: String(r?.pubDate || ''),
    })).filter((x: RawRssItem) => x.title);
  } catch {
    return null;
  }
}

/** Bir URL'den XML metni çeker: doğrudan (özel başlık olmadan) ve CORS proxy zinciriyle. */
async function fetchXmlText(url: string, timeoutMs = 8000): Promise<string | null> {
  const looksLikeFeed = (text: string) => {
    const trimmed = text.trim();
    return trimmed.length > 0 && (trimmed.startsWith('<') || trimmed.includes('<item') || trimmed.includes('<entry') || trimmed.includes('<rss'));
  };

  // 1) Doğrudan CORS dene (özel header göndermeden — preflight hatasını önler)
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), Math.min(timeoutMs, 5000));
    const res = await fetch(url, { signal: ctrl.signal, mode: 'cors' });
    clearTimeout(t);
    if (res.ok) {
      const text = await res.text();
      if (looksLikeFeed(text)) return text;
    }
  } catch { /* proxy dene */ }

  // 2) AllOrigins /get JSON wrapper (en güvenilir tarayıcı proxy'lerinden biri)
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`, { signal: ctrl.signal });
    clearTimeout(t);
    if (res.ok) {
      const json: any = await res.json();
      if (typeof json?.contents === 'string' && looksLikeFeed(json.contents)) return json.contents;
    }
  } catch { /* sonraki proxy */ }

  // 3) Ham proxy zinciri
  for (const makeProxy of CORS_PROXIES) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      const res = await fetch(makeProxy(url), { signal: ctrl.signal });
      clearTimeout(t);
      if (res.ok) {
        const text = await res.text();
        if (looksLikeFeed(text)) return text;
      }
    } catch { /* bir sonraki proxy */ }
  }
  return null;
}

export function tagByKeywords(text: string): NewsTag {
  const t = text.toLowerCase();
  if (/bitcoin|btc\b|ethereum|\beth\b|crypto|kripto|coinbase|binance|altcoin|dogecoin|solana|xrp|cardano|avalanche|chainlink|defi|stablecoin/.test(t)) return 'Kripto';
  if (/petrol|altın|gümüş|bakır|doğalgaz|brent|\bwti\b|\bgold\b|\boil\b|copper|silver|natural gas|commodity|emtia|ons /.test(t)) return 'Emtia';
  if (/s&p|nasdaq|dow jones|\bdax\b|ftse|nikkei|endeks|bist|xetra|euronext|lse|tse|hang seng|kospi|cac 40|index/.test(t)) return 'Endeks';
  if (/\bforex\b|eur\/usd|gbp\/usd|usd\/try|eur\/try|usd\/jpy|exchange rate|döviz|merkez bankası|tcmb|\bfed\b|\becb\b|\bboe\b|\bboj\b|faiz|enflasyon|inflation|euro\b|dolar|sterlin|yen\b/.test(t)) return 'Forex';
  if (/hisse|şirket|earnings|shares|stock|apple|tesla|microsoft|amazon|nvidia|google|alphabet|meta|netflix|disney|intel|visa|mastercard|jpmorgan|walmart|boeing|sap\b|siemens|mercedes|bmw|volkswagen|allianz|rheinmetall|lvmh|airbus|shell|toyota|sony|samsung|tencent|alibaba|thyao|aselsan|tüpraş|akbank|garanti|sabancı|koç holding|borsa/.test(t)) return 'Hisse';
  return 'Genel';
}

const KEYWORD_SYMBOL_MAP: [RegExp, string][] = [
  [/\bbitcoin\b|\bbtc\b/i, 'BTC/USDT'],
  [/\bethereum\b|\beth\b/i, 'ETH/USDT'],
  [/\bsolana\b|\bsol\b/i, 'SOL/USDT'],
  [/\bxrp\b|\bripple\b/i, 'XRP/USDT'],
  [/\bapple\b|\baapl\b/i, 'AAPL'],
  [/\bmicrosoft\b|\bmsft\b/i, 'MSFT'],
  [/\bnvidia\b|\bnvda\b/i, 'NVDA'],
  [/\btesla\b|\btsla\b/i, 'TSLA'],
  [/\bamazon\b|\bamzn\b/i, 'AMZN'],
  [/\bmeta\b|\bfacebook\b/i, 'META'],
  [/\balphabet\b|\bgoogle\b|\bgoogl\b/i, 'GOOGL'],
  [/\bnetflix\b|\bnflx\b/i, 'NFLX'],
  [/\bsap\b/i, 'SAP.DE'],
  [/\bsiemens\b/i, 'SIE.DE'],
  [/\bmercedes\b/i, 'MBG.DE'],
  [/\bvolkswagen\b|\bvw\b/i, 'VOW3.DE'],
  [/\bbmw\b/i, 'BMW.DE'],
  [/\brheinmetall\b/i, 'RHM.DE'],
  [/\blvmh\b/i, 'MC.PA'],
  [/\bairbus\b/i, 'AIR.PA'],
  [/\btoyota\b/i, '7203.T'],
  [/\bsamsung\b/i, '005930.KS'],
  [/\btürk hava yolları\b|\bthyao\b|\bthy\b/i, 'THYAO'],
  [/\baselsan\b|\basels\b/i, 'ASELS'],
  [/\btüpraş\b|\btuprs\b/i, 'TUPRS'],
  [/\bs&p 500\b|\bsp500\b/i, 'SPX'],
  [/\bnasdaq\b/i, 'IXIC'],
  [/\bdax\b/i, 'DAX'],
  [/\bbist\b/i, 'XU100'],
  [/\bgold\b|\baltın\b/i, 'XAU/USD'],
  [/\bbrent\b|\boil\b|\bpetrol\b/i, 'BRENT'],
  [/\busd\/try\b|\bdolar\/tl\b/i, 'USD/TRY'],
  [/\beur\/usd\b/i, 'EUR/USD'],
];

function matchSymbols(text: string): string[] {
  const matched: string[] = [];
  for (const [re, sym] of KEYWORD_SYMBOL_MAP) {
    if (re.test(text) && !matched.includes(sym)) {
      matched.push(sym);
      if (matched.length >= 3) break;
    }
  }
  return matched;
}

async function fetchRssSource(source: NewsSource, limit: number): Promise<NewsItem[]> {
  let items: RawRssItem[] | null = await fetchRssViaRss2Json(source.url, 7000);
  if (!items || items.length === 0) {
    const xml = await fetchXmlText(source.url, 8000);
    if (xml) items = parseRss(xml);
  }
  if (!items || items.length === 0) return [];

  const out: NewsItem[] = [];
  const nowMs = Date.now();
  for (const r of items.slice(0, limit)) {
    let time = nowMs;
    try { const d = new Date(r.pubDate); if (!Number.isNaN(d.getTime())) time = d.getTime(); } catch { /* use now */ }
    const combined = `${r.title} ${r.description}`;
    const srcName = r.sourceName || source.name;
    out.push({
      id: `rss-${srcName}-${Math.abs(hashStr(r.title + r.link))}`,
      source: srcName,
      tag: source.tag === 'Kripto' ? 'Kripto' : tagByKeywords(combined),
      title: r.title,
      summary: (r.description && r.description.length > 220 ? r.description.slice(0, 220).trimEnd() + '…' : r.description) || r.title,
      sentiment: sentimentOf(combined),
      time,
      symbols: matchSymbols(combined),
      weight: 1,
      url: r.link || undefined,
    });
  }
  return out;
}

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) { h = ((h << 5) - h) + s.charCodeAt(i) | 0; }
  return h;
}

/* ============ CryptoCompare (kripto manşetleri, CORS açık) ============ */

const tickerPool = SYMBOLS.filter((s) => s.asset === 'kripto' || s.asset === 'hisse');

async function fetchCryptoCompareHeadlines(timeoutMs = 7000): Promise<NewsItem[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch('https://min-api.cryptocompare.com/data/v2/news/?lang=EN&sorting=latest', { signal: ctrl.signal });
    if (!res.ok) return [];
    const json: any = await res.json();
    const rows: any[] = Array.isArray(json?.Data) ? json.Data : [];
    return rows.slice(0, 10).map((r, i) => {
      const title: string = r?.title ?? '';
      const body: string = r?.body ?? '';
      const hay = `${title} ${body}`.toUpperCase();
      const matched = tickerPool.filter((s) => hay.includes(s.symbol.split('/')[0])).map((s) => s.symbol).slice(0, 3);
      return {
        id: `cc-${r?.id ?? i}`,
        source: (r?.source_info?.name || r?.source || 'CryptoCompare') as string,
        tag: 'Kripto' as NewsTag,
        title,
        summary: body.length > 220 ? body.slice(0, 220).trimEnd() + '…' : body,
        sentiment: sentimentOf(`${title} ${body}`),
        time: (r?.published_on ? r.published_on * 1000 : Date.now()) as number,
        symbols: matched,
        weight: 1,
        url: (r?.url as string) || undefined,
      };
    }).filter((it) => it.title);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFromServerApi(force = false, timeoutMs = 8000): Promise<NewsItem[]> {
  if (typeof window === 'undefined') return [];
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(`/api/news${force ? '?refresh=1' : ''}`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return [];
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return [];
    const json: any = await res.json();
    const rows: any[] = Array.isArray(json?.items) ? json.items : [];
    return rows.map((r, i) => {
      const title = String(r?.title || '').trim();
      const summary = String(r?.summary || title).trim();
      const combined = `${title} ${summary}`;
      return {
        id: `srv-${Math.abs(hashStr(title + (r?.url || i)))}`,
        source: String(r?.source || 'Finans Basını'),
        tag: (r?.forceTag === 'Kripto' ? 'Kripto' : tagByKeywords(combined)) as NewsTag,
        title,
        summary,
        sentiment: sentimentOf(combined),
        time: typeof r?.time === 'number' && Number.isFinite(r.time) ? r.time : Date.now(),
        symbols: matchSymbols(combined),
        weight: 1,
        url: typeof r?.url === 'string' && r.url ? r.url : undefined,
      };
    }).filter((x) => x.title);
  } catch {
    return [];
  }
}

let liveCache: { at: number; items: NewsItem[] } = { at: 0, items: [] };
const LIVE_CACHE_TTL = 60_000;

/**
 * Canlı manşetleri çek:
 * 1) /api/news (Vercel Serverless / Vite dev proxy — CORS yok, tüm kaynaklar)
 * 2) Sunucu cevabı boşsa tarayıcı tarafı: RSS (rss2json + CORS proxy zinciri) + CryptoCompare
 * Hata fırlatmaz; önbellek desteklidir.
 */
export async function fetchLiveHeadlines(perSource = 6, maxTotal = 45, timeoutMs = 12000, force = false): Promise<NewsItem[]> {
  if (!force && liveCache.items.length > 0 && Date.now() - liveCache.at < LIVE_CACHE_TTL) {
    return liveCache.items.slice(0, maxTotal);
  }

  let items: NewsItem[] = await fetchFromServerApi(force, timeoutMs);

  // Sunucu ucu yoksa veya boş döndüyse doğrudan tarayıcı kaynaklarını paralel çalıştır
  if (items.length === 0) {
    const [rssResults, cc] = await Promise.all([
      Promise.allSettled(NEWS_SOURCES.map((s) => fetchRssSource(s, perSource))),
      fetchCryptoCompareHeadlines(timeoutMs).catch(() => [] as NewsItem[]),
    ]);
    for (const res of rssResults) {
      if (res.status === 'fulfilled') items = items.concat(res.value);
    }
    items = items.concat(cc);
  }

  const seen = new Set<string>();
  const unique: NewsItem[] = [];
  for (const it of items) {
    const key = it.title.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(it);
  }

  unique.sort((a, b) => b.time - a.time);
  const sliced = unique.slice(0, maxTotal);
  if (sliced.length > 0) liveCache = { at: Date.now(), items: sliced };
  return sliced;
}

export async function translateNewsItems(items: NewsItem[], lang: string): Promise<NewsItem[]> {
  if (!items.length || !lang) return items;
  const titles = items.map((i) => i.originalTitle || i.title);
  const summaries = items.map((i) => i.originalSummary || i.summary || '');
  const [trTitles, trSummaries] = await Promise.all([
    translateTexts(titles, lang),
    translateTexts(summaries, lang),
  ]);
  return items.map((item, idx) => {
    const origTitle = item.originalTitle || item.title;
    const origSummary = item.originalSummary ?? item.summary;
    const nextTitle = trTitles[idx] || origTitle;
    const nextSummary = trSummaries[idx] || origSummary;
    const didTranslate = nextTitle !== origTitle || nextSummary !== origSummary;
    return {
      ...item,
      originalTitle: origTitle,
      originalSummary: origSummary,
      title: nextTitle,
      summary: nextSummary,
      translatedTo: didTranslate ? lang : undefined,
    };
  });
}

export function formatRelativeTime(unixMs: number, lang = 'tr'): string {
  const diffSec = Math.round((unixMs - Date.now()) / 1000);
  try {
    const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto', style: 'short' });
    if (Math.abs(diffSec) < 60) return rtf.format(0, 'minute');
    const diffMin = Math.round(diffSec / 60);
    if (Math.abs(diffMin) < 60) return rtf.format(diffMin, 'minute');
    const diffHr = Math.round(diffMin / 60);
    if (Math.abs(diffHr) < 24) return rtf.format(diffHr, 'hour');
    const diffDay = Math.round(diffHr / 24);
    return rtf.format(diffDay, 'day');
  } catch {
    const min = Math.floor(Math.abs(diffSec) / 60);
    if (min < 1) return 'şimdi';
    if (min < 60) return `${min} dk önce`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} sa önce`;
    const day = Math.floor(hr / 24);
    return `${day} g önce`;
  }
}
