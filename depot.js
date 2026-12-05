(() => {
  const hero = document.querySelector('.depot-page');
  if (!hero) return;
  const stage = hero.querySelector('[data-depot-stage]');
  const containers = [...hero.querySelectorAll('[data-depot-container]')];
  const rail = hero.querySelector('.depot-rail');
  const carriage = hero.querySelector('.depot-carriage');
  const rod = hero.querySelector('.depot-rod');
  const grip = hero.querySelector('.depot-grip-head');
  const dock = hero.querySelector('.depot-content-dock');
  const dockContent = hero.querySelector('.depot-dock-content');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // The whole pick-up (travel, lower, grab, lift, doors) takes under 1s, plus one frame to start. Keep these in step with
  // the --depot-move values in depot.css.
  const durations = { travel: 220, lower: 150, grab: 70, lift: 280, doors: 200, reveal: 160, putBack: 300 };
  const machine = { state:'IDLE', active:null, target:null, pending:null, running:false, priorFocus:null, keyboard:false, activeOrigin:null };
  // Clicking again or pressing Escape while the crane is moving skips straight to the end:
  // every pending wait resolves at once and CSS transitions are switched off until it settles.
  let skipping = false;
  const timers = new Set();
  const wait = ms => new Promise(resolve => {
    if (reduced.matches || skipping) { resolve(); return; }
    const entry = { resolve, id: 0 };
    entry.id = window.setTimeout(() => { timers.delete(entry); resolve(); }, ms);
    timers.add(entry);
  });
  // CSS transitions start on the next painted frame, which can land well after a click on a busy
  // main thread. Timed steps wait for that frame first so the crane never runs ahead of the box.
  const painted = () => new Promise(resolve => {
    if (reduced.matches || skipping) { resolve(); return; }
    const entry = { resolve, id: 0 }; // no timer to clear; skip() just resolves it
    timers.add(entry);
    requestAnimationFrame(() => requestAnimationFrame(() => { timers.delete(entry); resolve(); }));
  });
  // Resolves when `el` finishes transitioning `prop` (or after `ms` as a backstop, or at once
  // when skipping), so on a slow device the crane never runs ahead of what is on screen.
  const settled = (el, prop, ms) => new Promise(resolve => {
    if (reduced.matches || skipping) { resolve(); return; }
    let done = false;
    const onEnd = event => { if (event.target === el && event.propertyName === prop) finish(); };
    const finish = () => { if (done) return; done = true; el.removeEventListener('transitionend', onEnd); resolve(); };
    el.addEventListener('transitionend', onEnd);
    wait(ms).then(finish);
  });
  const skip = () => {
    if (!machine.running || skipping) return;
    skipping = true;
    hero.classList.add('depot-skip');
    timers.forEach(entry => { window.clearTimeout(entry.id); entry.resolve(); });
    timers.clear();
  };
  const readout = hero.querySelector('[data-depot-readout]');
  const readoutWords = { MOVING:'CRANE MOVING', LOWERING:'LOWERING', GRABBING:'GRIPPING', LIFTING:'LIFTING', OPENING:'OPENING', OPEN:'LOADED', RETURNING:'RETURNING' };
  const setState = state => {
    machine.state = state;
    hero.dataset.depotState = state;
    hero.classList.toggle('depot-busy', !['IDLE','OPEN'].includes(state));
    // HUD status line, e.g. "CONTAINER 02 · LOADED" (decorative; the dock itself is announced).
    const current = machine.target || machine.active;
    const number = current?.querySelector('.depot-tag')?.textContent.trim();
    if (readout) readout.textContent = state === 'IDLE' || !number ? 'DEPOT · STANDBY' : `CONTAINER ${number} · ${readoutWords[state] || state}`;
  };
  const setCraneX = value => {
    const x = typeof value === 'number' ? `${value}%` : value;
    carriage.style.left = rod.style.left = grip.style.left = x;
  };
  const setRodTo = (y, railRect = rail.getBoundingClientRect()) => {
    const stageRect = stage.getBoundingClientRect();
    const localTop = railRect.top - stageRect.top + 24;
    const length = Math.max(24, y - localTop - 12);
    hero.style.setProperty('--rod-length', `${length}px`);
  };
  const pointFor = container => {
    const box = container.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const railRect = rail.getBoundingClientRect();
    return {
      x: Math.max(5, Math.min(95, ((box.left + box.width / 2 - railRect.left) / railRect.width) * 100)),
      y: box.top + box.height / 2 - stageRect.top
    };
  };
  const pilePointFor = container => {
    const stageRect = stage.getBoundingClientRect();
    const railRect = rail.getBoundingClientRect();
    const style = getComputedStyle(container);
    const x = (parseFloat(style.getPropertyValue('--pile-x')) || 50) / 100;
    const y = (parseFloat(style.getPropertyValue('--pile-y')) || 50) / 100;
    const stageX = stageRect.left + stageRect.width * x;
    return {
      x: Math.max(5,Math.min(95,((stageX-railRect.left)/railRect.width)*100)),
      y: stageRect.height * y
    };
  };
  const displayPoint = () => {
    const rect = stage.getBoundingClientRect();
    const x = matchMedia('(max-width: 900px)').matches ? .82 : .84;
    const y = matchMedia('(max-width: 900px)').matches ? .25 : .38;
    return { x, y: rect.height * y };
  };
  const railPercentForStageX = stagePercent => {
    const stageRect = stage.getBoundingClientRect();
    const railRect = rail.getBoundingClientRect();
    const stageX = stageRect.left + stageRect.width * stagePercent;
    return Math.max(4,Math.min(96,((stageX-railRect.left)/railRect.width)*100));
  };
  const setGripSpan = (container, scale = 1.06) => {
    grip.style.setProperty('--grip-span', `${Math.max(72, (container?.offsetWidth || 72) * scale)}px`);
  };
  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  };
  const makeLink = ([label, href, target]) => {
    const link = make('a', '', label);
    link.href = href;
    if (target) link.dataset.depotTarget = target;
    if (/^https?:/.test(href)) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
    if (href.endsWith('.pdf')) link.download = '';
    return link;
  };
  const renderContent = container => {
    const data = window.umarDepotContent?.[container.dataset.depotContainer];
    if (!data) return;
    dockContent.replaceChildren();
    const header = make('div','depot-dock-header');
    header.append(make('span','depot-card-kicker',data.kicker));
    const close = make('button','depot-dock-close','Back to depot');
    close.type = 'button'; close.dataset.depotBack = '';
    header.append(close);
    dockContent.append(header);
    const heading = make('h2','',data.title); heading.tabIndex = -1;
    dockContent.append(heading);
    if (data.role) dockContent.append(make('p','depot-card-role',data.role));
    (data.paragraphs || []).forEach(copy => dockContent.append(make('p','',copy)));
    if (data.featured) {
      const feature = make('article','depot-content-featured-project');
      const art = make('div','depot-pulse-placeholder');
      const drawing = make('img');
      drawing.src = data.featured.image;
      drawing.width = data.featured.imageWidth; drawing.height = data.featured.imageHeight;
      drawing.alt = data.featured.imageAlt || '';
      drawing.decoding = 'async';
      art.append(drawing);
      if (data.featured.badge) art.append(make('span','',data.featured.badge));
      const copy = make('div','depot-pulse-feature-copy');
      copy.append(make('span','depot-card-kicker',data.featured.eyebrow));
      const status = make('span','depot-pulse-status',data.featured.status);
      const name = make('strong','depot-pulse-name',data.featured.title);
      const description = make('p','',data.featured.copy);
      const link = makeLink(data.featured.link);
      link.className='depot-pulse-case-link';
      copy.append(name,status,description,link);
      if (data.featured.extra) { const extra = makeLink(data.featured.extra); extra.className='depot-pulse-extra-link'; copy.append(extra); }
      feature.append(art,copy);
      dockContent.append(feature);
    }
    (data.entries || []).forEach(([title, copy, ...links]) => {
      const entry = make('article','depot-content-entry');
      entry.append(make('strong','',title));
      if (copy) entry.append(make('p','',copy));
      const validLinks = links.filter(item => Array.isArray(item) && item.length > 1);
      if (validLinks.length) {
        const row = make('div','depot-card-links');
        validLinks.forEach(item => row.append(makeLink(item)));
        entry.append(row);
      }
      dockContent.append(entry);
    });
    (data.groups || []).forEach(group => {
      const row = make('div','depot-skills');
      group.forEach(skill => row.append(make('b','',skill)));
      dockContent.append(row);
    });
    if (data.stateLab) {
      const demo = make('div','depot-state-lab');
      demo.append(make('strong','','State Lab'));
      const controls = make('div','depot-state-controls');
      for (const state of ['idle','loading','success','error']) {
        const button = make('button','',state[0].toUpperCase()+state.slice(1));
        button.type = 'button'; button.dataset.previewState = state;
        button.setAttribute('aria-pressed',String(state === 'idle')); controls.append(button);
      }
      demo.append(controls,make('p','depot-state-output','Idle: waiting for the user.'));
      dockContent.append(demo);
    }
    if (data.process) dockContent.append(make('p','depot-process',data.process.join(' → ')));
    if (data.note) dockContent.append(make('p','depot-content-note',data.note));
    if (data.links?.length) {
      const row = make('div','depot-card-links');
      data.links.forEach(item => row.append(makeLink(item)));
      dockContent.append(row);
    }
  };
  const exposeDock = open => {
    dock.classList.toggle('is-open',open);
    dock.toggleAttribute('inert',!open);
    dock.setAttribute('aria-hidden',String(!open));
    hero.classList.toggle('depot-content-open',open);
  };
  const closeDock = async () => {
    exposeDock(false);
    await wait(durations.reveal);
  };
  const returnActive = async () => {
    const current = machine.active;
    if (!current) return;
    setState('RETURNING');
    current.classList.remove('is-open');
    current.setAttribute('aria-expanded','false');
    current.querySelector('.depot-trigger').setAttribute('aria-expanded','false');
    await closeDock();
    // The box glides back to its slot by itself while the crane is freed for the next pick-up.
    current.classList.remove('is-selected','is-gripped');
    setGripSpan(null);
    hero.style.setProperty('--rod-length','24px');
    await wait(durations.putBack);
    machine.active = null;
    machine.activeOrigin = null;
  };
  const pickup = async container => {
    machine.target = container;
    setState('MOVING');
    const source = pilePointFor(container);
    const fromLeft = carriage.style.left;
    setCraneX(source.x);
    hero.style.setProperty('--rod-length','24px');
    // Each move waits for its own transition to end (backstopped by its duration), so slow
    // frames delay the sequence instead of letting the claw grab thin air.
    await painted();
    if (fromLeft !== carriage.style.left) await settled(carriage, 'left', durations.travel + 200);
    setState('LOWERING');
    setRodTo(source.y);
    await settled(rod, 'height', durations.lower + 200);
    setState('GRABBING');
    setGripSpan(container);
    container.classList.add('is-gripped');
    await wait(durations.grab);
    setState('LIFTING');
    container.classList.add('is-selected');
    const destination = displayPoint();
    setCraneX(railPercentForStageX(destination.x));
    setRodTo(destination.y);
    await settled(container, 'top', durations.lift + 200);
    setState('OPENING');
    container.classList.add('is-open');
    await wait(durations.doors);
    renderContent(container);
    exposeDock(true);
    machine.active = container;
    machine.activeOrigin = source;
    machine.target = null;
    container.setAttribute('aria-expanded','true');
    container.querySelector('.depot-trigger').setAttribute('aria-expanded','true');
    setState('OPEN');
    if (machine.keyboard) dockContent.querySelector('h2')?.focus({preventScroll:true});
  };
  const runSelection = async container => {
    if (!container || (container === machine.active && machine.state === 'OPEN')) return;
    if (machine.active) await returnActive();
    await pickup(container);
  };
  const drain = async () => {
    if (machine.running) return;
    machine.running = true;
    try {
      while (machine.pending) {
        if (skipping && !machine.pending.instant) {
          // The skipped move has landed; the next requested move animates normally.
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          hero.classList.remove('depot-skip');
          skipping = false;
        }
        const command = machine.pending;
        machine.pending = null;
        machine.keyboard = command.keyboard;
        machine.priorFocus = command.focus;
        if (command.type === 'close') {
          if (machine.active && machine.active.dataset.depotContainer !== 'intro') await returnActive();
          else if (machine.active) await returnActive();
          setState('IDLE');
          if (command.restoreFocus?.isConnected) command.restoreFocus.focus({preventScroll:true});
        } else {
          await runSelection(command.container);
        }
      }
    } catch (error) {
      console.error('Depot animation recovered from an error.',error);
      exposeDock(false);
      containers.forEach(item => {
        item.classList.remove('is-open','is-selected','is-gripped');
        item.setAttribute('aria-expanded','false');
        item.querySelector('.depot-trigger')?.setAttribute('aria-expanded','false');
      });
      machine.active = machine.target = null;
      machine.activeOrigin = null;
      hero.style.setProperty('--rod-length','24px'); setCraneX('86%'); setState('IDLE');
    } finally {
      machine.running = false;
      if (machine.pending) { drain(); return; }
      if (skipping) {
        // Let the final positions paint without transitions before turning them back on.
        requestAnimationFrame(() => requestAnimationFrame(() => { hero.classList.remove('depot-skip'); skipping = false; }));
      }
    }
  };
  const activate = (container, {keyboard=false, focus=document.activeElement}={}) => {
    if (!container) return;
    // Latest requested target wins while a mechanical sequence is in progress.
    machine.pending = {type:'select',container,keyboard,focus};
    drain();
  };
  const close = ({restoreFocus=document.activeElement,keyboard=false,instant=false}={}) => {
    machine.pending = {type:'close',restoreFocus,keyboard,focus:restoreFocus,instant};
    drain();
  };
  const byId = id => containers.find(item => item.dataset.depotContainer === id);
  containers.forEach(item => {
    item.setAttribute('aria-expanded','false');
    item.querySelector('.depot-trigger')?.setAttribute('aria-expanded','false');
  });
  exposeDock(false);
  setCraneX('86%');
  hero.style.setProperty('--rod-length','24px');
  setState('IDLE');
  // Planned length of a pick-up, for tests and tuning (kept under 1.2s).
  hero.dataset.pickupMs = String(durations.travel + durations.lower + durations.grab + durations.lift + durations.doors);
  containers.forEach(container => container.querySelector('.depot-trigger').addEventListener('click',event => {
    // A second click while the crane is busy finishes the current move instantly.
    if (machine.running) skip();
    activate(container,{keyboard:event.detail===0,focus:event.currentTarget});
  }));
  stage.addEventListener('click',event => {
    if (machine.running && !event.target.closest('.depot-trigger, .depot-content-dock')) skip();
  });
  hero.addEventListener('click',event => {
    const back = event.target.closest('[data-depot-back]');
    if (back) { close({restoreFocus:machine.active?.querySelector('.depot-trigger'),keyboard:event.detail===0}); return; }
    const preview = event.target.closest('[data-preview-state]');
    if (preview) {
      const output=preview.closest('.depot-state-lab')?.querySelector('.depot-state-output');
      const copy={idle:'Idle: waiting for the user.',loading:'Loading: talking to the server…',success:'Success: action completed.',error:'Error: something went wrong. Try again.'};
      preview.closest('.depot-state-lab')?.querySelectorAll('[data-preview-state]').forEach(button=>button.setAttribute('aria-pressed',String(button===preview)));
      if(output) output.textContent=copy[preview.dataset.previewState];
      return;
    }
    const link=event.target.closest('[data-depot-target]');
    if (link && hero.contains(link)) {
      event.preventDefault();
      const target=byId(link.dataset.depotTarget);
      if(target) { if (machine.running) skip(); activate(target,{keyboard:event.detail===0,focus:link}); }
    }
  });
  hero.addEventListener('keydown',event => {
    // A container that is still being picked up (machine.target) can be dismissed too; the close
    // runs as soon as the current mechanical step finishes instead of being silently ignored.
    if (event.key === 'Escape' && (machine.active || machine.target)) {
      event.preventDefault();
      // Escape during a move skips the animation and puts the container straight back.
      const instant = machine.running;
      if (instant) skip();
      close({restoreFocus:(machine.active || machine.target)?.querySelector('.depot-trigger'),keyboard:true,instant});
    }
  });
  const resizeObserver = new ResizeObserver(() => {
    if (machine.active && machine.state === 'OPEN') {
      const p=displayPoint(); setCraneX(railPercentForStageX(p.x)); setRodTo(p.y);
    } else if (machine.target && ['MOVING','LOWERING','GRABBING'].includes(machine.state)) {
      const p=machine.state==='MOVING' ? pilePointFor(machine.target) : pointFor(machine.target);
      setCraneX(p.x);
      if(machine.state!=='MOVING') setRodTo(p.y);
    } else if (machine.target && ['LIFTING','OPENING'].includes(machine.state)) {
      const p=displayPoint(); setCraneX(railPercentForStageX(p.x)); setRodTo(p.y);
    } else if (machine.active && machine.state === 'RETURNING') {
      const p=pilePointFor(machine.active); setCraneX(p.x); setRodTo(p.y);
    }
  });
  resizeObserver.observe(stage);
  document.addEventListener('visibilitychange',() => {
    if (document.hidden && !machine.running) { setCraneX('86%'); hero.style.setProperty('--rod-length','24px'); }
  });
  hero.classList.add('depot-enhanced');
  // `/?depot=work` (and older `#depot-work` links) open a container on arrival.
  const requested=new URLSearchParams(location.search).get('depot') || location.hash.match(/^#depot-(work|about|process|contact)$/)?.[1];
  const initialTarget=requested==='process' ? byId('journey') : byId(requested||'');
  if (initialTarget) activate(initialTarget);
  if (reduced.matches && !initialTarget) {
    // The static intro remains visible in the left column; users can still open any dock.
    hero.dataset.depotReducedMotion='true';
  }
})();
