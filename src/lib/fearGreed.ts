/**
 * StockAI Piyasa Güveni — Korku / Güven endeksi (0-100).
 *
 * Üçüncü taraf veri kaynağı YOK. Tüm girdiler uygulama içinde taranan,
 * canlı/simüle mum verilerinden hesaplanır. Formül şeffaftır:
 *
 *   Piyasa Güveni = 0,35 × (EMA50'nin üzerindeki sembol oranı)
 *                 + 0,25 × ortalama RSI
 *                 + 0,25 × ortalama % değişim yönü
 *                 + 0,15 × ortalama AI skoru yönü
 *
 * Aralıklar: 0–20 Aşırı Korku · 20–40 Korku · 40–60 Nötr · 60–80 Güven · 80–100 Aşırı Güven
 */

export interface BreadthRow {
  symbol: string;
  asset: string;
  closeAboveEMA50: boolean;
  rsi: number | null;
  changePct: number | null;
  score: number;
}

export interface FearGreedComponents {
  breadth: number; // 0-100: EMA50'nin üzerindeki oran
  rsi: number;     // 0-100: ortalama RSI
  direction: number; // 0-100: ortalama % değişim yönü (50 = nötr)
  trend: number;   // 0-100: ortalama AI skoru yönü (50 = nötr)
}

export interface FearGreedResult {
  value: number;      // 0-100
  label: string;      // Aşırı Korku / Korku / Nötr / Güven / Aşırı Güven
  color: string;
  components: FearGreedComponents;
  counts: { n: number; aboveEMA50: number };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(100, v));
}

export function computeMarketConfidence(rows: BreadthRow[]): FearGreedResult | null {
  if (!rows.length) return null;
  const n = rows.length;
  const aboveEMA50 = rows.filter((r) => r.closeAboveEMA50).length;
  const breadth = (aboveEMA50 / n) * 100;

  const rsiVals = rows.filter((r) => r.rsi !== null).map((r) => r.rsi!);
  const avgRsi = rsiVals.length ? rsiVals.reduce((a, b) => a + b, 0) / rsiVals.length : 50;

  const chgVals = rows.filter((r) => r.changePct !== null).map((r) => r.changePct!);
  const avgChange = chgVals.length ? chgVals.reduce((a, b) => a + b, 0) / chgVals.length : 0;
  // Her %1 ortalama hareket = 3 puan; 50 = nötr (yatay)
  const direction = clamp01(50 + avgChange * 3);

  const avgScore = rows.reduce((a, r) => a + r.score, 0) / n;
  // Skor -100..+100 → 0..100, 50 = nötr
  const trend = clamp01(50 + avgScore / 2);

  const value = Math.round(0.35 * breadth + 0.25 * avgRsi + 0.25 * direction + 0.15 * trend);

  let label = 'Nötr';
  let color = '#94a3b8';
  if (value >= 80) { label = 'Aşırı Güven'; color = '#0f7a4d'; }
  else if (value >= 60) { label = 'Güven'; color = '#3ec98f'; }
  else if (value >= 40) { label = 'Nötr'; color = '#94a3b8'; }
  else if (value >= 20) { label = 'Korku'; color = '#d98f4e'; }
  else { label = 'Aşırı Korku'; color = '#b4233a'; }

  return {
    value, label, color,
    components: { breadth: Math.round(breadth), rsi: Math.round(avgRsi), direction: Math.round(direction), trend: Math.round(trend) },
    counts: { n, aboveEMA50 },
  };
}

export function confidenceFormula(): string[] {
  return [
    'Piyasa Güveni = %35 × (EMA50\'nin üzerinde olan sembol oranı) + %25 × ortalama RSI + %25 × ortalama % değişim yönü + %15 × ortalama AI skoru yönü.',
    'Aralıklar: 0–20 Aşırı Korku · 20–40 Korku · 40–60 Nötr · 60–80 Güven · 80–100 Aşırı Güven.',
    'Veri: şu an açık piyasalardaki taranan semboller (Binance + Yahoo; simüle veri dahil). Üçüncü taraf veri kaynağı yok — bu endeks StockAI\'e aittir.',
  ];
}
