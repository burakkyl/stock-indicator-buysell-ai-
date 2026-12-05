/**
 * Server-side Yahoo Finance proxy (Vercel Serverless + Vite Dev middleware).
 * Tarayıcı CORS kısıtı olmadan hisse/forex/emtia/endeks OHLCV ve temel analiz verilerini çeker.
 */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const chartCache = new Map();
const fundCache = new Map();
const CHART_TTL = 60_000;
const FUND_TTL = 300_000;

async function fetchWithTimeout(url, timeoutMs = 9500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': UA,
        Accept: 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchYahooChart(symbol, range = '1mo', interval = '60m') {
  const key = `${symbol}:${range}:${interval}`;
  const hit = chartCache.get(key);
  if (hit && Date.now() - hit.at < CHART_TTL) return hit.data;

  for (const host of ['query1.finance.yahoo.com', 'query2.finance.yahoo.com']) {
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(symbol)}?range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}&events=history&includePrePost=false`;
      const res = await fetchWithTimeout(url, 6000);
      if (!res.ok) continue;
      const json = await res.json();
      if (json?.chart?.result?.[0]?.timestamp?.length) {
        chartCache.set(key, { at: Date.now(), data: json });
        if (chartCache.size > 400) {
          const oldest = chartCache.keys().next().value;
          chartCache.delete(oldest);
        }
        return json;
      }
    } catch {
      // try next host
    }
  }
  return null;
}

const num = (v) => (v && typeof v === 'object' && typeof v.raw === 'number' ? v.raw : typeof v === 'number' && Number.isFinite(v) ? v : null);

export async function fetchYahooFundamentals(symbol) {
  const hit = fundCache.get(symbol);
  if (hit && Date.now() - hit.at < FUND_TTL) return hit.data;

  for (const host of ['query1.finance.yahoo.com', 'query2.finance.yahoo.com']) {
    try {
      const modules = 'summaryDetail,defaultKeyStatistics,financialData,calendarEvents,price';
      const url = `https://${host}/v10/finance/quoteSummary/${encodeURIComponent(symbol)}?modules=${modules}`;
      const res = await fetchWithTimeout(url, 6000);
      if (!res.ok) continue;
      const json = await res.json();
      const r = json?.quoteSummary?.result?.[0];
      if (!r) continue;

      const sd = r.summaryDetail || {};
      const ks = r.defaultKeyStatistics || {};
      const fd = r.financialData || {};
      const ce = r.calendarEvents || {};
      const pr = r.price || {};

      const earningsArr = Array.isArray(ce?.earnings?.earningsDate) ? ce.earnings.earningsDate : [];
      const nextEarnings = earningsArr[0]?.fmt || null;

      const data = {
        symbol,
        source: 'canlı',
        pe: num(sd.trailingPE),
        forwardPe: num(sd.forwardPE) ?? num(ks.forwardPE),
        pb: num(ks.priceToBook),
        marketCap: num(pr.marketCap) ?? num(sd.marketCap),
        currency: pr.currency || sd.currency || null,
        dividendYield: num(sd.dividendYield),
        week52High: num(sd.fiftyTwoWeekHigh),
        week52Low: num(sd.fiftyTwoWeekLow),
        targetPrice: num(fd.targetMeanPrice),
        recommendation: fd.recommendationKey || null,
        revenueGrowth: num(fd.revenueGrowth),
        profitMargins: num(fd.profitMargins),
        roe: num(fd.returnOnEquity),
        nextEarnings,
      };
      fundCache.set(symbol, { at: Date.now(), data });
      if (fundCache.size > 200) {
        const oldest = fundCache.keys().next().value;
        fundCache.delete(oldest);
      }
      return data;
    } catch {
      // try next host
    }
  }
  return null;
}

export default async function handler(req, res) {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const symbol = url.searchParams.get('symbol')?.trim();
    const mode = url.searchParams.get('mode') || 'chart';

    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    if (!symbol) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Missing symbol parameter' }));
      return;
    }

    if (mode === 'fundamentals') {
      const data = await fetchYahooFundamentals(symbol);
      if (!data) {
        res.statusCode = 200;
        res.setHeader('Cache-Control', 's-maxage=60');
        res.end(JSON.stringify({ fundamentals: null }));
        return;
      }
      res.statusCode = 200;
      res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
      res.end(JSON.stringify({ fundamentals: data }));
      return;
    }

    const range = url.searchParams.get('range') || '1mo';
    const interval = url.searchParams.get('interval') || '60m';
    const data = await fetchYahooChart(symbol, range, interval);
    if (!data) {
      res.statusCode = 200;
      res.setHeader('Cache-Control', 's-maxage=30');
      res.end(JSON.stringify({ chart: null }));
      return;
    }

    res.statusCode = 200;
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');
    res.end(JSON.stringify(data));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: String(err) }));
  }
}
