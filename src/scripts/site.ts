/**
 * Site behaviour: navbar dropdowns, mobile drawer, footer reveal, theme toggle,
 * search palette, shortcuts dialog and the keyboard shortcuts themselves.
 *
 * PRD 27.2.5: with Astro's ClientRouter, scripts must re-initialise on
 * `astro:page-load` instead of `DOMContentLoaded`. Everything here is set up
 * once and driven by delegated events, so persisted chrome never doubles up.
 */

const THEME_KEY = 'quotyy:theme';

/** Deployment base path with a trailing slash, e.g. "/quotyy/" (Astro injects this). */
const BASE = import.meta.env.BASE_URL ?? '/';

/** Turn a site path such as "/features" into a deployable URL. */
function siteUrl(pathname: string): string {
  return `${BASE}${pathname.replace(/^\//, '')}`;
}

type Shortcut = {
  id: string;
  label: string;
  keys: string[];
  tokens: string[];
  sequence?: boolean;
  action: { type: string; href?: string; to?: string; direction?: string };
  group: string;
};

/* ------------------------------------------------------------------ theme */

function preferredTheme(): 'light' | 'dark' {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.dataset.theme = theme;
  for (const btn of document.querySelectorAll<HTMLElement>('[data-theme-toggle]')) {
    btn.setAttribute('aria-pressed', String(theme === 'light'));
    const label = theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  }
}

function toggleTheme() {
  const next =
    document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
}

/* --------------------------------------------------------------- dropdowns */

function closeAllDropdowns(except?: Element | null) {
  for (const trigger of document.querySelectorAll<HTMLElement>(
    '[data-dropdown-trigger]'
  )) {
    if (except && trigger === except) continue;
    trigger.setAttribute('aria-expanded', 'false');
    const panel = document.getElementById(
      trigger.getAttribute('aria-controls') ?? ''
    );
    if (panel) panel.dataset.open = 'false';
  }
}

function openDropdown(trigger: HTMLElement, open: boolean) {
  trigger.setAttribute('aria-expanded', String(open));
  const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
  if (panel) panel.dataset.open = String(open);
}

/**
 * When hover or focus has just opened a dropdown, a following click should keep
 * it open rather than toggle it shut. Without this, every mouse click on the
 * trigger closes the menu the pointer just opened.
 */
let openedByPointerOrFocusAt = 0;

/* ---------------------------------------------------------------- toolbar */

function bindDelegatedEvents() {
  if ((window as unknown as { __quotyyBound?: boolean }).__quotyyBound) return;
  (window as unknown as { __quotyyBound?: boolean }).__quotyyBound = true;

  // Hover + focus open the desktop dropdowns (PRD 24.1).
  document.addEventListener('pointerover', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const trigger = target?.closest<HTMLElement>('[data-dropdown-trigger]');
    if (trigger && !trigger.closest('.mobile-nav')) {
      closeAllDropdowns(trigger);
      openDropdown(trigger, true);
      openedByPointerOrFocusAt = Date.now();
      return;
    }
    if (!target?.closest('[data-dropdown-panel]')) {
      const insideNav = target?.closest('.nav__item');
      if (!insideNav) closeAllDropdowns();
    }
  });

  document.addEventListener('focusin', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const trigger = target?.closest<HTMLElement>('[data-dropdown-trigger]');
    if (trigger && !trigger.closest('.mobile-nav')) {
      closeAllDropdowns(trigger);
      openDropdown(trigger, true);
      openedByPointerOrFocusAt = Date.now();
    }
  });

  document.addEventListener('keydown', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const trigger = target?.closest<HTMLElement>('[data-dropdown-trigger]');

    // Arrow keys move inside an open dropdown panel.
    if (trigger && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      const panel = document.getElementById(
        trigger.getAttribute('aria-controls') ?? ''
      );
      const items = panel?.querySelectorAll<HTMLElement>('a');
      if (items && items.length > 0) {
        event.preventDefault();
        openDropdown(trigger, true);
        (event.key === 'ArrowDown' ? items[0] : items[items.length - 1]).focus();
      }
      return;
    }

    if (
      (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
      target?.closest('[data-dropdown-panel]')
    ) {
      const items = Array.from(
        target.closest('[data-dropdown-panel]')!.querySelectorAll<HTMLElement>('a')
      );
      const index = items.indexOf(target as HTMLElement);
      if (index !== -1) {
        event.preventDefault();
        items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]
          .focus();
      }
    }
  });

  // Click outside closes the dropdowns and the mobile drawer.
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;

    const trigger = target?.closest<HTMLElement>('[data-dropdown-trigger]');
    if (trigger) {
      event.preventDefault();
      const open = trigger.getAttribute('aria-expanded') === 'true';
      // Hover or focus opened it moments ago: a click must not close it.
      if (open && Date.now() - openedByPointerOrFocusAt < 500) {
        openDropdown(trigger, true);
        return;
      }
      closeAllDropdowns();
      openDropdown(trigger, !open);
      return;
    }

    if (!target?.closest('.nav__item')) closeAllDropdowns();

    const mobileTrigger = target?.closest<HTMLElement>('[data-mobile-trigger]');
    if (mobileTrigger) {
      const open = mobileTrigger.getAttribute('aria-expanded') === 'true';
      mobileTrigger.setAttribute('aria-expanded', String(!open));
      const panel = document.getElementById(
        mobileTrigger.getAttribute('aria-controls') ?? ''
      );
      if (panel) panel.dataset.open = String(!open);
      return;
    }

    const navToggle = target?.closest<HTMLElement>('[data-nav-toggle]');
    if (navToggle) {
      const open = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!open));
      const drawer = document.getElementById('mobile-nav');
      if (drawer) drawer.hidden = open;
      document.body.style.overflow = open ? '' : 'hidden';
      return;
    }

    const themeBtn = target?.closest<HTMLElement>('[data-theme-toggle]');
    if (themeBtn) {
      toggleTheme();
      return;
    }

    const searchBtn = target?.closest<HTMLElement>('[data-open-search]');
    if (searchBtn) {
      openSearch('');
      return;
    }

    const helpBtn = target?.closest<HTMLElement>('[data-open-help]');
    if (helpBtn) {
      openHelp();
      return;
    }

    const closeBtn = target?.closest<HTMLElement>('[data-close-dialog]');
    if (closeBtn) {
      closeBtn.closest('dialog')?.close();
      return;
    }

    const backTop = target?.closest<HTMLElement>('[data-back-to-top]');
    if (backTop) {
      event.preventDefault();
      window.scrollTo({
        top: 0,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
      });
    }
  });

  // A click on any inner link closes the drawer and the dropdowns.
  document.addEventListener('click', (event) => {
    const link = (event.target instanceof Element ? event.target : null)?.closest<HTMLElement>(
      '.mobile-nav a, .nav__panel a'
    );
    if (!link) return;
    closeAllDropdowns();
    for (const trigger of document.querySelectorAll<HTMLElement>('[data-mobile-trigger]')) {
      trigger.setAttribute('aria-expanded', 'false');
      const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
      if (panel) panel.dataset.open = 'false';
    }
  });

  document.addEventListener('astro:before-swap', () => {
    closeAllDropdowns();
    document.body.style.overflow = '';
    (document.getElementById('search-dialog') as HTMLDialogElement | null)?.close();
    (document.getElementById('shortcuts-dialog') as HTMLDialogElement | null)?.close();
  });
}

/* ---------------------------------------------------------- footer reveal */

function measureFooter() {
  const footer = document.querySelector<HTMLElement>('[data-footer]');
  if (!footer) return;

  const apply = () => {
    const height = footer.offsetHeight;
    // PRD 24.3: fall back to a normal static footer when it would be taller
    // than the viewport, on small screens, or under reduced motion.
    const tooTall = height > window.innerHeight * 0.8;
    const smallScreen = window.matchMedia('(max-width: 47.99rem)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (tooTall || smallScreen || reduced) {
      document.documentElement.classList.remove('js-reveal');
      document.documentElement.style.removeProperty('--footer-h');
      return;
    }

    document.documentElement.classList.add('js-reveal');
    document.documentElement.style.setProperty('--footer-h', `${height}px`);
  };

  apply();

  if (!footerObserver) {
    footerObserver = new ResizeObserver(() => apply());
    footerObserver.observe(footer);
  }
}
let footerObserver: ResizeObserver | null = null;

/* ------------------------------------------------------------------ search */

type SearchData = {
  url: string;
  excerpt: string;
  meta?: { title?: string; image?: string };
  sub_results?: { title: string; url: string; excerpt: string }[];
};

let pagefind: {
  search: (term: string) => Promise<{ results: { data: () => Promise<SearchData> }[] }>;
} | null = null;
let pagefindTried = false;

async function loadPagefind() {
  if (pagefindTried) return pagefind;
  pagefindTried = true;
  try {
    const mod = await import(/* @vite-ignore */ `${BASE}pagefind/pagefind.js`);
    await mod.options?.({ excerptLength: 24, basePath: `${BASE}pagefind/` });
    pagefind = mod;
  } catch {
    pagefind = null;
  }
  return pagefind;
}

function groupOf(url: string): string {
  /* Pagefind reports paths from the site root; strip the deployment base. */
  const path = BASE !== '/' && url.startsWith(BASE) ? `/${url.slice(BASE.length)}` : url;
  if (path.startsWith('/blog')) return 'Blog';
  if (path.startsWith('/guides')) return 'Guides';
  if (path.startsWith('/solutions')) return 'Solutions';
  if (path.startsWith('/product')) return 'Product';
  if (path === '/faq') return 'FAQ';
  if (path.startsWith('/legal') || path.startsWith('/company')) return 'Company';
  return 'Pages';
}

/** Only <mark> survives from Pagefind excerpts; everything else is stripped. */
function safeExcerpt(html: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const cleaned = html.replace(/<(?!\/?mark\b)[^>]*>/gi, '');
  const template = document.createElement('template');
  template.innerHTML = cleaned;
  fragment.append(...Array.from(template.content.childNodes));
  return fragment;
}

async function runSearch(term: string) {
  const resultsEl = document.getElementById('search-results');
  if (!resultsEl) return;

  const trimmed = term.trim();
  resultsEl.replaceChildren();

  if (trimmed.length === 0) {
    const hint = document.createElement('p');
    hint.className = 'search__empty';
    hint.textContent = 'Type to search pages, blog posts, guides and answers.';
    resultsEl.append(hint);
    return;
  }

  const engine = await loadPagefind();
  if (!engine) {
    const fallback = document.createElement('p');
    fallback.className = 'search__empty';
    fallback.textContent =
      'Search is built at deploy time and is unavailable in local dev. Browse every page on the Sitemap instead.';
    const link = document.createElement('a');
    link.href = siteUrl('/sitemap');
    link.textContent = 'Open the sitemap';
    fallback.append(document.createElement('br'), link);
    resultsEl.append(fallback);
    return;
  }

  const search = await engine.search(trimmed);
  const data = await Promise.all(search.results.slice(0, 12).map((r) => r.data()));

  if (data.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'search__empty';
    empty.textContent = `No results for "${trimmed}".`;
    resultsEl.append(empty);
    return;
  }

  let currentGroup = '';
  data.forEach((item, index) => {
    const group = groupOf(item.url);
    if (group !== currentGroup) {
      currentGroup = group;
      const label = document.createElement('p');
      label.className = 'search__group-label';
      label.textContent = group;
      resultsEl.append(label);
    }

    const link = document.createElement('a');
    link.className = 'search__result';
    link.href = siteUrl(item.url);
    link.setAttribute('role', 'option');
    link.setAttribute('aria-selected', index === 0 ? 'true' : 'false');

    const title = document.createElement('span');
    title.className = 'search__result-title';
    title.textContent = item.meta?.title ?? item.url;

    const excerpt = document.createElement('span');
    excerpt.className = 'search__result-excerpt';
    excerpt.append(safeExcerpt(item.excerpt ?? ''));

    link.append(title, excerpt);
    resultsEl.append(link);
  });

  const recent = document.querySelector<HTMLElement>('#search-dialog [data-recent]');
  if (recent) recent.hidden = true;
}

function openSearch(initial: string) {
  const dialog = document.getElementById('search-dialog') as HTMLDialogElement | null;
  if (!dialog) return;
  if (!dialog.open) dialog.showModal();
  const input = document.getElementById('search-input') as HTMLInputElement | null;
  if (input) {
    input.value = initial;
    input.focus();
    input.select();
  }
  void runSearch(initial);
}

function openHelp() {
  const dialog = document.getElementById('shortcuts-dialog') as HTMLDialogElement | null;
  if (!dialog) return;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector<HTMLElement>('button, [href]')?.focus();
}

function bindSearch() {
  const input = document.getElementById('search-input') as HTMLInputElement | null;
  if (!input || input.dataset.bound === 'true') return;
  input.dataset.bound = 'true';
  input.addEventListener('input', () => void runSearch(input.value));

  input.addEventListener('keydown', (event) => {
    const results = Array.from(
      document.querySelectorAll<HTMLElement>('#search-results .search__result')
    );
    const selectedIndex = results.findIndex(
      (el) => el.getAttribute('aria-selected') === 'true'
    );

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (results.length === 0) return;
      event.preventDefault();
      const next =
        (selectedIndex + (event.key === 'ArrowDown' ? 1 : -1) + results.length) %
        results.length;
      results.forEach((el) => el.setAttribute('aria-selected', 'false'));
      results[next].setAttribute('aria-selected', 'true');
      results[next].scrollIntoView({ block: 'nearest' });
    }

    if (event.key === 'Enter' && results.length > 0) {
      event.preventDefault();
      (results[Math.max(selectedIndex, 0)] as HTMLAnchorElement).click();
    }
  });
}

/* -------------------------------------------------------------- shortcuts */

let shortcutConfig: Shortcut[] = [];
let pendingSequence: string | null = null;
let sequenceTimer: number | undefined;

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    el.isContentEditable === true
  );
}

function fireShortcut(shortcut: Shortcut, event?: KeyboardEvent) {
  const { action } = shortcut;
  switch (action.type) {
    case 'open-search':
      event?.preventDefault();
      openSearch('');
      break;
    case 'open-help':
      event?.preventDefault();
      openHelp();
      break;
    case 'navigate':
      if (action.href) window.location.href = siteUrl(action.href);
      break;
    case 'toggle-theme':
      toggleTheme();
      break;
    case 'close':
      document.querySelectorAll('dialog[open]').forEach((d) => (d as HTMLDialogElement).close());
      closeAllDropdowns();
      break;
    case 'scroll':
      window.scrollTo({
        top: action.to === 'bottom' ? document.body.scrollHeight : 0,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
      break;
    case 'series': {
      const link = document.querySelector<HTMLAnchorElement>(
        action.direction === 'next' ? '[data-series-next]' : '[data-series-prev]'
      );
      if (link) window.location.href = link.href;
      break;
    }
  }
}

function bindShortcuts() {
  if (document.documentElement.dataset.shortcutsBound === 'true') return;
  document.documentElement.dataset.shortcutsBound = 'true';

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.altKey) {
      // Ctrl/Cmd+K is handled explicitly below.
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch('');
      }
      return;
    }

    if (isTyping(event.target)) return;

    const key = event.key.toLowerCase();

    if ((event.ctrlKey || event.metaKey) && key === 'k') {
      event.preventDefault();
      openSearch('');
      return;
    }

    if (key === 'escape') {
      fireShortcut(shortcutConfig.find((s) => s.id === 'escape')!, event);
      return;
    }

    // Two-key sequences: G then H, etc.
    if (pendingSequence === 'g') {
      const target = shortcutConfig.find(
        (s) => s.sequence && s.tokens[0] === 'g' && s.tokens[1] === key
      );
      pendingSequence = null;
      window.clearTimeout(sequenceTimer);
      if (target) {
        event.preventDefault();
        fireShortcut(target, event);
        return;
      }
    }

    if (key === 'g') {
      pendingSequence = 'g';
      window.clearTimeout(sequenceTimer);
      sequenceTimer = window.setTimeout(() => {
        pendingSequence = null;
      }, 1200);
      return;
    }

    if (key === '?') {
      fireShortcut(shortcutConfig.find((s) => s.id === 'help')!, event);
      return;
    }

    if (key === '/') {
      fireShortcut(shortcutConfig.find((s) => s.id === 'search')!, event);
      return;
    }

    if (key === 't') {
      fireShortcut(shortcutConfig.find((s) => s.id === 'theme')!, event);
      return;
    }

    if (key === '[' || key === ']') {
      const shortcut = shortcutConfig.find((s) => s.id === 'series')!;
      fireShortcut(
        { ...shortcut, action: { ...shortcut.action, direction: key === '[' ? 'prev' : 'next' } },
        event
      );
      return;
    }

    if (key === 'home' || key === 'end') {
      event.preventDefault();
      fireShortcut(
        {
          ...shortcutConfig.find((s) => s.id === 'scroll')!,
          action: { type: 'scroll', to: key === 'home' ? 'top' : 'bottom' },
        },
        event
      );
    }
  });
}

/* -------------------------------------------------------------------- init */

async function init() {
  applyTheme(preferredTheme());
  bindDelegatedEvents();
  bindSearch();
  measureFooter();

  if (shortcutConfig.length === 0) {
    const { shortcuts } = await import('../data/shortcuts');
    shortcutConfig = shortcuts as unknown as Shortcut[];
  }
  bindShortcuts();
}

document.addEventListener('astro:page-load', () => {
  void init();
});

// Fallback for the first load without the router (and for no-JS-link cases).
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void init());
} else {
  void init();
}

export { openSearch, openHelp, toggleTheme };
