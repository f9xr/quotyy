import { defineConfig } from 'astro/config';

// Canonical host per PRD 28.1. A custom subdomain is required so that
// robots.txt / sitemap.xml sit at the root of the host (GitHub project
// pages serve them under /quotyy/, where crawlers ignore them).
const SITE = process.env.PUBLIC_SITE_URL ?? 'https://quotyy.f9xr.org';

export default defineConfig({
  output: 'static',
  site: SITE,
  // base stays '/' because we deploy on a subdomain, not a project path.
  base: '/',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    // Inline the small amount of critical CSS Astro generates.
    inlineStylesheets: 'auto',
  },
  devToolbar: { enabled: false },
  vite: {
    build: {
      // Keep the interactive islands small; see PRD 13.1 (JS budget).
      cssCodeSplit: true,
    },
  },
});
