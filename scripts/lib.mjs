// Small helpers shared by the build: escaping, icons, images, links, phones.
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
export const site = read('content/site.json');
export const images = read('content/images.json');
export const shared = Object.fromEntries(
  fs.readdirSync(path.join(ROOT, 'content/shared')).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), read('content/shared/' + f)])
);

export const PREVIEW = process.env.PREVIEW === '1';
export const BASE = (process.env.BASE_PATH || '').replace(/\/$/, ''); // "/repo-name" on GitHub Pages, empty on the real domain

export const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const url = (p) => (/^(https?:|tel:|mailto:|#)/.test(p) ? p : BASE + p);
export const abs = (p) => site.url + p;

const svgs = {};
export function icon(name, cls = '') {
  svgs[name] ??= fs.readFileSync(path.join(ROOT, `src/icons/${name}.svg`), 'utf8').replace(/<!--.*?-->/gs, '').replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '').replace(/\s+/g, ' ').trim();
  return `<svg class="icon${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${svgs[name]}</svg>`;
}

export function phone(key) {
  const p = site.phones[key || site.defaultPhone];
  if (!p) throw new Error(`Unknown phone "${key}". Add it under "phones" in content/site.json`);
  return p;
}

/** Responsive <picture>. `key` is an entry of content/images.json (made by `npm run images`). */
export function img(key, { sizes = '100vw', eager = false, alt, cls = '' } = {}) {
  const im = images[key];
  if (!im) throw new Error(`Unknown image "${key}". Put the file in images-src/ and run: npm run images`);
  const text = alt ?? im.alt;
  if (!text) throw new Error(`Image "${key}" has no alt text (content/images.json)`);
  const set = (ext) => im.widths.map((w) => `${url(`/img/${key}-${w}.${ext}`)} ${w}w`).join(', ');
  const mid = im.widths.find((w) => w >= 800) ?? im.widths.at(-1);
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><img src="${url(`/img/${key}-${mid}.webp`)}" srcset="${set('webp')}" sizes="${sizes}" width="${im.w}" height="${im.h}" alt="${esc(text)}"${cls ? ` class="${cls}"` : ''}${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></picture>`;
}
