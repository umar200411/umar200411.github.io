# Things only Umar can fill in

Every gap is marked in the code with `TODO(umar)`; run `grep -rn "TODO(umar)" index.html projects docs` to find them. Nothing below is shown to visitors until you fill it in (empty slots are hidden, never printed as "___").

## Numbers (one stats block, in About: `index.html`, commented out)
- Beautify installs, Play rating, users/salons
- Magnet Masala orders or visits (only if the client agrees)
- Years of experience
Uncomment the `<dl class="about-stats">` block once they are real.

## Experience (`index.html` → `#experience`, and `docs/resume-source.py`)
- Zamindar Technologies: exact job title, dates, 2–3 bullets about what you built
- Token Talent: exact job title, dates, 2–3 bullets about the ESS screens you built

## Resume (`docs/resume-source.py`)
- Education: degree, institution, dates
- A results bullet for Beautify; stack and outcome for Magnet Masala
- Then run `python docs/resume-source.py` (needs ReportLab) to rebuild `assets/Umar-Saeed-Qureshi-Resume.pdf`. The script lists anything still missing.

## Case studies
- Beautify: why you built it; a card on double-booking / Firestore security rules if you did that work; Play Console numbers; repo or code-sample link
- Magnet Masala: who the client is and how they took orders before; the real code decisions (framework, cart, WhatsApp message); outcomes; repo or code-sample link
- Pulse: state management and backend choice; results once in testing; repo link when ready

## Media
- Fresh, uncropped Beautify screenshots at 2× (828×1792 or larger); the Google Play originals are 414×896 and the Discover one is cut off on the left

## Testimonials (`index.html` → `#testimonials`, hidden)
- Real quotes with permission; then remove `hidden` and renumber the eyebrows after it
