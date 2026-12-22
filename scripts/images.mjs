// npm run images  →  turns every picture in images-src/ into small AVIF + WebP files in static/img/.
// Only new or changed pictures are processed. Files starting with "_" (logos, favicon) are skipped.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'images-src'), OUT = path.join(ROOT, 'static/img'), LIST = path.join(ROOT, 'content/images.json');
const WIDTHS = [400, 600, 800, 1200];
fs.mkdirSync(OUT, { recursive: true });
const list = JSON.parse(fs.readFileSync(LIST, 'utf8'));
const missingAlt = [];

const queue = fs.readdirSync(SRC).filter((f) => /\.(png|jpe?g|webp|avif)$/i.test(f) && !f.startsWith('_')).sort();
const one = async (file) => {
  const key = path.parse(file).name, src = path.join(SRC, file);
  if (!/^[a-z0-9-]+$/.test(key)) throw new Error(`Rename "${file}": use only small letters, numbers and dashes`);
  const { width, height } = await sharp(src).metadata();
  const widths = [...new Set(WIDTHS.map((w) => Math.min(w, width)))];
  list[key] = { alt: list[key]?.alt || '', w: width, h: height, widths };
  if (!list[key].alt) missingAlt.push(key);
  const done = path.join(OUT, `${key}-${widths.at(-1)}.webp`);
  if (fs.existsSync(done) && fs.statSync(done).mtimeMs > fs.statSync(src).mtimeMs) return;
  await Promise.all(widths.flatMap((w) => [
    sharp(src).resize(w).avif({ quality: 50, effort: 4 }).toFile(path.join(OUT, `${key}-${w}.avif`)),
    sharp(src).resize(w).webp({ quality: 74 }).toFile(path.join(OUT, `${key}-${w}.webp`))
  ]));
  console.log('made', key, widths.join('/'));
};
// a few pictures at a time: quick, without freezing the computer
const workers = Math.max(2, Math.min(4, os.availableParallelism() >> 1));
sharp.concurrency(1);
await Promise.all(Array.from({ length: workers }, async () => { while (queue.length) await one(queue.shift()); }));

fs.writeFileSync(LIST, JSON.stringify(Object.fromEntries(Object.entries(list).sort(([a], [b]) => a.localeCompare(b))), null, 2) + '\n');
if (missingAlt.length) console.warn('\nWrite the alt text in content/images.json for:', missingAlt.join(', '));
