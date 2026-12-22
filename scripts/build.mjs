// npm run build  →  reads content/, writes the finished site to dist/.  No dependencies.
// Environment: BASE_PATH=/repo-name and PREVIEW=1 for the GitHub Pages preview; DRAFTS=1 also builds pages marked "draft".
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, BASE, PREVIEW, abs, esc, icon, images, phone, read, shared, site, url } from './lib.mjs';
import { sections } from './sections.mjs';

const t0 = Date.now();
const DIST = path.join(ROOT, 'dist');
const CONTENT = process.env.CONTENT_DIR ? path.resolve(process.env.CONTENT_DIR) : path.join(ROOT, 'content/pages');
const errors = [], warnings = [];

/* ---------- 1. read every page file (folders starting with "_" are templates and are ignored) ---------- */
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.name.startsWith('_') ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.json') ? [path.join(d, e.name)] : []);
const pages = walk(CONTENT).map((f) => {
  try { return { ...JSON.parse(fs.readFileSync(f, 'utf8')), file: path.relative(ROOT, f) }; }
  catch (e) { throw new Error(`${f} is not valid JSON: ${e.message}`); }
}).filter((p) => !p.draft || process.env.DRAFTS === '1');
const byPath = new Map();
for (const p of pages) {
  if (byPath.has(p.path)) errors.push(`${p.file}: address ${p.path} is already used by ${byPath.get(p.path).file}`);
  byPath.set(p.path, p);
}
const childMap = new Map();
for (const p of pages) { const up = p.path.replace(/[^/]+\/$/, ''); if (p.path !== '/') childMap.set(up, [...(childMap.get(up) || []), p]); }
const ctx = { exists: (p) => byPath.has(p), children: (p) => (childMap.get(p.path) || []).map((c) => [c.label, c.path]).sort((a, b) => a[0].localeCompare(b[0])) };

/* ---------- 2. checks that protect the site while it grows ---------- */
const seen = { title: new Map(), description: new Map(), h1: new Map() };
const h1Of = (p) => { const s = p.sections[0]; return s.type === 'hero' ? [s.title, s.line, s.highlight].join(' ') : s.title; };
const strings = (v) => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [];
for (const p of pages) {
  if (!/^\/([a-z0-9-]+\/)*$|^\/404\.html$/.test(p.path || '')) errors.push(`${p.file}: bad "path" ${p.path}`);
  for (const k of ['title', 'description', 'label']) if (!p[k]) errors.push(`${p.file}: "${k}" is missing`);
  if (!['hero', 'page-hero'].includes(p.sections?.[0]?.type)) errors.push(`${p.file}: the first section must be hero or page-hero (it holds the H1)`);
  if (p.noindex) continue;
  for (const [k, v] of [['title', p.title], ['description', p.description], ['h1', h1Of(p)]]) {
    if (seen[k].has(v)) errors.push(`${p.file}: same ${k} as ${seen[k].get(v)}`);
    seen[k].set(v, p.file);
  }
  if (p.title.length > 65) warnings.push(`${p.file}: title has ${p.title.length} characters (aim for 60 or less)`);
  if (p.description.length < 70 || p.description.length > 165) warnings.push(`${p.file}: description has ${p.description.length} characters (aim for 70-160)`);
}
// Near-copy guard for location pages: place names are removed first, then the wording is compared.
const loc = pages.filter((p) => p.place);
if (loc.length > 1) {
  const index = new Map(), own = loc.map((p) => {
    const names = [p.place, p.region].filter(Boolean).map((n) => n.toLowerCase());
    let t = strings(p.sections).join(' ').replace(/<[^>]+>/g, ' ').toLowerCase();
    for (const n of names) t = t.replaceAll(n, ' ');
    const w = t.match(/[a-z']+/g) || [], set = new Set();
    for (let i = 0; i + 5 <= w.length; i++) set.add(w.slice(i, i + 5).join(' '));
    if (w.length < 300) warnings.push(`${p.file}: only ${w.length} words of its own text (thin page)`);
    return set;
  });
  own.forEach((set, i) => { for (const g of set) { const l = index.get(g); l ? l.push(i) : index.set(g, [i]); } });
  own.forEach((set, i) => {
    let shared = 0; for (const g of set) if (index.get(g).length > 1) shared++;
    const pct = Math.round((shared / Math.max(1, set.size)) * 100);
    if (pct > 60) (process.env.ALLOW_COPIES ? warnings : errors).push(`${loc[i].file}: ${pct}% of the wording is copied from other location pages. Write more local text before publishing.`);
    else if (pct > 35) warnings.push(`${loc[i].file}: ${pct}% of the wording repeats other location pages`);
  });
}

/* ---------- 3. styles and script: one small file each, name changes when the content changes ---------- */
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
const cssDir = path.join(ROOT, 'src/css');
const css = fs.readdirSync(cssDir).sort().map((f) => fs.readFileSync(path.join(cssDir, f), 'utf8')).join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/ ?([{};,]) ?/g, '$1').replace(/;}/g, '}').replace(/: /g, ':').trim();
const js = fs.readFileSync(path.join(ROOT, 'src/js/site.js'), 'utf8');
const put = (name, ext, text) => { const f = `${name}.${crypto.createHash('sha256').update(text).digest('hex').slice(0, 8)}.${ext}`; fs.writeFileSync(path.join(DIST, 'assets', f), text); return url('/assets/' + f); };
const cssUrl = put('site', 'css', css), jsUrl = put('site', 'js', js);
fs.cpSync(path.join(ROOT, 'static'), DIST, { recursive: true });

/* ---------- 4. page shell ---------- */
const crumbsOf = (p) => { const out = [['Home', '/']]; let at = '/'; for (const part of p.path.split('/').filter(Boolean)) { at += part + '/'; const x = byPath.get(at); if (x) out.push([x.label, at]); } if (out.at(-1)[1] !== p.path && p.path !== '/') out.push([p.label, p.path]); return out; };
const link = ([t, h]) => `<li><a href="${url(h)}" class="footer__col-link">${esc(t)}</a></li>`;

function header(page) {
  const p = phone(page.phone), nav = (cls) => site.nav.map(([t, h]) => `<a href="${url(h)}" class="${cls}"${h === page.path ? ' aria-current="page"' : ''}>${esc(t)}</a>`).join('');
  const info = site.topbar.map(([i, t]) => `<li>${icon(i)}<span>${esc(t)}</span></li>`).join('');
  return `<header class="header" data-header><div class="header__topbar"><div class="header__topbar-inner container"><ul class="header__topbar-list">${info}</ul><a href="tel:${p.tel}" class="header__topbar-call">${icon('phone')}<span>Need Help? Call Now:</span> <strong>${p.display}</strong></a></div></div>
<div class="header__nav"><div class="header__nav-inner container"><a href="${url('/')}" class="header__logo"><img src="${url('/img/logo.webp')}" width="329" height="128" alt="${esc(site.name)} home"></a><nav class="header__links" aria-label="Main">${nav('header__link')}</nav><div class="header__actions"><a href="tel:${p.tel}" class="header__call-pill"><span class="icon-circle icon-circle--md pulse-ring header__call-pill-icon">${icon('phone')}</span><span class="header__call-pill-text"><span class="header__call-pill-label">Call Now</span><span class="header__call-pill-number">${p.display}</span></span></a><a href="tel:${p.tel}" class="header__call-btn-mobile" aria-label="Call ${p.display}">${icon('phone')}</a><button type="button" class="header__menu-toggle" data-menu aria-expanded="false" aria-controls="menu" aria-label="Open menu">${icon('menu')}${icon('x')}</button></div></div></div>
<div class="header__drawer" id="menu" data-drawer inert><div class="header__drawer-backdrop" data-close></div><div class="header__drawer-panel"><nav class="header__drawer-nav" aria-label="Mobile">${nav('header__drawer-link')}</nav><a href="tel:${p.tel}" class="header__drawer-call">${icon('phone')}<span>Call ${p.display}</span></a><ul class="header__drawer-info">${info.replaceAll('<li>', '<li class="header__drawer-info-item">')}</ul></div></div></header>`;
}

function footer(page) {
  const p = phone(page.phone), f = site.footer, c = site.cta;
  const social = Object.entries(site.social).filter(([, u]) => u).map(([n, u]) => `<a href="${esc(u)}" class="footer__social-link" aria-label="${n}" rel="noopener">${icon(n)}</a>`).join('');
  return `<section class="emergency-cta"><div class="container container--md"><div class="emergency-cta__card"><span class="blob emergency-cta__blob--a"></span><span class="blob emergency-cta__blob--b"></span><div class="emergency-cta__inner"><div class="emergency-cta__copy-col"><span class="emergency-cta__badge">${icon('sparkles')}${esc(c.badge)}</span><h2 class="emergency-cta__title">${esc(c.title)}</h2><p class="emergency-cta__copy">${esc(c.copy)}</p></div><a href="tel:${p.tel}" class="emergency-cta__button"><span class="icon-circle icon-circle--xl pulse-ring emergency-cta__button-icon">${icon('phone')}</span><span class="emergency-cta__button-text"><span class="emergency-cta__button-label">Call now</span><span class="emergency-cta__button-number">${p.display}</span></span></a></div></div></div></section></main>
<footer class="footer"><div class="container footer__inner"><div class="footer__grid"><div class="footer__brand"><img src="${url('/img/logo-footer.webp')}" width="390" height="160" alt="${esc(site.name)}" class="footer__brand-logo" loading="lazy"><p class="footer__brand-tag">${esc(f.tag)}</p><p class="footer__desc">${esc(f.copy)}</p><a href="tel:${p.tel}" class="footer__call">${icon('phone')}<span>${p.display}</span></a></div>
<div><h2 class="footer__col-title">Services</h2><ul class="footer__col-list">${f.services.map(link).join('')}</ul></div><div><h2 class="footer__col-title">Company</h2><ul class="footer__col-list">${f.company.map(link).join('')}</ul></div><div><h2 class="footer__col-title">Contact</h2><ul class="footer__col-list">${link(['Contact Us', '/contact-us/'])}<li><a href="tel:${p.tel}" class="footer__col-link">${p.display}</a></li><li><a href="mailto:${site.email}" class="footer__col-link footer__col-link--break">${site.email}</a></li></ul>${social ? `<div class="footer__social">${social}</div>` : ''}</div></div><div class="footer__bottom"><p>${esc(f.copyright)}</p><p>${esc(f.disclaimer)}</p></div></div></footer>
<div class="floating-call" data-floating><a href="tel:${p.tel}"><span class="icon-circle icon-circle--md pulse-ring">${icon('phone')}</span><span class="floating-call__text"><span class="floating-call__label"><span data-m>Tap to speak with a specialist</span><span data-d>Call now</span></span><span class="floating-call__number">${p.display}</span></span></a></div>`;
}

function schema(page, crumbs) {
  const id = abs(page.path), org = abs('/#organization');
  const g = [
    { '@type': 'Organization', '@id': org, name: site.name, url: abs('/'), logo: abs('/img/logo.webp'), email: site.email, telephone: phone().tel, areaServed: { '@type': 'Country', name: 'United States' }, contactPoint: Object.values(site.phones).map((x) => ({ '@type': 'ContactPoint', telephone: x.tel, contactType: 'customer service', areaServed: 'US', availableLanguage: 'English' })), ...(Object.values(site.social).some(Boolean) && { sameAs: Object.values(site.social).filter(Boolean) }) },
    { '@type': 'WebSite', '@id': abs('/#website'), url: abs('/'), name: site.name, publisher: { '@id': org }, inLanguage: 'en-US' },
    { '@type': { '/about-us/': 'AboutPage', '/contact-us/': 'ContactPage', '/blog/': 'CollectionPage', '/faqs/': 'FAQPage' }[page.path] || 'WebPage', '@id': id + '#webpage', url: id, name: page.title, description: page.description, isPartOf: { '@id': abs('/#website') }, about: { '@id': org }, inLanguage: 'en-US', dateModified: page.updated }
  ];
  if (crumbs.length > 1) g.push({ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(p) })) });
  const qa = (l) => l.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }));
  if (page.path === '/faqs/') g[2].mainEntity = qa(shared['faq-categories'].flatMap((c) => c.items));
  if (page.service) g.push({ '@type': 'Service', name: page.service, url: id, provider: { '@id': org }, areaServed: page.place ? { '@type': page.region ? 'City' : 'State', name: page.place, ...(page.region && { containedInPlace: { '@type': 'State', name: page.region } }) } : { '@type': 'Country', name: 'United States' } });
  else if (page.path === '/our-services/') for (const s of shared.services) g.push({ '@type': 'Service', name: s.title, description: s.text, url: id + '#' + s.id, provider: { '@id': org }, areaServed: { '@type': 'Country', name: 'United States' } });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c');
}

const heroPreload = (page) => { const s = page.sections[0]; if (s.type !== 'hero') return ''; const im = images[s.image]; return `<link rel="preload" as="image" type="image/avif" imagesrcset="${im.widths.map((w) => `${url(`/img/${s.image}-${w}.avif`)} ${w}w`).join(', ')}" imagesizes="(min-width: 1280px) 540px, (min-width: 1024px) 45vw, (min-width: 600px) 540px, 92vw" media="(min-width: 1024px)">`; };

function render(page) {
  page.crumbs = crumbsOf(page);
  const body = page.sections.map((s) => { if (!sections[s.type]) throw new Error(`${page.file}: unknown section type "${s.type}"`); return sections[s.type]({ phone: page.phone, ...s }, page, ctx); }).join('\n');
  const og = page.image ? abs(`/img/${page.image}-${images[page.image].widths.at(-1)}.webp`) : abs('/img/og-default.jpg');
  return `<!DOCTYPE html>
<html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(page.title)}</title><meta name="description" content="${esc(page.description)}">
${page.noindex ? '' : `<link rel="canonical" href="${abs(page.path)}">`}<meta name="robots" content="${PREVIEW || page.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(site.name)}"><meta property="og:title" content="${esc(page.title)}"><meta property="og:description" content="${esc(page.description)}"><meta property="og:url" content="${abs(page.path)}"><meta property="og:image" content="${og}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#071e40"><link rel="icon" href="${url('/favicon-48.png')}" sizes="48x48"><link rel="icon" href="${url('/favicon-192.png')}" sizes="192x192"><link rel="apple-touch-icon" href="${url('/apple-touch-icon.png')}">
<link rel="preload" href="${url('/fonts/jakarta.woff2')}" as="font" type="font/woff2" crossorigin><link rel="preload" href="${url('/fonts/inter.woff2')}" as="font" type="font/woff2" crossorigin>${heroPreload(page)}
<link rel="stylesheet" href="${cssUrl}"><script>document.documentElement.classList.add('js')</script><script src="${jsUrl}" defer></script>
${page.noindex ? '' : `<script type="application/ld+json">${schema(page, page.crumbs)}</script>`}</head>
<body><a class="skip-link" href="#content">Skip to content</a>${header(page)}<main id="content">
${body}
${footer(page)}</body></html>
`;
}

/* ---------- 5. write pages, then check every internal link ---------- */
const targets = new Set(), ids = new Map();
let bytes = 0;
for (const p of pages) {
  let out; try { out = render(p); } catch (e) { errors.push(`${p.file}: ${e.message}`); continue; }
  const file = p.path.endsWith('.html') ? path.join(DIST, p.path) : path.join(DIST, p.path, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, out); bytes += out.length;
  ids.set(p.path, new Set([...out.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])));
  for (const m of out.matchAll(/(?:href|src|action)="([^"]*)"/g)) targets.add(`${m[1]}\t${p.path}`);
}
const files = new Map();
const fileOk = (h) => { if (!files.has(h)) files.set(h, fs.existsSync(path.join(DIST, h)) || h === '/form/send.php'); return files.get(h); };
for (const t of targets) {
  let [h, from] = t.split('\t');
  if (/^(https?:|tel:|mailto:)/.test(h)) continue;
  if (h === '' || h === '#') { errors.push(`${from}: empty link`); continue; }
  if (h.startsWith('#')) { if (!ids.get(from).has(h.slice(1))) errors.push(`${from}: no section ${h}`); continue; }
  if (BASE) h = h.slice(BASE.length);
  const [p, hash] = h.split('#');
  if (byPath.has(p)) { if (hash && !ids.get(p)?.has(hash)) errors.push(`${from}: link to missing section ${h}`); }
  else if (!fileOk(p)) errors.push(`${from}: broken link ${h}`);
}

/* ---------- 6. sitemap (split automatically), robots, server files, form handler ---------- */
const listed = pages.filter((p) => !p.noindex).sort((a, b) => a.path.localeCompare(b.path));
const group = (p) => (p.place ? 'locations' : 'pages');
const maps = [];
for (const g of ['pages', 'locations']) {
  const l = listed.filter((p) => group(p) === g);
  for (let i = 0; i < l.length; i += 1000) {
    const f = `sitemap-${g}-${i / 1000 + 1}.xml`; maps.push(f);
    fs.writeFileSync(path.join(DIST, f), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${l.slice(i, i + 1000).map((p) => `<url><loc>${abs(p.path)}</loc>${p.updated ? `<lastmod>${p.updated}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
  }
}
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${maps.map((f) => `<sitemap><loc>${abs('/' + f)}</loc></sitemap>`).join('\n')}\n</sitemapindex>\n`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nDisallow: /form/\n\nSitemap: ${abs('/sitemap.xml')}\n`);
if (PREVIEW) fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
else { fs.cpSync(path.join(ROOT, 'php'), path.join(DIST, 'form'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'src/htaccess'), path.join(DIST, '.htaccess')); }

for (const w of warnings.slice(0, 40)) console.warn('note: ' + w);
if (warnings.length > 40) console.warn(`note: … and ${warnings.length - 40} more`);
if (errors.length) { console.error('\n' + errors.slice(0, 40).map((e) => 'ERROR ' + e).join('\n') + (errors.length > 40 ? `\n… and ${errors.length - 40} more` : '')); process.exit(1); }
console.log(`Built ${pages.length} pages in ${((Date.now() - t0) / 1000).toFixed(1)} s, average ${(bytes / pages.length / 1024).toFixed(0)} KB HTML, CSS ${(css.length / 1024).toFixed(0)} KB, JS ${(js.length / 1024).toFixed(0)} KB${PREVIEW ? ' (preview: noindex, forms off)' : ''}`);
