import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import newsHandler from './api/news.js';

function newsApiPlugin(): Plugin {
  const middleware = async (req: any, res: any, next: () => void) => {
    if (req.url && req.url.split('?')[0] === '/api/news') {
      await newsHandler(req, res);
      return;
    }
    next();
  };
  return {
    name: 'stockai-news-api',
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}

export default defineConfig({
  plugins: [react(), newsApiPlugin()],
  server: { host: '0.0.0.0', port: 5173, allowedHosts: true },
  preview: { host: '0.0.0.0', port: 5173, allowedHosts: true },
});
