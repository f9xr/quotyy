/**
 * Favicons, PWA icons and the touch icon, generated from the brand SVG so
 * they can never drift from the logo (PRD 23.1, FR-9.3).
 *
 * Outputs into public/:
 *   favicon.svg, favicon.ico (PNG-embedded ICO), apple-touch-icon.png,
 *   icon-192.png, icon-512.png, icon-maskable-512.png
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const PUBLIC = path.join(process.cwd(), 'public');
const MARK = path.join(PUBLIC, 'brand', 'logo-mark.svg');

/** Wrap one or more PNG buffers in an ICO container (Vista+ PNG variant). */
function buildIco(entries) {
  const count = entries.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(count, 4);

  let offset = 6 + count * 16;
  const dir = [];
  for (const { size, data } of entries) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // width
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
    entry.writeUInt8(0, 2); // palette
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // colour planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    dir.push(entry);
  }

  return Buffer.concat([header, ...dir, ...entries.map((e) => e.data)]);
}

async function main() {
  const mark = await readFile(MARK);
  const render = (size, background) => {
    let pipeline = sharp(mark).resize(size, size);
    if (background) {
      pipeline = pipeline.flatten({ background });
    }
    return pipeline.png({ compressionLevel: 9 }).toBuffer();
  };

  // favicon.svg: a slightly simplified copy that keeps the mark crisp at 16px.
  await writeFile(
    path.join(PUBLIC, 'favicon.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" rx="112" fill="#202124"/>
  <rect x="96" y="120" width="128" height="272" rx="28" fill="#70B1FF"/>
  <rect x="272" y="192" width="128" height="200" rx="28" fill="#4285F4"/>
</svg>
`,
    'utf8'
  );

  const ico = buildIco([
    { size: 16, data: await render(16) },
    { size: 32, data: await render(32) },
    { size: 48, data: await render(48) },
  ]);
  await writeFile(path.join(PUBLIC, 'favicon.ico'), ico);

  await writeFile(path.join(PUBLIC, 'apple-touch-icon.png'), await render(180));
  await writeFile(path.join(PUBLIC, 'icon-192.png'), await render(192));
  await writeFile(path.join(PUBLIC, 'icon-512.png'), await render(512));

  // Maskable: same mark, extra safe-zone padding, solid background.
  const inner = await sharp(mark).resize(320, 320).png().toBuffer();
  await writeFile(
    path.join(PUBLIC, 'icon-maskable-512.png'),
    await sharp({
      create: {
        width: 512,
        height: 512,
        channels: 4,
        background: '#202124',
      },
    })
      .composite([{ input: inner, gravity: 'center' }])
      .png({ compressionLevel: 9 })
      .toBuffer()
  );

  console.log('[icons] favicon.ico, favicon.svg, touch + PWA icons written');
}

main().catch((error) => {
  console.error('[icons] failed:', error);
  process.exit(1);
});
