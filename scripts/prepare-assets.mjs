// Remove ancillary metadata without re-encoding pixels or changing image quality.
import { readFile, writeFile } from 'node:fs/promises';

for (const filename of ['logo.png', 'screenshot.png']) {
  const url = new URL(`../${filename}`, import.meta.url);
  const bytes = await readFile(url);
  const chunks = [bytes.subarray(0, 8)];
  let removed = 0;
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const size = bytes.readUInt32BE(offset);
    const end = offset + size + 12;
    if (end > bytes.length) throw new Error(`Invalid PNG: ${filename}`);
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    if (['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'].includes(type)) removed += 1;
    else chunks.push(bytes.subarray(offset, end));
    offset = end;
  }
  if (offset !== bytes.length) throw new Error(`Invalid PNG trailer: ${filename}`);
  if (removed) await writeFile(url, Buffer.concat(chunks));
  console.log(`${filename}: ${removed} metadata chunks removed; image pixels unchanged.`);
}

const jpegUrl = new URL('../mobilescreenshot.jpg', import.meta.url);
const jpeg = await readFile(jpegUrl);
if (jpeg.readUInt16BE(0) !== 0xffd8) throw new Error('Invalid JPEG signature');
const segments = [jpeg.subarray(0, 2)];
let cursor = 2;
let removed = 0;
while (cursor < jpeg.length) {
  const start = cursor;
  if (jpeg[cursor++] !== 255) throw new Error('Invalid JPEG segment');
  let marker = jpeg[cursor++];
  while (marker === 255) marker = jpeg[cursor++];
  if (marker === 218 || marker === 217) {
    segments.push(jpeg.subarray(start));
    break;
  }
  if (marker === 1 || (marker >= 208 && marker <= 215)) {
    segments.push(jpeg.subarray(start, cursor));
    continue;
  }
  const size = jpeg.readUInt16BE(cursor);
  const end = cursor + size;
  if (size < 2 || end > jpeg.length) throw new Error('Invalid JPEG length');
  if ([225, 237, 254].includes(marker)) removed += 1;
  else segments.push(jpeg.subarray(start, end));
  cursor = end;
}
if (removed) await writeFile(jpegUrl, Buffer.concat(segments));
console.log(`mobilescreenshot.jpg: ${removed} metadata segments removed; image pixels unchanged.`);
