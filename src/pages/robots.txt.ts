import type { APIRoute } from 'astro';
import { site } from '../data/site';

/**
 * robots.txt, generated so the disallow paths follow the deployment base path.
 *
 * A project site is served under /quotyy/, so `Disallow: /app/` would point at
 * nothing. Deriving these from BASE_URL keeps the file correct whether the site
 * ships on a subdomain (base `/`) or a project path (base `/quotyy/`).
 *
 * Note (PRD 28.1): crawlers only honour robots.txt at the root of a host, so on
 * a project path this is advisory. A subdomain remains the recommended deploy.
 */
export const GET: APIRoute = () => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const sitemap = `${site.url.replace(/\/$/, '')}/sitemap.xml`;

  const body = `# robots.txt for F9XR's Quotyy, made by F9XR Team
# Contact: ${site.email}

User-agent: *
Allow: /
Disallow: ${base}/app/
Disallow: ${base}/vendor/reply/
Disallow: ${base}/_astro/

Sitemap: ${sitemap}
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};

export const prerender = true;
