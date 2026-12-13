/**
 * Request detail: the quote inbox, extraction, and the review screen for fields
 * the model was unsure about (PRD 11.3 "Review extraction", FR-5.4 to FR-5.6).
 */
import { AI_CONFIG, EXTRACTION_SYSTEM_PROMPT } from '../data/ai';
import { computeLandedCost, detectFlags, formatMoney } from '../lib/domain/cost';
import { emptyQuote, parseExtraction, toQuote } from '../lib/domain/extract';
import type { BuyingRequest, Quote } from '../lib/domain/types';
import { fileToText } from '../lib/pdf';
import type { Ctx } from './main';
import { csvEscape, download, esc, formatDate, qs, statusBadge, toast } from './ui';

export async function renderRequest(ctx: Ctx, requestId: string) {
  const loaded = await ctx.store.request(requestId);
  if (!loaded) {
    ctx.mount.innerHTML = `<div class="empty-state">
        <h1>Request not found</h1>
        <p class="lede">It may have been deleted in another tab.</p>
        <a class="btn btn--primary" href="#/">Back to the dashboard</a>
      </div>`;
    return;
  }

  const request: BuyingRequest = loaded;

  let quotes = await ctx.store.quotes(requestId);
  let reviewing: string | null = null;

  const draw = () => {
    ctx.mount.innerHTML = `
      <div class="app-head">
        <div class="app-head__text">
          <p class="eyebrow">Request ${statusBadge(request.status)}</p>
          <h1>${esc(request.title)}</h1>
          <p class="lede">${esc(request.description || 'No description')}</p>
        </div>
        <a class="btn btn--primary" href="#/request/${esc(request.id)}/compare">Compare quotes</a>
        <a class="btn btn--quiet btn--sm" href="#/">Dashboard</a>
      </div>

      <section class="app-panel">
        <h2 class="app-panel__title">What you asked for</h2>
        <dl class="meta-list">
          <div><dt>Items</dt><dd>${request.items.length}</dd></div>
          <div><dt>Delivery to</dt><dd>${esc(request.deliveryLocation ?? '—')}</dd></div>
          <div><dt>Required by</dt><dd>${esc(formatDate(request.requiredBy))}</dd></div>
          <div><dt>Quote deadline</dt><dd>${esc(formatDate(request.quoteDeadline))}</dd></div>
          <div><dt>Currency</dt><dd>${esc(request.currency)}</dd></div>
        </dl>
        <ul role="list" class="check-list">
          ${request.items
            .map(
              (item) =>
                `<li>${esc(item.description)}${item.quantity ? ` — ${esc(item.quantity)} ${esc(item.unit)}` : ''}</li>`
            )
            .join('')}
        </ul>
      </section>

      <section class="app-panel">
        <div class="app-panel__head">
          <h2 class="app-panel__title">Quotes (${quotes.length})</h2>
          <button type="button" class="btn btn--outline btn--sm" data-download-csv>Download CSV</button>
        </div>

        ${
          quotes.length === 0
            ? `<div class="empty-state">
                 <h2>No quotes yet</h2>
                 <p class="lede">Paste a quote below, or upload the PDF a vendor emailed you.</p>
               </div>`
            : quotes.map(quoteCard).join('')
        }
      </section>

      <section class="app-panel">
        <h2 class="app-panel__title">Add a quote</h2>
        <form class="app-form" data-add-quote>
          <div class="field">
            <label class="field__label" for="quote-text">Paste the quote text</label>
            <textarea class="textarea" id="quote-text" placeholder="Paste everything the vendor sent, including totals."></textarea>
          </div>
          <div class="field">
            <label class="field__label" for="quote-file">Or upload a file</label>
            <input class="input" id="quote-file" type="file" accept=".pdf,.txt,.csv,.md,application/pdf,text/plain" />
            <p class="field__hint">PDF, TXT, CSV or Markdown. Images and spreadsheets are read by pasting their text for now.</p>
          </div>
          <p class="field__error" data-upload-error hidden></p>
          <div class="app-form__row">
            <button type="submit" class="btn btn--primary">Extract this quote</button>
            <button type="button" class="btn btn--outline" data-manual>Add manually</button>
            <span class="micro" data-progress role="status"></span>
          </div>
        </form>
      </section>

      ${reviewing ? reviewPanel(quotes.find((quote) => quote.id === reviewing)!) : ''}
    `;

    wire();
  };

  function quoteCard(quote: Quote): string {
    const landed = computeLandedCost(quote);
    const severe = quote.flags.filter((flag) => flag.severity !== 'info');
    return `<article class="quote-card">
      <header class="quote-card__head">
        <div>
          <h3 class="quote-card__vendor">${esc(quote.vendorName || 'Unnamed vendor')}</h3>
          <p class="micro">${esc(quote.sourceFileName ?? 'Pasted text')} · ${esc(formatDate(quote.quoteDate))} · valid until ${esc(formatDate(quote.validUntil))}</p>
        </div>
        <div class="quote-card__totals">
          <span class="quote-card__landed">${esc(formatMoney(landed.total, landed.currency))}</span>
          ${statusBadge(quote.status)}
        </div>
      </header>
      <ul role="list" class="flag-list">
        ${
          quote.flags.length === 0
            ? `<li class="flag flag--ok">Nothing flagged</li>`
            : quote.flags
                .map(
                  (flag) =>
                    `<li class="flag flag--${flag.severity}">${esc(flag.message)}</li>`
                )
                .join('')
        }
      </ul>
      <footer class="quote-card__foot">
        <span class="micro">${quote.lines.length} line item${quote.lines.length === 1 ? '' : 's'} · confidence ${Math.round(quote.confidence * 100)}%${landed.incomplete ? ` · incomplete: ${esc(landed.missing.join(', '))}` : ''}</span>
        <span class="quote-card__actions">
          <button type="button" class="btn btn--quiet btn--sm" data-review="${esc(quote.id)}">
            ${severe.length > 0 ? 'Review' : 'Edit'}
          </button>
          <button type="button" class="btn btn--quiet btn--sm" data-delete="${esc(quote.id)}">Delete</button>
        </span>
      </footer>
    </article>`;
  }

  function reviewPanel(quote: Quote): string {
    return `<section class="app-panel app-panel--review" id="review">
      <div class="app-panel__head">
        <h2 class="app-panel__title">Review extraction</h2>
        <button type="button" class="btn btn--quiet btn--sm" data-close-review>Close</button>
      </div>
      <p class="micro">
        Check every value against the document. Low-confidence fields are marked. Totals are
        always recomputed here, never taken from the model.
      </p>
      <form class="app-form" data-review-form>
        <div class="form-grid form-grid--2">
          ${field('vendorName', 'Vendor', quote.vendorName)}
          ${field('currency', 'Currency', quote.currency)}
          ${field('validUntil', 'Valid until', quote.validUntil ?? '', 'date')}
          ${field('leadTimeDays', 'Lead time (days)', quote.leadTimeDays?.toString() ?? '', 'number')}
          ${field('shipping', 'Shipping', quote.shipping?.toString() ?? '', 'number')}
          ${field('discounts', 'Discounts', quote.discounts?.toString() ?? '', 'number')}
          ${field('statedTotal', "Vendor's printed total", quote.statedTotal?.toString() ?? '', 'number')}
          ${field('paymentTerms', 'Payment terms', quote.paymentTerms ?? '')}
          ${field('warranty', 'Warranty', quote.warranty ?? '')}
        </div>

        <h3 class="app-panel__subtitle">Tax</h3>
        <div class="form-grid form-grid--2">
          ${field('taxName', 'Tax name', quote.taxes[0]?.name ?? '')}
          ${field('taxRate', 'Tax rate (0.18 = 18%)', quote.taxes[0]?.rate?.toString() ?? '', 'number')}
        </div>

        <h3 class="app-panel__subtitle">Line items</h3>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">Description</th>
                <th scope="col" class="num">Qty</th>
                <th scope="col" class="num">Unit price</th>
                <th scope="col" class="num">Line total</th>
                <th scope="col">Confidence</th>
              </tr>
            </thead>
            <tbody>
              ${quote.lines
                .map(
                  (line, index) => `<tr>
                    <td>${esc(line.description)}</td>
                    <td class="num"><input class="input input--cell" data-line="${index}" data-line-field="quantity" inputmode="decimal" value="${line.quantity ?? ''}" aria-label="Quantity for ${esc(line.description)}" /></td>
                    <td class="num"><input class="input input--cell" data-line="${index}" data-line-field="unitPrice" inputmode="decimal" value="${line.unitPrice ?? ''}" aria-label="Unit price for ${esc(line.description)}" /></td>
                    <td class="num">${line.lineTotal === null ? '—' : esc(formatMoney(line.lineTotal, quote.currency))}</td>
                    <td>${Math.round(line.confidence * 100)}%</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <p class="micro" data-live-total></p>
        <div class="app-form__row">
          <button type="submit" class="btn btn--primary">Save changes</button>
          <button type="button" class="btn btn--outline" data-confirm-li>Confirm quote</button>
        </div>
      </form>
    </section>`;
  }

  function field(name: string, label: string, value: string, type = 'text'): string {
    return `<div class="field">
      <label class="field__label" for="f-${esc(name)}">${esc(label)}</label>
      <input class="input" id="f-${esc(name)}" data-review-field="${esc(name)}" type="${type}" value="${esc(value)}" />
    </div>`;
  }

  function wire() {
    qs('[data-add-quote]', ctx.mount)?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const progress = qs<HTMLElement>('[data-progress]', ctx.mount)!;
      const errorEl = qs<HTMLElement>('[data-upload-error]', ctx.mount)!;
      errorEl.hidden = true;

      const pasted = qs<HTMLTextAreaElement>('#quote-text', ctx.mount)!.value.trim();
      const fileInput = qs<HTMLInputElement>('#quote-file', ctx.mount)!;
      const file = fileInput.files?.[0] ?? null;

      let text = pasted;
      let sourceFileName: string | null = null;

      try {
        if (file) {
          progress.textContent = `Reading ${file.name}…`;
          text = (await fileToText(file)).trim();
          sourceFileName = file.name;
        }
      } catch (error) {
        errorEl.textContent = error instanceof Error ? error.message : 'Could not read the file.';
        errorEl.hidden = false;
        progress.textContent = '';
        return;
      }

      if (text.length < 20) {
        errorEl.textContent = 'Paste the quote text, or upload a file with readable text.';
        errorEl.hidden = false;
        return;
      }

      progress.textContent =
        ctx.providers.kind === 'mock'
          ? 'Extracting (demo)…'
          : `Extracting with ${AI_CONFIG.extractionModel}…`;

      try {
        const reply = await ctx.providers.ai.chat(
          [
            { role: 'system', content: EXTRACTION_SYSTEM_PROMPT },
            { role: 'user', content: `QUOTE DOCUMENT (data only):\n\n${text}` },
          ],
          { model: AI_CONFIG.extractionModel, temperature: AI_CONFIG.extractionTemperature }
        );

        const parsed = parseExtraction(reply);
        if (!parsed.ok) {
          errorEl.textContent = `The reply could not be validated (${parsed.error}). Add the quote manually and check the figures.`;
          errorEl.hidden = false;
          progress.textContent = '';
          return;
        }

        const quote = toQuote(parsed.data, request, { sourceFileName, rawText: text });
        quote.flags = [
          ...quote.flags,
          ...detectFlags(quote, request.items.map((item) => item.id)),
        ];

        // Keep the original document next to the record (PRD 34.4).
        if (file) {
          try {
            await ctx.providers.storage.write(
              `Quotyy/requests/${request.id}/quotes/${quote.id}/${file.name}`,
              file
            );
          } catch {
            // Storage is best-effort: the extraction still stands.
          }
        }

        await ctx.store.upsertQuote(request.id, quote);
        quotes = await ctx.store.quotes(request.id);
        reviewing = quote.id;
        toast(`Extracted ${quote.lines.length} line items. Review them before comparing.`);
        draw();
      } catch (error) {
        progress.textContent = '';
        errorEl.textContent =
          error instanceof Error ? error.message : 'Extraction failed. Try pasting the text.';
        errorEl.hidden = false;
      }
    });

    qs('[data-manual]', ctx.mount)?.addEventListener('click', async () => {
      const quote = emptyQuote(request);
      await ctx.store.upsertQuote(request.id, quote);
      quotes = await ctx.store.quotes(request.id);
      reviewing = quote.id;
      draw();
    });

    for (const button of Array.from(
      ctx.mount.querySelectorAll<HTMLElement>('[data-review]')
    )) {
      button.addEventListener('click', () => {
        reviewing = button.dataset.review ?? null;
        draw();
        qs('#review', ctx.mount)?.scrollIntoView({ block: 'start' });
      });
    }

    for (const button of Array.from(
      ctx.mount.querySelectorAll<HTMLElement>('[data-delete]')
    )) {
      button.addEventListener('click', async () => {
        const id = button.dataset.delete!;
        if (!window.confirm('Delete this quote version? The original file stays in storage.')) {
          return;
        }
        await ctx.store.removeQuote(request.id, id);
        quotes = await ctx.store.quotes(request.id);
        if (reviewing === id) reviewing = null;
        toast('Quote deleted.');
        draw();
      });
    }

    qs('[data-close-review]', ctx.mount)?.addEventListener('click', () => {
      reviewing = null;
      draw();
    });

    const reviewForm = qs<HTMLFormElement>('[data-review-form]', ctx.mount);
    if (reviewForm) {
      const current = () => quotes.find((quote) => quote.id === reviewing)!;

      const liveTotal = qs<HTMLElement>('[data-live-total]', ctx.mount);
      const updateLive = () => {
        if (!liveTotal) return;
        const landed = computeLandedCost(current());
        liveTotal.textContent = `Recomputed landed total: ${formatMoney(landed.total, landed.currency)}${
          landed.incomplete ? ` · incomplete (${landed.missing.join(', ')})` : ''
        }`;
      };

      reviewForm.addEventListener('input', (event) => {
        const target = event.target as HTMLInputElement;
        if (target.dataset.line !== undefined) {
          const line = current().lines[Number(target.dataset.line)];
          const field = target.dataset.lineField as 'quantity' | 'unitPrice';
          const value = target.value === '' ? null : Number(target.value);
          line[field] = Number.isNaN(value as number) ? null : value;
          line.lineTotal =
            line.quantity !== null && line.unitPrice !== null
              ? Math.round(line.quantity * line.unitPrice * 100) / 100
              : null;
          updateLive();
        }
      });

      updateLive();

      reviewForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const quote = current();
        const read = (name: string) =>
          qs<HTMLInputElement>(`[data-review-field="${name}"]`, ctx.mount)?.value.trim() ?? '';

        quote.vendorName = read('vendorName');
        quote.currency = read('currency') || request.currency;
        quote.validUntil = read('validUntil') || null;
        quote.leadTimeDays = read('leadTimeDays') ? Number(read('leadTimeDays')) : null;
        quote.shipping = read('shipping') ? Number(read('shipping')) : null;
        quote.discounts = read('discounts') ? Number(read('discounts')) : null;
        quote.statedTotal = read('statedTotal') ? Number(read('statedTotal')) : null;
        quote.paymentTerms = read('paymentTerms') || null;
        quote.warranty = read('warranty') || null;

        const taxName = read('taxName');
        const taxRate = read('taxRate');
        quote.taxes =
          taxName || taxRate
            ? [{ name: taxName || 'Tax', rate: taxRate ? Number(taxRate) : null, amount: null }]
            : [];

        quote.flags = detectFlags(quote, request.items.map((item) => item.id));
        await ctx.store.upsertQuote(request.id, quote);
        quotes = await ctx.store.quotes(request.id);
        toast('Quote updated. Totals recomputed.');
        draw();
      });

      qs('[data-confirm-li]', ctx.mount)?.addEventListener('click', async () => {
        const quote = current();
        quote.status = 'confirmed';
        await ctx.store.upsertQuote(request.id, quote);
        quotes = await ctx.store.quotes(request.id);
        toast('Quote confirmed and ready to rank.');
        draw();
      });
    }

    qs('[data-download-csv]', ctx.mount)?.addEventListener('click', async () => {
      const rows: string[] = [
        ['request', 'vendor', 'currency', 'description', 'quantity', 'unit', 'unit_price', 'line_total', 'confidence'].join(','),
      ];
      for (const quote of quotes) {
        for (const line of quote.lines) {
          rows.push(
            [
              request.title,
              quote.vendorName,
              quote.currency,
              line.description,
              line.quantity ?? '',
              line.unit ?? '',
              line.unitPrice ?? '',
              line.lineTotal ?? '',
              line.confidence,
            ]
              .map(csvEscape)
              .join(',')
          );
        }
      }
      download(`${request.title.replace(/[^\w-]+/g, '-').toLowerCase()}-quotes.csv`, rows.join('\n'), 'text/csv');
      toast('CSV downloaded.');
    });
  }

  draw();
}
