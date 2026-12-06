# Umar Saeed Qureshi — Portfolio Website

This is the static portfolio website for **Umar Saeed Qureshi**, Flutter & Web Developer. Its redesigned hero pairs the original blue shipping-container depot with a two-column introduction and responsive interactive workspace; the detailed project, experience, toolkit, State Lab, services, process, and contact sections remain available below it.

## Files

- `index.html` — all page content and SEO metadata
- `site.css` — shared design system with light and dark themes (tokens, header, sections, footer) for every page
- `depot.css` — the interactive container-depot hero
- `case-study.css` — Beautify, Magnet Masala, This website (`projects/portfolio-website/`) and Pulse case-study pages
- `refresh.css` — the 2026 refresh, loaded last on every page: self-hosted fonts, larger depot containers, tighter section rhythm, fuller project cards, State Lab slots, FAQ and footer layouts. Remove its `<link>` to compare with the older styling
- `assets/illustrations/` — drawn concept art for Pulse (labelled as illustrations, never as screenshots)
- `lab.css` / `lab.js` — the "precision tech lab" layer, loaded last: aurora glow, film grain, glass rims with a turning gradient border on hover, gradient sweep on accent words, decoding mono eyebrows, pointer tilt and sheen on mock-ups, depot HUD (corner brackets, status readout, scan line), press ripple, cross-page View Transitions and a Ctrl K / ⌘K command palette. All decorative: static with reduced motion, lighter on phones, off on `fx-lite` devices
- `404.html` — custom not-found page (GitHub Pages serves it automatically; `.htaccess` points Apache at it)
- `docs/TODO-umar.md` — every placeholder that still needs real facts
- `home.min.css`, `case.min.css`, `base.min.css` — what the pages actually load: one minified stylesheet per page type, built from the CSS files above. **After editing any `.css` file, run `npm run build:css`** (the test suite fails if a bundle is out of date)
- Scroll-driven motion (end of `lab.css`): the hero lifts away, project mock-ups drift and closing headlines grow in, all driven by CSS scroll timelines on the compositor, so they cost no JavaScript
- `motion-loader.js` — loads GSAP and `animations.js` after the page has loaded, and only on desktops with a mouse (not on phones, with reduced motion, or on low-power devices). Scrolling is always native (no smooth-scroll library), and phones keep the CSS animations
- Speed notes: Google Analytics loads on the first scroll/tap/key press or 5 seconds after load; on phones, below-the-fold sections use `content-visibility: auto` and the hero headline is painted without animation
- `script.js` — sticky header, mobile menu, reveal animations, galleries, copy-email interaction
- `effects.js` — visual effects layer: hero starfield, contact particle field, hero/card pointer spotlights, floating back-to-top progress ring, and off-screen animation pausing. Effects scale to the device (fewer particles, 30 fps and capped pixel density on touch devices, static on low-power devices that the inline head script flags with `fx-lite`) and render a single still frame for `prefers-reduced-motion`
- Images: pages load the `.webp` versions of the portrait and screenshots (about 83% smaller); the original `.png`/`.jpg` files stay for social-preview tags and as source files
- `assets/favicon.svg` — browser icon
- `assets/social-preview.svg` — social sharing placeholder graphic
- `robots.txt` — search engine crawl configuration
- `sitemap.xml` — update after your final domain is selected

## Light and dark themes

- The site follows the visitor's device setting. The sun/moon button in the hero bar and the sticky header switches themes; the choice is saved in the browser (`localStorage` key `theme`) and applied by the inline `<head>` script before the first paint, so there is no flash of the wrong theme.
- Colours are theme tokens: dark values in `:root` and light values in `:root[data-theme="light"]` at the top of `site.css`. The hero's light layer is at the end of `depot.css`, and case-study tweaks are at the end of `case-study.css`. Neon fills such as the lime buttons use `--lime-fill` so they look the same in both themes; device mock-ups and terminal windows stay dark on purpose.
- Every text element on all four pages was measured against the real rendered background and meets WCAG AA contrast in both themes.

## Client features

- "Start a project" calls to action (header, hero, a floating button on phones) lead to the contact section.
- Each service has a "Get a quote" link that scrolls to the quick brief with the project type already chosen.
- The quick brief sends by email or WhatsApp with the details pre-filled. The WhatsApp number it uses is set in `script.js` (`wa.me/923492287799`).
- The FAQ answers the usual first questions (remote work, cost, timeline, existing apps, design, Google Play). Review the answers so they match how you work.
- Social preview cards (`assets/og/*.jpg`) give every page its own image when the link is shared on WhatsApp, LinkedIn, X or Facebook. After changing a headline, regenerate them with `npm run og-cards` while a local server is running.

## Visual effects and performance

- **Tuning:** particle counts and frame rates live at the top of each scene in `effects.js` (`starfieldScene`, `constellationScene`); colours come from the `site.css` tokens. The "Effects & motion layer" section at the end of `site.css` and the "Motion" block near the end of `depot.css` hold the CSS animations.
- **Device tiers:** the inline script in each page's `<head>` adds `fx-lite` on devices that report Data Saver, ≤2 GB memory, or ≤2 CPU cores; those devices keep the full design with static effects and no backdrop blur. Touch devices run the canvases at 30 fps with a lower pixel density.
- **Accessibility:** with `prefers-reduced-motion: reduce`, the canvases draw one still frame and CSS animations are skipped; decorative layers are `aria-hidden`.
- **Adding images:** export screenshots as `.webp` (keep a `.png`/`.jpg` alongside only if it is used for social previews).

## Easiest way to preview

```sh
npm ci
npm start        # http://127.0.0.1:4173
npm test         # Chromium; npm run test:all-browsers adds Firefox and WebKit
```

Double-clicking `index.html` also works for the homepage; the case studies need the local server.

## Hosting — GitHub Pages (live)

The site is live at `https://umarsaeedqureshi.com`, served by GitHub Pages from the `main` branch (repository root) of `umar200411/umar200411.github.io`. The `CNAME` file holds the custom domain and `.nojekyll` makes Pages serve the files as they are.

- **Publishing:** work on a branch, open a pull request, and merge it into `main`. Pages rebuilds within a minute or two. Anything pushed to `main` goes live.
- **404:** Pages serves `404.html` for missing URLs automatically.
- **HTTPS and compression:** handled by GitHub Pages (enable "Enforce HTTPS" in the repository's Pages settings). `.htaccess` is only used if the site is ever moved to an Apache host such as Hostinger; Pages ignores it.
- **Cache busting:** stylesheets and scripts are linked with `?v=YYYYMMDD-n`. Bump it in every page when you change CSS or JS so returning visitors get the new files.
- **After a release:** check the home page, a case study, the mobile menu, email/WhatsApp links and the Google Play link on the live domain. Submit `https://umarsaeedqureshi.com/sitemap.xml` in Google Search Console if the pages changed.

## Suggested next upgrades

- Fill in the placeholders listed in `docs/TODO-umar.md` (stats, job titles and dates, education, case-study results, code links)
- Fresh, uncropped Beautify screenshots at 2×
- Testimonials from clients or managers (the section is ready and hidden)
- 2–4 additional project case studies
- Retake the screenshots in `assets/projects/portfolio-website/` after a visible redesign, so the site's own case study shows the current version


## Your final setup
- Domain: https://umarsaeedqureshi.com
- Professional email: umar@umarsaeedqureshi.com

# umar200411.github.io

## Portfolio Depot and cursor character

The hero's 3D shipping-container depot is powered by `depot.js` and `depot.css`. Selected portfolio summaries appear in a separate accessible content dock, while the complete original page sections below retain their galleries, filters, State Lab, and contact interactions. Beautify is the featured project; Pulse (in development) has a concept case study at `projects/pulse/`. Pulse screenshots and app source were not present in this repository, so its image areas are explicitly labeled placeholders and feature details are presented as evolving product scope rather than verified shipped functionality. Add authentic media files under `assets/projects/pulse/` and update `pulse-media.js`; the page's image slots will use them while retaining placeholders for unset or failed files. Character video scrubbing is implemented as a dependency-free native module in `cursor-scrub-video.js`. The current stage uses responsive exports of `assets/character-still.png` (`character-still-{480,800,1200,1672}.{avif,webp}`); the matching cursor video has not been supplied, so no eye/head tracking is simulated. See [the CursorScrubVideo guide](docs/cursor-scrub-video.md) for asset preparation and verification details.
