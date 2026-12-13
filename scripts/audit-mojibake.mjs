/**
 * Mojibake check (PRD 22.4 step 4, FR-9.13).
 *
 * UTF-8 text read as Windows-1252 turns curly quotes and arrows into two- and
 * three-byte garbage. That is never intentional, so the build fails when it
 * appears in source or in the built output.
 */
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const TARGETS = ['src', 'public', 'scripts', 'dist'];
const EXTENSIONS = new Set([
  '.astro',
  '.html',
  '.css',
  '.js',
  '.mjs',
  '.ts',
  '.tsx',
  '.json',
  '.md',
  '.mdx',
  '.txt',
  '.xml',
  '.svg',
  '.webmanifest',
]);

// Built from code points so this file never matches itself.
const PATTERNS = [
  { name: 'UTF-8 read as Windows-1252', regex: /[\u00e2][\u20ac\u2020\u2022\u2014]/ },
  { name: 'stray replacement character', regex: /\uFFFD/ },
];

const SKIP_DIRS = new Set(['node_modules', '.git', '.astro', 'pagefind', '_astro']);

const problems = [];

async function scan(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      await scan(full);
      continue;
    }
    if (!EXTENSIONS.has(path.extname(entry.name))) continue;

    const text = await readFile(full, 'utf8').catch(() => null);
    if (text === null) continue;

    for (const pattern of PATTERNS) {
      const match = text.match(pattern.regex);
      if (match) {
        const index = text.indexOf(match[0]);
        const line = text.slice(0, index).split('\n').length;
        problems.push(
          `${path.relative(ROOT, full)}:${line} contains ${pattern.name} ("${match[0]}")`
        );
      }
    }
  }
}

async function main() {
  for (const target of TARGETS) {
    await scan(path.join(ROOT, target));
  }

  if (problems.length === 0) {
    console.log('audit-mojibake: OK — no mojibake sequences found.');
    return;
  }

  for (const problem of problems) console.error(`  FAIL  ${problem}`);
  console.error(`\naudit-mojibake: ${problems.length} problem(s). Fix at the source.`);
  process.exit(1);
}

main().catch((error) => {
  console.error('audit-mojibake crashed:', error);
  process.exit(1);
});
