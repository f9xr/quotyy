/**
 * App chrome shared by every screen: the section tabs and the page header.
 *
 * Kept in one place so the app stops feeling like a series of one-off pages:
 * every view opens with the same tab row, so the four sections are always one
 * click apart (PRD 11.2).
 */

export type AppSection = 'requests' | 'vendors' | 'settings';

const TABS: { section: AppSection; label: string; href: string }[] = [
  { section: 'requests', label: 'Requests', href: '#/' },
  { section: 'vendors', label: 'Vendors', href: '#/vendors' },
  { section: 'settings', label: 'Settings', href: '#/settings' },
];

export function appTabs(active: AppSection): string {
  return `
    <nav class="app-tabs" aria-label="App sections">
      ${TABS.map(
        (tab) => `
        <a class="app-tab${tab.section === active ? ' app-tab--active' : ''}"
           href="${tab.href}"
           ${tab.section === active ? 'aria-current="page"' : ''}>
          ${tab.label}
        </a>`
      ).join('')}
    </nav>
  `;
}

/** Eyebrow + title + lede, with an optional actions slot on the right. */
export function appHeader(options: {
  eyebrow?: string;
  title: string;
  lede?: string;
  actions?: string;
  section: AppSection;
}): string {
  return `
    ${appTabs(options.section)}
    <div class="app-head">
      <div class="app-head__text">
        ${options.eyebrow ? `<p class="eyebrow">${options.eyebrow}</p>` : ''}
        <h1>${options.title}</h1>
        ${options.lede ? `<p class="lede">${options.lede}</p>` : ''}
      </div>
      ${options.actions ? `<div class="app-head__actions">${options.actions}</div>` : ''}
    </div>
  `;
}
