// Renders the SVG logo to assets/logo.png for @capacitor/assets.
import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';

await mkdir('assets', { recursive: true });
const svg = await readFile('public/icon.svg');
const logo = await sharp(svg, { density: 300 }).resize(820, 820).png().toBuffer();
for (const name of ['logo.png', 'logo-dark.png']) {
  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: logo, gravity: 'centre' }])
    .png()
    .toFile('assets/' + name);
}
console.log('icons ready');
