export type AssetClass = 'kripto' | 'forex' | 'hisse' | 'emtia' | 'endeks';
export type Exchange = 'binance' | 'us' | 'bist' | 'fx' | 'commodity'
  | 'xetra' | 'euronext' | 'lse' | 'tse' | 'six' | 'hkex' | 'krx'
  | 'nse' | 'tsx' | 'asx' | 'b3' | 'omx';
export type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1D';

export interface Candle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface SymbolDef {
  symbol: string;      // örn BTC/USDT
  name: string;        // örn Bitcoin
  asset: AssetClass;
  basePrice: number;   // sentetik üretim ve "en ucuz" sıralaması için referans fiyat
  volatility: number;  // mum başına tipik % volatilite (örn 0.012 = %1.2)
  drift: number;       // mum başına trend eğilimi
  binance?: string;    // Binance sembolü varsa canlı veri denenir
  yahoo?: string;      // Yahoo Finance ticker'ı (anahtarsız v8 chart endpoint)
  exchange: Exchange;  // piyasa saati ve kapalılık durumu için
  currency: string;
}

export interface IndicatorSnapshot {
  sma20: number | null;
  sma50: number | null;
  ema20: number | null;
  ema50: number | null;
  ema200: number | null;
  rsi: number | null;
  macd: number | null;
  macdSignal: number | null;
  macdHist: number | null;
  bollingerUpper: number | null;
  bollingerLower: number | null;
  bollingerMid: number | null;
  stochasticK: number | null;
  stochasticD: number | null;
  atr: number | null;
  atrPct: number | null;
  vwap: number | null;
  ichimokuTenkan: number | null;
  ichimokuKijun: number | null;
  ichimokuSenkouA: number | null;
  ichimokuSenkouB: number | null;
  ichimokuChikou: number | null;
  sar: number | null;
  obv: number | null;
  obvTrend: number | null;
  cci: number | null;
  williamsR: number | null;
  roc: number | null;
  momentum: number | null;
  adx: number | null;
  mfi: number | null;
  donchianUpper: number | null;
  donchianLower: number | null;
  keltnerUpper: number | null;
  keltnerLower: number | null;
  volumeMA: number | null;
  volumeRatio: number | null;
  support: number | null;
  resistance: number | null;
  changePct: number | null;
}

export type SignalAction = 'GÜÇLÜ AL' | 'AL' | 'BEKLE' | 'SAT' | 'GÜÇLÜ SAT';

export interface SignalResult {
  action: SignalAction;
  score: number;        // -100 .. +100
  confidence: number;   // 0..100
  price: number;
  stopLoss: number;
  takeProfit: number;
  riskReward: number;
  votes: { name: string; vote: number; weight: number; detail: string }[];
  bullVotes: number;
  bearVotes: number;
  neutralVotes: number;
  trend: 'Yükseliş' | 'Düşüş' | 'Yatay';
  volatilityRegime: 'Düşük' | 'Normal' | 'Yüksek';
  summary: string;
}

export interface AIReport {
  score: number; // 0..100
  verdict: string;
  riskLevel: 'Düşük' | 'Orta' | 'Yüksek' | 'Çok Yüksek';
  trendText: string;
  momentumText: string;
  volatilityText: string;
  levelsText: string;
  planText: string;
  pros: string[];
  cons: string[];
  summary: string;
  suggestedAction: string;
}
