/**
 * The canonical route list.
 *
 * One place that knows every page on the site: the HTML sitemap renders from it,
 * sitemap.xml is generated from it, and scripts/audit-consistency.mjs fails the
 * build when a page in dist/ is missing here or a route here is missing in dist/.
 * Dynamic content (blog posts, guides, solution pages) is appended at build time.
 */
import { solutions } from './solutions';

export type RouteGroup = {
  title: string;
  /** Where the group's hub lives, when it has one. */
  hub?: string;
  links: { label: string; href: string }[];
};

/** Routes that are published, indexable and belong in sitemap.xml. */
export const routeGroups: RouteGroup[] = [
  {
    title: 'Product',
    hub: '/features',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Features', href: '/features' },
      { label: 'How it works', href: '/how-it-works' },
      { label: 'Compare quotes', href: '/product/compare-quotes' },
      { label: 'Vendor replies', href: '/product/vendor-replies' },
      { label: 'Screenshots', href: '/product/screenshots' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'FAQ', href: '/faq' },
    ],
  },
  {
    title: 'Solutions',
    hub: '/solutions',
    links: [
      { label: 'Solutions overview', href: '/solutions' },
      ...solutions.map((solution) => ({
        label: solution.navLabel,
        href: `/solutions/${solution.slug}`,
      })),
    ],
  },
  {
    title: 'Resources',
    hub: '/blog',
    links: [
      { label: 'Blog', href: '/blog' },
      { label: 'Guides', href: '/guides' },
      { label: 'Changelog', href: '/changelog' },
      { label: 'Sitemap', href: '/sitemap' },
    ],
  },
  {
    title: 'Company',
    hub: '/company/about',
    links: [
      { label: 'About F9XR Team', href: '/company/about' },
      { label: 'Contact', href: '/company/contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy', href: '/legal/privacy' },
      { label: 'Terms', href: '/legal/terms' },
    ],
  },
];

/** Every statically declared indexable path. */
export function staticPaths(): string[] {
  return routeGroups.flatMap((group) => group.links.map((link) => link.href));
}

/** Public paths that must not be indexed or included in the sitemap. */
export const noIndexPaths = ['/app', '/app/requests/new', '/app/requests', '/vendor/reply'];
