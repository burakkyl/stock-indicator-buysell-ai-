export type AlertKind = 'priceAbove' | 'priceBelow' | 'rsiBelow' | 'rsiAbove' | 'strongBuy' | 'strongSell';

export interface PriceAlert {
  id: string;
  symbol: string;
  kind: AlertKind;
  targetValue?: number;
  active: boolean;
  createdAt: number;
  triggeredAt?: number;
  triggeredPrice?: number;
}

export const ALERT_KIND_LABEL: Record<AlertKind, string> = {
  priceAbove: 'Fiyat Üzerine Çıkarsa',
  priceBelow: 'Fiyat Altına İnerse',
  rsiBelow: 'RSI Altına İnerse (< 30)',
  rsiAbove: 'RSI Üzerine Çıkarsa (> 70)',
  strongBuy: 'Sinyal GÜÇLÜ AL Olursa',
  strongSell: 'Sinyal GÜÇLÜ SAT Olursa',
};

const LS_ALERTS = 'stockai-alerts-v1';

export function loadAlerts(): PriceAlert[] {
  try {
    const raw = localStorage.getItem(LS_ALERTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAlerts(alerts: PriceAlert[]) {
  try {
    localStorage.setItem(LS_ALERTS, JSON.stringify(alerts));
  } catch {
    // ignore storage errors
  }
}

export interface AlertEvalInput {
  symbol: string;
  price: number;
  rsi: number | null;
  action: string;
}

export function evaluateAlerts(
  rows: AlertEvalInput[],
  alerts: PriceAlert[]
): { updated: PriceAlert[]; newlyTriggered: PriceAlert[] } {
  if (!alerts.length || !rows.length) return { updated: alerts, newlyTriggered: [] };
  const map = new Map(rows.map((r) => [r.symbol, r]));
  const newlyTriggered: PriceAlert[] = [];
  const now = Date.now();

  const updated = alerts.map((a) => {
    if (!a.active) return a;
    const row = map.get(a.symbol);
    if (!row) return a;

    let hit = false;
    if (a.kind === 'priceAbove' && a.targetValue !== undefined && row.price >= a.targetValue) hit = true;
    else if (a.kind === 'priceBelow' && a.targetValue !== undefined && row.price <= a.targetValue) hit = true;
    else if (a.kind === 'rsiBelow' && row.rsi !== null && row.rsi <= (a.targetValue ?? 30)) hit = true;
    else if (a.kind === 'rsiAbove' && row.rsi !== null && row.rsi >= (a.targetValue ?? 70)) hit = true;
    else if (a.kind === 'strongBuy' && row.action === 'GÜÇLÜ AL') hit = true;
    else if (a.kind === 'strongSell' && row.action === 'GÜÇLÜ SAT') hit = true;

    if (!hit) return a;
    const triggered: PriceAlert = { ...a, active: false, triggeredAt: now, triggeredPrice: row.price };
    newlyTriggered.push(triggered);
    return triggered;
  });

  return { updated, newlyTriggered };
}

export function notifyBrowserAlert(alert: PriceAlert) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const label = ALERT_KIND_LABEL[alert.kind];
    const target = alert.targetValue !== undefined ? ` (${alert.targetValue})` : '';
    new Notification(`StockAI Alarm: ${alert.symbol}`, {
      body: `${label}${target} tetiklendi — Fiyat: ${alert.triggeredPrice ?? ''}`,
    });
  } catch {
    // ignore notification errors
  }
}
