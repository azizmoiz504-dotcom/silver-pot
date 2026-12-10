/* Silver Pot — catalogue: filter, search, quick view, deep links */
(function () {
  const { $, $$, esc, reduce, hasGSAP, fine, ICON, initReveals, scrollToTarget, setInert, pushDialog, popDialog, lock, unlock, enterFromTransition } = window.SPCore;
  const SP = window.SP;
  const grid = $('[data-grid]');
  const state = { filter: 'all', q: '', list: [] };

  // foil band
  const foilEl = $('[data-foil]');
  const foil = foilEl && window.FoilCanvas ? window.FoilCanvas(foilEl, { quality: 0.5, calm: 0.25 }) : null;

  // counts
  const counts = { all: SP.products.length };
  SP.products.forEach((p) => (counts[p.family] = (counts[p.family] || 0) + 1));
  $$('[data-filter]').forEach((b) => ($('sup', b).textContent = counts[b.dataset.filter]));
  $('[data-total]').textContent = `${SP.products.length} products · 3 families`;

  function card(p) {
    const abs = new URL(p.image, location.href).href; // absolute, so the CSS mask resolves the same everywhere
    return `<article class="pcard" data-id="${esc(p.id)}">
      <button type="button" class="pcard__hit" data-cursor="View" aria-label="Quick view: ${esc(p.title)}"></button>
      <div class="pcard__top"><span class="pcard__code">${esc(p.code)}</span><span class="pcard__fam">${esc(SP.families[p.family].label)}</span></div>
      <div class="pcard__img"><span class="pcard__pic" style="--m:url('${esc(abs)}')"><img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy"></span></div>
      <div class="pcard__foot">
        <h3 class="pcard__name">${esc(p.family === 'foil' ? `${p.name}` : p.name)}</h3>
        <div class="pcard__tags">${p.family === 'foil' ? `<span>${esc(p.width)}</span><span>${esc(p.length)}</span>` : ''}${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}${p.placeholder ? '<span>Photo soon</span>' : ''}</div>
      </div>
      <button class="pcard__add" data-add="${esc(p.id)}" aria-label="Add ${esc(p.title)} to enquiry">${ICON.plus}</button>
    </article>`;
  }

  function matches(p) {
    if (state.filter !== 'all' && p.family !== state.filter) return false;
    if (!state.q) return true;
    const hay = [p.title, p.code, p.name, p.variant, p.width, p.length, p.familyLabel, ...p.tags].join(' ').toLowerCase().replace(/\s+/g, ' ');
    return state.q.toLowerCase().split(/\s+/).filter(Boolean).every((t) => hay.includes(t) || hay.replace(/ /g, '').includes(t));
  }

  function render(animate = true) {
    state.list = SP.products.filter(matches);
    let html = '';
    if (!state.list.length) html = `<div class="empty"><p><strong>No products match “${esc(state.q)}”.</strong></p><p>Try a code like 8342 or a width like 45 cm, or <button class="link-arrow" data-enquiry-open>ask us directly</button>.</p></div>`;
    else if (state.filter === 'all' && !state.q) {
      Object.keys(SP.families).forEach((f) => {
        const items = state.list.filter((p) => p.family === f);
        html += `<div class="catgroup-title" id="${f}"><h2>${SP.families[f].index} · ${SP.families[f].label}</h2><span>${items.length} items</span></div>` + items.map(card).join('');
      });
    } else html = state.list.map(card).join('');
    grid.innerHTML = html;
    window.SPCore.render(); // sync add-button states
    if (animate && hasGSAP && !reduce) gsap.from($$('.pcard, .catgroup-title', grid), { opacity: 0, y: 50, duration: 1, ease: 'expo.out', stagger: { each: 0.035, from: 'start' }, clearProps: 'opacity,transform' });
    window.ScrollTrigger && ScrollTrigger.refresh();
  }

  // where the grid starts: the bottom of the hero (sticky elements report unreliable offsetTop values)
  const gridTop = () => { const h = $('.cat-hero'); return h.offsetTop + h.offsetHeight; };

  // filters
  const pill = $('.filters__pill');
  function movePill() {
    const a = $('[data-filter].is-active'); if (!a || !pill) return;
    pill.style.width = a.offsetWidth + 'px';
    pill.style.transform = `translateX(${a.offsetLeft - 5}px)`;
  }
  function setFilter(f, scroll) {
    state.filter = f;
    $$('[data-filter]').forEach((b) => { const on = b.dataset.filter === f; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
    movePill(); render();
    if (scroll) scrollToTarget(gridTop());
  }
  $$('[data-filter]').forEach((b) => b.addEventListener('click', () => { setFilter(b.dataset.filter, true); history.replaceState(null, '', b.dataset.filter === 'all' ? location.pathname : '#' + b.dataset.filter); }));
  window.addEventListener('resize', movePill);
  document.fonts && document.fonts.ready.then(movePill);

  let st;
  $('[data-search]').addEventListener('input', (e) => { clearTimeout(st); st = setTimeout(() => { state.q = e.target.value.trim(); render(); }, 140); });

  // card tilt + open
  grid.addEventListener('pointermove', (e) => {
    if (!fine || reduce) return;
    const c = e.target.closest('.pcard'); if (!c) return;
    const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
    c.style.setProperty('--rx', (0.5 - y) * 8 + 'deg'); c.style.setProperty('--ry', (x - 0.5) * 10 + 'deg');
  });
  grid.addEventListener('pointerout', (e) => { const c = e.target.closest('.pcard'); if (c && !c.contains(e.relatedTarget)) { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); } });
  grid.addEventListener('click', (e) => { const h = e.target.closest('.pcard__hit'); if (h) openQV(h.closest('.pcard').dataset.id); });

  // quick view
  const qv = $('[data-qv]'), qvPanel = $('.qv__panel', qv); let cur = null;
  setInert(qv, true);
  function fillQV(p) {
    cur = p;
    const img = $('[data-qv-img]'); img.src = p.image; img.alt = p.title;
    $('[data-qv-code]').textContent = `${SP.families[p.family].index} · ${p.familyLabel} · ${p.code}`;
    $('[data-qv-title]').textContent = p.title;
    $('[data-qv-desc]').textContent = p.description;
    $('[data-qv-specs]').innerHTML = p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('[data-qv-thumbs]').innerHTML = p.images.length > 1 ? p.images.map((s, i) => `<button class="${i ? '' : 'is-active'}" data-src="${esc(s)}" aria-label="Photo ${i + 1}"><img src="${esc(s)}" alt=""></button>`).join('') : '';
    $('[data-qv-qty]').value = (window.SPEnquiry.get()[p.id]) || 1;
    syncAdd();
    if (hasGSAP && !reduce) { gsap.fromTo(img, { opacity: 0, scale: 0.9, rotate: -3 }, { opacity: 1, scale: 1, rotate: 0, duration: 1, ease: 'expo.out' }); gsap.from('.qv__info > *', { opacity: 0, y: 20, stagger: 0.04, duration: 0.8, ease: 'expo.out' }); }
  }
  function syncAdd() { const b = $('[data-qv-add]'); const inn = cur && window.SPEnquiry.has(cur.id); b.firstChild.nodeValue = inn ? 'Update enquiry ' : 'Add to enquiry '; }
  function openQV(id) {
    const p = SP.byId[id]; if (!p) return;
    fillQV(p);
    if (qv.classList.contains('is-open')) return;
    qv.classList.add('is-open'); setInert(qv, false); lock(); pushDialog(qvPanel, closeQV);
    history.replaceState(null, '', '#' + encodeURIComponent(id));
    setTimeout(() => $('.qv__close').focus(), 50);
  }
  function closeQV() {
    if (!qv.classList.contains('is-open')) return;
    qv.classList.remove('is-open'); setInert(qv, true); unlock();
    history.replaceState(null, '', location.pathname + (state.filter !== 'all' ? '#' + state.filter : ''));
    // return focus to the card for the product last shown (it may differ from the one opened)
    const card = cur && grid.querySelector(`.pcard[data-id="${CSS.escape(cur.id)}"] .pcard__hit`);
    popDialog(closeQV);
    card && card.focus({ preventScroll: true });
  }
  function step(d) {
    const list = state.list.length ? state.list : SP.products;
    const i = list.indexOf(cur); const n = list[(i + d + list.length) % list.length];
    fillQV(n); history.replaceState(null, '', '#' + encodeURIComponent(n.id));
  }
  qv.addEventListener('click', (e) => {
    if (e.target.closest('[data-qv-close]')) return closeQV();
    if (e.target.closest('[data-qv-prev]')) return step(-1);
    if (e.target.closest('[data-qv-next]')) return step(1);
    const t = e.target.closest('[data-src]');
    if (t) { $$('[data-src]', qv).forEach((b) => b.classList.toggle('is-active', b === t)); const img = $('[data-qv-img]'); img.src = t.dataset.src; return; }
    const s = e.target.closest('[data-qv-step]');
    if (s) { const inp = $('[data-qv-qty]'); inp.value = Math.max(1, (parseInt(inp.value) || 1) + parseInt(s.dataset.qvStep)); return; }
    if (e.target.closest('[data-qv-add]')) {
      const q = Math.max(1, parseInt($('[data-qv-qty]').value) || 1);
      if (window.SPEnquiry.has(cur.id)) window.SPEnquiry.set(cur.id, q); else window.SPEnquiry.add(cur.id, q);
      syncAdd();
      const btn = $('[data-qv-add]'); if (hasGSAP) gsap.fromTo(btn, { scale: 0.94 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    }
  });
  // zoom
  const media = $('[data-qv-media]');
  media.addEventListener('pointermove', (e) => {
    if (!fine) return;
    const r = media.getBoundingClientRect(); const img = $('[data-qv-img]');
    img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    img.style.transform = 'scale(1.7)';
  });
  media.addEventListener('pointerleave', () => ($('[data-qv-img]').style.transform = ''));
  // arrow keys page through products (Escape is handled by the shared dialog stack)
  document.addEventListener('keydown', (e) => {
    if (!qv.classList.contains('is-open') || document.body.classList.contains('drawer-open')) return;
    if (e.target.matches('input, textarea, select')) return;
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });

  // footer jump links
  $$('[data-jump]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); setFilter(a.dataset.jump, true); }, true));

  // hash routing
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return;
    if (SP.families[h]) { setFilter(h, false); setTimeout(() => scrollToTarget(gridTop()), 300); }
    else if (SP.byId[h]) openQV(h);
  }

  /* ---------- hero orbit: a slow carousel of product cut-outs (desktop) ---------- */
  const ring = $('[data-orbit]');
  if (ring && hasGSAP && !reduce && matchMedia('(min-width: 1001px)').matches) {
    const pick = ['8576-3', '6586', 'F30-150', '83166', '65220', 'PROMO-CF', '8342', 'F45-37'].map((id) => SP.byId[id]).filter((p) => p && !p.placeholder);
    ring.innerHTML = pick.map((p) => `<div class="orbit__item"><img src="${esc(p.image)}" alt=""></div>`).join('');
    const items = $$('.orbit__item', ring);
    const o = { a: 0, tx: 0, ty: 0, x: 0, y: 0 };
    let R = 0; const size = () => (R = ring.offsetWidth * 0.42); size(); addEventListener('resize', size);
    addEventListener('pointermove', (e) => { o.tx = (e.clientY / innerHeight - 0.5) * -10; o.ty = (e.clientX / innerWidth - 0.5) * 14; }, { passive: true });
    let on = true; new IntersectionObserver((es) => (on = es[0].isIntersecting)).observe(ring.parentNode);
    gsap.from(ring.parentNode, { opacity: 0, scale: 0.6, duration: 2.2, ease: 'expo.out', delay: 0.5 });
    gsap.ticker.add((t, dt) => {
      if (!on) return;
      o.a += dt * 0.012; o.x += (o.tx - o.x) * 0.05; o.y += (o.ty - o.y) * 0.05;
      ring.style.transform = `rotateX(${-20 + o.x}deg) rotateY(${o.y}deg) rotateZ(6deg)`;
      items.forEach((it, i) => {
        const a = o.a + (i / items.length) * 360, r = (a * Math.PI) / 180, z = Math.cos(r);
        it.style.transform = `rotateY(${a}deg) translateZ(${R}px) rotateY(${-a}deg) scale(${0.75 + 0.25 * (z + 1) / 2})`;
        it.style.opacity = (0.35 + 0.65 * (z + 1) / 2).toFixed(3);
        it.style.filter = z < -0.2 ? `blur(${((-z - 0.2) * 3).toFixed(2)}px)` : 'none';
      });
    });
  }

  // intro
  render(false);
  movePill();
  const viaTransition = enterFromTransition();
  if (hasGSAP && !reduce) {
    const d = viaTransition ? 0.45 : 0;
    gsap.from('.cat-hero h1 .line > span', { yPercent: 115, rotate: 3, duration: 1.6, ease: 'expo.out', stagger: 0.1, delay: 0.1 + d });
    gsap.from('.cat-hero .eyebrow, .cat-hero__row > *', { opacity: 0, y: 24, duration: 1.2, ease: 'expo.out', stagger: 0.08, delay: 0.4 + d });
    gsap.from('.nav > *', { opacity: 0, y: -20, duration: 1, stagger: 0.08, ease: 'expo.out', delay: 0.2 + d });
    gsap.from($$('.pcard, .catgroup-title', grid), { opacity: 0, y: 70, duration: 1.2, ease: 'expo.out', stagger: 0.04, delay: 0.6 + d, clearProps: 'opacity,transform' });
    ScrollTrigger.create({ trigger: '.cat-hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => foil && foil.set('calm', 0.25 + s.progress * 0.7) });
    $$('.bigcta__stars svg').forEach((s, i) => gsap.fromTo(s, { y: 120, rotate: -40 }, { y: -160, rotate: 60, ease: 'none', scrollTrigger: { trigger: '.bigcta', start: 'top bottom', end: 'bottom top', scrub: true } }));
    gsap.from('.bigcta__title .line > span', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.bigcta', start: 'top 70%' } });
  }
  initReveals();
  setTimeout(route, 200);
  window.addEventListener('hashchange', route);
})();
