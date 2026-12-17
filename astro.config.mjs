import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { resolveSiteUrl } from './src/lib/core/site-url.ts';

export default defineConfig({
  site: resolveSiteUrl(),
  srcDir: './src',
  integrations: [sitemap()],
  // Una sola hoja de ~11 KB: en línea evita la petición que bloquea el primer render.
  build: {
    inlineStylesheets: 'always'
  },
  vite: {
    plugins: [tailwindcss()]
  }
});
