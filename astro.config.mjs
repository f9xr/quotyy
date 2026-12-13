import { defineConfig } from 'astro/config';
import basePath from './scripts/astro-base-path.mjs';

/**
 * Canonical host and deployment path.
 *
 * `f9xr.org` is the account's GitHub Pages user site, so a project repository
 * is served below it (`https://f9xr.org/quotyy/`). Override both values to move
 * the product onto a dedicated subdomain:
 *
 *   PUBLIC_SITE_URL=https://quotyy.f9xr.org PUBLIC_BASE_PATH=/ npm run build
 */
const SITE = (process.env.PUBLIC_SITE_URL ?? 'https://f9xr.org').replace(/\/$/, '');
const BASE = process.env.PUBLIC_BASE_PATH ?? '/quotyy/';
const NORMALISED_BASE = `/${BASE.replace(/^\/|\/$/g, '')}/`.replace(/^\/\/$/, '/');

export default defineConfig({
  output: 'static',
  site: SITE,
  base: NORMALISED_BASE,
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    // Inline the small amount of critical CSS Astro generates.
    inlineStylesheets: 'auto',
  },
  devToolbar: { enabled: false },
  integrations: [basePath(NORMALISED_BASE)],
  vite: {
    build: {
      // Keep the interactive islands small; see PRD 13.1 (JS budget).
      cssCodeSplit: true,
    },
  },
});
