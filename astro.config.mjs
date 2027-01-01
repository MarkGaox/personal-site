import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL and BASE_PATH are set by the GitHub Pages workflow.
// Locally the site runs at the root.
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site: process.env.SITE_URL || 'https://markgaox.github.io',
  base,
  trailingSlash: 'always',
  // Old tag pages, sent to the topic that replaced them.
  redirects: Object.fromEntries(Object.entries({
    interactive: '', diffusion: 'generative-models/', 'flow-matching': 'generative-models/', vae: 'generative-models/',
    goodput: 'ml-systems/', efficiency: 'ml-systems/', cs336: 'multimodal/',
  }).map(([from, to]) => [`/blog/tags/${from}/`, `${base.replace(/\/$/, '')}/blog/tags/${to}`])),
  integrations: [sitemap()],
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark-dimmed' },
    },
  },
});
