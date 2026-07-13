# DUSiglo21 — Migration Notes (Webflow export → independent static site)

This directory (`independent-static-site/`) is a fully self-contained,
framework-free copy of the site. It is safe to upload as-is into a
`public_html` directory on any traditional Apache host (Hostinger,
GoDaddy, etc.). No build step, no Node/npm, no database, and — outside
of one small PHP mail script for the contact form — no server-side
language is required.

The original Webflow export at the repository root was **not modified**
and remains available for rollback/reference. See `docs/MIGRATION_AUDIT.md`
at the repo root for the phase-1 audit this migration was built from.

---

## 1. Removed Webflow dependencies

| Removed | Replaced with |
|---|---|
| `js/webflow.js` (Webflow's runtime: navbar, IX2 animation engine, lightbox, forms — confirmed via its embedded per-element interaction JSON) | `js/site.js` — a single, dependency-free vanilla JS file (see §2). |
| jQuery 3.5.1, loaded from Webflow's own CDN (`d3e54v103j8qbb.cloudfront.net/js/jquery...?site=<webflow-site-id>`) | Nothing — `site.js` needs no library. |
| `ajax.googleapis.com/.../webfont.js` + inline `WebFont.load(...)` | A plain `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:...&family=Fira+Sans:...">` tag — same font families/weights (Montserrat all 9 weights + italics, Fira Sans 200/400/600/800), no JS required to load them. |
| `<html data-wf-page="…" data-wf-site="…">` | `<html lang="es">` (also fixes the missing-`lang` accessibility gap flagged in the audit). |
| `<meta name="generator" content="Webflow">` | removed, no replacement needed. |
| Webflow "created in Webflow" / "Last Published" HTML comments | removed. |
| `data-w-id="…"` (102 occurrences — Webflow Designer element IDs used to key into the IX2 interaction config baked into `webflow.js`) | removed everywhere. Where an element's `data-w-id` corresponded to an actual load/scroll reveal animation (had a matching inline `opacity:0` / `transform:translate3d(...)` starting state), it was replaced by `data-ix-x` / `data-ix-y` + an `is-ix` class (see §2). Elements whose `data-w-id` had **no** matching starting-state style were simply Designer-only identifiers with no runtime behavior attached and were dropped with no functional loss. |
| Inline IX2 "starting state" styles (`style="opacity:0;transform:translate3d(...)"` etc., 61 elements) | `data-ix-x`, `data-ix-y`, and an `is-ix` class, consumed by `site.js`'s reveal module. The page is now **fully visible with no styling applied by default** — the hide→reveal effect is only ever added by JS at runtime (see §2 and §4 progressive enhancement). |
| `og:image` / `twitter:image` pointing at `https://uploads-ssl.webflow.com/…/DS21_OGraph.png` | `https://www.dusiglo21.com/images/DS21_OGraph.png` — an identical copy of that image already existed locally in the export and is now used instead of the Webflow-hosted one. |
| Webflow's contact-form submission mechanism (`webflow.js`'s forms module posting to `formdata.webflow.com`, authenticated against the Webflow site ID — confirmed broken once off Webflow hosting, per the phase-1 audit) | `contact-handler.php`, a small self-contained PHP mail script (see §5). |
| Duplicate `@font-face` blocks in `css/dusiglo21.webflow.css` (the four Tahoma faces were declared twice, byte-for-byte, once with double quotes and once with single quotes) | The duplicate block was deleted; the first (identical) declaration remains. |

**Not removed** (kept exactly as exported, still required):
- `css/webflow.css` and `css/normalize.css` — the actual component/reset styling for `.w-nav*`, `.w-lightbox*`, `.w-form*`, grid/utility classes, etc. `site.js`'s replacements were deliberately built to reuse these exact class names so all of this CSS keeps working unmodified (see §2).
- `css/dusiglo21.webflow.css` — the site's real design (colors, layout, typography, breakpoints). Untouched except for the duplicate `@font-face` removal above.
- The inline `w-mod-js` / `w-mod-touch` bootstrap `<script>` in every `<head>` — tiny, side-effect-free, and `dusiglo21.webflow.css`/`webflow.css` may still gate rules on those classes.
- Hotjar tracking snippet (site ID 2750193) — third-party analytics, domain-agnostic, not Webflow-specific. Preserved per the "keep valid external tools" rule.
- Google Fonts hosting itself (`fonts.googleapis.com` / `fonts.gstatic.com`) — legitimate, persistent third-party font hosting, not Webflow's. Only the *loader mechanism* (Webflow's `webfont.js`) was swapped for a plain `<link>`.
- The `<a href="https://pozosparaiso.com/">` external nav link and the Embedly-wrapped YouTube embeds on `index.html` — both pre-existing, intentional third-party integrations, unrelated to Webflow hosting.

---

## 2. Replaced interactions

All four interactive systems that actually exist on this site (confirmed in the phase-1 audit: **no** tabs, sliders, dropdowns, or accordions are used anywhere) were rebuilt in plain JavaScript inside `js/site.js`, with zero external libraries:

### Mobile navigation
Reuses the original `.w-nav` / `.w-nav-menu` / `.w-nav-button` / `[data-nav-menu-open]` / `.w--open` markup and CSS already shipped in `css/webflow.css`. `site.js` just toggles the `data-nav-menu-open` attribute and `.w--open` class on click/keyboard activation — all show/hide/collapse-at-991px behavior comes from the untouched original CSS. A small `dusiglo21NavIn` fade/slide keyframe was added in `css/site.css` for polish (Webflow originally drove the open/close motion from JS-side timing that isn't recoverable from the export; this substitute preserves the essential rounded fade-down motion at the correct breakpoint).

### Scroll-triggered and page-load reveal animations
Webflow's actual IX2 interaction config (durations, easing curves, trigger types) turned out to be baked directly into `js/webflow.js` itself, not present anywhere in the HTML — so it could not be extracted verbatim. Instead, each animated element's own inline starting-state style (which **was** present in the HTML, e.g. `opacity:0; transform:translate3d(149px,0,0)` for hero titles, `translate3d(0,100px,0)` for cards) was preserved as `data-ix-x` / `data-ix-y` data attributes. `site.js` sets that starting state via JS at runtime, then uses a single `IntersectionObserver` to clear it (fade/slide to the element's natural CSS state) the first time each element scrolls into view — which also naturally covers "page load" animations for anything already in the initial viewport (hero sections). This is a faithful visual approximation of the original effect, not a byte-for-byte replay of Webflow's exact easing curve/duration per element.

### Lightbox photo galleries
`maquinaria.html`, `proyectos.html`, and `concesiones-de-agua.html` each embed one `<script type="application/json" class="w-json">` block per photo (image URL, dimensions, and a `"group"` key) inside every `.w-lightbox` trigger — this metadata was **not removed**; `site.js` reads it directly at runtime. On click, it builds the standard Webflow lightbox DOM (`.w-lightbox-backdrop` / `-container` / `-content` / `-frame` / `-figure` / `-img` / `-caption` / `-control` / `-left` / `-right` / `-close`) so every visual rule already defined in `css/webflow.css` (arrows, spinner, backdrop dimming, responsive sizing) applies with no new CSS needed. Triggers sharing the same `"group"` value navigate together via left/right arrows and arrow keys, in DOM order — matching Webflow's own grouping behavior. Escape closes, clicking the backdrop closes, and `document.documentElement` gets the existing `.w-lightbox-noscroll` class (already defined in `webflow.css`) while open.

### Hover states, active-page nav highlighting, responsive breakpoints
Not touched — these were already pure CSS / static per-page HTML in the original export and needed no JavaScript replacement.

---

## 3. External dependencies that remain

| Dependency | Why it stayed |
|---|---|
| Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`) — Montserrat, Fira Sans | Legitimate, persistent third-party font hosting; only the loader mechanism changed (see §1). |
| Hotjar (`static.hotjar.com`, site ID 2750193) | Valid analytics/heatmap integration, unrelated to Webflow, preserved unchanged on every page. |
| Embedly-wrapped YouTube embeds on `index.html` (`cdn.embedly.com` → `youtube.com`) | Pre-existing, intentional video embed; left as-is per "do not remove third-party widgets that are intentionally hosted externally." |
| Google Drive direct-download links (`descargas.html`, `material-interno.html`) | External document hosting the client already relies on; out of scope to localize. |
| `https://pozosparaiso.com/` nav link | Pre-existing external site link, unrelated to Webflow. |

**No WhatsApp integration exists anywhere in this export.** The migration brief mentioned preserving WhatsApp links, but none were found in the source (only a `mailto:` link on `contacto.html`). Nothing was invented — flagged again here as it was in the phase-1 audit for the client to confirm whether a WhatsApp link should be added as new content (outside this migration's scope, since rule 1 prohibits changing content).

---

## 4. Progressive enhancement

- **Navigation** is plain `<a href>` links to real `.html` files everywhere — works with JS fully disabled; only the *mobile hamburger toggle* needs JS (without it, the nav menu stays in whatever state the ≤991px CSS default is, which is hidden with the button non-functional — see "Known limitations" below).
- **Reveal animations**: by design, `is-ix` elements have **no** hiding CSS rule anywhere in the stylesheets — `site.js` is the only thing that ever sets `opacity:0`, and only immediately before animating back in. If JS fails to load entirely, every element is simply visible from the start, in its correct final layout position. Nothing on the page depends on JS for content to *appear*.
- **Lightbox**: without JS, the photo grid `<a href="#">` triggers do nothing (they don't navigate anywhere useful), but every photo is still visible inline at its normal size in the grid — no content is hidden or lost.
- **Contact form**: works completely without JS — it's a normal HTML `<form method="post" action="contact-handler.php">`; PHP renders a full confirmation/error page on submit. JS only adds an optional `fetch`-based enhancement to avoid the page navigation and show the existing `.w-form-done` / `.w-form-fail` panels inline instead (see §5).

---

## 5. Contact form — what changed and why

The original form (`contacto.html`) had `method="get"` and no `action`, because Webflow's JS intercepted the submit event and posted to `formdata.webflow.com`, authenticated by the site's Webflow ID — confirmed in the phase-1 audit to be **non-functional the moment the site leaves Webflow hosting**.

This migration does not use Node/npm/build tools, and the rules for this phase only permit PHP "when strictly required for an existing feature" — a working contact form on plain Apache hosting is exactly that case, and Hostinger/GoDaddy-class shared hosting supports PHP + `mail()` out of the box with no configuration.

- `contacto.html`: form now POSTs to `contact-handler.php`; a hidden honeypot field (`empresa_web`) was added for basic spam trapping; `data-wf-page-id` / `data-wf-element-id` were removed (Webflow-only, unused by anything now).
- `contact-handler.php`: validates the three fields, rejects honeypot-filled submissions silently (pretends success, sends nothing), sends the message via PHP `mail()` to `empresa@dusiglo21.com.mx`, and either renders a small branded confirmation/error HTML page (plain POST, no JS) or returns JSON (when called via `fetch` with an `X-Requested-With: XMLHttpRequest` header, used by the optional JS enhancement in `site.js`).

**Manual review required before go-live:** `mail()` deliverability depends entirely on the receiving host's mail configuration (SPF/DKIM for `dusiglo21.com.mx`, the shared IP's sender reputation, spam filtering). This must be tested from the real production domain after deployment — it cannot be verified from this sandboxed environment. If deliverability turns out to be unreliable on the chosen host, replace `contact-handler.php`'s `mail()` call with the hosting provider's SMTP relay or a transactional email API; the surrounding validation/anti-spam/response logic does not need to change.

---

## 6. SEO changes

- Added `lang="es"` to every page (was missing everywhere).
- Added a page-specific `<link rel="canonical">` to every page, using `https://www.dusiglo21.com/` as given in the migration brief.
- Repointed `og:image` / `twitter:image` to the local, self-hosted copy of `DS21_OGraph.png` instead of Webflow's CDN.
- Added `robots.txt` (allows everything except the two unlisted internal pages, points to `sitemap.xml`).
- Added `sitemap.xml` listing the 7 public pages (`index`, `nosotros`, `proyectos`, `maquinaria`, `concesiones-de-agua`, `contacto`, `descargas`). `material-interno.html` and `style-guide.html` were intentionally excluded — see §7.
- Added a branded `404.html` and wired it via `.htaccess`.
- Added `alt` text to the unambiguous, meaningful images that had none: the site logo (nav + footer, all pages) and, on `index.html`, the client/partner logos and the three certification badges (ISO 9001:2015, OHSAS 18001, ISO 14001). See "Known limitations" for what was intentionally left alone.
- Page titles, meta descriptions, `og:*` tags, and favicons were left exactly as they were (content-preserving per the migration rules) — note the phase-1 audit already flagged that every page currently shares the same meta description text; that's a pre-existing content issue, not something this migration changed.

---

## 7. Files that must be reviewed manually

1. **`material-interno.html` and `style-guide.html`** — both were orphaned in the original export (linked from nowhere) and remain orphaned here. They were carried over unchanged (rollback-safety: nothing is deleted without confirmation) but were deliberately left out of `sitemap.xml` and blocked in `robots.txt`, since `style-guide.html` is Webflow's auto-generated typography reference (not real site content) and `material-interno.html` appears to be an internal-only document index. **Confirm with the client whether either should be deleted, kept private, or promoted to a real linked page.**
2. **75 images in `images/`** (~15% of the folder, ~260MB total) are not referenced by any HTML or CSS file. They were **not deleted** in this pass (rule: don't remove anything without confirming it's unnecessary, and this phase prioritizes fidelity over cleanup) — flagged for a future optimization pass.
3. **Image `alt` text** beyond the logo/certification images was left as `alt=""`. The lightbox galleries on `maquinaria.html`/`proyectos.html`/`concesiones-de-agua.html` contain dozens of untitled project/equipment photographs with no original captions or accompanying copy to draw real alt text from — writing new descriptive captions would mean inventing content, which is out of scope for this migration. Recommend the client supply short real captions/alt text for these before final launch.
4. **Multiple `<h1>` elements per page** (e.g. `index.html` has 3) — a Webflow styling convention (using heading levels for default font sizing rather than document structure), not changed here since it's a content/structural decision, not a Webflow-dependency issue. Flagged for future cleanup.
5. **Duplicated meta descriptions** across all 9 pages (identical text) — pre-existing, unrelated to Webflow, left unchanged per "don't change content."
6. **`contact-handler.php` mail deliverability** — see §5, must be tested on the real production host.
7. **Google Fonts / Hotjar** — kept as external dependencies per the rules given; if the client later wants zero third-party requests, both could be self-hosted/removed in a future pass.

---

## 8. Deployment requirements

- Upload the entire contents of `independent-static-site/` into the host's `public_html/` (or equivalent) directory root — file layout maps 1:1, no build step.
- PHP is required only for `contact-handler.php` (standard on Hostinger/GoDaddy shared hosting; no Composer/extensions beyond a stock PHP install with `mail()` available).
- `.htaccess` assumes `mod_rewrite` for the HTTPS/`www` redirect and `mod_expires` for asset caching; both are guarded with `<IfModule>` so the site still works if either module is unavailable, just without that specific behavior.
- The `.htaccess` hardcodes redirecting to `www.dusiglo21.com` over HTTPS, matching the canonical domain given in the migration brief (`https://www.dusiglo21.com/`) and already used in every page's canonical/OG tags and in `sitemap.xml`. If the live domain differs, update `.htaccess`, every `<link rel="canonical">`, the `og:image`/`twitter:image` URLs, and `sitemap.xml` together.
- DNS/hosting must have a working outbound mail path for `contact-handler.php`'s `mail()` call to actually deliver (see §5).
- No old Webflow-hosted paths needed redirecting — the exported URL structure (`index.html`, `nosotros.html`, etc.) is unchanged from the original Webflow-published site, so no legacy-path rewrite rules were required in `.htaccess`.

---

## 9. Known limitations

- The reveal-animation timing/easing is a close visual approximation, not a pixel-for-pixel replay of Webflow's original IX2 configuration (that configuration lives compiled inside the removed `webflow.js` and has no textual/JSON representation left anywhere in the export to copy from).
- The mobile nav open/close motion (`dusiglo21NavIn` keyframe in `css/site.css`) is a reasonable custom substitute, not a recreation of Webflow's exact JS-driven slide timing.
- `contact-handler.php`'s spam protection is a single honeypot field — adequate against basic bots, not a substitute for a CAPTCHA if spam becomes a problem in practice.
- Mobile-nav toggle, reveal animations, and the lightbox all require JavaScript to function *as an interaction*; without JS the underlying content remains fully visible and navigable (see §4), but those three specific enhancements simply won't activate.

---

## 10. Pages and breakpoints tested

All 9 HTML files were regenerated and spot-checked for structural correctness (no residual `data-wf-*`, `data-w-id`, inline `opacity:0`, or Webflow CDN/jQuery references remain; every internal `href` resolves to an existing file).

Visual comparison (original export vs. `independent-static-site`, served locally) was performed with Chromium via Playwright on:
- **Pages:** `index.html`, `contacto.html`, `maquinaria.html`, `proyectos.html`, `nosotros.html`
- **Breakpoints:** 1440×900 (desktop), 834×1112 (tablet), 390×844 (mobile) — matching the project's own 991px/767px/479px CSS breakpoints

Not yet tested against a real browser/device matrix (Safari, older Android WebViews) or against the live `contact-handler.php` mail delivery path on real hosting — both recommended before go-live.
