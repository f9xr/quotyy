/**
 * Comparison view (PRD 11.3 #4, FR-6.x): weights, ranked table, the "why"
 * panel and the decision record.
 */
import { formatMoney } from '../lib/domain/cost';
import { compareQuotes, explainComparison } from '../lib/domain/scoring';
import type { BuyingRequest, CriteriaWeights, Quote } from '../lib/domain/types';
import type { Ctx } from './main';
import { csvEscape, download, esc, formatDate, qs, toast } from './ui';

const WEIGHT_LABELS: { key: keyof CriteriaWeights; label: string }[] = [
  { key: 'cost', label: 'Landed total cost' },
  { key: 'leadTime', label: 'Lead time' },
  { key: 'paymentTerms', label: 'Payment terms' },
  { key: 'warranty', label: 'Warranty' },
  { key: 'history', label: 'Vendor history' },
];

export async function renderCompare(ctx: Ctx, requestId: string) {
  const loaded = await ctx.store.request(requestId);
  if (!loaded) {
    ctx.mount.innerHTML = `<div class="empty-state"><h1>Request not found</h1>
      <a class="btn btn--primary" href="#/">Back to the dashboard</a></div>`;
    return;
  }

  const request: BuyingRequest = loaded;

  const quotes = await ctx.store.quotes(requestId);
  const decision = await ctx.store.decision(requestId);
  let weights: CriteriaWeights = { ...ctx.settings.weights };
  let priceOnly = false;

  const draw = () => {
    const effectiveWeights: CriteriaWeights = priceOnly
      ? { cost: 100, leadTime: 0, paymentTerms: 0, warranty: 0, history: 0 }
      : weights;

    const comparison = compareQuotes(request, quotes, effectiveWeights);
    const reasons = explainComparison(comparison, quotes);
    const best = comparison.ranked.find((entry) => entry.quoteId === comparison.bestValueQuoteId);
    const cheapest = comparison.ranked.find((entry) => entry.quoteId === comparison.cheapestQuoteId);

    ctx.mount.innerHTML = `
      <div class="app-head app-head--print">
        <div class="app-head__text">
          <p class="eyebrow">Comparison</p>
          <h1>${esc(request.title)}</h1>
          <p class="lede">
            ${quotes.length} quote${quotes.length === 1 ? '' : 's'} · base currency ${esc(request.currency)} ·
            required by ${esc(formatDate(request.requiredBy))}
          </p>
        </div>
        <div class="app-head__actions">
          <a class="btn btn--outline btn--sm" href="#/request/${esc(request.id)}">Back to quotes</a>
          <button type="button" class="btn btn--outline btn--sm" data-print>Print or save as PDF</button>
          <button type="button" class="btn btn--outline btn--sm" data-csv>Export CSV</button>
        </div>
      </div>

      ${
        quotes.length === 0
          ? `<div class="empty-state">
               <h2>No quotes to compare yet</h2>
               <p class="lede">Add at least one quote to this request.</p>
               <a class="btn btn--primary" href="#/request/${esc(request.id)}">Add a quote</a>
             </div>`
          : `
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
          <p class="micro">Weights are normalised across the criteria, so they do not need to add to 100.</p>
        </section>

        ${
          best
            ? `<section class="app-panel recommendation">
                 <span class="badge badge--winner">Best value</span>
                 <h2 class="recommendation__title">${esc(best.vendorName)}</h2>
                 <p class="recommendation__score">
                   Score ${best.totalScore} · landed total
                   ${esc(formatMoney(best.landed.total, best.landed.currency))}
                 </p>
                 <ul role="list" class="check-list">
                   ${reasons.map((reason) => `<li>${esc(reason)}</li>`).join('')}
                 </ul>
                 ${
                   cheapest && best.quoteId !== cheapest.quoteId
                     ? `<p class="micro">Cheapest separately: <strong>${esc(cheapest.vendorName)}</strong> at
                        ${esc(formatMoney(cheapest.landed.total, cheapest.landed.currency))}.</p>`
                     : ''
                 }
               </section>`
            : `<div class="notice" role="note"><span>No quote can be ranked: every quote is either expired or missing requested items.</span></div>`
        }

        <section class="app-panel">
          <h2 class="app-panel__title">Side by side</h2>
          <div class="table-wrap">
            <table class="table compare-table">
              <caption>Criteria are scored 0-100 across these vendors, then weighted.</caption>
              <thead>
                <tr>
                  <th scope="col">Criterion</th>
                  ${comparison.ranked
                    .map(
                      (entry) => `<th scope="col">
                        ${esc(entry.vendorName || 'Unnamed')}
                        ${entry.quoteId === comparison.bestValueQuoteId ? '<span class="badge badge--winner">Best value</span>' : ''}
                        ${entry.quoteId === comparison.cheapestQuoteId ? '<span class="badge">Cheapest</span>' : ''}
                        ${entry.excluded ? '<span class="badge badge--warn">Excluded</span>' : ''}
                      </th>`
                    )
                    .join('')}
                </tr>
              </thead>
              <tbody>
                ${WEIGHT_LABELS.map(
                  ({ key, label }) => `<tr>
                    <th scope="row">${esc(label)}</th>
                    ${comparison.ranked
                      .map((entry) => {
                        const criterion = entry.criteria.find((item) => item.key === key)!;
                        return `<td>
                          <span class="score">${Math.round(criterion.score)}</span>
                          <span class="micro">${esc(criterion.detail)}</span>
                        </td>`;
                      })
                      .join('')}
                  </tr>`
                ).join('')}
                <tr class="compare-table__total">
                  <th scope="row">Landed total</th>
                  ${comparison.ranked
                    .map(
                      (entry) =>
                        `<td class="num is-total">${esc(formatMoney(entry.landed.total, entry.landed.currency))}${
                          entry.landed.incomplete
                            ? `<span class="micro">incomplete: ${esc(entry.landed.missing.join(', '))}</span>`
                            : ''
                        }</td>`
                    )
                    .join('')}
                </tr>
                <tr>
                  <th scope="row">Weighted score</th>
                  ${comparison.ranked
                    .map(
                      (entry) =>
                        `<td class="num"><strong>${entry.totalScore}</strong>${
                          entry.excluded ? `<span class="micro">${esc(entry.excludeReason ?? '')}</span>` : ''
                        }</td>`
                    )
                    .join('')}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="app-panel">
          <h2 class="app-panel__title">Decision</h2>
          ${
            decision
              ? `<p class="notice"><span>
                   Recorded: <strong>${esc(decision.vendorName)}</strong> on ${esc(formatDate(decision.decidedAt))}.
                   ${decision.reason ? `<br />Reason: ${esc(decision.reason)}` : ''}
                 </span></p>`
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

    wire();
  };

  function wire() {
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
      if (!priceOnly) toast('Back to weighted scoring.');
    });

    qs('[data-print]', ctx.mount)?.addEventListener('click', () => {
      window.print();
    });

    qs('[data-csv]', ctx.mount)?.addEventListener('click', async () => {
      const comparison = compareQuotes(request, quotes, priceOnly ? { cost: 100, leadTime: 0, paymentTerms: 0, warranty: 0, history: 0 } : weights);
      const rows = [['vendor', 'landed_total', 'currency', 'score', 'excluded', 'reason'].join(',')];
      for (const entry of comparison.ranked) {
        rows.push(
          [
            entry.vendorName,
            entry.landed.total,
            entry.landed.currency,
            entry.totalScore,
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
      if (!quote) return;

      await ctx.store.saveDecision({
        requestId: request.id,
        quoteId: quote.id,
        vendorName: quote.vendorName,
        reason,
        decidedAt: new Date().toISOString(),
      });
      toast('Decision recorded.');
      draw();
    });
  }

  draw();
}
