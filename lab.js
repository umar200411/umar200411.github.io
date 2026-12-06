/* ==========================================================================
   Lab layer (pairs with lab.css). Small, dependency-free enhancements:
     - pauses decorative CSS animation while its section is off-screen
     - gradient sweep on accent words and a decode effect on mono eyebrows,
       each once, when they come into view
     - pointer tilt (max 6°) on project mock-ups: fine pointers, wide screens only
     - a press ripple on buttons
     - a Ctrl K / ⌘K command palette for jumping around the site
   Nothing here is needed to read or use the page. With reduced motion only the
   palette is set up.
   ========================================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const canObserve = 'IntersectionObserver' in window;
  const onHome = Boolean(document.querySelector('.depot-page'));

  /* ---------- Pause decorative animation off-screen ---------- */
  if (canObserve) {
    const pauser = new IntersectionObserver(entries => entries.forEach(entry => {
      entry.target.classList.toggle('lab-offscreen', !entry.isIntersecting);
    }), { rootMargin: '100px 0px' });
    document.querySelectorAll('[data-lab-pause]').forEach(el => pauser.observe(el));
  }

  /* ---------- Once-on-view helpers ---------- */
  const onceInView = (elements, callback, rootMargin = '0px 0px -12% 0px') => {
    if (!elements.length) return;
    if (!canObserve) { elements.forEach(callback); return; }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      callback(entry.target);
    }), { rootMargin });
    elements.forEach(el => observer.observe(el));
  };

  // The sweep and the decode redraw text on every frame while a section scrolls in. Desktops have
  // the headroom for that; on phones and tablets they would compete with the scroll, so they skip it.
  if (!reduced && finePointer) {
    // Gradient sweep across the accent words ("built.", "Let's talk.", ...).
    onceInView([...document.querySelectorAll('.accent-text, .section-heading h2 em, .contact-section h2 em')],
      el => el.classList.add('lab-sweep'));

    // Mono eyebrows decode from random glyphs into their text.
    const glyphs = '01/\\|_-<>#*+=ABCDEFX';
    const decode = el => {
      const node = [...el.childNodes].reverse().find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
      if (!node) return;
      const final = node.textContent;
      const duration = Math.min(900, 280 + final.length * 18);
      const start = performance.now();
      el.classList.add('lab-decoding');
      const frame = now => {
        const progress = Math.min(1, (now - start) / duration);
        node.textContent = [...final].map((char, i) => {
          if (char === ' ' || char === '/' || progress >= 1 || progress > i / final.length) return char;
          return glyphs[(Math.random() * glyphs.length) | 0];
        }).join('');
        if (progress < 1) requestAnimationFrame(frame);
        else { node.textContent = final; el.classList.remove('lab-decoding'); }
      };
      requestAnimationFrame(frame);
    };
    onceInView([...document.querySelectorAll('.section-kicker, .pulse-section-kicker, .pulse-eyebrow, .next-project-label')], decode, '0px 0px -8% 0px');
  }

  if (!reduced) {
    // Press ripple (a short GPU animation, so phones keep it as tap feedback).
    const rippleTargets = '.button, .hero-path, .nav-contact, .depot-talk, .depot-intro-link, .project-filter, .demo-control, .state-control, .brief-copy, .lab-palette-hint';
    document.addEventListener('pointerdown', event => {
      const host = event.target.closest?.(rippleTargets);
      if (!host || event.button > 0) return;
      const rect = host.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'lab-ripple';
      ripple.setAttribute('aria-hidden', 'true');
      ripple.style.left = `${event.clientX - rect.left}px`;
      ripple.style.top = `${event.clientY - rect.top}px`;
      ripple.style.setProperty('--lab-ripple-size', `${Math.max(rect.width, rect.height) * 2.2}px`);
      host.classList.add('lab-ripple-host');
      host.append(ripple);
      ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    }, { passive: true });
  }

  /* ---------- Pointer tilt on mock-ups (fine pointers, wide screens) ---------- */
  if (!reduced && finePointer && matchMedia('(min-width: 1024px)').matches && !root.classList.contains('fx-lite')) {
    const MAX = 6;
    document.querySelectorAll('[data-lab-tilt]').forEach(el => {
      const host = el.closest('.project-card, .case-hero, .pulse-hero') || el.parentElement;
      let frame = 0, x = 0, y = 0, box = null;
      host.addEventListener('pointerenter', () => { box = host.getBoundingClientRect(); }, { passive: true });
      host.addEventListener('pointermove', event => {
        box ||= host.getBoundingClientRect();
        x = (event.clientX - box.left) / box.width - 0.5;
        y = (event.clientY - box.top) / box.height - 0.5;
        if (!frame) frame = requestAnimationFrame(() => {
          frame = 0;
          el.style.setProperty('--lab-ry', `${(x * MAX * 2).toFixed(2)}deg`);
          el.style.setProperty('--lab-rx', `${(-y * MAX * 2).toFixed(2)}deg`);
        });
      }, { passive: true });
      host.addEventListener('pointerleave', () => {
        box = null;
        cancelAnimationFrame(frame); frame = 0;
        el.style.setProperty('--lab-rx', '0deg');
        el.style.setProperty('--lab-ry', '0deg');
      }, { passive: true });
    });
  }

  /* ---------- Command palette: Ctrl K / ⌘K ---------- */
  const home = onHome ? '' : '/';
  const sections = [['Work', 'work'], ['State Lab', 'state-lab'], ['Services', 'services'], ['Process', 'process'], ['About', 'about'],
    ['Experience', 'experience'], ['Toolkit', 'toolkit'], ['FAQ', 'faq'], ['Contact', 'contact']];
  const commands = [
    ...sections.map(([label, id]) => ({ label, hint: 'Section', href: `${home}#${id}` })),
    { label: 'Beautify case study', hint: 'Project', href: '/projects/beautify/' },
    { label: 'Magnet Masala case study', hint: 'Project', href: '/projects/magnet-masala/' },
    { label: 'This website case study', hint: 'Project', href: '/projects/portfolio-website/' },
    { label: 'Pulse concept', hint: 'Project', href: '/projects/pulse/' },
    { label: 'Resume (PDF)', hint: 'Download', href: '/assets/Umar-Saeed-Qureshi-Resume.pdf', external: true },
    { label: 'Email Umar', hint: 'Contact', href: 'mailto:umar@umarsaeedqureshi.com' },
    { label: 'WhatsApp (Pakistan)', hint: 'Contact', href: 'https://wa.me/923492287799', external: true },
    { label: 'WhatsApp (International)', hint: 'Contact', href: 'https://wa.me/19296449065', external: true },
    { label: 'GitHub', hint: 'Profile', href: 'https://github.com/umar200411/', external: true },
    { label: 'LinkedIn', hint: 'Profile', href: 'https://www.linkedin.com/in/umar-saeed-qureshi-8a6484296/', external: true },
    { label: 'Switch light / dark theme', hint: 'Action', run: () => document.querySelector('.theme-toggle')?.click() }
  ];
  let dialog = null, input, list, active = 0, shown = [], opener = null, restoreFocus = true;

  const go = command => {
    // Jumping to a section moves focus there; only plain closes hand focus back.
    restoreFocus = Boolean(command.run || command.external);
    dialog.close();
    if (command.run) { command.run(); return; }
    if (command.external) { window.open(command.href, '_blank', 'noopener'); return; }
    const url = new URL(command.href, location.href);
    const target = url.pathname === location.pathname && url.hash ? document.getElementById(url.hash.slice(1)) : null;
    if (target) {
      if (window.PortfolioMotion?.scrollTo) window.PortfolioMotion.scrollTo(target);
      else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      history.pushState(null, '', url.hash);
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    } else {
      location.href = command.href;
    }
  };
  const render = () => {
    const query = input.value.trim().toLowerCase();
    shown = commands.filter(c => !query || `${c.label} ${c.hint}`.toLowerCase().includes(query));
    active = Math.min(active, Math.max(0, shown.length - 1));
    list.replaceChildren(...shown.map((command, i) => {
      const item = document.createElement('li');
      item.id = `lab-cmd-${i}`;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(i === active));
      item.append(command.label);
      const hint = document.createElement('span');
      hint.textContent = command.hint;
      item.append(hint);
      item.addEventListener('click', () => go(command));
      item.addEventListener('pointermove', () => { if (active !== i) { active = i; render(); } });
      return item;
    }));
    if (!shown.length) {
      const empty = document.createElement('li');
      empty.className = 'lab-palette-empty';
      empty.textContent = 'Nothing matches. Try "work" or "email".';
      list.append(empty);
    }
    input.setAttribute('aria-activedescendant', shown.length ? `lab-cmd-${active}` : '');
    list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  };
  const build = () => {
    dialog = document.createElement('dialog');
    dialog.className = 'lab-palette';
    dialog.setAttribute('aria-label', 'Jump to a section, project or contact');
    dialog.innerHTML = '<input class="lab-palette-input" type="text" role="combobox" aria-expanded="true" aria-controls="lab-cmd-list" aria-autocomplete="list" placeholder="Jump to… (sections, projects, resume, email)" spellcheck="false" autocomplete="off"><ul class="lab-palette-list" id="lab-cmd-list" role="listbox" aria-label="Results"></ul><div class="lab-palette-foot" aria-hidden="true"><span>↑↓ move</span><span>↵ open</span><span>esc close</span></div>';
    input = dialog.querySelector('input');
    list = dialog.querySelector('ul');
    input.addEventListener('input', () => { active = 0; render(); });
    input.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!shown.length) return;
        active = (active + (event.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length;
        render();
      } else if (event.key === 'Enter' && shown[active]) {
        event.preventDefault();
        go(shown[active]);
      }
    });
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { if (restoreFocus && opener?.isConnected) opener.focus({ preventScroll: true }); });
    document.body.append(dialog);
  };
  const open = () => {
    if (!dialog) build();
    if (dialog.open) { dialog.close(); return; }
    opener = document.activeElement;
    restoreFocus = true;
    input.value = '';
    active = 0;
    render();
    dialog.showModal();
    input.focus();
  };
  window.PortfolioPalette = { open };
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      open();
    }
  });
  document.querySelectorAll('[data-palette-open]').forEach(button => {
    if (finePointer) button.hidden = false;
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    const kbd = button.querySelector('kbd');
    if (kbd && mac) kbd.textContent = '⌘K';
    button.addEventListener('click', open);
  });
})();
