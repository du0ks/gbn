import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Alt klasörde yayın için (ör. GitHub Pages: /gbn/) BASE_PATH verilir; alan adında '/' kalır.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  // Statik HTML'de 'sıradaki buluşma' bu tarihe göre üretilir; tarayıcı açılışta bugüne göre günceller.
  define: { __BUILD_DATE__: JSON.stringify(process.env.BUILD_DATE || new Date().toISOString().slice(0, 10)) },
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
});
