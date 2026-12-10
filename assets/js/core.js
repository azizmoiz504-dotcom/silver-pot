/* Silver Pot — shared behaviours: smooth scroll, cursor, nav, reveals, enquiry cart. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  document.documentElement.classList.remove('no-js');
  if (reduce) document.documentElement.classList.add('reduced');
  if (hasGSAP && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  const PHONE_WA = '971508494521';
  const EMAIL = 'info@silverpot.org';
  const ICON = {
    arrow: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 8h12M9 3l5 5-5 5"/></svg>',
    close: '<svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13"/></svg>',
    plus: '<svg viewBox="0 0 16 16"><path d="M8 2v12M2 8h12"/></svg>',
    check: '<svg viewBox="0 0 16 16"><path d="M2.5 8.5l3.5 3.5 7.5-8"/></svg>',
  };

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    if (hasGSAP && window.ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  function scrollToTarget(target) {
    const navH = 0;
    if (lenis) lenis.scrollTo(target, { offset: navH, duration: 1.6 });
    else (typeof target === 'number' ? window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' }) : target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }));
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"], a[href^="index.html#"]');
    if (!a) return;
    const hash = a.getAttribute('href').split('#')[1];
    if (a.getAttribute('href').startsWith('index.html') && !document.body.dataset.page?.includes('home')) return;
    const el = hash ? document.getElementById(hash) : null;
    if (!el && hash !== 'top') return;
    e.preventDefault();
    closeMenu();
    scrollToTarget(hash === 'top' ? 0 : el);
    history.replaceState(null, '', '#' + hash);
  });

  /* ---------------- nav ---------------- */
  const nav = $('[data-nav]');
  let lastY = 0;
  function onScroll(y) {
    if (!nav) return;
    nav.classList.toggle('is-scrolled', y > 40);
    const goingDown = y > lastY && y > 400;
    if (!document.body.classList.contains('drawer-open') && !document.body.classList.contains('menu-open')) nav.classList.toggle('is-hidden', goingDown);
    lastY = y;
  }
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });

  function closeMenu() { document.body.classList.remove('menu-open'); lenis && lenis.start(); }
  $$('[data-menu-toggle]').forEach((b) =>
    b.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      b.setAttribute('aria-expanded', open);
      if (open) { lenis && lenis.stop(); if (hasGSAP) gsap.fromTo('.menu__big', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.06, duration: 1, ease: 'expo.out', delay: 0.25 }); }
      else lenis && lenis.start();
    })
  );
  $$('.menu a').forEach((a) => a.addEventListener('click', closeMenu));

  // active section highlighting
  const navLinks = $$('.nav__links a[href^="#"]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    const map = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { navLinks.forEach((a) => a.classList.remove('is-active')); map.get(en.target.id)?.classList.add('is-active'); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); s && io.observe(s); });
    // sections without a nav entry clear the highlight
    $$('main > section:not([id])').forEach((s) => io.observe(s));
  }

  /* ---------------- cursor ---------------- */
  if (fine && !reduce) {
    const c = document.createElement('div');
    c.className = 'cursor';
    c.innerHTML = '<div class="cursor__ring"><span class="cursor__label"></span></div><div class="cursor__dot"></div>';
    document.body.appendChild(c);
    const ring = $('.cursor__ring', c), dot = $('.cursor__dot', c), label = $('.cursor__label', c);
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    window.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px)`; }, { passive: true });
    (function loop() { rx += (x - rx) * 0.16; ry += (y - ry) * 0.16; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor], a, button, input, select, textarea, label');
      c.classList.toggle('is-hover', !!t && !t.dataset.cursor);
      c.classList.toggle('is-label', !!(t && t.dataset.cursor));
      label.textContent = t && t.dataset.cursor ? t.dataset.cursor : '';
    });
    document.addEventListener('pointerleave', () => (c.style.opacity = 0));
    document.addEventListener('pointerenter', () => (c.style.opacity = 1));
  }

  /* ---------------- magnetic ---------------- */
  if (fine && !reduce) {
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) * 0.28, dy = (e.clientY - r.top - r.height / 2) * 0.35;
        el.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transition = 'transform .7s cubic-bezier(.22,1,.36,1), color .5s'; el.style.transform = ''; setTimeout(() => (el.style.transition = ''), 700); });
    });
  }

  /* ---------------- split helpers ---------------- */
  function splitWords(el) {
    if (el.dataset.splitDone) return $$('.w', el);
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('w')) {
          if (n.tagName === 'EM' || n.tagName === 'SVG' || n.tagName === 'svg') { n.classList.add('w'); } else walk(n);
        }
      });
    };
    walk(el);
    el.dataset.splitDone = 1;
    return $$('.w', el);
  }

  /* ---------------- reveals ---------------- */
  function initReveals() {
    if (!hasGSAP || reduce) { $$('[data-reveal]').forEach((e) => (e.style.opacity = 1, e.style.transform = 'none')); return; }
    $$('[data-reveal]').forEach((el) => {
      gsap.to(el, { opacity: 1, y: 0, duration: 1.3, ease: 'expo.out', delay: parseFloat(el.dataset.reveal) || 0, scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    $$('[data-lines]').forEach((el) => {
      gsap.from($$('.line > span', el), { yPercent: 110, rotate: 2, duration: 1.4, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 85%' } });
    });
    $$('[data-words]').forEach((el) => {
      const words = splitWords(el);
      gsap.to(words, { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } });
    });
    $$('[data-count]').forEach((el) => {
      const end = parseFloat(el.dataset.count), from = parseFloat(el.dataset.from || 0);
      const o = { v: from };
      gsap.to(o, { v: end, duration: 2.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' }, onUpdate: () => (el.firstChild.nodeValue = Math.round(o.v)) });
    });
  }

  /* ---------------- theme switching (body colour morph) ---------------- */
  const THEMES = {
    ink: { bg: '#06081c', fg: '#eef0f6' },
    paper: { bg: '#eceef3', fg: '#06081c' },
    royal: { bg: '#2e3192', fg: '#ffffff' },
  };
  function initThemes() {
    const secs = $$('[data-theme]');
    if (!secs.length || !hasGSAP || !window.ScrollTrigger) return;
    const set = (name) => {
      const t = THEMES[name] || THEMES.ink;
      document.body.classList.toggle('theme-paper', name === 'paper');
      gsap.to(document.body, { backgroundColor: t.bg, color: t.fg, duration: reduce ? 0 : 0.9, ease: 'power2.out', overwrite: true });
    };
    secs.forEach((s, i) => {
      ScrollTrigger.create({
        trigger: s, start: 'top 55%', end: 'bottom 55%',
        onEnter: () => set(s.dataset.theme),
        onEnterBack: () => set(s.dataset.theme),
      });
    });
  }

  /* ---------------- enquiry store ---------------- */
  const KEY = 'silverpot-enquiry-v1';
  const Store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
    save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} render(); },
    add(id, q = 1) { const o = Store.get(); o[id] = (o[id] || 0) + q; Store.save(o); bumpCount(); toast(id); },
    set(id, q) { const o = Store.get(); if (q <= 0) delete o[id]; else o[id] = q; Store.save(o); },
    remove(id) { const o = Store.get(); delete o[id]; Store.save(o); },
    has(id) { return !!Store.get()[id]; },
    count() { return Object.keys(Store.get()).length; },
  };
  window.SPEnquiry = Store;

  // drawer markup
  const drawer = document.createElement('div');
  drawer.innerHTML = `
  <div class="drawer-scrim" data-enquiry-close></div>
  <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" aria-hidden="true">
    <div class="drawer__head"><h3 id="drawer-title">Your enquiry<sup data-drawer-count>0</sup></h3><button class="icon-btn" data-enquiry-close aria-label="Close enquiry">${ICON.close}</button></div>
    <div class="drawer__body" data-lenis-prevent data-drawer-body></div>
    <form class="drawer__foot" data-drawer-form>
      <div class="form__row">
        <div class="field"><input id="dq-name" name="name" placeholder=" " autocomplete="name" required><label for="dq-name">Your name</label></div>
        <div class="field"><input id="dq-co" name="company" placeholder=" " autocomplete="organization"><label for="dq-co">Company</label></div>
      </div>
      <div class="field"><input id="dq-ph" name="phone" placeholder=" " autocomplete="tel" inputmode="tel"><label for="dq-ph">Phone / WhatsApp</label></div>
      <div class="drawer__actions">
        <button class="btn btn--royal" type="submit" data-via="email">Send by email</button>
        <button class="btn btn--star" type="submit" data-via="whatsapp">WhatsApp</button>
      </div>
      <p class="drawer__hint">We'll come back with pricing, carton quantities &amp; lead times.</p>
    </form>
  </aside>
  <div class="toast" role="status" aria-live="polite"><img alt=""><span data-toast-text>Added</span><button type="button" data-enquiry-open>View</button></div>`;
  document.body.append(...drawer.children);

  const body = $('[data-drawer-body]');
  function productById(id) { return window.SP && window.SP.byId[id]; }
  function render() {
    const o = Store.get();
    const ids = Object.keys(o).filter(productById);
    $$('[data-enquiry-count]').forEach((n) => (n.textContent = ids.length));
    const dc = $('[data-drawer-count]'); if (dc) dc.textContent = ids.length;
    $$('[data-add]').forEach((b) => { const inn = !!o[b.dataset.add]; b.classList.toggle('is-in', inn); if (b.classList.contains('pcard__add')) b.innerHTML = inn ? ICON.check : ICON.plus; });
    if (!body) return;
    if (!ids.length) {
      body.innerHTML = `<div class="drawer__empty"><svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M10 22h100l-10 48H20z"/><path d="M4 22h112M30 22l6-14h48l6 14"/></svg><p><strong>Nothing here yet.</strong><br>Add containers, platters or foil from the catalogue, or just send us a message.</p><a class="link-arrow" href="products.html">Browse the catalogue ${ICON.arrow}</a></div>`;
      return;
    }
    body.innerHTML = ids.map((id) => {
      const p = productById(id);
      return `<div class="ditem" data-id="${id}">
        <div class="ditem__img"><img src="${p.image}" alt=""></div>
        <div><div class="ditem__name">${p.title}</div><div class="ditem__code">${p.familyLabel.toUpperCase()}</div><button class="ditem__rm" data-rm="${id}">Remove</button></div>
        <div class="qty"><button type="button" data-step="-1" aria-label="Fewer">−</button><input type="number" min="1" value="${o[id]}" aria-label="Cartons"><button type="button" data-step="1" aria-label="More">+</button></div>
      </div>`;
    }).join('') + `<p class="drawer__hint" style="text-align:left">Quantities are in cartons. Not sure? Leave 1 and tell us what you need.</p>`;
  }
  body && body.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]');
    if (rm) { const row = rm.closest('.ditem'); if (hasGSAP) gsap.to(row, { opacity: 0, x: 40, duration: 0.4, onComplete: () => Store.remove(rm.dataset.rm) }); else Store.remove(rm.dataset.rm); return; }
    const st = e.target.closest('[data-step]');
    if (st) { const row = st.closest('.ditem'); const inp = $('input', row); const v = Math.max(1, (parseInt(inp.value) || 1) + parseInt(st.dataset.step)); Store.set(row.dataset.id, v); }
  });
  body && body.addEventListener('change', (e) => {
    if (e.target.matches('.ditem input')) Store.set(e.target.closest('.ditem').dataset.id, Math.max(1, parseInt(e.target.value) || 1));
  });

  function buildMessage(form) {
    const o = Store.get();
    const lines = Object.keys(o).filter(productById).map((id, i) => `${i + 1}. ${productById(id).title}: ${o[id]} carton(s)`);
    const f = new FormData(form);
    return [
      'Hello Silver Pot,', '',
      lines.length ? 'I would like a quotation for:' : 'I would like to know more about your products.',
      ...lines, '',
      `Name: ${f.get('name') || ''}`,
      f.get('company') ? `Company: ${f.get('company')}` : '',
      f.get('phone') ? `Phone: ${f.get('phone')}` : '',
    ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
  }
  const dform = $('[data-drawer-form]');
  dform && dform.addEventListener('submit', (e) => {
    e.preventDefault();
    const via = e.submitter && e.submitter.dataset.via;
    const msg = buildMessage(dform);
    if (via === 'whatsapp') window.open(`https://wa.me/${PHONE_WA}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    else window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Quotation request via silverpot.org')}&body=${encodeURIComponent(msg)}`;
  });

  function openDrawer() {
    render();
    document.body.classList.add('drawer-open');
    $('.drawer').setAttribute('aria-hidden', 'false');
    lenis && lenis.stop();
    setTimeout(() => $('.drawer .icon-btn').focus(), 300);
    if (hasGSAP && !reduce) gsap.from('.ditem, .drawer__empty', { opacity: 0, x: 40, stagger: 0.05, duration: 0.8, ease: 'expo.out', delay: 0.25 });
  }
  function closeDrawer() {
    document.body.classList.remove('drawer-open');
    $('.drawer').setAttribute('aria-hidden', 'true');
    lenis && lenis.start();
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-enquiry-open]')) { e.preventDefault(); hideToast(); openDrawer(); }
    else if (e.target.closest('[data-enquiry-close]')) closeDrawer();
    const add = e.target.closest('[data-add]');
    if (add) { e.preventDefault(); e.stopPropagation(); const id = add.dataset.add; if (Store.has(id) && add.classList.contains('pcard__add')) Store.remove(id); else Store.add(id, parseInt(add.dataset.qty || 1)); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeDrawer(); closeMenu(); } });

  function bumpCount() { $$('[data-enquiry-count]').forEach((n) => { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); }); }
  let toastT;
  function toast(id) {
    const p = productById(id); const t = $('.toast'); if (!t || !p) return;
    $('img', t).src = p.image; $('[data-toast-text]', t).textContent = `${p.title} added`;
    t.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(hideToast, 3200);
  }
  function hideToast() { const t = $('.toast'); t && t.classList.remove('is-on'); }

  /* ---------------- preloader ---------------- */
  function runLoader(done) {
    const L = $('[data-loader]');
    if (!L || !hasGSAP || reduce || sessionStorage.getItem('sp-seen')) { L && L.remove(); document.body.classList.remove('is-loading'); done(); return; }
    sessionStorage.setItem('sp-seen', '1');
    const yr = $('[data-loader-year]', L); const o = { v: 1997 };
    const tl = gsap.timeline();
    tl.from($$('.loader__stars svg', L), { scale: 0, rotate: -180, opacity: 0, stagger: 0.12, duration: 1.1, ease: 'back.out(1.8)' })
      .from($$('.loader__count, .loader__label', L), { yPercent: 40, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.2)
      .to(o, { v: new Date().getFullYear(), duration: 1.6, ease: 'power3.inOut', onUpdate: () => (yr.textContent = Math.round(o.v)) }, 0.5)
      .to($('.loader__bar i', L), { scaleX: 1, duration: 1.6, ease: 'power3.inOut' }, 0.5)
      .to($$('.loader__stars svg', L), { y: -30, opacity: 0, stagger: 0.05, duration: 0.6, ease: 'power3.in' }, '+=0.15')
      .to($$('.loader__count, .loader__label, .loader__bar', L), { y: -30, opacity: 0, duration: 0.6, ease: 'power3.in', stagger: 0.04 }, '<')
      .to('.loader__curtain', { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '-=0.25')
      .set(L, { display: 'none' })
      .add(() => { document.body.classList.remove('is-loading'); done(); }, '-=0.45')
      .to('.loader__curtain', { yPercent: -200, duration: 0.9, ease: 'expo.inOut' }, '-=0.45')
      .add(() => { L.remove(); $('.loader__curtain')?.remove(); });
  }

  /* ---------------- year ---------------- */
  $$('[data-year]').forEach((n) => (n.textContent = new Date().getFullYear()));

  window.SPCore = { $, $$, lenis, reduce, fine, hasGSAP, splitWords, initReveals, initThemes, runLoader, ICON, scrollToTarget, render, openDrawer };
  document.addEventListener('DOMContentLoaded', render);
  render();
})();
