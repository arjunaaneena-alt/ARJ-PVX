import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { aggregateGamingNews, startNewsScheduler } from './server/newsAggregator';

function arjPvxNewsApiPlugin(): Plugin {
  const attachMiddleware = (middlewares: any) => {
    startNewsScheduler();
    middlewares.use('/api/news', async (req: any, res: any) => {
      try {
        const url = new URL(req.url || '/', 'http://localhost');
        const force = url.searchParams.get('refresh') === '1';
        const payload = await aggregateGamingNews(force);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(JSON.stringify(payload));
      } catch (err: any) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            error: 'News aggregation error',
            message: err?.message || 'Unknown error',
          })
        );
      }
    });
  };

  return {
    name: 'arjpvx-news-api',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
    async buildStart() {
      try {
        // CI snapshot jobs can explicitly request a fresh upstream aggregation.
        await aggregateGamingNews(process.env.FORCE_NEWS_REFRESH === '1');
      } catch {
        // ignore if build environment is offline
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), arjPvxNewsApiPlugin()],
  server: { host: '0.0.0.0', port: 5173, allowedHosts: true },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-three': ['three'],
          'vendor-motion': ['gsap', 'lenis'],
        },
      },
    },
  },
});
