/**
 * Comparison view (PRD 11.3 #4, FR-6.x).
 *
 * Three things live here and they stay visually separate on purpose:
 *   1. the ranking, with weights the user controls,
 *   2. the assumptions (what-if quantity, excluded vendors) that change it,
 *   3. the two readings of "cheapest": best value, and cheapest split across vendors.
 *
 * Every number comes from src/lib/domain; nothing here computes money itself.
 */
import { computeLandedCost, formatMoney } from '../lib/domain/cost';
import { FX_RATES, rateBetween } from '../lib/domain/fx';
import { latestVersions } from '../lib/domain/versions';
import { compareQuotes, explainComparison } from '../lib/domain/scoring';
import { splitAward } from '../lib/domain/split-award';
import type { BuyingRequest, CriteriaWeights, Quote } from '../lib/domain/types';
import type { Ctx } from './main';
import { appHeader } from './shell';
import { csvEscape, download, esc, formatDate, qs, toast } from './ui';

const WEIGHT_LABELS: { key: keyof CriteriaWeights; label: string }[] = [
  { key: 'cost', label: 'Landed total cost' },
  { key: 'leadTime', label: 'Lead time' },
  { key: 'paymentTerms', label: 'Payment terms' },
  { key: 'warranty', label: 'Warranty' },
  { key: 'history', label: 'Vendor history' },
];

const MULTIPLIERS = [0.5, 1, 2, 5];

/** One readable sentence per converted currency. */
function rateSentence(from: string, base: string): string {
  const rate = rateBetween(from, base);
  if (rate === null) return `${from} to ${base}: rate unavailable`;
  // Tiny rates round to nothing useful, so state the inverse instead.
  if (rate >= 0.1) return `1 ${from} = ${formatMoney(rate, base)}`;
  return `1 ${base} = ${formatMoney(1 / rate, from)}`;
}

export async function renderCompare(ctx: Ctx, requestId: string) {
  const loaded = await ctx.store.request(requestId);
  if (!loaded) {
    ctx.mount.innerHTML = `<div class="empty-state"><h1>Request not found</h1>
      <a class="btn btn--primary" href="#/">Back to the dashboard</a></div>`;
    return;
  }

  const request: BuyingRequest = loaded;
  const quotes = await ctx.store.quotes(requestId);
  let decision = await ctx.store.decision(requestId);

  // PRD 10.1: totals are reported in the user's base currency. The request's own
  // currency is only the fallback when no base is configured.
  const baseCurrency = ctx.settings.baseCurrency || request.currency;

  let weights: CriteriaWeights = { ...ctx.settings.weights };
  let priceOnly = false;
  let quantityMultiplier = 1;
  let excluded: string[] = [];
  let showUnitPrices = false;

  const draw = () => {
    const effective: CriteriaWeights = priceOnly
      ? { cost: 100, leadTime: 0, paymentTerms: 0, warranty: 0, history: 0 }
      : weights;

    const comparison = compareQuotes(request, quotes, effective, {
      baseCurrency,
      quantityMultiplier,
      excludeQuoteIds: excluded,
    });
    const reasons = explainComparison(comparison, quotes);
    const best = comparison.ranked.find((entry) => entry.quoteId === comparison.bestValueQuoteId);
    const cheapest = comparison.ranked.find((entry) => entry.quoteId === comparison.cheapestQuoteId);
    const award = splitAward(request, quotes, comparison);
    const assumptionsActive = quantityMultiplier !== 1 || excluded.length > 0;

    ctx.mount.innerHTML = `
      ${appHeader({
        eyebrow: 'Comparison',
        title: esc(request.title),
        lede: `${quotes.length} quote${quotes.length === 1 ? '' : 's'} · base currency ${esc(
          comparison.baseCurrency
        )} · required by ${esc(formatDate(request.requiredBy))}`,
        section: 'requests',
        actions: `
          <a class="btn btn--outline btn--sm" href="#/request/${esc(request.id)}">Back to quotes</a>
          <button type="button" class="btn btn--outline btn--sm" data-print>Print or save as PDF</button>
          <button type="button" class="btn btn--outline btn--sm" data-csv>Export CSV</button>`,
      })}

      ${
        quotes.length === 0
          ? `<div class="empty-state">
               <h2>No quotes to compare yet</h2>
               <p class="lede">Add at least one quote to this request.</p>
               <a class="btn btn--primary" href="#/request/${esc(request.id)}">Add a quote</a>
             </div>`
          : `
        ${
          comparison.convertedCurrencies?.length
            ? `<div class="notice" role="note"><span>
                 Converted to ${esc(comparison.baseCurrency)} so every vendor is on one basis:
                 ${comparison.convertedCurrencies
                   .map((item) => esc(rateSentence(item.from, comparison.baseCurrency)))
                   .join(', ')}
                 (rates dated ${esc(comparison.convertedCurrencies[0].asOf)}). Each quote keeps its
                 original figure.
               </span></div>`
            : ''
        }

        ${assumptionsActive ? assumptionsBar() : ''}

        <section class="app-panel">
          <div class="app-panel__head">
            <h2 class="app-panel__title">Weights</h2>
            <label class="toggle">
              <input type="checkbox" data-price-only ${priceOnly ? 'checked' : ''} />
              <span>Lowest price only</span>
            </label>
          </div>
          <div class="weight-editor ${priceOnly ? 'is-disabled' : ''}">
            ${WEIGHT_LABELS.map(
              ({ key, label }) => `
              <div class="weight">
                <label class="weight__name" for="w-${key}">${esc(label)}</label>
                <input class="weight__range" id="w-${key}" type="range" min="0" max="100" step="5"
                  value="${weights[key]}" data-weight="${key}" ${priceOnly ? 'disabled' : ''} />
                <span class="weight__value" data-weight-value="${key}">${weights[key]}%</span>
              </div>`
            ).join('')}
          </div>
          <p class="micro">Weights are normalised across the criteria, so they need not add to 100.</p>
        </section>

        ${
          best
            ? `<section class="app-panel recommendation">
                 <span class="badge badge--winner">Best value</span>
                 <h2 class="recommendation__title">${esc(best.vendorName)}</h2>
                 <p class="recommendation__score">
                   Score <strong>${best.totalScore}</strong> · landed total
                   <strong>${esc(formatMoney(best.landed.total, best.landed.currency))}</strong>
                 </p>
                 <ul role="list" class="reason-list">
                   ${reasons.map((reason) => `<li>${esc(reason)}</li>`).join('')}
                 </ul>
                 ${
                   cheapest && best.quoteId !== cheapest.quoteId
                     ? `<p class="micro">Cheapest separately:
                          <strong>${esc(cheapest.vendorName)}</strong> at
                          ${esc(formatMoney(cheapest.landed.total, cheapest.landed.currency))} —
                          the trade-off is visible below, not hidden in the score.</p>`
                     : ''
                 }
               </section>`
            : `<div class="notice" role="note"><span>No quote can be ranked: every quote is either
                 expired, unpriced, missing requested items, or excluded by you.</span></div>`
        }

        <section class="app-panel">
          <div class="app-panel__head">
            <h2 class="app-panel__title">Side by side</h2>
            <span class="micro">Scores are 0-100 across these vendors, then weighted.</span>
          </div>
          <div class="table-wrap">
            <table class="table compare-table">
              <caption class="visually-hidden">Criteria scored per vendor, with landed totals and weighted scores</caption>
              <thead>
                <tr>
                  <th scope="col" class="compare-table__sticky">Criterion</th>
                  ${comparison.ranked
                    .map(
                      (entry) => `<th scope="col" class="${entry.excluded ? 'is-dim' : ''}">
                        ${esc(entry.vendorName || 'Unnamed')}
                        <span class="compare-table__badges">
                          ${entry.quoteId === comparison.bestValueQuoteId ? '<span class="badge badge--winner">Best value</span>' : ''}
                          ${entry.quoteId === comparison.cheapestQuoteId ? '<span class="badge">Cheapest</span>' : ''}
                          ${entry.excluded ? `<span class="badge badge--warn">${esc(entry.excludeReason ?? 'Excluded')}</span>` : ''}
                        </span>
                      </th>`
                    )
                    .join('')}
                </tr>
              </thead>
              <tbody>
                ${WEIGHT_LABELS.map(
                  ({ key, label }) => `<tr>
                    <th scope="row" class="compare-table__sticky">${esc(label)}</th>
                    ${comparison.ranked
                      .map((entry) => {
                        const criterion = entry.criteria.find((item) => item.key === key)!;
                        const isBest =
                          !entry.excluded &&
                          criterion.score >=
                            Math.max(
                              ...comparison.ranked
                                .filter((candidate) => !candidate.excluded)
                                .map(
                                  (candidate) =>
                                    candidate.criteria.find((item) => item.key === key)?.score ?? 0
                                )
                            ) -
                              0.01 &&
                          criterion.score > 0;
                        return `<td class="${entry.excluded ? 'is-dim' : ''}">
                          <span class="score-row">
                            <span class="score-bar" aria-hidden="true">
                              <span class="score-bar__fill" style="width:${Math.round(criterion.score)}%"></span>
                            </span>
                            <span class="score ${isBest ? 'is-best' : ''}">${Math.round(criterion.score)}</span>
                          </span>
                          <span class="micro">${esc(criterion.detail)}</span>
                        </td>`;
                      })
                      .join('')}
                  </tr>`
                ).join('')}
                <tr class="compare-table__total">
                  <th scope="row" class="compare-table__sticky">Landed total</th>
                  ${comparison.ranked
                    .map(
                      (entry) =>
                        `<td class="num ${entry.excluded ? 'is-dim' : ''} ${
                          entry.quoteId === comparison.cheapestQuoteId ? 'is-best' : ''
                        }">${entry.landed.total > 0 ? esc(formatMoney(entry.landed.total, entry.landed.currency)) : "—"}${
                          entry.landed.incomplete
                            ? `<span class="micro">incomplete: ${esc(entry.landed.missing.join(', '))}</span>`
                            : ''
                        }</td>`
                    )
                    .join('')}
                </tr>
                <tr>
                  <th scope="row" class="compare-table__sticky">Weighted score</th>
                  ${comparison.ranked
                    .map(
                      (entry) =>
                        `<td class="num ${entry.excluded ? 'is-dim' : ''} ${
                          entry.quoteId === comparison.bestValueQuoteId ? 'is-best' : ''
                        }"><strong>${entry.totalScore}</strong></td>`
                    )
                    .join('')}
                </tr>
              </tbody>
            </table>
          </div>
          ${
            comparison.ranked.some((entry) => entry.quoteId && quotes.find((quote) => quote.id === entry.quoteId)?.flags.length)
              ? `<ul role="list" class="flag-list compare-flags">
                   ${comparison.ranked
                     .map((entry) => {
                       const quote = quotes.find((item) => item.id === entry.quoteId);
                       const flags = quote?.flags ?? [];
                       return flags.length > 0
                         ? `<li class="micro"><strong>${esc(entry.vendorName)}:</strong>
                              ${flags.map((flag) => esc(flag.message)).join(' ')}</li>`
                         : '';
                     })
                     .join('')}
                 </ul>`
              : ''
          }
        </section>

        <section class="app-panel">
          <div class="app-panel__head">
            <h2 class="app-panel__title">What if</h2>
            ${assumptionsActive ? '<button type="button" class="btn btn--quiet btn--sm" data-reset-whatif>Reset</button>' : ''}
          </div>
          <p class="card__body">
            Change the quantity or take a vendor out and the ranking updates. Vendor pricing is
            assumed linear and freight is assumed fixed, so treat this as a sanity check, not a
            quote.
          </p>
          <div class="whatif">
            <div class="field">
              <span class="field__label" id="qty-label">Quantity multiplier</span>
              <div class="segmented" role="group" aria-labelledby="qty-label">
                ${MULTIPLIERS.map(
                  (value) => `<button type="button" class="segmented__item${
                    quantityMultiplier === value ? ' is-active' : ''
                  }" data-multiplier="${value}"
                  aria-pressed="${quantityMultiplier === value}">${value}×</button>`
                ).join('')}
              </div>
            </div>
            <div class="field">
              <span class="field__label" id="exclude-label">Exclude from the ranking</span>
              <div class="check-chips" role="group" aria-labelledby="exclude-label">
                ${comparison.ranked
                  .map((entry) => {
                    const on = excluded.includes(entry.quoteId);
                    return `<label class="check-chip${on ? ' is-on' : ''}">
                      <input type="checkbox" data-exclude="${esc(entry.quoteId)}" ${on ? 'checked' : ''} />
                      <span>${esc(entry.vendorName || 'Unnamed')}</span>
                    </label>`;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </section>

        ${
          award
            ? `<section class="app-panel">
                 <div class="app-panel__head">
                   <h2 class="app-panel__title">Split award</h2>
                   <span class="badge">${award.vendorCount} vendor${award.vendorCount === 1 ? '' : 's'}</span>
                 </div>
                 <p class="card__body">
                   Each line goes to the vendor who prices that line best. Both totals are
                   <strong>item subtotals</strong>: freight and tax are charged per vendor, so they
                   cannot be split and are left out of the comparison rather than guessed.
                 </p>
                 <div class="split-summary">
                   <div class="split-summary__item">
                     <span class="micro">Split total (items)</span>
                     <strong>${esc(formatMoney(award.combinedTotal, award.currency))}</strong>
                   </div>
                   ${
                     award.bestSingleVendor
                       ? `<div class="split-summary__item">
                            <span class="micro">Best single vendor, items (${esc(award.bestSingleVendor.vendorName)})</span>
                            <strong>${esc(formatMoney(award.bestSingleVendor.total, award.currency))}</strong>
                          </div>
                          <div class="split-summary__item">
                            <span class="micro">${
                              award.delta === null
                                ? 'Difference'
                                : Math.abs(award.delta) < 0.01
                                  ? 'Same as one vendor'
                                  : award.delta < 0
                                    ? 'Saving'
                                    : 'Extra cost'
                            }</span>
                            <strong class="${
                              award.delta === null || Math.abs(award.delta) < 0.01
                                ? 'is-warn'
                                : award.delta < 0
                                  ? 'is-good'
                                  : 'is-warn'
                            }">
                              ${
                                award.delta === null || Math.abs(award.delta) < 0.01
                                  ? '—'
                                  : esc(formatMoney(Math.abs(award.delta), award.currency))
                              }
                            </strong>
                          </div>`
                       : `<div class="split-summary__item">
                            <span class="micro">Best single vendor</span>
                            <strong>None covers every item</strong>
                          </div>`
                   }
                 </div>
                 <div class="table-wrap">
                   <table class="table">
                     <caption class="visually-hidden">Cheapest vendor per requested item</caption>
                     <thead>
                       <tr>
                         <th scope="col">Item</th>
                         <th scope="col" class="num">Qty</th>
                         <th scope="col">Cheapest at</th>
                         <th scope="col" class="num">Amount</th>
                       </tr>
                     </thead>
                     <tbody>
                       ${award.lines
                         .map(
                           (line) => `<tr>
                             <td>${esc(line.description)}</td>
                             <td class="num">${line.quantity ?? '—'} ${esc(line.unit)}</td>
                             <td>${esc(line.vendorName)}</td>
                             <td class="num">${esc(formatMoney(line.amount, line.currency))}</td>
                           </tr>`
                         )
                         .join('')}
                     </tbody>
                   </table>
                 </div>
                 ${
                   award.uncovered.length > 0
                     ? `<p class="micro">Not quoted by anyone eligible: ${award.uncovered
                         .map((item) => esc(item.description))
                         .join(', ')}.</p>`
                     : ''
                 }
               </section>`
            : ''
        }

        <section class="app-panel">
          <div class="app-panel__head">
            <h2 class="app-panel__title">Per-unit prices</h2>
            <button type="button" class="btn btn--quiet btn--sm" data-toggle-units>
              ${showUnitPrices ? 'Hide' : 'Show'}
            </button>
          </div>
          <p class="card__body">
            Vendors quote in different pack sizes. These are the unit prices on one basis, so a
            per-box price cannot look cheaper than a per-piece one.
          </p>
          ${showUnitPrices ? unitTable() : ''}
        </section>

        <section class="app-panel">
          <h2 class="app-panel__title">Decision</h2>
          ${
            decision
              ? `<p class="notice"><span>
                   Recorded: <strong>${esc(decision.vendorName)}</strong> on ${esc(formatDate(decision.decidedAt))}.
                   ${decision.reason ? `<br />Reason: ${esc(decision.reason)}` : ''}
                 </span></p>`
              : comparison.ranked.filter((entry) => !entry.excluded).length === 0
                ? `<p class="notice" role="note"><span>No quote can be awarded yet, so there is
                     nothing to decide. Finish or fix a quote first.</span></p>`
                : `<form class="app-form" data-decision>
                   <div class="form-grid form-grid--2">
                     <div class="field">
                       <label class="field__label" for="decision-vendor">Vendor</label>
                       <select class="select" id="decision-vendor">
                         ${comparison.ranked
                           .filter((entry) => !entry.excluded)
                           .map(
                             (entry) =>
                               `<option value="${esc(entry.quoteId)}"${
                                 entry.quoteId === comparison.bestValueQuoteId ? ' selected' : ''
                               }>${esc(entry.vendorName)} — ${esc(formatMoney(entry.landed.total, entry.landed.currency))}</option>`
                           )
                           .join('')}
                       </select>
                     </div>
                     <div class="field">
                       <label class="field__label" for="decision-reason">Why</label>
                       <input class="input" id="decision-reason" placeholder="Cheapest landed total and meets the date" />
                     </div>
                   </div>
                   <button type="submit" class="btn btn--primary">Record the decision</button>
                 </form>`
          }
        </section>`
      }
    `;

    wire(comparison);
  };

  function assumptionsBar(): string {
    return `<div class="assumptions" role="status">
      <span class="badge badge--warn">What-if</span>
      <span class="micro">
        ${quantityMultiplier !== 1 ? `Quantity × ${quantityMultiplier}. ` : ''}
        ${excluded.length > 0 ? `${excluded.length} vendor${excluded.length === 1 ? '' : 's'} excluded.` : ''}
        The ranking below reflects these assumptions, not the quotes as sent.
      </span>
      <button type="button" class="btn btn--quiet btn--sm" data-reset-whatif>Reset</button>
    </div>`;
  }

  function unitTable(): string {
    // One row per requested item, one column per live vendor, every price in the
    // comparison currency so a USD quote is not compared by its raw number.
    const live = latestVersions(quotes);

    return `<div class="table-wrap">
      <table class="table">
        <caption class="visually-hidden">Unit price per requested item, per vendor, in ${esc(baseCurrency)}</caption>
        <thead>
          <tr>
            <th scope="col">Item</th>
            ${live
              .map((quote) => `<th scope="col" class="num">${esc(quote.vendorName || 'Unnamed')}</th>`)
              .join('')}
          </tr>
        </thead>
        <tbody>
          ${request.items
            .map((item) => {
              const cells = live.map((quote) => {
                const line = quote.lines.find((candidate) => candidate.requestItemId === item.id);
                if (!line || line.quantity === null || line.quantity === 0) {
                  return '<td class="num is-dim">—</td>';
                }
                const amount =
                  line.lineTotal ?? (line.unitPrice !== null ? line.quantity * line.unitPrice : null);
                if (amount === null) return '<td class="num is-dim">—</td>';

                // Convert the whole line first, then divide: converting a single
                // unit price and multiplying back drifts at small pack sizes.
                const converted = computeLandedCost(
                  { ...quote, lines: [line], taxes: [], shipping: 0, discounts: 0 },
                  { baseCurrency }
                ).total;
                const perUnit = converted / line.quantity;

                return `<td class="num">${esc(formatMoney(perUnit, baseCurrency))}<span class="micro"> / ${esc(line.unit ?? item.unit)}</span></td>`;
              });

              return `<tr>
                <th scope="row">${esc(item.description)}</th>
                ${cells.join('')}
              </tr>`;
            })
            .join('')}
        </tbody>
      </table>
    </div>`;
  }

  function wire(comparison: ReturnType<typeof compareQuotes>) {
    for (const input of Array.from(
      ctx.mount.querySelectorAll<HTMLInputElement>('[data-weight]')
    )) {
      input.addEventListener('input', () => {
        const key = input.dataset.weight as keyof CriteriaWeights;
        weights = { ...weights, [key]: Number(input.value) };
        const label = qs<HTMLElement>(`[data-weight-value="${key}"]`, ctx.mount);
        if (label) label.textContent = `${input.value}%`;
      });
      input.addEventListener('change', () => {
        void ctx.store.saveSettings({ ...ctx.settings, weights });
        ctx.settings.weights = weights;
        draw();
      });
    }

    qs<HTMLInputElement>('[data-price-only]', ctx.mount)?.addEventListener('change', (event) => {
      priceOnly = (event.target as HTMLInputElement).checked;
      draw();
    });

    for (const button of Array.from(
      ctx.mount.querySelectorAll<HTMLElement>('[data-multiplier]')
    )) {
      button.addEventListener('click', () => {
        quantityMultiplier = Number(button.dataset.multiplier);
        draw();
      });
    }

    for (const box of Array.from(ctx.mount.querySelectorAll<HTMLInputElement>('[data-exclude]'))) {
      box.addEventListener('change', () => {
        const id = box.dataset.exclude!;
        excluded = box.checked ? [...new Set([...excluded, id])] : excluded.filter((item) => item !== id);
        draw();
      });
    }

    for (const button of Array.from(
      ctx.mount.querySelectorAll<HTMLElement>('[data-reset-whatif]')
    )) {
      button.addEventListener('click', () => {
        quantityMultiplier = 1;
        excluded = [];
        draw();
        toast('What-if reset to the quotes as sent.');
      });
    }

    qs('[data-toggle-units]', ctx.mount)?.addEventListener('click', () => {
      showUnitPrices = !showUnitPrices;
      draw();
    });

    qs('[data-print]', ctx.mount)?.addEventListener('click', () => window.print());

    qs('[data-csv]', ctx.mount)?.addEventListener('click', () => {
      const rows: string[] = [
        ['vendor', 'currency', 'landed_total', 'converted_from', 'rate', 'score', 'excluded', 'reason'].join(','),
      ];
      for (const entry of comparison.ranked) {
        const quote = quotes.find((item) => item.id === entry.quoteId);
        rows.push(
          [
            entry.vendorName,
            entry.landed.currency,
            String(entry.landed.total),
            entry.landed.converted ? (quote?.currency ?? '') : '',
            entry.landed.rate !== undefined ? String(entry.landed.rate) : '',
            String(entry.totalScore),
            entry.excluded ? 'yes' : 'no',
            entry.excludeReason ?? '',
          ]
            .map(csvEscape)
            .join(',')
        );
      }
      download(
        `${request.title.replace(/[^\w-]+/g, '-').toLowerCase()}-comparison.csv`,
        rows.join('\n'),
        'text/csv'
      );
      toast('Comparison CSV downloaded.');
    });

    qs<HTMLFormElement>('[data-decision]', ctx.mount)?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const select = qs<HTMLSelectElement>('#decision-vendor', ctx.mount)!;
      const reason = qs<HTMLInputElement>('#decision-reason', ctx.mount)!.value.trim();
      const quote = quotes.find((item) => item.id === select.value) as Quote | undefined;
      const awardable = comparison.ranked.find(
        (entry) => entry.quoteId === select.value && !entry.excluded
      );
      if (!quote || !awardable) {
        toast('That quote cannot be awarded, so nothing was recorded.', 'error');
        return;
      }

      await ctx.store.saveDecision({
        requestId: request.id,
        quoteId: quote.id,
        vendorName: quote.vendorName,
        reason,
        decidedAt: new Date().toISOString(),
      });
      // Re-read: draw() renders from this value, so a stale copy would keep
      // showing the form for a decision that is already recorded.
      decision = await ctx.store.decision(request.id);
      toast('Decision recorded.');
      draw();
    });
  }

  draw();

  // Surface the rate date once, so a converted comparison is never unexplained.
  if (quotes.some((quote) => quote.currency !== baseCurrency)) {
    toast(`Showing totals in ${baseCurrency}, converted at rates dated ${FX_RATES.asOf}.`);
  }
}
