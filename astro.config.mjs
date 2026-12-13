import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { resolveSiteUrl } from './src/lib/core/site-url.ts';

export default defineConfig({
  site: resolveSiteUrl(),
  srcDir: './src',
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()]
  }
});
