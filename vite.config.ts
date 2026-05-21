import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/chileduoshao/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: '吃了多少',
        short_name: '吃了多少',
        description: '本地优先的车辆油耗记录工具',
        theme_color: '#0f766e',
        background_color: '#f6f7f4',
        display: 'standalone',
        scope: '/chileduoshao/',
        start_url: '/chileduoshao/',
        icons: [
          {
            src: '/chileduoshao/icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}']
      }
    })
  ]
});
