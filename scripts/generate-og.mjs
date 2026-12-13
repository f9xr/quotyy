/**
 * Open Graph / social cards.
 *
 * Renders 1200x630 PNGs from an inline SVG template, so social previews match
 * DESIGN.md (charcoal #202124 field, blue #70B1FF accent, one sans family,
 * thin multicolour rule at the foot) and every key page gets a unique card
 * (PRD 23.3, 28.4). Runs before `astro build`.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT_DIR = path.join(process.cwd(), 'public', 'og');

const W = 1200;
const H = 630;

/** Cards to generate: slug + kicker + title lines. */
const cards = [
  {
    slug: 'default',
    kicker: "F9XR's Quotyy",
    lines: ['Every vendor quote,', 'compared in one table.'],
  },
  {
    slug: 'features',
    kicker: 'Features',
    lines: ['Extraction, landed cost,', 'scoring and export.'],
  },
  {
    slug: 'how-it-works',
    kicker: 'How it works',
    lines: ['Describe the need.', 'Get a ranked comparison.'],
  },
  {
    slug: 'pricing',
    kicker: 'Pricing',
    lines: ['Start free.', 'Pay for the work you do.'],
  },
  {
    slug: 'faq',
    kicker: 'FAQ',
    lines: ['Straight answers about', 'quotes, privacy and cost.'],
  },
  {
    slug: 'blog',
    kicker: 'Blog',
    lines: ['Notes on buying well', 'from F9XR Team.'],
  },
  {
    slug: 'guides',
    kicker: 'Guides',
    lines: ['Practical how-tos for', 'comparing vendor quotes.'],
  },
  {
    slug: 'compare-quotes',
    kicker: 'Product',
    lines: ['Compare quotes', 'side by side.'],
  },
  {
    slug: 'vendor-replies',
    kicker: 'Product',
    lines: ['Vendors reply without', 'creating an account.'],
  },
  {
    slug: 'screenshots',
    kicker: 'Screenshots',
    lines: ['The real interface,', 'screen by screen.'],
  },
  {
    slug: 'solutions',
    kicker: 'Solutions',
    lines: ['Built for the way', 'you actually buy.'],
  },
  {
    slug: 'company',
    kicker: 'Company',
    lines: ['F9XR Team builds', "F9XR's Quotyy."],
  },
  {
    slug: 'contact',
    kicker: 'Contact',
    lines: ['Talk to F9XR Team.'],
  },
  {
    slug: 'privacy',
    kicker: 'Privacy',
    lines: ['Your quotes stay', 'in your own account.'],
  },
  {
    slug: 'terms',
    kicker: 'Terms',
    lines: ['The agreement for', "using F9XR's Quotyy."],
  },
  {
    slug: 'changelog',
    kicker: 'Changelog',
    lines: ['What shipped,', 'newest first.'],
  },
  {
    slug: 'sitemap',
    kicker: 'Sitemap',
    lines: ['Every page on', 'this site.'],
  },
  {
    slug: 'app',
    kicker: "F9XR's Quotyy",
    lines: ['Open the app.'],
  },
];

const escapeXml = (s) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function template({ kicker, lines }) {
  const font = 'Segoe UI, Arial, Helvetica, sans-serif';
  const titleSize = lines.length === 1 ? 92 : 78;
  const lineHeight = titleSize * 1.12;
  const startY = 320 - ((lines.length - 1) * lineHeight) / 2;

  const title = lines
    .map(
      (line, i) =>
        `<text x="88" y="${Math.round(startY + i * lineHeight)}" font-family="${font}" font-size="${titleSize}" font-weight="700" fill="${i === 0 ? '#70B1FF' : '#F8F9FA'}" letter-spacing="-1.5">${escapeXml(line)}</text>`
    )
    .join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">
  <rect width="${W}" height="${H}" fill="#202124"/>
  <rect x="88" y="96" width="56" height="6" rx="3" fill="#4285F4"/>
  <text x="88" y="160" font-family="${font}" font-size="26" font-weight="500" fill="#AFB2B6" letter-spacing="3.2">${escapeXml(kicker.toUpperCase())}</text>
  ${title}
  <text x="88" y="512" font-family="${font}" font-size="26" font-weight="500" fill="#CAD1DD">F9XR's Quotyy</text>
  <text x="88" y="548" font-family="${font}" font-size="20" fill="#AFB2B6">Vendor quotes, extracted and compared. By F9XR Team.</text>
  <rect x="88" y="556" width="1024" height="4" rx="2" fill="#1B3C72"/>
  <rect x="88" y="556" width="340" height="4" rx="2" fill="#4285F4"/>
  <rect x="428" y="556" width="120" height="4" rx="2" fill="#70B1FF"/>
</svg>`;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  for (const card of cards) {
    const svg = template(card);
    // Keep the SVG beside the PNG so the source is reviewable in the repo.
    await writeFile(path.join(OUT_DIR, `${card.slug}.svg`), svg, 'utf8');
    await sharp(Buffer.from(svg))
      .png({ compressionLevel: 9, quality: 90 })
      .toFile(path.join(OUT_DIR, `${card.slug}.png`));
  }
  console.log(`[og] generated ${cards.length} social cards in public/og/`);
}

main().catch((error) => {
  console.error('[og] failed:', error);
  process.exit(1);
});
