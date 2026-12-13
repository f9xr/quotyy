# F9XR's Quotyy: Product Requirements Document

**Product:** F9XR's Quotyy, AI-powered quotation collection and comparison\
**Maker:** F9XR Team\
**Version:** 1.1 (Draft)\
**Date:** December 12, 2026\
**Status:** For review

> **Naming and assumptions:** The product is **F9XR's Quotyy** and it is made by **F9XR Team**. Use "F9XR's Quotyy" for the product and "F9XR Team" for the organisation everywhere. The product is a procurement helper for individuals, freelancers and small and mid-size businesses, built on Astro, hosted on GitHub Pages and powered by Puter.js for cloud, AI and user accounts. Anything marked **\[Assumption\]** should be confirmed.

## 1. Executive Summary

Buying anything from vendors (printing, packaging, IT hardware, event services, construction materials, SaaS licences, logistics) means chasing quotations over email, WhatsApp, PDFs and phone calls, then comparing them by hand. Quotes arrive in different formats, with different units, taxes, delivery terms and validity periods. The "cheapest" quote is often not the best-value quote once hidden costs are counted.

F9XR's **Quotyy** automates this loop. A user describes what they need once. F9XR's Quotyy sends the request to selected vendors, collects the replies (including messy PDFs, emails and spreadsheets), uses AI to extract and normalise every quote into a common structure, and produces a transparent side-by-side comparison with a recommended best option and an explanation of *why*.

**Delivery constraint:** The front end is built with **Astro** and hosted on **GitHub Pages** (static hosting). Because GitHub Pages cannot run server code, accounts, AI, storage and the database run through Puter.js directly from the browser, and only the few jobs a browser cannot do (vendor email, inbound replies) need a small Puter Worker or external service. Section 34 covers this and supersedes Section 12.

## 2. Problem Statement

| Pain point | Impact |
| --- | --- |
| Quotes arrive in inconsistent formats (PDF, email body, image, Excel) | Hours of manual re-keying; transcription errors |
| Hidden costs (tax, shipping, installation, minimum order, payment terms) | The "cheapest" quote is not the cheapest in total |
| Vendors reply at different times, with different assumptions | Apples-to-oranges comparisons |
| No audit trail of who was asked, who replied, why a vendor was chosen | Weak accountability and poor repeat purchasing |
| Following up with non-responsive vendors is manual | Lost time and missed deadlines |

## 3. Vision, Goals and Non-Goals

### 3.1 Vision

Make getting the best price from vendors as easy as asking one question.

### 3.2 Goals

1. **Cut quote-comparison time by 80%+** versus the manual process.
2. **Surface true total cost**, not just the headline price.
3. **Handle messy real-world input**: PDFs, emails, screenshots, spreadsheets.
4. **Be explainable**: every recommendation shows the numbers and reasoning behind it.
5. **Be fast and free to start**: a static, SEO-friendly Astro site with near-zero hosting cost.

### 3.3 Non-Goals (v1)

- F9XR's Quotyy is **not a marketplace**; it does not list or sell vendor inventory.
- No payment processing, purchase orders or invoicing.
- No automated price negotiation with vendors (considered for v2).
- No native mobile apps (the site is responsive; PWA is a later option).
- No guarantee of vendor pricing; F9XR's Quotyy reports what vendors quote.

## 4. Success Metrics

| Metric | Target (first 6 months) |
| --- | --- |
| Time from request to ranked comparison (median) | Under 48 h, with under 5 min of user effort |
| Extraction accuracy (line items, price, tax, validity) | 95%+ field-level on the evaluation set |
| Quote response rate to RFQs sent | 50%+ |
| Users who complete a comparison after creating a request | 60%+ |
| User-reported savings vs. their first quote | Median 8%+ **\[Assumption\]** |
| Weekly active requesters | 500 by month 6 **\[Assumption\]** |
| Lighthouse score (Performance, Accessibility, SEO) | 95+ on marketing pages |
| Hallucination rate (AI output not supported by source quote) | Under 1% |

## 5. Target Users and Personas

### Persona 1: Priya, Small-business owner

Runs a 12-person company. Buys office equipment, printing and services. Not a procurement specialist. Wants a clear "pick this one" answer and the confidence that it is correct.

### Persona 2: Arjun, Procurement or operations manager

Handles dozens of RFQs per quarter. Needs templates, vendor lists, audit trails, team sharing and exportable reports for approval.

### Persona 3: Meera, Freelancer or event planner

Buys per project (venues, catering, equipment hire). Needs speed and mobile-friendliness. Reuses vendor lists across projects.

### Persona 4: The vendor (secondary user)

Receives RFQs and replies by email, upload link or structured form. Must find replying frictionless, with **no account required**, or vendors will ignore requests.

## 6. Core User Journeys

### Journey A: Create a request and get a comparison

1. User signs in and clicks **New Request**.
2. Describes the need in plain language ("500 A5 brochures, 4-colour, matte, delivered to Hyderabad by Dec 28") or fills a structured form. AI converts free text into a structured RFQ the user can edit.
3. User picks vendors from their saved list, or pastes emails/contacts.
4. F9XR's Quotyy sends the RFQ and gives each vendor a unique reply link plus an email reply path.
5. Quotes arrive. AI extracts and normalises each one; the user sees a live-updating comparison table.
6. F9XR's Quotyy highlights the recommended vendor with reasoning and flags risks (expired quote, missing delivery cost, unusual price).
7. User exports a PDF/CSV summary, shares it for approval, or selects a vendor and records the decision.

### Journey B: Upload existing quotes

User already has three PDFs in their inbox. They drag them into F9XR's Quotyy, confirm the extracted data and receive the comparison with no RFQ sending.

### Journey C: Vendor reply

Vendor opens the link in the RFQ email, sees requirements, and either uploads a PDF/Excel, types the quote into a simple form, or replies directly to the email. No signup.

## 7. Scope by Release

### MVP (v0.1): Compare quotes you already have

- Auth, projects/requests, manual vendor entry
- Upload PDF/image/Excel/CSV quotes; AI extraction with human review
- Side-by-side comparison, total-cost calculation, weighted ranking
- Export to PDF/CSV
- Public marketing site on Astro (Home, Features, How it works, Pricing, FAQ, Blog)

### v1.0: Collect quotes automatically

- RFQ builder with AI-assisted drafting
- Email sending with vendor reply links and inbound email parsing
- Automated reminders and deadlines
- Vendor address book and history
- Team workspaces, comments, approval flow

### v2.0: Intelligence layer

- Price benchmarking against historical quotes
- Vendor scorecards (response time, reliability, price trend)
- Negotiation assistant (drafts counter-offers for user approval)
- Integrations: Google Sheets, Slack, accounting tools, WhatsApp Business **\[Assumption\]**
- Multi-currency with live rates; multilingual extraction

## 8. Functional Requirements

Priority key: **P0** must-have for release, **P1** should-have, **P2** nice-to-have.

### 8.1 Accounts and Workspaces

| ID | Requirement | Priority | Release |
| --- | --- | --- | --- |
| FR-1.1 | Sign up and sign in via email magic link and Google OAuth | P0 | MVP |
| FR-1.2 | Personal workspace created automatically | P0 | MVP |
| FR-1.3 | Invite teammates with roles (Owner, Editor, Viewer) | P1 | v1.0 |
| FR-1.4 | Account deletion and full data export | P0 | MVP |

### 8.2 Requests (RFQs)

| ID | Requirement | Priority | Release |
| --- | --- | --- | --- |
| FR-2.1 | Create a request with title, description, quantity, specs, delivery location, required-by date and quote deadline | P0 | MVP |
| FR-2.2 | AI converts free-text needs into structured line items; the user can edit before saving | P0 | v1.0 |
| FR-2.3 | Request templates (reusable for recurring purchases) | P1 | v1.0 |
| FR-2.4 | Attach files (drawings, specs, reference images) | P1 | v1.0 |
| FR-2.5 | Request status: Draft, Sent, Collecting, Compared, Decided, Closed | P0 | MVP |
| FR-2.6 | Duplicate and re-run a past request | P1 | v1.0 |

### 8.3 Vendors

| ID | Requirement | Priority | Release |
| --- | --- | --- | --- |
| FR-3.1 | Add, edit and tag vendors (name, contact, category, notes) | P0 | MVP |
| FR-3.2 | Import vendors from CSV | P1 | v1.0 |
| FR-3.3 | Per-vendor history across requests | P1 | v1.0 |
| FR-3.4 | Vendor suggestions by category **\[Assumption: user-curated only in v1; no external vendor database\]** | P2 | v2.0 |

### 8.4 Quote Collection

| ID | Requirement | Priority | Release |
| --- | --- | --- | --- |
| FR-4.1 | Upload quotes: PDF, PNG/JPG, XLSX, CSV, DOCX, pasted text | P0 | MVP |
| FR-4.2 | Send RFQ by email with unique, expiring vendor reply link | P0 | v1.0 |
| FR-4.3 | Vendor reply page: upload a file or fill a simple form, no login | P0 | v1.0 |
| FR-4.4 | Dedicated per-request inbound email address; replies and attachments are auto-attached to the request | P1 | v1.0 |
| FR-4.5 | Automated reminders before the deadline, configurable | P1 | v1.0 |
| FR-4.6 | Revised quotes from the same vendor create a new version; the history is kept | P0 | v1.0 |
| FR-4.7 | Vendor can decline to quote, with an optional reason | P1 | v1.0 |

### 8.5 AI Extraction and Normalisation

| ID | Requirement | Priority | Release |
| --- | --- | --- | --- |
| FR-5.1 | Extract: vendor, quote number, date, validity, currency, line items (description, qty, unit, unit price), subtotal, taxes, shipping, discounts, total, payment terms, lead time, warranty, notes | P0 | MVP |
| FR-5.2 | Map vendor line items to the request's line items; flag unmatched, extra and missing items | P0 | MVP |
| FR-5.3 | Normalise units (e.g. dozen vs. pieces, kg vs. g) and currency | P0 | MVP |
| FR-5.4 | Per-field confidence score; low-confidence fields highlighted for review | P0 | MVP |
| FR-5.5 | Click any extracted value to see its source location in the original document | P1 | MVP |
| FR-5.6 | User can correct any field; corrections are stored and used to improve the evaluation set (with consent) | P0 | MVP |
| FR-5.7 | Detect scanned and handwritten quotes through OCR | P1 | MVP |
| FR-5.8 | Detect and flag anomalies: arithmetic mismatches, expired quotes, missing taxes or shipping, outlier prices | P0 | MVP |

### 8.6 Comparison and Recommendation

| ID | Requirement | Priority | Release |
| --- | --- | --- | --- |
| FR-6.1 | Side-by-side comparison table: one column per vendor, rows per line item plus totals | P0 | MVP |
| FR-6.2 | **Landed total cost** calculation: items + tax + shipping + installation + fees - discounts | P0 | MVP |
| FR-6.3 | Adjustable criteria weights (price, delivery time, payment terms, warranty, vendor history) with sensible defaults | P0 | MVP |
| FR-6.4 | Ranked list with a score breakdown per criterion | P0 | MVP |
| FR-6.5 | AI recommendation summary in plain language, citing the quote data it used | P0 | MVP |
| FR-6.6 | Highlight best value per row and per criterion | P1 | MVP |
| FR-6.7 | "What-if" mode: change quantity, exclude a vendor, or toggle an assumption and see results update | P1 | v1.0 |
| FR-6.8 | Split-award view: cheapest vendor per line item, with the combined total and trade-offs | P2 | v2.0 |
| FR-6.9 | Price-per-unit comparison when vendors quote different pack sizes | P0 | MVP |

### 8.7 Decision, Sharing and Export

| ID | Requirement | Priority | Release |
| --- | --- | --- | --- |
| FR-7.1 | Mark a vendor as selected and record the reason | P0 | MVP |
| FR-7.2 | Export comparison as PDF and CSV/XLSX | P0 | MVP |
| FR-7.3 | Shareable read-only link for stakeholders (revocable, optional expiry) | P1 | v1.0 |
| FR-7.4 | Comments and approval request on a comparison | P2 | v1.0 |
| FR-7.5 | Email a decision notice to winning and non-winning vendors (templated, editable) | P2 | v2.0 |

### 8.8 Notifications

| ID | Requirement | Priority | Release |
| --- | --- | --- | --- |
| FR-8.1 | Email notification when a new quote arrives, when all quotes are in, and when a deadline passes | P1 | v1.0 |
| FR-8.2 | In-app notification centre | P2 | v1.0 |

## 9. AI Requirements and Guardrails

### 9.1 What the AI does

1. **Intake:** Turn free-text needs into structured RFQ line items and draft the vendor-facing message.
2. **Extraction:** Read heterogeneous documents and return strictly structured JSON that matches the quote schema.
3. **Matching:** Align vendor line items with requested items, even when descriptions differ.
4. **Analysis:** Flag anomalies and compute explanations for rankings.
5. **Summarisation:** Write the recommendation narrative.

### 9.2 Design principles

- **Numbers are computed by code, not by the model.** The LLM extracts and explains; deterministic code performs all arithmetic, currency conversion, ranking and totals. The model never produces a final price on its own.
- **Structured output only.** Extraction responses are validated against a JSON schema; invalid responses are retried and then routed to manual review.
- **Grounded and cited.** Every extracted value links to a source span or page region. Recommendation text may only reference values present in the structured data.
- **Human in the loop.** Low-confidence or anomalous quotes require user confirmation before they enter the ranking.
- **Model-agnostic interface.** The backend wraps the LLM behind a provider-neutral interface so the model can be swapped (e.g. the Claude API) without front-end changes.
- **No silent training.** User documents are not used to train models. Correction data is used for evaluation only with explicit opt-in.

### 9.3 Evaluation

- Maintain a labelled evaluation set of at least 300 real-world quotes (diverse formats, languages, industries) with anonymised data.
- Track field-level precision and recall, line-item match accuracy and anomaly-detection recall.
- Run the evaluation suite in CI on every prompt or model change; block release on regression beyond an agreed threshold.

### 9.4 Failure handling

| Failure | Behaviour |
| --- | --- |
| Unreadable or corrupt file | Show a clear error; offer manual entry |
| Low OCR confidence | Mark fields for review; do not auto-rank |
| Model timeout or rate limit | Queue and retry with backoff; show a "processing" state |
| Ambiguous line-item match | Ask the user to confirm the mapping |
| Detected prompt injection inside a vendor document | Treat document text strictly as data; ignore embedded instructions; flag the quote |

## 10. Comparison and Scoring Methodology

### 10.1 Landed total cost

`Landed Total = Σ(qty × unit price) + taxes + shipping + installation + other fees − discounts`, converted to the user's base currency at the rate on the quote date.

### 10.2 Weighted score

Each criterion is normalised to 0-100 across the vendors in the comparison, then weighted.

| Criterion | Default weight | Normalisation |
| --- | --- | --- |
| Landed total cost | 50% | Lowest = 100, scaled linearly |
| Lead time vs. required-by date | 20% | Meets date = 100; penalty per late day |
| Payment terms | 10% | Longer credit terms score higher |
| Warranty and support | 10% | Based on stated terms |
| Vendor history (v1.0+) | 10% | Past on-time and quality notes |

Users can change weights or switch to **"lowest price only"** mode. The recommendation always shows the cheapest option separately from the best-value option so the trade-off is visible.

### 10.3 Comparability rules

- Quotes with missing mandatory items are flagged **incomplete** and shown with an estimated gap, not silently ranked first.
- Expired quotes are excluded from the ranking by default (user can override).
- Alternates and substitutions proposed by a vendor are shown separately and clearly marked.

## 11. UX and Information Architecture

### 11.1 Design principles

- Plain language over procurement jargon.
- One primary action per screen.
- Always show *why* (sources, scores, assumptions).
- Mobile-first, keyboard-accessible, WCAG 2.2 AA.

### 11.2 Site map (Astro routes)

**Public (fully static, prerendered):**

| Route | Purpose |
| --- | --- |
| `/` | Landing page: value proposition, demo, CTA |
| `/features` | Feature overview |
| `/how-it-works` | Three-step explainer |
| `/pricing` | Plans |
| `/faq` | Common questions |
| `/blog` and `/blog/[slug]` | SEO content (Astro content collections, Markdown/MDX) |
| `/legal/privacy`, `/legal/terms` | Policies |
| `/vendor/reply/[token]` | Vendor reply page (static shell; data loaded via API) |

**App (client-side islands calling the API):**

| Route | Purpose |
| --- | --- |
| `/app` | Dashboard: open requests, recent comparisons |
| `/app/requests/new` | Create request (free text or form) |
| `/app/requests/[id]` | Request detail: vendors, status, quotes |
| `/app/requests/[id]/compare` | Comparison view |
| `/app/vendors` | Vendor list and history |
| `/app/settings` | Account, team, weights, integrations |

### 11.3 Key screens

1. **New Request:** a single text box ("What do you need?"), with the AI-structured preview shown beside it for edit.
2. **Quote inbox:** cards per vendor showing status (Waiting, Received, Needs review, Declined, Expired).
3. **Review extraction:** split view with the original document on the left and extracted fields on the right; low-confidence fields highlighted.
4. **Comparison:** sticky header with vendor names; row groups for items, fees, terms; winner badge; weight sliders; "Why this recommendation?" panel.
5. **Share and export:** one-click PDF and a link.

### 11.4 Empty, loading and error states

Each screen defines an empty state with a clear next step, skeleton loaders for AI processing (with a plain-language progress message), and actionable error messages.

## 12. Technical Architecture

### 12.1 The key constraint

**GitHub Pages serves static files only.** It cannot run server code, hold secrets, receive webhooks, process email or call AI APIs safely. Any API key placed in client-side code would be public. Therefore Quotyy uses a **static front end plus a separate serverless backend**.

> **Superseded by Section 34.** F9XR's Quotyy uses **Puter.js** for auth, AI, file storage and the key-value database, so no separate backend or API keys are needed for the core product. Read Sections 12.2 and 12.4 through Section 34 wherever they differ.

### 12.2 High-level architecture

| Layer | Choice | Notes |
| --- | --- | --- |
| Front end | **Astro** (static output) with interactive islands in **React** or **Svelte** **\[Assumption\]** | Marketing pages ship zero JS by default; app screens hydrate only where needed (`client:load`, `client:visible`) |
| Styling | Tailwind CSS | Design tokens, dark mode |
| Hosting | **GitHub Pages** via GitHub Actions | Custom domain and HTTPS supported |
| API and compute | Serverless functions, e.g. Cloudflare Workers or Supabase Edge Functions **\[Assumption\]** | Holds secrets; calls the LLM; validates input |
| Database | Postgres (e.g. Supabase) with row-level security | Users, requests, vendors, quotes, versions |
| File storage | Object storage (S3-compatible or Supabase Storage) | Private buckets, signed URLs, virus scanning |
| Auth | Supabase Auth or similar (magic link, Google OAuth) | JWT used by the front end |
| Background jobs | Queue plus worker (e.g. Cloudflare Queues or pg-based queue) | OCR, extraction, reminders, email sending |
| Email | Transactional provider (e.g. Resend, Postmark) plus inbound parsing | Per-request reply addresses |
| AI | LLM API behind a provider-neutral wrapper; OCR/document parsing service | Structured output with JSON schema validation |
| Monitoring | Error tracking (e.g. Sentry), uptime checks, log aggregation | Alerts on extraction failures |

### 12.3 Astro-on-GitHub-Pages specifics

- **Output mode:** `output: 'static'` in `astro.config.mjs`. No SSR adapters (these need a server).
- **Base path:** if deployed at `username.github.io/quotyy`, set `site` and `base: '/quotyy'` and use base-aware links. With a custom domain, `base` can be `/`.
- **Deployment:** GitHub Actions workflow using the official `withastro/action` and `actions/deploy-pages`, triggered on pushes to `main`. Preview builds on pull requests.
- **Dynamic routes:** `/app/requests/[id]` cannot be prerendered for unknown IDs. Use a single static shell page and read the ID from the URL query or hash (e.g. `/app/request?id=...`) with client-side data fetching.
- **SPA fallback:** add a `404.html` that redirects or handles client-side routing for deep links.
- **Environment variables:** only public values (API base URL, public auth key) are embedded at build time via `PUBLIC_` variables. **No secrets in the repository or bundle.**
- **CORS:** the API allows only the Pages origin and the custom domain.
- **Content:** blog and docs through Astro content collections; sitemap and RSS via official integrations; Open Graph images generated at build time.
- **Limits to respect:** GitHub Pages recommends a published site under 1 GB and soft-limits bandwidth to about 100 GB per month, so large assets are served from object storage or a CDN. Re-verify current limits before launch.

### 12.4 Data flow: quote extraction

1. Browser requests a signed upload URL from the API.
2. Browser uploads the file directly to private storage.
3. API enqueues an extraction job.
4. Worker runs OCR/parsing, then LLM extraction with schema validation.
5. Deterministic code normalises units and currency and recomputes totals; mismatches become anomaly flags.
6. Result is saved; the front end receives an update (polling or realtime subscription).
7. User reviews and confirms; the comparison refreshes.

### 12.5 Core data model (simplified)

| Entity | Key fields |
| --- | --- |
| `User` | id, email, name, created\_at |
| `Workspace` | id, name, base\_currency, default\_weights |
| `Request` | id, workspace\_id, title, description, status, required\_by, quote\_deadline |
| `RequestItem` | id, request\_id, description, qty, unit, specs |
| `Vendor` | id, workspace\_id, name, email, phone, category, notes |
| `Invitation` | id, request\_id, vendor\_id, token, sent\_at, status |
| `Quote` | id, request\_id, vendor\_id, version, source\_file\_id, currency, valid\_until, total, lead\_time\_days, payment\_terms, warranty, status, confidence |
| `QuoteLine` | id, quote\_id, request\_item\_id (nullable), description, qty, unit, unit\_price, tax, confidence, source\_ref |
| `QuoteFlag` | id, quote\_id, type, severity, message |
| `Decision` | id, request\_id, quote\_id, reason, decided\_by, decided\_at |
| `AuditLog` | id, actor, action, entity, timestamp |

### 12.6 API surface (illustrative)

| Endpoint | Purpose |
| --- | --- |
| `POST /requests` | Create request |
| `POST /requests/{id}/parse` | AI: structure free text |
| `POST /requests/{id}/invitations` | Send RFQs |
| `POST /quotes/upload-url` | Signed upload |
| `GET /quotes/{id}` | Quote with extraction and flags |
| `PATCH /quote-lines/{id}` | User correction |
| `GET /requests/{id}/comparison` | Ranked comparison with weights |
| `POST /requests/{id}/comparison/explain` | AI recommendation narrative |
| `POST /requests/{id}/decision` | Record decision |
| `GET /vendor/replies/{token}` | Vendor reply page data (token-scoped) |

## 13. Non-Functional Requirements

### 13.1 Performance

- Marketing pages: LCP under 1.5 s on 4G; total JS under 50 KB on content pages.
- App: Time to interactive under 3 s; comparison table renders 10 vendors × 100 line items under 500 ms.
- Extraction: median under 30 s for a 5-page PDF; progress always visible.

### 13.2 Security

- All secrets server-side only; least-privilege service keys.
- Row-level security so users only access their workspace's data.
- Vendor links use unguessable, expiring, single-request tokens.
- Uploads: type and size validation, antivirus scan, private storage, signed URLs.
- Defence against prompt injection in uploaded documents (Section 9.4).
- Rate limiting and bot protection on public endpoints.
- Strict Content Security Policy, HTTPS everywhere, dependency scanning in CI.

### 13.3 Privacy and compliance

- Data processing agreement with the AI and email providers; no provider training on customer data.
- Retention controls: users can delete requests and files; defaults documented in the privacy policy.
- Comply with India's DPDP Act 2023 and the GDPR for EU users **\[Assumption: initial market India\]**; cookie consent where required.
- Vendor contact data is handled as personal data.

### 13.4 Accessibility

WCAG 2.2 AA: semantic HTML, keyboard navigation, screen-reader-friendly tables with proper headers, sufficient contrast, reduced-motion support.

### 13.5 Reliability

- Target 99.5% API availability.
- Jobs are idempotent and retried; no quote is lost if a worker fails.
- Daily database backups, with a tested restore.

### 13.6 Compatibility and localisation

- Latest two versions of Chrome, Safari, Firefox and Edge; responsive from 360 px.
- English at launch; architecture ready for i18n (Astro i18n routing). Hindi and Telugu are candidate next languages **\[Assumption\]**.
- Multi-currency support with INR as the default base currency **\[Assumption\]**.

## 14. Analytics and Instrumentation

Privacy-friendly analytics (e.g. Plausible or PostHog with consent). Core events: `request_created`, `rfq_sent`, `quote_received`, `extraction_completed`, `extraction_corrected`, `comparison_viewed`, `weights_changed`, `vendor_selected`, `export_downloaded`. Funnels: Sign-up → First request → First comparison → Decision. Track AI quality via correction rates per field.

## 15. Monetisation (Proposed)

| Plan | Audience | Includes |
| --- | --- | --- |
| Free | Individuals | 3 requests/month, 10 quote extractions/month, PDF export |
| Pro | Freelancers and small business | Unlimited requests, RFQ email sending, reminders, templates |
| Team | Growing companies | Workspaces, roles, approvals, shared vendor book, priority support |
| Enterprise | Larger orgs | SSO, audit logs, custom retention, integrations, SLA |

Pricing to be validated through user research.

## 16. Risks and Mitigations

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| AI extraction errors lead to wrong decisions | Medium | High | Confidence scores, mandatory review for low confidence, code-computed totals, anomaly flags, source highlighting |
| Vendors do not respond or find the process cumbersome | High | High | No-login reply page, email-reply path, reminders, support for uploading any format |
| Static hosting limits (no server code) | Certain | Medium | Serverless API layer designed from day one; clear separation of concerns |
| LLM cost grows with usage | Medium | Medium | Cache, size-based routing to smaller models, usage quotas per plan |
| Sensitive pricing data leakage | Low | High | RLS, encryption at rest, access logging, minimal retention |
| Prompt injection via vendor documents | Medium | Medium | Data/instruction separation, output schema validation, flagging |
| Vendor-side email deliverability issues | Medium | Medium | Verified domain (SPF, DKIM, DMARC), warm-up, reply-link fallback |
| Over-reliance on cheapest price | Medium | Medium | Total-cost and weighted view by default; show cheapest and best-value separately |

## 17. Milestones and Timeline **\[Assumption: small team of 3-4\]**

| Phase | Duration | Deliverables |
| --- | --- | --- |
| 0: Discovery | 2 weeks | User interviews (15+), collect 100+ sample quotes, finalise scope, brand and design system |
| 1: Foundation | 3 weeks | Astro project, CI/CD to GitHub Pages, auth, database schema, API skeleton, marketing site |
| 2: MVP | 6 weeks | Upload and extraction pipeline, review UI, comparison and scoring, exports |
| 3: Private beta | 4 weeks | 20-30 beta users, evaluation-set expansion, accuracy tuning, bug fixing |
| 4: v1.0 | 8 weeks | RFQ sending, vendor reply page, inbound email, reminders, teams, sharing |
| 5: Public launch | 2 weeks | Pricing, billing, docs, launch content, support setup |

## 18. Release Criteria for MVP

- All P0 MVP requirements complete and tested.
- Extraction accuracy of at least 90% field-level on the evaluation set (95% is the GA target).
- Zero known critical or high security issues; penetration test of the API completed.
- Lighthouse 90+ on public pages; accessibility audit passed.
- Privacy policy, terms and data-deletion flow live.
- Monitoring, alerting and backup restore verified.

## 19. Open Questions

1. Which verticals should F9XR's Quotyy target first (print, IT, events, construction)? Vertical focus improves extraction quality.
2. Is the first market India only? This affects tax handling (GST), currencies and languages.
3. Do we need vendor discovery (finding new vendors), or only managing the user's own?
4. Which backend platform should we standardise on (Cloudflare, Supabase, other)?
5. Which LLM provider(s) and what data-residency requirements apply?
6. Should WhatsApp be a collection channel at launch, given its popularity with vendors?
7. What is the policy for retaining vendor-provided documents after a request closes?
8. Will a custom domain be used from day one (affects `base` configuration)?

## 20. Appendix

### A. Glossary

| Term | Meaning |
| --- | --- |
| RFQ | Request for Quotation, the request sent to vendors |
| Landed cost | Total cost to receive the goods, including tax, shipping and fees |
| Normalisation | Converting units, currencies and formats into a common standard |
| Island (Astro) | An interactive component hydrated on a mostly static page |
| RLS | Row-level security in the database |

### B. Sample extraction schema (abridged)

```json
{
  "vendor_name": "string",
  "quote_number": "string|null",
  "quote_date": "YYYY-MM-DD",
  "valid_until": "YYYY-MM-DD|null",
  "currency": "ISO-4217",
  "line_items": [
    {
      "description": "string",
      "quantity": "number",
      "unit": "string",
      "unit_price": "number",
      "line_total": "number",
      "source_ref": {"page": 1, "bbox": [0, 0, 0, 0]},
      "confidence": 0.0
    }
  ],
  "taxes": [{"name": "GST", "rate": 0.18, "amount": 0}],
  "shipping": 0,
  "discounts": 0,
  "total": 0,
  "payment_terms": "string|null",
  "lead_time_days": "integer|null",
  "warranty": "string|null",
  "notes": "string|null"
}
```

### C. Minimal Astro configuration for GitHub Pages

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: 'https://f9xr.github.io',
  base: '/quotyy', // remove if using a custom domain at the root
});
```

### D. Document history

| Version | Date | Author | Notes |
| --- | --- | --- | --- |
| 1.0 | 2026-12-09 | F9XR Team | Initial draft |
| 1.1 | 2026-12-12 | F9XR Team | Product named F9XR's Quotyy; added Part II website spec; Puter.js architecture (Sections 34-38) |

# Part II: Website Specification (Extended)

Part II extends the PRD above with the full website scope: brand, design system, assets, navigation, search, shortcuts, transitions, SEO and QA. Where Part I and Part II differ, **Part II wins**.

> **Not yet visible to me:** the repo's `assets/` folder, `DESIGN.md` and the `@skills` folder were not shared in this chat. Everything that depends on them is marked **\[Align with DESIGN.md\]** or **\[Needs asset list\]** so it can be reconciled in one pass once they are available.

## 21. Brand, Ownership and Contact (Single Source of Truth)

Use these values **verbatim** everywhere (footer, `humans.txt`, JSON-LD, meta tags, legal pages, `ai.txt`). Store them once in `src/data/site.ts` and import them; never retype them in components.

| Field | Value |
| --- | --- |
| Product name | F9XR's **Quotyy** |
| Maker (organisation) | **F9XR Team** |
| Tagline | We Build, We Invest, We Publish, We Market Digital Services and Businesses that elevate your productivity. |
| Homepage | https://f9xr.org (use **https**; redirect http to https) |
| Phone | +91 91234-42431 |
| Email | hello@f9xr.org |

**Naming:** The product is **F9XR's Quotyy**; the maker is **F9XR Team**. Use "F9XR's Quotyy" in titles, headings, metadata and copy, and "F9XR Team" for the organisation. Never use "F9XRs". Inconsistent names weaken brand entity recognition in search.

### 21.1 Social profiles

| Platform | URL |
| --- | --- |
| LinkedIn | https://linkedin.com/company/f9xrteam |
| GitHub | https://github.com/f9xr |
| Pinterest | https://pinterest.com/f9xr |
| Facebook | https://facebook.com/profile.php?id=61586225441401 |
| YouTube | https://youtube.com/@QuarterlyLIV |
| Instagram | https://instagram.com/f9xrteam |

All links open with `rel="noopener noreferrer me"` and appear in the footer, the contact page and the `sameAs` array of the Organization JSON-LD.

## 22. Design System and UI Principles

### 22.1 Source of truth

`DESIGN.md` in the repo root is authoritative for colour, type, spacing, radii, motion and component rules. **\[Align with DESIGN.md\]** Implementation rules:

- Convert DESIGN.md tokens into CSS custom properties in `src/styles/tokens.css`; no hard-coded colours or font sizes in components.
- If DESIGN.md and this PRD conflict on visual details, DESIGN.md wins. If they conflict on behaviour or SEO, this PRD wins.
- Any new component must be documented in DESIGN.md in the same pull request.

### 22.2 Clean and minimalist direction

- Generous whitespace, a restrained palette (neutral base plus one accent), one type family with two weights where possible.
- One primary call to action per viewport; secondary actions use text or outline buttons.
- Flat surfaces, hairline borders, minimal shadows; no decorative gradients unless DESIGN.md specifies them.
- Content-first layouts: a maximum line length of about 70 characters; consistent 8-pt spacing scale.
- Light and dark themes via `prefers-color-scheme`, with a manual toggle (shortcut `T`).
- Motion is subtle, purposeful and disabled under `prefers-reduced-motion`.

### 22.3 Icons

| Use | Library | Rules |
| --- | --- | --- |
| UI icons (nav, buttons, features, states) | **Lucide** via `@lucide/astro` or `lucide-static` SVG | Import only the icons used; 1.5 px stroke, 20 px default size; `aria-hidden="true"` when decorative; labelled when standalone |
| Illustrative accents (feature cards, empty states, 404) | **Thiings** (thiings.co) | Check the licence and attribution terms before shipping; self-host optimised WebP/SVG; never hotlink |
| Social icons | Brand SVGs (Lucide has no brand icons; use Simple Icons or custom SVGs) | One shared `<SocialLinks />` component; consistent size and hover state |

### 22.4 Fixing garbled characters ("â†’" and similar)

Strings such as `â†’`, `â€™` and `â€“` are **mojibake**: UTF-8 text read as Windows-1252. They are not design choices and must be removed.

1. Ensure `<meta charset="utf-8">` is the first tag in `<head>` (Astro layout) and every file is saved as **UTF-8 without BOM**.
2. Search the repo for the broken sequences and fix at the source: `grep -rnE "â€|â†|Ã." src/ public/`
3. Replace arrow glyphs with the Lucide `arrow-right` icon (never a text arrow) and apostrophes and dashes with real characters or HTML entities.
4. Add a CI check that fails the build if those sequences reappear.
5. Social links use icons, never text like "Follow us →".

## 23. Assets Integration and Image SEO

### 23.1 Asset mapping **\[Needs asset list\]**

| Asset | Source (repo root `assets/`) | Used for | Output |
| --- | --- | --- | --- |
| Logo (full) | `assets/logo*` | Navbar, footer, emails, JSON-LD `logo` | SVG preferred; PNG fallback |
| Logo mark | `assets/logo-mark*` | Mobile navbar, loaders, favicon source | SVG |
| Favicons | `assets/favicon*` | Browser tabs, PWA | `favicon.ico`, `favicon.svg`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, maskable icon |
| Hero and feature images | `assets/images/*` | Landing, features, blog | Responsive AVIF/WebP/JPEG |
| Social preview | generated or `assets/og*` | Open Graph and Twitter cards | 1200x630 PNG/JPG, one per key page |

If assets live outside `src/`, copy or import them into `src/assets/` so Astro's image pipeline (`astro:assets`, `<Image />`, `<Picture />`) can optimise them. Static, un-optimised items (favicons, `site.webmanifest`) go in `public/`.

### 23.2 Favicon and manifest head block

```html
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0b0b0c" media="(prefers-color-scheme: dark)">
```

(When deploying under a `/quotyy` base path, prefix with `import.meta.env.BASE_URL`.)

### 23.3 Image SEO requirements

| Requirement | Detail |
| --- | --- |
| Filenames | Descriptive, lowercase, hyphenated: `quotyy-quote-comparison-table.webp`, not `IMG_0231.png` |
| Alt text | Unique, descriptive, 5-15 words, no keyword stuffing; `alt=""` only for purely decorative images |
| Dimensions | Explicit `width` and `height` on every image to prevent layout shift (CLS under 0.05) |
| Formats | AVIF, then WebP, then JPEG/PNG fallback via `<Picture />`; SVG for logos and icons |
| Responsive | `srcset` and `sizes`; never serve more than 2x the displayed size |
| Loading | Above-the-fold hero: `loading="eager"` and `fetchpriority="high"`; everything else `loading="lazy"` and `decoding="async"` |
| Captions and context | Place images near relevant text; use `<figure>` and `<figcaption>` for screenshots |
| Image sitemap | Include `<image:image>` entries (custom sitemap extension) for key images |
| Structured data | `ImageObject` for logo and screenshots; `Organization.logo`; `WebApplication.screenshot` |
| Social cards | Unique `og:image` (with `og:image:width`, `height`, `alt`) and `twitter:image` per page |
| Budget | Hero under 120 KB; other images under 80 KB each; total page weight under 1 MB |

A lint step fails the build when an `<img>` lacks `alt`, `width` or `height`.

## 24. Information Architecture, Navbar and Internal Linking

### 24.1 Navbar with dropdown menus

Sticky, minimal bar: logo left, primary links centre, search button and "Get started" right.

| Menu | Dropdown items |
| --- | --- |
| **Product** | Features, How it works, Compare quotes, Vendor replies, Screenshots |
| **Solutions** | Small business, Procurement teams, Freelancers and events, Printing and packaging, IT hardware |
| **Resources** | Blog, Guides, FAQ, Changelog, Sitemap |
| **Company** | About F9XR Team, Contact, Privacy, Terms |
| Pricing | Direct link |

Behaviour and accessibility:

- Opens on hover and focus (desktop) and tap (mobile); closes on `Esc`, outside click and route change.
- Built with the disclosure pattern: `<button aria-expanded aria-controls>` plus a list of links; arrow keys move between items, `Tab` leaves naturally.
- Each item has a Lucide icon and a one-line description; mobile collapses into an accordion in a full-screen drawer.
- Pure CSS plus a few lines of JS; no heavy dependencies.

### 24.2 Hierarchical (hub-and-spoke) internal linking

Goal: pass authority through the whole site so every page is discoverable and indexed.

| Level | Page | Links down to | Links back up to |
| --- | --- | --- | --- |
| 1 | Home | Every hub | n/a |
| 2 | Product hub | Features, How it works, Screenshots | Home |
| 2 | Solutions hub | Each audience or industry page | Home |
| 2 | Resources hub | Blog index, Guides index, FAQ, Changelog | Home |
| 2 | Company hub | About, Contact, Privacy, Terms | Home |
| 3 | Blog index, Guides index | Each post or guide | Resources hub, Home |
| 4 | Individual post, guide, feature, solution page | Related pages | Its index or hub, Home |

Rules:

1. **Every parent links down** to all its children (hub pages list and describe each child).
2. **Every child links back up** to its parent and to Home through visible breadcrumbs (with `BreadcrumbList` JSON-LD).
3. **Siblings link to each other** through "Previous / Next" and "Related" blocks (at least 3 related links per page).
4. Each page is reachable within **3 clicks** from Home; no orphan pages.
5. Descriptive anchor text ("compare vendor quotes", not "click here").
6. The footer links to every hub; the HTML sitemap page links to every page.
7. A build-time script generates the link graph and fails if any page has zero inbound links.

### 24.3 Footer reveal effect

The footer stays fixed behind the page; as the user reaches the bottom, the main content slides up to uncover it.

```css
:root { --footer-h: 28rem; }

.site-footer {
  position: fixed;
  inset: auto 0 0 0;
  height: var(--footer-h);
  z-index: 0;
}

.site-main {
  position: relative;
  z-index: 1;
  background: var(--bg);
  margin-bottom: var(--footer-h); /* reveals the footer */
}
```

Requirements:

- Measure the real footer height with a `ResizeObserver` and write it to `--footer-h`.
- If the footer is taller than the viewport, or on small screens, fall back to a normal static footer (media query plus JS check).
- Respect `prefers-reduced-motion`; keep footer links keyboard-reachable (verify focus is not hidden behind the main layer).
- Footer content: logo, tagline, link columns for each hub, contact details, social icon row, copyright, and a back-to-top control (shortcut `Home`).

## 25. Search

GitHub Pages has no server, so search is **client-side and built at deploy time**.

- **Engine:** Pagefind (indexes the built HTML, loads index chunks on demand, typically tens of KB). Run `pagefind --site dist` after `astro build` in CI.
- **UI:** a search button in the navbar plus a command-palette modal (`/` or `Ctrl/Cmd + K`). Shows grouped results (Pages, Blog, Guides, FAQ), highlighted matches, recent searches (local only) and arrow-key navigation.
- **Indexing control:** `data-pagefind-body` on main content; `data-pagefind-ignore` on nav and footer; `data-pagefind-meta` for titles and images.
- **SEO note:** the modal does not create crawlable URLs, so there is no thin-content risk.
- **Performance:** lazy-load the search code on first open (`client:idle` or dynamic import).

## 26. Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `/` or `Ctrl/Cmd + K` | Open search |
| `?` | Show shortcuts help dialog |
| `G` then `H` | Go to Home |
| `G` then `F` | Go to Features |
| `G` then `P` | Go to Pricing |
| `G` then `B` | Go to Blog |
| `G` then `C` | Go to Contact |
| `T` | Toggle light or dark theme |
| `Esc` | Close any dialog or dropdown |
| `Home` / `End` | Scroll to top or bottom (when not in an input) |
| `[` and `]` | Previous or next page in a series (blog, guides) |

Rules: shortcuts are disabled while typing in inputs or textareas; never override browser or screen-reader shortcuts; a visible hint (a `?` button in the footer) makes them discoverable; the shortcut list is data-driven from one config file so the help dialog never drifts from behaviour; every shortcut action also has a normal clickable equivalent.

## 27. CSS View Transitions (Complete Setup)

Goal: smooth, app-like page changes on a static Astro site, with a graceful fallback.

### 27.1 Approach

| Layer | Mechanism | Purpose |
| --- | --- | --- |
| Astro router | `<ClientRouter />` from `astro:transitions` (named `<ViewTransitions />` before Astro 5; confirm against the installed version) | Intercepts navigation, swaps the DOM, runs the View Transitions API, falls back to an animation in browsers without support |
| Native CSS | `@view-transition { navigation: auto; }` | Optional progressive enhancement for plain multi-page navigation in supporting browsers; do not enable alongside the router for the same navigation |
| Styling | `::view-transition-old(root)`, `::view-transition-new(root)` and named groups | Cross-fade and short slide, tuned to DESIGN.md motion tokens |

### 27.2 Requirements

1. Add `<ClientRouter />` once in the base layout `<head>`.
2. Persist stateful chrome with `transition:persist`: the navbar, the theme toggle state, and the search dialog.
3. Name shared elements with `transition:name` so they morph between pages: the logo, a feature card image to its detail page hero, and page titles.
4. Default animation is a 200-250 ms cross-fade with a small vertical offset; direction-aware (forward vs back) if DESIGN.md allows.
5. **Re-initialise scripts** on the `astro:page-load` event (shortcuts, search, dropdowns, footer-reveal measurement) instead of `DOMContentLoaded`, otherwise they only run on the first load. Clean up listeners on `astro:before-swap`.
6. Per-page `<script>` tags that must re-run use `data-astro-rerun`; inline third-party scripts (analytics) are loaded once.
7. `@media (prefers-reduced-motion: reduce)` disables animations (`animation: none` on the view-transition pseudo-elements).
8. Keep focus management correct: after navigation, move focus to the main heading or a skip-link target and announce the page title to screen readers (the router handles the announcer; verify it).
9. Scroll behaviour: restore scroll on back/forward; reset to top on new navigation; honour `#hash` anchors.
10. Test with JavaScript disabled and in Firefox (fallback path) to confirm that links still work as ordinary navigation.

```css
::view-transition-old(root),
::view-transition-new(root) {
  animation-duration: 220ms;
  animation-timing-function: cubic-bezier(0.2, 0, 0, 1);
}

@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
  }
}
```

## 28. SEO, Consistency and Crawlability

### 28.1 Hosting and URL decision (important)

`robots.txt`, `sitemap.xml` and the other root-level text files are only honoured at the **root of a host**. A project site at `f9xr.github.io/quotyy` serves them under `/quotyy/`, where crawlers ignore them. **Recommendation \[Assumption\]:** deploy on a custom subdomain such as `https://quotyy.f9xr.org` (DNS CNAME to GitHub Pages, HTTPS enforced), set `site` to that URL and `base` to `/`. All canonical URLs, sitemap entries and `sameAs` data then use that single host.

### 28.2 Required files

| File | Location | Notes |
| --- | --- | --- |
| `robots.txt` | `public/robots.txt` | Allow public pages; disallow `/app/` and vendor token pages; reference the sitemap |
| `sitemap.xml` | Generated | Custom endpoint `src/pages/sitemap.xml.ts` (or `@astrojs/sitemap` output plus a redirect) so the exact URL `/sitemap.xml` exists; include `lastmod` and image entries |
| HTML sitemap page | `/sitemap` | Human-readable list of every page; part of the internal-linking strategy |
| `humans.txt` | `public/humans.txt` | Team, site and technology credits |
| `ai.txt` | `public/ai.txt` | Declares AI crawler and training policy (an emerging, non-standard convention; keep it consistent with `robots.txt`) |
| `gpc.txt` | `public/gpc.txt` | **Note:** the Global Privacy Control specification uses `/.well-known/gpc.json`. Ship both: the JSON file for the standard, and `gpc.txt` as a plain-language statement. Only claim support if the site genuinely honours the GPC signal (no tracking when `Sec-GPC: 1` or `navigator.globalPrivacyControl` is set) |
| `llms.txt` | `public/llms.txt` | Optional, recommended: a concise Markdown map of key pages for AI assistants |
| `site.webmanifest` | `public/` | Name, icons, theme colour |
| `.nojekyll` | `public/` | Prevents GitHub Pages from ignoring folders that start with an underscore |
| `CNAME` | `public/` | Custom domain binding |

### 28.3 Starter file contents

**robots.txt**

```
User-agent: *
Allow: /
Disallow: /app/
Disallow: /vendor/reply/

Sitemap: https://quotyy.f9xr.org/sitemap.xml
```

**humans.txt**

```
/* TEAM */
Organisation: F9XR Team
Site: https://f9xr.org
Contact: hello@f9xr.org
Phone: +91 91234-42431
LinkedIn: https://linkedin.com/company/f9xrteam
GitHub: https://github.com/f9xr

/* THANKS */
Astro, Lucide, Thiings, Pagefind

/* SITE */
Product: F9XR's Quotyy
Last update: 2026/12/10
Standards: HTML5, CSS3, ES2022
Components: Astro, TypeScript, Lucide icons, Pagefind
Hosting: GitHub Pages
```

**ai.txt** (policy to be confirmed by the owner)

```
# ai.txt for F9XR's Quotyy, made by F9XR Team
# Contact: hello@f9xr.org

User-Agent: *
Allow: /blog/
Allow: /guides/
Allow: /faq/
Disallow: /app/
Disallow: /vendor/

# Training use of site content requires written permission.
# Contact hello@f9xr.org
```

**/.well-known/gpc.json** and **gpc.txt**

```
{ "gpc": true, "lastUpdate": "2026-12-10" }
```

```
Global Privacy Control: honoured.
When a visitor sends the Sec-GPC: 1 header or enables
navigator.globalPrivacyControl, F9XR's Quotyy does not load
analytics or share personal data with third parties.
Contact: hello@f9xr.org
```

### 28.4 Per-page SEO template (one `<Seo />` component)

- Unique `<title>` (50-60 characters, pattern `Page | F9XR's Quotyy`) and meta description (120-155 characters).
- Self-referencing `<link rel="canonical">` using the final HTTPS host; one `<h1>` per page.
- Open Graph and Twitter card tags, including `og:site_name = F9XR's Quotyy`, `og:image` with alt text.
- `hreflang` when more languages are added.
- JSON-LD graph: `Organization` (name F9XR Team, logo, url, `sameAs` for all six social URLs, `contactPoint` with the phone and email), `WebSite` (with `SearchAction` pointing at the site search), `WebApplication` (F9XR's Quotyy, screenshots, offers), `BreadcrumbList`, `FAQPage` on the FAQ, `Article` on blog posts.
- Pages under `/app/` use `noindex, nofollow`.

### 28.5 SEO information consistency audit

An automated script (`scripts/audit-consistency.mjs`) runs in CI against the built `dist/` and fails on any mismatch.

| Check | Rule |
| --- | --- |
| Name, address and contact (NAP) | Organisation name, phone and email are identical across footer, contact page, JSON-LD, `humans.txt`, `ai.txt`, meta tags |
| Social URLs | The six profile URLs match exactly everywhere and in `sameAs` |
| Canonical and sitemap | Every sitemap URL is canonical, returns 200, and is not `noindex`; every canonical page appears in the sitemap |
| Titles and descriptions | No duplicates, none missing, lengths within range |
| Headings | Exactly one `h1`; no skipped levels |
| Protocol and host | Only `https://` and only the canonical host in internal links, canonicals and OG URLs |
| Images | Every image has alt, width and height; OG image files exist and are the right size |
| Brand spelling | Fails on "F9XRs", "Quotty" or other variants outside an allowlist |
| Encoding | No mojibake sequences (see 22.4) |
| Structured data | JSON-LD validates against schema.org types used; values match visible page content |

### 28.6 Broken-link audit

- **Tool:** `lychee` in GitHub Actions (or `astro-broken-link-checker`) run against `dist/`.
- **Internal links:** any 404, redirect chain, missing anchor (`#id`) or wrong-case path **fails the pull request**.
- **External links:** checked on a weekly schedule; failures open a GitHub issue instead of blocking releases; links to the F9XR socials are allowlisted for rate limits, with a retry policy.
- **Extra checks:** orphan pages (no inbound links), pages deeper than 3 clicks, links with `href="#"`, empty anchors, and `target="_blank"` without `rel`.
- **Report:** a Markdown summary is posted on the pull request and archived as a CI artifact.

## 29. Website Screenshots

Show the real product on the marketing site to build trust and earn image-search traffic.

- **Capture:** a Playwright script (`scripts/screenshots.ts`) runs the app in a seeded **demo mode** with fictional vendors and quotes (never real customer data) and saves screens: dashboard, new request, quote review (split view), comparison table, recommendation panel, vendor reply page, export.
- **Variants:** desktop 1440x900 and mobile 390x844, light and dark; deterministic fonts, fixed dates, animations disabled.
- **Processing:** output to `src/assets/screenshots/`, converted to AVIF/WebP at several widths by Astro's image pipeline; each screenshot has descriptive alt text, a caption and explicit dimensions.
- **Placement:** hero or feature section, the Product > Screenshots page (grid with an accessible lightbox: `Esc` to close, arrow keys to browse), the How it works steps, and blog posts.
- **SEO:** filenames like `quotyy-comparison-table-desktop.webp`; included in the image sitemap and in `WebApplication.screenshot` JSON-LD.
- **Freshness:** regenerated by a CI job on every release tag so screenshots never drift from the product; a visual-diff step flags unexpected changes.

## 30. Repository Structure and Working Agreements

```
/
  DESIGN.md                 design rules (source of truth for visuals)
  assets/                   brand files: logo, images, favicons
  skills/                   agent skills (see 30.1)
  public/                   robots.txt, humans.txt, ai.txt, gpc.txt, llms.txt,
                            .well-known/gpc.json, favicons, site.webmanifest,
                            CNAME, .nojekyll
  scripts/                  audit-consistency, screenshots, link-graph
  src/
    assets/                 optimised images and screenshots
    components/             Navbar, Dropdown, Footer, Search, Shortcuts, SocialLinks, Seo
    content/                blog, guides, faq (content collections)
    data/site.ts            single source of truth (names, contacts, socials, nav)
    layouts/                BaseLayout with ClientRouter
    pages/                  routes, sitemap.xml.ts, sitemap.astro
    styles/                 tokens.css, global.css
  .github/workflows/        deploy.yml, audit.yml, links.yml
```

### 30.1 The `skills` folder **\[Needs folder contents\]**

The contents of `@skills` were not shared with me. Working rule once available: before building a component, page type or document, read the matching skill file in `skills/` and follow it; where a skill conflicts with DESIGN.md on visuals, DESIGN.md wins; where it conflicts with this PRD on SEO or accessibility, this PRD wins; log any skill-driven deviations in the pull request description.

### 30.2 CI/CD pipeline (GitHub Actions)

1. Install, lint (ESLint, Prettier, type check via `astro check`).
2. Run the mojibake check and the consistency audit script.
3. `astro build`, then `pagefind --site dist`.
4. Run lychee link check and Lighthouse CI against the built site (budgets in Section 32).
5. Upload the Pages artifact and deploy from `main` only; pull requests get checks without deploying.

## 31. Additional Functional Requirements (Website)

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-9.1 | Brand data (names, contacts, socials) defined once in `src/data/site.ts` and reused everywhere | P0 |
| FR-9.2 | Design tokens generated from DESIGN.md; no hard-coded visual values | P0 |
| FR-9.3 | Logo, favicons, manifest and social images integrated from the `assets/` folder | P0 |
| FR-9.4 | Navbar with four dropdown menus, fully keyboard and screen-reader accessible | P0 |
| FR-9.5 | Footer reveal effect with a safe fallback | P1 |
| FR-9.6 | Client-side search with a command palette (Pagefind) | P0 |
| FR-9.7 | Keyboard shortcuts with a help dialog | P1 |
| FR-9.8 | View Transitions via `ClientRouter` with persisted chrome and reduced-motion support | P1 |
| FR-9.9 | Lucide UI icons, Thiings accents, brand social icons; zero text-arrow glyphs | P0 |
| FR-9.10 | Image SEO rules enforced by lint and CI | P0 |
| FR-9.11 | `robots.txt`, `sitemap.xml`, `humans.txt`, `ai.txt`, `gpc.txt`, `llms.txt` published at the host root | P0 |
| FR-9.12 | Hub-and-spoke internal linking, breadcrumbs and an HTML sitemap page | P0 |
| FR-9.13 | Consistency audit and broken-link audit in CI | P0 |
| FR-9.14 | Auto-generated website screenshots with a gallery page | P1 |
| FR-9.15 | Light and dark themes with a toggle | P1 |
| FR-9.16 | Cookie and consent banner only if non-essential tracking is used; GPC honoured | P1 |

## 32. Quality Gates and Acceptance Criteria

| Area | Gate |
| --- | --- |
| Lighthouse (mobile, public pages) | Performance 95+, Accessibility 100, Best Practices 100, SEO 100 |
| Core Web Vitals | LCP under 2.0 s, CLS under 0.05, INP under 200 ms |
| Accessibility | WCAG 2.2 AA; axe-core with zero serious violations; full keyboard walkthrough of navbar, search, dialogs and footer |
| Links | Zero broken internal links; zero orphan pages; every page within 3 clicks |
| SEO consistency | Audit script passes; sitemap matches canonicals; structured data valid in Google's Rich Results Test |
| Images | 100% have alt, width, height; modern formats; no image over its budget |
| Encoding | Zero mojibake strings in the repo and build output |
| Browsers | Latest two versions of Chrome, Safari, Firefox, Edge; View Transitions fall back cleanly |
| Motion | Reduced-motion users see no animations |
| Privacy | GPC honoured; no tracking before consent where required |

## 33. Updated Plan and Inputs Needed

| Phase | Duration | Website deliverables |
| --- | --- | --- |
| W0 | 1 week | Read DESIGN.md and skills; asset inventory; finalise IA and URL/host decision |
| W1 | 2 weeks | Astro scaffold, tokens, BaseLayout, `site.ts`, navbar with dropdowns, footer reveal, theme toggle |
| W2 | 2 weeks | Core pages, hubs, breadcrumbs, content collections, images and favicons, SEO component |
| W3 | 1 week | Search, shortcuts, View Transitions, screenshot pipeline |
| W4 | 1 week | Root files, sitemap, audits (consistency and links), Lighthouse tuning, launch checklist |

**To finish an exact, repo-specific implementation I still need:**

1. The contents (or a file list) of `assets/` with the intended use of each file.
2. `DESIGN.md`.
3. The `skills/` folder contents.
4. Confirmation of the final domain (for example `quotyy.f9xr.org`) and whether to use a subdomain or the `github.io` project path.
5. The AI crawler policy for `ai.txt` (allow, restrict or deny training use).
6. Whether analytics will be used, since that decides the consent banner and GPC wording.

# Part III: Puter.js Architecture

F9XR's Quotyy now runs on **Puter.js**. Part III replaces the backend design in Section 12 and the auth, storage and AI assumptions in Sections 8, 9 and 13. Where Part III differs from Parts I and II, **Part III wins**. Facts about Puter.js below come from its [official docs](https://docs.puter.com/) as of December 12, 2026; re-check them before building.

## 34. Architecture with Puter.js

### 34.1 Decision

Puter.js is a browser library that gives a static site cloud storage, a key-value database, AI models and user sign-in without servers or API keys. Under its [user-pays model](https://docs.puter.com/user-pays-model/), each user covers their own cloud and AI usage through their own Puter account, so F9XR Team pays nothing per user. This matches Astro on GitHub Pages: the whole product ships as static files.

Load it with `<script src="https://js.puter.com/v2/"></script>`, or install `@heyputer/puter.js` from npm and import it.

### 34.2 Stack (replaces the table in 12.2)

| Layer | Choice | Notes |
| --- | --- | --- |
| Front end | Astro (static) with interactive islands | Marketing pages stay JS-light; Puter loads only on `/app` routes |
| Hosting | GitHub Pages on a custom subdomain | Unchanged from 28.1 |
| Sign-in | `puter.auth` (Sign in with Puter) | No password, OAuth or magic-link system to build |
| AI | `puter.ai.chat()` | Hundreds of models from several providers, image input, streaming; model ID set in one config file |
| Files | `puter.fs` | Quote PDFs, images and exports live in the user's own cloud storage |
| Database | `puter.kv` (key-value) | Requests, vendors, quotes and settings stored as JSON values |
| Email, inbound replies, reminders | Puter Worker or a small external service | The gap Puter.js does not close from the browser; see 34.3 |
| Search | Pagefind | Unchanged |
| Screenshots and tests | Mock Puter adapter | Demo mode never touches real accounts |

### 34.3 Gaps and how to close them

| Gap | Why | Options (decide in the spike, Section 37) |
| --- | --- | --- |
| Vendor reply without an account | `puter.fs` and `puter.kv` act as a signed-in user; vendors are not users | (a) vendor replies by email and the requester drags the attachment in; (b) a Puter Worker endpoint accepts a vendor upload and files it under the requester; (c) vendor creates a free Puter account (last resort, high friction) |
| Sending RFQs | A browser cannot send email | MVP: generate the RFQ text and a mailto link or copy button; v1.0: send through a Worker and an email API |
| Inbound email parsing | Needs a receiving address and webhook | MVP: forward or drag attachments in; v1.0: Worker plus inbound email service |
| Scheduled reminders | No always-on browser | In-app reminders and `.ics` calendar export; v1.0: scheduled Worker if available |
| Team workspaces | Data lives in each user's account | Share by exporting a snapshot link or PDF; evaluate Puter sharing features before promising live teams |

### 34.4 Data layout

**Files** (per user, in their Puter cloud storage):

```
Quotyy/
  requests/{requestId}/
    quotes/{quoteId}/original.pdf
    exports/comparison-2026-12-12.pdf
```

**Key-value keys** (JSON string values):

| Key | Holds |
| --- | --- |
| `settings` | Base currency, default criteria weights, shortcuts and theme |
| `vendors` | Array of vendors (name, email, phone, category, notes) |
| `requests` | Index of request IDs with title, status, dates |
| `request:{id}` | Request details and line items |
| `quotes:{requestId}` | All quote versions, extracted lines, flags, confidence |
| `decision:{requestId}` | Selected vendor and reason |

Key-value storage has no joins or queries, so the comparison, ranking and landed-cost maths run in the browser from these records. Keep each value well under a few hundred KB by storing one request's quotes together, and write related changes in one call.

### 34.5 Extraction flow

1. User drops a PDF, image or sheet. The file is written to `puter.fs`.
2. The page converts PDFs to text or page images in the browser (for example with pdf.js), because chat input accepts text and images.
3. `puter.ai.chat()` is called with a fixed extraction prompt and the quote content. The model is asked for JSON only.
4. The JSON is validated against the schema in Appendix B (for example with Zod or Ajv). Invalid output is retried once, then sent to manual review.
5. Plain code normalises units and currency and recomputes every total. The model never produces a final price.
6. Results are saved to `puter.kv`; the user reviews low-confidence fields; the comparison refreshes.

```js
// src/lib/puter/ai.ts (illustrative)
import { MODEL_ID } from '../../data/ai';

export async function extractQuote(quoteText) {
  const reply = await puter.ai.chat(
    [
      { role: 'system', content: EXTRACTION_PROMPT },
      { role: 'user', content: quoteText }
    ],
    { model: MODEL_ID }
  );
  return parseAndValidate(reply); // schema check, one retry, then manual review
}
```

List the models available to the signed-in user with `puter.ai.listModels()` and choose a default that handles tables and scans well; keep the choice in `src/data/ai.ts` so it can change without code edits.

### 34.6 Sign-in flow

- Marketing pages are public and need no sign-in.
- Opening `/app` checks `puter.auth.isSignedIn()`. If not signed in, show one clear button: **Continue with Puter**, with a one-line explanation that the user's quotes stay in their own account.
- After sign-in, load `settings`, `requests` and `vendors`, then render the dashboard.
- Sign-out clears in-memory state.
- The site's View Transitions setup (Section 27) must not reload the Puter script on every page change: load it once in the app layout and persist it.

## 35. Changes to Earlier Requirements

| Earlier item | Change with Puter.js |
| --- | --- |
| FR-1.1 Sign up with email magic link and Google | Replaced by Sign in with Puter |
| FR-1.3 Teammate roles | Re-scoped to snapshot sharing until Puter sharing is validated |
| FR-1.4 Account deletion and export | Data is in the user's Puter account; provide in-app export (JSON, CSV, PDF) and a "delete my F9XR's Quotyy data" action that clears the app's files and keys |
| FR-4.2 to FR-4.5 RFQ sending, vendor reply page, inbound email, reminders | Depend on the Worker or external service decision (34.3) |
| FR-5.x AI extraction | Run through `puter.ai.chat()`; the confidence score combines model self-report with validation checks |
| FR-7.3 Shareable link | Static snapshot or PDF in the MVP; live share links only if Puter sharing supports them |
| 9.2 Model-agnostic interface | Kept: wrap Puter in `src/lib/providers` so another provider can be swapped in |
| 12.2 and 12.4 Backend, database, queue, auth | Replaced by 34.2 to 34.5 |
| 13.2 Security (RLS, server secrets) | No server secrets exist; isolation comes from each user's own Puter account |
| 13.3 Privacy | F9XR Team does not hold customer quotes; the privacy policy must name Puter as the storage and AI processor and link to its terms |
| Section 15 Monetisation | AI and storage costs fall on the user through Puter, so plans should charge for product value (templates, exports, email sending, support), not for AI usage F9XR Team does not pay for \[Assumption\] |
| Section 28 `ai.txt`, `robots.txt` | Unchanged; `/app/` stays disallowed |

## 36. Security, Privacy, Cost and Limits

- **Usage limits are per user, per app.** When a user runs out of credit, Puter returns a `402 insufficient_funds` error. Show a plain message ("Add credit in your Puter account to keep extracting") and keep the already-saved data usable.
- **Cost visibility.** Before a batch of uploads, show how many files will be processed. Queue extraction with a small concurrency (for example 2) and show progress.
- **Prompt injection.** Vendor documents are untrusted data. The prompt tells the model to ignore instructions inside documents, the output is schema-checked, and the model has no tool access to delete or send anything.
- **Content Security Policy.** GitHub Pages cannot set response headers, so use a `<meta http-equiv="Content-Security-Policy">` tag that allows scripts from `'self'` and `https://js.puter.com` and connections to the Puter domains listed in its docs. Test sign-in in a staging build before locking the policy.
- **Script pinning.** The CDN script is versioned only by major version. For tighter control, install `@heyputer/puter.js` at an exact version and bundle it with Astro; choose one approach and document it.
- **Data portability.** Every record can be exported as JSON, CSV and PDF, so users are never locked in.
- **Privacy-friendly by design.** Because quotes live in the user's account, the privacy story is simple: F9XR Team does not store or read customer quotes.
- **No offline mode** in v1; show a clear connection state.
- **Attribution and terms.** Confirm whether Puter requires a visible credit or other terms before launch.

## 37. Risks Specific to Puter.js

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Users must have or create a Puter account | Sign-up drop-off | Explain value before the button; demo mode with sample data and a mock adapter |
| Vendors cannot reply inside Puter | The core collection loop stalls | Decide the vendor path in the spike; email attachment drag-in works from day one |
| Model rates, limits or availability change | Cost or quality shifts | Model ID in config; evaluation suite runs on each model change; show a clear error on failure |
| Dependency on one platform | Outage or policy change | Provider-neutral interfaces (`auth`, `ai`, `storage`, `db`) with a Puter adapter; full data export |
| Key-value store limits | Large requests slow or fail | One value per request's quotes; keep files in storage, not in values |
| PDF extraction quality | Wrong or missing fields | Convert to text and images, validate, flag low confidence, human review |
| Cost surprises for users | Churn | Show file counts before processing; explain the user-pays model in the FAQ |

**Spike before the MVP (1 week):** prove, with 50 real quotes, that browser-side PDF handling plus `puter.ai.chat()` meets the 90% field-level accuracy gate; prove sign-in and storage on the production subdomain; and pick the vendor-reply and email path.

## 38. Repository Additions, Plan and Open Questions

### 38.1 Repository additions

```
src/
  lib/
    providers/        interfaces: auth, ai, storage, db
    puter/            client.ts, auth.ts, ai.ts, fs.ts, kv.ts (adapter)
    mock/             mock adapter for demo mode, tests, screenshots
  data/ai.ts          default model ID and extraction settings
```

CI needs no secrets for Puter. End-to-end tests and the screenshot job (Section 29) run against the mock adapter, since automated tests cannot sign in to a real account.

### 38.2 Plan change

Add a **Phase W-P: Puter spike** (1 week) after W0 in Section 33. The MVP scope in Section 7 is unchanged: upload, extract, review, compare, export. Automated RFQ sending and inbound email move to v1.0 pending the 34.3 decision.

### 38.3 Open questions

1. Which vendor-reply path: email attachment only, a Puter Worker endpoint, or both?
2. Which service sends RFQ email, and who owns the sending domain and SPF/DKIM records?
3. Is live team sharing required in v1.0, or are snapshot links enough?
4. Which default AI model balances table accuracy, speed and cost for users?
5. Does Puter require attribution or specific wording in the privacy policy?
6. Should the site offer a no-sign-in demo with sample quotes (recommended)?
7. Should the script be loaded from the CDN or bundled from npm at a pinned version?

### 38.4 Sources

- [Puter.js documentation](https://docs.puter.com/)
- [User-pays model](https://docs.puter.com/user-pays-model/)
- [Rate limits and quotas](https://docs.puter.com/rate-limits-and-quotas/index.md)
- [Puter docs index (llms.txt)](https://docs.puter.com/llms.txt)
