/**
 * F9XR's Quotyy — single source of truth for brand, contact and navigation.
 *
 * PRD 21 / FR-9.1: these values are used verbatim everywhere (footer,
 * humans.txt, JSON-LD, meta tags, legal pages, ai.txt) and must never be
 * retyped inside a component. Naming: the product is "F9XR's Quotyy", the
 * maker is "F9XR Team". Never "F9XRs", never "Quotty".
 */

/**
 * Deployment origin and path. Astro injects `SITE` and `BASE_URL` from
 * astro.config.mjs, so canonicals and the sitemap follow the same values as the
 * generated asset URLs.
 */
const ORIGIN = (import.meta.env.SITE ?? 'https://f9xr.org').replace(/\/$/, '');
const BASE = (import.meta.env.BASE_URL ?? '/quotyy/').replace(/\/$/, '');

/** Deployment base path without the trailing slash: "" or "/quotyy". */
export const basePath = BASE;

/** Prefix a site path with the deployment base, e.g. "/features" → "/quotyy/features". */
export function withBase(pathname: string): string {
  if (!pathname || pathname === '/') return `${BASE}/`;
  return `${BASE}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}

export const site = {
  /** Product name, verbatim (PRD 21). */
  name: "F9XR's Quotyy",
  /** Short form used only where space is tight; still spelled "Quotyy". */
  shortName: 'Quotyy',
  /** Organisation (maker), verbatim (PRD 21). */
  maker: 'F9XR Team',
  makerLegal: "F9XR Team",
  /** Tagline, verbatim (PRD 21). */
  tagline:
    'We Build, We Invest, We Publish, We Market Digital Services and Businesses that elevate your productivity.',
  description:
    "F9XR's Quotyy collects vendor quotations, extracts them with AI and turns them into one transparent side-by-side comparison with a explained best-value recommendation.",

  /** Homepage of the maker, https enforced (PRD 21). */
  home: 'https://f9xr.org',
  /** Canonical product URL, including the deployment base path (PRD 28.1). */
  url: `${ORIGIN}${BASE}`,
  phone: '+91 91234-42431',
  /** tel: form — digits only, with country code. */
  phoneHref: '+919123442431',
  email: 'hello@f9xr.org',
  locale: 'en_IN',
  baseCurrency: 'INR',

  /** Default social card (see public/og-default.svg). */
  ogImage: '/og-default.svg',

  /** Set once analytics are decided (PRD 28.2 gpc.txt, FR-9.16). */
  analyticsEnabled: false,
  /** ai.txt policy: allow public content, deny training without permission. */
  aiTrainingPolicy: 'permission-required',
} as const;

export type SocialProfile = {
  label: string;
  href: string;
  /** Simple Icons slug (lucide has no brand icons, PRD 22.3). */
  icon: 'linkedin' | 'github' | 'pinterest' | 'facebook' | 'youtube' | 'instagram';
};

/**
 * The six profiles from PRD 21.1. Order is fixed: it is reused in the footer,
 * the contact page and the Organization `sameAs` array.
 */
export const socials: SocialProfile[] = [
  { label: 'LinkedIn', href: 'https://linkedin.com/company/f9xrteam', icon: 'linkedin' },
  { label: 'GitHub', href: 'https://github.com/f9xr', icon: 'github' },
  { label: 'Pinterest', href: 'https://pinterest.com/f9xr', icon: 'pinterest' },
  {
    label: 'Facebook',
    href: 'https://facebook.com/profile.php?id=61586225441401',
    icon: 'facebook',
  },
  { label: 'YouTube', href: 'https://youtube.com/@QuarterlyLIV', icon: 'youtube' },
  { label: 'Instagram', href: 'https://instagram.com/f9xrteam', icon: 'instagram' },
];

/** Lucide icon names used by the navigation (PRD 24.1: each item has an icon). */
export type NavIcon =
  | 'layers'
  | 'workflow'
  | 'table'
  | 'inbox'
  | 'image'
  | 'store'
  | 'building'
  | 'briefcase'
  | 'package'
  | 'cpu'
  | 'newspaper'
  | 'book-open'
  | 'help-circle'
  | 'history'
  | 'map'
  | 'users'
  | 'mail'
  | 'shield'
  | 'file-text'
  | 'tag';

export type NavLink = {
  label: string;
  href: string;
  description?: string;
  icon?: NavIcon;
};

export type NavEntry = {
  label: string;
  /** A direct link (no dropdown). */
  href?: string;
  /** A dropdown group. */
  items?: NavLink[];
};

/**
 * Primary navigation with four dropdown menus plus a direct Pricing link
 * (PRD 24.1). Every target must exist as a page — the link audit in CI
 * (PRD 28.6) fails the build on a 404.
 */
export const navigation: NavEntry[] = [
  {
    label: 'Product',
    items: [
      {
        label: 'Features',
        href: '/features',
        description: 'Extraction, comparison, scoring and exports.',
        icon: 'layers',
      },
      {
        label: 'How it works',
        href: '/how-it-works',
        description: 'Three steps from need to ranked quote.',
        icon: 'workflow',
      },
      {
        label: 'Compare quotes',
        href: '/product/compare-quotes',
        description: 'A live side-by-side table with landed totals.',
        icon: 'table',
      },
      {
        label: 'Vendor replies',
        href: '/product/vendor-replies',
        description: 'Vendors reply by email or upload — no account.',
        icon: 'inbox',
      },
      {
        label: 'Screenshots',
        href: '/product/screenshots',
        description: 'The real interface, screen by screen.',
        icon: 'image',
      },
    ],
  },
  {
    label: 'Solutions',
    items: [
      {
        label: 'Small business',
        href: '/solutions/small-business',
        description: 'Buy well without a procurement team.',
        icon: 'store',
      },
      {
        label: 'Procurement teams',
        href: '/solutions/procurement-teams',
        description: 'Audit trails, templates and approvals.',
        icon: 'building',
      },
      {
        label: 'Freelancers and events',
        href: '/solutions/freelancers-events',
        description: 'Per-project vendor lists, fast comparisons.',
        icon: 'briefcase',
      },
      {
        label: 'Printing and packaging',
        href: '/solutions/printing-packaging',
        description: 'Specs, pack sizes and delivery costs.',
        icon: 'package',
      },
      {
        label: 'IT hardware',
        href: '/solutions/it-hardware',
        description: 'Configurations, warranties and lead times.',
        icon: 'cpu',
      },
    ],
  },
  {
    label: 'Resources',
    items: [
      {
        label: 'Blog',
        href: '/blog',
        description: 'Procurement notes and product updates.',
        icon: 'newspaper',
      },
      {
        label: 'Guides',
        href: '/guides',
        description: 'Practical how-tos for buying well.',
        icon: 'book-open',
      },
      {
        label: 'FAQ',
        href: '/faq',
        description: 'Pricing, privacy and the Puter account.',
        icon: 'help-circle',
      },
      {
        label: 'Changelog',
        href: '/changelog',
        description: 'What shipped, newest first.',
        icon: 'history',
      },
      {
        label: 'Sitemap',
        href: '/sitemap',
        description: 'Every page on this site.',
        icon: 'map',
      },
    ],
  },
  {
    label: 'Company',
    items: [
      {
        label: 'About F9XR Team',
        href: '/company/about',
        description: 'Who builds F9XR\'s Quotyy.',
        icon: 'users',
      },
      {
        label: 'Contact',
        href: '/company/contact',
        description: 'Email, phone and social profiles.',
        icon: 'mail',
      },
      {
        label: 'Privacy',
        href: '/legal/privacy',
        description: 'What we store, and what we never see.',
        icon: 'shield',
      },
      {
        label: 'Terms',
        href: '/legal/terms',
        description: 'The agreement for using the product.',
        icon: 'file-text',
      },
    ],
  },
  { label: 'Pricing', href: '/pricing' },
];

/** Footer columns (PRD 24.3: link columns for each hub). */
export const footerColumns: { title: string; links: NavLink[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '/features' },
      { label: 'How it works', href: '/how-it-works' },
      { label: 'Compare quotes', href: '/product/compare-quotes' },
      { label: 'Vendor replies', href: '/product/vendor-replies' },
      { label: 'Screenshots', href: '/product/screenshots' },
      { label: 'Pricing', href: '/pricing' },
    ],
  },
  {
    title: 'Solutions',
    links: [
      { label: 'Small business', href: '/solutions/small-business' },
      { label: 'Procurement teams', href: '/solutions/procurement-teams' },
      { label: 'Freelancers and events', href: '/solutions/freelancers-events' },
      { label: 'Printing and packaging', href: '/solutions/printing-packaging' },
      { label: 'IT hardware', href: '/solutions/it-hardware' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Blog', href: '/blog' },
      { label: 'Guides', href: '/guides' },
      { label: 'FAQ', href: '/faq' },
      { label: 'Changelog', href: '/changelog' },
      { label: 'Sitemap', href: '/sitemap' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About F9XR Team', href: '/company/about' },
      { label: 'Contact', href: '/company/contact' },
      { label: 'Privacy', href: '/legal/privacy' },
      { label: 'Terms', href: '/legal/terms' },
      { label: 'Start a comparison', href: '/app' },
    ],
  },
];

/** Helper: absolute URL on the canonical host. */
export function abs(path: string): string {
  const base = site.url.replace(/\/$/, '');
  if (!path || path === '/') return `${base}/`;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Title pattern from PRD 28.4: `Page | F9XR's Quotyy`. */
export function pageTitle(page?: string): string {
  if (!page) return `${site.name} — vendor quotes, compared automatically`;
  return `${page} | ${site.name}`;
}
