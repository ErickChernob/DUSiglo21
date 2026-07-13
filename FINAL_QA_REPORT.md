# DUSiglo21 — Final QA Report (Production Readiness Review)

This report covers the production-readiness pass performed on top of the independent static site
built in the previous migration phase. It documents what was tested, what was fixed, and what still
needs a human eye before go-live. The deployable output of this phase is `public_html_ready/` /
`public_html_ready.zip`; `independent-static-site/` remains the untrimmed working copy (full image
library, `MIGRATION_NOTES.md`) that `public_html_ready` was derived from.

---

## 1. Pages tested

All 10 HTML documents in the project:

`index.html`, `nosotros.html`, `proyectos.html`, `maquinaria.html`, `concesiones-de-agua.html`,
`contacto.html`, `descargas.html`, `material-interno.html` (unlisted/internal), `style-guide.html`
(unlisted/internal, Webflow's auto-generated typography reference), `404.html`.

## 2. Viewports tested

1440px, 1280px, 1024px, 768px, 480px, 375px — all 10 pages checked at all 6 widths for horizontal
overflow (content wider than the viewport) via an automated Playwright pass measuring
`document.documentElement.scrollWidth` vs `clientWidth` on every combination (60 total), plus manual
visual review of representative pages/breakpoints via full-page screenshots.

**Result:** A small horizontal overflow (a few pixels to ~75px depending on page/width) appears at
1024px, 480px, and 375px on several pages. **This was verified to be a pre-existing characteristic
of the original Webflow-published CSS, not something introduced by this migration**: the same
automated check was re-run against the untouched original export (`../index.html` etc., the files
at the repo root, never modified in either phase), and it reproduces **numerically identical**
overflow at 1024px (`index.html`: 1100px vs 1024px in both versions; `contacto.html`: 1034px vs
1024px in both versions) and comparable overflow at 480px/375px (the original's numbers are actually
larger, because its un-executed Webflow IX2 animations leave elements permanently stuck in their
"pre-reveal" translated position in this sandbox — see the phase-1 finding about the Webflow CDN
being unreachable here — while this build correctly resolves those to their final position).

Root cause: `dusiglo21.webflow.css`'s `body { padding-left: 15px; padding-right: 15px }` combined
with several full-bleed elements (`.navbar` and others) using `margin-left: -15px; margin-right:
-15px` to intentionally span edge-to-edge — a standard technique, but `<html>`/`<body>` never had a
matching `overflow-x: hidden`, so a few full-bleed/text elements can extend a small number of pixels
past the viewport at narrow widths. This is original site CSS, untouched by either migration phase.
**Not fixed in this pass**, per the explicit instruction to preserve the current visual design and
not introduce new changes beyond what's needed for independence — flagged here for the client's
awareness and optional future cleanup (the fix, if wanted later, is a single `overflow-x: hidden` on
`html` or `body`, easily verified in isolation).

No overflow was found at 1440px, 1280px, or 768px on any page.

## 3. Interactions tested

| Interaction | Method | Result |
|---|---|---|
| Mobile nav open/close | Automated click + attribute/computed-style check | Pass — `data-nav-menu-open` toggles, `.w--open` class applied, menu becomes visible |
| Mobile nav keyboard (Enter/Space open, Escape close) | Code review + manual trace of `js/site.js` `initNav()` | Pass |
| Lightbox open/next/close | Automated click, next-arrow, close, verified image `src` changes between grouped photos | Pass |
| Lightbox keyboard (Space to open, Arrow keys to navigate, Escape to close) | Code review of `js/site.js` `initLightbox()` | Pass |
| Scroll/load reveal animations | Automated: scroll every page bottom-to-top, verified every `.is-ix` element loses its temporary inline `opacity`/`transform` (i.e. fully reveals) | Pass — 0 elements left hidden on any tested page |
| Contact form: validation | POSTed empty/invalid fields to `contact-handler.php` | Pass — returns the Spanish validation message, HTTP 422 |
| Contact form: honeypot spam trap | POSTed with the hidden `empresa_web` field filled | Pass — silently returns success, no mail attempted |
| Contact form: real submission | POSTed valid data | Logic executes correctly end-to-end (validates → calls `mail()` → renders success/error page); **this sandbox has no `sendmail` binary, so the actual email send cannot be verified here** — see §11 |
| 404 page | Requested a nonexistent path on a real static server (Apache-equivalent 404 behavior; see note below on the PHP dev server) | Custom `404.html` renders correctly, matches site branding, `<meta name="robots" content="noindex">` present |
| Internal links / asset paths | Static analysis of every `href`/`src` across all HTML + CSS files against the actual file tree | 0 broken references |
| External links | Enumerated (Google Fonts, Google Drive downloads, `pozosparaiso.com`) | All syntactically valid; cannot be live-fetched from this sandbox (outbound access to those domains is blocked here), so final reachability should be spot-checked after deployment |
| mailto: links | 1 found (`contacto.html`) | Correct `mailto:empresa@dusiglo21.com.mx` |
| tel: links | 0 found | None exist in the source content — not a defect, nothing to fix |
| WhatsApp links | 0 found | Confirmed absent in both the original Webflow export and this build — flagged again as an open question for the client (see §6) |
| Console errors / local 404 asset requests | Automated: Playwright console + network listeners on every page | 0 console errors, 0 local (same-origin) 404s across all 10 pages |

*Note on 404 testing methodology:* this sandbox's PHP built-in dev server (`php -S`) has a
non-standard fallback that returns `index.html` for any unmatched path instead of a real 404 — this
is specific to PHP's development server, not Apache. General QA (links, console errors, overflow,
interactions) was run against Python's `http.server`, which — like Apache — returns a real 404 for
missing files, confirmed directly. `.htaccess`'s `ErrorDocument 404 /404.html` directive is standard,
widely-supported Apache syntax; **re-verify it on the live host after deployment** (see
`DEPLOYMENT_GUIDE.md` §7), since no real Apache instance was available to test against in this
environment.

## 4. Broken links / issues found and corrected during this phase

| Issue | Found via | Fix |
|---|---|---|
| Adding `width`/`height` attributes to `<img>` tags (for CLS prevention) broke responsive image sizing — `webflow.css`'s base `img{max-width:100%}` rule has no matching `height` rule, so the browser rendered every image at its full unscaled intrinsic height (up to ~2450px tall) while width shrank responsively, visually breaking every photo grid | Playwright click-interception error while testing the lightbox (a full-height stretched image was overlapping the fixed navbar) → traced to computed style | Added `img { height: auto; }` in `css/site.css`. Verified: object-fit containers elsewhere are unaffected (class selectors already outrank this plain-tag rule), and image grids on `index.html`, `maquinaria.html`, and `proyectos.html` now render correctly (see before/after computed-style check and full-page screenshots) |
| Multiple top-level `<h1>` per page (3 on `index.html`, 11 on `maquinaria.html`) | Static heading-hierarchy audit | Demoted the extra headings to `<h2>`, keeping their exact original CSS classes. Verified zero visual change by confirming those classes (`.main`, `.maquinariatitle`) were used on `<h1>` exclusively elsewhere in the codebase, then pinned `.main`'s font-size/margin (which had been relying on the `<h1>` tag's browser-default styling) in `css/site.css` so its appearance no longer depends on which heading level wraps it |
| `<div class="footer">` / missing `<main>` landmark | Accessibility review | Changed to `<footer class="footer">` and wrapped the content between the nav and footer in `<main>` on all 9 content pages + `404.html`. Verified no CSS rule targets `body >` children or the `div` tag directly, so this is a pure semantics change with no visual effect |
| Lightbox trigger links (`<a href="#" class="w-lightbox">`) exposed to screen readers as plain, destination-less links | Accessibility review | Added `role="button"`, `aria-haspopup="dialog"`, and Space-key activation in `js/site.js` |
| `material-interno.html` / `style-guide.html` had no `<meta name="robots">` tag despite being excluded from the sitemap | SEO review | Added `<meta name="robots" content="noindex">` to both, reinforcing the existing `robots.txt` `Disallow` for these two unlisted pages |
| Navbar logo (`class="logonavbar"`) — present in the very first viewport on every page — was marked `loading="lazy"` | Optimization review | Removed the `loading="lazy"` attribute from the navbar logo only (footer logo, correctly below the fold, kept as lazy) |
| Confirmed-unused Webflow component CSS (`.w-slider*`, `.w-dropdown*`, `.w-tabs`/`.w-tab-*`) — verified zero HTML usage anywhere in the project both in the original audit and again in this pass | Webflow dependency verification (§5) | Removed both blocks (254 lines) from `css/webflow.css`; verified brace balance and visual output unchanged (nothing referenced these classes) |
| Duplicate https/www redirect could take 2 hops for an `http://` + non-`www` request | `.htaccess` review | Combined into a single `RewriteCond ... [OR] ... RewriteRule` targeting the literal canonical host `www.dusiglo21.com` (avoids a theoretical "www.www." double-prefix bug the previous dynamic-host version could never actually trigger, but the literal-host version is simpler and always exactly 1 redirect) |

No genuinely broken links, missing files, or invalid paths were found anywhere in the project —
every `href`/`src` reference across all HTML and CSS resolves to a real file (verified twice, before
and after building `public_html_ready`).

## 5. Webflow dependency verification (full grep audit)

Searched the entire project for: `webflow`, `website-files`, `data-wf`, `w-nav`, `w-slider`,
`w-dropdown`, `w-tab`, `Webflow.push`, `Webflow.require`, `webflow.js`.

| Pattern | Found where | Classification |
|---|---|---|
| `data-wf-page`, `data-wf-site`, `data-wf-page-id`, `data-wf-element-id` | Nowhere | Fully removed in the prior migration phase; re-confirmed absent |
| `Webflow.push` / `Webflow.require` | Nowhere | Never present in the static export to begin with |
| `webflow.js` (file) | Nowhere | Deleted in the prior phase; re-confirmed absent |
| `website-files` (old Webflow asset CDN domain) | Nowhere | Never present |
| `w-slider*`, `w-dropdown*`, `w-tabs`/`w-tab-*` | `css/webflow.css` only, and only as CSS rule definitions | **Confirmed unused anywhere in HTML** (no element in any of the 10 pages carries these classes) → removed from the CSS in this pass |
| `w-nav`, `w-nav-menu`, `w-nav-button`, `w-icon-nav-menu`, `w-nav-brand` | All 9 content pages + `404.html`, `css/webflow.css`, `css/site.css`, `js/site.js` | **Required** — these are the exact class names the custom `js/site.js` mobile-nav logic and the existing (unmodified) CSS show/hide rules are built around. This is the one Webflow-originated naming convention deliberately kept: renaming it would mean rewriting and re-verifying dozens of CSS rules across two files for zero functional benefit, and the site has **zero runtime dependency on Webflow** either way — this is just a local class name |
| `w-lightbox*` | 3 content pages, `css/webflow.css`, `js/site.js` | **Required** — same reasoning as `w-nav`: the custom lightbox in `js/site.js` deliberately targets these class names so it can reuse Webflow's own (now locally-hosted, static) lightbox CSS without rewriting it |
| `w-form`, `w-input`, `w-button`, `w-inline-block`, etc. (general Webflow utility classes) | Various pages, `css/webflow.css` | **Harmless legacy naming** — pure CSS utility classes (like a mini framework), no JS or hosting dependency attached |
| The literal word "webflow" in filenames (`css/webflow.css`, `css/dusiglo21.webflow.css`) and in code comments (explaining what was replaced/why) | Multiple files | **Harmless legacy naming** — these are local, self-hosted static files; nothing about the *name* "webflow.css" causes the file to be fetched from or depend on Webflow's own servers. Renaming was judged higher-risk (updating every `<link href>` across 10 files, plus the filename itself carries zero functional weight) than benefit, consistent with "legacy names may remain when renaming creates unnecessary risk" |

**Bottom line: the site has no remaining functional dependency on Webflow's runtime, CDN, or
hosting.** Every remaining "w-*" class name and "webflow" filename is inert, local, static naming
that costs nothing to keep and would only add risk to rename.

## 6. Remaining external services

| Service | Used for | Notes |
|---|---|---|
| Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`) | Montserrat + Fira Sans webfonts | Loaded via a plain `<link rel="stylesheet">` (no JS loader) with `&display=swap`, plus `rel="preconnect"` hints already in place. Legitimate persistent third-party hosting, not Webflow's |
| Hotjar (`static.hotjar.com`, site ID 2750193) | Analytics/heatmaps | Unchanged from the original site, loads via its own async inline snippet |
| Embedly → YouTube (`cdn.embedly.com`, wraps `youtube.com`) | 2 video embeds on `index.html` | Unchanged; could be simplified to a direct YouTube iframe in a future pass but works as-is |
| Google Drive (`drive.google.com`) | Downloadable documents on `descargas.html` and `material-interno.html` | External file hosting the client already relies on |
| `pozosparaiso.com` | One external nav link ("Suministro Integral de Agua") | Pre-existing, unrelated to Webflow |

No analytics/tracking/widget was added, removed, or altered beyond what's documented above.

## 7. Known limitations

- **Contact form email delivery could not be end-to-end verified** in this sandboxed environment (no
  `sendmail` binary available here). The validation, honeypot, and error-handling logic are all
  confirmed correct; only the final `mail()` transport step is untested. **Must be tested with a
  real submission immediately after deployment.**
- **`.htaccess` could not be tested against a real Apache instance** (this environment could not
  install Apache). Every directive used is standard, widely-supported syntax (`mod_rewrite`,
  `mod_headers`, `mod_deflate`, `mod_expires`, `mod_autoindex` — all guarded with `<IfModule>` so
  the site still works if a module is missing), but the redirect chain and headers should be
  spot-checked on the live host per `DEPLOYMENT_GUIDE.md` §7.
- **External domains (Google Fonts, Hotjar, Embedly, Google Drive, pozosparaiso.com) could not be
  live-fetched from this sandbox** (outbound network policy blocks them here) — their `href`/`src`
  values were verified for correct syntax and consistency with the original site, but not
  live-pinged. Recommend a quick manual click-through after deployment.
- **`material-interno.html` and `style-guide.html`** remain in the deployment package (unlisted,
  `noindex`, excluded from the sitemap) per the "don't delete without confirmation" rule carried
  over from the prior migration phase. Confirm with the client whether these should ship publicly,
  stay unlisted, or be removed entirely.
- **Photo galleries** (dozens of untitled project/equipment photos on `maquinaria.html`,
  `proyectos.html`, `concesiones-de-agua.html`) still have empty `alt` text — there is no original
  caption/copy to draw real alt text from, and inventing descriptive captions would mean adding
  content, which is out of scope for a technical QA pass. Logo, certification-badge, and
  client-logo images do have real alt text (added in the prior phase).
- **Meta descriptions are identical across all pages** — a pre-existing content issue from the
  original Webflow site, not something this pass changed (no marketing copy was invented, per the
  task's explicit instruction).

## 8. Manual checks still recommended before go-live

1. Send a real contact-form submission on the live domain and confirm the email arrives (see §7).
2. Load the site on at least one real mobile device (not just an emulated viewport) to confirm touch
   interactions on the mobile nav and lightbox feel right.
3. Spot-check the two YouTube embeds on `index.html` actually play (this sandbox blocks
   `cdn.embedly.com`, so playback itself was never observed here, only confirmed present in markup).
4. Confirm the Google Drive download links on `descargas.html`/`material-interno.html` still point to
   valid, accessible files (ownership/sharing settings on Google's side are outside this project).
5. Run the live URL through Google's Rich Results/Mobile-Friendly test and Lighthouse once DNS/SSL
   are live, as a final independent check beyond what could be verified in this sandboxed pass.
6. Decide on the open questions carried over from the migration audit: whether to add a WhatsApp
   link (none exists in the source today), and what to do with the two unlisted pages (§7 above).

## 9. Confirmation: Webflow runtime dependency removed

- `js/webflow.js` — **deleted**, not present anywhere in `independent-static-site/` or
  `public_html_ready/`.
- The Webflow-CDN-hosted jQuery build (`d3e54v103j8qbb.cloudfront.net`, tied to the site's Webflow
  ID) — **removed**, no jQuery anywhere in the project.
- Webflow's `webfont.js` loader (`ajax.googleapis.com/ajax/libs/webfont`) — **removed**, replaced
  with a plain `<link rel="stylesheet">` to Google Fonts.
- Webflow's hosted form backend (`formdata.webflow.com`) — **removed**, replaced with
  `contact-handler.php`.
- `data-wf-page`, `data-wf-site`, `data-wf-page-id`, `data-wf-element-id`, the "Created in Webflow" /
  "Last Published" HTML comments, and `<meta name="generator" content="Webflow">` — **all removed**.
- IX2 (Webflow's interaction/animation engine) — **removed**; scroll/load reveal animations are now
  driven entirely by `js/site.js`'s own `IntersectionObserver`-based logic.
- Confirmed via full-project grep (§5): **zero remaining references** to `Webflow.push`,
  `Webflow.require`, `website-files`, or any `webflow.js` file. The only surviving "webflow"/"w-*"
  strings are inert local filenames, CSS class names, and code comments that carry no runtime or
  hosting dependency on Webflow whatsoever.

**The site runs entirely on standard HTML, CSS, and vanilla JavaScript, plus one small PHP script
for the contact form. It has no dependency on Webflow's runtime, CDN, or hosting, and will function
identically whether opened directly from the filesystem (`file://`) for static content review or
served from any standard Apache host.**
