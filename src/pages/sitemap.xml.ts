import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { abs } from '../data/site';
import { routeGroups } from '../data/routes';

/**
 * /sitemap.xml (PRD 28.2, 23.3).
 *
 * Generated at build time from the same route list the HTML sitemap uses, plus
 * blog posts and guides. Every entry is canonical, and key pages carry an
 * <image:image> for their social card.
 */
export const GET: APIRoute = async () => {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  const guides = await getCollection('guides', ({ data }) => !data.draft);

  type Entry = {
    loc: string;
    lastmod?: string;
    changefreq?: string;
    priority?: string;
    image?: { loc: string; title: string };
  };

  const buildDate = new Date().toISOString().slice(0, 10);

  const staticEntries: Entry[] = routeGroups
    .flatMap((group) => group.links)
    .map((link) => ({
      loc: abs(link.href),
      lastmod: buildDate,
      changefreq: link.href === '/' ? 'weekly' : 'monthly',
      priority: link.href === '/' ? '1.0' : '0.7',
    }));

  const blogEntries: Entry[] = posts.map((post) => ({
    loc: abs(`/blog/${post.id}`),
    lastmod: (post.data.updated ?? post.data.published).toISOString().slice(0, 10),
    changefreq: 'yearly',
    priority: '0.6',
    image: {
      loc: abs(`/og/${post.data.image}.png`),
      title: post.data.title,
    },
  }));

  const guideEntries: Entry[] = guides.map((guide) => ({
    loc: abs(`/guides/${guide.id}`),
    lastmod: (guide.data.updated ?? guide.data.published).toISOString().slice(0, 10),
    changefreq: 'yearly',
    priority: '0.6',
    image: {
      loc: abs(`/og/${guide.data.image}.png`),
      title: guide.data.title,
    },
  }));

  const entries = [...staticEntries, ...blogEntries, ...guideEntries];

  const escape = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const body = entries
    .map((entry) =>
      [
        '  <url>',
        `    <loc>${escape(entry.loc)}</loc>`,
        entry.lastmod ? `    <lastmod>${entry.lastmod}</lastmod>` : '',
        entry.changefreq ? `    <changefreq>${entry.changefreq}</changefreq>` : '',
        entry.priority ? `    <priority>${entry.priority}</priority>` : '',
        entry.image
          ? [
              '    <image:image>',
              `      <image:loc>${escape(entry.image.loc)}</image:loc>`,
              `      <image:title>${escape(entry.image.title)}</image:title>`,
              '    </image:image>',
            ].join('\n')
          : '',
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n')
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${body}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};

export const prerender = true;
