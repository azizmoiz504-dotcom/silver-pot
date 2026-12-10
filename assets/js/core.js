/* Silver Pot — shared behaviours: smooth scroll, cursor, nav, reveals, page transitions,
 * chapter indicator, accessible dialogs and the enquiry cart. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  const hasST = hasGSAP && !!window.ScrollTrigger;
  document.documentElement.classList.remove('no-js');
  if (reduce) document.documentElement.classList.add('reduced');
  if (hasST) gsap.registerPlugin(ScrollTrigger);

  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) {} },
  };

  const PHONE_WA = '971508494521';
  const EMAIL = 'info@silverpot.org';
  const ICON = {
    arrow: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 8h12M9 3l5 5-5 5"/></svg>',
    close: '<svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13"/></svg>',
    plus: '<svg viewBox="0 0 16 16"><path d="M8 2v12M2 8h12"/></svg>',
    check: '<svg viewBox="0 0 16 16"><path d="M2.5 8.5l3.5 3.5 7.5-8"/></svg>',
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    if (hasST) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  // scroll locks are counted so a dialog closing never unlocks another one that is still open
  let locks = 0;
  const lock = () => { locks++; lenis && lenis.stop(); document.documentElement.classList.add('is-locked'); };
  const unlock = () => { locks = Math.max(0, locks - 1); if (!locks) { lenis && lenis.start(); document.documentElement.classList.remove('is-locked'); } };

  function scrollToTarget(target, opts = {}) {
    if (lenis) lenis.scrollTo(target, { duration: 1.6, ...opts });
    else if (typeof target === 'number') window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }
  const isHome = () => (document.body.dataset.page || '') === 'home';
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"], a[href^="index.html#"]');
    if (!a || e.defaultPrevented) return;
    const href = a.getAttribute('href');
    if (href.startsWith('index.html') && !isHome()) return; // real navigation (page transition handles it)
    const hash = href.split('#')[1];
    const el = hash ? document.getElementById(hash) : null;
    if (!el && hash !== 'top') return;
    e.preventDefault();
    closeMenu();
    scrollToTarget(hash === 'top' ? 0 : el);
    if (el && el.hasAttribute('tabindex')) el.focus({ preventScroll: true }); // skip link moves focus too
    history.replaceState(null, '', '#' + hash);
  });

  /* ---------------- accessible dialogs (inert + focus trap) ---------------- */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
  const dialogs = []; // stack of { els, close }
  function setInert(el, on) { if (!el) return; on ? el.setAttribute('inert', '') : el.removeAttribute('inert'); el.setAttribute('aria-hidden', on ? 'true' : 'false'); }
  function pushDialog(els, close) { dialogs.push({ els: [].concat(els).filter(Boolean), close, ret: document.activeElement }); }
  function popDialog(close) {
    const i = dialogs.findIndex((d) => d.close === close); if (i < 0) return;
    const [d] = dialogs.splice(i, 1);
    d.ret && d.ret.focus && document.contains(d.ret) && d.ret.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', (e) => {
    const top = dialogs[dialogs.length - 1];
    if (!top) return;
    if (e.key === 'Escape') { e.preventDefault(); top.close(); return; }
    if (e.key !== 'Tab') return;
    const f = top.els.flatMap((el) => (el.matches(FOCUSABLE) ? [el] : []).concat($$(FOCUSABLE, el))).filter((n) => n.getClientRects().length && !n.closest('[inert]'));
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    const inside = top.els.some((el) => el.contains(document.activeElement));
    if (e.shiftKey && (document.activeElement === first || !inside)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
  });

  /* ---------------- nav ---------------- */
  const nav = $('[data-nav]');
  let lastY = 0;
  function onScroll(y) {
    if (!nav) return;
    nav.classList.toggle('is-scrolled', y > 40);
    const goingDown = y > lastY + 2 && y > 400;
    const goingUp = y < lastY - 2;
    if (!dialogs.length) { if (goingDown) nav.classList.add('is-hidden'); else if (goingUp || y < 400) nav.classList.remove('is-hidden'); }
    lastY = y;
  }
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });

  const menu = $('.menu');
  const burger = $('[data-menu-toggle]');
  setInert(menu, true);
  function openMenu() {
    if (!menu || document.body.classList.contains('menu-open')) return;
    document.body.classList.add('menu-open');
    burger && burger.setAttribute('aria-expanded', 'true');
    burger && burger.setAttribute('aria-label', 'Close menu');
    setInert(menu, false); lock(); pushDialog([burger, menu], closeMenu);
    if (hasGSAP && !reduce) gsap.fromTo('.menu__big', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.06, duration: 1, ease: 'expo.out', delay: 0.25 });
    setTimeout(() => $('.menu__big') && $('.menu__big').focus(), 350);
  }
  function closeMenu() {
    if (!document.body.classList.contains('menu-open')) return;
    document.body.classList.remove('menu-open');
    burger && burger.setAttribute('aria-expanded', 'false');
    burger && burger.setAttribute('aria-label', 'Open menu');
    setInert(menu, true); unlock(); popDialog(closeMenu);
  }
  burger && burger.addEventListener('click', () => (document.body.classList.contains('menu-open') ? closeMenu() : openMenu()));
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
    $$('main > section').forEach((s) => io.observe(s));
  }

  /* ---------------- cursor ---------------- */
  if (fine && !reduce) {
    const c = document.createElement('div');
    c.className = 'cursor';
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<div class="cursor__ring"><span class="cursor__label"></span></div><div class="cursor__dot"></div>';
    document.body.appendChild(c);
    const ring = $('.cursor__ring', c), dot = $('.cursor__dot', c), label = $('.cursor__label', c);
    let x = -100, y = -100, rx = x, ry = y;
    window.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px)`; c.style.opacity = 1; }, { passive: true });
    (function loop() { rx += (x - rx) * 0.16; ry += (y - ry) * 0.16; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor], a, button, input, select, textarea, label');
      const lab = t && t.dataset.cursor;
      c.classList.toggle('is-hover', !!t && !lab);
      c.classList.toggle('is-label', !!lab);
      label.textContent = lab || '';
    });
    document.addEventListener('pointerdown', () => c.classList.add('is-down'));
    document.addEventListener('pointerup', () => c.classList.remove('is-down'));
    document.documentElement.addEventListener('pointerleave', () => (c.style.opacity = 0));
  }

  /* ---------------- magnetic ---------------- */
  if (fine && !reduce) {
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) * 0.28, dy = (e.clientY - r.top - r.height / 2) * 0.35;
        el.style.transition = 'color .5s';
        el.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transition = 'transform .8s cubic-bezier(.22,1,.36,1), color .5s'; el.style.transform = 'translate(0px, 0px)'; });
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
          if (n.tagName === 'EM' || n.tagName.toLowerCase() === 'svg') n.classList.add('w'); else walk(n);
        }
      });
    };
    walk(el);
    el.dataset.splitDone = 1;
    return $$('.w', el);
  }
  function splitChars(el) {
    if (el.dataset.charsDone) return $$('.ch', el);
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.innerHTML = Array.from(text).map((c) => `<span class="ch" aria-hidden="true">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('');
    el.dataset.charsDone = 1;
    return $$('.ch', el);
  }

  /* ---------------- reveals ---------------- */
  function initReveals() {
    if (!hasST || reduce) { $$('[data-reveal]').forEach((e) => { e.style.opacity = 1; e.style.transform = 'none'; }); $$('[data-words] .w').forEach((w) => (w.style.opacity = 1)); return; }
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
      el.firstChild.nodeValue = from;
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
    if (!secs.length || !hasST) return;
    let current = 'ink';
    const set = (name) => {
      if (name === current) return; current = name;
      const t = THEMES[name] || THEMES.ink;
      document.body.classList.toggle('theme-paper', name === 'paper');
      document.body.classList.toggle('theme-royal', name === 'royal');
      gsap.to(document.body, { backgroundColor: t.bg, color: t.fg, duration: reduce ? 0 : 0.9, ease: 'power2.out', overwrite: true });
    };
    secs.forEach((s) => {
      ScrollTrigger.create({ trigger: s, start: 'top 55%', end: 'bottom 55%', onEnter: () => set(s.dataset.theme), onEnterBack: () => set(s.dataset.theme) });
    });
  }

  /* ---------------- chapter indicator + progress ---------------- */
  function initChapters() {
    const secs = $$('[data-chapter]');
    if (!secs.length || !hasST) return;
    const el = document.createElement('div');
    el.className = 'chapter'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span class="chapter__win"><span class="chapter__txt"></span></span><i class="chapter__bar"><b></b></i>';
    document.body.appendChild(el);
    const txt = $('.chapter__txt', el), bar = $('.chapter__bar b', el);
    let cur = '';
    const show = (label) => {
      el.classList.toggle('is-on', !!label);
      if (!label || label === cur) return; cur = label;
      if (reduce) { txt.textContent = label; return; }
      gsap.to(txt, { yPercent: -110, duration: 0.35, ease: 'power3.in', onComplete: () => { txt.textContent = label; gsap.fromTo(txt, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'expo.out' }); } });
    };
    secs.forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top 60%', end: 'bottom 60%', onToggle: (st) => st.isActive && show(s.dataset.chapter) }));
    ScrollTrigger.create({ trigger: document.body, start: 'top top', end: 'bottom bottom', onUpdate: (s) => (bar.style.transform = `scaleX(${s.progress})`) });
    const hero = $('.hero, .cat-hero');
    hero && ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom 60%', onToggle: (st) => st.isActive && (el.classList.remove('is-on'), (cur = '')) });
    // sections with their own progress UI keep the indicator out of the way
    $$('[data-chapter-quiet]').forEach((q) => ScrollTrigger.create({ trigger: q, start: 'top 80%', end: 'bottom 20%', onToggle: (st) => el.classList.toggle('is-quiet', st.isActive) }));
    const foot = $('.footer');
    foot && ScrollTrigger.create({ trigger: foot, start: 'top 70%', onToggle: (st) => el.classList.toggle('is-away', st.isActive) });
  }

  /* ---------------- page transitions ---------------- */
  const pt = $('.pt');
  function leaveTo(url) {
    if (!pt || reduce || !hasGSAP) { location.href = url; return; }
    ss.set('sp-pt', '1');
    pt.classList.add('is-active');
    gsap.timeline({ onComplete: () => (location.href = url) })
      .fromTo(pt, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'expo.inOut' })
      .fromTo($$('.pt svg', pt), { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, stagger: 0.06, duration: 0.6, ease: 'back.out(2)' }, 0.35);
  }
  function enterFromTransition() {
    if (!pt) return false;
    const via = document.documentElement.classList.contains('pt-in');
    ss.del('sp-pt');
    if (!via) return false;
    if (!hasGSAP || reduce) { document.documentElement.classList.remove('pt-in'); return true; }
    gsap.timeline({ delay: 0.15, onComplete: () => { document.documentElement.classList.remove('pt-in'); gsap.set(pt, { clearProps: 'clipPath' }); } })
      .to($$('.pt svg', pt), { scale: 0, rotate: 120, stagger: 0.05, duration: 0.45, ease: 'power3.in' })
      .to(pt, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'expo.inOut' }, '-=0.15');
    return true;
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
    if (url.pathname === location.pathname) return; // same page: hash handling elsewhere
    e.preventDefault();
    closeMenu();
    leaveTo(url.href);
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted && pt) { pt.classList.remove('is-active'); gsap && gsap.set(pt, { clearProps: 'all' }); document.documentElement.classList.remove('pt-in'); } });

  /* ---------------- enquiry store ---------------- */
  const KEY = 'silverpot-enquiry-v1';
  const Store = {
    get() { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } },
    save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} render(); },
    add(id, q = 1) { const o = Store.get(); o[id] = Math.min(9999, (o[id] || 0) + q); Store.save(o); bumpCount(); toast(id); },
    set(id, q) { const o = Store.get(); if (q <= 0) delete o[id]; else o[id] = Math.min(9999, q); Store.save(o); },
    remove(id) { const o = Store.get(); delete o[id]; Store.save(o); },
    has(id) { return !!Store.get()[id]; },
    count() { return Object.keys(Store.get()).filter(productById).length; },
  };
  window.SPEnquiry = Store;
  window.addEventListener('storage', (e) => e.key === KEY && render()); // sync across tabs

  // drawer markup
  const holder = document.createElement('div');
  holder.innerHTML = `
  <div class="drawer-scrim" data-enquiry-close></div>
  <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
    <div class="drawer__head"><h2 id="drawer-title">Your enquiry<sup data-drawer-count>0</sup></h2><button class="icon-btn" data-enquiry-close aria-label="Close enquiry">${ICON.close}</button></div>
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
  document.body.append(...holder.children);
  const drawerEl = $('.drawer');
  setInert(drawerEl, true);

  const body = $('[data-drawer-body]');
  function productById(id) { return window.SP && window.SP.byId[id]; }
  function render() {
    const o = Store.get();
    const ids = Object.keys(o).filter(productById);
    $$('[data-enquiry-count]').forEach((n) => (n.textContent = ids.length));
    $$('.nav__enquiry').forEach((b) => b.setAttribute('aria-label', `Open enquiry, ${ids.length} item${ids.length === 1 ? '' : 's'}`));
    const dc = $('[data-drawer-count]'); if (dc) dc.textContent = ids.length;
    $$('[data-add]').forEach((b) => {
      const inn = !!o[b.dataset.add];
      b.classList.toggle('is-in', inn);
      if (b.classList.contains('pcard__add')) { b.innerHTML = inn ? ICON.check : ICON.plus; b.setAttribute('aria-pressed', inn); }
    });
    if (!body) return;
    if (!ids.length) {
      body.innerHTML = `<div class="drawer__empty"><svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M10 22h100l-10 48H20z"/><path d="M4 22h112M30 22l6-14h48l6 14"/></svg><p><strong>Nothing here yet.</strong><br>Add containers, platters or foil from the catalogue, or just send us a message.</p><a class="link-arrow" href="products.html">Browse the catalogue ${ICON.arrow}</a></div>`;
      return;
    }
    body.innerHTML = ids.map((id) => {
      const p = productById(id);
      return `<div class="ditem" data-id="${esc(id)}">
        <div class="ditem__img"><img src="${esc(p.image)}" alt=""></div>
        <div><div class="ditem__name">${esc(p.title)}</div><div class="ditem__code">${esc(p.familyLabel.toUpperCase())}</div><button type="button" class="ditem__rm" data-rm="${esc(id)}">Remove</button></div>
        <div class="qty"><button type="button" data-step="-1" aria-label="Fewer cartons of ${esc(p.title)}">−</button><input type="number" min="1" max="9999" value="${o[id]}" aria-label="Cartons of ${esc(p.title)}"><button type="button" data-step="1" aria-label="More cartons of ${esc(p.title)}">+</button></div>
      </div>`;
    }).join('') + `<p class="drawer__hint" style="text-align:left">Quantities are in cartons. Not sure? Leave 1 and tell us what you need.</p>`;
  }
  body && body.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]');
    if (rm) {
      const row = rm.closest('.ditem');
      const next = row.nextElementSibling && row.nextElementSibling.querySelector('button') || $('.drawer .icon-btn');
      const done = () => { Store.remove(rm.dataset.rm); next && document.contains(next) ? next.focus() : $('.drawer .icon-btn').focus(); };
      if (hasGSAP && !reduce) gsap.to(row, { opacity: 0, x: 40, duration: 0.35, onComplete: done }); else done();
      return;
    }
    const st = e.target.closest('[data-step]');
    if (st) {
      const row = st.closest('.ditem'); const inp = $('input', row);
      const v = Math.max(1, (parseInt(inp.value) || 1) + parseInt(st.dataset.step));
      inp.value = v; // update in place so focus stays on the stepper
      const o = Store.get(); o[row.dataset.id] = v; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (err) {}
    }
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
    if (document.body.classList.contains('drawer-open')) return;
    closeMenu();
    render();
    document.body.classList.add('drawer-open');
    setInert(drawerEl, false); lock(); pushDialog(drawerEl, closeDrawer);
    setTimeout(() => $('.drawer .icon-btn').focus(), 250);
    if (hasGSAP && !reduce) gsap.from('.ditem, .drawer__empty', { opacity: 0, x: 40, stagger: 0.05, duration: 0.8, ease: 'expo.out', delay: 0.25 });
  }
  function closeDrawer() {
    if (!document.body.classList.contains('drawer-open')) return;
    document.body.classList.remove('drawer-open');
    setInert(drawerEl, true); unlock(); popDialog(closeDrawer);
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-enquiry-open]')) { e.preventDefault(); hideToast(); openDrawer(); return; }
    if (e.target.closest('[data-enquiry-close]')) { closeDrawer(); return; }
    const add = e.target.closest('[data-add]');
    if (add) {
      e.preventDefault(); e.stopPropagation();
      const id = add.dataset.add;
      if (Store.has(id) && add.classList.contains('pcard__add')) Store.remove(id); else Store.add(id, parseInt(add.dataset.qty || 1));
      if (hasGSAP && !reduce) gsap.fromTo(add, { scale: 0.8 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.4)', clearProps: 'scale' });
    }
  });

  function bumpCount() { $$('[data-enquiry-count]').forEach((n) => { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); }); }
  let toastT;
  function toast(id) {
    const p = productById(id); const t = $('.toast'); if (!t || !p) return;
    $('img', t).src = p.image; $('[data-toast-text]', t).textContent = `${p.title} added`;
    t.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(hideToast, 3400);
  }
  function hideToast() { const t = $('.toast'); t && t.classList.remove('is-on'); }

  /* ---------------- preloader: stars fly into the logo ---------------- */
  function runLoader(done) {
    const L = $('[data-loader]');
    const skip = !L || !hasGSAP || reduce || ss.get('sp-seen') || document.documentElement.classList.contains('pt-in');
    if (skip) { L && L.remove(); document.body.classList.remove('is-loading'); done(); return; }
    ss.set('sp-seen', '1');
    lock();
    const yr = $('[data-loader-year]', L); const o = { v: 1997 };
    const stars = $('.loader__stars', L);
    const brand = $('.nav .brand__mark');
    const toLogo = () => {
      if (!brand) return {};
      const a = stars.getBoundingClientRect(), b = brand.getBoundingClientRect();
      return { x: b.left + b.width / 2 - (a.left + a.width / 2), y: b.top + b.height / 2 - (a.top + a.height / 2), scale: b.width / a.width * 1.05 };
    };
    gsap.set(brand, { opacity: 0 });
    const tl = gsap.timeline();
    tl.from($$('.loader__stars svg', L), { scale: 0, rotate: -220, y: (i) => [-80, 60, -40][i], x: (i) => [-120, 0, 120][i], opacity: 0, stagger: 0.12, duration: 1.2, ease: 'back.out(1.6)' })
      .from($$('.loader__count, .loader__label', L), { yPercent: 40, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.2)
      .to(o, { v: new Date().getFullYear(), duration: 1.7, ease: 'power3.inOut', onUpdate: () => (yr.textContent = Math.round(o.v)) }, 0.5)
      .to($('.loader__bar i', L), { scaleX: 1, duration: 1.7, ease: 'power3.inOut' }, 0.5)
      .to($$('.loader__count, .loader__label, .loader__bar', L), { y: -40, opacity: 0, duration: 0.6, ease: 'power3.in', stagger: 0.04 }, '+=0.1')
      .addLabel('out')
      .to($('.loader__bg', L), { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.15, ease: 'expo.inOut' }, 'out')
      .to(stars, { ...toLogo(), duration: 1.15, ease: 'expo.inOut' }, 'out')
      .add(() => { document.body.classList.remove('is-loading'); unlock(); done(); }, 'out+=0.45')
      .set(brand, { opacity: 1 })
      .add(() => L.remove());
    // recompute on resize mid-flight
    window.addEventListener('resize', () => tl.isActive() && tl.progress() < 0.6 && tl.invalidate(), { once: true });
  }

  /* ---------------- misc ---------------- */
  $$('[data-year]').forEach((n) => (n.textContent = new Date().getFullYear()));
  if (hasST && document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());

  window.SPCore = { $, $$, esc, lenis, reduce, fine, hasGSAP, hasST, splitWords, splitChars, initReveals, initThemes, initChapters, runLoader, enterFromTransition, ICON, scrollToTarget, render, openDrawer, closeDrawer, setInert, pushDialog, popDialog, lock, unlock };
  render();
})();
