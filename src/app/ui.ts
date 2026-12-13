/** Small DOM and formatting helpers shared by the app views. */

export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function clear(node: Element | null): void {
  if (node) node.replaceChildren();
}

export function qs<T extends Element>(selector: string, root: ParentNode = document): T | null {
  return root.querySelector<T>(selector);
}

export function qsa<T extends Element>(selector: string, root: ParentNode = document): T[] {
  return Array.from(root.querySelectorAll<T>(selector));
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value.length <= 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function download(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

let toastTimer: number | undefined;

/** Non-blocking status message in the live region. */
export function toast(message: string, tone: 'info' | 'error' = 'info'): void {
  let region = document.getElementById('app-toast');
  if (!region) {
    region = document.createElement('div');
    region.id = 'app-toast';
    region.className = 'app-toast';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    document.body.append(region);
  }
  region.textContent = message;
  region.dataset.tone = tone;
  region.dataset.visible = 'true';
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    region.dataset.visible = 'false';
  }, 6000);
}

export function csvEscape(value: unknown): string {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function statusBadge(status: string): string {
  const map: Record<string, string> = {
    draft: 'Draft',
    collecting: 'Collecting',
    compared: 'Compared',
    decided: 'Decided',
    closed: 'Closed',
    sent: 'Sent',
    waiting: 'Waiting',
    received: 'Received',
    'needs-review': 'Needs review',
    confirmed: 'Confirmed',
    declined: 'Declined',
    expired: 'Expired',
  };
  return `<span class="badge">${esc(map[status] ?? status)}</span>`;
}
