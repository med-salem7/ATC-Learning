import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Same origin in every environment: the browser only ever talks to this host.
const proxy = { '/api': process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:4000' };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true, proxy },
  preview: { port: 4173, strictPort: true, proxy },
  test: { environment: 'jsdom', include: ['test/**/*.test.{ts,tsx}'] },
});
