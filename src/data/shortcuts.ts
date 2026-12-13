/**
 * Keyboard shortcut registry (PRD 26).
 *
 * One config file drives both the behaviour (src/scripts/shortcuts.ts) and the
 * help dialog, so the help can never drift from what the keys actually do.
 * Every shortcut also has a normal clickable equivalent in the UI.
 */

export type ShortcutAction =
  | { type: 'open-search' }
  | { type: 'open-help' }
  | { type: 'navigate'; href: string }
  | { type: 'toggle-theme' }
  | { type: 'close' }
  | { type: 'scroll'; to: 'top' | 'bottom' }
  | { type: 'series'; direction: 'prev' | 'next' };

export type Shortcut = {
  id: string;
  /** Human label shown in the help dialog. */
  label: string;
  /** Key caps as displayed, e.g. ['G', 'H'] or ['Ctrl', 'K']. */
  keys: string[];
  /** Lowercase key tokens used for matching ('g' then 'h' = sequence). */
  tokens: string[];
  /** True when the shortcut is a two-key sequence (G then H). */
  sequence?: boolean;
  action: ShortcutAction;
  group: 'Navigation' | 'Search and dialogs' | 'Display';
};

export const shortcuts: Shortcut[] = [
  {
    id: 'search',
    label: 'Open search',
    keys: ['/', 'Ctrl', 'K'],
    tokens: ['/', 'k'],
    action: { type: 'open-search' },
    group: 'Search and dialogs',
  },
  {
    id: 'help',
    label: 'Show this shortcuts dialog',
    keys: ['?'],
    tokens: ['?'],
    action: { type: 'open-help' },
    group: 'Search and dialogs',
  },
  {
    id: 'go-home',
    label: 'Go to Home',
    keys: ['G', 'H'],
    tokens: ['g', 'h'],
    sequence: true,
    action: { type: 'navigate', href: '/' },
    group: 'Navigation',
  },
  {
    id: 'go-features',
    label: 'Go to Features',
    keys: ['G', 'F'],
    tokens: ['g', 'f'],
    sequence: true,
    action: { type: 'navigate', href: '/features' },
    group: 'Navigation',
  },
  {
    id: 'go-pricing',
    label: 'Go to Pricing',
    keys: ['G', 'P'],
    tokens: ['g', 'p'],
    sequence: true,
    action: { type: 'navigate', href: '/pricing' },
    group: 'Navigation',
  },
  {
    id: 'go-blog',
    label: 'Go to Blog',
    keys: ['G', 'B'],
    tokens: ['g', 'b'],
    sequence: true,
    action: { type: 'navigate', href: '/blog' },
    group: 'Navigation',
  },
  {
    id: 'go-contact',
    label: 'Go to Contact',
    keys: ['G', 'C'],
    tokens: ['g', 'c'],
    sequence: true,
    action: { type: 'navigate', href: '/company/contact' },
    group: 'Navigation',
  },
  {
    id: 'theme',
    label: 'Toggle light or dark theme',
    keys: ['T'],
    tokens: ['t'],
    action: { type: 'toggle-theme' },
    group: 'Display',
  },
  {
    id: 'escape',
    label: 'Close any dialog or dropdown',
    keys: ['Esc'],
    tokens: ['escape'],
    action: { type: 'close' },
    group: 'Search and dialogs',
  },
  {
    id: 'scroll',
    label: 'Scroll to top or bottom',
    keys: ['Home', 'End'],
    tokens: ['home', 'end'],
    action: { type: 'scroll', to: 'top' },
    group: 'Navigation',
  },
  {
    id: 'series',
    label: 'Previous or next page in a series',
    keys: ['[', ']'],
    tokens: ['[', ']'],
    action: { type: 'series', direction: 'prev' },
    group: 'Navigation',
  },
];

/** Grouped for the help dialog. */
export function groupedShortcuts(): { group: string; items: Shortcut[] }[] {
  const order: Shortcut['group'][] = ['Search and dialogs', 'Navigation', 'Display'];
  return order
    .map((group) => ({ group, items: shortcuts.filter((s) => s.group === group) }))
    .filter((g) => g.items.length > 0);
}
