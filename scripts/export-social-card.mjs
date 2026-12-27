import { readFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = path.join(root, 'public', 'brand', 'social-card.svg');
const output = path.join(root, 'public', 'brand', 'png', 'social-card.png');
const temporary = `${output}.tmp`;

const svg = await readFile(source);
await sharp(svg, { density: 96 })
  .resize(1024, 1024, { fit: 'fill' })
  .flatten({ background: '#0B1020' })
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toFile(temporary);

const metadata = await sharp(temporary).metadata();
if (metadata.width !== 1024 || metadata.height !== 1024) {
  throw new Error(
    `Invalid social card dimensions: ${metadata.width}x${metadata.height}`,
  );
}
await rename(temporary, output);
console.log('generated public/brand/png/social-card.png (1024x1024)');
