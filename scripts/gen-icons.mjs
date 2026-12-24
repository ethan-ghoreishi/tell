// Rasterise icon.svg into the PNG sizes the PWA manifest and iOS need (uses the `sharp` dev dependency).
// Run with: npm run icons, or for Tell 8: npm run icons -- decide/public
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const dir = process.argv[2] ?? 'public';
const pub = (name) => fileURLToPath(new URL(`../${dir}/${name}`, import.meta.url));
const svg = readFileSync(pub('icon.svg'));

for (const [size, name] of [
  [192, 'pwa-192.png'],
  [512, 'pwa-512.png'],
  [512, 'maskable-512.png'],
  [180, 'apple-touch-icon.png'],
]) {
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(pub(name));
  console.log('wrote', name, `${size}x${size}`);
}
