/**
 * Server-side finans haber toplayıcı (Vercel Serverless + Vite Dev middleware).
 * Tarayıcı CORS kısıtı olmadan RSS ve JSON kaynaklarından canlı manşetleri çeker.
 */

const SOURCES = [
  { name: 'Reuters', url: 'https://news.google.com/rss/search?q=site:reuters.com+(markets+OR+stocks+OR+economy+OR+forex)&hl=en-US&gl=US&ceid=US:en' },
  { name: 'Bloomberg', url: 'https://news.google.com/rss/search?q=site:bloomberg.com+(markets+OR+stocks+OR+fed+OR+economy)&hl=en-US&gl=US&ceid=US:en' },
  { name: 'CNBC', url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114' },
  { name: 'CNBC', url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664' },
  { name: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories' },
  { name: 'Yahoo Finance', url: 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5EGSPC,%5EIXIC,AAPL,NVDA,TSLA,MSFT,SAP.DE,BTC-USD,EURUSD=X,GC=F&region=US&lang=en-US' },
  { name: 'BBC Business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
  { name: 'Bloomberg HT', url: 'https://www.bloomberght.com/rss' },
  { name: 'Investing.com', url: 'https://www.investing.com/rss/news.rss' },
  { name: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
  { name: 'Cointelegraph', url: 'https://cointelegraph.com/rss' },
  { name: 'Piyasa Basını', url: 'https://news.google.com/rss/search?q=borsa+istanbul+OR+bist+100+OR+dolar+OR+alt%C4%B1n+when:2d&hl=tr&gl=TR&ceid=TR:tr' },
];

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function stripHtml(raw) {
  if (!raw) return '';
  return raw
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

function extractTag(block, tag) {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? m[1] : '';
}

function extractLink(block) {
  const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i);
  if (hrefMatch?.[1]) return hrefMatch[1].trim();
  const raw = extractTag(block, 'link');
  return stripHtml(raw);
}

function parseFeed(xml, fallbackSource) {
  const blocks = [
    ...(xml.match(/<item[\s\S]*?<\/item>/gi) || []),
    ...(xml.match(/<entry[\s\S]*?<\/entry>/gi) || []),
  ];
  const out = [];
  for (const block of blocks) {
    let title = stripHtml(extractTag(block, 'title'));
    if (!title) continue;
    const link = extractLink(block);
    const descRaw =
      extractTag(block, 'description') ||
      extractTag(block, 'summary') ||
      extractTag(block, 'content');
    let summary = stripHtml(descRaw);
    if (summary.length > 240) summary = summary.slice(0, 240).trimEnd() + '…';

    const pubRaw =
      stripHtml(extractTag(block, 'pubDate')) ||
      stripHtml(extractTag(block, 'published')) ||
      stripHtml(extractTag(block, 'updated')) ||
      stripHtml(extractTag(block, 'dc:date'));
    let time = Date.now();
    if (pubRaw) {
      const parsed = Date.parse(pubRaw);
      if (!Number.isNaN(parsed)) time = parsed;
    }

    const srcTag = stripHtml(extractTag(block, 'source'));
    const source = srcTag || fallbackSource;
    if (srcTag && title.endsWith(` - ${srcTag}`)) {
      title = title.slice(0, -(` - ${srcTag}`).length).trim();
    }

    out.push({ source, title, summary: summary || title, url: link || undefined, time });
  }
  return out;
}

async function fetchOneSource(src, timeoutMs = 6500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(src.url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': UA,
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
      },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    if (!xml || (!xml.includes('<item') && !xml.includes('<entry'))) return [];
    return parseFeed(xml, src.name).slice(0, 8);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCryptoCompare(timeoutMs = 6500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch('https://min-api.cryptocompare.com/data/v2/news/?lang=EN&sorting=latest', {
      signal: ctrl.signal,
      headers: { 'User-Agent': UA },
    });
    if (!res.ok) return [];
    const json = await res.json();
    const rows = Array.isArray(json?.Data) ? json.Data : [];
    return rows.slice(0, 10).map((r) => ({
      source: String(r?.source_info?.name || r?.source || 'CryptoCompare'),
      title: String(r?.title || '').trim(),
      summary: String(r?.body || '').slice(0, 220).trim(),
      url: r?.url || undefined,
      time: r?.published_on ? r.published_on * 1000 : Date.now(),
      forceTag: 'Kripto',
    })).filter((x) => x.title);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

let cache = { at: 0, items: [] };
const CACHE_TTL = 120_000;

export async function fetchServerNews(force = false) {
  if (!force && cache.items.length > 0 && Date.now() - cache.at < CACHE_TTL) {
    return cache.items;
  }

  const results = await Promise.allSettled([
    ...SOURCES.map((s) => fetchOneSource(s)),
    fetchCryptoCompare(),
  ]);

  const raw = [];
  for (const r of results) {
    if (r.status === 'fulfilled') raw.push(...r.value);
  }

  const seen = new Set();
  const unique = [];
  for (const item of raw) {
    const key = item.title.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
  }

  unique.sort((a, b) => b.time - a.time);
  const sliced = unique.slice(0, 50);
  if (sliced.length > 0) cache = { at: Date.now(), items: sliced };
  return sliced;
}

export default async function handler(req, res) {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const force = url.searchParams.get('refresh') === '1';
    const items = await fetchServerNews(force);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
    res.end(JSON.stringify({ items, count: items.length, fetchedAt: Date.now() }));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ items: [], error: String(err) }));
  }
}
