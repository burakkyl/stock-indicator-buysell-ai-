import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.stockai.buysell',
  appName: 'StockAI BuySell',
  webDir: 'dist',
  server: { androidScheme: 'https' },
};

export default config;
