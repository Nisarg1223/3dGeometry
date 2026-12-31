import { documents } from './scripts/policies.mjs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  build: { copyPublicDir: false, sourcemap: false, minify: true },
  plugins: [
    react(),
    {
      name: 'policy-pages',
      configureServer(server) {
        const docs = documents(server.config.env.VITE_SUPPORT_EMAIL);
        server.middlewares.use((req, res, next) => {
          const key = req.url.split('?')[0].slice(1);
          if (!Object.hasOwn(docs, key)) return next();
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(docs[key]);
        });
      },
    },
  ],
});
