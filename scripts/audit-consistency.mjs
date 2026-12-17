/**
 * Consistency audit (PRD 28.5, FR-9.13).
 *
 * Runs against the built `dist/` and fails CI on a mismatch: brand spelling,
 * titles and descriptions, canonicals, sitemap coverage, single h1, image
 * attributes, social/NAP consistency and encoding.
 *
 * Deliberately dependency-free: regex over HTML is enough for these checks and
 * keeps CI fast.
 */
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const DIST = path.join(process.cwd(), 'dist');
const SITE = (process.env.PUBLIC_SITE_URL ?? 'https://f9xr.org').replace(/\/$/, '');
const BASE = (process.env.PUBLIC_BASE_PATH ?? '/quotyy').replace(/\/$/, '');
const PRODUCT = `${SITE}${BASE}`;
const HOST = SITE.replace(/^https?:\/\//, '');

const NAP = {
  name: 'F9XR Team',
  phone: '+91 91234-42431',
  email: 'hello@f9xr.org',
  home: 'https://f9xr.org',
};

const SOCIALS = [
  'https://linkedin.com/company/f9xrteam',
  'https://github.com/f9xr',
  'https://pinterest.com/f9xr',
  'https://facebook.com/profile.php?id=61586225441401',
  'https://youtube.com/@QuarterlyLIV',
  'https://instagram.com/f9xrteam',
];

const errors = [];
const warnings = [];

function fail(check, detail) {
  errors.push(`${check}: ${detail}`);
}

function warn(check, detail) {
  warnings.push(`${check}: ${detail}`);
}

async function htmlFiles(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_astro' || entry.name === 'pagefind') continue;
      await htmlFiles(full, out);
    } else if (entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

const attr = (html, pattern) => {
  const match = html.match(pattern);
  return match ? match[1] : null;
};

/** Decode the few entities Astro emits into attribute and title text. */
function decode(text) {
  return text
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

async function main() {
  try {
    await stat(DIST);
  } catch {
    console.error('audit-consistency: dist/ not found. Run `astro build` first.');
    process.exit(1);
  }

  const files = await htmlFiles(DIST);
  const sitemapPath = path.join(DIST, 'sitemap.xml');
  let sitemapUrls = [];
  try {
    const sitemap = await readFile(sitemapPath, 'utf8');
    sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  } catch {
    fail('sitemap', 'sitemap.xml is missing');
  }

  const canonicalSet = new Set();

  for (const file of files) {
    const html = await readFile(file, 'utf8');
    const relative = path
      .relative(DIST, file)
      .replace(/index\.html$/, '')
      .replace(/\\/g, '/');
    const route = `/${relative}`.replace(/\/$/, '') || '/';
    const label = route || '/';

    /* Brand spelling */
    if (/F9XRs/.test(html)) fail('brand', `${label} contains "F9XRs"`);
    if (/\bQuotty\b/.test(html.replace(/Quotyy/g, ''))) {
      fail('brand', `${label} contains the misspelling "Quotty"`);
    }
    if (/f9xr\.github\.io/.test(html)) {
      fail('brand', `${label} references the github.io project URL`);
    }

    /* Deployment base path: a root-relative URL without the prefix would 404. */
    if (BASE) {
      const stray = [...html.matchAll(/(?<![\w-])(?:href|src)="(\/(?!\/)[^"]*)"/g)]
        .map((match) => match[1])
        .filter((url) => url !== BASE && !url.startsWith(`${BASE}/`));
      if (stray.length > 0) {
        fail(
          'base-path',
          `${label} has ${stray.length} root-relative URL(s) outside ${BASE}/: ${stray
            .slice(0, 3)
            .join(', ')}`
        );
      }
    }

    /* Encoding (patterns built from code points so this file is clean) */
    const mojibake = html.match(/[\u00e2][\u20ac\u2020]|[\u00c3][\u0080-\u00bf]/);
    if (mojibake) fail('encoding', `${label} contains a mojibake sequence "${mojibake[0]}"`);

    /* Title and description */
    const title = decode(attr(html, /<title>([^<]*)<\/title>/) ?? '') || null;
    if (!title) fail('title', `${label} has no <title>`);
    else {
      if (title.length > 65) warn('title', `${label} title is ${title.length} chars`);
      if (!title.includes("F9XR's Quotyy")) warn('title', `${label} title lacks the product name`);
    }

    const description = decode(
      attr(html, /<meta name="description" content="([^"]*)"/) ?? ''
    ) || null;
    if (!description) fail('description', `${label} has no meta description`);
    else if (description.length < 70 || description.length > 180) {
      warn('description', `${label} description is ${description.length} chars`);
    }

    /* Headings. Client-rendered app shells are excluded: /app is noindex and its
       heading is produced at runtime by the island. */
    const isNoIndexPage =
      (attr(html, /<meta name="robots" content="([^"]+)"/) ?? '').includes('noindex');
    const h1s = html.match(/<h1[\s>]/g) ?? [];
    if (!isNoIndexPage && h1s.length !== 1) {
      fail('headings', `${label} has ${h1s.length} h1 elements`);
    }

    /* Canonical */
    const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
    if (!canonical) fail('canonical', `${label} has no canonical`);
    else {
      if (!canonical.startsWith('https://')) fail('canonical', `${label} canonical is not https`);
      if (!canonical.includes(HOST)) {
        fail('canonical', `${label} canonical host is not ${HOST}: ${canonical}`);
      }
      canonicalSet.add(canonical);

      const robots = attr(html, /<meta name="robots" content="([^"]+)"/) ?? '';
      const isNoIndex = robots.includes('noindex');
      if (isNoIndex && sitemapUrls.includes(canonical)) {
        fail('sitemap', `${label} is noindex but appears in the sitemap`);
      }
    }

    /* Images */
    for (const match of html.matchAll(/<img\b[^>]*>/g)) {
      const tag = match[0];
      if (!/\balt=/.test(tag)) fail('images', `${label} has an <img> without alt`);
      if (!/\bwidth=/.test(tag) || !/\bheight=/.test(tag)) {
        fail('images', `${label} has an <img> without width/height`);
      }
      if (/\bsrc="\/og\//.test(tag)) warn('images', `${label} uses an OG card as page content`);
    }

    /* NAP and socials on pages that show contact details */
    if (/hello@f9xr\.org/.test(html) && !html.includes(NAP.phone)) {
      warn('nap', `${label} shows the email but not the phone number`);
    }

    /* OG image file must exist */
    const ogImage = attr(html, /<meta property="og:image" content="([^"]+)"/);
    if (ogImage) {
      const relative = ogImage.replace(PRODUCT, '').replace(/^\//, '');
      try {
        await stat(path.join(DIST, relative));
      } catch {
        fail('og', `${label} og:image file is missing: ${ogImage}`);
      }
    } else {
      fail('og', `${label} has no og:image`);
    }
  }

  /* Sitemap coverage: every indexable page is listed, every listed page exists. */
  for (const file of files) {
    const html = await readFile(file, 'utf8');
    const robots = attr(html, /<meta name="robots" content="([^"]+)"/) ?? '';
    if (robots.includes('noindex')) continue;
    const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
    if (canonical && !sitemapUrls.includes(canonical)) {
      fail('sitemap', `${canonical} is missing from sitemap.xml`);
    }
  }

  for (const url of sitemapUrls) {
    if (!canonicalSet.has(url)) {
      fail('sitemap', `${url} is in sitemap.xml but no page declares it as canonical`);
    }
  }

  /* Social profile consistency across the built output. */
  const homeHtml = await readFile(path.join(DIST, 'index.html'), 'utf8');
  for (const social of SOCIALS) {
    if (!homeHtml.includes(social)) fail('social', `home is missing the profile ${social}`);
  }
  if (!homeHtml.includes(NAP.home)) fail('nap', 'home is missing the parent site URL');
  for (const value of [NAP.name, NAP.phone, NAP.email]) {
    if (!homeHtml.includes(value)) fail('nap', `home is missing "${value}"`);
  }

  /* Root text files (PRD 28.2). */
  for (const required of [
    'robots.txt',
    'humans.txt',
    'ai.txt',
    'gpc.txt',
    'llms.txt',
    'site.webmanifest',
    'favicon.ico',
    'favicon.svg',
    'apple-touch-icon.png',
    'icon-192.png',
    'icon-512.png',
    '.nojekyll',
    'pdf.worker.min.mjs',
    '.well-known/gpc.json',
  ]) {
    try {
      await stat(path.join(DIST, required));
    } catch {
      fail('root-files', `dist/${required} is missing`);
    }
  }

  const gpc = JSON.parse(await readFile(path.join(DIST, '.well-known/gpc.json'), 'utf8'));
  if (gpc.gpc !== true) fail('privacy', 'gpc.json does not declare gpc: true');

  const robots = await readFile(path.join(DIST, 'robots.txt'), 'utf8');
  if (!robots.includes(`${PRODUCT}/sitemap.xml`)) {
    fail('robots', `robots.txt does not reference ${PRODUCT}/sitemap.xml`);
  }
  // The disallow must match where the app actually lives (base-aware).
  if (!robots.includes(`Disallow: ${BASE}/app/`)) {
    fail('robots', `robots.txt does not disallow ${BASE}/app/`);
  }

  const aiTxt = await readFile(path.join(DIST, 'ai.txt'), 'utf8');
  if (!aiTxt.includes(`Disallow: ${BASE}/app/`)) {
    fail('ai.txt', `ai.txt does not disallow ${BASE}/app/`);
  }

  report(files.length, sitemapUrls.length);
}

function report(pageCount, sitemapCount) {
  for (const warning of warnings) console.warn(`  warn  ${warning}`);

  if (errors.length === 0) {
    console.log(
      `\naudit-consistency: OK — ${pageCount} pages checked, ${sitemapCount} sitemap URLs.`
    );
    if (warnings.length > 0) console.log(`  ${warnings.length} warning(s).`);
    return;
  }

  for (const error of errors) console.error(`  FAIL  ${error}`);
  console.error(`\naudit-consistency: ${errors.length} problem(s) across ${pageCount} pages.`);
  process.exit(1);
}

main().catch((error) => {
  console.error('audit-consistency crashed:', error);
  process.exit(1);
});
