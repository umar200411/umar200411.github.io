// The inline head script normally adds `js` before first paint; keep reveals off if its
// slow-network fallback already showed the content.
if (!window.__revealFallback) document.documentElement.classList.add('js');
window.__siteReady = true;

const header = document.querySelector('.site-header');
const menuButton = document.querySelector('.nav-toggle');
const menu = document.querySelector('.nav-links');
const progress = document.querySelector('.scroll-progress span');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const coarsePointer = window.matchMedia('(hover: none), (pointer: coarse)');
const heroSection = document.querySelector('.depot-page');

// ---------- Light / dark theme ----------
// The head script already applied the saved choice (or the system setting) before first paint.
const rootElement = document.documentElement;
const themeMeta = document.querySelector('meta[name="theme-color"]');
const themeColors = { dark: '#05070f', light: '#f4f6fb' };
const systemPrefersLight = window.matchMedia('(prefers-color-scheme: light)');
const savedTheme = () => {
  try { return localStorage.getItem('theme'); } catch { return null; }
};
function applyTheme(theme) {
  rootElement.setAttribute('data-theme', theme);
  themeMeta?.setAttribute('content', themeColors[theme]);
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  document.querySelectorAll('.theme-toggle').forEach(button => {
    button.setAttribute('aria-label', label);
    button.title = label;
  });
  document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}
applyTheme(rootElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
document.addEventListener('click', event => {
  const button = event.target.closest?.('.theme-toggle');
  if (!button) return;
  const next = rootElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('theme', next); } catch { /* private mode: the choice lasts for this page only */ }
  // Phones switch instantly: the circular reveal snapshots the whole page, which is slow to respond on touch devices.
  if (!document.startViewTransition || reduceMotion.matches || coarsePointer.matches) {
    applyTheme(next);
    return;
  }
  // The new theme spreads out in a circle from the button.
  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(() => applyTheme(next));
  transition.ready.then(() => {
    rootElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.22, .8, .25, 1)', pseudoElement: '::view-transition-new(root)' }
    );
  }).catch(() => {});
});
const followSystemTheme = event => { if (!savedTheme()) applyTheme(event.matches ? 'light' : 'dark'); };
if (systemPrefersLight.addEventListener) systemPrefersLight.addEventListener('change', followSystemTheme);
else systemPrefersLight.addListener?.(followSystemTheme);


// Keep the compact header oriented to the section currently in view.
const sectionLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')]
  .filter(link => link.getAttribute('href') !== '#contact' || document.querySelector('#contact'));
const trackedSections = sectionLinks
  .map(link => ({ link, section: document.querySelector(link.getAttribute('href')) }))
  .filter(item => item.section);
if ('IntersectionObserver' in window && trackedSections.length) {
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      trackedSections.forEach(item => {
        const active = item.section === entry.target;
        item.link.classList.toggle('is-active', active);
        if (active) item.link.setAttribute('aria-current', 'location');
        else item.link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
  trackedSections.forEach(item => sectionObserver.observe(item.section));
}

// Stat numbers spin through random digits, then lock in from left to right on their real value.
function animateStat(number) {
  if (number.dataset.animated === 'true') return;
  number.dataset.animated = 'true';
  const final = String(Number(number.dataset.count)).padStart(2, '0');
  if (reduceMotion.matches) {
    number.textContent = final;
    return;
  }
  const duration = 950;
  const start = performance.now();
  let lastSwap = 0;
  const update = now => {
    const progress = (now - start) / duration;
    if (progress >= 1) {
      number.textContent = final;
      return;
    }
    if (now - lastSwap > 55) {
      lastSwap = now;
      number.textContent = [...final].map((digit, index) => (progress > .45 + index * .25 ? digit : String(Math.floor(Math.random() * 10)))).join('');
    }
    requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

// Delegated so links added later (such as the floating back-to-top button) behave the same.
document.addEventListener('click', event => {
  const link = event.target.closest?.('a[href="#top"]');
  if (!link) return;
  event.preventDefault();
    if (window.PortfolioMotion?.scrollTo) window.PortfolioMotion.scrollTo(0);
  else window.scrollTo({ top: 0, left: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  history.replaceState(null, '', '#top');
  // Keyboard users continue from the top of the page instead of the footer.
  // (The hero brand comes first: the sticky header's brand is off-screen at the top of the homepage.)
  if (event.detail === 0) (document.querySelector('.depot-brand-lockup > a') || document.querySelector('.brand'))?.focus({ preventScroll: true });
});

function closeMenu() {
  menu?.classList.remove('open');
  document.body.classList.remove('menu-open');
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', 'Open navigation');
}
menuButton?.addEventListener('click', () => {
  const isOpen = menu?.classList.toggle('open') ?? false;
  document.body.classList.toggle('menu-open', isOpen);
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
});
menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
document.addEventListener('click', event => {
  if (menu?.classList.contains('open') && !event.target.closest('.site-header')) closeMenu();
});

const cssScrollProgress = !reduceMotion.matches && Boolean(window.CSS?.supports?.('animation-timeline: scroll()'));
const compactLayout = window.matchMedia('(max-width: 900px)');
// Sizes are measured only when they can change (load, resize, content growing), never while
// scrolling: reading a size in a scroll handler makes the browser lay out the page every frame.
let scrollPending = false;
let scrollMax = 0;
let heroBottom = 0;
let headerScrolled;
let headerShown;
function measureScrollUI() {
  scrollMax = document.documentElement.scrollHeight - innerHeight;
  // The hero has its own navigation; the compact header takes over once it scrolls away.
  heroBottom = heroSection ? heroSection.offsetTop + heroSection.offsetHeight - 120 : 0;
  updateScrollUI();
}
function updateScrollUI() {
  scrollPending = false;
  const y = scrollY;
  // Browsers with CSS scroll timelines drive the bar themselves (see lab.css).
  if (progress && !cssScrollProgress) progress.style.transform = `scaleX(${scrollMax > 0 ? Math.min(1, y / scrollMax) : 0})`;
  // Classes change only when the state does, so most scroll frames write nothing at all.
  const scrolled = y > 14;
  if (scrolled !== headerScrolled) { headerScrolled = scrolled; header?.classList.toggle('scrolled', scrolled); }
  // On phones the compact header is the only navigation, so it is always shown there.
  const shown = y > heroBottom || compactLayout.matches;
  if (shown !== headerShown) { headerShown = shown; header?.classList.toggle('is-visible', shown); }
  // While it is parked off-screen, the compact header (and its menu button) stays out of the tab order.
  if (header && heroSection) {
    const inert = !shown && !document.body.classList.contains('menu-open');
    if (header.inert !== inert) header.inert = inert;
  }
}
window.addEventListener('scroll', () => {
  if (!scrollPending) { scrollPending = true; requestAnimationFrame(updateScrollUI); }
}, { passive: true });
window.addEventListener('resize', () => {
  measureScrollUI();
  if (innerWidth > 1023) closeMenu();
}, { passive: true });
// Late images, fonts and opened sections change the page height; re-measure only then.
if ('ResizeObserver' in window) new ResizeObserver(measureScrollUI).observe(document.body);
measureScrollUI();

// With room for every step side by side, all four start open; smaller screens keep one open.
if (window.matchMedia('(min-width: 1200px)').matches) {
  document.querySelectorAll('.process-step').forEach(step => {
    step.classList.add('is-open');
    step.querySelector('.process-trigger')?.setAttribute('aria-expanded', 'true');
  });
}
document.querySelectorAll('.process-trigger').forEach(trigger => {
  trigger.addEventListener('click', () => {
    const step = trigger.closest('.process-step');
    const isOpen = step?.classList.toggle('is-open') ?? false;
    trigger.setAttribute('aria-expanded', String(isOpen));
  });
});

document.querySelectorAll('.screenshot-gallery').forEach(gallery => {
  const controls = [...gallery.querySelectorAll('.demo-control[data-image]')];
  const target = document.getElementById(controls[0]?.getAttribute('aria-controls') || '');
  const image = target?.querySelector('img');
  const status = gallery.querySelector('.gallery-status');
  if (!image || !controls.length) return;

  const preloads = new Map();
  const preload = src => {
    if (preloads.has(src)) return preloads.get(src);
    const request = new Promise((resolve, reject) => {
      const candidate = new Image();
      candidate.decoding = 'async';
      candidate.onload = () => resolve(candidate);
      candidate.onerror = reject;
      candidate.src = src;
      if (candidate.complete && candidate.naturalWidth) resolve(candidate);
    });
    preloads.set(src, request);
    return request;
  };

  const preloadNeighbors = control => {
    const index = controls.indexOf(control);
    [controls[index - 1], controls[index + 1]]
      .filter(item => item?.dataset.image && item.dataset.image !== image.getAttribute('src'))
      .forEach(item => preload(item.dataset.image).catch(() => {}));
  };
  const activeControl = () => controls.find(control => control.getAttribute('aria-pressed') === 'true') || controls[0];
  gallery.addEventListener('pointerenter', () => preloadNeighbors(activeControl()), { once: true, passive: true });
  gallery.addEventListener('focusin', () => preloadNeighbors(activeControl()), { once: true });

  controls.forEach(control => {
    control.addEventListener('click', async () => {
      const src = control.dataset.image;
      if (!src || new URL(src, document.baseURI).href === image.src) return;
      try {
        await preload(src);
      } catch {
        return;
      }
      image.src = src;
      image.alt = control.dataset.alt || control.dataset.label || 'Project screenshot';
      if (target.classList.contains('browser-preview')) {
        const mobileLayout = control.dataset.layout === 'mobile';
        target.classList.toggle('is-mobile', mobileLayout);
        target.closest('.project-media')?.classList.toggle('is-mobile-preview', mobileLayout);
      }
      controls.forEach(item => {
        const selected = item === control;
        item.classList.toggle('is-active', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
      if (status) status.textContent = `Showing ${control.dataset.label || 'selected'} screenshot.`;
      preloadNeighbors(control);
    });
  });
});

// Scroll-linked phone tilt. Browsers with CSS scroll timelines run it on the compositor (lab.css);
// elsewhere this fallback does one layout read per frame, only while the showcase is on screen.
const phoneShowcase = document.querySelector('.project-media--beautify');
const cssScrollMotion = Boolean(window.CSS?.supports?.('animation-timeline: view()'));
if (phoneShowcase && !reduceMotion.matches && !cssScrollMotion) {
  let showcaseFrame = 0;
  let showcaseVisible = !('IntersectionObserver' in window);
  const updatePhoneShowcase = () => {
    showcaseFrame = 0;
    const rect = phoneShowcase.getBoundingClientRect();
    const viewportProgress = Math.max(0, Math.min(1, (innerHeight - rect.top) / (innerHeight + rect.height)));
    phoneShowcase.style.setProperty('--phone-shift', `${Math.round(42 - viewportProgress * 27)}px`);
    phoneShowcase.style.setProperty('--phone-tilt', `${(viewportProgress * 7).toFixed(2)}deg`);
  };
  const requestShowcaseUpdate = () => {
    if (showcaseVisible && !showcaseFrame) showcaseFrame = requestAnimationFrame(updatePhoneShowcase);
  };
  if (!showcaseVisible) {
    new IntersectionObserver(([entry]) => {
      showcaseVisible = entry.isIntersecting;
      requestShowcaseUpdate();
    }).observe(phoneShowcase);
  }
  window.addEventListener('scroll', requestShowcaseUpdate, { passive: true });
  requestShowcaseUpdate();
}

// Section reveals: IntersectionObserver adds `in-view` and CSS does a short fade-up from a
// slight blur (transform, opacity and filter only). The GSAP layer leaves reveals to this.
document.addEventListener('DOMContentLoaded', setupReveals);
function setupReveals() {
const statNumbers = document.querySelectorAll('.stat-number[data-count]');
if ('IntersectionObserver' in window) {
  const statsObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    animateStat(entry.target);
    statsObserver.unobserve(entry.target);
  }), { threshold: .6 });
  statNumbers.forEach(number => statsObserver.observe(number));
} else {
  statNumbers.forEach(animateStat);
}

// Scroll-triggered reveals with a graceful fallback for older browsers.
const revealElements = [...document.querySelectorAll('.reveal')];
if ('IntersectionObserver' in window && !reduceMotion.matches) {
  // The watched area reaches far above the screen, so an element that a fast flick or an anchor
  // jump carries past the viewport between frames still counts as seen, without measuring
  // anything while the page scrolls.
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '100000px 0px -32px 0px' });
  revealElements.forEach(element => {
    // Siblings that arrive together are staggered (capped so long grids don't drag).
    const siblings = [...element.parentElement.children].filter(child => child.classList.contains('reveal'));
    const index = siblings.indexOf(element);
    if (siblings.length > 1) element.style.setProperty('--reveal-delay', `${Math.min(index, 4) * 70}ms`);
    observer.observe(element);
  });
} else {
  revealElements.forEach(element => element.classList.add('in-view'));
}
}


// Subtle 3D tilt on cards, desktop only (magnetic buttons live in animations.js).
if (finePointer.matches && !reduceMotion.matches) {
  document.querySelectorAll('.tilt-card').forEach(card => {
    let rect;
    card.addEventListener('pointermove', event => {
      rect ??= card.getBoundingClientRect();
      const dx = (event.clientX - rect.left) / rect.width - 0.5;
      const dy = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty('--ry', `${(dx * 5).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${(-dy * 5).toFixed(2)}deg`);
    }, { passive: true });
    card.addEventListener('pointerenter', () => { rect = card.getBoundingClientRect(); }, { passive: true });
    card.addEventListener('pointerleave', () => {
      rect = undefined;
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });

}

if (coarsePointer.matches) {
  document.querySelectorAll('a, button, .experience-item, .skill-card, .process-step').forEach(element => {
    element.addEventListener('pointerdown', () => element.classList.add('touch-press'), { passive: true });
    const clearPress = () => element.classList.remove('touch-press');
    element.addEventListener('pointerup', clearPress, { passive: true });
    element.addEventListener('pointercancel', clearPress, { passive: true });
    element.addEventListener('pointerleave', clearPress, { passive: true });
  });
}

const copyButton = document.querySelector('.copy-email');
const copyStatus = document.querySelector('.copy-status');
copyButton?.addEventListener('click', async () => {
  const email = copyButton.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
    if (copyStatus) copyStatus.textContent = 'Email copied to clipboard.';
  } catch {
    if (copyStatus) copyStatus.textContent = 'Opening your email app.';
    window.location.href = `mailto:${email}`;
  }
});
const year = document.querySelector('#year');
if (year) year.textContent = String(new Date().getFullYear());

const stateTitle = document.querySelector('[data-state-title]');
const stateCopy = document.querySelector('[data-state-copy]');
const stateButtons = document.querySelectorAll('[data-state]');
const stateMessages = {
  idle: ['Ready to book', 'Pick a state below, or run the full flow.', 'Run booking flow'],
  loading: ['Checking availability…', 'Looking for open time slots.', 'Checking…'],
  success: ['Booking confirmed', 'Saturday, 4:00 PM. See you then!', 'Book another'],
  error: ['Could not complete booking', 'The connection dropped. Nothing was booked.', 'Try again'],
  empty: ['No open times on Saturday', 'Every slot is taken. Check another day.', 'Check Sunday']
};
const stateLabel = document.querySelector('[data-state-label]');
const stateDemo = document.querySelector('.state-demo');
let bookingFlowTimer = 0;
function setLabState(state) {
  const message = stateMessages[state];
  if (!message) return;
  stateButtons.forEach(item => {
    if (item.classList.contains('state-trigger')) return;
    const selected = item.dataset.state === state;
    item.classList.toggle('is-selected', selected);
    item.setAttribute('aria-pressed', String(selected));
  });
  const apply = () => {
    if (stateTitle) stateTitle.textContent = message[0];
    if (stateCopy) stateCopy.textContent = message[1];
    if (stateLabel) stateLabel.textContent = message[2];
    stateDemo?.setAttribute('data-active-state', state);
  };
  // The motion layer crossfades between states; otherwise a small CSS transition plays.
  if (window.PortfolioMotion?.labState) {
    window.PortfolioMotion.labState(state, apply);
    return;
  }
  apply();
  if (stateDemo && !reduceMotion.matches) {
    stateDemo.classList.remove('state-changing');
    requestAnimationFrame(() => stateDemo.classList.add('state-changing'));
  }
}
let bookingRuns = 0;
stateButtons.forEach(button => button.addEventListener('click', () => {
  const startedFrom = stateDemo?.dataset.activeState;
  window.clearTimeout(bookingFlowTimer);
  setLabState(button.dataset.state);
  // The main button plays the whole story. The first run fails so the retry has something to
  // recover from; every run after that (retry, another day, book another) ends in a booking.
  if (button.classList.contains('state-trigger')) {
    const outcome = bookingRuns === 0 && startedFrom === 'idle' ? 'error' : 'success';
    bookingRuns += 1;
    bookingFlowTimer = window.setTimeout(() => setLabState(outcome), reduceMotion.matches ? 600 : 1500);
  }
}));
document.querySelector('[data-state-reset]')?.addEventListener('click', () => {
  window.clearTimeout(bookingFlowTimer);
  bookingRuns = 0;
  setLabState('idle');
});

const projectFilters = document.querySelectorAll('.project-filter');
const projectCards = document.querySelectorAll('[data-project-type]');
projectFilters.forEach(filter => filter.addEventListener('click', () => {
  const selected = filter.dataset.filter;
    projectFilters.forEach(item => { item.classList.toggle('is-active', item === filter); item.setAttribute('aria-pressed', String(item === filter)); });
  const matchesFilter = card => selected === 'all' || card.dataset.projectType.split(' ').includes(selected);
  // The motion layer reflows the list with GSAP Flip; otherwise cards toggle with a short CSS fade.
  if (window.PortfolioMotion?.filterProjects?.([...projectCards], matchesFilter)) return;
  projectCards.forEach(card => {
    const matches = matchesFilter(card);
    if (matches) {
      card.hidden = false;
      requestAnimationFrame(() => card.classList.add('filter-enter'));
      window.setTimeout(() => card.classList.remove('filter-enter'), 380);
    } else {
      card.hidden = true;
    }
  });
}));

const projectBrief = document.querySelector('#project-brief');
// The draft lives in the form only: it is never stored, and the preview is plain text.
const briefPreview = document.querySelector('[data-brief-preview]');
function briefMessage() {
  const data = new FormData(projectBrief);
  const name = String(data.get('name') || '').trim();
  return { name, body: [
    name ? `Hi Umar, I'm ${name}.` : 'Hi Umar,',
    '',
    `Project type: ${data.get('type')}`,
    `Timeline: ${data.get('timeline')}`,
    '',
    String(data.get('message') || '').trim() || 'I would like to discuss a project.'
  ].join('\n') };
}
function updateBriefPreview() { if (briefPreview) briefPreview.textContent = briefMessage().body; }
if (projectBrief) {
  updateBriefPreview();
  projectBrief.addEventListener('input', updateBriefPreview);
  projectBrief.querySelector('[data-brief-copy]')?.addEventListener('click', async () => {
    const status = projectBrief.querySelector('.brief-status');
    const { body } = briefMessage();
    try {
      await navigator.clipboard.writeText(body);
      if (status) status.textContent = 'Message copied.';
    } catch {
      // Clipboard blocked: select the preview so it can be copied by hand.
      const range = document.createRange();
      range.selectNodeContents(briefPreview);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      if (status) status.textContent = 'Select the message and copy it.';
    }
  });
}
projectBrief?.addEventListener('submit', event => {
  event.preventDefault();
  const { name, body } = briefMessage();
  const status = projectBrief.querySelector('.brief-status');
  if (event.submitter?.value === 'whatsapp') {
    if (status) status.textContent = 'Opening WhatsApp…';
    window.open(`https://wa.me/923492287799?text=${encodeURIComponent(body)}`, '_blank', 'noopener');
    return;
  }
  const subject = name ? `Project brief from ${name}` : 'Project brief for Umar Saeed Qureshi';
  if (status) status.textContent = 'Opening your email app…';
  window.location.href = `mailto:umar@umarsaeedqureshi.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});

// "Get a quote" links pre-select the project type and point out the brief.
document.addEventListener('click', event => {
  const link = event.target.closest?.('[data-brief-type]');
  if (!link || !projectBrief) return;
  const typeSelect = projectBrief.querySelector('select[name="type"]');
  if (typeSelect) { typeSelect.value = link.dataset.briefType; updateBriefPreview(); }
  projectBrief.classList.remove('is-highlighted');
  requestAnimationFrame(() => projectBrief.classList.add('is-highlighted'));
});
