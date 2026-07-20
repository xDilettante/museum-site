# Museum final audit

Audit date: 2026-07-20. Baseline: Chromium from Playwright 1.61.1, browser scale 100%, `deviceScaleFactor: 1`, reduced motion for deterministic screenshots. Source of truth: RS School Museum fixed/adaptive/DOM requirements and the official 1920/1024/768/420 reference screenshots.

The historical Figma layer inspector remains unavailable without edit access. High-resolution reference screenshots are available locally, so observable geometry, spacing, typography, crop and section boundaries are checked directly; hidden Figma-only constraints cannot be certified.

## Visual and structural acceptance

| Area | Verdict | Evidence |
| --- | --- | --- |
| Header | PASS | `tests/museum.spec.js`; `test-results/artifacts/header-welcome-1920.png`; desktop crop RMSE 0.0438 |
| Welcome | PASS | five official images, infinite slider and swipe tests in `tests/welcome-slider.spec.js`; header/Welcome crop above |
| Visiting | PARTIAL | six-card geometry, links, focus and responsive grids pass; four official PNG exports are used and two clearly labelled SVG placeholders remain (`docs/missing-assets.md`) |
| Explore | PASS | official before/after assets, bounded range and responsive comparison; `tests/museum.spec.js`; `test-results/artifacts/explore-1920.png` |
| Video | PASS | official MP4/posters, custom controls, hotkeys, YouTube coordination and cyclic slider; `tests/video.spec.js`; `test-results/artifacts/video-1920.png` |
| Gallery | PASS | official 15 images, desktop RMSE 0.0146, repeatable IntersectionObserver reveal and reduced-motion fallback; `tests/gallery.spec.js` |
| Tickets | PASS | official-aligned artwork, single persisted state and reference mobile image/calculator layout; desktop RMSE 0.0434; `tests/tickets.spec.js`; `tests/responsive.spec.js` |
| Parallax | PASS | required fixed-background behavior is implemented. A single static crop is scroll-position dependent and is not treated as a pixel metric |
| Contacts | PARTIAL | geometry, five markers, keyboard zoom and offline fallback pass; OSM greyscale tiles are similar but not identical to the historical map style (`tests/contacts.spec.js`) |
| Footer | PASS | two navigation areas, social links, hover/focus and responsive layout; `tests/footer.spec.js`; desktop RMSE 0.0593 |
| Booking | PASS | synchronized calculators, date/time rules, validation, overlay, focus trap/return and scroll lock; `tests/booking.spec.js` |

The final production page is exactly `1920 × 9334`, matching the official screenshot dimensions. Section boundaries are: Welcome 150/810, Visiting 960/1270, Explore 2230/865, Video 3095/1392, Gallery 4487/2200, Tickets 6687/893, parallax 7580/400, Contacts 7980/963, Footer 8943/391 (top/height in CSS px).

The automated visual run writes fresh, ignored working artifacts for side-by-side review:

- section crops at 1920 px from `tests/museum.spec.js`;
- full adaptive pages `page-1024.png`, `page-768.png`, `page-420.png` and `page-320.png`
  from `tests/responsive.spec.js`.

RMSE is supplemental only. Each section was also inspected side by side for container bounds, offsets, typography, crop, controls and neighboring regressions.

## DOM rubric

| Criterion | Verdict | Evidence |
| --- | --- | --- |
| Welcome slider 24/24 | PASS | arrows, bullets, mouse/touch swipe, smooth cyclic clones, counter and rapid-input settling in `tests/welcome-slider.spec.js` |
| Video slider 20/20 | PASS | five items, lazy YouTube iframe registry, single-player invariant, bullets/arrows and reset in `tests/video.spec.js` |
| Custom player 36/36 | PASS | play/pause, seek, volume, mute restore, fullscreen and exact task hotkey directions in `tests/video.spec.js` |
| Explore comparison 10/10 | PASS | native bounded range and official images in `tests/museum.spec.js` |
| Gallery animation 8/8 | PASS | repeatable observer transitions and reduced-motion handling in `tests/gallery.spec.js` |
| Tickets calculator 10/10 | PASS | price types, clamping, total and localStorage reload in `tests/tickets.spec.js` |
| Booking calculator 22/22 | PASS | shared ticket store, date/time/type/count overview sync and modal states in `tests/booking.spec.js` |
| Validation 8/8 | PASS | exact name/email/phone constraints, inline errors and recovery in `tests/booking.spec.js` |
| Map 12/12 | PASS | Leaflet initialization, five reference positions, keyboard operation and offline behavior in `tests/contacts.spec.js` |

The browser console reports the fixed, adaptive and DOM self-assessments. The adaptive score is intentionally reduced for the two unresolved Visiting images.

## Responsive audit

PASS for widths 1600, 1440, 1280, 1024, 900, 768, 600, 500, 420, 390, 360 and 320 px. At every width `scrollWidth <= clientWidth`. Official endpoint section heights (±10 px), title sizes, Gallery/Visiting columns, 420 px Tickets/Contacts/Footer geometry, burger states and Booking bounds are asserted in `tests/responsive.spec.js`.

Absolute pixel-perfect status remains PARTIAL because Figma layer inspection and two Visiting exports are unavailable. This does not block the responsive implementation.

## Accessibility

- PASS: one `h1` in Welcome, semantic regions, labels, alt text, accessible icon buttons, focus-visible, burger ARIA, dialog focus trap/return and reduced motion.
- PASS: axe automated scans for desktop, open 420 px navigation and open 768 px Booking dialog have no serious or critical violations (`tests/accessibility.spec.js`).
- PASS: Lighthouse Accessibility 100.
- PARTIAL/manual: the full axe report has zero violations but marks video captions and seven image/overlap contrast cases as incomplete. Counter text is white on black; video labels use the reference image/text-shadow treatment. No official caption file was provided, so a truthful caption track cannot be created.

Automated axe is evidence for detectable rules only and is not a claim of complete WCAG conformance.

## Performance and runtime

Production-preview Lighthouse 13.4.0 in its mobile profile reports Performance 81,
Accessibility 100, Best Practices 100 and SEO 100, with FCP 1.4 s, LCP 5.1 s,
CLS 0.001 and TBT 0 ms (`test-results/artifacts/lighthouse-mobile-final.json`). The score
is reported as measured, without substituting an unthrottled desktop result.

`npm audit --registry=https://registry.npmjs.org` reports zero vulnerabilities. The production bundle has one runtime dependency: Leaflet 1.9.4. Original source images remain intact; smaller WebP/AVIF derivatives of the Welcome images are selected at adaptive widths. The main MP4 is metadata-preloaded, YouTube iframes are created lazily, and Leaflet is split into a deferred map chunk.

## Remaining limitations

1. Exact Mona Lisa and Night Palace Visiting exports are missing; their labelled placeholders are the only material section-fidelity blocker.
2. The historical Figma layer inspector cannot be accessed, so screenshot-observable values are verified but hidden design constraints cannot be certified.
3. OpenStreetMap tiles differ visually from the historical map provider.
4. No official captions/transcript asset is available for the local video.
5. npm tooling prints a Node `DEP0169 url.parse()` deprecation warning; this is not emitted in the browser and does not affect build/runtime behavior.
6. Lighthouse mobile performance is 81; the remaining estimate is dominated by throttled LCP and below-the-fold image delivery, not main-thread blocking (TBT is 0 ms).
