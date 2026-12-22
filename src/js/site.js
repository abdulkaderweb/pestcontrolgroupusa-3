/* All behaviour of the site. No libraries. Every feature still works as plain HTML/CSS if this file fails to load. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  /* header + mobile menu */
  const header = $('[data-header]'), toggle = $('[data-menu]'), drawer = $('[data-drawer]');
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 12);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });
  const menu = (open) => {
    header.classList.toggle('is-open', open); document.body.classList.toggle('menu-open', open);
    drawer.inert = !open; toggle.setAttribute('aria-expanded', open); toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => menu(!header.classList.contains('is-open')));
  drawer.addEventListener('click', (e) => { if (e.target.closest('a,[data-close]')) menu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && header.classList.contains('is-open')) { menu(false); toggle.focus(); } });
  matchMedia('(min-width: 1180px)').addEventListener('change', () => menu(false));

  /* call bar appears once the top section has been scrolled past */
  const bar = $('[data-floating]'), top = $('#top');
  if (top) new IntersectionObserver(([e]) => bar.classList.toggle('is-visible', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(top);
  else bar.classList.add('is-visible');

  /* reveal on scroll */
  const reveal = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting && e.boundingClientRect.top > 0) return; // also when jumped past
    reveal.unobserve(e.target); [...e.target.children].forEach((c, i) => c.style.setProperty('--i', i)); e.target.classList.add('is-in'); setTimeout(() => e.target.classList.add('is-done'), 1300);
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((g) => reveal.observe(g));

  /* marquees: fill the row, move by exactly one set (no jump, no empty gap), pause when off screen */
  $$('[data-marquee]').forEach((m) => {
    const track = $('.marquee__track', m), items = [...track.children];
    if (still.matches) return;
    const fill = () => {
      track.replaceChildren(...items);
      const set = track.getBoundingClientRect().width;
      if (!set) return;
      for (let i = Math.ceil(m.clientWidth / set); i > 0; i--) items.forEach((n) => { const c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.append(c); });
      track.style.setProperty('--shift', set + 'px'); m.classList.add('is-ready');
    };
    /* set up only when the row comes near the screen, so the first load stays light */
    let w = 0;
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      document.fonts.ready.then(() => new ResizeObserver(() => { if (m.clientWidth !== w) { w = m.clientWidth; fill(); } }).observe(m));
    }, { rootMargin: '600px 0px' });
    near.observe(m);
    new IntersectionObserver(([e]) => m.classList.toggle('is-paused', !e.isIntersecting)).observe(m);
  });

  /* swipe rows get dots only when there is something to swipe */
  $$('[data-swipe]').forEach((row) => {
    const dots = row.parentElement.querySelector('[data-dots]'), cards = [...row.children];
    if (!dots) return;
    const pos = (c) => c.offsetLeft - cards[0].offsetLeft;
    const mark = () => {
      const end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
      const at = end ? cards.length - 1 : cards.reduce((b, c, i) => (Math.abs(pos(c) - row.scrollLeft) < Math.abs(pos(cards[b]) - row.scrollLeft) ? i : b), 0);
      [...dots.children].forEach((d, i) => d.setAttribute('aria-current', i === at));
    };
    cards.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Show card ${i + 1} of ${cards.length}`); b.addEventListener('click', () => row.scrollTo({ left: pos(c), behavior: still.matches ? 'auto' : 'smooth' })); dots.append(b); });
    let f; row.addEventListener('scroll', () => { cancelAnimationFrame(f); f = requestAnimationFrame(mark); }, { passive: true });
    new ResizeObserver(() => { dots.hidden = row.scrollWidth <= row.clientWidth + 4; mark(); }).observe(row);
  });

  /* FAQ accordion */
  $$('[data-faq]').forEach((list) => list.addEventListener('click', (e) => {
    const b = e.target.closest('.faq__question'); if (!b) return;
    const open = b.getAttribute('aria-expanded') !== 'true';
    $$('.faq__question', list).forEach((x) => { const on = x === b && open; x.setAttribute('aria-expanded', on); document.getElementById(x.getAttribute('aria-controls')).classList.toggle('is-open', on); });
  }));

  /* photo viewer */
  $$('[data-gallery]').forEach((g) => {
    const links = $$('a', g); let box, at = 0;
    const show = (i) => { at = (i + links.length) % links.length; const im = $('img', box); im.src = links[at].href; im.alt = $('img', links[at]).alt; };
    g.addEventListener('click', (e) => {
      const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (!box) {
        box = document.createElement('dialog'); box.className = 'lightbox'; box.setAttribute('aria-label', 'Photo viewer');
        box.innerHTML = '<img alt=""><button type="button" data-close aria-label="Close">×</button><button type="button" data-step="-1" aria-label="Previous photo">‹</button><button type="button" data-step="1" aria-label="Next photo">›</button>';
        box.addEventListener('click', (x) => { const s = x.target.dataset.step; if (s) show(at + +s); else if (x.target.tagName !== 'IMG') box.close(); });
        box.addEventListener('keydown', (x) => { if (x.key === 'ArrowRight') show(at + 1); if (x.key === 'ArrowLeft') show(at - 1); });
        document.body.append(box);
      }
      show(links.indexOf(a)); box.showModal();
    });
  });

  /* forms: check in the browser, send without leaving the page; the PHP file checks everything again */
  $$('[data-form]').forEach((form) => {
    const start = Date.now(), btn = $('[type=submit]', form), label = $('[data-label]', btn), text = label.textContent, ok = $('[data-ok]', form), fail = $('[data-fail]', form);
    const generic = 'Something went wrong and your message could not be sent. Please try again or call us directly.';
    const rules = {
      name: (v) => (v ? '' : 'Please enter your name.'),
      phone: (v) => (!v || v.replace(/\D/g, '').length >= 10 ? '' : 'Please enter a 10-digit phone number.'),
      email: (v) => (!v ? 'Please enter your email address.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Please enter a valid email address.'),
      zip: (v) => (!v || /^\d{5}(-\d{4})?$/.test(v) ? '' : 'Please enter a 5-digit ZIP code.'),
      message: (v) => (v ? '' : 'Please tell us how we can help.')
    };
    const error = (n, msg) => { const f = form.elements[n], p = $(`[data-error="${n}"]`, form); if (!f || !p) return; p.textContent = msg; f.classList.toggle('is-invalid', !!msg); msg ? f.setAttribute('aria-invalid', 'true') : f.removeAttribute('aria-invalid'); };
    const test = (n) => { const msg = rules[n](form.elements[n].value.trim()); error(n, msg); return !msg; };
    const say = (msg) => { fail.textContent = msg; fail.hidden = false; };
    form.noValidate = true;
    Object.keys(rules).forEach((n) => form.elements[n].addEventListener('blur', () => { if (form.elements[n].value || form.elements[n].classList.contains('is-invalid')) test(n); }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); ok.hidden = fail.hidden = true;
      const bad = Object.keys(rules).filter((n) => !test(n));
      if (bad.length) return form.elements[bad[0]].focus();
      if ('preview' in form.dataset) return say('This is the preview site, so the form does not send email here. It works on the real hosting.');
      form.elements.elapsed.value = Math.round((Date.now() - start) / 1000);
      btn.disabled = true; label.textContent = 'Sending…';
      try {
        const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        const d = await r.json();
        if (d.ok) { form.reset(); ok.hidden = false; ok.scrollIntoView({ block: 'nearest' }); }
        else { Object.entries(d.errors || {}).forEach(([n, m]) => error(n, m)); say(d.message || generic); }
      } catch { say(generic); }
      btn.disabled = false; label.textContent = text;
    });
  });
})();
