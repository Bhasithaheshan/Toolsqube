import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { tools } from './src/data/tools.js';

// Collect URLs of hidden pages so they are excluded from the sitemap.
// Hidden pages exist for SEO long-tail keywords but should not be indexed directly.
const hiddenUrls = new Set(
  tools
    .filter((t) => t.hidden)
    .map((t) => `https://toolsqube.com/${t.category}/${t.slug}/`)
);

// Domain: toolsqube.com
export default defineConfig({
  site: 'https://toolsqube.com',
  integrations: [
    sitemap({
      filter: (page) => !hiddenUrls.has(page),
    }),
  ],
});
