/**
 * Audience and industry pages (PRD 24.1 "Solutions" menu).
 * One record per page; the route is generated from this list so the nav,
 * the footer, the hub page and the sitemap can never drift apart.
 */

export type Solution = {
  slug: string;
  /** Page title, used verbatim in <title>. */
  title: string;
  /** Short label for menus and catalogs. */
  navLabel: string;
  description: string;
  icon: 'store' | 'building' | 'briefcase' | 'package' | 'cpu';
  lede: string;
  pains: { title: string; body: string }[];
  outcomes: string[];
  /** What is genuinely different for this audience. */
  angle: { title: string; body: string }[];
};

export const solutions: Solution[] = [
  {
    slug: 'small-business',
    title: 'Quote comparison for small business',
    navLabel: 'Small business',
    description:
      'Compare vendor quotes for a small business without a procurement team: landed total cost, lead times and a recommendation you can act on.',
    icon: 'store',
    lede: 'You are not a procurement specialist and you should not have to become one to buy 500 brochures or twelve laptops.',
    pains: [
      {
        title: 'Three quotes, three formats',
        body: 'One PDF, one photo of a printed page and one price list pasted into WhatsApp. Retyping them into a spreadsheet is where the mistakes happen.',
      },
      {
        title: 'The cheapest quote is not the cheapest',
        body: 'The lowest unit price often excludes delivery, installation or tax, or asks for full payment up front.',
      },
      {
        title: 'Nobody remembers why',
        body: 'Six weeks later, nobody can say which vendor was picked or why the slightly more expensive one won.',
      },
    ],
    outcomes: [
      'One table with every vendor on the same unit basis',
      'A landed total that includes tax, delivery and fees',
      'A one-screen reason for the choice, exportable as PDF',
      'No new system to learn or maintain',
    ],
    angle: [
      {
        title: 'Built for one person doing five jobs',
        body: 'The default weights favour cost, but the product never hides the trade-off: the cheapest and the best-value options appear side by side, so you can defend either choice.',
      },
      {
        title: 'No setup',
        body: 'There is no vendor database to populate before you start. Drag in the three quotes you already have and the comparison exists.',
      },
    ],
  },
  {
    slug: 'procurement-teams',
    title: 'Quote comparison for procurement teams',
    navLabel: 'Procurement teams',
    description:
      'Standardise vendor quote comparison across a procurement team: consistent scoring, anomaly flags, an audit trail and exportable approval packs.',
    icon: 'building',
    lede: 'Dozens of requests a quarter, bought by different people, each compared in their own spreadsheet. The variance is the problem.',
    pains: [
      {
        title: 'Every buyer scores differently',
        body: 'One weights delivery heavily, another ignores payment terms, a third just takes the lowest number. Comparisons are not comparable across the team.',
      },
      {
        title: 'Anomalies reach the approval step',
        body: 'A quote that omits GST or excludes freight gets approved because nobody re-added the numbers.',
      },
      {
        title: 'The paper trail is an inbox',
        body: 'Reconstructing who was asked, who replied and why a vendor won turns into an afternoon of searching email.',
      },
    ],
    outcomes: [
      'The same criteria and weights on every request',
      'Arithmetic mismatches, expired quotes and missing items flagged before review',
      'A per-request record of quotes, versions, weights and decision',
      'PDF and CSV output that drops into an approval pack',
    ],
    angle: [
      {
        title: 'Deterministic arithmetic',
        body: 'Every total is recomputed in code from the extracted line items. The model reads the document; it never produces a price.',
      },
      {
        title: 'Designed to be questioned',
        body: 'Each extracted value links to the page and region it came from, so a challenge in review takes seconds to answer.',
      },
    ],
  },
  {
    slug: 'freelancers-events',
    title: 'Quote comparison for event planners',
    navLabel: 'Freelancers and events',
    description:
      'Compare venue, catering and equipment hire quotes per project, with pack sizes, delivery windows and deposits normalised into one comparison.',
    icon: 'briefcase',
    lede: 'A single event can mean fifteen quotes across six categories, each on its own timeline, and the venue needs an answer by Friday.',
    pains: [
      {
        title: 'Quotes arrive on different clocks',
        body: 'Catering is per head, AV is per day, furniture is per item per day. Comparing them feels like comparing units of time.',
      },
      {
        title: 'Deposits and cancellation terms hide in prose',
        body: 'A 50% non-refundable deposit three weeks out changes the risk profile, and it is on page three.',
      },
      {
        title: 'Per-project vendor lists',
        body: 'The same reliable caterer and the same AV crew get re-typed into every new project.',
      },
    ],
    outcomes: [
      'Per-head, per-day and per-item quotes normalised to one basis',
      'Deposits, validity and lead times captured as fields, not prose',
      'Reusable vendor lists across projects',
      'Mobile-friendly review, because you are reading quotes on site',
    ],
    angle: [
      {
        title: 'Validity is a first-class field',
        body: 'Event quotes expire fast. Expired quotes are held out of the ranking by default instead of quietly winning on price.',
      },
      {
        title: 'Split by category',
        body: 'Run one comparison per category, or bring the whole event into one request and let line-item matching do the grouping.',
      },
    ],
  },
  {
    slug: 'printing-packaging',
    title: 'Quote comparison for printing and packaging',
    navLabel: 'Printing and packaging',
    description:
      'Normalise print and packaging quotes that use different pack sizes, paper stocks, finishes and delivery terms into one comparable landed cost.',
    icon: 'package',
    lede: 'Print quoting is built on ambiguity: per 1,000 versus per pack, 90 gsm versus 130 gsm, lamination included or extra.',
    pains: [
      {
        title: 'Pack sizes change the price per unit',
        body: 'One quote is per 1,000, another per box of 250, a third gives a rate per sheet including wastage.',
      },
      {
        title: 'Specifications drift between quotes',
        body: 'A cheaper quote silently uses a lighter stock or fewer pages, which is not a cheaper quote at all.',
      },
      {
        title: 'Delivery and plates sit at the bottom',
        body: 'Plate charges, cutting dies and freight are listed separately, or omitted and added later.',
      },
    ],
    outcomes: [
      'Price per unit calculated on a common basis',
      'Line items matched against the spec you asked for',
      'Missing items flagged, so an incomplete quote cannot win by omission',
      'Plate, die and freight charges counted in the landed total',
    ],
    angle: [
      {
        title: 'Incomplete quotes are marked, not ranked first',
        body: 'A quote missing a requested item is flagged incomplete and shown with an estimated gap rather than taking first place.',
      },
      {
        title: 'Substitutions stay visible',
        body: 'When a vendor proposes an alternate stock or finish, it is shown separately and clearly marked instead of blended into the comparison.',
      },
    ],
  },
  {
    slug: 'it-hardware',
    title: 'Quote comparison for IT hardware',
    navLabel: 'IT hardware',
    description:
      'Compare hardware quotes with different configurations, warranties, lead times and delivery terms, and see the true three-year cost.',
    icon: 'cpu',
    lede: 'Two quotes for "the same" laptop are rarely the same laptop, and the difference is usually the warranty and the delivery date.',
    pains: [
      {
        title: 'Configurations are not identical',
        body: 'One quote includes 32GB RAM and a 3-year on-site warranty, the other has 16GB and a one-year carry-in.',
      },
      {
        title: 'Lead times decide the project',
        body: 'A four-week lead time misses the go-live that the hardware was bought for, whatever the price.',
      },
      {
        title: 'Volume tiers',
        body: 'Unit prices step at 10, 25 and 50 units, and quotes often mix tiers across a single order.',
      },
    ],
    outcomes: [
      'Specification differences surfaced, not smoothed over',
      'Lead time scored against your required-by date',
      'Warranty and support terms compared as fields',
      'Volume tiers normalised to a comparable unit price',
    ],
    angle: [
      {
        title: 'Lead time carries real weight',
        body: 'Delivery against your deadline is a first-class criterion, not a note at the bottom of the table.',
      },
      {
        title: 'Warranty is comparable',
        body: 'Support length and type are treated as data, so a three-year on-site contract is visible against a one-year carry-in.',
      },
    ],
  },
];

export function getSolution(slug: string): Solution | undefined {
  return solutions.find((solution) => solution.slug === slug);
}
