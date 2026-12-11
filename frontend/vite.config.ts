/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * In development the SPA calls relative `/api` URLs and Vite forwards them to the
 * running stack (Nginx on 8088 by default), so the browser never makes cross-origin
 * requests and no API address is baked into the production bundle.
 */
const devApiTarget = process.env.VITE_DEV_API_PROXY ?? 'http://localhost:8088';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: devApiTarget, changeOrigin: false },
    },
  },
  preview: { port: 4173, strictPort: true },
  build: {
    target: 'es2022',
    sourcemap: false,
    // Never inline fonts as data: URIs: the Content-Security-Policy only allows fonts from
    // 'self' (small subsets were being inlined and blocked). Other small assets may inline.
    assetsInlineLimit: (filePath) => (/\.(woff2?|ttf|otf)$/.test(filePath) ? false : undefined),
    // Keep the long-lived vendor code apart from app code so app releases do not
    // invalidate the cached framework chunk.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
            { name: 'query', test: /node_modules[\\/]@tanstack[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    // Unit and component tests only; e2e/ is run by Playwright against a real stack.
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    restoreMocks: true,
    // Deterministic local time for date conversion tests (UTC+05:30, no daylight saving).
    env: { TZ: 'Asia/Kolkata' },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/test/**',
        'src/main.tsx',
        'src/vite-env.d.ts',
        'src/components/ui/**',
      ],
      reporter: ['text-summary', 'json-summary', 'html'],
    },
  },
});
