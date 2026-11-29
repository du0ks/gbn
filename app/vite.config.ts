import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

// Uygulama gbntr.com/app/ altında yayınlanır. Farklı bir yere koymak için APP_BASE verin.
const base = process.env.APP_BASE || '/app/';

import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'logo.webp', 'logo-wide.webp'],
      manifest: {
        id: base,
        name: 'GBN — Güç Birliği Networking',
        short_name: 'GBN',
        description: 'GBN üyeleri için ziyaret, iş yönlendirme ve networking takip uygulaması.',
        lang: 'tr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#d33131',
        background_color: '#fafaf7',
        categories: ['business', 'productivity'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Ziyaret bildir', url: base + '#/kaydet/ziyaret' },
          { name: 'İş yönlendir', url: base + '#/kaydet/yonlendirme' },
          { name: 'Üyeler', url: base + '#/uyeler' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,webp,ico,svg,woff2}'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
});
