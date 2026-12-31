import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL and BASE_PATH are set by the GitHub Pages workflow.
// Locally the site runs at the root.
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site: process.env.SITE_URL || 'https://markgaox.github.io',
  base,
  trailingSlash: 'always',
  // Tags that no longer exist but had a public page.
  redirects: { '/blog/tags/interactive/': `${base.replace(/\/$/, '')}/blog/tags/` },
  integrations: [sitemap()],
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark-dimmed' },
    },
  },
});
