import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the site at /<repo-name>/. Override with BASE_PATH if the repo is named differently.
const PAGES_BASE = process.env.BASE_PATH ?? '/TableTop/';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? PAGES_BASE : '/',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'TableTop',
        short_name: 'TableTop',
        description: 'Pass-free table games for 2-4 players',
        display: 'fullscreen',
        orientation: 'any',
        background_color: '#14161c',
        theme_color: '#14161c',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
}));
