import type { Candle, SymbolDef, Timeframe } from './types';

/**
 * Veri katmanı:
 * 1) Kripto için Binance canlı klines API'si denenir (CORS açık).
 * 2) Başarısız olursa (offline / CORS / API yok) tohumlu sentetik
 *    üretim devreye girer — uygulama her zaman çalışır.
 * Sentetik üretim: geometrik Brownian hareketi + rejim değişimi +
 * gün içi sezonsallık; sembol başına deterministik (aynı sembol
 * aynı grafiği verir, backtest hissi korunur).
 */

export const TIMEFRAMES: { id: Timeframe; label: string; seconds: number; binance: string }[] = [
  { id: '1m', label: '1dk', seconds: 60, binance: '1m' },
  { id: '5m', label: '5dk', seconds: 300, binance: '5m' },
  { id: '15m', label: '15dk', seconds: 900, binance: '15m' },
  { id: '1h', label: '1sa', seconds: 3600, binance: '1h' },
  { id: '4h', label: '4sa', seconds: 14400, binance: '4h' },
  { id: '1D', label: '1gün', seconds: 86400, binance: '1d' },
];

export const SYMBOLS: SymbolDef[] = [
  // Kripto (Binance canlı)
  { symbol: 'BTC/USDT', name: 'Bitcoin', asset: 'kripto', basePrice: 97400, volatility: 0.011, drift: 0.0004, binance: 'BTCUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'ETH/USDT', name: 'Ethereum', asset: 'kripto', basePrice: 3420, volatility: 0.014, drift: 0.0004, binance: 'ETHUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'SOL/USDT', name: 'Solana', asset: 'kripto', basePrice: 214, volatility: 0.02, drift: 0.0005, binance: 'SOLUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'XRP/USDT', name: 'Ripple', asset: 'kripto', basePrice: 2.38, volatility: 0.022, drift: 0.0003, binance: 'XRPUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'DOGE/USDT', name: 'Dogecoin', asset: 'kripto', basePrice: 0.32, volatility: 0.026, drift: 0.0002, binance: 'DOGEUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'ADA/USDT', name: 'Cardano', asset: 'kripto', basePrice: 0.98, volatility: 0.02, drift: 0.0003, binance: 'ADAUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'AVAX/USDT', name: 'Avalanche', asset: 'kripto', basePrice: 38.5, volatility: 0.022, drift: 0.0003, binance: 'AVAXUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'LINK/USDT', name: 'Chainlink', asset: 'kripto', basePrice: 22.4, volatility: 0.02, drift: 0.0003, binance: 'LINKUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'BNB/USDT', name: 'BNB', asset: 'kripto', basePrice: 665, volatility: 0.015, drift: 0.0003, binance: 'BNBUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'TON/USDT', name: 'Toncoin', asset: 'kripto', basePrice: 5.8, volatility: 0.024, drift: 0.0003, binance: 'TONUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'DOT/USDT', name: 'Polkadot', asset: 'kripto', basePrice: 8.2, volatility: 0.022, drift: 0.0002, binance: 'DOTUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'SUI/USDT', name: 'Sui', asset: 'kripto', basePrice: 3.65, volatility: 0.028, drift: 0.0004, binance: 'SUIUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'NEAR/USDT', name: 'NEAR Protocol', asset: 'kripto', basePrice: 6.4, volatility: 0.024, drift: 0.0003, binance: 'NEARUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'UNI/USDT', name: 'Uniswap', asset: 'kripto', basePrice: 14.2, volatility: 0.023, drift: 0.0002, binance: 'UNIUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'LTC/USDT', name: 'Litecoin', asset: 'kripto', basePrice: 108, volatility: 0.018, drift: 0.0002, binance: 'LTCUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'ARB/USDT', name: 'Arbitrum', asset: 'kripto', basePrice: 0.96, volatility: 0.026, drift: 0.0002, binance: 'ARBUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'OP/USDT', name: 'Optimism', asset: 'kripto', basePrice: 2.15, volatility: 0.025, drift: 0.0002, binance: 'OPUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'APT/USDT', name: 'Aptos', asset: 'kripto', basePrice: 12.1, volatility: 0.025, drift: 0.0003, binance: 'APTUSDT', exchange: 'binance', currency: 'USDT' },
  // Forex + emtia
  { symbol: 'EUR/USD', name: 'Euro / Dolar', asset: 'forex', basePrice: 1.058, volatility: 0.0016, drift: 0.00002, yahoo: 'EURUSD=X', exchange: 'fx', currency: 'USD' },
  { symbol: 'GBP/USD', name: 'Sterlin / Dolar', asset: 'forex', basePrice: 1.267, volatility: 0.0018, drift: 0.00002, yahoo: 'GBPUSD=X', exchange: 'fx', currency: 'USD' },
  { symbol: 'USD/TRY', name: 'Dolar / TL', asset: 'forex', basePrice: 34.6, volatility: 0.0022, drift: 0.00008, yahoo: 'USDTRY=X', exchange: 'fx', currency: 'TRY' },
  { symbol: 'EUR/TRY', name: 'Euro / TL', asset: 'forex', basePrice: 36.6, volatility: 0.0022, drift: 0.00008, yahoo: 'EURTRY=X', exchange: 'fx', currency: 'TRY' },
  { symbol: 'USD/JPY', name: 'Dolar / Yen', asset: 'forex', basePrice: 154.2, volatility: 0.002, drift: 0.00002, yahoo: 'USDJPY=X', exchange: 'fx', currency: 'JPY' },
  { symbol: 'EUR/JPY', name: 'Euro / Yen', asset: 'forex', basePrice: 163.0, volatility: 0.0018, drift: 0.00002, yahoo: 'EURJPY=X', exchange: 'fx', currency: 'JPY' },
  { symbol: 'GBP/JPY', name: 'Sterlin / Yen', asset: 'forex', basePrice: 194.6, volatility: 0.0021, drift: 0.00002, yahoo: 'GBPJPY=X', exchange: 'fx', currency: 'JPY' },
  { symbol: 'AUD/USD', name: 'Avustralya Doları / Dolar', asset: 'forex', basePrice: 0.642, volatility: 0.002, drift: 0.00001, yahoo: 'AUDUSD=X', exchange: 'fx', currency: 'USD' },
  { symbol: 'USD/CHF', name: 'Dolar / İsvicre Frangı', asset: 'forex', basePrice: 0.882, volatility: 0.0017, drift: -0.00001, yahoo: 'USDCHF=X', exchange: 'fx', currency: 'CHF' },
  { symbol: 'EUR/GBP', name: 'Euro / Sterlin', asset: 'forex', basePrice: 0.834, volatility: 0.0015, drift: 0.00001, yahoo: 'EURGBP=X', exchange: 'fx', currency: 'GBP' },
  { symbol: 'USD/CAD', name: 'Dolar / Kanada Doları', asset: 'forex', basePrice: 1.358, volatility: 0.0018, drift: 0.00001, yahoo: 'USDCAD=X', exchange: 'fx', currency: 'CAD' },
  { symbol: 'EUR/AUD', name: 'Euro / Avustralya Doları', asset: 'forex', basePrice: 1.652, volatility: 0.0019, drift: 0.00001, yahoo: 'EURAUD=X', exchange: 'fx', currency: 'AUD' },
  { symbol: 'GBP/TRY', name: 'Sterlin / TL', asset: 'forex', basePrice: 44.3, volatility: 0.0025, drift: 0.00008, yahoo: 'GBPTRY=X', exchange: 'fx', currency: 'TRY' },
  { symbol: 'NZD/USD', name: 'Yeni Zelanda Doları / Dolar', asset: 'forex', basePrice: 0.588, volatility: 0.0021, drift: 0.00001, yahoo: 'NZDUSD=X', exchange: 'fx', currency: 'USD' },
  { symbol: 'AUD/JPY', name: 'Avustralya Doları / Yen', asset: 'forex', basePrice: 99.1, volatility: 0.0024, drift: 0.00002, yahoo: 'AUDJPY=X', exchange: 'fx', currency: 'JPY' },
  { symbol: 'CAD/JPY', name: 'Kanada Doları / Yen', asset: 'forex', basePrice: 110.2, volatility: 0.0022, drift: 0.00002, yahoo: 'CADJPY=X', exchange: 'fx', currency: 'JPY' },
  { symbol: 'CHF/JPY', name: 'İsviçre Frangı / Yen', asset: 'forex', basePrice: 174.5, volatility: 0.002, drift: 0.00002, yahoo: 'CHFJPY=X', exchange: 'fx', currency: 'JPY' },
  { symbol: 'EUR/CHF', name: 'Euro / İsviçre Frangı', asset: 'forex', basePrice: 0.931, volatility: 0.0014, drift: 0.0, yahoo: 'EURCHF=X', exchange: 'fx', currency: 'CHF' },
  { symbol: 'USD/CNH', name: 'Dolar / Yuan (Offshore)', asset: 'forex', basePrice: 7.26, volatility: 0.0015, drift: 0.00001, yahoo: 'CNH=X', exchange: 'fx', currency: 'CNH' },
  { symbol: 'USD/INR', name: 'Dolar / Hindistan Rupisi', asset: 'forex', basePrice: 84.7, volatility: 0.0012, drift: 0.00002, yahoo: 'INR=X', exchange: 'fx', currency: 'INR' },
  { symbol: 'XAU/USD', name: 'Altın (Ons)', asset: 'emtia', basePrice: 2645, volatility: 0.004, drift: 0.0001, yahoo: 'GC=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'XAG/USD', name: 'Gümüş (Ons)', asset: 'emtia', basePrice: 30.8, volatility: 0.007, drift: 0.0001, yahoo: 'SI=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'BRENT', name: 'Brent Petrol', asset: 'emtia', basePrice: 72.4, volatility: 0.008, drift: 0.00005, yahoo: 'BZ=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'CL/USD', name: 'WTI Ham Petrol', asset: 'emtia', basePrice: 69.1, volatility: 0.009, drift: 0.00004, yahoo: 'CL=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'NG/USD', name: 'Doğalgaz', asset: 'emtia', basePrice: 3.1, volatility: 0.018, drift: 0.00002, yahoo: 'NG=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'HG/USD', name: 'Bakır (Libre)', asset: 'emtia', basePrice: 4.15, volatility: 0.009, drift: 0.00005, yahoo: 'HG=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'PL/USD', name: 'Platin (Ons)', asset: 'emtia', basePrice: 948, volatility: 0.008, drift: 0.00004, yahoo: 'PL=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'PA/USD', name: 'Paladyum (Ons)', asset: 'emtia', basePrice: 985, volatility: 0.012, drift: 0.00003, yahoo: 'PA=F', exchange: 'commodity', currency: 'USD' },
  // Dünya endeksleri (Yahoo anahtarsız)
  { symbol: 'SPX', name: 'S&P 500 · ABD', asset: 'endeks', basePrice: 5970, volatility: 0.005, drift: 0.00012, yahoo: '^GSPC', exchange: 'us', currency: 'USD' },
  { symbol: 'IXIC', name: 'Nasdaq Bileşik · ABD', asset: 'endeks', basePrice: 19280, volatility: 0.007, drift: 0.00015, yahoo: '^IXIC', exchange: 'us', currency: 'USD' },
  { symbol: 'DJI', name: 'Dow Jones 30 · ABD', asset: 'endeks', basePrice: 44100, volatility: 0.005, drift: 0.0001, yahoo: '^DJI', exchange: 'us', currency: 'USD' },
  { symbol: 'XU100', name: 'BIST 100 · Türkiye', asset: 'endeks', basePrice: 9850, volatility: 0.011, drift: 0.00015, yahoo: 'XU100.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'DAX', name: 'DAX 40 · Almanya', asset: 'endeks', basePrice: 21400, volatility: 0.006, drift: 0.00012, yahoo: '^GDAXI', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'CAC40', name: 'CAC 40 · Fransa', asset: 'endeks', basePrice: 7420, volatility: 0.006, drift: 0.00009, yahoo: '^FCHI', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'FTSE100', name: 'FTSE 100 · İngiltere', asset: 'endeks', basePrice: 8260, volatility: 0.005, drift: 0.00005, yahoo: '^FTSE', exchange: 'lse', currency: 'GBP' },
  { symbol: 'STOXX50E', name: 'Euro Stoxx 50 · Avrupa', asset: 'endeks', basePrice: 4890, volatility: 0.006, drift: 0.0001, yahoo: '^STOXX50E', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'SMI', name: 'SMI 20 · İsviçre', asset: 'endeks', basePrice: 11850, volatility: 0.005, drift: 0.00008, yahoo: '^SSMI', exchange: 'six', currency: 'CHF' },
  { symbol: 'N225', name: 'Nikkei 225 · Japonya', asset: 'endeks', basePrice: 39280, volatility: 0.009, drift: 0.0001, yahoo: '^N225', exchange: 'tse', currency: 'JPY' },
  { symbol: 'HSI', name: 'Hang Seng · Hong Kong', asset: 'endeks', basePrice: 19850, volatility: 0.011, drift: 0.00006, yahoo: '^HSI', exchange: 'hkex', currency: 'HKD' },
  { symbol: 'KOSPI', name: 'KOSPI · Güney Kore', asset: 'endeks', basePrice: 2480, volatility: 0.009, drift: 0.00006, yahoo: '^KS11', exchange: 'krx', currency: 'KRW' },
  { symbol: 'RUT', name: 'Russell 2000 · ABD', asset: 'endeks', basePrice: 2410, volatility: 0.008, drift: 0.0001, yahoo: '^RUT', exchange: 'us', currency: 'USD' },
  { symbol: 'MDAX', name: 'MDAX · Almanya Orta Ölçek', asset: 'endeks', basePrice: 26450, volatility: 0.007, drift: 0.00008, yahoo: '^MDAXI', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'FTSEMIB', name: 'FTSE MIB · İtalya', asset: 'endeks', basePrice: 34200, volatility: 0.007, drift: 0.00009, yahoo: 'FTSEMIB.MI', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'IBEX35', name: 'IBEX 35 · İspanya', asset: 'endeks', basePrice: 11880, volatility: 0.007, drift: 0.00009, yahoo: '^IBEX', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'NIFTY50', name: 'Nifty 50 · Hindistan', asset: 'endeks', basePrice: 24650, volatility: 0.008, drift: 0.00012, yahoo: '^NSEI', exchange: 'nse', currency: 'INR' },
  { symbol: 'TSX', name: 'S&P/TSX · Kanada', asset: 'endeks', basePrice: 25620, volatility: 0.006, drift: 0.00008, yahoo: '^GSPTSE', exchange: 'tsx', currency: 'CAD' },
  { symbol: 'ASX200', name: 'ASX 200 · Avustralya', asset: 'endeks', basePrice: 8420, volatility: 0.006, drift: 0.00007, yahoo: '^AXJO', exchange: 'asx', currency: 'AUD' },
  { symbol: 'BVSP', name: 'Bovespa · Brezilya', asset: 'endeks', basePrice: 126500, volatility: 0.01, drift: 0.00006, yahoo: '^BVSP', exchange: 'b3', currency: 'BRL' },
  { symbol: 'OMXS30', name: 'OMX Stockholm 30 · İsveç', asset: 'endeks', basePrice: 2580, volatility: 0.007, drift: 0.00008, yahoo: '^OMX', exchange: 'omx', currency: 'SEK' },
  // ABD hisseleri (Mega-cap + büyüme / teknoloji / sanayi / finans)
  { symbol: 'AAPL', name: 'Apple', asset: 'hisse', basePrice: 232, volatility: 0.008, drift: 0.00015, yahoo: 'AAPL', exchange: 'us', currency: 'USD' },
  { symbol: 'MSFT', name: 'Microsoft', asset: 'hisse', basePrice: 428, volatility: 0.007, drift: 0.00015, yahoo: 'MSFT', exchange: 'us', currency: 'USD' },
  { symbol: 'NVDA', name: 'NVIDIA', asset: 'hisse', basePrice: 138, volatility: 0.016, drift: 0.0004, yahoo: 'NVDA', exchange: 'us', currency: 'USD' },
  { symbol: 'TSLA', name: 'Tesla', asset: 'hisse', basePrice: 342, volatility: 0.02, drift: 0.0002, yahoo: 'TSLA', exchange: 'us', currency: 'USD' },
  { symbol: 'AMZN', name: 'Amazon', asset: 'hisse', basePrice: 201, volatility: 0.009, drift: 0.00015, yahoo: 'AMZN', exchange: 'us', currency: 'USD' },
  { symbol: 'META', name: 'Meta', asset: 'hisse', basePrice: 585, volatility: 0.011, drift: 0.0002, yahoo: 'META', exchange: 'us', currency: 'USD' },
  { symbol: 'GOOGL', name: 'Alphabet', asset: 'hisse', basePrice: 172, volatility: 0.009, drift: 0.00012, yahoo: 'GOOGL', exchange: 'us', currency: 'USD' },
  { symbol: 'BRK-B', name: 'Berkshire Hathaway', asset: 'hisse', basePrice: 468, volatility: 0.006, drift: 0.0001, yahoo: 'BRK-B', exchange: 'us', currency: 'USD' },
  { symbol: 'AVGO', name: 'Broadcom', asset: 'hisse', basePrice: 178, volatility: 0.014, drift: 0.00025, yahoo: 'AVGO', exchange: 'us', currency: 'USD' },
  { symbol: 'ORCL', name: 'Oracle', asset: 'hisse', basePrice: 184, volatility: 0.011, drift: 0.00018, yahoo: 'ORCL', exchange: 'us', currency: 'USD' },
  { symbol: 'CRM', name: 'Salesforce', asset: 'hisse', basePrice: 328, volatility: 0.011, drift: 0.00012, yahoo: 'CRM', exchange: 'us', currency: 'USD' },
  { symbol: 'ADBE', name: 'Adobe', asset: 'hisse', basePrice: 492, volatility: 0.012, drift: 0.00008, yahoo: 'ADBE', exchange: 'us', currency: 'USD' },
  { symbol: 'AMD', name: 'AMD', asset: 'hisse', basePrice: 122, volatility: 0.014, drift: 0.0002, yahoo: 'AMD', exchange: 'us', currency: 'USD' },
  { symbol: 'QCOM', name: 'Qualcomm', asset: 'hisse', basePrice: 162, volatility: 0.013, drift: 0.00012, yahoo: 'QCOM', exchange: 'us', currency: 'USD' },
  { symbol: 'MU', name: 'Micron Technology', asset: 'hisse', basePrice: 98, volatility: 0.017, drift: 0.00015, yahoo: 'MU', exchange: 'us', currency: 'USD' },
  { symbol: 'ARM', name: 'Arm Holdings', asset: 'hisse', basePrice: 144, volatility: 0.019, drift: 0.0002, yahoo: 'ARM', exchange: 'us', currency: 'USD' },
  { symbol: 'TSM', name: 'TSMC (ADR)', asset: 'hisse', basePrice: 192, volatility: 0.014, drift: 0.00022, yahoo: 'TSM', exchange: 'us', currency: 'USD' },
  { symbol: 'PLTR', name: 'Palantir', asset: 'hisse', basePrice: 68, volatility: 0.022, drift: 0.0003, yahoo: 'PLTR', exchange: 'us', currency: 'USD' },
  { symbol: 'CRWD', name: 'CrowdStrike', asset: 'hisse', basePrice: 352, volatility: 0.015, drift: 0.00018, yahoo: 'CRWD', exchange: 'us', currency: 'USD' },
  { symbol: 'PANW', name: 'Palo Alto Networks', asset: 'hisse', basePrice: 382, volatility: 0.013, drift: 0.00016, yahoo: 'PANW', exchange: 'us', currency: 'USD' },
  { symbol: 'NOW', name: 'ServiceNow', asset: 'hisse', basePrice: 1020, volatility: 0.012, drift: 0.00018, yahoo: 'NOW', exchange: 'us', currency: 'USD' },
  { symbol: 'SNOW', name: 'Snowflake', asset: 'hisse', basePrice: 168, volatility: 0.019, drift: 0.00008, yahoo: 'SNOW', exchange: 'us', currency: 'USD' },
  { symbol: 'UBER', name: 'Uber', asset: 'hisse', basePrice: 71, volatility: 0.015, drift: 0.00015, yahoo: 'UBER', exchange: 'us', currency: 'USD' },
  { symbol: 'ABNB', name: 'Airbnb', asset: 'hisse', basePrice: 136, volatility: 0.014, drift: 0.0001, yahoo: 'ABNB', exchange: 'us', currency: 'USD' },
  { symbol: 'COIN', name: 'Coinbase', asset: 'hisse', basePrice: 295, volatility: 0.028, drift: 0.00025, yahoo: 'COIN', exchange: 'us', currency: 'USD' },
  { symbol: 'PYPL', name: 'PayPal', asset: 'hisse', basePrice: 84, volatility: 0.014, drift: 0.00008, yahoo: 'PYPL', exchange: 'us', currency: 'USD' },
  { symbol: 'SHOP', name: 'Shopify', asset: 'hisse', basePrice: 108, volatility: 0.018, drift: 0.00015, yahoo: 'SHOP', exchange: 'us', currency: 'USD' },
  { symbol: 'SPOT', name: 'Spotify', asset: 'hisse', basePrice: 462, volatility: 0.015, drift: 0.0002, yahoo: 'SPOT', exchange: 'us', currency: 'USD' },
  { symbol: 'NFLX', name: 'Netflix', asset: 'hisse', basePrice: 680, volatility: 0.012, drift: 0.00015, yahoo: 'NFLX', exchange: 'us', currency: 'USD' },
  { symbol: 'DIS', name: 'Walt Disney', asset: 'hisse', basePrice: 98, volatility: 0.011, drift: 0.00005, yahoo: 'DIS', exchange: 'us', currency: 'USD' },
  { symbol: 'INTC', name: 'Intel', asset: 'hisse', basePrice: 22, volatility: 0.016, drift: -0.0001, yahoo: 'INTC', exchange: 'us', currency: 'USD' },
  { symbol: 'IBM', name: 'IBM', asset: 'hisse', basePrice: 222, volatility: 0.009, drift: 0.0001, yahoo: 'IBM', exchange: 'us', currency: 'USD' },
  { symbol: 'CSCO', name: 'Cisco', asset: 'hisse', basePrice: 58, volatility: 0.01, drift: 0.00005, yahoo: 'CSCO', exchange: 'us', currency: 'USD' },
  { symbol: 'V', name: 'Visa', asset: 'hisse', basePrice: 285, volatility: 0.009, drift: 0.0001, yahoo: 'V', exchange: 'us', currency: 'USD' },
  { symbol: 'MA', name: 'Mastercard', asset: 'hisse', basePrice: 495, volatility: 0.009, drift: 0.0001, yahoo: 'MA', exchange: 'us', currency: 'USD' },
  { symbol: 'JPM', name: 'JPMorgan Chase', asset: 'hisse', basePrice: 210, volatility: 0.01, drift: 0.0001, yahoo: 'JPM', exchange: 'us', currency: 'USD' },
  { symbol: 'GS', name: 'Goldman Sachs', asset: 'hisse', basePrice: 580, volatility: 0.01, drift: 0.00005, yahoo: 'GS', exchange: 'us', currency: 'USD' },
  { symbol: 'AXP', name: 'American Express', asset: 'hisse', basePrice: 240, volatility: 0.01, drift: 0.00005, yahoo: 'AXP', exchange: 'us', currency: 'USD' },
  { symbol: 'SOFI', name: 'SoFi Technologies', asset: 'hisse', basePrice: 15.2, volatility: 0.022, drift: 0.00018, yahoo: 'SOFI', exchange: 'us', currency: 'USD' },
  { symbol: 'HOOD', name: 'Robinhood', asset: 'hisse', basePrice: 36.5, volatility: 0.024, drift: 0.00022, yahoo: 'HOOD', exchange: 'us', currency: 'USD' },
  { symbol: 'WMT', name: 'Walmart', asset: 'hisse', basePrice: 72, volatility: 0.008, drift: 0.00005, yahoo: 'WMT', exchange: 'us', currency: 'USD' },
  { symbol: 'COST', name: 'Costco', asset: 'hisse', basePrice: 948, volatility: 0.008, drift: 0.00014, yahoo: 'COST', exchange: 'us', currency: 'USD' },
  { symbol: 'MCD', name: 'McDonald\'s', asset: 'hisse', basePrice: 294, volatility: 0.007, drift: 0.00006, yahoo: 'MCD', exchange: 'us', currency: 'USD' },
  { symbol: 'SBUX', name: 'Starbucks', asset: 'hisse', basePrice: 98, volatility: 0.011, drift: 0.00004, yahoo: 'SBUX', exchange: 'us', currency: 'USD' },
  { symbol: 'PG', name: 'Procter & Gamble', asset: 'hisse', basePrice: 158, volatility: 0.007, drift: 0.00005, yahoo: 'PG', exchange: 'us', currency: 'USD' },
  { symbol: 'KO', name: 'Coca-Cola', asset: 'hisse', basePrice: 64, volatility: 0.007, drift: 0.00003, yahoo: 'KO', exchange: 'us', currency: 'USD' },
  { symbol: 'PEP', name: 'PepsiCo', asset: 'hisse', basePrice: 168, volatility: 0.007, drift: 0.00003, yahoo: 'PEP', exchange: 'us', currency: 'USD' },
  { symbol: 'NKE', name: 'Nike', asset: 'hisse', basePrice: 72, volatility: 0.011, drift: -0.0002, yahoo: 'NKE', exchange: 'us', currency: 'USD' },
  { symbol: 'HD', name: 'Home Depot', asset: 'hisse', basePrice: 365, volatility: 0.009, drift: 0.00005, yahoo: 'HD', exchange: 'us', currency: 'USD' },
  { symbol: 'XOM', name: 'Exxon Mobil', asset: 'hisse', basePrice: 112, volatility: 0.01, drift: 0.00005, yahoo: 'XOM', exchange: 'us', currency: 'USD' },
  { symbol: 'CVX', name: 'Chevron', asset: 'hisse', basePrice: 156, volatility: 0.009, drift: 0.00004, yahoo: 'CVX', exchange: 'us', currency: 'USD' },
  { symbol: 'LLY', name: 'Eli Lilly', asset: 'hisse', basePrice: 795, volatility: 0.013, drift: 0.0002, yahoo: 'LLY', exchange: 'us', currency: 'USD' },
  { symbol: 'NVO', name: 'Novo Nordisk (ADR)', asset: 'hisse', basePrice: 108, volatility: 0.013, drift: 0.00014, yahoo: 'NVO', exchange: 'us', currency: 'USD' },
  { symbol: 'JNJ', name: 'Johnson & Johnson', asset: 'hisse', basePrice: 152, volatility: 0.009, drift: 0.00005, yahoo: 'JNJ', exchange: 'us', currency: 'USD' },
  { symbol: 'ABBV', name: 'AbbVie', asset: 'hisse', basePrice: 178, volatility: 0.009, drift: 0.00008, yahoo: 'ABBV', exchange: 'us', currency: 'USD' },
  { symbol: 'PFE', name: 'Pfizer', asset: 'hisse', basePrice: 27, volatility: 0.012, drift: -0.0001, yahoo: 'PFE', exchange: 'us', currency: 'USD' },
  { symbol: 'UNH', name: 'UnitedHealth', asset: 'hisse', basePrice: 510, volatility: 0.008, drift: 0.00005, yahoo: 'UNH', exchange: 'us', currency: 'USD' },
  { symbol: 'VZ', name: 'Verizon', asset: 'hisse', basePrice: 41, volatility: 0.01, drift: 0.00002, yahoo: 'VZ', exchange: 'us', currency: 'USD' },
  { symbol: 'BA', name: 'Boeing', asset: 'hisse', basePrice: 165, volatility: 0.015, drift: -0.0001, yahoo: 'BA', exchange: 'us', currency: 'USD' },
  { symbol: 'GE', name: 'GE Aerospace', asset: 'hisse', basePrice: 178, volatility: 0.012, drift: 0.00018, yahoo: 'GE', exchange: 'us', currency: 'USD' },
  { symbol: 'LMT', name: 'Lockheed Martin', asset: 'hisse', basePrice: 528, volatility: 0.008, drift: 0.00008, yahoo: 'LMT', exchange: 'us', currency: 'USD' },
  { symbol: 'CAT', name: 'Caterpillar', asset: 'hisse', basePrice: 340, volatility: 0.011, drift: 0.00005, yahoo: 'CAT', exchange: 'us', currency: 'USD' },
  { symbol: 'F', name: 'Ford Motor', asset: 'hisse', basePrice: 10.8, volatility: 0.014, drift: 0.00002, yahoo: 'F', exchange: 'us', currency: 'USD' },
  { symbol: 'GM', name: 'General Motors', asset: 'hisse', basePrice: 54.5, volatility: 0.013, drift: 0.0001, yahoo: 'GM', exchange: 'us', currency: 'USD' },
  { symbol: 'RIVN', name: 'Rivian', asset: 'hisse', basePrice: 11.4, volatility: 0.025, drift: 0.00005, yahoo: 'RIVN', exchange: 'us', currency: 'USD' },
  { symbol: 'MRVL', name: 'Marvell Technology', asset: 'hisse', basePrice: 96, volatility: 0.018, drift: 0.0002, yahoo: 'MRVL', exchange: 'us', currency: 'USD' },
  { symbol: 'SMCI', name: 'Super Micro Computer', asset: 'hisse', basePrice: 41.5, volatility: 0.032, drift: 0.00015, yahoo: 'SMCI', exchange: 'us', currency: 'USD' },
  { symbol: 'NET', name: 'Cloudflare', asset: 'hisse', basePrice: 108, volatility: 0.019, drift: 0.00018, yahoo: 'NET', exchange: 'us', currency: 'USD' },
  { symbol: 'DDOG', name: 'Datadog', asset: 'hisse', basePrice: 154, volatility: 0.016, drift: 0.00016, yahoo: 'DDOG', exchange: 'us', currency: 'USD' },
  { symbol: 'MDB', name: 'MongoDB', asset: 'hisse', basePrice: 312, volatility: 0.021, drift: 0.00012, yahoo: 'MDB', exchange: 'us', currency: 'USD' },
  { symbol: 'ZS', name: 'Zscaler', asset: 'hisse', basePrice: 204, volatility: 0.016, drift: 0.00012, yahoo: 'ZS', exchange: 'us', currency: 'USD' },
  { symbol: 'INTU', name: 'Intuit', asset: 'hisse', basePrice: 642, volatility: 0.011, drift: 0.00012, yahoo: 'INTU', exchange: 'us', currency: 'USD' },
  { symbol: 'TXN', name: 'Texas Instruments', asset: 'hisse', basePrice: 196, volatility: 0.011, drift: 0.00008, yahoo: 'TXN', exchange: 'us', currency: 'USD' },
  { symbol: 'AMAT', name: 'Applied Materials', asset: 'hisse', basePrice: 176, volatility: 0.015, drift: 0.00014, yahoo: 'AMAT', exchange: 'us', currency: 'USD' },
  { symbol: 'LRCX', name: 'Lam Research', asset: 'hisse', basePrice: 76, volatility: 0.016, drift: 0.00014, yahoo: 'LRCX', exchange: 'us', currency: 'USD' },
  { symbol: 'KLAC', name: 'KLA Corp', asset: 'hisse', basePrice: 658, volatility: 0.015, drift: 0.00015, yahoo: 'KLAC', exchange: 'us', currency: 'USD' },
  { symbol: 'BKNG', name: 'Booking Holdings', asset: 'hisse', basePrice: 5180, volatility: 0.011, drift: 0.00015, yahoo: 'BKNG', exchange: 'us', currency: 'USD' },
  { symbol: 'MAR', name: 'Marriott International', asset: 'hisse', basePrice: 282, volatility: 0.01, drift: 0.00012, yahoo: 'MAR', exchange: 'us', currency: 'USD' },
  { symbol: 'LULU', name: 'Lululemon', asset: 'hisse', basePrice: 342, volatility: 0.016, drift: 0.00006, yahoo: 'LULU', exchange: 'us', currency: 'USD' },
  { symbol: 'TGT', name: 'Target', asset: 'hisse', basePrice: 132, volatility: 0.014, drift: 0.00004, yahoo: 'TGT', exchange: 'us', currency: 'USD' },
  { symbol: 'LOW', name: 'Lowe\'s', asset: 'hisse', basePrice: 268, volatility: 0.01, drift: 0.00008, yahoo: 'LOW', exchange: 'us', currency: 'USD' },
  { symbol: 'GILD', name: 'Gilead Sciences', asset: 'hisse', basePrice: 91, volatility: 0.01, drift: 0.00008, yahoo: 'GILD', exchange: 'us', currency: 'USD' },
  { symbol: 'AMGN', name: 'Amgen', asset: 'hisse', basePrice: 278, volatility: 0.011, drift: 0.00006, yahoo: 'AMGN', exchange: 'us', currency: 'USD' },
  { symbol: 'MRNA', name: 'Moderna', asset: 'hisse', basePrice: 44.5, volatility: 0.025, drift: -0.0001, yahoo: 'MRNA', exchange: 'us', currency: 'USD' },
  { symbol: 'BLK', name: 'BlackRock', asset: 'hisse', basePrice: 1025, volatility: 0.01, drift: 0.00014, yahoo: 'BLK', exchange: 'us', currency: 'USD' },
  { symbol: 'BAC', name: 'Bank of America', asset: 'hisse', basePrice: 46.8, volatility: 0.011, drift: 0.0001, yahoo: 'BAC', exchange: 'us', currency: 'USD' },
  { symbol: 'WFC', name: 'Wells Fargo', asset: 'hisse', basePrice: 74.2, volatility: 0.012, drift: 0.00012, yahoo: 'WFC', exchange: 'us', currency: 'USD' },
  { symbol: 'MS', name: 'Morgan Stanley', asset: 'hisse', basePrice: 132, volatility: 0.011, drift: 0.00012, yahoo: 'MS', exchange: 'us', currency: 'USD' },
  { symbol: 'C', name: 'Citigroup', asset: 'hisse', basePrice: 71.4, volatility: 0.012, drift: 0.0001, yahoo: 'C', exchange: 'us', currency: 'USD' },
  { symbol: 'RTX', name: 'RTX Corp', asset: 'hisse', basePrice: 118, volatility: 0.01, drift: 0.0001, yahoo: 'RTX', exchange: 'us', currency: 'USD' },
  { symbol: 'DE', name: 'Deere & Co', asset: 'hisse', basePrice: 448, volatility: 0.011, drift: 0.00008, yahoo: 'DE', exchange: 'us', currency: 'USD' },
  { symbol: 'UPS', name: 'UPS', asset: 'hisse', basePrice: 134, volatility: 0.011, drift: 0.00003, yahoo: 'UPS', exchange: 'us', currency: 'USD' },
  { symbol: 'RBLX', name: 'Roblox', asset: 'hisse', basePrice: 56.4, volatility: 0.022, drift: 0.00018, yahoo: 'RBLX', exchange: 'us', currency: 'USD' },
  { symbol: 'MSTR', name: 'MicroStrategy', asset: 'hisse', basePrice: 388, volatility: 0.035, drift: 0.00035, yahoo: 'MSTR', exchange: 'us', currency: 'USD' },
  { symbol: 'MARA', name: 'MARA Holdings', asset: 'hisse', basePrice: 25.6, volatility: 0.032, drift: 0.0002, yahoo: 'MARA', exchange: 'us', currency: 'USD' },
  // BIST hisseleri (fiyatlar TL, yaklaşık referans)
  { symbol: 'THYAO', name: 'Türk Hava Yolları', asset: 'hisse', basePrice: 312, volatility: 0.014, drift: 0.0002, yahoo: 'THYAO.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ASELS', name: 'Aselsan', asset: 'hisse', basePrice: 78.5, volatility: 0.016, drift: 0.0003, yahoo: 'ASELS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'BIMAS', name: 'BİM Mağazaları', asset: 'hisse', basePrice: 585, volatility: 0.009, drift: 0.00012, yahoo: 'BIMAS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'KRDMD', name: 'Kardemir', asset: 'hisse', basePrice: 28.4, volatility: 0.018, drift: 0.0001, yahoo: 'KRDMD.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'SISE', name: 'Şişecam', asset: 'hisse', basePrice: 41.2, volatility: 0.013, drift: 0.0001, yahoo: 'SISE.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'FROTO', name: 'Ford Otosan', asset: 'hisse', basePrice: 1045, volatility: 0.011, drift: 0.00015, yahoo: 'FROTO.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TUPRS', name: 'Tüpraş', asset: 'hisse', basePrice: 142, volatility: 0.012, drift: 0.0001, yahoo: 'TUPRS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'AKBNK', name: 'Akbank', asset: 'hisse', basePrice: 62.8, volatility: 0.013, drift: 0.00015, yahoo: 'AKBNK.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'GARAN', name: 'Garanti BBVA', asset: 'hisse', basePrice: 96, volatility: 0.014, drift: 0.0002, yahoo: 'GARAN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ISCTR', name: 'İş Bankası (C)', asset: 'hisse', basePrice: 12.5, volatility: 0.016, drift: 0.00015, yahoo: 'ISCTR.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TCELL', name: 'Turkcell', asset: 'hisse', basePrice: 108, volatility: 0.013, drift: 0.00015, yahoo: 'TCELL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'EKGYO', name: 'Emlak Konut GYO', asset: 'hisse', basePrice: 12.4, volatility: 0.018, drift: 0.0001, yahoo: 'EKGYO.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'PETKM', name: 'Petkim', asset: 'hisse', basePrice: 20.5, volatility: 0.017, drift: 0.0001, yahoo: 'PETKM.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'MGROS', name: 'Migros', asset: 'hisse', basePrice: 485, volatility: 0.012, drift: 0.0001, yahoo: 'MGROS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TOASO', name: 'Tofaş Oto', asset: 'hisse', basePrice: 215, volatility: 0.013, drift: 0.00015, yahoo: 'TOASO.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'YKBNK', name: 'Yapı Kredi', asset: 'hisse', basePrice: 29.8, volatility: 0.017, drift: 0.00015, yahoo: 'YKBNK.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'HALKB', name: 'Halkbank', asset: 'hisse', basePrice: 16.4, volatility: 0.017, drift: 0.0001, yahoo: 'HALKB.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'VAKBN', name: 'VakıfBank', asset: 'hisse', basePrice: 23.8, volatility: 0.016, drift: 0.00012, yahoo: 'VAKBN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'EREGL', name: 'Ereğli Demir Çelik', asset: 'hisse', basePrice: 49.5, volatility: 0.015, drift: 0.0001, yahoo: 'EREGL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'CCOLA', name: 'Coca-Cola İçecek', asset: 'hisse', basePrice: 59.5, volatility: 0.011, drift: 0.0001, yahoo: 'CCOLA.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'PGSUS', name: 'Pegasus', asset: 'hisse', basePrice: 238, volatility: 0.015, drift: 0.00015, yahoo: 'PGSUS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'AEFES', name: 'Anadolu Efes', asset: 'hisse', basePrice: 215, volatility: 0.013, drift: 0.0001, yahoo: 'AEFES.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'KOZAA', name: 'Koza Anadolu Metal', asset: 'hisse', basePrice: 74, volatility: 0.016, drift: 0.0001, yahoo: 'KOZAA.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'KOZAL', name: 'Koza Altın', asset: 'hisse', basePrice: 22.8, volatility: 0.016, drift: 0.00012, yahoo: 'KOZAL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'DOHOL', name: 'Doğan Holding', asset: 'hisse', basePrice: 14.8, volatility: 0.014, drift: 0.0001, yahoo: 'DOHOL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'SAHOL', name: 'Sabancı Holding', asset: 'hisse', basePrice: 94.5, volatility: 0.013, drift: 0.0001, yahoo: 'SAHOL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'KCHOL', name: 'Koç Holding', asset: 'hisse', basePrice: 196, volatility: 0.013, drift: 0.0001, yahoo: 'KCHOL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ENKAI', name: 'Enka İnşaat', asset: 'hisse', basePrice: 52.4, volatility: 0.013, drift: 0.00014, yahoo: 'ENKAI.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ARCLK', name: 'Arçelik', asset: 'hisse', basePrice: 138, volatility: 0.014, drift: 0.00008, yahoo: 'ARCLK.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'VESTL', name: 'Vestel Elektronik', asset: 'hisse', basePrice: 68.5, volatility: 0.017, drift: 0.00008, yahoo: 'VESTL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TTKOM', name: 'Türk Telekom', asset: 'hisse', basePrice: 46.2, volatility: 0.014, drift: 0.00012, yahoo: 'TTKOM.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TAVHL', name: 'TAV Havalimanları', asset: 'hisse', basePrice: 268, volatility: 0.014, drift: 0.00016, yahoo: 'TAVHL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ASTOR', name: 'Astor Enerji', asset: 'hisse', basePrice: 98.5, volatility: 0.02, drift: 0.0002, yahoo: 'ASTOR.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'HEKTS', name: 'Hektaş', asset: 'hisse', basePrice: 4.15, volatility: 0.021, drift: 0.00004, yahoo: 'HEKTS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'GUBRF', name: 'Gübre Fabrikaları', asset: 'hisse', basePrice: 245, volatility: 0.019, drift: 0.0001, yahoo: 'GUBRF.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'KONTR', name: 'Kontrolmatik', asset: 'hisse', basePrice: 48.2, volatility: 0.021, drift: 0.00012, yahoo: 'KONTR.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'OYAKC', name: 'Oyak Çimento', asset: 'hisse', basePrice: 22.4, volatility: 0.015, drift: 0.00014, yahoo: 'OYAKC.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ALARK', name: 'Alarko Holding', asset: 'hisse', basePrice: 96.5, volatility: 0.015, drift: 0.0001, yahoo: 'ALARK.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'MAVI', name: 'Mavi Giyim', asset: 'hisse', basePrice: 82.4, volatility: 0.014, drift: 0.00015, yahoo: 'MAVI.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'SOKM', name: 'Şok Marketler', asset: 'hisse', basePrice: 44.8, volatility: 0.014, drift: 0.00008, yahoo: 'SOKM.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'DOAS', name: 'Doğuş Otomotiv', asset: 'hisse', basePrice: 218, volatility: 0.014, drift: 0.0001, yahoo: 'DOAS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'OTKAR', name: 'Otokar', asset: 'hisse', basePrice: 465, volatility: 0.016, drift: 0.00012, yahoo: 'OTKAR.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TTRAK', name: 'Türk Traktör', asset: 'hisse', basePrice: 742, volatility: 0.013, drift: 0.0001, yahoo: 'TTRAK.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'BRSAN', name: 'Borusan Boru', asset: 'hisse', basePrice: 432, volatility: 0.019, drift: 0.00012, yahoo: 'BRSAN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'EUPWR', name: 'Europower Enerji', asset: 'hisse', basePrice: 36.4, volatility: 0.02, drift: 0.0001, yahoo: 'EUPWR.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'MIATK', name: 'MIA Teknoloji', asset: 'hisse', basePrice: 41.8, volatility: 0.022, drift: 0.00015, yahoo: 'MIATK.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'GESAN', name: 'Girişim Elektrik', asset: 'hisse', basePrice: 51.2, volatility: 0.019, drift: 0.0001, yahoo: 'GESAN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'SMRTG', name: 'Smart Güneş Enerjisi', asset: 'hisse', basePrice: 38.6, volatility: 0.02, drift: 0.00008, yahoo: 'SMRTG.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'AGHOL', name: 'Anadolu Grubu Holding', asset: 'hisse', basePrice: 318, volatility: 0.014, drift: 0.00012, yahoo: 'AGHOL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TATGD', name: 'Tat Gıda', asset: 'hisse', basePrice: 19.5, volatility: 0.016, drift: 0.0001, yahoo: 'TATGD.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ULKER', name: 'Ülker Bisküvi', asset: 'hisse', basePrice: 118, volatility: 0.012, drift: 0.0001, yahoo: 'ULKER.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'BURCE', name: 'Burçelik', asset: 'hisse', basePrice: 42, volatility: 0.018, drift: 0.0001, yahoo: 'BURCE.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'SASA', name: 'SASA Polyester', asset: 'hisse', basePrice: 4.3, volatility: 0.017, drift: 0.0001, yahoo: 'SASA.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'CIMSA', name: 'Çimsa Çimento', asset: 'hisse', basePrice: 43.5, volatility: 0.014, drift: 0.0001, yahoo: 'CIMSA.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'AKCNS', name: 'Akçansa Çimento', asset: 'hisse', basePrice: 165, volatility: 0.013, drift: 0.0001, yahoo: 'AKCNS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ISGYO', name: 'İş GYO', asset: 'hisse', basePrice: 17.5, volatility: 0.019, drift: 0.0001, yahoo: 'ISGYO.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'EGGUB', name: 'Ege Gübre', asset: 'hisse', basePrice: 54.2, volatility: 0.018, drift: 0.0001, yahoo: 'EGGUB.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'DMSAS', name: 'Demisaş', asset: 'hisse', basePrice: 9.8, volatility: 0.018, drift: 0.0001, yahoo: 'DMSAS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'CWENE', name: 'CW Enerji', asset: 'hisse', basePrice: 185, volatility: 0.021, drift: 0.0001, yahoo: 'CWENE.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'YEOTK', name: 'YEO Teknoloji', asset: 'hisse', basePrice: 48.6, volatility: 0.022, drift: 0.00012, yahoo: 'YEOTK.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ALFAS', name: 'Alfa Solar Enerji', asset: 'hisse', basePrice: 64.2, volatility: 0.021, drift: 0.0001, yahoo: 'ALFAS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'EGEEN', name: 'Ege Endüstri', asset: 'hisse', basePrice: 9850, volatility: 0.016, drift: 0.00012, yahoo: 'EGEEN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'KORDS', name: 'Kordsa', asset: 'hisse', basePrice: 71.5, volatility: 0.014, drift: 0.00008, yahoo: 'KORDS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'VESBE', name: 'Vestel Beyaz Eşya', asset: 'hisse', basePrice: 16.4, volatility: 0.015, drift: 0.00008, yahoo: 'VESBE.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'AKSA', name: 'Aksa Akrilik', asset: 'hisse', basePrice: 10.6, volatility: 0.015, drift: 0.0001, yahoo: 'AKSA.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'AKSEN', name: 'Aksa Enerji', asset: 'hisse', basePrice: 37.8, volatility: 0.016, drift: 0.0001, yahoo: 'AKSEN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ENJSA', name: 'Enerjisa', asset: 'hisse', basePrice: 59.4, volatility: 0.013, drift: 0.0001, yahoo: 'ENJSA.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ISMEN', name: 'İş Yatırım', asset: 'hisse', basePrice: 41.2, volatility: 0.016, drift: 0.00015, yahoo: 'ISMEN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'MPARK', name: 'MLP Sağlık', asset: 'hisse', basePrice: 368, volatility: 0.015, drift: 0.00016, yahoo: 'MPARK.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ODAS', name: 'Odaş Elektrik', asset: 'hisse', basePrice: 6.15, volatility: 0.02, drift: 0.00008, yahoo: 'ODAS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'REEDR', name: 'Reeder Teknoloji', asset: 'hisse', basePrice: 18.9, volatility: 0.024, drift: 0.0001, yahoo: 'REEDR.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'SDTTR', name: 'SDT Uzay ve Savunma', asset: 'hisse', basePrice: 214, volatility: 0.021, drift: 0.00015, yahoo: 'SDTTR.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TKFEN', name: 'Tekfen Holding', asset: 'hisse', basePrice: 68.4, volatility: 0.016, drift: 0.0001, yahoo: 'TKFEN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TMSN', name: 'Tümosan', asset: 'hisse', basePrice: 112, volatility: 0.019, drift: 0.0001, yahoo: 'TMSN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TRGYO', name: 'Torunlar GYO', asset: 'hisse', basePrice: 56.2, volatility: 0.015, drift: 0.00012, yahoo: 'TRGYO.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TURSG', name: 'Türkiye Sigorta', asset: 'hisse', basePrice: 14.9, volatility: 0.015, drift: 0.00015, yahoo: 'TURSG.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ZOREN', name: 'Zorlu Enerji', asset: 'hisse', basePrice: 4.45, volatility: 0.019, drift: 0.00006, yahoo: 'ZOREN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ECILC', name: 'Eczacıbaşı İlaç', asset: 'hisse', basePrice: 46.8, volatility: 0.015, drift: 0.0001, yahoo: 'ECILC.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'CLEBI', name: 'Çelebi Hava Servisi', asset: 'hisse', basePrice: 1980, volatility: 0.016, drift: 0.00016, yahoo: 'CLEBI.IS', exchange: 'bist', currency: 'TRY' },
  // Almanya hisseleri (XETRA — DAX 40 + MDAX önemli şirketler)
  { symbol: 'SAP.DE', name: 'SAP SE', asset: 'hisse', basePrice: 231, volatility: 0.009, drift: 0.00012, yahoo: 'SAP.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'SIE.DE', name: 'Siemens', asset: 'hisse', basePrice: 188, volatility: 0.008, drift: 0.0001, yahoo: 'SIE.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'ALV.DE', name: 'Allianz', asset: 'hisse', basePrice: 298, volatility: 0.007, drift: 0.0001, yahoo: 'ALV.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'MBG.DE', name: 'Mercedes-Benz', asset: 'hisse', basePrice: 55.4, volatility: 0.011, drift: 0.00002, yahoo: 'MBG.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'BMW.DE', name: 'BMW', asset: 'hisse', basePrice: 78.6, volatility: 0.011, drift: 0.00002, yahoo: 'BMW.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'VOW3.DE', name: 'Volkswagen', asset: 'hisse', basePrice: 88.2, volatility: 0.012, drift: -0.00002, yahoo: 'VOW3.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'P911.DE', name: 'Porsche AG', asset: 'hisse', basePrice: 61.5, volatility: 0.013, drift: 0.00002, yahoo: 'P911.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'ADS.DE', name: 'Adidas', asset: 'hisse', basePrice: 238, volatility: 0.012, drift: 0.00014, yahoo: 'ADS.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'BAS.DE', name: 'BASF', asset: 'hisse', basePrice: 44.2, volatility: 0.01, drift: 0.00002, yahoo: 'BAS.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'BAYN.DE', name: 'Bayer', asset: 'hisse', basePrice: 20.4, volatility: 0.015, drift: -0.00005, yahoo: 'BAYN.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'DTE.DE', name: 'Deutsche Telekom', asset: 'hisse', basePrice: 29.8, volatility: 0.008, drift: 0.00012, yahoo: 'DTE.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'DBK.DE', name: 'Deutsche Bank', asset: 'hisse', basePrice: 16.9, volatility: 0.013, drift: 0.00012, yahoo: 'DBK.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'CBK.DE', name: 'Commerzbank', asset: 'hisse', basePrice: 15.8, volatility: 0.014, drift: 0.00012, yahoo: 'CBK.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'IFX.DE', name: 'Infineon Technologies', asset: 'hisse', basePrice: 32.1, volatility: 0.014, drift: 0.0001, yahoo: 'IFX.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'MUV2.DE', name: 'Munich Re', asset: 'hisse', basePrice: 498, volatility: 0.008, drift: 0.00012, yahoo: 'MUV2.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'RHM.DE', name: 'Rheinmetall', asset: 'hisse', basePrice: 615, volatility: 0.017, drift: 0.00025, yahoo: 'RHM.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'DHL.DE', name: 'DHL Group', asset: 'hisse', basePrice: 35.4, volatility: 0.01, drift: 0.00004, yahoo: 'DHL.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'EOAN.DE', name: 'E.ON', asset: 'hisse', basePrice: 12.1, volatility: 0.009, drift: 0.00005, yahoo: 'EOAN.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'RWE.DE', name: 'RWE', asset: 'hisse', basePrice: 30.2, volatility: 0.011, drift: 0.00004, yahoo: 'RWE.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'HEN3.DE', name: 'Henkel', asset: 'hisse', basePrice: 82.6, volatility: 0.008, drift: 0.00006, yahoo: 'HEN3.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'MRK.DE', name: 'Merck KGaA', asset: 'hisse', basePrice: 146, volatility: 0.011, drift: 0.00005, yahoo: 'MRK.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'ENR.DE', name: 'Siemens Energy', asset: 'hisse', basePrice: 49.5, volatility: 0.02, drift: 0.00028, yahoo: 'ENR.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'SHL.DE', name: 'Siemens Healthineers', asset: 'hisse', basePrice: 51.8, volatility: 0.01, drift: 0.00006, yahoo: 'SHL.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'DTG.DE', name: 'Daimler Truck', asset: 'hisse', basePrice: 37.9, volatility: 0.012, drift: 0.00008, yahoo: 'DTG.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'VNA.DE', name: 'Vonovia', asset: 'hisse', basePrice: 30.6, volatility: 0.013, drift: 0.00006, yahoo: 'VNA.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'MTX.DE', name: 'MTU Aero Engines', asset: 'hisse', basePrice: 318, volatility: 0.011, drift: 0.00014, yahoo: 'MTX.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'DB1.DE', name: 'Deutsche Börse', asset: 'hisse', basePrice: 221, volatility: 0.008, drift: 0.0001, yahoo: 'DB1.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'BEI.DE', name: 'Beiersdorf', asset: 'hisse', basePrice: 126, volatility: 0.009, drift: 0.00006, yahoo: 'BEI.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'FRE.DE', name: 'Fresenius', asset: 'hisse', basePrice: 34.2, volatility: 0.011, drift: 0.00008, yahoo: 'FRE.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'HEI.DE', name: 'Heidelberg Materials', asset: 'hisse', basePrice: 118, volatility: 0.011, drift: 0.00012, yahoo: 'HEI.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'ZAL.DE', name: 'Zalando', asset: 'hisse', basePrice: 31.8, volatility: 0.018, drift: 0.00012, yahoo: 'ZAL.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'LHA.DE', name: 'Lufthansa', asset: 'hisse', basePrice: 6.45, volatility: 0.015, drift: 0.00002, yahoo: 'LHA.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'PUM.DE', name: 'Puma', asset: 'hisse', basePrice: 44.1, volatility: 0.015, drift: 0.00004, yahoo: 'PUM.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'BOSS.DE', name: 'Hugo Boss', asset: 'hisse', basePrice: 41.2, volatility: 0.014, drift: 0.00003, yahoo: 'BOSS.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'TUI1.DE', name: 'TUI AG', asset: 'hisse', basePrice: 7.85, volatility: 0.018, drift: 0.00008, yahoo: 'TUI1.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'CON.DE', name: 'Continental', asset: 'hisse', basePrice: 62.4, volatility: 0.014, drift: 0.00003, yahoo: 'CON.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'AFX.DE', name: 'Carl Zeiss Meditec', asset: 'hisse', basePrice: 54.8, volatility: 0.015, drift: -0.00002, yahoo: 'AFX.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'TMV.DE', name: 'TeamViewer', asset: 'hisse', basePrice: 11.9, volatility: 0.016, drift: 0.00004, yahoo: 'TMV.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'HFG.DE', name: 'HelloFresh', asset: 'hisse', basePrice: 12.6, volatility: 0.022, drift: 0.00006, yahoo: 'HFG.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'EVK.DE', name: 'Evonik Industries', asset: 'hisse', basePrice: 17.8, volatility: 0.011, drift: 0.00003, yahoo: 'EVK.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'SY1.DE', name: 'Symrise', asset: 'hisse', basePrice: 105, volatility: 0.01, drift: 0.00006, yahoo: 'SY1.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'BNR.DE', name: 'Brenntag', asset: 'hisse', basePrice: 58.6, volatility: 0.011, drift: 0.00003, yahoo: 'BNR.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'QIA.DE', name: 'Qiagen', asset: 'hisse', basePrice: 42.1, volatility: 0.012, drift: 0.00005, yahoo: 'QIA.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'PAH3.DE', name: 'Porsche SE', asset: 'hisse', basePrice: 36.2, volatility: 0.013, drift: -0.00002, yahoo: 'PAH3.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'HNR1.DE', name: 'Hannover Re', asset: 'hisse', basePrice: 252, volatility: 0.009, drift: 0.00012, yahoo: 'HNR1.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'FME.DE', name: 'Fresenius Medical Care', asset: 'hisse', basePrice: 43.4, volatility: 0.012, drift: 0.00006, yahoo: 'FME.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'LEG.DE', name: 'LEG Immobilien', asset: 'hisse', basePrice: 83.5, volatility: 0.013, drift: 0.00006, yahoo: 'LEG.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'KRN.DE', name: 'Krones', asset: 'hisse', basePrice: 121, volatility: 0.012, drift: 0.0001, yahoo: 'KRN.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'AIXA.DE', name: 'Aixtron', asset: 'hisse', basePrice: 14.8, volatility: 0.02, drift: 0.00004, yahoo: 'AIXA.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'NDX1.DE', name: 'Nordex', asset: 'hisse', basePrice: 12.2, volatility: 0.019, drift: 0.00008, yahoo: 'NDX1.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'NEM.DE', name: 'Nemetschek', asset: 'hisse', basePrice: 102, volatility: 0.014, drift: 0.00014, yahoo: 'NEM.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'S92.DE', name: 'SMA Solar', asset: 'hisse', basePrice: 14.6, volatility: 0.024, drift: -0.00005, yahoo: 'S92.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'RAA.DE', name: 'Rational', asset: 'hisse', basePrice: 882, volatility: 0.012, drift: 0.00012, yahoo: 'RAA.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'BC8.DE', name: 'Bechtle', asset: 'hisse', basePrice: 32.8, volatility: 0.014, drift: 0.00004, yahoo: 'BC8.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'EVD.DE', name: 'CTS Eventim', asset: 'hisse', basePrice: 89.4, volatility: 0.013, drift: 0.00014, yahoo: 'EVD.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'JUN3.DE', name: 'Jungheinrich', asset: 'hisse', basePrice: 26.8, volatility: 0.014, drift: 0.00004, yahoo: 'JUN3.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'KGX.DE', name: 'KION Group', asset: 'hisse', basePrice: 33.6, volatility: 0.015, drift: 0.00004, yahoo: 'KGX.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'LXS.DE', name: 'Lanxess', asset: 'hisse', basePrice: 24.4, volatility: 0.015, drift: 0.00002, yahoo: 'LXS.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'HOT.DE', name: 'Hochtief', asset: 'hisse', basePrice: 128, volatility: 0.012, drift: 0.00012, yahoo: 'HOT.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'FRA.DE', name: 'Fraport', asset: 'hisse', basePrice: 54.2, volatility: 0.013, drift: 0.00006, yahoo: 'FRA.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'SDF.DE', name: 'K+S', asset: 'hisse', basePrice: 11.4, volatility: 0.016, drift: 0.00002, yahoo: 'SDF.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'WAF.DE', name: 'Siltronic', asset: 'hisse', basePrice: 48.2, volatility: 0.018, drift: 0.00002, yahoo: 'WAF.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'GXI.DE', name: 'Gerresheimer', asset: 'hisse', basePrice: 74.5, volatility: 0.014, drift: 0.00003, yahoo: 'GXI.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'FPE3.DE', name: 'Fuchs SE', asset: 'hisse', basePrice: 43.2, volatility: 0.011, drift: 0.00006, yahoo: 'FPE3.DE', exchange: 'xetra', currency: 'EUR' },
  // Fransa & Euronext hisseleri (Paris / Amsterdam)
  { symbol: 'MC.PA', name: 'LVMH', asset: 'hisse', basePrice: 628, volatility: 0.009, drift: 0.00008, yahoo: 'MC.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'AIR.PA', name: 'Airbus', asset: 'hisse', basePrice: 158, volatility: 0.009, drift: 0.0001, yahoo: 'AIR.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'TTE.PA', name: 'TotalEnergies', asset: 'hisse', basePrice: 55.2, volatility: 0.008, drift: 0.00002, yahoo: 'TTE.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'OR.PA', name: 'L\'Oréal', asset: 'hisse', basePrice: 342, volatility: 0.009, drift: 0.00006, yahoo: 'OR.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'RMS.PA', name: 'Hermès', asset: 'hisse', basePrice: 2180, volatility: 0.009, drift: 0.00012, yahoo: 'RMS.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'KER.PA', name: 'Kering', asset: 'hisse', basePrice: 232, volatility: 0.013, drift: -0.00005, yahoo: 'KER.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'SAN.PA', name: 'Sanofi', asset: 'hisse', basePrice: 93.4, volatility: 0.009, drift: 0.00006, yahoo: 'SAN.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'BNP.PA', name: 'BNP Paribas', asset: 'hisse', basePrice: 59.8, volatility: 0.011, drift: 0.00006, yahoo: 'BNP.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ACA.PA', name: 'Crédit Agricole', asset: 'hisse', basePrice: 13.6, volatility: 0.01, drift: 0.00006, yahoo: 'ACA.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'GLE.PA', name: 'Société Générale', asset: 'hisse', basePrice: 26.8, volatility: 0.014, drift: 0.00008, yahoo: 'GLE.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'SU.PA', name: 'Schneider Electric', asset: 'hisse', basePrice: 244, volatility: 0.011, drift: 0.00015, yahoo: 'SU.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'AI.PA', name: 'Air Liquide', asset: 'hisse', basePrice: 161, volatility: 0.008, drift: 0.00008, yahoo: 'AI.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'SAF.PA', name: 'Safran', asset: 'hisse', basePrice: 216, volatility: 0.01, drift: 0.00014, yahoo: 'SAF.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'DG.PA', name: 'Vinci', asset: 'hisse', basePrice: 101, volatility: 0.009, drift: 0.00005, yahoo: 'DG.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'CS.PA', name: 'AXA', asset: 'hisse', basePrice: 34.8, volatility: 0.008, drift: 0.0001, yahoo: 'CS.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'EL.PA', name: 'EssilorLuxottica', asset: 'hisse', basePrice: 234, volatility: 0.009, drift: 0.00012, yahoo: 'EL.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'DSY.PA', name: 'Dassault Systèmes', asset: 'hisse', basePrice: 33.4, volatility: 0.011, drift: 0.00004, yahoo: 'DSY.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'CAP.PA', name: 'Capgemini', asset: 'hisse', basePrice: 158, volatility: 0.012, drift: 0.00004, yahoo: 'CAP.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ORA.PA', name: 'Orange', asset: 'hisse', basePrice: 9.95, volatility: 0.008, drift: 0.00002, yahoo: 'ORA.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ENGI.PA', name: 'Engie', asset: 'hisse', basePrice: 15.2, volatility: 0.009, drift: 0.00004, yahoo: 'ENGI.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'RNO.PA', name: 'Renault', asset: 'hisse', basePrice: 44.6, volatility: 0.014, drift: 0.00008, yahoo: 'RNO.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'STLAP.PA', name: 'Stellantis', asset: 'hisse', basePrice: 12.8, volatility: 0.015, drift: -0.00005, yahoo: 'STLAP.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'HO.PA', name: 'Thales', asset: 'hisse', basePrice: 146, volatility: 0.011, drift: 0.00012, yahoo: 'HO.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'BN.PA', name: 'Danone', asset: 'hisse', basePrice: 65.4, volatility: 0.008, drift: 0.00006, yahoo: 'BN.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ASML.AS', name: 'ASML Holding', asset: 'hisse', basePrice: 668, volatility: 0.015, drift: 0.00014, yahoo: 'ASML.AS', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ADYEN.AS', name: 'Adyen', asset: 'hisse', basePrice: 1420, volatility: 0.016, drift: 0.00015, yahoo: 'ADYEN.AS', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'INGA.AS', name: 'ING Group', asset: 'hisse', basePrice: 15.1, volatility: 0.011, drift: 0.00008, yahoo: 'INGA.AS', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'PHIA.AS', name: 'Philips', asset: 'hisse', basePrice: 25.4, volatility: 0.013, drift: 0.00006, yahoo: 'PHIA.AS', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'RI.PA', name: 'Pernod Ricard', asset: 'hisse', basePrice: 112, volatility: 0.01, drift: 0.00002, yahoo: 'RI.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'CA.PA', name: 'Carrefour', asset: 'hisse', basePrice: 14.2, volatility: 0.011, drift: 0.00002, yahoo: 'CA.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'SGO.PA', name: 'Saint-Gobain', asset: 'hisse', basePrice: 86.4, volatility: 0.011, drift: 0.00012, yahoo: 'SGO.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'VIE.PA', name: 'Veolia', asset: 'hisse', basePrice: 28.1, volatility: 0.01, drift: 0.00006, yahoo: 'VIE.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'LR.PA', name: 'Legrand', asset: 'hisse', basePrice: 98.5, volatility: 0.01, drift: 0.00008, yahoo: 'LR.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ML.PA', name: 'Michelin', asset: 'hisse', basePrice: 31.8, volatility: 0.011, drift: 0.00005, yahoo: 'ML.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'RACE.MI', name: 'Ferrari', asset: 'hisse', basePrice: 422, volatility: 0.011, drift: 0.00016, yahoo: 'RACE.MI', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ISP.MI', name: 'Intesa Sanpaolo', asset: 'hisse', basePrice: 3.85, volatility: 0.011, drift: 0.00012, yahoo: 'ISP.MI', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'UCG.MI', name: 'UniCredit', asset: 'hisse', basePrice: 38.9, volatility: 0.013, drift: 0.00018, yahoo: 'UCG.MI', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ENEL.MI', name: 'Enel', asset: 'hisse', basePrice: 6.95, volatility: 0.009, drift: 0.00006, yahoo: 'ENEL.MI', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ENI.MI', name: 'Eni', asset: 'hisse', basePrice: 13.6, volatility: 0.01, drift: 0.00003, yahoo: 'ENI.MI', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'LDO.MI', name: 'Leonardo', asset: 'hisse', basePrice: 25.8, volatility: 0.015, drift: 0.0002, yahoo: 'LDO.MI', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ITX.MC', name: 'Inditex (Zara)', asset: 'hisse', basePrice: 52.4, volatility: 0.01, drift: 0.00014, yahoo: 'ITX.MC', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'SAN.MC', name: 'Banco Santander', asset: 'hisse', basePrice: 4.55, volatility: 0.012, drift: 0.0001, yahoo: 'SAN.MC', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'BBVA.MC', name: 'BBVA', asset: 'hisse', basePrice: 9.45, volatility: 0.013, drift: 0.0001, yahoo: 'BBVA.MC', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'IBE.MC', name: 'Iberdrola', asset: 'hisse', basePrice: 13.4, volatility: 0.008, drift: 0.00008, yahoo: 'IBE.MC', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'TEF.MC', name: 'Telefónica', asset: 'hisse', basePrice: 4.22, volatility: 0.009, drift: 0.00004, yahoo: 'TEF.MC', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'HEIA.AS', name: 'Heineken', asset: 'hisse', basePrice: 70.2, volatility: 0.01, drift: 0.00002, yahoo: 'HEIA.AS', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'AD.AS', name: 'Ahold Delhaize', asset: 'hisse', basePrice: 32.4, volatility: 0.009, drift: 0.00008, yahoo: 'AD.AS', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ASM.AS', name: 'ASM International', asset: 'hisse', basePrice: 548, volatility: 0.018, drift: 0.00018, yahoo: 'ASM.AS', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'BESI.AS', name: 'BE Semiconductor', asset: 'hisse', basePrice: 124, volatility: 0.02, drift: 0.00015, yahoo: 'BESI.AS', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'ABI.BR', name: 'AB InBev', asset: 'hisse', basePrice: 51.8, volatility: 0.01, drift: 0.00002, yahoo: 'ABI.BR', exchange: 'euronext', currency: 'EUR' },
  // İngiltere hisseleri (LSE, fiyatlar peni cinsindendir)
  { symbol: 'SHEL.L', name: 'Shell', asset: 'hisse', basePrice: 2685, volatility: 0.008, drift: 0.00008, yahoo: 'SHEL.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'HSBA.L', name: 'HSBC', asset: 'hisse', basePrice: 742, volatility: 0.008, drift: 0.00006, yahoo: 'HSBA.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'AZN.L', name: 'AstraZeneca', asset: 'hisse', basePrice: 10350, volatility: 0.008, drift: 0.0001, yahoo: 'AZN.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'BP.L', name: 'BP', asset: 'hisse', basePrice: 418, volatility: 0.009, drift: 0.00001, yahoo: 'BP.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'ULVR.L', name: 'Unilever', asset: 'hisse', basePrice: 4620, volatility: 0.007, drift: 0.00008, yahoo: 'ULVR.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'GSK.L', name: 'GSK', asset: 'hisse', basePrice: 1365, volatility: 0.009, drift: 0.00003, yahoo: 'GSK.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'RIO.L', name: 'Rio Tinto', asset: 'hisse', basePrice: 4880, volatility: 0.011, drift: 0.00004, yahoo: 'RIO.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'GLEN.L', name: 'Glencore', asset: 'hisse', basePrice: 378, volatility: 0.012, drift: 0.00003, yahoo: 'GLEN.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'BATS.L', name: 'British American Tobacco', asset: 'hisse', basePrice: 2940, volatility: 0.008, drift: 0.00006, yahoo: 'BATS.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'DGE.L', name: 'Diageo', asset: 'hisse', basePrice: 2410, volatility: 0.009, drift: 0.00002, yahoo: 'DGE.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'BARC.L', name: 'Barclays', asset: 'hisse', basePrice: 262, volatility: 0.012, drift: 0.00012, yahoo: 'BARC.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'LLOY.L', name: 'Lloyds Banking', asset: 'hisse', basePrice: 54.8, volatility: 0.011, drift: 0.00006, yahoo: 'LLOY.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'NWG.L', name: 'NatWest Group', asset: 'hisse', basePrice: 402, volatility: 0.012, drift: 0.00012, yahoo: 'NWG.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'VOD.L', name: 'Vodafone', asset: 'hisse', basePrice: 69.5, volatility: 0.011, drift: -0.00002, yahoo: 'VOD.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'RR.L', name: 'Rolls-Royce', asset: 'hisse', basePrice: 582, volatility: 0.015, drift: 0.00022, yahoo: 'RR.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'BA.L', name: 'BAE Systems', asset: 'hisse', basePrice: 1245, volatility: 0.01, drift: 0.00012, yahoo: 'BA.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'TSCO.L', name: 'Tesco', asset: 'hisse', basePrice: 364, volatility: 0.008, drift: 0.00008, yahoo: 'TSCO.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'LSEG.L', name: 'London Stock Exchange', asset: 'hisse', basePrice: 11250, volatility: 0.008, drift: 0.0001, yahoo: 'LSEG.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'REL.L', name: 'RELX', asset: 'hisse', basePrice: 3720, volatility: 0.008, drift: 0.0001, yahoo: 'REL.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'PRU.L', name: 'Prudential', asset: 'hisse', basePrice: 648, volatility: 0.012, drift: 0.00003, yahoo: 'PRU.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'IAG.L', name: 'IAG (British Airways)', asset: 'hisse', basePrice: 284, volatility: 0.016, drift: 0.00015, yahoo: 'IAG.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'EZJ.L', name: 'easyJet', asset: 'hisse', basePrice: 542, volatility: 0.016, drift: 0.00008, yahoo: 'EZJ.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'NG.L', name: 'National Grid', asset: 'hisse', basePrice: 978, volatility: 0.008, drift: 0.00004, yahoo: 'NG.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'AAL.L', name: 'Anglo American', asset: 'hisse', basePrice: 2450, volatility: 0.014, drift: 0.00006, yahoo: 'AAL.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'ANTO.L', name: 'Antofagasta', asset: 'hisse', basePrice: 1715, volatility: 0.015, drift: 0.00005, yahoo: 'ANTO.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'EXPN.L', name: 'Experian', asset: 'hisse', basePrice: 3740, volatility: 0.01, drift: 0.0001, yahoo: 'EXPN.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'CPG.L', name: 'Compass Group', asset: 'hisse', basePrice: 2660, volatility: 0.009, drift: 0.0001, yahoo: 'CPG.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'MKS.L', name: 'Marks & Spencer', asset: 'hisse', basePrice: 388, volatility: 0.014, drift: 0.00015, yahoo: 'MKS.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'OCDO.L', name: 'Ocado Group', asset: 'hisse', basePrice: 328, volatility: 0.024, drift: -0.00005, yahoo: 'OCDO.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'BT-A.L', name: 'BT Group', asset: 'hisse', basePrice: 152, volatility: 0.013, drift: 0.00008, yahoo: 'BT-A.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'STAN.L', name: 'Standard Chartered', asset: 'hisse', basePrice: 965, volatility: 0.012, drift: 0.00012, yahoo: 'STAN.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'AHT.L', name: 'Ashtead Group', asset: 'hisse', basePrice: 5840, volatility: 0.013, drift: 0.00008, yahoo: 'AHT.L', exchange: 'lse', currency: 'GBp' },
  // İsviçre hisseleri (SIX, CHF)
  { symbol: 'NESN.SW', name: 'Nestlé', asset: 'hisse', basePrice: 77.4, volatility: 0.007, drift: 0.00002, yahoo: 'NESN.SW', exchange: 'six', currency: 'CHF' },
  { symbol: 'ROG.SW', name: 'Roche', asset: 'hisse', basePrice: 256, volatility: 0.008, drift: 0.00006, yahoo: 'ROG.SW', exchange: 'six', currency: 'CHF' },
  { symbol: 'NOVN.SW', name: 'Novartis', asset: 'hisse', basePrice: 92.8, volatility: 0.008, drift: 0.00006, yahoo: 'NOVN.SW', exchange: 'six', currency: 'CHF' },
  { symbol: 'UBSG.SW', name: 'UBS Group', asset: 'hisse', basePrice: 28.4, volatility: 0.012, drift: 0.0001, yahoo: 'UBSG.SW', exchange: 'six', currency: 'CHF' },
  { symbol: 'ABBN.SW', name: 'ABB', asset: 'hisse', basePrice: 49.8, volatility: 0.01, drift: 0.00012, yahoo: 'ABBN.SW', exchange: 'six', currency: 'CHF' },
  { symbol: 'CFR.SW', name: 'Richemont', asset: 'hisse', basePrice: 132, volatility: 0.012, drift: 0.00008, yahoo: 'CFR.SW', exchange: 'six', currency: 'CHF' },
  { symbol: 'ZURN.SW', name: 'Zurich Insurance', asset: 'hisse', basePrice: 538, volatility: 0.007, drift: 0.0001, yahoo: 'ZURN.SW', exchange: 'six', currency: 'CHF' },
  { symbol: 'SREN.SW', name: 'Swiss Re', asset: 'hisse', basePrice: 131, volatility: 0.009, drift: 0.0001, yahoo: 'SREN.SW', exchange: 'six', currency: 'CHF' },
  { symbol: 'LOGN.SW', name: 'Logitech', asset: 'hisse', basePrice: 76.2, volatility: 0.014, drift: 0.00006, yahoo: 'LOGN.SW', exchange: 'six', currency: 'CHF' },
  { symbol: 'LONN.SW', name: 'Lonza Group', asset: 'hisse', basePrice: 542, volatility: 0.012, drift: 0.00008, yahoo: 'LONN.SW', exchange: 'six', currency: 'CHF' },
  // Japonya hisseleri (Tokyo, fiyatlar yen cinsindendir)
  { symbol: '7203.T', name: 'Toyota Motor', asset: 'hisse', basePrice: 2915, volatility: 0.011, drift: 0.00008, yahoo: '7203.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '6758.T', name: 'Sony Group', asset: 'hisse', basePrice: 3345, volatility: 0.013, drift: 0.0001, yahoo: '6758.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '7974.T', name: 'Nintendo', asset: 'hisse', basePrice: 9250, volatility: 0.012, drift: 0.0001, yahoo: '7974.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '9984.T', name: 'SoftBank Group', asset: 'hisse', basePrice: 8820, volatility: 0.02, drift: 0.00015, yahoo: '9984.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '6861.T', name: 'Keyence', asset: 'hisse', basePrice: 64800, volatility: 0.012, drift: 0.0001, yahoo: '6861.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '8035.T', name: 'Tokyo Electron', asset: 'hisse', basePrice: 24100, volatility: 0.018, drift: 0.00012, yahoo: '8035.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '8306.T', name: 'Mitsubishi UFJ', asset: 'hisse', basePrice: 1825, volatility: 0.012, drift: 0.00014, yahoo: '8306.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '8316.T', name: 'Sumitomo Mitsui', asset: 'hisse', basePrice: 3680, volatility: 0.012, drift: 0.00012, yahoo: '8316.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '9983.T', name: 'Fast Retailing (Uniqlo)', asset: 'hisse', basePrice: 52400, volatility: 0.013, drift: 0.00014, yahoo: '9983.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '6501.T', name: 'Hitachi', asset: 'hisse', basePrice: 3920, volatility: 0.013, drift: 0.00015, yahoo: '6501.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '7267.T', name: 'Honda Motor', asset: 'hisse', basePrice: 1410, volatility: 0.012, drift: 0.00005, yahoo: '7267.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '7201.T', name: 'Nissan Motor', asset: 'hisse', basePrice: 412, volatility: 0.016, drift: -0.00004, yahoo: '7201.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '6752.T', name: 'Panasonic', asset: 'hisse', basePrice: 1540, volatility: 0.013, drift: 0.00006, yahoo: '6752.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '7011.T', name: 'Mitsubishi Heavy', asset: 'hisse', basePrice: 2290, volatility: 0.016, drift: 0.0002, yahoo: '7011.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '8058.T', name: 'Mitsubishi Corp', asset: 'hisse', basePrice: 2610, volatility: 0.012, drift: 0.00008, yahoo: '8058.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '8031.T', name: 'Mitsui & Co', asset: 'hisse', basePrice: 3250, volatility: 0.012, drift: 0.00008, yahoo: '8031.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '4502.T', name: 'Takeda Pharma', asset: 'hisse', basePrice: 4180, volatility: 0.01, drift: 0.00004, yahoo: '4502.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '4568.T', name: 'Daiichi Sankyo', asset: 'hisse', basePrice: 4460, volatility: 0.013, drift: 0.0001, yahoo: '4568.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '9432.T', name: 'NTT', asset: 'hisse', basePrice: 158, volatility: 0.008, drift: 0.00003, yahoo: '9432.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '6857.T', name: 'Advantest', asset: 'hisse', basePrice: 8940, volatility: 0.02, drift: 0.00022, yahoo: '6857.T', exchange: 'tse', currency: 'JPY' },
  // Çin / Hong Kong hisseleri (HKEX, HKD)
  { symbol: '0700.HK', name: 'Tencent', asset: 'hisse', basePrice: 412, volatility: 0.015, drift: 0.00012, yahoo: '0700.HK', exchange: 'hkex', currency: 'HKD' },
  { symbol: '9988.HK', name: 'Alibaba HK', asset: 'hisse', basePrice: 86.5, volatility: 0.018, drift: 0.00008, yahoo: '9988.HK', exchange: 'hkex', currency: 'HKD' },
  { symbol: '1211.HK', name: 'BYD Company', asset: 'hisse', basePrice: 274, volatility: 0.017, drift: 0.00016, yahoo: '1211.HK', exchange: 'hkex', currency: 'HKD' },
  { symbol: '3690.HK', name: 'Meituan', asset: 'hisse', basePrice: 168, volatility: 0.02, drift: 0.00014, yahoo: '3690.HK', exchange: 'hkex', currency: 'HKD' },
  { symbol: '1810.HK', name: 'Xiaomi', asset: 'hisse', basePrice: 29.4, volatility: 0.019, drift: 0.00018, yahoo: '1810.HK', exchange: 'hkex', currency: 'HKD' },
  { symbol: '9618.HK', name: 'JD.com', asset: 'hisse', basePrice: 142, volatility: 0.019, drift: 0.00006, yahoo: '9618.HK', exchange: 'hkex', currency: 'HKD' },
  { symbol: '9888.HK', name: 'Baidu', asset: 'hisse', basePrice: 84.2, volatility: 0.018, drift: 0.00002, yahoo: '9888.HK', exchange: 'hkex', currency: 'HKD' },
  { symbol: '2318.HK', name: 'Ping An Insurance', asset: 'hisse', basePrice: 46.8, volatility: 0.014, drift: 0.00006, yahoo: '2318.HK', exchange: 'hkex', currency: 'HKD' },
  { symbol: '1299.HK', name: 'AIA Group', asset: 'hisse', basePrice: 57.5, volatility: 0.013, drift: 0.00004, yahoo: '1299.HK', exchange: 'hkex', currency: 'HKD' },
  { symbol: '0941.HK', name: 'China Mobile', asset: 'hisse', basePrice: 73.8, volatility: 0.009, drift: 0.00008, yahoo: '0941.HK', exchange: 'hkex', currency: 'HKD' },
  { symbol: '9999.HK', name: 'NetEase', asset: 'hisse', basePrice: 138, volatility: 0.016, drift: 0.00008, yahoo: '9999.HK', exchange: 'hkex', currency: 'HKD' },
  { symbol: '2015.HK', name: 'Li Auto', asset: 'hisse', basePrice: 91.4, volatility: 0.022, drift: 0.0001, yahoo: '2015.HK', exchange: 'hkex', currency: 'HKD' },
  // Güney Kore hisseleri (KRX, KRW)
  { symbol: '005930.KS', name: 'Samsung Electronics', asset: 'hisse', basePrice: 56200, volatility: 0.013, drift: 0.00005, yahoo: '005930.KS', exchange: 'krx', currency: 'KRW' },
  { symbol: '000660.KS', name: 'SK Hynix', asset: 'hisse', basePrice: 174500, volatility: 0.019, drift: 0.00016, yahoo: '000660.KS', exchange: 'krx', currency: 'KRW' },
  { symbol: '005380.KS', name: 'Hyundai Motor', asset: 'hisse', basePrice: 215000, volatility: 0.013, drift: 0.00008, yahoo: '005380.KS', exchange: 'krx', currency: 'KRW' },
  { symbol: '035420.KS', name: 'Naver', asset: 'hisse', basePrice: 198000, volatility: 0.015, drift: 0.00006, yahoo: '035420.KS', exchange: 'krx', currency: 'KRW' },
  { symbol: '035720.KS', name: 'Kakao', asset: 'hisse', basePrice: 41500, volatility: 0.017, drift: 0.00003, yahoo: '035720.KS', exchange: 'krx', currency: 'KRW' },
  { symbol: '000270.KS', name: 'Kia Corp', asset: 'hisse', basePrice: 97400, volatility: 0.013, drift: 0.00008, yahoo: '000270.KS', exchange: 'krx', currency: 'KRW' },
  { symbol: '051910.KS', name: 'LG Chem', asset: 'hisse', basePrice: 278000, volatility: 0.016, drift: 0.00002, yahoo: '051910.KS', exchange: 'krx', currency: 'KRW' },
  { symbol: '373220.KS', name: 'LG Energy Solution', asset: 'hisse', basePrice: 389000, volatility: 0.017, drift: 0.00004, yahoo: '373220.KS', exchange: 'krx', currency: 'KRW' },
  // İskandinavya hisseleri (OMX)
  { symbol: 'NOVO-B.CO', name: 'Novo Nordisk', asset: 'hisse', basePrice: 768, volatility: 0.013, drift: 0.00014, yahoo: 'NOVO-B.CO', exchange: 'omx', currency: 'DKK' },
  { symbol: 'MAERSK-B.CO', name: 'Maersk', asset: 'hisse', basePrice: 11850, volatility: 0.015, drift: 0.00006, yahoo: 'MAERSK-B.CO', exchange: 'omx', currency: 'DKK' },
  { symbol: 'CARL-B.CO', name: 'Carlsberg', asset: 'hisse', basePrice: 724, volatility: 0.01, drift: 0.00002, yahoo: 'CARL-B.CO', exchange: 'omx', currency: 'DKK' },
  { symbol: 'VOLV-B.ST', name: 'Volvo AB', asset: 'hisse', basePrice: 274, volatility: 0.011, drift: 0.00008, yahoo: 'VOLV-B.ST', exchange: 'omx', currency: 'SEK' },
  { symbol: 'ERIC-B.ST', name: 'Ericsson', asset: 'hisse', basePrice: 89.4, volatility: 0.013, drift: 0.0001, yahoo: 'ERIC-B.ST', exchange: 'omx', currency: 'SEK' },
  { symbol: 'ATCO-A.ST', name: 'Atlas Copco', asset: 'hisse', basePrice: 178, volatility: 0.011, drift: 0.0001, yahoo: 'ATCO-A.ST', exchange: 'omx', currency: 'SEK' },
  { symbol: 'ASSA-B.ST', name: 'Assa Abloy', asset: 'hisse', basePrice: 332, volatility: 0.01, drift: 0.00009, yahoo: 'ASSA-B.ST', exchange: 'omx', currency: 'SEK' },
  { symbol: 'HM-B.ST', name: 'H&M', asset: 'hisse', basePrice: 158, volatility: 0.013, drift: 0.00004, yahoo: 'HM-B.ST', exchange: 'omx', currency: 'SEK' },
  { symbol: 'NOKIA.HE', name: 'Nokia', asset: 'hisse', basePrice: 4.18, volatility: 0.012, drift: 0.00008, yahoo: 'NOKIA.HE', exchange: 'omx', currency: 'EUR' },
  { symbol: 'EQNR.OL', name: 'Equinor', asset: 'hisse', basePrice: 268, volatility: 0.011, drift: 0.00004, yahoo: 'EQNR.OL', exchange: 'omx', currency: 'NOK' },
  // Hindistan hisseleri (NSE, INR)
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries', asset: 'hisse', basePrice: 1295, volatility: 0.011, drift: 0.0001, yahoo: 'RELIANCE.NS', exchange: 'nse', currency: 'INR' },
  { symbol: 'TCS.NS', name: 'Tata Consultancy', asset: 'hisse', basePrice: 4320, volatility: 0.01, drift: 0.0001, yahoo: 'TCS.NS', exchange: 'nse', currency: 'INR' },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank', asset: 'hisse', basePrice: 1845, volatility: 0.01, drift: 0.0001, yahoo: 'HDFCBANK.NS', exchange: 'nse', currency: 'INR' },
  { symbol: 'INFY.NS', name: 'Infosys', asset: 'hisse', basePrice: 1910, volatility: 0.011, drift: 0.00012, yahoo: 'INFY.NS', exchange: 'nse', currency: 'INR' },
  { symbol: 'ICICIBANK.NS', name: 'ICICI Bank', asset: 'hisse', basePrice: 1315, volatility: 0.011, drift: 0.00012, yahoo: 'ICICIBANK.NS', exchange: 'nse', currency: 'INR' },
  { symbol: 'BHARTIARTL.NS', name: 'Bharti Airtel', asset: 'hisse', basePrice: 1610, volatility: 0.012, drift: 0.00014, yahoo: 'BHARTIARTL.NS', exchange: 'nse', currency: 'INR' },
  { symbol: 'SBIN.NS', name: 'State Bank of India', asset: 'hisse', basePrice: 848, volatility: 0.013, drift: 0.00012, yahoo: 'SBIN.NS', exchange: 'nse', currency: 'INR' },
  { symbol: 'TATAMOTORS.NS', name: 'Tata Motors', asset: 'hisse', basePrice: 812, volatility: 0.015, drift: 0.0001, yahoo: 'TATAMOTORS.NS', exchange: 'nse', currency: 'INR' },
  { symbol: 'LT.NS', name: 'Larsen & Toubro', asset: 'hisse', basePrice: 3780, volatility: 0.012, drift: 0.0001, yahoo: 'LT.NS', exchange: 'nse', currency: 'INR' },
  { symbol: 'WIPRO.NS', name: 'Wipro', asset: 'hisse', basePrice: 298, volatility: 0.013, drift: 0.0001, yahoo: 'WIPRO.NS', exchange: 'nse', currency: 'INR' },
  // Kanada hisseleri (TSX, CAD)
  { symbol: 'RY.TO', name: 'Royal Bank of Canada', asset: 'hisse', basePrice: 176, volatility: 0.008, drift: 0.0001, yahoo: 'RY.TO', exchange: 'tsx', currency: 'CAD' },
  { symbol: 'TD.TO', name: 'TD Bank', asset: 'hisse', basePrice: 78.4, volatility: 0.009, drift: 0.00004, yahoo: 'TD.TO', exchange: 'tsx', currency: 'CAD' },
  { symbol: 'SHOP.TO', name: 'Shopify TSX', asset: 'hisse', basePrice: 152, volatility: 0.018, drift: 0.00016, yahoo: 'SHOP.TO', exchange: 'tsx', currency: 'CAD' },
  { symbol: 'ENB.TO', name: 'Enbridge', asset: 'hisse', basePrice: 59.8, volatility: 0.008, drift: 0.00008, yahoo: 'ENB.TO', exchange: 'tsx', currency: 'CAD' },
  { symbol: 'CNQ.TO', name: 'Canadian Natural Res.', asset: 'hisse', basePrice: 47.2, volatility: 0.012, drift: 0.00006, yahoo: 'CNQ.TO', exchange: 'tsx', currency: 'CAD' },
  { symbol: 'CP.TO', name: 'CPKC Rail', asset: 'hisse', basePrice: 111, volatility: 0.01, drift: 0.00006, yahoo: 'CP.TO', exchange: 'tsx', currency: 'CAD' },
  { symbol: 'BMO.TO', name: 'Bank of Montreal', asset: 'hisse', basePrice: 136, volatility: 0.009, drift: 0.00008, yahoo: 'BMO.TO', exchange: 'tsx', currency: 'CAD' },
  { symbol: 'ABX.TO', name: 'Barrick Gold', asset: 'hisse', basePrice: 24.8, volatility: 0.014, drift: 0.00005, yahoo: 'ABX.TO', exchange: 'tsx', currency: 'CAD' },
  // Avustralya hisseleri (ASX, AUD)
  { symbol: 'BHP.AX', name: 'BHP Group', asset: 'hisse', basePrice: 40.2, volatility: 0.011, drift: 0.00004, yahoo: 'BHP.AX', exchange: 'asx', currency: 'AUD' },
  { symbol: 'CBA.AX', name: 'Commonwealth Bank', asset: 'hisse', basePrice: 158, volatility: 0.009, drift: 0.00012, yahoo: 'CBA.AX', exchange: 'asx', currency: 'AUD' },
  { symbol: 'CSL.AX', name: 'CSL Ltd', asset: 'hisse', basePrice: 282, volatility: 0.01, drift: 0.00006, yahoo: 'CSL.AX', exchange: 'asx', currency: 'AUD' },
  { symbol: 'NAB.AX', name: 'National Australia Bank', asset: 'hisse', basePrice: 39.4, volatility: 0.009, drift: 0.00008, yahoo: 'NAB.AX', exchange: 'asx', currency: 'AUD' },
  { symbol: 'FMG.AX', name: 'Fortescue', asset: 'hisse', basePrice: 19.6, volatility: 0.015, drift: 0.00002, yahoo: 'FMG.AX', exchange: 'asx', currency: 'AUD' },
  { symbol: 'WES.AX', name: 'Wesfarmers', asset: 'hisse', basePrice: 72.8, volatility: 0.009, drift: 0.00008, yahoo: 'WES.AX', exchange: 'asx', currency: 'AUD' },
  { symbol: 'WDS.AX', name: 'Woodside Energy', asset: 'hisse', basePrice: 24.6, volatility: 0.012, drift: 0.00002, yahoo: 'WDS.AX', exchange: 'asx', currency: 'AUD' },
  { symbol: 'MQG.AX', name: 'Macquarie Group', asset: 'hisse', basePrice: 231, volatility: 0.011, drift: 0.0001, yahoo: 'MQG.AX', exchange: 'asx', currency: 'AUD' },
  // Brezilya hisseleri (B3, BRL)
  { symbol: 'PETR4.SA', name: 'Petrobras', asset: 'hisse', basePrice: 38.4, volatility: 0.015, drift: 0.00008, yahoo: 'PETR4.SA', exchange: 'b3', currency: 'BRL' },
  { symbol: 'VALE3.SA', name: 'Vale', asset: 'hisse', basePrice: 57.6, volatility: 0.014, drift: 0.00004, yahoo: 'VALE3.SA', exchange: 'b3', currency: 'BRL' },
  { symbol: 'ITUB4.SA', name: 'Itaú Unibanco', asset: 'hisse', basePrice: 33.8, volatility: 0.011, drift: 0.00008, yahoo: 'ITUB4.SA', exchange: 'b3', currency: 'BRL' },
  { symbol: 'WEGE3.SA', name: 'WEG', asset: 'hisse', basePrice: 54.2, volatility: 0.013, drift: 0.00014, yahoo: 'WEGE3.SA', exchange: 'b3', currency: 'BRL' },
  { symbol: 'ABEV3.SA', name: 'Ambev', asset: 'hisse', basePrice: 12.8, volatility: 0.012, drift: 0.00002, yahoo: 'ABEV3.SA', exchange: 'b3', currency: 'BRL' },
  { symbol: 'BBAS3.SA', name: 'Banco do Brasil', asset: 'hisse', basePrice: 25.9, volatility: 0.012, drift: 0.00006, yahoo: 'BBAS3.SA', exchange: 'b3', currency: 'BRL' },
];

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rnd: () => number) {
  let u = 0, v = 0;
  while (!u) u = rnd();
  while (!v) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function generateCandles(def: SymbolDef, tf: Timeframe, count = 220): Candle[] {
  const meta = TIMEFRAMES.find((t) => t.id === tf)!;
  const rnd = mulberry32(hashSeed(def.symbol + tf));
  const now = Math.floor(Date.now() / 1000);
  const end = now - (now % meta.seconds);
  const candles: Candle[] = [];
  // Başlangıç fiyatı: son fiyat referanstan geri hesaplanır
  let price = def.basePrice * (1 - def.drift * count * 0.5);
  let regime = def.drift;
  for (let i = 0; i < count; i++) {
    // Rejim değişimi: her ~40 mumda trend yönü/sıklığı değişir
    if (i % 40 === 0) regime = def.drift + (rnd() - 0.5) * def.volatility * 0.9;
    const seasonal = tf === '1D' ? 0 : Math.sin((i / count) * Math.PI * 2) * def.volatility * 0.15;
    const ret = regime + seasonal + gauss(rnd) * def.volatility;
    const open = price;
    const close = Math.max(open * (1 + ret), open * 0.5);
    const high = Math.max(open, close) * (1 + Math.abs(gauss(rnd)) * def.volatility * 0.55);
    const low = Math.min(open, close) * (1 - Math.abs(gauss(rnd)) * def.volatility * 0.55);
    const volume = (0.5 + rnd() * 1.5) * (1 + Math.abs(ret) / def.volatility) * 1000;
    candles.push({ time: end - (count - 1 - i) * meta.seconds, open, high, low, close, volume });
    price = close;
  }
  // Son fiyatı baz fiyata yaklaştır (ölçekleme)
  const scale = def.basePrice / candles[candles.length - 1].close;
  return candles.map((c) => ({ ...c, open: c.open * scale, high: c.high * scale, low: c.low * scale, close: c.close * scale }));
}

async function fetchBinance(def: SymbolDef, tf: Timeframe, limit = 220): Promise<Candle[] | null> {
  if (!def.binance) return null;
  const meta = TIMEFRAMES.find((t) => t.id === tf)!;
  const pages = limit > 1000 ? Math.min(3, Math.ceil(limit / 1000)) : 1;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), pages > 1 ? 9000 : 5500);
    let all: Candle[] = [];
    let endTime: number | undefined = undefined;
    for (let p = 0; p < pages; p++) {
      const qs = new URLSearchParams({
        symbol: def.binance,
        interval: meta.binance,
        limit: String(Math.min(1000, limit)),
      });
      if (endTime !== undefined) qs.set('endTime', String(endTime));
      const res = await fetch(`https://api.binance.com/api/v3/klines?${qs.toString()}`, { signal: ctrl.signal });
      if (!res.ok) break;
      const rows: any[] = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) break;
      const mapped: Candle[] = rows.map((r) => ({
        time: Math.floor(r[0] / 1000),
        open: parseFloat(r[1]), high: parseFloat(r[2]), low: parseFloat(r[3]), close: parseFloat(r[4]),
        volume: parseFloat(r[5]),
      }));
      all = mapped.concat(all);
      if (rows.length < 1000) break;
      endTime = Number(rows[0][0]) - 1;
    }
    clearTimeout(t);
    if (all.length < 30) return null;
    // Tekrarlı zaman damgalarını temizle ve kronolojik sırala
    const seen = new Set<number>();
    const deduped: Candle[] = [];
    for (const c of all) {
      if (seen.has(c.time)) continue;
      seen.add(c.time);
      deduped.push(c);
    }
    deduped.sort((a, b) => a.time - b.time);
    return deduped.slice(-limit);
  } catch {
    return null;
  }
}

/** Yahoo Finance anahtarsız v8 chart endpoint — hisse/forex/emtia için gerçek OHLCV. */
const YAHOO_CFG: Record<Timeframe, { range: string; interval: string; agg4h?: boolean }> = {
  '1m': { range: '1d', interval: '1m' },
  '5m': { range: '5d', interval: '5m' },
  '15m': { range: '5d', interval: '15m' },
  '1h': { range: '1mo', interval: '60m' },
  '4h': { range: '60d', interval: '60m', agg4h: true },
  '1D': { range: '2y', interval: '1d' },
};

const YAHOO_CFG_DEEP: Record<Timeframe, { range: string; interval: string; agg4h?: boolean }> = {
  '1m': { range: '7d', interval: '1m' },
  '5m': { range: '60d', interval: '5m' },
  '15m': { range: '60d', interval: '15m' },
  '1h': { range: '2y', interval: '60m' },
  '4h': { range: '2y', interval: '60m', agg4h: true },
  '1D': { range: '10y', interval: '1d' },
};

async function fetchYahooProxy(ticker: string, range: string, interval: string, signal: AbortSignal) {
  const res = await fetch(
    `/api/quotes?symbol=${encodeURIComponent(ticker)}&range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}`,
    { signal }
  );
  if (!res.ok) return null;
  const json = await res.json();
  return json?.chart?.result?.[0] ? json : null;
}

async function fetchYahooHost(host: string, ticker: string, range: string, interval: string, signal: AbortSignal) {
  const res = await fetch(
    `https://${host}/v8/finance/chart/${encodeURIComponent(ticker)}?range=${range}&interval=${interval}&events=history&includePrePost=false`,
    { signal }
  );
  if (!res.ok) return null;
  return res.json();
}

let yahooConsecutiveFails = 0;
let yahooBlockedUntil = 0;

async function fetchYahoo(def: SymbolDef, tf: Timeframe, bypassBreaker = false, fullHistory = false): Promise<Candle[] | null> {
  if (!def.yahoo) return null;
  if (!bypassBreaker && Date.now() < yahooBlockedUntil) return null;
  const cfg = fullHistory ? YAHOO_CFG_DEEP[tf] : YAHOO_CFG[tf];
  const maxBars = fullHistory ? 4000 : 220;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), fullHistory ? 10500 : 5000);
    let json: any = null;
    try { json = await fetchYahooProxy(def.yahoo, cfg.range, cfg.interval, ctrl.signal); } catch { json = null; }
    if (!json) {
      for (const host of ['query1.finance.yahoo.com', 'query2.finance.yahoo.com']) {
        try { json = await fetchYahooHost(host, def.yahoo, cfg.range, cfg.interval, ctrl.signal); } catch { json = null; }
        if (json) break;
      }
    }
    clearTimeout(t);
    const r = json?.chart?.result?.[0];
    const ts: number[] | undefined = r?.timestamp;
    const q = r?.indicators?.quote?.[0];
    if (!ts || !q || ts.length < 30) {
      if (!bypassBreaker) {
        yahooConsecutiveFails++;
        if (yahooConsecutiveFails >= 6) yahooBlockedUntil = Date.now() + 60_000;
      }
      return null;
    }
    yahooConsecutiveFails = 0;
    yahooBlockedUntil = 0;
    let rows: Candle[] = [];
    for (let i = 0; i < ts.length; i++) {
      const open = q.open?.[i], high = q.high?.[i], low = q.low?.[i], close = q.close?.[i];
      if (![open, high, low, close].every((n: any) => typeof n === 'number' && Number.isFinite(n))) continue;
      rows.push({
        time: ts[i], open, high, low, close,
        volume: typeof q.volume?.[i] === 'number' && Number.isFinite(q.volume[i]) ? q.volume[i] : 0,
      });
    }
    if (cfg.agg4h) {
      // Yahoo 4 saatlik vade vermez → 1sa mumları 4'lü grupla birleştir (son gruptan hizalı)
      const out: Candle[] = [];
      for (let end = rows.length; end - 4 >= 0; end -= 4) {
        const g = rows.slice(end - 4, end);
        out.unshift({
          time: g[0].time, open: g[0].open,
          high: Math.max(...g.map((x) => x.high)), low: Math.min(...g.map((x) => x.low)),
          close: g[3].close, volume: g.reduce((a, x) => a + x.volume, 0),
        });
      }
      rows = out;
    }
    return rows.length >= 30 ? rows.slice(-maxBars) : null;
  } catch {
    if (!bypassBreaker) {
      yahooConsecutiveFails++;
      if (yahooConsecutiveFails >= 6) yahooBlockedUntil = Date.now() + 60_000;
    }
    return null;
  }
}

export interface LoadedData { candles: Candle[]; source: 'canlı' | 'simüle'; }

/** Aynı sembol+vade için kısa süreli önbellek (taraflar arası istek fırtınasını önler) */
const candleCache = new Map<string, { at: number; data: LoadedData }>();
const CACHE_TTL_MS = 90_000;

export async function loadCandles(def: SymbolDef, tf: Timeframe, opts?: { bypassBreaker?: boolean; fullHistory?: boolean }): Promise<LoadedData> {
  const full = !!opts?.fullHistory;
  const key = `${def.symbol}:${tf}:${full ? 'deep' : 'fast'}`;
  const hit = candleCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS && (!opts?.bypassBreaker || hit.data.source === 'canlı')) return hit.data;

  let data: LoadedData | null = null;
  const binance = await fetchBinance(def, tf, full ? 2500 : 220);
  if (binance && binance.length >= 30) data = { candles: binance, source: 'canlı' };
  if (!data) {
    const yahoo = await fetchYahoo(def, tf, !!opts?.bypassBreaker, full);
    if (yahoo && yahoo.length >= 30) data = { candles: yahoo, source: 'canlı' };
  }
  if (!data) data = { candles: generateCandles(def, tf, full ? 2000 : 220), source: 'simüle' };
  candleCache.set(key, { at: Date.now(), data });
  return data;
}

export function fmtPrice(n: number): string {
  const digits = n < 1 ? 4 : n < 100 ? 2 : 2;
  return n.toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtTime(unixSec: number, tf: Timeframe): string {
  const d = new Date(unixSec * 1000);
  if (tf === '1D') return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
  return d.toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
