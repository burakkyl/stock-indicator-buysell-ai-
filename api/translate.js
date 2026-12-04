/**
 * Server-side multi-language batch translator (Vercel Serverless + Vite Dev middleware).
 * Supports all 77+ Google Play Store languages without exposing CORS or requiring an API key.
 */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const cache = new Map();
const MAX_CACHE = 8000;

function setCache(key, val) {
  if (cache.size >= MAX_CACHE) {
    const first = cache.keys().next().value;
    cache.delete(first);
  }
  cache.set(key, val);
}

async function translateOne(text, target, timeoutMs = 4500) {
  const clean = typeof text === 'string' ? text.trim() : '';
  if (!clean) return text;
  const cacheKey = `${target}::${clean}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': UA, Accept: 'application/json,text/plain,*/*' },
    });
    if (!res.ok) return text;
    const json = await res.json();
    if (!Array.isArray(json) || !Array.isArray(json[0])) return text;
    const translated = json[0].map((part) => (Array.isArray(part) ? part[0] || '' : '')).join('').trim();
    if (translated) {
      setCache(cacheKey, translated);
      return translated;
    }
    return text;
  } catch {
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function translateBatch(texts, target) {
  const list = Array.isArray(texts) ? texts.slice(0, 120) : [];
  if (!target || list.length === 0) return list;
  const out = new Array(list.length);
  const concurrency = 10;
  let idx = 0;

  async function worker() {
    while (idx < list.length) {
      const i = idx++;
      out[i] = await translateOne(String(list[i] ?? ''), target);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, list.length) }, () => worker()));
  return out;
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    if (req.body && typeof req.body === 'object') {
      resolve(req.body);
      return;
    }
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 512_000) raw = raw.slice(0, 512_000);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); } catch { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

export default async function handler(req, res) {
  try {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (req.method === 'GET') {
      const url = new URL(req.url || '/', 'http://localhost');
      const target = url.searchParams.get('target') || 'en';
      const text = url.searchParams.get('text') || '';
      const translated = text ? await translateOne(text, target) : '';
      res.statusCode = 200;
      res.end(JSON.stringify({ target, translated }));
      return;
    }

    const body = await readJsonBody(req);
    const target = typeof body.target === 'string' ? body.target.trim() : 'en';
    const texts = Array.isArray(body.texts) ? body.texts : [];
    const translations = await translateBatch(texts, target);

    res.statusCode = 200;
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ target, translations }));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ translations: [], error: String(err) }));
  }
}
