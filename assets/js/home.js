/* Silver Pot — homepage choreography */
(function () {
  const { $, $$, reduce, hasGSAP, initReveals, initThemes, initChapters, runLoader, enterFromTransition, splitChars, scrollToTarget } = window.SPCore;
  const SP = window.SP;

  /* ---------- build collection panels' chips + stages from data ---------- */
  $$('.panel--family').forEach((panel) => {
    const fam = panel.dataset.family;
    const items = SP.products.filter((p) => p.family === fam);
    const chips = $('.panel__chips', panel);
    if (chips) chips.innerHTML = items.map((p) => `<li><a class="chip" href="products.html#${encodeURIComponent(p.id)}">${p.code}${p.variant && p.variant !== p.code && p.family === 'containers' ? ' · ' + p.variant : ''}</a></li>`).join('');
    const cnt = $('.panel__count', panel);
    if (cnt) cnt.textContent = `${String(items.length).padStart(2, '0')} ${fam === 'foil' ? 'formats' : fam === 'platters' ? 'sizes' : 'models'}`;
  });

  /* ---------- hero foil ---------- */
  const foilEl = $('[data-foil]');
  const foil = foilEl && window.FoilCanvas ? window.FoilCanvas(foilEl, { quality: innerWidth < 700 ? 0.45 : 0.55 }) : null;

  if (!hasGSAP) return;

  /* ---------- hero intro ---------- */
  const word = $('[data-chars]');
  const chars = word && !reduce ? splitChars(word) : [];
  function heroIntro(delay = 0) {
    if (reduce) return;
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay });
    tl.from(chars, { yPercent: 120, rotateX: -80, opacity: 0, duration: 1.5, stagger: 0.045 }, 0)
      .from('.hero__title .line:not(:first-child) > span', { yPercent: 115, rotate: 3, duration: 1.6, stagger: 0.1 }, 0.18)
      .from('.hero__eyebrow', { opacity: 0, y: 20, duration: 1 }, 0.2)
      .from('.hero__star', { scale: 0, rotate: -200, duration: 1.4, ease: 'back.out(2)' }, 0.5)
      .from('.hero__lede, .hero__cta > *', { opacity: 0, y: 30, duration: 1.2, stagger: 0.08 }, 0.55)
      .from('.hero__meta', { opacity: 0, duration: 1 }, 0.8)
      .from('.nav .brand > span, .nav__links, .nav__right', { opacity: 0, y: -20, duration: 1, stagger: 0.08 }, 0.4);
    // a glint runs across the letters once they land
    chars.length && tl.to(chars, { color: '#fff9c4', duration: 0.18, stagger: 0.04, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 1.3);
  }

  // hero scroll: foil irons out, text drifts
  if (!reduce) {
    gsap.to('.hero__inner', { yPercent: -18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => foil && foil.set('calm', s.progress * 0.85) });
    gsap.to('.hero__star', { rotate: 360, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 } });
  }

  /* ---------- marquee with velocity ---------- */
  const track = $('.marquee__track');
  if (track && !reduce) {
    const g = $('.marquee__group', track);
    track.appendChild(g.cloneNode(true));
    let x = 0, speed = 1, dir = -1;
    const w = () => g.getBoundingClientRect().width;
    let gw = w(); addEventListener('resize', () => (gw = w()));
    const sk = { v: 0 };
    const skew = gsap.quickTo(sk, 'v', { duration: 0.6, ease: 'power3' });
    ScrollTrigger.create({ onUpdate: (s) => { const v = s.getVelocity(); dir = v < 0 ? 1 : -1; speed = 1 + Math.min(Math.abs(v) / 300, 10); skew(gsap.utils.clamp(-8, 8, v / -300)); } });
    gsap.ticker.add(() => { x += dir * speed * 0.9; speed += (1 - speed) * 0.05; if (x <= -gw) x += gw; if (x > 0) x -= gw; track.style.transform = `translate3d(${x}px,0,0) skewX(${sk.v}deg)`; });
  }

  /* ---------- anatomy (sticky + steps) ---------- */
  const ana = $('.anatomy');
  if (ana) {
    const steps = $$('.anatomy__step', ana), rail = $$('.anatomy__rail li', ana);
    const bar = $('.anatomy__progress i', ana);
    let last = -1;
    const setStep = (i) => {
      if (i === last) return; last = i;
      steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
      rail.forEach((s, k) => s.classList.toggle('is-active', k === i));
    };
    setStep(0);
    if (!reduce) {
      ScrollTrigger.create({
        trigger: ana, start: 'top top', end: 'bottom bottom', scrub: true,
        onUpdate: (s) => {
          const p = s.progress;
          window.SPAnatomy && window.SPAnatomy.set(p);
          bar && (bar.style.transform = `scaleX(${p})`);
          setStep(Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999)));
        },
      });
      gsap.from('.anatomy__head .line > span', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: ana, start: 'top 60%' } });
    }
  }

  /* ---------- collection horizontal ---------- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
    const pin = $('.collection__pin'), tr = $('.collection__track');
    if (!pin || !tr) return;
    const dist = () => tr.scrollWidth - innerWidth;
    const tween = gsap.to(tr, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
    $$('.panel--family', tr).forEach((panel) => {
      const imgs = $$('.panel__stage img', panel);
      imgs.forEach((img, i) => {
        gsap.fromTo(img, { xPercent: 30 + i * 25, rotate: (i - 1) * 8, scale: 0.85 }, { xPercent: -10 - i * 12, rotate: (i - 1) * -4, scale: 1, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      });
      const num = $('.panel__bgnum', panel);
      num && gsap.fromTo(num, { xPercent: 35 }, { xPercent: -35, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      gsap.from($$('.panel__title, .panel__blurb, .panel__chips li', panel), { opacity: 0, y: 40, stagger: 0.03, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: panel, containerAnimation: tween, start: 'left 70%' } });
    });
  });
  mm.add('(max-width: 900px)', () => {
    $$('.panel__stage img').forEach((img, i) => gsap.from(img, { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: img, start: 'top 90%' } }));
  });

  /* ---------- service media reveal ---------- */
  if (!reduce) {
    gsap.to('.service__media', { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: { trigger: '.service__media', start: 'top 85%', end: 'top 25%', scrub: true } });
    gsap.fromTo('.service__media img', { yPercent: -10, scale: 1.15 }, { yPercent: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.service__media', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.sectors li', { opacity: 0, x: -30, stagger: 0.07, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.sectors', start: 'top 85%' } });
    gsap.from('.rcard', { opacity: 0, y: 80, rotate: 2, stagger: 0.1, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.range__grid', start: 'top 85%' } });
    gsap.fromTo('.story__year', { xPercent: 20 }, { xPercent: -20, ease: 'none', scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.timeline li', { opacity: 0, x: 30, stagger: 0.12, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.timeline', start: 'top 80%' } });
    gsap.from('.pillar', { opacity: 0, y: 40, stagger: 0.1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.pillars', start: 'top 85%' } });
    gsap.from('.promise__item', { opacity: 0, y: 30, stagger: 0.1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.promise', start: 'top 90%' } });

    // recycle loop draws itself
    const arc = $('.recycle__loop .arc');
    if (arc) {
      const len = arc.getTotalLength();
      gsap.fromTo(arc, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.recycle', start: 'top 70%', end: 'center 40%', scrub: true } });
      gsap.to('.recycle__loop svg .spin', { rotate: 360, transformOrigin: '50% 50%', ease: 'none', duration: 40, repeat: -1 });
    }
    gsap.from('.recycle__steps li', { opacity: 0, y: 20, stagger: 0.1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.recycle__steps', start: 'top 85%' } });

    // big CTA stars float
    $$('.bigcta__stars svg').forEach((s, i) => {
      gsap.fromTo(s, { y: 120 + i * 30, rotate: -40 }, { y: -160 - i * 40, rotate: 60 + i * 20, ease: 'none', scrollTrigger: { trigger: '.bigcta', start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.from('.bigcta__title .line > span', { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.bigcta', start: 'top 70%' } });

    // footer wordmark
    gsap.from('.footer__word span', { yPercent: 100, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.04, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.footer__word', start: 'top 95%' } });
  }

  /* ---------- contact form → mailto ---------- */
  const cf = $('[data-contact-form]');
  cf && cf.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(cf);
    const body = [`Name: ${f.get('name')}`, f.get('company') ? `Company: ${f.get('company')}` : '', `Email: ${f.get('email')}`, f.get('phone') ? `Phone: ${f.get('phone')}` : '', `Interested in: ${f.get('interest')}`, '', f.get('message')].filter(Boolean).join('\n');
    const via = e.submitter && e.submitter.dataset.via;
    if (via === 'whatsapp') window.open(`https://wa.me/971508494521?text=${encodeURIComponent('Hello Silver Pot,\n\n' + body)}`, '_blank', 'noopener');
    else window.location.href = `mailto:info@silverpot.org?subject=${encodeURIComponent('Website enquiry: ' + f.get('interest'))}&body=${encodeURIComponent(body)}`;
  });

  /* ---------- range cards open enquiry ---------- */
  $$('[data-range]').forEach((c) => c.addEventListener('click', () => {
    const sel = $('[data-contact-form] select'); if (sel) sel.value = c.dataset.range;
    scrollToTarget(document.getElementById('contact'));
    setTimeout(() => $('#c-msg') && $('#c-msg').focus({ preventScroll: true }), 900);
  }));

  /* ---------- boot ---------- */
  // pins change the page height, so a #hash in the URL is resolved only once they exist
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function toHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && id !== 'top' ? document.getElementById(id) : null;
    if (!el) return;
    ScrollTrigger.refresh();
    scrollToTarget(el, { immediate: true, duration: 0 });
    if (!window.SPCore.lenis) el.scrollIntoView();
  }
  initReveals();
  initThemes();
  initChapters();
  const viaTransition = enterFromTransition();
  runLoader(() => { heroIntro(viaTransition ? 0.45 : 0); ScrollTrigger.refresh(); toHash(); });
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
