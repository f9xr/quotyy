/**
 * PDF to text in the browser (PRD 34.5 step 2).
 *
 * pdf.js is imported lazily so it is only fetched when someone actually opens a
 * PDF on an app route. The worker file is copied into public/ at build time.
 */
export async function pdfToText(file: File, maxPages = 20): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = `${import.meta.env.BASE_URL ?? '/'}pdf.worker.min.mjs`;

  const buffer = await file.arrayBuffer();
  const document = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;

  const pages: string[] = [];
  const count = Math.min(document.numPages, maxPages);

  for (let pageNumber = 1; pageNumber <= count; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    pages.push(`--- page ${pageNumber} ---\n${text}`);
  }

  await document.destroy();
  return pages.join('\n\n');
}

/** Read any supported upload as plain text. */
export async function fileToText(file: File): Promise<string> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    return pdfToText(file);
  }

  if (
    name.endsWith('.txt') ||
    name.endsWith('.csv') ||
    name.endsWith('.md') ||
    name.endsWith('.tsv') ||
    file.type.startsWith('text/')
  ) {
    return file.text();
  }

  throw new Error(
    'That file type cannot be read directly yet. Paste the quote text, or upload a PDF, TXT or CSV file.'
  );
}
