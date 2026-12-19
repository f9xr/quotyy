/**
 * Vendor address book (PRD FR-3.1).
 *
 * Vendors are optional until a request exists, so this screen has to be useful
 * on its own: add, edit, tag, see how many requests each vendor is on, and start
 * a request for one of them.
 */
import type { Vendor } from '../lib/domain/types';
import type { Ctx } from './main';
import { appHeader } from './shell';
import { esc, qs, toast } from './ui';

type Draft = {
  name: string;
  email: string;
  phone: string;
  category: string;
  notes: string;
};

const EMPTY: Draft = { name: '', email: '', phone: '', category: '', notes: '' };

export async function renderVendors(ctx: Ctx) {
  const vendors = await ctx.store.vendors();
  const requests = await ctx.store.requests();

  // How many requests each vendor name appears on, for a little context.
  const usage = new Map<string, number>();
  for (const request of requests) {
    for (const vendorId of request.vendorIds) {
      usage.set(vendorId, (usage.get(vendorId) ?? 0) + 1);
    }
  }

  let editing: string | null = null;
  let draft: Draft = { ...EMPTY };

  const draw = () => {
    ctx.mount.innerHTML = `
      ${appHeader({
        eyebrow: 'Address book',
        title: 'Vendors',
        lede: 'Keep the people you buy from in one place. Adding one here makes it pickable on a request.',
        section: 'vendors',
        actions: `<button type="button" class="btn btn--primary" data-new-vendor>Add a vendor</button>`,
      })}

      ${
        vendors.length === 0
          ? `<div class="empty-state">
               <h2>No vendors yet</h2>
               <p class="lede">Add the printers, suppliers or contractors you ask for quotes.</p>
               <button type="button" class="btn btn--primary" data-new-vendor>Add the first vendor</button>
             </div>`
          : `<div class="vendor-grid">
              ${vendors
                .map(
                  (vendor) => `
                <article class="card vendor-card">
                  <div class="vendor-card__top">
                    <span class="icon-stage icon-stage--sm vendor-card__mark" aria-hidden="true">
                      ${esc(initials(vendor.name))}
                    </span>
                    <div class="vendor-card__id">
                      <h2 class="card__title card__title--sm">${esc(vendor.name)}</h2>
                      ${vendor.category ? `<span class="chip">${esc(vendor.category)}</span>` : ''}
                    </div>
                  </div>
                  <ul role="list" class="vendor-card__meta">
                    ${vendor.email ? `<li><a href="mailto:${esc(vendor.email)}">${esc(vendor.email)}</a></li>` : ''}
                    ${vendor.phone ? `<li><a href="tel:${esc(vendor.phone)}">${esc(vendor.phone)}</a></li>` : ''}
                    <li class="micro">${usage.get(vendor.id) ?? 0} request${(usage.get(vendor.id) ?? 0) === 1 ? '' : 's'}</li>
                  </ul>
                  ${vendor.notes ? `<p class="micro vendor-card__notes">${esc(vendor.notes)}</p>` : ''}
                  <div class="vendor-card__actions">
                    <button type="button" class="btn btn--quiet btn--sm" data-edit="${esc(vendor.id)}">Edit</button>
                    <button type="button" class="btn btn--quiet btn--sm" data-remove="${esc(vendor.id)}">Delete</button>
                  </div>
                </article>`
                )
                .join('')}
            </div>`
      }

      ${
        editing !== null || draft !== EMPTY
          ? `<section class="app-panel" id="vendor-form">
               <h2 class="app-panel__title">${editing ? 'Edit vendor' : 'New vendor'}</h2>
               <form class="app-form" data-vendor-form>
                 <div class="form-grid form-grid--2">
                   <div class="field">
                     <label class="field__label" for="v-name">Name</label>
                     <input class="input" id="v-name" value="${esc(draft.name)}" required />
                   </div>
                   <div class="field">
                     <label class="field__label" for="v-category">Category</label>
                     <input class="input" id="v-category" value="${esc(draft.category)}" placeholder="Printing, IT hardware…" />
                   </div>
                   <div class="field">
                     <label class="field__label" for="v-email">Email</label>
                     <input class="input" id="v-email" type="email" value="${esc(draft.email)}" />
                   </div>
                   <div class="field">
                     <label class="field__label" for="v-phone">Phone</label>
                     <input class="input" id="v-phone" value="${esc(draft.phone)}" />
                   </div>
                 </div>
                 <div class="field">
                   <label class="field__label" for="v-notes">Notes</label>
                   <textarea class="textarea" id="v-notes">${esc(draft.notes)}</textarea>
                 </div>
                 <div class="app-form__row">
                   <button type="submit" class="btn btn--primary">${editing ? 'Save vendor' : 'Add vendor'}</button>
                   <button type="button" class="btn btn--quiet" data-cancel>Cancel</button>
                 </div>
               </form>
             </section>`
          : ''
      }
    `;

    const startNew = () => {
      editing = null;
      draft = { ...EMPTY };
      draw();
      qs<HTMLElement>('#v-name', ctx.mount)?.focus();
    };

    for (const button of Array.from(ctx.mount.querySelectorAll<HTMLElement>('[data-new-vendor]'))) {
      button.addEventListener('click', startNew);
    }

    for (const button of Array.from(ctx.mount.querySelectorAll<HTMLElement>('[data-edit]'))) {
      button.addEventListener('click', () => {
        const vendor = vendors.find((item) => item.id === button.dataset.edit);
        if (!vendor) return;
        editing = vendor.id;
        draft = {
          name: vendor.name,
          email: vendor.email ?? '',
          phone: vendor.phone ?? '',
          category: vendor.category ?? '',
          notes: vendor.notes ?? '',
        };
        draw();
        qs<HTMLElement>('#v-name', ctx.mount)?.focus();
      });
    }

    for (const button of Array.from(ctx.mount.querySelectorAll<HTMLElement>('[data-remove]'))) {
      button.addEventListener('click', async () => {
        const vendor = vendors.find((item) => item.id === button.dataset.remove);
        if (!vendor) return;
        if (!window.confirm(`Delete ${vendor.name}? Requests that used it keep their quotes.`)) {
          return;
        }
        await ctx.store.deleteVendor(vendor.id);
        toast('Vendor deleted.');
        await renderVendors(ctx);
      });
    }

    qs('[data-cancel]', ctx.mount)?.addEventListener('click', () => {
      editing = null;
      draft = { ...EMPTY };
      draw();
    });

    qs<HTMLFormElement>('[data-vendor-form]', ctx.mount)?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const value = (selector: string) =>
        qs<HTMLInputElement | HTMLTextAreaElement>(selector, ctx.mount)?.value.trim() ?? '';

      const record = {
        name: value('#v-name'),
        email: value('#v-email') || null,
        phone: value('#v-phone') || null,
        category: value('#v-category') || null,
        notes: value('#v-notes') || null,
      };
      if (!record.name) return;

      if (editing) await ctx.store.updateVendor(editing, record);
      else await ctx.store.addVendor(record);

      editing = null;
      draft = { ...EMPTY };
      toast(record.name ? `${record.name} saved.` : 'Vendor saved.');
      await renderVendors(ctx);
    });
  };

  draw();
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

/** Vendors are also pickable from the request screen. */
export function vendorOptions(vendors: Vendor[], selected: string[] = []): string {
  return vendors
    .map(
      (vendor) =>
        `<option value="${esc(vendor.id)}"${selected.includes(vendor.id) ? ' selected' : ''}>${esc(vendor.name)}</option>`
    )
    .join('');
}
