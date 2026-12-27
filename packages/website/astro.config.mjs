import { fileURLToPath } from 'node:url';

import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

import { company, court, host } from './src/site.config.ts';

/** The legal pages show what is missing: say it at each build too, before customers see it. */
const reportMissingIdentity = {
  name: 'missing-identity',
  hooks: {
    'astro:build:done': ({ logger }) => {
      const missing = Object.entries({
        ...Object.fromEntries(Object.entries(company).map(([name, value]) => [`company.${name}`, value])),
        ...Object.fromEntries(Object.entries(host).map(([name, value]) => [`host.${name}`, value])),
        court,
      }).filter(([, value]) => !value);
      if (missing.length > 0) {
        logger.warn(`Legal pages to complete in src/site.config.ts: ${missing.map(([name]) => name).join(', ')}`);
      }
    },
  },
};

export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  trailingSlash: 'never',
  // The default follows the rules of JSX, which remove the space between a line of text and a link
  compressHTML: true,
  integrations: [
    reportMissingIdentity,
    // The sitemap lists the pages to find: not the error page, nor the legal texts
    sitemap({ filter: (page) => !/\/(404|mentions-legales|legal-notice)$/.test(page) }),
  ],
  build: {
    // /tarifs is served from tarifs.html
    format: 'file',
    assets: 'assets',
    // The security policy of the server (nginx.conf) refuses styles and scripts written in the page
    inlineStylesheets: 'never',
  },
  vite: {
    build: { assetsInlineLimit: 0 },
    // The brand, the prices and the pictures come from the rest of the repository
    server: { fs: { allow: [fileURLToPath(new URL('../..', import.meta.url))] } },
  },
});
