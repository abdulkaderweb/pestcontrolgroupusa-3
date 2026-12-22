// Every visual block of the site. A page file lists blocks by "type"; the text comes from the page file or content/shared.
import { esc, icon, images, img, phone, shared, site, slug, url, PREVIEW } from './lib.mjs';

const head = ({ eyebrow, title, copy }, align = 'center') =>
  `<div class="section-head section-head--${align}">${eyebrow ? `<span class="section-head__eyebrow">${esc(eyebrow)}</span>` : ''}<h2 class="section-head__title">${esc(title)}</h2>${copy ? `<p class="section-head__copy">${esc(copy)}</p>` : ''}</div>`;

const callButton = (p, label, cls = '') =>
  `<a href="tel:${p.tel}" class="cta-call ${cls}"><span class="icon-circle pulse-ring">${icon('phone')}</span><span class="cta-call__text"><span class="cta-call__label">${esc(label)}</span><span class="cta-call__number">${p.display}</span></span></a>`;

const stars = `<div class="testimonials__stars" role="img" aria-label="5 out of 5 stars">${icon('star', 'icon--star').repeat(5)}</div>`;
const data = (s, fallback) => (Array.isArray(s.items) ? s.items : shared[s.items || fallback]);
const dots = '<div class="dots" data-dots hidden></div>';
const faqItem = (f, open, id) =>
  `<div class="faq__item"><h3 class="faq__h"><button type="button" class="faq__question" aria-expanded="${open}" aria-controls="${id}"><span>${esc(f.q)}</span>${icon('chevron-down', 'faq__chevron')}</button></h3><div class="faq__answer-wrap${open ? ' is-open' : ''}" id="${id}"><div class="faq__answer-inner"><p class="faq__answer">${esc(f.a)}</p></div></div></div>`;

export const sections = {
  hero(s) {
    const p = phone(s.phone);
    return `<section id="top" class="hero"><div class="hero__bg" aria-hidden="true"><div class="blob drift hero__blob--1"></div><div class="blob drift hero__blob--2"></div><div class="blob drift hero__blob--3"></div><div class="hero__grid-pattern"></div></div>
<div class="hero__container"><div class="hero__copy rise"><span class="hero__badge"><span class="hero__badge-dot-wrap"><span class="hero__badge-dot-ping"></span><span class="hero__badge-dot"></span></span>${esc(s.badge)}</span>
<h1 class="hero__title">${esc(s.title)} <span class="hero__title-line">${esc(s.line)}</span> <span class="hero__title-highlight-wrap"><span class="hero__title-highlight">${esc(s.highlight)}</span><span class="hero__title-highlight-glow"></span></span></h1>
<p class="hero__subhead">${esc(s.copy)}</p>
<div class="hero__actions">${callButton(p, s.callLabel, 'hero__cta-call')}</div>
${s.rating ? `<div class="hero__social-proof"><div class="hero__avatars" aria-hidden="true">${s.rating.avatars.map(([l, c]) => `<span class="hero__avatar" style="background:${c}">${l}</span>`).join('')}<span class="hero__avatar hero__avatar--count">${esc(s.rating.count)}</span></div><div class="hero__rating"><div class="hero__rating-stars">${icon('star', 'icon--star').repeat(5)}<span class="hero__rating-score">${esc(s.rating.score)}</span></div><span class="hero__rating-caption">${esc(s.rating.caption)}</span></div></div>` : ''}</div>
<div class="hero__media"><div class="hero__media-inner"><div class="hero__media-shape float"></div><div class="blob hero__media-blob--a"></div><div class="blob hero__media-blob--b"></div><div class="hero__image-card">${img(s.image, { eager: true, sizes: '(min-width: 1280px) 540px, (min-width: 1024px) 45vw, (min-width: 600px) 540px, 92vw', cls: 'hero__image' })}<div class="hero__image-overlay"></div></div>
${s.cards.map(([ic, label, value], i) => `<div class="hero__stat-card hero__stat-card--${'ab'[i]} float" style="animation-delay:${i * -3.5}s"><div class="hero__stat-card-row"><span class="hero__stat-icon hero__stat-icon--${['secondary', 'accent'][i]}">${icon(ic)}</span><div class="hero__stat-text"><p class="hero__stat-label">${esc(label)}</p><p class="hero__stat-value">${esc(value)}</p></div></div></div>`).join('')}
<div class="hero__pill-row">${s.pills.map(([ic, t]) => `<div class="hero__pill-item">${icon(ic)}${esc(t)}</div>`).join('<span class="hero__pill-divider"></span>')}</div></div></div></div></section>`;
  },

  'page-hero': (s, page) => `<section id="top" class="page-hero"><span class="blob page-hero__blob--a"></span><span class="blob page-hero__blob--b"></span><div class="container"><nav class="page-hero__breadcrumb" aria-label="Breadcrumb">${page.crumbs.map(([t, p], i, a) => (i < a.length - 1 ? `<a href="${url(p)}">${esc(t)}</a>${icon('chevron-right')}` : `<span aria-current="page">${esc(t)}</span>`)).join('')}</nav><h1 class="page-hero__title">${esc(s.title)}</h1><p class="page-hero__subhead">${esc(s.copy)}</p>${s.phone ? `<p class="page-hero__call">${callButton(phone(s.phone), s.callLabel || 'Talk to a local expert')}</p>` : ''}</div></section>`,

  'trust-badges': (s) => `<section class="trust-badges" aria-label="Why homeowners call us"><div class="container"><div class="trust-badges__inner marquee" data-marquee style="--time:28s"><div class="marquee__track">${data(s, 'badges').map(([ic, t]) => `<div class="trust-badges__badge"><span class="trust-badges__icon">${icon(ic)}</span><span class="trust-badges__label">${esc(t)}</span></div>`).join('')}</div></div></div></section>`,

  about: (s) => `<section class="about section"${s.id ? ` id="${s.id}"` : ''}><div class="container about__inner"><div class="about__media"><span class="blob about__blob--a"></span><span class="blob about__blob--b"></span><figure class="about__photo about__photo--main">${img(s.image, { sizes: '(min-width: 1280px) 520px, (min-width: 1024px) 42vw, (min-width: 640px) 34rem, 92vw' })}</figure></div><div class="about__content"><span class="about__eyebrow"><span class="about__eyebrow-dash"></span>${esc(s.eyebrow)}</span><h2 class="about__heading">${esc(s.title)}</h2><p class="about__body">${esc(s.copy)}</p>${s.stats ? `<div class="about__stats">${s.stats.map(([v, l]) => `<div class="about__stat"><span class="about__stat-value">${esc(v)}</span><span class="about__stat-label">${esc(l)}</span></div>`).join('')}</div>` : ''}</div></div></section>`,

  pests: (s) => `<section class="common-pests section"><div class="container">${head(s)}<ul class="common-pests__grid reveal">${data(s, 'pests').map((t) => `<li class="common-pests__chip"><span class="common-pests__icon">${icon('bug')}</span><span class="common-pests__label">${esc(t)}</span></li>`).join('')}</ul><div class="common-pests__cta-row">${callButton(phone(s.phone), s.callLabel)}</div></div></section>`,

  why: (s) => `<section class="why-choose-us section"><div class="container">${head(s)}<div class="why-choose-us__grid swipe reveal" data-swipe>${data(s, 'why').map((c) => `<div class="why-choose-us__card"><span class="why-choose-us__icon">${icon(c.icon)}</span><h3 class="why-choose-us__title">${esc(c.title)}</h3><p class="why-choose-us__body">${esc(c.text)}</p></div>`).join('')}</div>${dots}</div></section>`,

  services: (s, page, ctx) => `<section class="service-detail"${s.id ? ` id="${s.id}"` : ''}><div class="container">${head(s)}<div class="service-detail__grid">${data(s, 'services').map((c) => {
    const own = ctx.exists(`/${c.id}/`) ? `/${c.id}/` : null;
    const cta = own ? `<a href="${url(own)}" class="service-detail__cta" aria-label="Learn more about ${esc(c.title)}">Learn more${icon('arrow-right')}</a>` : s.cta ? `<a href="tel:${phone(s.phone).tel}" class="service-detail__cta" aria-label="${esc(s.cta)}: ${esc(c.title)}, call ${phone(s.phone).display}">${esc(s.cta)}${icon('arrow-right')}</a>` : '';
    return `<article class="service-detail__card" id="${c.id}"><div class="service-detail__media">${img(c.image, { sizes: '(min-width: 1280px) 360px, (min-width: 1024px) 29vw, (min-width: 640px) 44vw, 84vw' })}</div><div><h3 class="service-detail__title">${esc(c.title)}</h3><p class="service-detail__intro">${esc(c.text)}</p><ul class="service-detail__list">${c.points.map((t) => `<li class="service-detail__list-item">${icon('circle-check')}${esc(t)}</li>`).join('')}</ul>${cta}</div></article>`;
  }).join('')}</div></div></section>`,

  process: (s) => `<section class="process section"><span class="blob process__blob--a"></span><span class="blob process__blob--b"></span><div class="container">${head(s)}<ol class="process__list swipe reveal" data-swipe>${data(s, 'process').map((c, i) => `<li class="process__step"><span class="process__number">0${i + 1}</span><span class="process__icon-circle">${icon(c.icon)}</span><h3 class="process__title">${esc(c.title)}</h3><p class="process__body">${esc(c.text)}</p></li>`).join('')}</ol>${dots}</div></section>`,

  gallery: (s) => `<section class="gallery" aria-label="Photo gallery" data-gallery>${s.images.map((k) => `<a href="${url(`/img/${k}-${images[k].widths.at(-1)}.webp`)}">${img(k, { sizes: '(min-width: 1024px) 25vw, 50vw' })}</a>`).join('')}</section>`,

  testimonials: (s) => `<section class="testimonials section"><div class="container">${head(s)}<div class="testimonials__viewport marquee" data-marquee style="--time:46s"><div class="marquee__track">${data(s, 'testimonials').map((t) => `<figure class="testimonials__card">${stars}<blockquote class="testimonials__quote">${esc(t.quote)}</blockquote><figcaption class="testimonials__author"><span class="testimonials__avatar" style="background:${t.color}" aria-hidden="true">${esc(t.name[0])}</span><span class="testimonials__author-text"><span class="testimonials__author-name">${esc(t.name)}</span><span class="testimonials__author-location">${esc(t.location)}</span></span></figcaption></figure>`).join('')}</div></div></div></section>`,

  team(s) {
    const all = data(s, 'team'), half = Math.ceil(all.length / 2);
    const row = (list, rev) => `<div class="team__row marquee${rev ? ' is-reverse' : ''}" data-marquee style="--time:110s"><div class="marquee__track">${list.map((m) => `<div class="team__member"><div class="team__member-head"><span class="team__icon">${icon('user')}</span><h3 class="team__name">${esc(m.name)}</h3><span class="team__role">${esc(m.role)}</span></div><p class="team__description">${esc(m.text)}</p></div>`).join('')}</div></div>`;
    return `<section class="team"><div class="container">${head(s)}<div class="team__rows">${row(all.slice(0, half))}${row(all.slice(half), true)}</div></div></section>`;
  },

  // A state turns into a link by itself as soon as its page (for example /massachusetts/) exists.
  areas: (s, page, ctx) => `<section class="service-areas section"${s.id ? ` id="${s.id}"` : ''}><div class="container">${head(s)}<div class="service-areas__grid reveal">${shared.regions.map((r) => `<div class="service-areas__region"><div class="service-areas__region-head"><span class="service-areas__region-icon">${icon('map-pin')}</span><h3 class="service-areas__region-name">${esc(r.name)}</h3><span class="service-areas__region-count">${r.states.length} states</span></div><ul class="service-areas__states-grid">${r.states.map((n) => {
    const p = `/${slug(n)}/`, inner = `<span class="service-areas__state-icon">${icon('map-pin')}</span><span class="service-areas__state-name">${esc(n)}</span>`;
    return `<li>${ctx.exists(p) ? `<a href="${url(p)}" class="service-areas__state">${inner}</a>` : `<span class="service-areas__state">${inner}</span>`}</li>`;
  }).join('')}</ul></div>`).join('')}</div><p class="service-areas__note">Not sure if we serve your ZIP code? Call <a href="tel:${phone(s.phone).tel}" class="service-areas__note-link">${phone(s.phone).display}</a> — we'll match you with a local pro.</p></div></section>`,

  faq: (s) => `<section class="faq section"${s.id ? ` id="${s.id}"` : ''}><div class="container container--narrow">${head(s)}<div class="faq__list card" data-faq>${data(s, 'faq-main').map((f, i) => faqItem(f, i === 0, `faq-${i + 1}`)).join('')}</div></div></section>`,

  'faq-categories': (s) => `<section class="faq-categories faq"><div class="container">${head(s)}<div class="faq-categories__grid">${shared['faq-categories'].map((c, k) => `<div class="faq-category"><h2 class="faq-category__title">${esc(c.title)}</h2><div class="faq__list card" data-faq>${c.items.map((f, i) => faqItem(f, false, `faq-${k + 1}-${i + 1}`)).join('')}</div></div>`).join('')}</div></div></section>`,

  blog(s) {
    const cards = shared.posts.map((p) => `<article class="blog__card"><div class="blog__card-media">${img(p.image, { alt: p.imageAlt, sizes: '(min-width: 1280px) 370px, (min-width: 1024px) 29vw, (min-width: 640px) 44vw, 84vw', cls: 'blog__card-img' })}<span class="blog__card-tag">${esc(p.tag)}</span></div><h3 class="blog__card-title">${esc(p.title)}</h3><p class="blog__card-excerpt">${esc(p.excerpt)}</p><div class="blog__card-footer"><span class="blog__card-meta">${icon('clock')}${esc(p.readTime)}</span>${p.url ? `<a href="${url(p.url)}" class="blog__card-link" aria-label="Read more: ${esc(p.title)}">Read more${icon('arrow-right')}</a>` : ''}</div></article>`).join('');
    return `<section class="blog section"><span class="blob blog__blob--a"></span><span class="blob blog__blob--b"></span><div class="container">${head(s)}${s.layout === 'grid' ? `<div class="blog__grid">${cards}</div>` : `<div class="blog__row swipe" data-swipe>${cards}</div>${dots}`}</div></section>`;
  },

  contact(s, page) {
    const p = phone(s.phone), main = phone();
    const field = (n, label, type, w, req, extra = '') => `<div class="contact-form__field contact-form__field--w-${w}"><label class="contact-form__field-label" for="f-${n}">${label}${req ? ' <span class="contact-form__req" aria-hidden="true">*</span>' : ''}</label>${type === 'textarea' ? `<textarea rows="4" id="f-${n}" name="${n}" class="contact-form__field-input contact-form__field-textarea" aria-describedby="e-${n}"${req ? ' required' : ''} ${extra}></textarea>` : `<input type="${type}" id="f-${n}" name="${n}" class="contact-form__field-input" aria-describedby="e-${n}"${req ? ' required' : ''} ${extra}>`}<p class="contact-form__field-error" id="e-${n}" data-error="${n}"></p></div>`;
    return `<section class="contact section" id="contact"><div class="container contact__grid"><div class="contact-info">${head(s, 'left')}<div class="contact-info__methods"><a href="tel:${p.tel}" class="contact-info__method"><span class="contact-info__method-icon contact-info__method-icon--secondary">${icon('phone')}</span><span><span class="contact-info__method-label">Call</span><span class="contact-info__method-value">${p.display}</span></span></a><a href="mailto:${site.email}" class="contact-info__method"><span class="contact-info__method-icon contact-info__method-icon--accent">${icon('mail')}</span><span><span class="contact-info__method-label">Email</span><span class="contact-info__method-value">${site.email}</span></span></a></div><p class="contact-info__hours-note">${icon('clock')}${esc(s.note)}</p></div>
<div class="contact-form"><form class="contact-form__form" method="post" action="${url('/form/send.php')}" data-form${PREVIEW ? ' data-preview' : ''}><h3 class="contact-form__title">${esc(s.formTitle || 'Send us a message')}</h3><p class="contact-form__subtitle">For fastest service, please call <a href="tel:${main.tel}">${main.display}</a>.</p><input type="hidden" name="form" value="${esc(s.form || 'contact')}"><input type="hidden" name="page" value="${esc(page.path)}"><input type="hidden" name="elapsed" value=""><div class="contact-form__grid">${field('name', 'Full name', 'text', 50, true, 'autocomplete="name" maxlength="100"')}${field('phone', 'Phone number', 'tel', 50, false, 'autocomplete="tel" inputmode="tel" maxlength="30"')}${field('email', 'Email', 'email', 100, true, 'autocomplete="email" maxlength="150"')}${field('zip', 'ZIP code', 'text', 50, false, 'autocomplete="postal-code" inputmode="numeric" maxlength="10"')}${field('pest', 'Pest issue', 'text', 50, false, 'maxlength="150"')}${field('message', 'How can we help?', 'textarea', 100, true, 'maxlength="4000"')}<div class="contact-form__honeypot" aria-hidden="true"><label for="f-website">Leave this field empty</label><input type="text" id="f-website" name="website" tabindex="-1" autocomplete="off"></div></div><button type="submit" class="contact-form__submit"><span data-label>Send message</span></button><div class="contact-form__notice contact-form__notice--success" role="status" data-ok hidden>Thanks — your message is on its way. A specialist will follow up shortly.</div><div class="contact-form__notice contact-form__notice--error" role="alert" data-fail hidden></div></form></div></div></section>`;
  },

  // For service, state and city pages: free text (HTML allowed in "html") and a list of links to related pages.
  text: (s) => `<section class="section${s.muted ? ' section--muted' : ''}"><div class="container"><div class="prose">${s.title ? `<h2>${esc(s.title)}</h2>` : ''}${s.html}</div></div></section>`,
  links: (s, page, ctx) => {
    const items = s.items === 'children' ? ctx.children(page) : s.items;
    return items.length ? `<section class="section${s.muted ? ' section--muted' : ''}"><div class="container">${head(s)}<ul class="linklist">${items.map(([t, p]) => `<li><a href="${url(p)}">${esc(t)}</a></li>`).join('')}</ul></div></section>` : '';
  },
  button: (s) => `<section class="section notfound"><div class="container"><a class="cta-call" href="${url(s.href)}">${esc(s.label)}</a></div></section>`
};

export { callButton };
