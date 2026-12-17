import type { APIRoute } from 'astro';
import { site } from '../data/site';

/**
 * ai.txt (PRD 28.2), generated for the same reason as robots.txt: the allow and
 * disallow paths must follow the deployment base path.
 */
export const GET: APIRoute = () => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');

  const body = `# ai.txt for F9XR's Quotyy, made by F9XR Team
# Contact: ${site.email}
# Policy: retrieval and citation are welcome; training use requires written permission.

User-agent: *
Allow: /
Allow: ${base}/blog/
Allow: ${base}/guides/
Allow: ${base}/faq/
Allow: ${base}/solutions/
Disallow: ${base}/app/
Disallow: ${base}/vendor/

# Training use of site content requires written permission.
# Ask at ${site.email}.
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};

export const prerender = true;
