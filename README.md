# F9XR's Quotyy

AI-powered quotation collection and comparison. Describe what you need, drop in the
quotes vendors sent, and read one table with the landed total cost, the risks and a
recommendation that shows its numbers.

Built by **F9XR Team**. Astro static site on GitHub Pages, with Puter.js for sign-in,
storage and AI. No server of ours holds your quotes.

- Site: <https://f9xr.org/quotyy>
- Product docs: [`PRD.md`](./PRD.md)
- Visual rules: [`DESIGN.md`](./DESIGN.md)

## Quick start

```bash
npm install
npm run dev           # http://localhost:4321/quotyy/
npm run build         # prebuild generates OG cards + icons + pdf worker, then Pagefind
npm run preview       # http://localhost:4321/quotyy/
```

### Deployment path

The site ships as a **project** repository, so GitHub Pages serves it under
`https://f9xr.org/quotyy/`. `astro.config.mjs` reads two variables:

```bash
PUBLIC_SITE_URL=https://f9xr.org        # origin, no trailing slash (default)
PUBLIC_BASE_PATH=/quotyy/               # default; set `/` for a subdomain

# Dedicated subdomain instead:
PUBLIC_SITE_URL=https://quotyy.f9xr.org PUBLIC_BASE_PATH=/ npm run build
```

Everything that follows the base is derived at build time — canonical and OG URLs
(`src/data/site.ts`), `sitemap.xml`, and the generated `robots.txt` / `ai.txt` endpoints.
The `quotyy:base-path` integration rewrites hand-written root-relative `href`/`src`
attributes, so pages can keep writing `/features`.

If the app will not start, it now says so instead of showing a skeleton: the failure
panel names the reason, prints the base path, SDK state and mode, and offers Retry,
demo and back-to-site. `PUBLIC_PUTER_SRC` overrides the SDK URL for pinning or
self-hosting.

Useful extras:

```bash
npm run check              # astro check (TypeScript + .astro)
npm run audit:mojibake     # fails on UTF-8-read-as-Windows-1252 garbage
npm run audit:consistency  # brand, titles, canonicals, sitemap, h1, images, NAP, socials
```

The app is at `/app`. Append `?demo=1` (or open `/app/?demo=1`) to run it against the
mock adapter with three sample vendors, no Puter account and no cost.

## How it is put together

| Area | Choice | Where |
| --- | --- | --- |
| Framework | Astro 5, `output: 'static'` | `astro.config.mjs` |
| Tokens | CSS custom properties generated from DESIGN.md | `src/styles/tokens.css` |
| Brand, contact, nav | One module, imported everywhere | `src/data/site.ts` |
| SEO | One `<Seo />` with the JSON-LD graph | `src/components/Seo.astro` |
| Search | Pagefind, built at deploy time | `src/components/SearchDialog.astro`, `src/scripts/site.ts` |
| Chrome | Navbar with disclosure dropdowns, footer reveal, shortcuts | `src/components/`, `src/styles/chrome.css` |
| App data | `puter.kv` (or localStorage in demo) | `src/app/store.ts` |
| AI | `puter.ai.chat()` behind a provider interface | `src/lib/providers/`, `src/lib/puter/` |
| Money maths | Deterministic code, never the model | `src/lib/domain/cost.ts`, `src/lib/domain/scoring.ts` |

### The rule that shapes the code

The model **reads**; code **computes**. Extraction returns structured fields and never a
final price. `computeLandedCost` recalculates every total from the line items, and a
mismatch with the vendor's printed total becomes a visible flag instead of a wrong number.

## App flows that work today

1. **Sign in** with Puter, or take the demo (which can seed a full sample comparison).
2. **New request** — free text, then "Structure with AI" proposes line items you can edit.
   A finished request can be duplicated when the same purchase comes round again.
3. **Add a quote** — paste text, or upload a PDF (parsed in the browser with pdf.js), TXT,
   CSV or Markdown. Extraction is schema-validated against `extractionSchema`; invalid
   replies are refused rather than guessed at.
4. **Review** — edit fields and line prices, link each vendor line to the requested item it
   satisfies, recompute the landed total live, then confirm. A vendor who re-quotes creates
   a new version: the earlier figures stay in the history.
5. **Compare** — weights you control, pinned first column, score bars, best-per-criterion
   highlighting, cheapest and best-value shown separately, plain-language reasoning,
   decision record, CSV export and print-to-PDF.
6. **Ask what if** — scale the quantity or exclude a vendor; the ranking, the split award
   and the reasoning all update, with the assumptions stated above the result.
7. **Split award** — the cheapest vendor per line item, compared against the best single
   vendor on the same basis (item subtotals, because freight and tax cannot be split).
8. **Per-unit prices** — one basis for every vendor, so pack sizes cannot flatter a price.
9. **Multi-currency** — a quote in USD sits in the same table as one in INR, converted at a
   dated rate that is printed next to the converted total.
10. **Vendors and settings** — an address book, plus base currency, default weights, theme,
    corrections opt-in, full export and delete-everything.

### Money rules worth knowing

- `computeLandedCost` converts with the table in `src/lib/domain/fx.ts` **and reports the
  rate and its date**; a converted figure without its rate is not defensible in a review.
- "Cheapest" only ever refers to a quote that can actually be awarded. An expired or
  incomplete quote cannot wear the badge, even if it is the lowest number.
- What-if pricing is explicitly an assumption: linear item pricing, fixed freight. The UI
  says so next to the controls rather than presenting it as a quote.

## Deliberate decisions and deviations

These are the places this build interprets the PRD/DESIGN pair. Each is easy to change.

1. **Typography.** DESIGN.md specifies *Google Sans 18 Pt*, which is not publicly
   licensable for the web. `--font-sans` declares it first (so it applies where installed
   and when a licensed webfont is added) and falls back to a system stack. One family
   only, as DESIGN.md requires.
2. **No Tailwind.** PRD 12.2 lists it, but PRD 22.1 / FR-9.2 require tokens in
   `tokens.css` with no hard-coded visual values. Hand-written CSS over custom properties
   meets both goals with a smaller payload. Components never hard-code a colour or size.
3. **Dark by default, light on request.** DESIGN.md's shell is dark; FR-9.15 requires a
   toggle. Dark is the default, `prefers-color-scheme` is honoured on first visit, and the
   manual choice persists. Light mode keeps the same blue accent, darkened for AA contrast.
4. **Screenshots page uses live previews.** PRD 29 wants Playwright-captured screenshots in
   demo mode. Until that pipeline exists, `/product/screenshots` renders mockups from the
   same tokens and says plainly that they are previews, not photographs.
5. **PDF reading is client-side.** `pdfjs-dist` is imported lazily and its worker is copied
   into `public/` by `scripts/copy-pdf-worker.mjs`; only app routes ever fetch it.
6. **`/app` is client-rendered.** PRD 12.3 requires it: one static shell, hash routes, no
   SSR. `robots.txt` disallows it and the page is `noindex`.
7. **CSP is a meta tag.** GitHub Pages cannot set response headers. The policy allows
   `'self'` and the Puter origins and permits inline script/style, which the pre-paint theme
   script and Astro's inlined CSS need. Re-test sign-in on a staging build before tightening.
8. **Vendor-side reply is email-first.** Per PRD 34.3, send automation, inbound addresses
   and reminders are the next release. The product drafts the request; you send it and drop
   the reply in.
9. **No analytics.** `site.analyticsEnabled` is `false`, so no consent banner is shown and
   `gpc.txt` claims exactly what the site does: nothing to opt out of because nothing is
   collected.
10. **Canonical host is the parent site path.** `f9xr.org` is the account's
    GitHub Pages user site, so this project is served at `https://f9xr.org/quotyy/`.
    `astro.config.mjs` sets `base: '/quotyy/'`, the `quotyy:base-path` integration
    prefixes hand-written root-relative links, and `scripts/audit-consistency.mjs`
    fails the build on any URL that escapes the base. To move to a dedicated
    subdomain, build with `PUBLIC_SITE_URL=https://quotyy.f9xr.org PUBLIC_BASE_PATH=/`.

## Repository layout

```
src/
  app/            app views, store, router (client-side)
  components/     Navbar, Dropdown, Footer, Seo, Search, Shortcuts, Breadcrumbs, ...
  content/        blog and guides (Markdown, validated frontmatter)
  data/           site.ts, routes.ts, solutions.ts, shortcuts.ts, ai.ts
  layouts/        BaseLayout (ClientRouter), DocLayout
  lib/
    domain/       types, cost, scoring, extract (schema + matching)
    providers/    auth / ai / storage / db interfaces + selection
    puter/        Puter adapter and SDK loader
    mock/         demo adapter with sample vendors
    pdf.ts        PDF to text in the browser
  pages/          routes, sitemap.xml endpoint, 404
  styles/         tokens, global, components, chrome, ui, app
scripts/          generate-og, generate-icons, copy-pdf-worker, audits
public/           robots.txt, humans.txt, ai.txt, gpc.txt, llms.txt, manifest, .nojekyll
```

## Quality gates

`npm run build` plus the two audits must pass before deploy; the GitHub Actions workflow
also runs `astro check` and a broken-link check, and blocks on any failure.

- Brand spelling, one `h1` per indexable page, titles and descriptions in range
- Every canonical is `https` on the canonical host and appears in `sitemap.xml`
- Every sitemap URL is canonical and every indexable page is listed
- No mojibake anywhere in source or output
- Every `<img>` has `alt`, `width` and `height`; OG images exist
- NAP and all six social URLs match `src/data/site.ts` everywhere

## Known gaps

- Automated RFQ sending, vendor reply links, inbound email parsing and scheduled reminders
  (PRD 34.3, v1.0).
- Team workspaces; snapshot/PDF sharing only for now.
- The extraction accuracy spike (PRD 37: 50 real quotes, 90% field-level) has not been run.
- Image-heavy uploads (JPG/PNG scans) are not yet sent to a vision model: paste the text or
  use a PDF with a text layer.
