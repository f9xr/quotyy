/**
 * App entry: sign-in gate, router and the dashboard (PRD 34.6, 11.2).
 *
 * All app routes are client-side under /app so the site stays static (PRD 12.3).
 */
import { createProviders } from '../lib/providers';
import type { Providers } from '../lib/providers/types';
import { AI_CONFIG, INTAKE_SYSTEM_PROMPT } from '../data/ai';
import { DEFAULT_WEIGHTS } from '../lib/domain/types';
import type { WorkspaceSettings } from '../lib/domain/types';
import { Store } from './store';
import { clear, esc, formatDate, qs, statusBadge, toast } from './ui';
import { renderRequest } from './render-request';
import { renderCompare } from './render-compare';
import { renderVendors } from './render-vendors';
import { renderSettings } from './render-settings';
import { appHeader } from './shell';

export type Ctx = {
  store: Store;
  providers: Providers;
  settings: WorkspaceSettings;
  mount: HTMLElement;
  go(route: string): void;
  reload(): Promise<void>;
};

const app = qs<HTMLElement>('#app');

/** Deployment base path with a trailing slash (Astro injects this). */
const BASE = import.meta.env.BASE_URL ?? '/';

let routeHandler: (() => void) | null = null;

/**
 * Navigate. The hash is the source of truth (so a reload keeps the view), but
 * the route is rendered directly as well: some routers and browsers coalesce a
 * programmatic hash change, and the view must not silently stay behind.
 */
function go(route: string) {
  const target = `#${route}`;
  if (window.location.hash !== target) window.location.hash = route;
  routeHandler?.();
}

/* ------------------------------------------------------------- failure UI */

/** Providers for the current session, kept so the failure panel can report them. */
let providers: Providers | null = null;

/**
 * Something went wrong before the app could render a screen. Show the reason,
 * two escape hatches and the technical detail, instead of leaving a skeleton on
 * screen with no explanation (the worst possible failure mode).
 */
function renderFailure(error: unknown, context: string) {
  if (!app) return;

  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : 'Unknown error';
  const stack = error instanceof Error ? (error.stack ?? message) : message;

  app.innerHTML = `
    <div class="app-gate">
      <div class="card app-gate__card">
        <span class="icon-stage"><span class="app-gate__mark" aria-hidden="true">!</span></span>
        <h1 class="app-gate__title">The app could not start</h1>
        <p class="card__body">${esc(message)}</p>
        <p class="micro">${esc(context)}. Nothing you have saved has been touched.</p>
        <div class="app-gate__actions">
          <button type="button" class="btn btn--primary" data-retry>Retry</button>
          <a class="btn btn--outline" href="${BASE}app/?demo=1">Open the demo instead</a>
          <a class="btn btn--quiet" href="${BASE}">Back to the site</a>
        </div>
        <details class="app-diag">
          <summary class="micro">Technical detail</summary>
          <p class="micro">
            Base path: ${esc(BASE)} · Puter SDK: ${
              typeof window.puter === 'object' ? 'loaded' : 'not loaded'
            } · Mode: ${esc(providers?.kind ?? 'unknown')} · Secure context: ${String(
              window.isSecureContext
            )}
          </p>
          <pre class="micro app-diag__pre">${esc(stack)}</pre>
        </details>
      </div>
    </div>
  `;

  qs('[data-retry]', app)?.addEventListener('click', () => {
    void boot();
  });
}

/* ---------------------------------------------------------------- sign-in */

function renderGate(current: Providers, reason?: string) {
  if (!app) return;
  app.innerHTML = `
    <div class="app-gate">
      <div class="card app-gate__card">
        <span class="icon-stage"><span class="app-gate__mark" aria-hidden="true">Q</span></span>
        <h1 class="app-gate__title">Continue with Puter</h1>
        <p class="card__body">
          F9XR's Quotyy runs entirely in your browser. Signing in with Puter gives the app a
          place to keep your quotes: your Puter account, not a server of ours.
        </p>
        <ul role="list" class="check-list">
          <li>Your quotes, extracted data and comparisons stay in your own account.</li>
          <li>AI and storage are billed to your Puter account, at Puter's rates.</li>
          <li>Export everything as JSON, CSV or PDF whenever you like.</li>
        </ul>
        ${reason ? `<p class="notice" role="alert"><span>${esc(reason)}</span></p>` : ''}
        <div class="app-gate__actions">
          <a class="btn btn--primary" href="${BASE}app/?demo=1">Try the demo first</a>
          <button type="button" class="btn btn--outline" data-sign-in>Continue with Puter</button>
          <a class="btn btn--quiet" href="${BASE}">Back to the site</a>
        </div>
        <p class="micro">
          The demo uses sample quotes and stores nothing outside this browser.
        </p>
      </div>
    </div>
  `;

  qs('[data-sign-in]', app)?.addEventListener('click', async () => {
    const button = qs<HTMLButtonElement>('[data-sign-in]', app);
    if (button) {
      button.disabled = true;
      button.textContent = 'Opening Puter…';
    }
    try {
      await current.auth.signIn();
      if (await current.auth.isSignedIn()) {
        await boot({ keepRoute: true });
      } else {
        renderGate(current, 'Puter sign-in was not completed. Allow the popup, then try again.');
      }
    } catch (error) {
      renderGate(current, error instanceof Error ? error.message : 'Sign-in failed.');
    }
  });
}

/* -------------------------------------------------------------- dashboard */

async function renderDashboard(ctx: Ctx) {
  const requests = await ctx.store.requests();
  const vendors = await ctx.store.vendors();

  const rows = requests
    .map(
      (request) => `
        <tr>
          <td>
            <a class="app-table__title" href="#/request/${esc(request.id)}">${esc(request.title)}</a>
            <span class="micro">${request.items.length} item${request.items.length === 1 ? '' : 's'} · updated ${esc(formatDate(request.updatedAt))}</span>
          </td>
          <td>${statusBadge(request.status)}</td>
          <td class="num">${esc(formatDate(request.requiredBy))}</td>
          <td class="num">
            <a class="btn btn--quiet btn--sm" href="#/request/${esc(request.id)}">Quotes</a>
            <a class="btn btn--quiet btn--sm" href="#/request/${esc(request.id)}/compare">Compare</a>
          </td>
        </tr>`
    )
    .join('');

  ctx.mount.innerHTML = `
    ${appHeader({
      eyebrow: ctx.providers.kind === 'mock' ? 'Demo mode' : 'Your workspace',
      title: 'Requests',
      lede: 'One request per purchase. Quotes, comparisons and the decision stay together.',
      section: 'requests',
      actions: `
        <button type="button" class="btn btn--outline btn--sm" data-export>Export JSON</button>
        <a class="btn btn--primary" href="#/new">New request</a>`,
    })}

    ${ctx.providers.kind === 'mock' ? demoNotice() : ''}

    ${
      requests.length === 0
        ? `<div class="empty-state">
             <span class="icon-stage icon-stage--sm" aria-hidden="true">+</span>
             <h2>No requests yet</h2>
             <p class="lede">Describe what you need, or upload quotes you already have.</p>
             <a class="btn btn--primary" href="#/new">Create the first request</a>
             ${
               ctx.providers.kind === 'mock'
                 ? `<button type="button" class="btn btn--outline" data-seed>Load sample data</button>
                    <p class="micro">Three vendors, two items, one quote in USD and one expired —
                    enough to see conversion, exclusion and the split award.</p>`
                 : ''
             }
           </div>`
        : `<div class="table-wrap">
             <table class="table app-table">
               <caption>${requests.length} request${requests.length === 1 ? '' : 's'}, most recent first.</caption>
               <thead>
                 <tr>
                   <th scope="col">Request</th>
                   <th scope="col">Status</th>
                   <th scope="col" class="num">Required by</th>
                   <th scope="col"><span class="visually-hidden">Actions</span></th>
                 </tr>
               </thead>
               <tbody>${rows}</tbody>
             </table>
           </div>`
    }

    <section class="app-secondary">
      <h2 class="app-secondary__title">Vendors</h2>
      <p class="micro">
        ${vendors.length === 0 ? 'None saved yet.' : `${vendors.length} saved.`}
        Vendors are optional until you send requests.
        <a href="#/vendors">${vendors.length === 0 ? 'Add one' : 'Manage the address book'}</a>
      </p>
    </section>
  `;

  qs('[data-export]', ctx.mount)?.addEventListener('click', async () => {
    const json = await ctx.store.exportJson();
    const { download } = await import('./ui');
    download('quotyy-export.json', json, 'application/json');
    toast('Account export downloaded.');
  });

  qs('[data-seed]', ctx.mount)?.addEventListener('click', async () => {
    const { seedDemoData } = await import('./demo-data');
    const id = await seedDemoData(ctx.store);
    toast('Sample request created.');
    go(`/request/${id}/compare`);
  });
}

function demoNotice(): string {
  return `<div class="notice" role="note">
      <span>
        <strong>Demo mode.</strong> Sample data, stored in this browser only. Nothing is sent
        to Puter. <a href="${BASE}app/">Leave the demo</a>
      </span>
    </div>`;
}

/* ----------------------------------------------------------- new request */

type DraftItem = { id: string; description: string; quantity: string; unit: string; specs: string };

async function renderNewRequest(ctx: Ctx) {
  let items: DraftItem[] = [{ id: 'i1', description: '', quantity: '', unit: 'piece', specs: '' }];
  let aiBusy = false;

  ctx.mount.innerHTML = `
    <div class="app-head">
      <div class="app-head__text">
        <p class="eyebrow">New</p>
        <h1>What do you need?</h1>
        <p class="lede">Write it plainly. The AI proposes a structure; you confirm it before anything is saved.</p>
      </div>
      <a class="btn btn--quiet btn--sm" href="#/">Cancel</a>
    </div>

    <form class="app-form" novalidate>
      <div class="field">
        <label class="field__label" for="need">Describe the purchase</label>
        <textarea class="textarea" id="need" name="need"
          placeholder="500 A5 brochures, 4-colour, matt lamination, delivered to Hyderabad by 28 December"></textarea>
        <p class="field__hint">One or two sentences is enough.</p>
      </div>

      <div class="app-form__row">
        <button type="button" class="btn btn--outline" data-structure>
          Structure with AI
        </button>
        <span class="micro" data-ai-status role="status"></span>
      </div>

      <fieldset class="fieldset">
        <legend>Request details</legend>
        <div class="form-grid form-grid--2">
          <div class="field">
            <label class="field__label" for="title">Title</label>
            <input class="input" id="title" name="title" required />
          </div>
          <div class="field">
            <label class="field__label" for="location">Delivery location</label>
            <input class="input" id="location" name="location" placeholder="City or address" />
          </div>
          <div class="field">
            <label class="field__label" for="requiredBy">Required by</label>
            <input class="input" id="requiredBy" name="requiredBy" type="date" />
          </div>
          <div class="field">
            <label class="field__label" for="deadline">Quote deadline</label>
            <input class="input" id="deadline" name="deadline" type="date" />
          </div>
          <div class="field">
            <label class="field__label" for="currency">Currency</label>
            <select class="select" id="currency" name="currency">
              ${['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD']
                .map(
                  (code) =>
                    `<option value="${code}"${code === ctx.settings.baseCurrency ? ' selected' : ''}>${code}</option>`
                )
                .join('')}
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset class="fieldset">
        <legend>Line items</legend>
        <div data-items class="item-editor"></div>
        <button type="button" class="btn btn--quiet btn--sm" data-add-item>Add an item</button>
      </fieldset>

      <p class="field__error" data-error hidden></p>

      <div class="app-form__row">
        <button type="submit" class="btn btn--primary">Create request</button>
        <a class="btn btn--outline" href="#/">Cancel</a>
      </div>
    </form>
  `;

  const itemsHost = qs<HTMLElement>('[data-items]', ctx.mount)!;

  const drawItems = () => {
    itemsHost.innerHTML = items
      .map(
        (item, index) => `
        <div class="item-row" data-item="${esc(item.id)}">
          <div class="field">
            <label class="field__label" for="desc-${esc(item.id)}">Description ${index + 1}</label>
            <input class="input" id="desc-${esc(item.id)}" data-field="description"
              value="${esc(item.description)}" placeholder="A5 4-page brochure, 4-colour, matt lamination" />
          </div>
          <div class="item-row__nums">
            <div class="field">
              <label class="field__label" for="qty-${esc(item.id)}">Quantity</label>
              <input class="input" id="qty-${esc(item.id)}" data-field="quantity" inputmode="decimal"
                value="${esc(item.quantity)}" />
            </div>
            <div class="field">
              <label class="field__label" for="unit-${esc(item.id)}">Unit</label>
              <input class="input" id="unit-${esc(item.id)}" data-field="unit" value="${esc(item.unit)}" />
            </div>
          </div>
          <button type="button" class="btn btn--quiet btn--sm" data-remove="${esc(item.id)}"
            ${items.length === 1 ? 'disabled' : ''}>Remove</button>
        </div>`
      )
      .join('');
  };

  drawItems();

  itemsHost.addEventListener('input', (event) => {
    const target = event.target as HTMLInputElement;
    const row = target.closest<HTMLElement>('[data-item]');
    const field = target.dataset.field;
    if (!row || !field) return;
    const item = items.find((candidate) => candidate.id === row.dataset.item);
    if (item) item[field as keyof DraftItem] = target.value;
  });

  itemsHost.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-remove]');
    if (!button) return;
    items = items.filter((item) => item.id !== button.dataset.remove);
    drawItems();
  });

  qs('[data-add-item]', ctx.mount)?.addEventListener('click', () => {
    items.push({
      id: `i${Date.now().toString(36)}`,
      description: '',
      quantity: '',
      unit: 'piece',
      specs: '',
    });
    drawItems();
  });

  const status = qs<HTMLElement>('[data-ai-status]', ctx.mount)!;

  qs('[data-structure]', ctx.mount)?.addEventListener('click', async () => {
    const need = qs<HTMLTextAreaElement>('#need', ctx.mount)!.value.trim();
    if (need.length < 8) {
      status.textContent = 'Write a sentence first.';
      return;
    }
    if (aiBusy) return;
    aiBusy = true;
    status.textContent =
      ctx.providers.kind === 'mock'
        ? 'Structuring (demo)…'
        : `Structuring with ${AI_CONFIG.intakeModel}…`;

    try {
      const reply = await ctx.providers.ai.chat(
        [
          { role: 'system', content: INTAKE_SYSTEM_PROMPT },
          { role: 'user', content: need },
        ],
        { model: AI_CONFIG.intakeModel, temperature: 0 }
      );

      const json = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
      const titleInput = qs<HTMLInputElement>('#title', ctx.mount)!;
      if (!titleInput.value && json.title) titleInput.value = json.title;

      const locationInput = qs<HTMLInputElement>('#location', ctx.mount)!;
      if (!locationInput.value && json.delivery_location) {
        locationInput.value = json.delivery_location;
      }
      if (json.required_by) {
        const requiredBy = qs<HTMLInputElement>('#requiredBy', ctx.mount)!;
        if (!requiredBy.value) requiredBy.value = json.required_by;
      }

      if (Array.isArray(json.items) && json.items.length > 0) {
        items = json.items.map(
          (item: { description?: string; quantity?: number; unit?: string; specs?: string }, index: number) => ({
            id: `ai${index}${Date.now().toString(36)}`,
            description: item.description ?? '',
            quantity: item.quantity !== null && item.quantity !== undefined ? String(item.quantity) : '',
            unit: item.unit ?? 'piece',
            specs: item.specs ?? '',
          })
        );
        drawItems();
      }

      const questions: string[] = Array.isArray(json.questions) ? json.questions : [];
      status.textContent =
        questions.length > 0
          ? `Structured. Check the items, and note: ${questions.join(' ')}`
          : 'Structured. Check the items before saving.';
    } catch (error) {
      status.textContent =
        error instanceof SyntaxError
          ? 'The reply was not valid JSON. Fill the items in by hand.'
          : error instanceof Error
            ? error.message
            : 'Structuring failed.';
    } finally {
      aiBusy = false;
    }
  });

  const form = qs<HTMLFormElement>('.app-form', ctx.mount)!;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const error = qs<HTMLElement>('[data-error]', ctx.mount)!;
    error.hidden = true;

    const title = qs<HTMLInputElement>('#title', ctx.mount)!.value.trim();
    const valid = items.filter((item) => item.description.trim().length > 0);

    if (!title) {
      error.textContent = 'Give the request a title.';
      error.hidden = false;
      return;
    }
    if (valid.length === 0) {
      error.textContent = 'Add at least one line item with a description.';
      error.hidden = false;
      return;
    }

    const request = await ctx.store.createRequest({
      title,
      description: qs<HTMLTextAreaElement>('#need', ctx.mount)!.value.trim(),
      items: valid.map((item, index) => ({
        id: `it_${index}_${Date.now().toString(36)}`,
        description: item.description.trim(),
        quantity: item.quantity ? Number(item.quantity) : null,
        unit: item.unit || 'piece',
        specs: item.specs || null,
      })),
      deliveryLocation: qs<HTMLInputElement>('#location', ctx.mount)!.value.trim() || null,
      requiredBy: qs<HTMLInputElement>('#requiredBy', ctx.mount)!.value || null,
      quoteDeadline: qs<HTMLInputElement>('#deadline', ctx.mount)!.value || null,
      currency: qs<HTMLSelectElement>('#currency', ctx.mount)!.value,
    });

    toast('Request created.');
    go(`/request/${request.id}`);
  });
}

/* -------------------------------------------------------------- the router */

async function route(ctx: Ctx) {
  const hash = window.location.hash.replace(/^#/, '') || '/';

  try {
    if (hash === '/' || hash === '') {
      await renderDashboard(ctx);
      return;
    }
    if (hash === '/new') {
      await renderNewRequest(ctx);
      return;
    }
    if (hash === '/vendors') {
      await renderVendors(ctx);
      return;
    }
    if (hash === '/settings') {
      await renderSettings(ctx);
      return;
    }

    const compare = hash.match(/^\/request\/([^/]+)\/compare$/);
    if (compare) {
      await renderCompare(ctx, compare[1]);
      return;
    }

    const detail = hash.match(/^\/request\/([^/]+)$/);
    if (detail) {
      await renderRequest(ctx, detail[1]);
      return;
    }
  } catch (error) {
    // A view failed: say so and offer a way out rather than a blank screen.
    renderFailure(error, 'A screen failed to load');
    return;
  }

  ctx.mount.innerHTML = `<div class="empty-state">
      <h1>Page not found</h1>
      <p class="lede">That route does not exist in the app.</p>
      <a class="btn btn--primary" href="#/">Back to the dashboard</a>
    </div>`;
}

async function boot(options?: { keepRoute?: boolean }) {
  if (!app) return;

  try {
    await start(options);
  } catch (error) {
    // Never leave the skeleton on screen: sign-in, the SDK or storage failed.
    renderFailure(error, 'Sign-in or storage did not respond');
  }
}

async function start(options?: { keepRoute?: boolean }) {
  providers = createProviders();
  const store = new Store(providers.db);
  const current = providers;

  if (!(await current.auth.isSignedIn())) {
    // Demo mode signs itself in; everything else shows the gate.
    if (current.kind === 'mock') {
      await current.auth.signIn();
    } else {
      renderGate(current);
      return;
    }
  }

  const mount = app;
  if (!mount) return;

  clear(mount);
  mount.innerHTML = `<div class="app-loading"><div class="skeleton" style="height:2rem;width:12rem"></div>
    <div class="skeleton" style="height:1rem;width:24rem"></div>
    <div class="skeleton" style="height:12rem;width:100%"></div></div>`;

  const settings = await store.settings();

  const ctx: Ctx = {
    store,
    providers: current,
    settings: { ...settings, weights: { ...DEFAULT_WEIGHTS, ...settings.weights } },
    mount,
    go,
    async reload() {
      await route(ctx);
    },
  };

  if (!options?.keepRoute && !window.location.hash) {
    window.location.hash = '/';
  }

  const render = () => {
    void route(ctx);
    const main = document.getElementById('main-content');
    main?.focus({ preventScroll: true });
  };

  routeHandler = render;
  window.addEventListener('hashchange', render);
  // Back/forward with a router can surface as popstate without a hashchange.
  window.addEventListener('popstate', render);

  await route(ctx);
}

void boot();

/* Keep the modules referenced so bundlers include them for the router. */
export { renderRequest, renderCompare };
