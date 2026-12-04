import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import newsHandler from './api/news.js';
import quotesHandler from './api/quotes.js';
import translateHandler from './api/translate.js';

function localApiPlugin(): Plugin {
  const middleware = async (req: any, res: any, next: () => void) => {
    const path = req.url ? req.url.split('?')[0] : '';
    if (path === '/api/news') {
      await newsHandler(req, res);
      return;
    }
    if (path === '/api/quotes') {
      await quotesHandler(req, res);
      return;
    }
    if (path === '/api/translate') {
      await translateHandler(req, res);
      return;
    }
    next();
  };
  return {
    name: 'stockai-local-api',
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
  server: { host: '0.0.0.0', port: 5173, allowedHosts: true },
  preview: { host: '0.0.0.0', port: 5173, allowedHosts: true },
});
