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
  { symbol: 'XAU/USD', name: 'Altın (Ons)', asset: 'emtia', basePrice: 2645, volatility: 0.004, drift: 0.0001, yahoo: 'GC=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'XAG/USD', name: 'Gümüş (Ons)', asset: 'emtia', basePrice: 30.8, volatility: 0.007, drift: 0.0001, yahoo: 'SI=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'BRENT', name: 'Brent Petrol', asset: 'emtia', basePrice: 72.4, volatility: 0.008, drift: 0.00005, yahoo: 'BZ=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'CL/USD', name: 'WTI Ham Petrol', asset: 'emtia', basePrice: 69.1, volatility: 0.009, drift: 0.00004, yahoo: 'CL=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'NG/USD', name: 'Doğalgaz', asset: 'emtia', basePrice: 3.1, volatility: 0.018, drift: 0.00002, yahoo: 'NG=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'HG/USD', name: 'Bakır (Libre)', asset: 'emtia', basePrice: 4.15, volatility: 0.009, drift: 0.00005, yahoo: 'HG=F', exchange: 'commodity', currency: 'USD' },
  // Dünya endeksleri (Yahoo anahtarsız)
  { symbol: 'SPX', name: 'S&P 500 · ABD', asset: 'endeks', basePrice: 5970, volatility: 0.005, drift: 0.00012, yahoo: '^GSPC', exchange: 'us', currency: 'USD' },
  { symbol: 'IXIC', name: 'Nasdaq Bileşik · ABD', asset: 'endeks', basePrice: 19280, volatility: 0.007, drift: 0.00015, yahoo: '^IXIC', exchange: 'us', currency: 'USD' },
  { symbol: 'DAX', name: 'DAX 40 · Almanya', asset: 'endeks', basePrice: 21400, volatility: 0.006, drift: 0.00012, yahoo: '^GDAXI', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'CAC40', name: 'CAC 40 · Fransa', asset: 'endeks', basePrice: 7420, volatility: 0.006, drift: 0.00009, yahoo: '^FCHI', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'FTSE100', name: 'FTSE 100 · İngiltere', asset: 'endeks', basePrice: 8260, volatility: 0.005, drift: 0.00005, yahoo: '^FTSE', exchange: 'lse', currency: 'GBP' },
  { symbol: 'STOXX50E', name: 'Euro Stoxx 50 · Avrupa', asset: 'endeks', basePrice: 4890, volatility: 0.006, drift: 0.0001, yahoo: '^STOXX50E', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'N225', name: 'Nikkei 225 · Japonya', asset: 'endeks', basePrice: 39280, volatility: 0.009, drift: 0.0001, yahoo: '^N225', exchange: 'tse', currency: 'JPY' },
  // ABD hisseleri
  { symbol: 'AAPL', name: 'Apple', asset: 'hisse', basePrice: 232, volatility: 0.008, drift: 0.00015, yahoo: 'AAPL', exchange: 'us', currency: 'USD' },
  { symbol: 'MSFT', name: 'Microsoft', asset: 'hisse', basePrice: 428, volatility: 0.007, drift: 0.00015, yahoo: 'MSFT', exchange: 'us', currency: 'USD' },
  { symbol: 'NVDA', name: 'NVIDIA', asset: 'hisse', basePrice: 138, volatility: 0.016, drift: 0.0004, yahoo: 'NVDA', exchange: 'us', currency: 'USD' },
  { symbol: 'TSLA', name: 'Tesla', asset: 'hisse', basePrice: 342, volatility: 0.02, drift: 0.0002, yahoo: 'TSLA', exchange: 'us', currency: 'USD' },
  { symbol: 'AMZN', name: 'Amazon', asset: 'hisse', basePrice: 201, volatility: 0.009, drift: 0.00015, yahoo: 'AMZN', exchange: 'us', currency: 'USD' },
  { symbol: 'META', name: 'Meta', asset: 'hisse', basePrice: 585, volatility: 0.011, drift: 0.0002, yahoo: 'META', exchange: 'us', currency: 'USD' },
  { symbol: 'GOOGL', name: 'Alphabet', asset: 'hisse', basePrice: 172, volatility: 0.009, drift: 0.00012, yahoo: 'GOOGL', exchange: 'us', currency: 'USD' },
  { symbol: 'AMD', name: 'AMD', asset: 'hisse', basePrice: 122, volatility: 0.014, drift: 0.0002, yahoo: 'AMD', exchange: 'us', currency: 'USD' },
  { symbol: 'NFLX', name: 'Netflix', asset: 'hisse', basePrice: 680, volatility: 0.012, drift: 0.00015, yahoo: 'NFLX', exchange: 'us', currency: 'USD' },
  { symbol: 'DIS', name: 'Walt Disney', asset: 'hisse', basePrice: 98, volatility: 0.011, drift: 0.00005, yahoo: 'DIS', exchange: 'us', currency: 'USD' },
  { symbol: 'INTC', name: 'Intel', asset: 'hisse', basePrice: 22, volatility: 0.016, drift: -0.0001, yahoo: 'INTC', exchange: 'us', currency: 'USD' },
  { symbol: 'CSCO', name: 'Cisco', asset: 'hisse', basePrice: 58, volatility: 0.01, drift: 0.00005, yahoo: 'CSCO', exchange: 'us', currency: 'USD' },
  { symbol: 'V', name: 'Visa', asset: 'hisse', basePrice: 285, volatility: 0.009, drift: 0.0001, yahoo: 'V', exchange: 'us', currency: 'USD' },
  { symbol: 'MA', name: 'Mastercard', asset: 'hisse', basePrice: 495, volatility: 0.009, drift: 0.0001, yahoo: 'MA', exchange: 'us', currency: 'USD' },
  { symbol: 'JPM', name: 'JPMorgan Chase', asset: 'hisse', basePrice: 210, volatility: 0.01, drift: 0.0001, yahoo: 'JPM', exchange: 'us', currency: 'USD' },
  { symbol: 'WMT', name: 'Walmart', asset: 'hisse', basePrice: 72, volatility: 0.008, drift: 0.00005, yahoo: 'WMT', exchange: 'us', currency: 'USD' },
  { symbol: 'PG', name: 'Procter & Gamble', asset: 'hisse', basePrice: 158, volatility: 0.007, drift: 0.00005, yahoo: 'PG', exchange: 'us', currency: 'USD' },
  { symbol: 'XOM', name: 'Exxon Mobil', asset: 'hisse', basePrice: 112, volatility: 0.01, drift: 0.00005, yahoo: 'XOM', exchange: 'us', currency: 'USD' },
  { symbol: 'JNJ', name: 'Johnson & Johnson', asset: 'hisse', basePrice: 152, volatility: 0.009, drift: 0.00005, yahoo: 'JNJ', exchange: 'us', currency: 'USD' },
  { symbol: 'HD', name: 'Home Depot', asset: 'hisse', basePrice: 365, volatility: 0.009, drift: 0.00005, yahoo: 'HD', exchange: 'us', currency: 'USD' },
  { symbol: 'VZ', name: 'Verizon', asset: 'hisse', basePrice: 41, volatility: 0.01, drift: 0.00002, yahoo: 'VZ', exchange: 'us', currency: 'USD' },
  { symbol: 'PFE', name: 'Pfizer', asset: 'hisse', basePrice: 27, volatility: 0.012, drift: -0.0001, yahoo: 'PFE', exchange: 'us', currency: 'USD' },
  { symbol: 'KO', name: 'Coca-Cola', asset: 'hisse', basePrice: 64, volatility: 0.007, drift: 0.00003, yahoo: 'KO', exchange: 'us', currency: 'USD' },
  { symbol: 'PEP', name: 'PepsiCo', asset: 'hisse', basePrice: 168, volatility: 0.007, drift: 0.00003, yahoo: 'PEP', exchange: 'us', currency: 'USD' },
  { symbol: 'NKE', name: 'Nike', asset: 'hisse', basePrice: 72, volatility: 0.011, drift: -0.0002, yahoo: 'NKE', exchange: 'us', currency: 'USD' },
  { symbol: 'BA', name: 'Boeing', asset: 'hisse', basePrice: 165, volatility: 0.015, drift: -0.0001, yahoo: 'BA', exchange: 'us', currency: 'USD' },
  { symbol: 'CAT', name: 'Caterpillar', asset: 'hisse', basePrice: 340, volatility: 0.011, drift: 0.00005, yahoo: 'CAT', exchange: 'us', currency: 'USD' },
  { symbol: 'GS', name: 'Goldman Sachs', asset: 'hisse', basePrice: 580, volatility: 0.01, drift: 0.00005, yahoo: 'GS', exchange: 'us', currency: 'USD' },
  { symbol: 'AXP', name: 'American Express', asset: 'hisse', basePrice: 240, volatility: 0.01, drift: 0.00005, yahoo: 'AXP', exchange: 'us', currency: 'USD' },
  { symbol: 'UNH', name: 'UnitedHealth', asset: 'hisse', basePrice: 510, volatility: 0.008, drift: 0.00005, yahoo: 'UNH', exchange: 'us', currency: 'USD' },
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
  { symbol: 'ISCTR', name: 'İş Bankası', asset: 'hisse', basePrice: 12.5, volatility: 0.016, drift: 0.00015, yahoo: 'ISCTR.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TCELL', name: 'Turkcell', asset: 'hisse', basePrice: 108, volatility: 0.013, drift: 0.00015, yahoo: 'TCELL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'EKGYO', name: 'Emlak Konut', asset: 'hisse', basePrice: 7.2, volatility: 0.018, drift: 0.0001, yahoo: 'EKGYO.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'PETKM', name: 'Petkim', asset: 'hisse', basePrice: 26, volatility: 0.017, drift: 0.0001, yahoo: 'PETKM.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'MGROS', name: 'Migros', asset: 'hisse', basePrice: 330, volatility: 0.012, drift: 0.0001, yahoo: 'MGROS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TOASO', name: 'Tofaş', asset: 'hisse', basePrice: 265, volatility: 0.013, drift: 0.00015, yahoo: 'TOASO.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'YKBNK', name: 'Yapı Kredi', asset: 'hisse', basePrice: 9.8, volatility: 0.017, drift: 0.00015, yahoo: 'YKBNK.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'HALKB', name: 'Halkbank', asset: 'hisse', basePrice: 9.1, volatility: 0.017, drift: 0.0001, yahoo: 'HALKB.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'EREGL', name: 'Ereğli Demir', asset: 'hisse', basePrice: 41, volatility: 0.015, drift: 0.0001, yahoo: 'EREGL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'CCOLA', name: 'Coca-Cola İçecek', asset: 'hisse', basePrice: 195, volatility: 0.011, drift: 0.0001, yahoo: 'CCOLA.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'PGSUS', name: 'Pegasus', asset: 'hisse', basePrice: 430, volatility: 0.015, drift: 0.00015, yahoo: 'PGSUS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'AEFES', name: 'Anadolu Efes', asset: 'hisse', basePrice: 135, volatility: 0.013, drift: 0.0001, yahoo: 'AEFES.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'KOZAA', name: 'Koza Altın', asset: 'hisse', basePrice: 290, volatility: 0.016, drift: 0.0001, yahoo: 'KOZAA.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'DOHOL', name: 'Doğuş Holding', asset: 'hisse', basePrice: 66, volatility: 0.014, drift: 0.0001, yahoo: 'DOHOL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'SAHOL', name: 'Şakire Holding / Sabancı', asset: 'hisse', basePrice: 78, volatility: 0.013, drift: 0.0001, yahoo: 'SAHOL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'KCHOL', name: 'Koç Holding', asset: 'hisse', basePrice: 310, volatility: 0.013, drift: 0.0001, yahoo: 'KCHOL.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TATGD', name: 'Tat Gıda', asset: 'hisse', basePrice: 195, volatility: 0.016, drift: 0.0001, yahoo: 'TATGD.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ULKER', name: 'Ülker Bisküvi', asset: 'hisse', basePrice: 115, volatility: 0.012, drift: 0.0001, yahoo: 'ULKER.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'BURCE', name: 'Burçelik', asset: 'hisse', basePrice: 42, volatility: 0.018, drift: 0.0001, yahoo: 'BURCE.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'SASA', name: 'SASA', asset: 'hisse', basePrice: 18, volatility: 0.017, drift: 0.0001, yahoo: 'SASA.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'CIMSA', name: 'Çimsa Çimento', asset: 'hisse', basePrice: 135, volatility: 0.014, drift: 0.0001, yahoo: 'CIMSA.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'AKCNS', name: 'Akçansa Çimento', asset: 'hisse', basePrice: 165, volatility: 0.013, drift: 0.0001, yahoo: 'AKCNS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ISGYO', name: 'İş GYO', asset: 'hisse', basePrice: 10, volatility: 0.019, drift: 0.0001, yahoo: 'ISGYO.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'EGGUB', name: 'Emlak Konut GYO', asset: 'hisse', basePrice: 7, volatility: 0.018, drift: 0.0001, yahoo: 'EGGUB.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'DMSAS', name: 'Dımtaş', asset: 'hisse', basePrice: 30, volatility: 0.018, drift: 0.0001, yahoo: 'DMSAS.IS', exchange: 'bist', currency: 'TRY' },
  // Almanya hisseleri (XETRA)
  { symbol: 'SAP.DE', name: 'SAP SE', asset: 'hisse', basePrice: 231, volatility: 0.009, drift: 0.00012, yahoo: 'SAP.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'SIE.DE', name: 'Siemens', asset: 'hisse', basePrice: 176, volatility: 0.008, drift: 0.0001, yahoo: 'SIE.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'ALV.DE', name: 'Allianz', asset: 'hisse', basePrice: 298, volatility: 0.007, drift: 0.0001, yahoo: 'ALV.DE', exchange: 'xetra', currency: 'EUR' },
  { symbol: 'MBG.DE', name: 'Mercedes-Benz', asset: 'hisse', basePrice: 58.4, volatility: 0.011, drift: 0.00002, yahoo: 'MBG.DE', exchange: 'xetra', currency: 'EUR' },
  // Fransa hisseleri (Euronext Paris)
  { symbol: 'MC.PA', name: 'LVMH', asset: 'hisse', basePrice: 628, volatility: 0.009, drift: 0.00008, yahoo: 'MC.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'AIR.PA', name: 'Airbus', asset: 'hisse', basePrice: 158, volatility: 0.009, drift: 0.0001, yahoo: 'AIR.PA', exchange: 'euronext', currency: 'EUR' },
  { symbol: 'TTE.PA', name: 'TotalEnergies', asset: 'hisse', basePrice: 55.2, volatility: 0.008, drift: 0.00002, yahoo: 'TTE.PA', exchange: 'euronext', currency: 'EUR' },
  // İngiltere hisseleri (LSE, fiyatlar peni cinsindendir)
  { symbol: 'SHEL.L', name: 'Shell', asset: 'hisse', basePrice: 2685, volatility: 0.008, drift: 0.00008, yahoo: 'SHEL.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'HSBA.L', name: 'HSBC', asset: 'hisse', basePrice: 742, volatility: 0.008, drift: 0.00006, yahoo: 'HSBA.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'AZN.L', name: 'AstraZeneca', asset: 'hisse', basePrice: 10350, volatility: 0.008, drift: 0.0001, yahoo: 'AZN.L', exchange: 'lse', currency: 'GBp' },
  { symbol: 'BP.L', name: 'BP', asset: 'hisse', basePrice: 418, volatility: 0.009, drift: 0.00001, yahoo: 'BP.L', exchange: 'lse', currency: 'GBp' },
  // Japonya hisseleri (Tokyo, fiyatlar yen cinsindendir)
  { symbol: '7203.T', name: 'Toyota Motor', asset: 'hisse', basePrice: 2915, volatility: 0.011, drift: 0.00008, yahoo: '7203.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '6758.T', name: 'Sony Group', asset: 'hisse', basePrice: 3345, volatility: 0.013, drift: 0.0001, yahoo: '6758.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '7974.T', name: 'Nintendo', asset: 'hisse', basePrice: 9250, volatility: 0.012, drift: 0.0001, yahoo: '7974.T', exchange: 'tse', currency: 'JPY' },
  { symbol: '9984.T', name: 'SoftBank Group', asset: 'hisse', basePrice: 8820, volatility: 0.02, drift: 0.00015, yahoo: '9984.T', exchange: 'tse', currency: 'JPY' },
  // Ek kripto
  { symbol: 'DOT/USDT', name: 'Polkadot', asset: 'kripto', basePrice: 6.4, volatility: 0.025, drift: 0.0002, binance: 'DOTUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'MATIC/USDT', name: 'Polygon', asset: 'kripto', basePrice: 0.72, volatility: 0.028, drift: 0.0002, binance: 'MATICUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'TRX/USDT', name: 'Tron', asset: 'kripto', basePrice: 0.25, volatility: 0.02, drift: 0.0001, binance: 'TRXUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'LTC/USDT', name: 'Litecoin', asset: 'kripto', basePrice: 92, volatility: 0.02, drift: 0.0001, binance: 'LTCUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'BCH/USDT', name: 'Bitcoin Cash', asset: 'kripto', basePrice: 420, volatility: 0.022, drift: 0.0001, binance: 'BCHUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'ETC/USDT', name: 'Ethereum Classic', asset: 'kripto', basePrice: 24, volatility: 0.024, drift: 0.0001, binance: 'ETCUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'XLM/USDT', name: 'Stellar', asset: 'kripto', basePrice: 0.12, volatility: 0.026, drift: 0.0001, binance: 'XLMUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'FIL/USDT', name: 'Filecoin', asset: 'kripto', basePrice: 5.2, volatility: 0.026, drift: 0.0001, binance: 'FILUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'EOS/USDT', name: 'EOS', asset: 'kripto', basePrice: 0.55, volatility: 0.026, drift: 0.0001, binance: 'EOSUSDT', exchange: 'binance', currency: 'USDT' },
  { symbol: 'AAVE/USDT', name: 'Aave', asset: 'kripto', basePrice: 88, volatility: 0.024, drift: 0.0001, binance: 'AAVEUSDT', exchange: 'binance', currency: 'USDT' },
  // Ek forex
  { symbol: 'AUD/JPY', name: 'Avustralya Doları / Yen', asset: 'forex', basePrice: 99.0, volatility: 0.002, drift: 0.00001, yahoo: 'AUDJPY=X', exchange: 'fx', currency: 'JPY' },
  { symbol: 'NZD/USD', name: 'Yeni Zelanda Doları / Dolar', asset: 'forex', basePrice: 0.59, volatility: 0.0022, drift: 0.00001, yahoo: 'NZDUSD=X', exchange: 'fx', currency: 'USD' },
  { symbol: 'USD/CNY', name: 'Dolar / Çin Yuanı', asset: 'forex', basePrice: 7.25, volatility: 0.0015, drift: 0.00002, yahoo: 'USDCNY=X', exchange: 'fx', currency: 'CNY' },
  { symbol: 'EUR/CHF', name: 'Euro / İsvicre Frangı', asset: 'forex', basePrice: 0.93, volatility: 0.0015, drift: 0.00001, yahoo: 'EURCHF=X', exchange: 'fx', currency: 'CHF' },
  { symbol: 'GBP/CHF', name: 'Sterlin / İsvicre Frangı', asset: 'forex', basePrice: 1.11, volatility: 0.0018, drift: 0.00001, yahoo: 'GBPCHF=X', exchange: 'fx', currency: 'CHF' },
  { symbol: 'CAD/JPY', name: 'Kanada Doları / Yen', asset: 'forex', basePrice: 113.0, volatility: 0.0019, drift: 0.00001, yahoo: 'CADJPY=X', exchange: 'fx', currency: 'JPY' },
  { symbol: 'EUR/NZD', name: 'Euro / Yeni Zelanda Doları', asset: 'forex', basePrice: 1.79, volatility: 0.0021, drift: 0.00001, yahoo: 'EURNZD=X', exchange: 'fx', currency: 'NZD' },
  { symbol: 'AUD/NZD', name: 'Avustralya Doları / Yeni Zelanda Doları', asset: 'forex', basePrice: 1.08, volatility: 0.002, drift: 0.00001, yahoo: 'AUDNZD=X', exchange: 'fx', currency: 'NZD' },
  { symbol: 'CHF/JPY', name: 'İsvicre Frangı / Yen', asset: 'forex', basePrice: 173.0, volatility: 0.0019, drift: 0.00001, yahoo: 'CHFJPY=X', exchange: 'fx', currency: 'JPY' },
  { symbol: 'GBP/AUD', name: 'Sterlin / Avustralya Doları', asset: 'forex', basePrice: 1.97, volatility: 0.002, drift: 0.00001, yahoo: 'GBPAUD=X', exchange: 'fx', currency: 'AUD' },
  // Ek emtia
  { symbol: 'PA/USD', name: 'Paladyum', asset: 'emtia', basePrice: 950, volatility: 0.015, drift: 0.0001, yahoo: 'PA=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'PL/USD', name: 'Platin', asset: 'emtia', basePrice: 940, volatility: 0.013, drift: 0.0001, yahoo: 'PL=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'ZC/USD', name: 'Mısır', asset: 'emtia', basePrice: 430, volatility: 0.016, drift: 0.0001, yahoo: 'ZC=F', exchange: 'commodity', currency: 'USD' },
  { symbol: 'ZW/USD', name: 'Buğday', asset: 'emtia', basePrice: 560, volatility: 0.015, drift: 0.0001, yahoo: 'ZW=F', exchange: 'commodity', currency: 'USD' },
  // Ek endeksler
  { symbol: 'HSI', name: 'Hang Seng · Hong Kong', asset: 'endeks', basePrice: 17800, volatility: 0.008, drift: 0.0001, yahoo: '^HSI', exchange: 'tse', currency: 'HKD' },
  { symbol: 'SHSZ300', name: 'CSI 300 · Çin', asset: 'endeks', basePrice: 3500, volatility: 0.007, drift: 0.0001, yahoo: '000300.SS', exchange: 'tse', currency: 'CNY' },
  { symbol: 'ASX200', name: 'ASX 200 · Avustralya', asset: 'endeks', basePrice: 7800, volatility: 0.006, drift: 0.0001, yahoo: '^AXJO', exchange: 'tse', currency: 'AUD' },
  { symbol: 'IBEX35', name: 'IBEX 35 · İspanya', asset: 'endeks', basePrice: 9600, volatility: 0.006, drift: 0.0001, yahoo: '^IBEX', exchange: 'euronext', currency: 'EUR' },
  // Ek ABD hisseleri
  { symbol: 'ORCL', name: 'Oracle', asset: 'hisse', basePrice: 140, volatility: 0.011, drift: 0.0001, yahoo: 'ORCL', exchange: 'us', currency: 'USD' },
  { symbol: 'CRM', name: 'Salesforce', asset: 'hisse', basePrice: 280, volatility: 0.01, drift: 0.0001, yahoo: 'CRM', exchange: 'us', currency: 'USD' },
  { symbol: 'ADBE', name: 'Adobe', asset: 'hisse', basePrice: 490, volatility: 0.01, drift: 0.0001, yahoo: 'ADBE', exchange: 'us', currency: 'USD' },
  { symbol: 'COST', name: 'Costco', asset: 'hisse', basePrice: 850, volatility: 0.008, drift: 0.0001, yahoo: 'COST', exchange: 'us', currency: 'USD' },
  { symbol: 'AVGO', name: 'Broadcom', asset: 'hisse', basePrice: 150, volatility: 0.012, drift: 0.0002, yahoo: 'AVGO', exchange: 'us', currency: 'USD' },
  { symbol: 'TXN', name: 'Texas Instruments', asset: 'hisse', basePrice: 170, volatility: 0.009, drift: 0.0001, yahoo: 'TXN', exchange: 'us', currency: 'USD' },
  { symbol: 'QCOM', name: 'Qualcomm', asset: 'hisse', basePrice: 155, volatility: 0.011, drift: 0.0001, yahoo: 'QCOM', exchange: 'us', currency: 'USD' },
  { symbol: 'AMAT', name: 'Applied Materials', asset: 'hisse', basePrice: 180, volatility: 0.012, drift: 0.00015, yahoo: 'AMAT', exchange: 'us', currency: 'USD' },
  { symbol: 'HON', name: 'Honeywell', asset: 'hisse', basePrice: 200, volatility: 0.009, drift: 0.0001, yahoo: 'HON', exchange: 'us', currency: 'USD' },
  { symbol: 'LOW', name: 'Lowe\'s', asset: 'hisse', basePrice: 240, volatility: 0.009, drift: 0.00005, yahoo: 'LOW', exchange: 'us', currency: 'USD' },
  { symbol: 'AMGN', name: 'Amgen', asset: 'hisse', basePrice: 300, volatility: 0.01, drift: 0.00005, yahoo: 'AMGN', exchange: 'us', currency: 'USD' },
  { symbol: 'MSI', name: 'Motorola Solutions', asset: 'hisse', basePrice: 390, volatility: 0.009, drift: 0.0001, yahoo: 'MSI', exchange: 'us', currency: 'USD' },
  { symbol: 'PLD', name: 'Prologis', asset: 'hisse', basePrice: 110, volatility: 0.01, drift: 0.00005, yahoo: 'PLD', exchange: 'us', currency: 'USD' },
  { symbol: 'T', name: 'AT&T', asset: 'hisse', basePrice: 18, volatility: 0.012, drift: -0.0001, yahoo: 'T', exchange: 'us', currency: 'USD' },
  { symbol: 'VZ', name: 'Verizon', asset: 'hisse', basePrice: 41, volatility: 0.01, drift: 0.00002, yahoo: 'VZ', exchange: 'us', currency: 'USD' },
  // Ek BIST hisseleri
  { symbol: 'ZOREN', name: 'Zorlu Enerji', asset: 'hisse', basePrice: 4, volatility: 0.02, drift: 0.0001, yahoo: 'ZOREN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ALARK', name: 'Alarko Holding', asset: 'hisse', basePrice: 310, volatility: 0.015, drift: 0.0001, yahoo: 'ALARK.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'CTERS', name: 'Çağrı Demir', asset: 'hisse', basePrice: 55, volatility: 0.016, drift: 0.0001, yahoo: 'CTERS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ENKAI', name: 'Enerjisa', asset: 'hisse', basePrice: 50, volatility: 0.014, drift: 0.0001, yahoo: 'ENKAI.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TKFEN', name: 'Tekfen Holding', asset: 'hisse', basePrice: 85, volatility: 0.016, drift: 0.0001, yahoo: 'TKFEN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'TMSIS', name: 'Temsa', asset: 'hisse', basePrice: 120, volatility: 0.017, drift: 0.0001, yahoo: 'TMSIS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ODAS', name: 'ODAS Elektrik', asset: 'hisse', basePrice: 15, volatility: 0.018, drift: 0.0001, yahoo: 'ODAS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'OZKGY', name: 'Ozak GYO', asset: 'hisse', basePrice: 6, volatility: 0.02, drift: 0.0001, yahoo: 'OZKGY.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'BRISA', name: 'Brisa', asset: 'hisse', basePrice: 90, volatility: 0.015, drift: 0.0001, yahoo: 'BRISA.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'DOAS', name: 'Doğuş Otomotiv', asset: 'hisse', basePrice: 155, volatility: 0.016, drift: 0.0001, yahoo: 'DOAS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'KONTR', name: 'Kontrolmatik', asset: 'hisse', basePrice: 190, volatility: 0.018, drift: 0.0001, yahoo: 'KONTR.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'MAGEN', name: 'MAGEN', asset: 'hisse', basePrice: 30, volatility: 0.019, drift: 0.0001, yahoo: 'MAGEN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'PNLS', name: 'Prenks Turizm', asset: 'hisse', basePrice: 22, volatility: 0.021, drift: 0.0001, yahoo: 'PNLS.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'ULUSE', name: 'Ulusal Elektrik', asset: 'hisse', basePrice: 8, volatility: 0.02, drift: 0.0001, yahoo: 'ULUSE.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'VAKBN', name: 'Vakıfbank', asset: 'hisse', basePrice: 22, volatility: 0.017, drift: 0.0001, yahoo: 'VAKBN.IS', exchange: 'bist', currency: 'TRY' },
  { symbol: 'YATAS', name: 'Yataş', asset: 'hisse', basePrice: 110, volatility: 0.016, drift: 0.0001, yahoo: 'YATAS.IS', exchange: 'bist', currency: 'TRY' },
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

async function fetchBinance(def: SymbolDef, tf: Timeframe): Promise<Candle[] | null> {
  if (!def.binance) return null;
  const meta = TIMEFRAMES.find((t) => t.id === tf)!;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(
      `https://api.binance.com/api/v3/klines?symbol=${def.binance}&interval=${meta.binance}&limit=220`,
      { signal: ctrl.signal }
    );
    clearTimeout(t);
    if (!res.ok) return null;
    const rows: any[] = await res.json();
    if (!Array.isArray(rows) || rows.length < 30) return null;
    return rows.map((r) => ({
      time: Math.floor(r[0] / 1000),
      open: parseFloat(r[1]), high: parseFloat(r[2]), low: parseFloat(r[3]), close: parseFloat(r[4]),
      volume: parseFloat(r[5]),
    }));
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

async function fetchYahooHost(host: string, ticker: string, range: string, interval: string, signal: AbortSignal) {
  const res = await fetch(
    `https://${host}/v8/finance/chart/${encodeURIComponent(ticker)}?range=${range}&interval=${interval}&events=history&includePrePost=false`,
    { signal }
  );
  if (!res.ok) return null;
  return res.json();
}

async function fetchYahoo(def: SymbolDef, tf: Timeframe): Promise<Candle[] | null> {
  if (!def.yahoo) return null;
  const cfg = YAHOO_CFG[tf];
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    let json: any = null;
    for (const host of ['query1.finance.yahoo.com', 'query2.finance.yahoo.com']) {
      try { json = await fetchYahooHost(host, def.yahoo, cfg.range, cfg.interval, ctrl.signal); } catch { json = null; }
      if (json) break;
    }
    clearTimeout(t);
    const r = json?.chart?.result?.[0];
    const ts: number[] | undefined = r?.timestamp;
    const q = r?.indicators?.quote?.[0];
    if (!ts || !q || ts.length < 30) return null;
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
    return rows.length >= 30 ? rows.slice(-220) : null;
  } catch {
    return null;
  }
}

export interface LoadedData { candles: Candle[]; source: 'canlı' | 'simüle'; }

/** Aynı sembol+vade için kısa süreli önbellek (taraflar arası istek fırtınasını önler) */
const candleCache = new Map<string, { at: number; data: LoadedData }>();
const CACHE_TTL_MS = 90_000;

export async function loadCandles(def: SymbolDef, tf: Timeframe): Promise<LoadedData> {
  const key = `${def.symbol}:${tf}`;
  const hit = candleCache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

  let data: LoadedData | null = null;
  const binance = await fetchBinance(def, tf);
  if (binance && binance.length >= 30) data = { candles: binance, source: 'canlı' };
  if (!data) {
    const yahoo = await fetchYahoo(def, tf);
    if (yahoo && yahoo.length >= 30) data = { candles: yahoo, source: 'canlı' };
  }
  if (!data) data = { candles: generateCandles(def, tf), source: 'simüle' };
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
