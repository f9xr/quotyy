/**
 * pdf.js runs its parser in a web worker. GitHub Pages cannot serve it from
 * node_modules, so the worker is copied into public/ at build time.
 */
import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const srcRoot = path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'build');
const outDir = path.join(process.cwd(), 'public');

async function main() {
  await mkdir(outDir, { recursive: true });
  await copyFile(
    path.join(srcRoot, 'pdf.worker.min.mjs'),
    path.join(outDir, 'pdf.worker.min.mjs')
  );
  console.log('[pdf] worker copied to public/pdf.worker.min.mjs');
}

main().catch((error) => {
  console.error('[pdf] failed:', error);
  process.exit(1);
});
