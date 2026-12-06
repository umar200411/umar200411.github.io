const { test: base, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

// Test visits must never reach the live analytics accounts, including in contexts a test opens itself.
const tracking = /googletagmanager|google-analytics|analytics\.google|matomo/;
const test = base.extend({
  browser: [async ({ browser }, use) => {
    const open = browser.newContext.bind(browser);
    browser.newContext = async options => {
      const context = await open(options);
      await context.route(tracking, route => route.abort());
      return context;
    };
    await use(browser);
    browser.newContext = open;
  }, { scope: 'worker' }],
  context: async ({ context }, use) => { await context.route(tracking, route => route.abort()); await use(context); }
});
const path = require('node:path');

const sizes = [
  ['desktop-1920x1080',1920,1080], ['reference-1771x831',1771,831],
  ['desktop-1440x900',1440,900], ['laptop-1366x768',1366,768],
  ['desktop-1024x768',1024,768], ['tablet-768x1024',768,1024],
  ['mobile-390x844',390,844], ['mobile-375x812',375,812], ['mobile-320x700',320,700]
];
const getContainer = (page,id) => page.locator(`[data-depot-container="${id}"]`);
const getTrigger = (page,id) => getContainer(page,id).locator('.depot-trigger');
// The hero navigation now scrolls to real sections, so switching containers goes through the
// depot itself: close the open dock (if any), then pick the next container.
const selectFromNav = async (page,id) => {
  await expect(page.locator('.hero')).toHaveAttribute('data-depot-state',/^(IDLE|OPEN)$/);
  if(await page.locator('.depot-content-dock').getAttribute('aria-hidden')==='false') {
    await page.locator('.depot-dock-close').click();
    await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','IDLE');
  }
  await getTrigger(page,id).click();
};

async function loaded(page) {
  await page.goto('/');
  await expect(page.locator('.depot-stage')).toBeVisible();
  await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','IDLE');
  await page.evaluate(()=>document.fonts?.ready);
}

async function capture(page,file,options={}) {
  await page.evaluate(async()=>{
    if(document.fonts?.ready) await document.fonts.ready;
    await Promise.all(Array.from(document.images).filter(image=>image.complete&&image.naturalWidth).map(image=>
      typeof image.decode==='function' ? image.decode().catch(()=>{}) : Promise.resolve()
    ));
  });
  await page.screenshot({path:file,caret:'hide',scale:'css',...options});
}

test('two-column depot renders seven controls and preserves the complete portfolio below it', async ({page}) => {
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await loaded(page);
  await expect(page.locator('[data-depot-container]')).toHaveCount(7);
  await expect(page.locator('.depot-trigger')).toHaveCount(7);
  for(const box of await page.locator('[data-depot-container]').all()) {
    await expect(box.locator('.depot-face')).toHaveCount(6);
    await expect(box.locator('.depot-trigger a')).toHaveCount(0);
  }
  await expect(page.locator('.depot-rail')).toBeVisible();
  await expect(page.locator('.depot-carriage')).toBeVisible();
  await expect(page.getByRole('heading',{name:'I build Flutter apps and websites.'})).toBeVisible();
  expect(await page.locator('.depot-rail').evaluate(el=>el.getBoundingClientRect().left)).toBeGreaterThan(await page.locator('.depot-intro').evaluate(el=>el.getBoundingClientRect().right));
  const pageStructure=await page.evaluate(()=>({
    renderedSectionCount:document.querySelectorAll('.portfolio-details section').length,
    preservedIds:['work','about','experience','toolkit','state-lab','services','process','contact'].every(id=>!!document.getElementById(id))
  }));
  expect(pageStructure.renderedSectionCount).toBeGreaterThan(8);
  expect(pageStructure.preservedIds).toBeTruthy();
  expect(errors).toEqual([]);
});

test('original project filters, galleries, and State Lab remain interactive', async ({page}) => {
  await loaded(page);
  await page.locator('#work').scrollIntoViewIfNeeded();
  await page.getByRole('button',{name:'Mobile apps'}).click();
  await expect(page.locator('.project-card--beautify')).toBeVisible();
  await expect(page.locator('.project-card--magnet')).toBeHidden();
  await page.getByRole('button',{name:'Websites'}).click();
  await expect(page.locator('.project-card--magnet')).toBeVisible();
  await page.getByRole('button',{name:'All work'}).click();
  await page.getByRole('button',{name:'Get started'}).click();
  await expect(page.locator('#beautify-screenshot')).toHaveAttribute('alt',/registration screen/);
  await page.locator('#state-lab').scrollIntoViewIfNeeded();
  await page.getByRole('button',{name:'Error',exact:true}).last().click();
  await expect(page.locator('[data-state-title]')).toContainText('Could not complete booking');
});

test('Beautify leads the Work container; Pulse links back to the container', async ({page}) => {
  await loaded(page);
  await getTrigger(page,'work').click();
  await expect(page.locator('.depot-pulse-name')).toHaveText('Beautify');
  await expect(page.locator('.depot-content-featured-project')).toContainText('LIVE ON GOOGLE PLAY');
  await expect(page.locator('.depot-content-featured-project a[href="/projects/beautify/"]')).toHaveText('View case study ↗');
  const projectNames=await page.locator('.depot-content-entry > strong').allTextContents();
  expect(projectNames).toEqual(['Magnet Masala','This website','Pulse · in development']);
  await page.locator('.depot-content-entry a[href="/projects/pulse/?from=depot"]').click();
  await expect(page).toHaveURL(/\/projects\/pulse\/\?from=depot$/);
  await expect(page.locator('[data-pulse-back]').first()).toHaveAttribute('href','/?depot=work#top');
  await page.locator('[data-pulse-back]').first().click();
  await expect(page).toHaveURL(/\?depot=work#top$/);
  await expect(getContainer(page,'work')).toHaveClass(/is-open/);
});

test('projects run Beautify, Magnet Masala, This website, Pulse; Pulse is a compact concept card', async ({page}) => {
  await loaded(page);
  await page.locator('#work').scrollIntoViewIfNeeded();
  const pulse=page.locator('.project-card--pulse');
  const order=await page.locator('.projects-list > .project-card').evaluateAll(cards=>cards.map(card=>card.querySelector('h3').innerText.replace(/[✳\s]+/g,' ').trim()));
  expect(order).toEqual(['Beautify','Magnet Masala','This website','Pulse']);
  await expect(pulse).toHaveClass(/project-card--compact/);
  await expect(pulse).toContainText('IN DEVELOPMENT');
  await expect(pulse).toContainText('NOT A SCREENSHOT');
  await expect(pulse).not.toContainText(/coming soon/i);
  await page.getByRole('button',{name:'Mobile apps'}).click();
  await expect(pulse).toBeVisible();
  await expect(page.locator('.project-card--magnet')).toBeHidden();
  await expect(page.locator('.project-card--site')).toBeHidden();
  await page.getByRole('button',{name:'Websites'}).click();
  await expect(page.locator('.project-card--site')).toBeVisible();
  await expect(pulse).toBeHidden();
  await page.getByRole('button',{name:'All work'}).click();
  await pulse.getByRole('link',{name:/Read the concept/}).click();
  await expect(page).toHaveURL(/\/projects\/pulse\/$/);
  await expect(page.getByRole('heading',{name:/Pulse.*Productivity that feels alive/})).toBeVisible();
  await expect(page.locator('.pulse-feature-card')).toHaveCount(10);
  await expect(page.locator('.pulse-screen-gallery')).toBeHidden();
  await expect(page.locator('.pulse-hero-visual')).toContainText('NOT A SCREENSHOT');
  await expect(page.locator('.pulse-living-art')).toContainText('NOT A SCREENSHOT');
  await expect(page.locator('.pulse-truth-note')).toContainText('still in development');
  await expect(page.locator('.pulse-evidence-note')).toContainText('once the first version ships');
  await expect(page.locator('.pulse-cta a[href="/#work"]')).toBeVisible();
  await page.locator('.pulse-cta a[href="/#work"]').click();
  await expect(page).toHaveURL(/#work$/);
});

test('Pulse case study remains readable without horizontal overflow on mobile and tablet', async ({page}) => {
  for(const [width,height] of [[390,844],[320,700],[768,1024]]) {
    await page.setViewportSize({width,height});
    await page.goto('/projects/pulse/');
    await expect(page.getByRole('heading',{name:/Pulse.*Productivity that feels alive/})).toBeVisible();
    await expect(page.locator('.pulse-feature-grid')).toBeVisible();
    const dimensions=await page.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,width:innerWidth}));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width);
  }
});

test('project cards keep the requested gap, column layout, and bounded titles responsively', async ({page}) => {
  for(const [width,height,gap] of [[1920,1080,40],[1440,900,40],[1100,800,32],[944,1400,32],[768,1024,32],[390,844,24]]) {
    await page.setViewportSize({width,height});
    await page.goto('/');
    await page.locator('#work').scrollIntoViewIfNeeded();
    const result=await page.locator('.projects-list').evaluate(list=>{
      const cards=[...list.querySelectorAll('.project-card')];
      const rect=element=>{const r=element.getBoundingClientRect();return{left:r.left,right:r.right,width:r.width,top:r.top,bottom:r.bottom}};
      return {
        rowGap:parseFloat(getComputedStyle(list).rowGap),
        direction:getComputedStyle(cards[0]).flexDirection,
        filterWrap:getComputedStyle(document.querySelector('.project-filters')).flexWrap,
        overflow:document.documentElement.scrollWidth-innerWidth,
        cards:cards.map(card=>{
          const box=rect(card),copy=rect(card.querySelector('.project-copy'));
          const media=rect(card.querySelector('.project-art, .project-media'));
          const title=card.querySelector('.project-main h3');
          const range=document.createRange(); range.selectNodeContents(title);
          const textRects=[...range.getClientRects()].map(r=>({left:r.left,right:r.right}));
          return {box,copy,media,textRects};
        })
      };
    });
    expect(result.rowGap).toBe(gap);
    expect(result.filterWrap).toBe('wrap');
    expect(result.overflow).toBeLessThanOrEqual(0);
    expect(result.cards).toHaveLength(4);
    for(const {box,copy,media,textRects} of result.cards) {
      for(const line of textRects) {
        expect(line.left).toBeGreaterThanOrEqual(copy.left-1);
        expect(line.right).toBeLessThanOrEqual(copy.right+1);
      }
      if(width>1100) {
        expect(copy.left).toBeCloseTo(box.left,0);
        expect(copy.right).toBeCloseTo(media.left,0);
        expect(copy.width/box.width).toBeGreaterThan(.46);
        expect(copy.width/box.width).toBeLessThan(.50);
      } else {
        expect(result.direction).toBe('column');
        // Stacked: the app visual and the text never overlap (the visual leads on narrow screens).
        expect(media.top>=copy.bottom-1||copy.top>=media.bottom-1).toBe(true);
      }
    }
  }
});

test('character keeps the supplied still visible when cursor video is absent', async ({page}) => {
  await loaded(page);
  const state=await page.locator('[data-cursor-scrub]').getAttribute('data-scrub-state');
  expect(['poster-only','static']).toContain(state);
  await expect.poll(()=>page.locator('[data-cursor-scrub] img').evaluate(image=>image.naturalWidth)).toBeGreaterThan(0);
  const media=await page.locator('[data-cursor-scrub]').evaluate(root=>({
    still:root.querySelector('img').naturalWidth,
    source:root.querySelector('video').getAttribute('src'),
    muted:root.querySelector('video').muted,
    controls:root.querySelector('video').controls,
    autoplay:root.querySelector('video').autoplay,
    preload:root.querySelector('video').getAttribute('preload'),
    remotePlaybackDisabled:root.querySelector('video').hasAttribute('disableRemotePlayback')
  }));
  expect(media.still).toBeGreaterThan(0);
  expect(media.source).toBeNull();
  expect(media.muted).toBeTruthy();
  expect(media.controls).toBeFalsy();
  expect(media.autoplay).toBeFalsy();
  expect(media.preload).toBe('auto');
  expect(media.remotePlaybackDisabled).toBeTruthy();
});

test('CursorScrubVideo exposes configurable single-axis tracking and an empty-source state', async ({page}) => {
  await page.goto('/');
  const component=await page.evaluate(()=>{
    const root=document.createElement('div');
    document.body.append(root);
    const instance=new window.CursorScrubVideo(root,{axis:'vertical',reverse:true,trackingArea:'component',smoothing:.5,objectFit:'cover',borderRadius:6});
    const result={state:root.dataset.scrubState,message:root.querySelector('.cursor-scrub-empty').textContent,axis:root.dataset.axis,fit:getComputedStyle(root).getPropertyValue('--cursor-scrub-fit'),radius:getComputedStyle(root).getPropertyValue('--cursor-scrub-radius')};
    instance.destroy();
    root.remove();
    return result;
  });
  expect(component.state).toBe('empty');
  expect(component.message).toBe('Add a video file');
  expect(component.axis).toBe('vertical');
  expect(component.fit.trim()).toBe('cover');
  expect(component.radius.trim()).toBe('6px');
});

test('each container opens its own readable dock content', async ({page}) => {
  test.setTimeout(120000);
  await loaded(page);
  for(const id of ['intro','work','about','journey','toolkit','services','contact']) {
    const target=getContainer(page,id);
    if(await page.locator('.depot-content-dock').getAttribute('aria-hidden')==='false') {
      await page.keyboard.press('Escape');
      await expect(page.locator('.depot-content-dock')).toBeHidden();
      await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','IDLE');
    }
    await getTrigger(page,id).click();
    await expect(target).toHaveClass(/is-open/);
    await expect(page.locator('.depot-dock-content h2')).toBeVisible();
    await expect(page.locator('.depot-content-dock')).not.toHaveAttribute('inert','');
    await expect(page.locator('.depot-dock-content h2')).toContainText(({intro:'Umar',work:'work',about:'about me',journey:'build',toolkit:'box',services:'do',contact:'idea'})[id]);
  }
});

test('pickup passes through mechanical stages and returns previous container', async ({page}) => {
  await loaded(page);
  const original=await getContainer(page,'work').evaluate(el=>{const r=el.getBoundingClientRect(),s=document.querySelector('.depot-stage').getBoundingClientRect();return {x:r.x-s.x,y:r.y-s.y,transform:getComputedStyle(el).transform}});
  await page.locator('.hero').evaluate(el=>{
    new MutationObserver(()=>el.dataset.testStates=(el.dataset.testStates||'')+' '+el.dataset.depotState)
      .observe(el,{attributes:true,attributeFilter:['data-depot-state']});
  });
  await getTrigger(page,'work').click();
  await expect(getContainer(page,'work')).toHaveClass(/is-open/);
  await selectFromNav(page,'about');
  await expect(getContainer(page,'about')).toHaveClass(/is-open/);
  const states=(await page.locator('.hero').getAttribute('data-test-states')||'').split(/\s+/);
  for(const state of ['MOVING','LOWERING','GRABBING','LIFTING','OPENING','RETURNING']) expect(states).toContain(state);
  await expect(getContainer(page,'work')).not.toHaveClass(/is-selected/);
  await expect(getContainer(page,'about')).toHaveClass(/is-selected/);
  const returned=await getContainer(page,'work').evaluate(el=>{const r=el.getBoundingClientRect(),s=document.querySelector('.depot-stage').getBoundingClientRect();return {x:r.x-s.x,y:r.y-s.y,transform:getComputedStyle(el).transform}});
  expect(Math.abs(returned.x-original.x)).toBeLessThan(2);
  expect(Math.abs(returned.y-original.y)).toBeLessThan(2);
  expect(returned.transform).toBe(original.transform);
});

test('crane and grip stay aligned with selected container during travel and lift', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await loaded(page);
  // The whole pick-up is quick (about 1.1s), so the claw position is sampled in the page at the
  // exact moment the grip closes, and the sequence must finish well inside 1.2s.
  await page.evaluate(()=>{
    const hero=document.querySelector('.hero');
    new MutationObserver(()=>{
      const state=hero.dataset.depotState;
      if(state==='GRABBING'&&window.__travelDelta===undefined) {
        const box=document.querySelector('[data-depot-container="work"] .depot-trigger').getBoundingClientRect();
        const claw=document.querySelector('.depot-carriage').getBoundingClientRect();
        window.__travelDelta=Math.abs((box.left+box.width/2)-(claw.left+claw.width/2));
      }
      if(state==='MOVING'&&window.__movingAt===undefined) window.__movingAt=performance.now();
      if(state==='OPEN'&&window.__openAfter===undefined) window.__openAfter=performance.now()-window.__movingAt;
    }).observe(hero,{attributes:true,attributeFilter:['data-depot-state']});
  });
  await getTrigger(page,'work').click();
  await expect(getContainer(page,'work')).toHaveClass(/is-open/);
  await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','OPEN');
  const timing=await page.evaluate(()=>({delta:window.__travelDelta,openAfter:window.__openAfter}));
  expect(timing.delta).toBeLessThan(6);
  // The planned sequence is under 1.2s; wall time also includes frame latency on a busy machine.
  expect(Number(await page.locator('.hero').getAttribute('data-pickup-ms'))).toBeLessThan(1200);
  expect(timing.openAfter).toBeLessThan(2500);
});

test('resizing during transfer keeps the crane and selected load aligned', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await loaded(page);
  await getTrigger(page,'work').click();
  await page.setViewportSize({width:1024,height:768});
  await expect(getContainer(page,'work')).toHaveClass(/is-open/);
  const measure=()=>page.evaluate(()=>{
    const center=selector=>{const r=document.querySelector(selector).getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}};
    const box=center('[data-depot-container="work"] .depot-trigger');
    const claw=center('.depot-grip-head');
    const dock=document.querySelector('.depot-content-dock').getBoundingClientRect();
    const workspace=document.querySelector('.depot-workspace').getBoundingClientRect();
    return {dx:Math.abs(box.x-claw.x),dy:Math.abs(box.y-claw.y),dockInside:dock.left>=workspace.left&&dock.right<=workspace.right&&dock.top>=workspace.top&&dock.bottom<=workspace.bottom};
  });
  // Crane and box both glide to their new spots after the resize; they must end up together.
  await expect.poll(async()=>{const m=await measure();return m.dx<12&&m.dy<14;},{timeout:5000}).toBe(true);
  const aligned=await measure();
  expect(aligned.dx).toBeLessThan(12);
  expect(aligned.dy).toBeLessThan(14);
  expect(aligned.dockInside).toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('.depot-content-dock')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','IDLE');
});

test('rapid selections keep the latest requested container', async ({page}) => {
  await loaded(page);
  await getTrigger(page,'work').click();
  await getTrigger(page,'toolkit').click();
  await getTrigger(page,'contact').click();
  await expect(getContainer(page,'contact')).toHaveClass(/is-open/,{timeout:25000});
  await expect(getContainer(page,'work')).not.toHaveClass(/is-selected/);
});

test('keyboard, touch, Escape, and reduced motion are supported', async ({page,browser}) => {
  test.setTimeout(60000);
  await loaded(page);
  const work=getTrigger(page,'work');
  await work.focus();
  await expect(work).toBeFocused();
  await expect(work).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(getContainer(page,'work')).toHaveClass(/is-open/);
  await expect(page.locator('.depot-dock-content h2')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.depot-content-dock')).toBeHidden();
  await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','IDLE');
  await expect(work).toBeFocused();
  await getTrigger(page,'toolkit').focus();
  await page.keyboard.press('Enter');
  await expect(getContainer(page,'toolkit')).toHaveClass(/is-open/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.depot-content-dock')).toBeHidden();
  await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','IDLE');
  const contact=getTrigger(page,'contact');
  await contact.focus();
  await page.keyboard.press('Space');
  await expect(getContainer(page,'contact')).toHaveClass(/is-open/);
  await page.locator('.depot-dock-close').click();
  await expect(page.locator('.depot-content-dock')).toBeHidden();
  await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','IDLE');
  const context=await browser.newContext({reducedMotion:'reduce'});
  const reducedPage=await context.newPage();
  await reducedPage.goto('/');
  await expect(reducedPage.locator('.depot-intro')).toBeVisible();
  await getTrigger(reducedPage,'work').click();
  await expect(getContainer(reducedPage,'work')).toHaveClass(/is-open/);
  await context.close();
  const touchContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const touchPage=await touchContext.newPage();
  await loaded(touchPage);
  await getTrigger(touchPage,'contact').tap();
  await expect(getContainer(touchPage,'contact')).toHaveClass(/is-open/);
  await touchPage.locator('.depot-dock-close').tap();
  await expect(touchPage.locator('.hero')).toHaveAttribute('data-depot-state','IDLE');
  await touchContext.close();
});

test('hero navigation links to real sections; depot links still open containers', async ({page}) => {
  test.setTimeout(90000);
  await loaded(page);
  const shortcuts=await page.locator('.depot-shortcuts a').evaluateAll(links=>links.map(a=>[a.textContent.trim(),a.getAttribute('href')]));
  const header=await page.locator('.nav-links a').evaluateAll(links=>links.map(a=>[a.textContent.replace(/[↗\s]+$/,'').trim(),a.getAttribute('href')]));
  expect(shortcuts.map(([label])=>label)).toEqual(['Work','Services','About','Experience','Contact','Resume']);
  expect(header.map(([label])=>label)).toEqual(['Work','Services','About','Experience','Contact','Resume','Start a project']);
  for(const [,href] of shortcuts.filter(([,href])=>href.startsWith('#'))) expect(await page.locator(href).count()).toBe(1);
  await getTrigger(page,'intro').click();
  await expect(getContainer(page,'intro')).toHaveClass(/is-open/);
  await page.locator('.depot-dock-content a[data-depot-target="work"]').click();
  await expect(getContainer(page,'work')).toHaveClass(/is-open/);
  await expect(page.locator('.depot-dock-content a[href="https://play.google.com/store/apps/details?id=com.umar.beautify"]')).toHaveCount(1);
  await expect(page.locator('.depot-dock-content a[href="https://magnetmasala.com/"]')).toHaveCount(1);
  await expect(page.locator('.depot-dock-content a[href^="mailto:umar@umarsaeedqureshi.com"]')).toHaveCount(1);
  await selectFromNav(page,'toolkit');
  await expect(getContainer(page,'toolkit')).toHaveClass(/is-open/);
  await page.locator('.depot-state-lab').getByRole('button',{name:'Success',exact:true}).click();
  await expect(page.locator('.depot-state-output')).toContainText('action completed');
  await selectFromNav(page,'journey');
  await expect(getContainer(page,'journey')).toHaveClass(/is-open/);
  await expect(page.locator('.depot-dock-content')).toContainText('Discover');
  await selectFromNav(page,'about');
  await expect(page.locator('.depot-dock-content a[href="/assets/Umar-Saeed-Qureshi-Resume.pdf"]')).toHaveCount(1);
  await selectFromNav(page,'contact');
  await expect(page.locator('.depot-dock-content a[href="mailto:umar@umarsaeedqureshi.com"]')).toHaveCount(1);
  await expect(page.locator('.depot-dock-content a[href="https://github.com/umar200411/"]')).toHaveCount(1);
  await expect(page.locator('.depot-dock-content a[href="https://www.linkedin.com/in/umar-saeed-qureshi-8a6484296/"]')).toHaveCount(1);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(page.locator('#project-brief')).toBeVisible();
  await expect(page.locator('.site-footer a[href="mailto:umar@umarsaeedqureshi.com"]')).toBeVisible();
});

test('stage remains within viewport and captures idle plus opened content at every target size', async ({page}) => {
  test.setTimeout(240000);
  for(const [name,width,height] of sizes) {
    await page.setViewportSize({width,height});
    await loaded(page);
    const bounds=await page.evaluate(()=>{
      const rect=selector=>{const r=document.querySelector(selector).getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
      const stage=rect('.depot-stage');
      return {
        scrollWidth:document.documentElement.scrollWidth,
        intro:rect('.depot-intro'),workspace:rect('.depot-workspace'),stage,
        containers:[...document.querySelectorAll('.depot-trigger')].map(button=>{const r=button.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}}),
        character:{opacity:getComputedStyle(document.querySelector('.depot-character')).opacity,naturalWidth:document.querySelector('.cursor-scrub-poster')?.naturalWidth||0}
      };
    });
    expect(bounds.scrollWidth).toBeLessThanOrEqual(width);
    if(width>900) expect(bounds.intro.right).toBeLessThanOrEqual(bounds.workspace.x+2);
    for(const box of bounds.containers) {
      expect(box.x).toBeGreaterThanOrEqual(bounds.stage.x-8);
      expect(box.right).toBeLessThanOrEqual(bounds.stage.right+8);
      expect(box.y).toBeGreaterThanOrEqual(bounds.stage.y-8);
      expect(box.bottom).toBeLessThanOrEqual(bounds.stage.bottom+8);
    }
    expect(Number(bounds.character.opacity)).toBeGreaterThan(.8);
    expect(bounds.character.naturalWidth).toBeGreaterThan(0);
    await page.evaluate(()=>window.scrollTo(0,0));
    await capture(page,path.join('test-results',name+'-initial.png'),{animations:'disabled'});
    for(const id of ['about','work','contact']) {
      if(await page.locator('.depot-content-dock').getAttribute('aria-hidden')==='false') await page.keyboard.press('Escape');
      await getTrigger(page,id).click();
      await expect(getContainer(page,id)).toHaveClass(/is-open/);
      await expect(page.locator('.depot-dock-content')).toBeVisible();
      const panel=await page.locator('.depot-content-dock').evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,scrollHeight:el.querySelector('.depot-dock-content').scrollHeight,clientHeight:el.querySelector('.depot-dock-content').clientHeight}});
      expect(await page.locator('.depot-dock-content').evaluate(el=>getComputedStyle(el).overflowY)).toBe('auto');
      if(id==='about' && width<=1024) {
        expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
        const scroll=await page.locator('.depot-dock-content').evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollTop});
        expect(scroll).toBeGreaterThan(0);
      }
      const workspace=await page.locator('.depot-workspace').boundingBox();
      expect(panel.x).toBeGreaterThanOrEqual(workspace.x);
      expect(panel.right).toBeLessThanOrEqual(workspace.x+workspace.width);
      expect(panel.y).toBeGreaterThanOrEqual(workspace.y);
      expect(panel.bottom).toBeLessThanOrEqual(workspace.y+workspace.height);
      await capture(page,path.join('test-results',name+'-'+id+'-open.png'),{animations:'disabled'});
      await page.keyboard.press('Escape');
      await expect(page.locator('.depot-content-dock')).toBeHidden();
      await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','IDLE');
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  }
});

test('captures a representative container return and pickup transition', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await loaded(page);
  await getTrigger(page,'intro').click();
  await expect(getContainer(page,'intro')).toHaveClass(/is-open/);
  await page.locator('.depot-dock-content a[data-depot-target="work"]').click();
  await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','RETURNING');
  await expect(getContainer(page,'intro')).not.toHaveClass(/is-selected/);
  await capture(page,path.join('test-results','desktop-1440x900-switch-intro-to-work.png'));
  await expect(getContainer(page,'work')).toHaveClass(/is-open/);
});

test('a second click or Escape skips the crane animation', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await loaded(page);
  await getTrigger(page,'work').click();
  await getTrigger(page,'work').click({force:true});
  await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','OPEN',{timeout:400});
  await page.locator('.depot-dock-close').click();
  await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','IDLE');
  await getTrigger(page,'about').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.hero')).toHaveAttribute('data-depot-state','IDLE',{timeout:800});
  await expect(getContainer(page,'about')).not.toHaveClass(/is-selected/);
});

test('theme toggle switches between light and dark and remembers the choice', async ({browser}) => {
  const context = await browser.newContext({colorScheme:'dark'});
  const page = await context.newPage();
  await loaded(page);
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme','dark');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content','#05070f');
  const toggle = page.locator('.depot-tools .theme-toggle');
  await expect(toggle).toHaveAttribute('aria-label','Switch to light theme');
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme','light');
  await expect(toggle).toHaveAttribute('aria-label','Switch to dark theme');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content','#f4f6fb');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(244, 246, 251)');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme','light');
  await page.goto('/projects/beautify/');
  await expect(html).toHaveAttribute('data-theme','light');
  await page.locator('.site-header .theme-toggle').click();
  await expect(html).toHaveAttribute('data-theme','dark');
  await context.close();
  const lightDevice = await browser.newContext({colorScheme:'light'});
  const lightPage = await lightDevice.newPage();
  await lightPage.goto('/');
  await expect(lightPage.locator('html')).toHaveAttribute('data-theme','light');
  await lightDevice.close();
});

test('brief offers email and WhatsApp with the chosen project type', async ({page}) => {
  await loaded(page);
  await page.locator('#services').scrollIntoViewIfNeeded();
  await expect(page.locator('#services a[href="#project-brief"]')).toHaveCount(1);
  await expect(page.locator('.service-quote')).toHaveCount(0);
  await page.locator('#project-brief select[name="type"]').selectOption('Responsive website');
  await page.locator('#project-brief input[name="name"]').fill('Sara');
  await page.locator('#project-brief textarea[name="message"]').fill('A booking site for my studio.');
    await page.context().route('https://wa.me/**', route => route.fulfill({status:200,contentType:'text/html',body:'<p>WhatsApp</p>'}));
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('button',{name:/Send on WhatsApp/}).click()
  ]);
  await popup.waitForURL(/wa\.me\/923492287799\?text=/);
  const message = new URL(popup.url()).searchParams.get('text');
  expect(message).toContain("I'm Sara");
  expect(message).toContain('Project type: Responsive website');
  expect(message).toContain('A booking site for my studio.');
  await popup.close();
  await expect(page.locator('#faq .faq-item')).toHaveCount(4);
});

test('motion layer loads and leaves every section fully visible', async ({page}) => {
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await loaded(page);
  await expect(page.locator('html')).toHaveClass(/gsap/);
  await expect(page.getByRole('heading',{name:'I build Flutter apps and websites.'})).toBeVisible();
  // Every revealed block must end fully visible once it is on screen (some fade with scroll position
  // itself, so each one is checked in view rather than all at once from wherever the scroll stops).
  test.setTimeout(120000);
  const count=await page.locator('[data-reveal]').count();
  for(let i=0;i<count;i++) {
    const el=page.locator('[data-reveal]').nth(i);
    if(await el.evaluate(node=>Boolean(node.closest('[hidden]')))) continue;
    await el.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
    await expect.poll(()=>el.evaluate(node=>Number(getComputedStyle(node).opacity)),{timeout:5000}).toBeGreaterThan(.99);
  }
  await expect(page.locator('.release-window')).toContainText('ready to ship_');
  await expect(page.locator('.hero-path')).toHaveCount(2);
  await expect(page.locator('.depot-intro [data-count], .stat-number')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('container names are readable: nothing is drawn over them and they fit their box', async ({page}) => {
  for(const [width,height] of [[1920,1080],[1440,900],[1024,768],[768,1024],[390,844],[320,700]]) {
    await page.setViewportSize({width,height});
    await loaded(page);
    const bad=await page.evaluate(()=>[...document.querySelectorAll('.depot-container')].flatMap(box=>{
      const label=box.querySelector('.depot-container-label');
      const front=box.querySelector('.depot-face-front');
      const above=[...front.children].filter(el=>el.matches('.depot-door')).some(el=>Number(getComputedStyle(el).zIndex)>=Number(getComputedStyle(label).zIndex));
      return above||label.scrollWidth>label.clientWidth+1 ? [label.textContent] : [];
    }));
    expect(bad).toEqual([]);
  }
});

test('State Lab recovers from an error, shows an empty state and resets', async ({page}) => {
  await loaded(page);
  await page.locator('#state-lab').scrollIntoViewIfNeeded();
  const demo=page.locator('.state-demo'), run=page.locator('.state-trigger');
  await run.click();
  await expect(demo).toHaveAttribute('data-active-state','loading');
  await expect(demo).toHaveAttribute('data-active-state','error');
  await expect(run).toContainText('Try again');
  await run.click();
  await expect(demo).toHaveAttribute('data-active-state','success');
  await page.getByRole('button',{name:'Empty',exact:true}).click();
  await expect(page.locator('[data-state-title]')).toContainText('No open times');
  await page.getByRole('button',{name:'Reset',exact:true}).click();
  await expect(page.locator('[data-state-title]')).toHaveText('Ready to book');
  await expect(page.locator('.state-control[data-state="idle"]')).toHaveAttribute('aria-pressed','true');
});

test('hero heading keeps the space in "and websites." at every width', async ({page}) => {
  for(const width of [320,360,390,768,1024,1440]) {
    await page.setViewportSize({width,height:800});
    await loaded(page);
    await page.waitForTimeout(1300);
    const text=await page.locator('#hero-title').evaluate(el=>el.innerText.replace(/\s+/g,' ').trim());
    expect(text,String(width)).toBe('I build Flutter apps and websites.');
  }
});

test('no visible text is smaller than 12px', async ({page}) => {
  for(const url of ['/','/projects/beautify/','/projects/magnet-masala/','/projects/portfolio-website/','/projects/pulse/','/404.html']) for(const width of [390,1440]) {
    await page.setViewportSize({width,height:900});
    await page.goto(url);
    const small=await page.evaluate(()=>{
      const found=[]; const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()) {
        const node=walker.currentNode; if(!node.textContent.trim()) continue;
        const el=node.parentElement; const style=getComputedStyle(el);
        if(style.display==='none'||style.visibility==='hidden') continue;
        let size=parseFloat(style.fontSize); const svg=el.closest('svg');
        if(svg&&svg.viewBox.baseVal?.width) size*=svg.getBoundingClientRect().width/svg.viewBox.baseVal.width;
        if(size<11.95) found.push(node.textContent.trim().slice(0,30)+' '+size.toFixed(1));
      }
      return found;
    });
    expect(small,`${url} ${width}`).toEqual([]);
  }
});

test('phones get one visible header with a menu; on desktop the hidden header never takes focus', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await loaded(page);
  await expect(page.locator('.depot-nav')).toBeHidden();
  expect(await page.locator('.site-header').evaluate(el=>el.inert)).toBe(false);
  await page.locator('.nav-toggle').click();
  await expect(page.locator('#primary-nav a[href="#experience"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:1280,height:800});
  await page.reload();
  await loaded(page);
  expect(await page.locator('.site-header').evaluate(el=>el.inert)).toBe(true);
  await expect(page.locator('.depot-explore-toggle, .depot-more-links')).toHaveCount(0);
  await page.locator('#services').scrollIntoViewIfNeeded();
  await page.mouse.wheel(0,400);
  await expect.poll(()=>page.locator('.site-header').evaluate(el=>el.inert)).toBe(false);
});

test('command palette (Ctrl+K) jumps to a section and closes', async ({page}) => {
  await loaded(page);
  await page.keyboard.press('Control+k');
  const dialog=page.locator('dialog.lab-palette');
  await expect(dialog).toBeVisible();
  await page.keyboard.type('experience');
  await expect(dialog.locator('[role="option"]').first()).toContainText('Experience');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#experience$/);
  await expect(page.locator('#experience')).toBeFocused();
});

test('this website: card gallery switches to the phone shot, and the case study links on to Pulse', async ({page}) => {
  await loaded(page);
  const card=page.locator('.project-card--site');
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator('.project-num')).toHaveText('PROJECT 003');
  await expect(page.locator('.project-card--pulse .project-num')).toHaveText('PROJECT 004');
  await card.getByRole('button',{name:'Mobile'}).click();
  await expect(card.locator('#site-preview img')).toHaveAttribute('src',/home-phone-640\.webp$/);
  await expect(card.locator('.project-media')).toHaveClass(/is-mobile-preview/);
  await expect(card.getByRole('button',{name:'Mobile'})).toHaveAttribute('aria-pressed','true');
  await card.getByRole('button',{name:'Home'}).click();
  await expect(card.locator('.project-media')).not.toHaveClass(/is-mobile-preview/);
  await page.goto('/projects/portfolio-website/');
  await expect(page.locator('h1')).toContainText('This website');
  const images=await page.locator('main img').evaluateAll(imgs=>imgs.map(img=>img.getAttribute('src')));
  expect(images.length).toBeGreaterThan(5);
  for(const src of images) expect((await page.request.get(new URL(src,page.url()).href)).ok(),src).toBe(true);
  await expect(page.locator('.next-project-link')).toHaveAttribute('href','/projects/pulse/');
  await page.goto('/projects/magnet-masala/');
  await expect(page.locator('.next-project-link')).toHaveAttribute('href','/projects/portfolio-website/');
});

test('one scroll-progress bar, unique view-transition names, GA requested once', async ({page}) => {
  let gaRequests=0;
  await page.route(/googletagmanager/,route=>{ gaRequests++; route.abort(); });
  for(const url of ['/','/projects/beautify/','/projects/magnet-masala/','/projects/portfolio-website/','/projects/pulse/']) {
    await page.goto(url);
    expect(await page.locator('.scroll-progress, .motion-progress').count(),url).toBe(1);
    const names=await page.evaluate(()=>[...document.querySelectorAll('*')].map(el=>getComputedStyle(el).viewTransitionName).filter(name=>name&&name!=='none'));
    expect(new Set(names).size,url).toBe(names.length);
    expect(names.length,url).toBeGreaterThan(1);
  }
  // Count only this page view (an earlier visit above may have requested GA too).
  await page.goto('/projects/pulse/');
  gaRequests=0;
  await page.goto('/');
  await page.waitForLoadState('load');
  await expect.poll(()=>gaRequests,{timeout:9000}).toBe(1); // GA loads 5s after load (or on first interaction)
  await page.waitForTimeout(1500);
  expect(gaRequests).toBe(1);
  expect(await page.evaluate(()=>document.querySelectorAll('script[src*="googletagmanager"]').length)).toBe(1);
});

test('reduced motion shows everything at once; no JavaScript still shows everything', async ({browser}) => {
  const reducedContext=await browser.newContext({baseURL:'http://127.0.0.1:4173',reducedMotion:'reduce'});
  const reduced=await reducedContext.newPage();
  await reduced.goto('/');
  await reduced.locator('#toolkit').scrollIntoViewIfNeeded();
  expect(await reduced.evaluate(()=>[...document.querySelectorAll('.reveal')].filter(el=>!el.closest('[hidden]')&&getComputedStyle(el).opacity!=='1').length)).toBe(0);
  expect(await reduced.evaluate(()=>getComputedStyle(document.querySelector('.lab-aurora'),'::before').animationName)).toBe('none');
  await reducedContext.close();
  const noJsContext=await browser.newContext({baseURL:'http://127.0.0.1:4173',javaScriptEnabled:false});
  const noJs=await noJsContext.newPage();
  for(const url of ['/','/projects/beautify/']) {
    await noJs.goto(url);
    const hidden=await noJs.evaluate(()=>[...document.querySelectorAll('main h1, main h2, main h3, main p')].filter(el=>!el.closest('[hidden]')&&(getComputedStyle(el).opacity==='0'||getComputedStyle(el).visibility==='hidden')).length);
    expect(hidden,url).toBe(0);
  }
  await noJs.goto('/');
  await expect(noJs.locator('#work .project-card').first()).toBeVisible();
  await noJsContext.close();
});

test('minified CSS bundles are up to date with the source files', async () => {
  const fs=require('node:fs');
  const {build}=require('../../tools/build-css.cjs');
  for(const [name,css] of Object.entries(build())) expect(fs.readFileSync(path.join(__dirname,'../..',name),'utf8'),`${name}: run npm run build:css`).toBe(css);
});

test('brief preview mirrors the form as plain text, copies, and is never stored or sent', async ({page}) => {
  const requests=[];
  page.on('request',r=>requests.push(r.url()+(r.postData()||'')));
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__copied=t;return Promise.resolve()}}}));
  await loaded(page);
  await page.locator('#project-brief textarea').fill('<b>zebra</b> booking app');
  await expect(page.locator('[data-brief-preview]')).toContainText('<b>zebra</b> booking app');
  await expect(page.locator('[data-brief-preview] b')).toHaveCount(0);
  await page.locator('[data-brief-copy]').click();
  await expect(page.locator('.brief-status')).toHaveText('Message copied.');
  expect(await page.evaluate(()=>window.__copied)).toContain('zebra');
  expect(await page.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+document.cookie)).not.toContain('zebra');
  expect(requests.filter(r=>/zebra/i.test(r))).toEqual([]);
});

for(const url of ['/','/projects/pulse/','/projects/beautify/','/projects/magnet-masala/','/projects/portfolio-website/','/404.html']) {
  test(`no horizontal overflow, broken local files or script errors: ${url}`, async ({page}) => {
    test.setTimeout(90000);
    const problems=[];
    page.on('pageerror',e=>problems.push(e.message));
    page.on('response',r=>{ if(r.url().startsWith('http://127.0.0.1')&&r.status()>=400) problems.push(r.status()+' '+r.url()); });
    for(const width of [320,390,768,1024,1440]) {
      await page.setViewportSize({width,height:width<700?800:900});
      await page.goto(url);
      await page.evaluate(async()=>{ for(let y=0;y<document.documentElement.scrollHeight;y+=700){ window.scrollTo(0,y); await new Promise(r=>setTimeout(r,20)); } });
      expect(await page.evaluate(()=>document.documentElement.scrollWidth),String(width)).toBeLessThanOrEqual(width);
    }
    const anchors=await page.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href').slice(1)).filter(id=>id&&!document.getElementById(id)));
    expect(anchors).toEqual([]);
    expect(problems).toEqual([]);
  });
  for(const colorScheme of ['dark','light']) for(const width of [390,1440]) {
    test(`axe: ${url} ${colorScheme} ${width}`, async ({browser,browserName}) => {
      test.skip(browserName!=='chromium','axe runs once');
      const context=await browser.newContext({baseURL:'http://127.0.0.1:4173',colorScheme,reducedMotion:'reduce',viewport:{width,height:900}});
      const page=await context.newPage();
      await page.goto(url);
      await page.waitForTimeout(600);
      const {violations}=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
      expect(violations.map(v=>`${v.id}: ${v.nodes.slice(0,12).map(n=>n.target.join(' ')+' '+(n.any[0]?.data?.contrastRatio||'')).join(' | ')}`)).toEqual([]);
      await context.close();
    });
  }
}
