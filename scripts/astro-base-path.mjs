/**
 * Prefix root-relative URLs with the deployment base path.
 *
 * The site is published from a project repository, so GitHub Pages serves it
 * under the account's user-site custom domain (`https://f9xr.org/quotyy/`).
 * Astro rewrites the URLs it generates when `base` is set, but hand-written
 * `href="/features"` and `src="/favicon.ico"` stay root-relative and would
 * escape to `https://f9xr.org/features` (404). This integration rewrites those
 * attributes once, after the HTML is generated, so links cannot drift when a
 * page is added.
 *
 * Set `PUBLIC_BASE_PATH=/` (and `PUBLIC_SITE_URL=https://quotyy.f9xr.org`) to
 * deploy on a dedicated subdomain instead; then this pass is a no-op.
 */

import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ATTR = /(?<![\w-])(href|src|poster|action)="(\/(?!\/)[^"]*)"/g;
const SRCSET = /(?<![\w-])srcset="([^"]+)"/g;

function prefixUrl(url, prefix) {
  if (!url.startsWith('/') || url.startsWith('//')) return url;
  if (url === prefix || url.startsWith(`${prefix}/`)) return url;
  return `${prefix}${url}`;
}

function rewriteSrcset(value, prefix) {
  return value
    .split(',')
    .map((candidate) => candidate.replace(/^\s*(\S+)/, (match, url) => match.replace(url, prefixUrl(url, prefix))))
    .join(',');
}

async function htmlFiles(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await htmlFiles(full, out);
    } else if (entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

export default function basePath(base) {
  const prefix = base.replace(/\/$/, '');

  return {
    name: 'quotyy:base-path',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        if (!prefix) return;

        const root = fileURLToPath(dir);
        const files = await htmlFiles(root);
        let changed = 0;

        for (const file of files) {
          const html = await readFile(file, 'utf8');
          const rewritten = html
            .replace(ATTR, (match, attr, url) => {
              const next = prefixUrl(url, prefix);
              return next === url ? match : `${attr}="${next}"`;
            })
            .replace(SRCSET, (match, value) => {
              const next = rewriteSrcset(value, prefix);
              return next === value ? match : `srcset="${next}"`;
            });

          if (rewritten !== html) {
            await writeFile(file, rewritten);
            changed += 1;
          }
        }

        logger.info(`Prefixed root-relative URLs with ${prefix}/ in ${changed} HTML files.`);
      },
    },
  };
}
