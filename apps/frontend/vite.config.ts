import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import headers from '../../infra/security-headers.json' with { type: 'json' };

// Same origin in every environment: the browser only ever talks to this host.
const proxy = { '/api': process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:4000' };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true, proxy },
  // The production build is previewed, and browser-tested, under the headers used in production.
  preview: { port: 4173, strictPort: true, proxy, headers },
  test: { environment: 'jsdom', include: ['test/**/*.test.{ts,tsx}'] },
});
