import { copyFile, mkdir, readdir } from 'node:fs/promises';
import sharp from 'sharp';

// Paths keep the mark independent of fonts installed on the build host.
const mark = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="104" height="42">
  <rect x="1" y="1" width="90" height="28" rx="7" fill="#080a0c" fill-opacity=".58"/>
  <path d="M14 10h10m-5 0v10m11-10v10m7-10v10h8m6-10h9L51 20h9"
    fill="none" stroke="white" stroke-width="2" stroke-linecap="square"/>
  <circle cx="72" cy="15" r="5.5" fill="none" stroke="white" stroke-width="2"/>
</svg>`);

// Explicit allowlist: never copy standalone projects or original photographs to dist.
await mkdir('dist/previews', { recursive: true });
for (const file of ['_headers', 'favicon.ico', 'favicon.svg'])
  await copyFile('public/' + file, 'dist/' + file);

for (const file of await readdir('public/previews')) {
  if (!/^[\w-]+\.jpg$/.test(file)) throw Error('Unexpected preview: ' + file);
  await sharp('public/previews/' + file)
    .resize({ width: 800, withoutEnlargement: true })
    .composite([{ input: mark, gravity: 'southeast' }])
    .jpeg({ quality: 82, progressive: true })
    .toFile('dist/previews/' + file);
}
