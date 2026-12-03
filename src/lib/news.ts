import type { SymbolDef, SignalResult, Timeframe, AssetClass } from './types';
import { SYMBOLS } from './data';

/**
 * Haber motoru — iki kaynak:
 * 1) AI Piyasa Bülteni: taranan canlı/simüle veriden masabaşı
 *    bülteni üretilir — yükseliş/düşüş liderleri, hacim patlamaları,
 *    aşırı alım-satım, ADX trend taramaları, güçlü sinyaller.
 * 2) Canlı manşetler: CryptoCompare kamu API'si üzerinden kripto haberi
 *    (anahtar gerekmez; CORS açık). Ulaşılamazsa bülten devrede kalır.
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
  const push = (tag: NewsTag, title: string, summary: string, sentiment: NewsSentiment, symbols: string[], weight: number) =>
    items.push({ id: `brief-${items.length}`, source: 'StockAI Bülten', tag, title, summary, sentiment, symbols, weight, time: now() });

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

  // 3) Hacim patlamaları (yönü ne olursa olsun para akışı)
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

  // Sembol başına en fazla 2 bülten kalemi — çeşitlilik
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

/* ============ Canlı manşetler (CryptoCompare, anahtarsız) ============ */

const POSITIVE = ['surge', 'jump', 'rally', 'breakout', 'soar', 'gain', 'record', 'beat', 'upgrade', 'bullish', 'approval', 'partnership', 'adoption', 'outperform', 'tops', 'hits high'];
const NEGATIVE = ['plunge', 'crash', 'slump', 'fall', 'tumble', 'miss', 'downgrade', 'bearish', 'sell-off', 'selloff', 'hack', 'exploit', 'lawsuit', 'sec rejects', 'liquidation', 'outflow', 'underperform'];

export function sentimentOf(text: string): NewsSentiment {
  const t = text.toLowerCase();
  let pos = 0, neg = 0;
  for (const w of POSITIVE) if (t.includes(w)) pos++;
  for (const w of NEGATIVE) if (t.includes(w)) neg++;
  if (pos > neg) return 'positive';
  if (neg > pos) return 'negative';
  return 'neutral';
}

export interface LiveHeadline extends NewsItem { url?: string }

export async function fetchLiveHeadlines(timeoutMs = 6000): Promise<LiveHeadline[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch('https://min-api.cryptocompare.com/data/v2/news/?lang=EN&sorting=latest', { signal: ctrl.signal });
    if (!res.ok) return [];
    const json: any = await res.json();
    const rows: any[] = Array.isArray(json?.Data) ? json.Data : [];
    const tickerPool = SYMBOLS.filter((s) => s.asset === 'kripto' || s.asset === 'hisse');
    return rows.slice(0, 14).map((r, i) => {
      const title: string = r?.title ?? '';
      const body: string = r?.body ?? '';
      const hay = `${title} ${body}`.toUpperCase();
      const matched = tickerPool.filter((s) => hay.includes(s.symbol.split('/')[0])).map((s) => s.symbol).slice(0, 3);
      return {
        id: `live-${r?.id ?? i}`,
        source: (r?.source_info?.name || r?.source || 'Kripto Basını') as string,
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

export function formatRelativeTime(unixMs: number): string {
  const diff = Date.now() - unixMs;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'şimdi';
  if (min < 60) return `${min} dk önce`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} sa önce`;
  const day = Math.floor(hr / 24);
  return `${day} g önce`;
}
