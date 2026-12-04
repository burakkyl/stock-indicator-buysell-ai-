export interface PortfolioPosition {
  id: string;
  symbol: string;
  currency: string;
  side: 'LONG' | 'SHORT';
  qty: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  createdAt: number;
}

const LS_PORTFOLIO = 'stockai-portfolio-v1';

export function loadPortfolio(): PortfolioPosition[] {
  try {
    const raw = localStorage.getItem(LS_PORTFOLIO);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePortfolio(items: PortfolioPosition[]) {
  try {
    localStorage.setItem(LS_PORTFOLIO, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function calcPositionSizing(balance: number, riskPct: number, entry: number, stopLoss: number, takeProfit: number) {
  const safeBalance = Math.max(0, balance);
  const safeRiskPct = Math.max(0.1, Math.min(25, riskPct));
  const riskAmount = safeBalance * (safeRiskPct / 100);
  const stopDist = Math.abs(entry - stopLoss);
  const rewardDist = Math.abs(takeProfit - entry);

  if (stopDist <= 0 || entry <= 0) {
    return { riskAmount, qty: 0, positionValue: 0, potentialProfit: 0, rr: 0 };
  }

  const rawQty = riskAmount / stopDist;
  const qty = entry >= 100 ? Math.floor(rawQty * 100) / 100 : Math.floor(rawQty * 1000) / 1000;
  const positionValue = qty * entry;
  const potentialProfit = qty * rewardDist;
  const rr = stopDist > 0 ? rewardDist / stopDist : 0;
  return { riskAmount, qty, positionValue, potentialProfit, rr };
}
