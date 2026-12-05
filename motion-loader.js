/* ==========================================================================
   Loads the GSAP + Lenis motion layer (animations.js) only where it adds
   something, and only once the page has finished loading:
     - desktop-style devices with a mouse or trackpad (fine pointer + hover)
     - no reduced-motion preference, not flagged as a low-power device
   Phones and tablets skip it entirely: they scroll natively and keep the CSS
   animations and fallbacks in script.js, which saves ~56 KB of JavaScript and
   a lot of layout work on the devices that can least afford it.
   ========================================================================== */
(() => {
  'use strict';
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || reduced || document.documentElement.classList.contains('fx-lite')) return;

  const base = document.currentScript ? new URL('.', document.currentScript.src).href : '/';
  const version = document.currentScript ? new URL(document.currentScript.src).search : '';
  const cdn = 'https://cdn.jsdelivr.net/npm/';
  const scripts = [
    [cdn + 'gsap@3.13.0/dist/gsap.min.js', 'sha384-HOvlOYPIs/zjoIkWUGXkVmXsjr8GuZLV+Q+rcPwmJOVZVpvTSXQChiN4t9Euv9Vc'],
    [cdn + 'gsap@3.13.0/dist/ScrollTrigger.min.js', 'sha384-P8VzCVnT9NBUkMrpcIZrJbA7EBjJvh/fJS6PmP+4nLIM284DtsImIv8D0fFjIkeh'],
    [cdn + 'gsap@3.13.0/dist/Flip.min.js', 'sha384-lg3+EgIwmxYq9YD4ix279pdUEasqmOS17fF+2mI/NEg6JHkawYaWYpJ6nKZenPOy'],
    [cdn + 'lenis@1.3.4/dist/lenis.min.js', 'sha384-FKTX0CNJ8ngN1oGMBReVu7mvjTJyjFiD5etb1NKnYxc+8eFI2O0KWnksTN+oTFcu'],
    [base + 'animations.js' + version, '']
  ];
  const start = () => scripts.forEach(([src, integrity]) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = false; // download in parallel, run in this order (GSAP before its plugins)
    if (integrity) { script.integrity = integrity; script.crossOrigin = 'anonymous'; }
    document.body.append(script);
  });
  const whenIdle = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 2000 }) : setTimeout(start, 300));
  if (document.readyState === 'complete') whenIdle();
  else addEventListener('load', whenIdle, { once: true });
})();
