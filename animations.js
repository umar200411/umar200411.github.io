/* ==========================================================================
   Motion layer: GSAP (ScrollTrigger, Flip).
   Driven by data attributes in the HTML:
     (reveals are CSS + IntersectionObserver in script.js; the hero entrance is CSS only,
      so the hero text is painted straight away and LCP never waits for this file)
     data-magnetic      subtle magnetic pull (fine pointers only)
     data-type-lines    terminal lines type out once
     data-journey       vertical line draws on scroll; items fade in as it reaches them
     data-process-line  connecting line draws through the process steps
   Progressive enhancement: if this file or the libraries fail to load, or the visitor
   prefers reduced motion, script.js keeps its CSS-based fallback and all content is visible.
   Only transform and opacity are animated (plus the SVG stroke draw in the State Lab).
   ========================================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { gsap, ScrollTrigger, Flip } = window;
  if (reduced || !gsap || !ScrollTrigger) return;
  gsap.registerPlugin(...[ScrollTrigger, Flip].filter(Boolean));

  /* ---------- Global timing tokens: tweak motion here ---------- */
  const light = matchMedia('(hover: none), (max-width: 767px)').matches;     // touch / small screens
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches && !light;
  const MOTION = {
    ease: 'power3.out',
    duration: light ? 0.55 : 0.8,      // 0.6–0.9s on desktop, shorter on touch
    stagger: light ? 0.06 : 0.07,      // 0.06–0.08s
    offset: light ? 14 : 24,           // reveal distance in px (24 max)
    start: 'top 88%'                   // when reveals fire
  };
  gsap.defaults({ ease: MOTION.ease, duration: MOTION.duration });

  const motion = window.PortfolioMotion = { active: true, tokens: MOTION };
  root.classList.add('gsap');
  const make = (tag, className) => { const el = document.createElement(tag); el.className = className; el.setAttribute('aria-hidden', 'true'); return el; };
  const clear = 'opacity,transform,transition';

  /* ---------- 1. Scrolling stays native ---------- */
  // (Smooth-scroll libraries delay every wheel and trackpad movement; native scrolling with CSS
  // scroll-behavior and scroll-padding is instant and still smooth for anchor links.)
  motion.scrollTo = target => {
    if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'smooth' });
    else target.scrollIntoView({ behavior: 'smooth' });
  };

  /* ---------- 5. Depot containers: staggered drop-in ---------- */
  const pile = document.querySelector('.depot-container-pile');
  // The layer loads after the page, so only boxes still below the fold get the drop-in.
  if (pile && pile.getBoundingClientRect().top > innerHeight) {
    // Only the visual box moves; the measured containers and click targets stay put.
    gsap.from(pile.querySelectorAll('.depot-box'), {
      y: -26, duration: 0.7, stagger: 0.06, clearProps: 'transform',
      scrollTrigger: { trigger: pile, start: 'top 90%', once: true }
    });
  }

  /* ---------- 4. Projects: Flip-animated filtering ---------- */
  let filterTimeline = null;
  motion.filterProjects = (cards, matches) => {
    filterTimeline?.progress(1);
    const list = cards[0]?.parentElement;
    if (!list || !Flip) return false;
    const leaving = cards.filter(card => !card.hidden && !matches(card));
    const entering = cards.filter(card => card.hidden && matches(card));
    filterTimeline = gsap.timeline({ onComplete: () => ScrollTrigger.refresh() });
    if (leaving.length) filterTimeline.to(leaving, { opacity: 0, scale: 0.97, duration: 0.25, ease: 'power2.in', transition: 'none' });
    filterTimeline.add(() => {
      const staying = [...list.children].filter(el => !el.hidden && !leaving.includes(el));
      const state = Flip.getState(staying);
      leaving.forEach(card => { card.hidden = true; gsap.set(card, { clearProps: clear }); });
      entering.forEach(card => { card.hidden = false; card.dataset.revealed = 'true'; card.classList.add('in-view'); });
      gsap.set(staying, { transition: 'none' });
      filterTimeline.add(Flip.from(state, { duration: 0.6, ease: MOTION.ease, onComplete: () => gsap.set(staying, { clearProps: 'transform,transition' }) }));
      if (entering.length) filterTimeline.add(gsap.fromTo(entering, { opacity: 0, y: MOTION.offset, transition: 'none' }, { opacity: 1, y: 0, duration: 0.6, stagger: MOTION.stagger, clearProps: clear }), 0.1);
    });
    return true;
  };

  /* ---------- 6. release.sh: type the lines once ---------- */
  document.querySelectorAll('[data-type-lines]').forEach(term => {
    const rows = [...term.querySelectorAll('p')].map(p => {
      const node = [...p.childNodes].filter(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim()).pop();
      return { p, node, text: node ? node.textContent : '' };
    }).filter(row => row.node);
    if (!rows.length) return;
    const last = rows[rows.length - 1];
    let cursor = null;
    if (last.text.endsWith('_')) {       // the trailing "_" becomes a blinking cursor (same text)
      last.text = last.text.slice(0, -1);
      cursor = document.createElement('span');
      cursor.className = 'term-cursor';
      cursor.textContent = '_';
      last.node.after(cursor);
    }
    rows.forEach(row => { row.node.textContent = ''; });
    gsap.set(rows.map(row => row.p), { opacity: 0 });
    ScrollTrigger.create({
      trigger: term, start: 'top 85%', once: true,
      onEnter: () => {
        const typing = gsap.timeline();
        rows.forEach(row => {
          const typed = { n: 0 };
          typing.set(row.p, { opacity: 1 })
            .to(typed, { n: row.text.length, duration: Math.max(0.3, row.text.length * 0.035), ease: 'none', onUpdate: () => { row.node.textContent = row.text.slice(0, Math.round(typed.n)); } })
            .to({}, { duration: 0.14 });
        });
        typing.add(() => cursor?.classList.add('is-blinking'));
      }
    });
  });

  /* ---------- 7. Journey: line draws, roles fade in as it reaches them ---------- */
  const journey = document.querySelector('[data-journey]');
  if (journey) {
    journey.prepend(make('div', 'journey-track'), make('div', 'journey-line'));
    gsap.fromTo(journey.querySelector('.journey-line'), { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: journey, start: 'top 75%', end: 'bottom 75%', scrub: 0.6 } });
  }

  /* ---------- 8. Process: a connecting line draws through the steps ---------- */
  const processGrid = document.querySelector('[data-process-line]');
  if (processGrid) {
    gsap.matchMedia().add('(min-width: 1200px)', () => {
      const line = make('div', 'process-line');
      processGrid.prepend(line);
      gsap.fromTo(line, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: processGrid, start: 'top 85%', end: 'top 35%', scrub: 0.6 } });
      return () => line.remove();
    });
  }

  /* ---------- 9. State Lab: crossfades, spinner → check, shake, flow highlight ---------- */
  const demo = document.querySelector('.state-demo');
  if (demo) {
    const dot = demo.querySelector('.state-status-dot');
    const status = demo.querySelector('.state-status');
    const body = demo.querySelector('.state-demo-body');
    const flow = [...document.querySelectorAll('.state-flow article')];
    dot?.insertAdjacentHTML('beforeend', '<svg class="state-icon" viewBox="0 0 28 28" aria-hidden="true" focusable="false"><circle class="state-spinner" cx="14" cy="14" r="11" pathLength="100"/><path class="state-check" d="M10.6 14.2l2.3 2.3 4.5-4.9" pathLength="1"/></svg>');
    const spinner = demo.querySelector('.state-spinner');
    const check = demo.querySelector('.state-check');
    const spin = spinner ? gsap.to(spinner, { rotation: 360, svgOrigin: '14 14', duration: 0.9, ease: 'none', repeat: -1, paused: true }) : null;
    let flowTimeline = null;
    const highlight = index => flow.forEach((article, i) => article.classList.toggle('is-lit', i === index));
    motion.labState = (state, apply) => {
      gsap.killTweensOf(status);
      gsap.timeline()
        .to(status, { opacity: 0, y: -6, duration: 0.18, ease: 'power2.in' })
        .add(apply)
        .fromTo(status, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4, clearProps: 'opacity,transform' });
      flowTimeline?.kill();
      if (state === 'loading') {
        spin?.play();
        gsap.to(spinner, { opacity: 1, duration: 0.2 });
        gsap.set(check, { opacity: 0 });
        flowTimeline = gsap.timeline().add(() => highlight(0)).add(() => highlight(1), 0.55);
      } else {
        spin?.pause();
        gsap.to(spinner, { opacity: 0, duration: 0.25 });
        if (state === 'success') {
          gsap.fromTo(dot, { scale: 0.6 }, { scale: 1.7, duration: 0.5, ease: 'back.out(2.5)' });
          gsap.fromTo(check, { opacity: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.45, delay: 0.15, ease: 'power2.out' });
                    highlight(2);
          flowTimeline = gsap.timeline({ delay: 1.6 }).add(() => highlight(-1));
        } else {
          gsap.to(dot, { scale: 1, duration: 0.3 });
          gsap.to(check, { opacity: 0, duration: 0.2 });
                    highlight(-1);
          if (state === 'error') gsap.fromTo(body, { x: 0 }, { keyframes: { x: [0, -7, 6, -4, 3, 0] }, duration: 0.45, ease: 'power2.out', clearProps: 'transform' });
        }
      }
    };
  }

  /* ---------- 10. Marquees stay on their CSS animation (compositor only, no per-frame JS) ---------- */

  /* ---------- 11. Magnetic primary CTAs (fine pointers only) ---------- */
  if (finePointer) {
    document.querySelectorAll('[data-magnetic]').forEach(el => {
      const toX = gsap.quickTo(el, 'x', { duration: 0.5, ease: MOTION.ease });
      const toY = gsap.quickTo(el, 'y', { duration: 0.5, ease: MOTION.ease });
      el.addEventListener('pointermove', event => {
        const box = el.getBoundingClientRect();
        toX((event.clientX - box.left - box.width / 2) * 0.18);
        toY((event.clientY - box.top - box.height / 2) * 0.25);
      }, { passive: true });
      el.addEventListener('pointerleave', () => { toX(0); toY(0); });
    });
  }

  /* ---------- Keep trigger positions right as images and fonts arrive ---------- */
  let refreshTimer = 0;
  // A refresh briefly restores the scroll position, which would cut short a smooth scroll in
  // progress (e.g. after clicking a menu link), so it waits until scrolling has settled.
  let lastScroll = 0;
  addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
  const refreshSoon = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => (performance.now() - lastScroll < 400 ? refreshSoon() : ScrollTrigger.refresh()), 200);
  };
  document.querySelectorAll('img').forEach(img => { if (!img.complete) img.addEventListener('load', refreshSoon, { once: true }); });
  window.addEventListener('load', refreshSoon);
  document.fonts?.ready.then(refreshSoon);
  motion.destroy = () => { ScrollTrigger.getAll().forEach(trigger => trigger.kill()); };
})();
