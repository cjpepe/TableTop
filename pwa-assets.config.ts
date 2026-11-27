import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Generates PNG icons (incl. maskable with safe-zone padding) from public/icon.svg.
// Run `npm run icons` after changing the SVG; the PNGs are committed.
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#14161c' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#14161c' } },
  },
  images: ['public/icon.svg'],
});
