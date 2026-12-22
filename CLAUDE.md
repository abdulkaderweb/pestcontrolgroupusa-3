# pestcontrolgroupusa.com

Static site built by a dependency-free Node script. Site text is US English.

- `npm run build` → `dist/`. Preview build: `PREVIEW=1 BASE_PATH=/repo node scripts/build.mjs`. `DRAFTS=1` includes drafts.
- `npm run images` after adding files to `images-src/` (needs `npm install`), then write alt text in `content/images.json`.
- Pages: `content/pages/**/*.json`. Section types: `scripts/sections.mjs`. Shared lists: `content/shared/`. Site-wide data: `content/site.json`.
- New pages: copy from `content/pages/_templates/`. Location pages need `place`: this switches on the near-copy check. Write real local text; do not bypass it with ALLOW_COPIES.
- Forms: `php/send.php`; recipients in `php/form-emails.php`. The mail password lives only in `pcg-mail-secrets.php` on the hosting, never in this repository.
- CSS: `src/css/`, joined in name order. JS: `src/js/site.js`. Animate only transform and opacity; test at 390 and 1440 px.
