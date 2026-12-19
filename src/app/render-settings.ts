/**
 * Settings (PRD 11.2 `/app/settings`, FR-1.4, FR-6.3, FR-9.15).
 *
 * Base currency, default scoring weights, theme, the corrections opt-in, and the
 * data controls every storage-in-your-account product owes its user: export
 * everything, delete everything.
 */
import { FX_RATES, SUPPORTED_CURRENCIES } from '../lib/domain/fx';
import type { CriteriaWeights } from '../lib/domain/types';
import type { Ctx } from './main';
import { appHeader } from './shell';
import { download, esc, qs, toast } from './ui';

const WEIGHTS: { key: keyof CriteriaWeights; label: string; hint: string }[] = [
  { key: 'cost', label: 'Landed total cost', hint: 'The all-in total, not the headline price.' },
  { key: 'leadTime', label: 'Lead time', hint: 'How the delivery date compares with your deadline.' },
  { key: 'paymentTerms', label: 'Payment terms', hint: 'Longer credit scores higher.' },
  { key: 'warranty', label: 'Warranty', hint: 'Stated support length and type.' },
  { key: 'history', label: 'Vendor history', hint: 'Past reliability, once you record any.' },
];

export async function renderSettings(ctx: Ctx) {
  const settings = ctx.settings;

  ctx.mount.innerHTML = `
    ${appHeader({
      eyebrow: 'Workspace',
      title: 'Settings',
      lede: 'Defaults for every comparison, and the controls for your data.',
      section: 'settings',
    })}

    <section class="app-panel">
      <h2 class="app-panel__title">Comparison defaults</h2>
      <form class="app-form" data-settings>
        <div class="form-grid form-grid--2">
          <div class="field">
            <label class="field__label" for="s-currency">Base currency</label>
            <select class="select" id="s-currency">
              ${SUPPORTED_CURRENCIES.map(
                (code) =>
                  `<option value="${code}"${code === settings.baseCurrency ? ' selected' : ''}>${code}</option>`
              ).join('')}
            </select>
            <p class="field__hint">
              Quotes in other currencies are converted at the rate dated
              ${esc(FX_RATES.asOf)}. The rate is always shown next to a converted total.
            </p>
          </div>
          <div class="field">
            <label class="field__label" for="s-theme">Theme</label>
            <select class="select" id="s-theme">
              ${['system', 'dark', 'light']
                .map(
                  (value) =>
                    `<option value="${value}"${
                      (localStorage.getItem('quotyy:theme') ?? 'system') === value ? ' selected' : ''
                    }>${value[0].toUpperCase()}${value.slice(1)}</option>`
                )
                .join('')}
            </select>
            <p class="field__hint">Applies to the whole site, and is remembered on this device.</p>
          </div>
        </div>

        <fieldset class="fieldset">
          <legend>Default weights</legend>
          <div class="weight-editor">
            ${WEIGHTS.map(
              ({ key, label, hint }) => `
              <div class="weight">
                <label class="weight__name" for="sw-${key}">
                  ${esc(label)}
                  <span class="micro weight__hint">${esc(hint)}</span>
                </label>
                <input class="weight__range" id="sw-${key}" type="range" min="0" max="100" step="5"
                  value="${settings.weights[key]}" data-default-weight="${key}" />
                <span class="weight__value" data-default-value="${key}">${settings.weights[key]}%</span>
              </div>`
            ).join('')}
          </div>
          <p class="micro">
            Weights are normalised, so they do not need to add to 100. You can still change them
            per comparison.
          </p>
        </fieldset>

        <label class="toggle">
          <input type="checkbox" id="s-corrections" ${settings.shareCorrections ? 'checked' : ''} />
          <span>
            Use my corrections to improve extraction quality
            <span class="micro">
              Optional. Corrections are otherwise only used to fix your own records.
            </span>
          </span>
        </label>

        <div class="app-form__row">
          <button type="submit" class="btn btn--primary">Save settings</button>
          <span class="micro" data-settings-status role="status"></span>
        </div>
      </form>
    </section>

    <section class="app-panel">
      <h2 class="app-panel__title">Your data</h2>
      <p class="card__body">
        Everything lives in your own ${ctx.providers.kind === 'mock' ? 'browser (demo mode)' : 'Puter account'}.
        Export it as JSON, or remove it completely.
      </p>
      <div class="app-form__row">
        <button type="button" class="btn btn--outline" data-export>Export everything (JSON)</button>
        <button type="button" class="btn btn--outline" data-export-csv>Export quotes (CSV)</button>
        <button type="button" class="btn btn--quiet" data-delete-all>Delete all my data</button>
      </div>
      <p class="micro">
        Deleting removes every request, quote, vendor and setting this product has written. It
        cannot be undone.
      </p>
    </section>

    <section class="app-panel">
      <h2 class="app-panel__title">Account</h2>
      <p class="card__body">
        Sign-in, storage and AI run through Puter, billed to your own account. This site never
        receives your quotes.
      </p>
      <div class="app-form__row">
        <button type="button" class="btn btn--quiet" data-sign-out>Sign out</button>
        <a class="btn btn--quiet" href="${esc(import.meta.env.BASE_URL)}legal/privacy">Privacy policy</a>
        <a class="btn btn--quiet" href="${esc(import.meta.env.BASE_URL)}faq">FAQ</a>
      </div>
    </section>
  `;

  for (const input of Array.from(
    ctx.mount.querySelectorAll<HTMLInputElement>('[data-default-weight]')
  )) {
    input.addEventListener('input', () => {
      const label = qs<HTMLElement>(`[data-default-value="${input.dataset.defaultWeight}"]`, ctx.mount);
      if (label) label.textContent = `${input.value}%`;
    });
  }

  qs<HTMLFormElement>('[data-settings]', ctx.mount)?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const weights = { ...ctx.settings.weights };
    for (const input of Array.from(
      ctx.mount.querySelectorAll<HTMLInputElement>('[data-default-weight]')
    )) {
      weights[input.dataset.defaultWeight as keyof CriteriaWeights] = Number(input.value);
    }

    const baseCurrency = qs<HTMLSelectElement>('#s-currency', ctx.mount)!.value;
    const theme = qs<HTMLSelectElement>('#s-theme', ctx.mount)!.value;

    if (theme === 'system') localStorage.removeItem('quotyy:theme');
    else localStorage.setItem('quotyy:theme', theme);
    document.documentElement.dataset.theme =
      theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark'
        : theme;

    ctx.settings = {
      ...ctx.settings,
      baseCurrency,
      weights,
      shareCorrections: qs<HTMLInputElement>('#s-corrections', ctx.mount)!.checked,
    };
    await ctx.store.saveSettings(ctx.settings);

    const status = qs<HTMLElement>('[data-settings-status]', ctx.mount);
    if (status) status.textContent = 'Saved.';
    toast('Settings saved.');
  });

  qs('[data-export]', ctx.mount)?.addEventListener('click', async () => {
    download('quotyy-export.json', await ctx.store.exportJson(), 'application/json');
    toast('Export downloaded.');
  });

  qs('[data-export-csv]', ctx.mount)?.addEventListener('click', async () => {
    const rows = [
      ['request', 'vendor', 'version', 'currency', 'description', 'quantity', 'unit', 'unit_price', 'line_total', 'confidence'],
    ];
    for (const request of await ctx.store.requests()) {
      for (const quote of await ctx.store.quotes(request.id)) {
        for (const line of quote.lines) {
          rows.push([
            request.title,
            quote.vendorName,
            String(quote.version),
            quote.currency,
            line.description,
            String(line.quantity ?? ''),
            line.unit ?? '',
            String(line.unitPrice ?? ''),
            String(line.lineTotal ?? ''),
            String(line.confidence),
          ]);
        }
      }
    }
    const csv = rows
      .map((row) => row.map((cell) => (/[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(','))
      .join('\n');
    download('quotyy-quotes.csv', csv, 'text/csv');
    toast('Quotes CSV downloaded.');
  });

  qs('[data-delete-all]', ctx.mount)?.addEventListener('click', async () => {
    const sure = window.confirm(
      'Delete every request, quote, vendor and setting? This cannot be undone.'
    );
    if (!sure) return;
    await ctx.store.clearAll();
    toast('All data deleted.');
    ctx.go('/');
    await ctx.reload();
  });

  qs('[data-sign-out]', ctx.mount)?.addEventListener('click', async () => {
    try {
      await ctx.providers.auth.signOut();
    } finally {
      window.location.reload();
    }
  });
}
