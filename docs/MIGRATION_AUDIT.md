# DUSiglo21 — Webflow → Static HTML Migration Audit

**Phase:** Audit & planning only. No source files were modified to produce this report.
**Repo:** `ErickChernob/DUSiglo21`
**Date:** 2026-07-13
**Scope:** Full export audit — HTML, CSS, JS, fonts, images, metadata, deployment readiness.

---

## 0. Project snapshot

| Metric | Value |
|---|---|
| HTML pages | 9 (`index`, `nosotros`, `proyectos`, `maquinaria`, `concesiones-de-agua`, `contacto`, `descargas`, `material-interno`, `style-guide`) |
| CSS files | 3 (`normalize.css`, `webflow.css`, `dusiglo21.webflow.css`) |
| JS files | 1 local (`js/webflow.js`, ~300KB minified) + 2 external (`jquery`, `webfont.js`) |
| Fonts | 4 local `.ttf` files (Tahoma family) + Google Fonts (Montserrat, Fira Sans) loaded remotely |
| Images | 511 files, ~260MB total, 436 referenced / 75 orphaned |
| Forms | 1 (contact form, GET method, no working backend outside Webflow) |
| Analytics/tracking | Hotjar only (no Google Analytics/GTM found) |
| robots.txt / sitemap.xml / .htaccess / 404 page | **None present** |
| `<html lang>` attribute | **Missing on all pages** |
| Canonical tags | **Missing on all pages** |

---

## 1. Webflow-specific files, scripts, classes, attributes, metadata

**Files that are Webflow build artifacts (not needed for a hand-rolled static site, but currently load-bearing):**
- `js/webflow.js` — Webflow's proprietary runtime (minified webpack bundle). Confirmed modules inside: `navbar`, `ix2` (Interactions 2 engine), `lightbox`, `forms`. No `tabs`, `slider`, `dropdown`, or `slideshow` modules are present — **this site does not use those Webflow components anywhere**, confirmed by absence of `w-tab`, `w-slider`, `w-dropdown` classes in all HTML.
- `css/webflow.css` — Webflow's base framework stylesheet (grid system, `.w-*` utility/component classes, icon font). ~372 selectors reference `.w-` prefixed classes.
- `css/normalize.css` — standard, framework-agnostic CSS reset (Nicolas Gallagher's normalize.css). Not Webflow-specific; safe to keep as-is.
- `css/dusiglo21.webflow.css` — the site's actual generated design (colors, layout, typography, breakpoints). This is the "real" stylesheet you're keeping.

**Webflow-specific markup patterns found across all pages:**
- HTML comment header: `<!-- This site was created in Webflow. https://webflow.com --><!-- Last Published: ... -->`
- `<html data-wf-page="..." data-wf-site="602ef49bad70916d8aa490de">` — every page carries a unique page ID and the shared site ID.
- `<meta name="generator" content="Webflow">`
- `data-wf-page-id` / `data-wf-element-id` on the contact form.
- `data-w-id="<uuid>"` — Webflow Interactions 2 (IX2) animation triggers. Present on 102 elements total across the site (index 16, maquinaria 43, proyectos 32, concesiones-de-agua 3, style-guide 4, contacto/descargas/material-interno/nosotros 1 each).
- `data-collapse`, `data-animation`, `data-duration`, `data-doc-height`, `data-easing`, `data-easing2` on the navbar (`<div class="navbar w-nav">`) — configuration consumed by `webflow.js`'s navbar module to drive the mobile hamburger menu open/close/collapse behavior.
- `class="w-nav" / "w-nav-brand" / "w-nav-menu" / "w-nav-button" / "w-icon-nav-menu"` — mobile navigation.
- `class="w-lightbox" / "w-inline-block"` plus `<script type="application/json" class="w-json">{...}</script>` blocks embedded inside lightbox `<a>` tags — this JSON (one block **per photo**, 36 in `maquinaria.html`, similar in `proyectos.html`/`concesiones-de-agua.html`) is Webflow's lightbox gallery data model (`items`, `group`, image metadata). `webflow.js`'s `lightbox` module parses this at runtime to build the modal gallery with next/prev and grouping.
- `class="w-form" / "w-input" / "w-button" / "w-form-done" / "w-form-fail"` on the contact form.
- `class="w-embed" / "w-video"` around the two YouTube/Embedly iframes on `index.html`.
- Inline bootstrap script in every `<head>`:
  ```js
  !function(o,c){var n=c.documentElement,t=" w-mod-";n.className+=t+"js",...}(window,document);
  ```
  adds `w-mod-js` / `w-mod-touch` classes used by Webflow's CSS for progressive enhancement / touch detection.
- Inline `style="opacity:0; transform:translate3d(...)"` attributes hard-baked onto many elements (hero titles, service cards, stat blocks) — these are the **starting keyframe state** of IX2 "page load" and "scroll into view" animations. Without `webflow.js` running, these elements would stay invisible (`opacity:0`) forever, since only the JS removes/animates them.

---

## 2. Webflow dependencies required per interaction type

| Interaction | Currently used? | Powered by | Notes |
|---|---|---|---|
| Mobile navigation (hamburger) | ✅ Yes, all 9 pages | `webflow.js` `navbar` module + `data-collapse/animation/duration/easing` attrs + `.w-nav*` CSS | Standard Webflow navbar, collapse breakpoint = "medium" (≤991px per CSS). No custom JS beyond Webflow's. |
| Dropdown menus | ❌ Not used | — | No `w-dropdown` class anywhere. Nothing to replace. |
| Tabs | ❌ Not used | — | No `w-tabs` class anywhere. Nothing to replace. |
| Sliders/carousels | ❌ Not used | — | No `w-slider` class anywhere. Nothing to replace. |
| Accordions | ❌ Not used | — | No accordion pattern found. |
| Lightbox / photo galleries | ✅ Yes — `maquinaria.html`, `proyectos.html`, `concesiones-de-agua.html` | `webflow.js` `lightbox` module reads embedded `w-json` blocks | This is the **most significant** interaction to rebuild — dozens of images per page, each with its own JSON metadata block that a lightweight external lightbox library (or small custom JS) must consume. |
| Scroll interactions (reveal-on-scroll) | ✅ Yes — index, maquinaria, proyectos, concesiones-de-agua, style-guide | `webflow.js` `ix2` engine + `data-w-id` + inline `transform`/`opacity` starting states | Elements fade/slide in as the user scrolls. Needs replacement (IntersectionObserver + CSS transitions, or drop entirely). |
| Page-load animations | ✅ Yes — hero titles slide in on load (e.g., `maintitleblock`, `contactotitle`) | Same `ix2` engine, same `data-w-id` mechanism | Same rebuild path as scroll interactions — these are one IX2 system. |
| Hover effects | Likely ✅ (buttons/cards) | Pure CSS (`:hover` in `dusiglo21.webflow.css`) | **Not** JS-dependent — will keep working automatically once CSS is retained. Needs visual confirmation but no dependency risk. |
| Responsive behavior / breakpoints | ✅ Yes, all pages | Pure CSS media queries in `dusiglo21.webflow.css` (479px, 767px, 991px, 1280px) + `webflow.css` grid utilities | Not JS-dependent. Safe as long as both CSS files are kept. |
| Contact form submission | ✅ Yes, `contacto.html` | `webflow.js` `forms` module, posts to `formdata.webflow.com` tied to `data-wf-site`/`data-wf-page-id` | **Will not work once off Webflow hosting.** See §3 and Risk Assessment — this needs a real decision (mailto, external form service like Formspree, or a server-side script on the new host). |
| "Suministro Integral de Agua" nav link | N/A | Plain `<a href="https://pozosparaiso.com/">` | Already an external link, not a Webflow dependency. |

**Bottom line:** the only *nontrivial* Webflow-coupled interactions on this site are: (1) mobile nav toggle, (2) the lightbox photo galleries, (3) scroll/load fade-in animations, and (4) the contact form's submission mechanism. Tabs, sliders, dropdowns, and accordions are not used at all, which meaningfully shrinks the JS-replacement work.

---

## 3. External dependencies

| Type | Resource | Domain | Notes |
|---|---|---|---|
| Web font loader | `webfont.js` v1.6.26 | `ajax.googleapis.com` | Loads Google Fonts asynchronously via JS (`WebFont.load(...)`) |
| Fonts | Montserrat (18 weights/styles), Fira Sans (4 weights) | `fonts.googleapis.com`, `fonts.gstatic.com` (preconnected) | Not self-hosted. Tahoma variants **are** self-hosted already (`fonts/*.ttf`) |
| JS library | jQuery 3.5.1 | `d3e54v103j8qbb.cloudfront.net` (Webflow's own CDN mirror, tied to `?site=<site-id>`) | Required by `webflow.js` (navbar/ix2/lightbox/forms all depend on jQuery being loaded first) |
| Analytics/heatmap | Hotjar (site ID 2750193) | `static.hotjar.com` | Loaded on every page via inline snippet. No Google Analytics/GTM present anywhere. |
| Video embeds | 2 YouTube videos on `index.html`, wrapped through Embedly | `cdn.embedly.com` → proxies `youtube.com` | Adds a third-party iframe proxy layer; could be simplified to a direct YouTube `<iframe>` embed. |
| Third-party download host | Google Drive direct-download links | `drive.google.com` | Used for all files on `descargas.html` and `material-interno.html` — no local PDFs are hosted in this repo. |
| Webflow-hosted images | `og:image` / `twitter:image` meta tags | `uploads-ssl.webflow.com` | Points to a Webflow CDN copy of `DS21_OGraph.png` even though **an identical local copy already exists** at `images/DS21_OGraph.png` — should be repointed to the local asset. |
| WhatsApp | — | — | **Not found anywhere in the current export.** The task brief mentions WhatsApp as a possible contact channel, but no `wa.me` or `api.whatsapp.com` link exists in any HTML file today. Only a `mailto:` link and the (currently non-functional) contact form exist. Flag for the client: is a WhatsApp link expected to be added, or was it removed at some point? |
| External navigation link | `pozosparaiso.com` | — | Linked from the main nav on every page ("Suministro Integral de Agua"), fully external, not a migration concern. |

---

## 4. Resources loaded from Webflow/CDN domains (full list)

Domains contacted by the site as currently exported:
- `webflow.com` — referenced only inside comments/JS strings inside `webflow.js`, not an active runtime dependency.
- `uploads-ssl.webflow.com` — **active**, used for OG/Twitter image meta tags on all 9 pages (should be swapped to local `images/` path).
- `d3e54v103j8qbb.cloudfront.net` — **active**, serves the pinned jQuery build referenced by every page.
- `formdata.webflow.com` — referenced inside `webflow.js`'s forms module; **will 404/fail silently** once the site is no longer served from a Webflow-recognized domain, because Webflow's form backend authenticates submissions against the registered site ID.
- `ajax.googleapis.com` — **active**, `webfont.js` loader.
- `fonts.googleapis.com`, `fonts.gstatic.com` — **active**, actual font files/CSS.
- `static.hotjar.com` — **active**, Hotjar tracking snippet.
- `cdn.embedly.com` — **active**, wraps the two YouTube embeds on the home page.
- `drive.google.com` — **active**, all downloadable documents.

No other third-party or CDN domains were found. No Webflow CMS/API calls, no Webflow Ecommerce scripts, and no Webflow Memberships/auth scripts are present — consistent with what you described.

---

## 5. HTML attribute review

**Webflow-specific attributes (safe to remove once decoupled, but only after their function is replaced):**
- `data-wf-page`, `data-wf-site` (on `<html>`)
- `<meta name="generator" content="Webflow">`
- `data-wf-page-id`, `data-wf-element-id` (contact form)
- `data-w-id` (IX2 triggers) — remove only after animations are either reimplemented in custom JS/CSS or intentionally dropped
- `data-collapse`, `data-animation`, `data-duration`, `data-doc-height`, `data-easing`, `data-easing2` (navbar) — remove only after mobile nav is reimplemented
- `data-wait` (submit button "please wait" text — Webflow forms feature)
- `data-name` on form fields (Webflow's internal field-naming, redundant with `name`)
- `data-lightbox-group` pattern (none found explicitly as attribute — grouping is done via the `"group"` key inside the embedded JSON instead)
- `<script type="application/json" class="w-json">` blocks — must be preserved *as data* (image URLs/dimensions) but restructured to feed whatever lightbox solution replaces Webflow's.

**Must remain temporarily (until each dependent feature is rebuilt):**
- All of the above `data-*` attributes and `w-*` classes, since removing them before writing replacement CSS/JS would immediately break mobile nav, animations, and the lightbox.
- Inline `style="opacity:0;transform:..."` — removing these prematurely would make hero/card content permanently invisible (no JS left to un-hide them).

**Safe to remove immediately (cosmetic/build metadata only, no functional effect):**
- The `<!-- This site was created in Webflow -->` / `<!-- Last Published ... -->` HTML comments.
- `<meta name="generator" content="Webflow">`.
- `data-wf-page` / `data-wf-site` — purely identifying metadata for Webflow's own systems; nothing in `webflow.js` uses them for rendering logic that matters once self-hosted (they're only used for Webflow's editor/publish pipeline and forms backend, the latter being replaced anyway).

**Accessibility/semantic issues found (recommend addressing in the Cleanup phase, not before):**
- **`<html>` has no `lang` attribute on any of the 9 pages**, despite all visible content being Spanish. Should be `lang="es"`.
- **Every single `<img>` tag site-wide has `alt=""`** (empty alt text) — confirmed on all 121 `<img>` tags across every page, including meaningful content images (client/certification logos, project photos in the lightbox galleries). Decorative background images (e.g. `generalimgornamentalbackground`) are fine with empty alt; logos and project photography are not.
- **Multiple `<h1>` elements per page** (e.g., `index.html` has 3 `<h1>`s: hero title, "¿Quiénes somos?", "Servicios") — a Webflow styling convention (using heading levels for their default font size rather than document outline), not a hard accessibility blocker but worth flagging for future cleanup.
- No `<link rel="canonical">` on any page.
- No skip-to-content link; hamburger menu button has no visible `aria-label` (relies on Webflow's default `.w-nav-button` icon-only markup).

---

## 6. CSS review

- **`normalize.css`** — standard, unmodified reset. No action needed.
- **`webflow.css`** — Webflow's base framework (grid system, icon webfont via base64 data-URI, `.w-container`, `.w-row`, `.w-col-*`, `.w-nav*`, `.w-lightbox*`, `.w-form*`, `.w-button`, etc. — ~372 rules touch `.w-` classes). This is Webflow-generated utility CSS; **must be kept as-is during the fidelity phase** because `dusiglo21.webflow.css` and the HTML both depend on these class names for layout (flex/grid behavior, nav collapse states, lightbox modal chrome, form field styling).
- **`dusiglo21.webflow.css`** — the actual visual design: colors, typography, spacing, all custom classes (`.navbar`, `.hero`, `.maincard`, `.flexcolroundedfull`, `.cta-button`, etc.). This is the file that encodes the brand's look and must not be redesigned.
  - **Duplicate rules found:** all four `@font-face` declarations for the Tahoma family (`Tahoma 0`, `Tahomab0`, `Tahomabd`, `Tahoma font`) are declared **twice** in the file — once near the top (lines 1–30, double-quoted syntax) and again later (lines 2621–2647+, single-quoted syntax), pointing to the same `fonts/*.ttf` files. Safe, low-risk cleanup: remove one set.
  - **Responsive breakpoints:** `max-width: 479px` (mobile), `max-width: 767px` (tablet portrait), `max-width: 991px` (tablet landscape / nav collapse point), `min-width: 1280px` (large desktop). Standard Webflow 4-tier breakpoint system — preserve exactly, don't consolidate/rename during fidelity phase.
  - **Classes that must not be renamed during the fidelity phase:** every class referenced by both the CSS and the HTML — i.e., all of `.navbar`, `.hero*`, `.maincard*`, `.flexcolroundedfull`, `.cta-button`, `.w-nav*`, `.w-lightbox*`, `.w-form*`, `.w-button`, `.orangesection`, `.whitesection`, `.footer`, and the many single-use utility classes like `.flex2col`/`.flex4col`/`._2-vert`. Because Webflow generates fairly opaque, non-semantic class names, a rename pass is high-risk for silent visual breakage and should be deferred well past this migration (if ever attempted).
  - **Styles that depend on Webflow JavaScript to actually apply:** the inline `opacity:0`/`transform:translate3d(...)` starting states are not in the CSS files at all — they're inlined per-element in the HTML (see §1) and only get overridden by `webflow.js`'s IX2 engine at runtime. This is the one place where CSS and JS are tightly coupled and needs explicit handling in the Interaction Replacement phase (either reimplement the reveal animation, or strip the inline styles if animations are dropped).
  - No build tooling (Sass/PostCSS/etc.) is present — these are the final compiled CSS files Webflow publishes, which is exactly what a copy-to-`public_html` deployment needs; no compilation step is required.
- **Unused styles:** not fully quantifiable without a full class-usage cross-reference across all 9 HTML files (recommend running a proper unused-CSS audit tool like PurgeCSS in "report only" mode during the Cleanup phase — do not blindly strip rules by hand, `webflow.css`'s framework classes are used dynamically by `webflow.js`, e.g. `.w--open` states toggled at runtime, which a naive static scan would flag as "unused").

---

## 7. JavaScript review

| Script | Essential? | Notes |
|---|---|---|
| `js/webflow.js` | Currently yes (navbar, IX2, lightbox, forms) | Once mobile nav + animations + lightbox are rebuilt with custom JS, and the form is repointed to a non-Webflow backend, this file becomes fully removable. Until then, removing it breaks all four interaction categories simultaneously. |
| jQuery 3.5.1 (`d3e54v103j8qbb.cloudfront.net`) | Currently yes | Required by `webflow.js` internally. Can be dropped once `webflow.js` is dropped — nothing else in the codebase uses jQuery directly. |
| `webfont.js` (`ajax.googleapis.com`) + inline `WebFont.load(...)` | Only if keeping Google Fonts loaded this way | Could be replaced with plain `<link>` tags to Google Fonts CSS2 API, or fully self-hosted `@font-face` (like Tahoma already is), removing this script entirely. |
| Hotjar snippet | Business decision, not technical | Pure tracking, no page functionality depends on it. Keep/remove per client's analytics needs. |
| `w-mod-js`/`w-mod-touch` inline bootstrap script | No longer needed once `webflow.css`'s `.w-mod-*`-gated rules are identified/removed, but **harmless to keep** — it's tiny and side-effect-free (just adds classes to `<html>`). |
| Embedly `<iframe>` (index.html only) | No — could be replaced by a direct `https://www.youtube.com/embed/<id>` iframe, removing the `cdn.embedly.com` hop entirely with no functional loss. |

**Interactions that must be recreated with custom JavaScript:**
1. Mobile nav hamburger toggle (open/close/collapse at 991px) — small, well-understood vanilla JS pattern.
2. Lightbox photo galleries (3 pages, dozens of images, JSON-driven grouping) — the largest chunk of replacement work; recommend a lightweight, dependency-free lightbox library (no jQuery requirement) fed by data extracted from the existing `w-json` blocks, or a small custom implementation.
3. Scroll-reveal / page-load fade-in animations — reimplement with `IntersectionObserver` + CSS transitions, or intentionally drop them (they're decorative, not functional) — a scope decision for the client, not a technical blocker.

**Interactions that can be replaced with CSS alone:**
- Hover effects — already pure CSS, no action needed.
- Any Webflow "current page" nav highlighting (`w--current` class) — already static per-page in the exported HTML (each page hardcodes which nav link gets `w--current`/`aria-current="page"`), so no JS is needed to preserve this; it'll continue to work as-is.

**Scripts that will stop working outside Webflow hosting:**
- The contact form's AJAX submission handler inside `webflow.js`'s `forms` module — it posts to `formdata.webflow.com`, authenticated against the site's Webflow site ID. Once hosted on Hostinger/GoDaddy, submissions will fail (the `w-form-fail` state will show, or the request will simply error out). **This needs an explicit decision before go-live**, not just a copy-paste migration. Options: (a) switch to a `mailto:` link (matches the "external links" pattern already used for contact), (b) point the form at a third-party form backend (Formspree, etc.), (c) add a small PHP mail script on the new Apache host (Hostinger/GoDaddy `public_html` supports PHP by default, so this is viable without introducing a build system).

---

## 8. Internal link / URL structure review

All internal navigation uses plain relative `.html` links (e.g. `href="nosotros.html"`, `href="index.html"`) — no query strings, no hash-routing, no CMS-style dynamic slugs. This structure **transfers cleanly to a traditional Apache host** with zero rewriting required:
- File-based routing matches Apache's default behavior exactly (request `/nosotros.html` → serves `nosotros.html`).
- No absolute-path links to the Webflow staging/production domain were found in `href` attributes (only in metadata/assets, see §3–4).
- Two pages (`material-interno.html`, `style-guide.html`) are **orphaned** — not linked from any nav, footer, or page body across the whole site. Confirm with the client whether these should be: excluded from deployment, kept as unlisted/internal-only pages (as `material-interno.html`'s content suggests — internal document downloads), or removed. `style-guide.html` in particular is Webflow's auto-generated typography/style reference page, typically not meant for public visitors.
- `descargas.html` is reachable only via the footer (not the primary nav) — intentional per the current design, not a defect.

If the client later wants "clean URLs" (no `.html` extension, e.g. `/nosotros` instead of `/nosotros.html`), that would require `.htaccess` rewrite rules on Apache — currently no such rules exist, and none are needed unless that's a stated goal (out of scope per "do not redesign").

---

## 9. Metadata, SEO, and tracking review

| Item | Status |
|---|---|
| Page titles | ✅ Present and unique per page (`"<Section> | DUSiglo21"` pattern), except `material-interno.html` (`"Descargas Material Interno"`, no brand suffix — consistent with it being an internal/unlisted page). |
| Meta descriptions | ✅ Present on all pages, but **every page shares the exact same description text** ("Empresa líder en México en el Dragado de succión...") — a missed SEO opportunity (not a migration blocker, flag for future content work). |
| Canonical tags | ❌ Missing on all pages. |
| Open Graph metadata | ✅ `og:title`, `og:description`, `og:image`, `og:type` present on all pages — but `og:image`/`twitter:image` point to `uploads-ssl.webflow.com` instead of the local `images/DS21_OGraph.png` copy that already exists in the export (§3). Should be repointed to a local/self-hosted absolute URL once the real domain is live. |
| Favicons | ✅ `images/favicon.png` (shortcut icon) and `images/webclip.png` (apple-touch-icon) both present and referenced consistently on every page. |
| robots.txt | ❌ Not present — needs to be created for the new host. |
| sitemap.xml | ❌ Not present — needs to be created for the new host (straightforward given only 7 public pages). |
| 404 behavior | ❌ No custom 404 page exists; Apache will serve its own generic error page unless one is added + wired via `.htaccess` `ErrorDocument 404`. |
| Analytics/tracking | Hotjar only (site ID 2750193), loaded on all 9 pages via inline snippet pointing to `static.hotjar.com`. No Google Analytics/GTM/Meta Pixel present. Client should confirm Hotjar should carry over unchanged (it's domain-agnostic, will keep working on the new host as-is). |

---

## 10. Deployment issues (traditional Apache / Hostinger / GoDaddy hosting)

- **Relative paths:** all internal CSS/JS/image/font references use relative paths (`css/...`, `js/...`, `images/...`, `../fonts/...` from within CSS) — correct for a `public_html`-root deployment, no changes needed as long as the site is deployed at the domain root (not a subdirectory). If deployed to a subdirectory, relative paths still work fine since none of them are root-relative (`/images/...`); no action needed either way.
- **Absolute paths:** the only absolute URLs in the codebase point to external domains (Webflow CDN, Google Fonts, Hotjar, Embedly, Google Drive) — no absolute references to the site's own domain that would break on a host/domain change.
- **Filename casing:** the export mixes cases inconsistently — originals often use uppercase extensions (`IMG_7747.JPG`, `DSCF3621.JPG`) while Webflow-generated responsive derivatives use lowercase (`IMG_7747-p-500.jpeg`). This is **currently self-consistent** (verified programmatically — every `<img>`/`srcset` reference matches its file on disk byte-for-byte, zero case mismatches found), but it's a latent risk: Apache/Linux filesystems are case-sensitive, so any future manual edit that "fixes" a filename's casing without updating every HTML/CSS reference will silently 404 the image. Worth normalizing during Cleanup, carefully, with a scripted rename+find/replace rather than by hand.
- **Spaces or special characters in filenames:** none found — all 511 image filenames and all other assets use safe characters only (letters, numbers, hyphens, underscores, periods).
- **Clean URLs / `.html` extensions:** current links all include `.html` and match physical filenames 1:1 — this works out of the box on Apache with zero configuration (see §8).
- **Apache configuration / `.htaccess`:** none exists yet. For a straightforward lift-and-shift, no `.htaccess` is strictly required. Recommended additions during the Packaging phase (optional, low-risk): `ErrorDocument 404 /404.html`, `Options -Indexes` (prevent directory listing of `/images/`), and cache-control headers for static assets — all standard, none of which require a redesign or framework.
- **Repository size:** the `images/` directory is ~260MB across 511 files, of which 75 (~15%) are not referenced by any HTML or CSS file found in this repo. That's dead weight worth trimming before upload — both for upload time and hosting storage quotas (shared hosting plans on Hostinger/GoDaddy often cap storage).
- **`.DS_Store`:** a macOS Finder metadata file exists at the repo root — harmless if uploaded, but unnecessary; should be excluded from the deployment package and ideally `.gitignore`d.

---

## 11. Page-by-page inventory

| File | Title | In main nav? | In footer nav? | Key interactive elements | Notes |
|---|---|---|---|---|---|
| `index.html` | Inicio \| DUSiglo21 | ✅ (Home) | ✅ | Mobile nav, 2 YouTube/Embedly video embeds, 16 IX2 scroll/load animations | Largest hero + stats + services + clients sections |
| `nosotros.html` | (Nosotros) | ✅ | ✅ | Mobile nav, 1 IX2 animation | Smallest content page besides contact/downloads |
| `proyectos.html` | Proyectos \| DUSiglo21 | ✅ | ✅ | Mobile nav, lightbox gallery (large), 32 IX2 animations | 854 lines — largest file, many `w-json` gallery blocks |
| `maquinaria.html` | (Maquinaria) | ✅ | ✅ | Mobile nav, lightbox gallery (36 photos, grouped), 43 IX2 animations | 761 lines — second largest, heaviest lightbox usage |
| `concesiones-de-agua.html` | (Concesiones de Agua) | ✅ | ❌ | Mobile nav, lightbox gallery, 3 IX2 animations | |
| `contacto.html` | Contacto \| DUSiglo21 | ✅ | ✅ | Mobile nav, contact form (GET, Webflow-backed — currently non-functional off-platform), mailto link | **Needs a decision before go-live** (§7, §12) |
| `descargas.html` | Descargas \| DUSiglo21 | ❌ (footer only) | ✅ | Mobile nav, external Google Drive download link | |
| `material-interno.html` | Descargas Material Interno | ❌ (orphaned) | ❌ (orphaned) | Mobile nav, 8 external Google Drive download links | Not linked from anywhere; confirm intended visibility with client |
| `style-guide.html` | (Style Guide) | ❌ (orphaned) | ❌ (orphaned) | Mobile nav | Webflow's auto-generated typography/style reference; likely not meant to ship publicly |

---

## 12. Interaction inventory (must be preserved)

1. **Mobile hamburger navigation** — present on all 9 pages, identical markup/config (`data-collapse="medium"`, 991px breakpoint). One rebuild, reused everywhere.
2. **Lightbox photo galleries** — `maquinaria.html`, `proyectos.html`, `concesiones-de-agua.html`. Each photo has its own embedded JSON with `group` key for gallery grouping (e.g., `"group": "DragasSuccion"`) — the replacement must preserve per-group next/prev navigation, not just a single-image popup.
3. **Scroll-reveal and page-load fade/slide-in animations** — hero titles, stat cards, service cards on `index.html`, `maquinaria.html`, `proyectos.html`, `concesiones-de-agua.html`, `style-guide.html`. Purely decorative; client should confirm whether preserving this is worth the JS effort or whether it can be simplified/dropped.
4. **Contact form submission** — `contacto.html` only. Functionally broken today outside Webflow hosting; needs a concrete replacement mechanism chosen before launch, not just copied over.
5. **YouTube video embeds** — `index.html` only, currently proxied through Embedly; functions as a passive iframe, no JS interaction beyond native YouTube player controls.
6. **Hover states** (buttons, cards, nav links) — pure CSS, will keep working with zero changes once the CSS files are retained as-is.
7. **Active-page nav highlighting** (`w--current`) — static per-page in the HTML already, no JS dependency, will keep working with zero changes.

---

## 13. Risk assessment

**High risk**
- **Contact form.** Currently non-functional off Webflow hosting (posts to Webflow's authenticated form backend). Silent failure risk if this isn't addressed explicitly before launch — visitors could submit the form, see no error, and the business never receives the message.
- **Lightbox photo galleries.** Highest-complexity interaction to faithfully rebuild (grouping, per-image metadata, dozens of instances across 3 pages) without introducing a framework or build step. Getting this visually/functionally identical needs care and testing across `maquinaria.html`, `proyectos.html`, `concesiones-de-agua.html`.
- **`webflow.js` / jQuery removal timing.** Because navbar, lightbox, and IX2 animations all currently depend on the same script, removing it before all three replacements are ready simultaneously breaks the whole site's interactivity at once. Must be sequenced carefully (build replacements first, cut over, then remove).

**Medium risk**
- **Scroll/load animations.** Inline `opacity:0` starting states mean any regression here doesn't just look wrong — it can make content **invisible** if the replacement JS fails to run. Needs a CSS-level fallback (e.g., a `<noscript>` or default-visible state) so a JS error never hides real content.
- **Google Fonts / webfont.js dependency.** Currently loaded via third-party JS + external domains; a network hiccup or ad-blocker could affect font loading/FOUT behavior. Low functional risk, moderate visual-fidelity risk.
- **Orphaned pages (`material-interno.html`, `style-guide.html`).** Ambiguous intent — deploying vs. excluding them is a business decision, not just a technical one; getting it wrong either way has low technical cost but could expose internal-only content or dead-end pages.
- **Unreferenced images (75 files, ~15% of the images folder).** No functional risk, but adds unnecessary upload size/storage cost if not cleaned up.
- **Duplicate `@font-face` rules.** No visible risk today (both duplicates are identical), but is a Cleanup-phase parsing/maintenance concern.

**Low risk**
- Mobile navigation rebuild — a small, well-understood, extremely common vanilla-JS pattern.
- Hover effects, active-nav-link highlighting, responsive breakpoints — already pure CSS/static HTML, no rebuild needed.
- Internal link/URL structure — already Apache-compatible with zero changes required.
- Filenames (casing, characters) — currently internally consistent, zero broken references found.
- Metadata gaps (`lang`, canonical, robots.txt, sitemap.xml, 404 page) — straightforward additions with no interaction/design impact.
- Hotjar tracking — domain-agnostic, will continue working unchanged on the new host.
- YouTube/Embedly embed — can be simplified to a direct YouTube iframe with no functional loss, at the team's discretion.

---

## 14. Proposed migration plan (conservative, no redesign, no framework, no build tooling)

**1. Visual preservation**
- Snapshot every page (desktop + tablet + mobile viewports, all 9 pages including orphaned ones) as the fidelity baseline before touching anything.
- Confirm with the client which of the two orphaned pages (`material-interno.html`, `style-guide.html`) should be included in the final deployment.

**2. Webflow decoupling (metadata & non-functional cleanup — no interaction changes yet)**
- Remove Webflow build comments, `generator` meta tag, `data-wf-page`/`data-wf-site` attributes.
- Repoint `og:image`/`twitter:image` to the local `images/DS21_OGraph.png` copy.
- Add `lang="es"` to every `<html>` tag.
- De-duplicate the repeated `@font-face` blocks in `dusiglo21.webflow.css`.
- Decide on Google Fonts strategy (keep external loader vs. self-host, matching how Tahoma is already handled).
- Decide on the Embedly-vs-direct-YouTube-iframe question.

**3. Interaction replacement (the core engineering work)**
- Build a small, dependency-free vanilla-JS mobile nav toggle to replace `webflow.js`'s navbar module.
- Build/select a lightweight, framework-free lightbox to replace `webflow.js`'s lightbox module, driven by data extracted from the existing `w-json` blocks (grouped by the existing `"group"` keys).
- Reimplement scroll/load fade-in animations with `IntersectionObserver` + CSS transitions — or, if the client agrees it's not worth preserving pixel-for-pixel, simplify to a CSS-only fade-in or drop entirely (requires explicit client sign-off either way, since it changes behavior).
- Resolve the contact form: pick one of mailto-only, third-party form backend, or a simple server-side script on the new Apache host, and implement it.
- Only after all of the above are working: remove `webflow.js` and the jQuery `<script>` tag from every page, and prune the now-dead `w-*` JS-only classes/attributes (`data-w-id`, `data-collapse`, etc.) that are no longer read by anything.

**4. Cleanup**
- Remove the 75 unreferenced images (after a final confirmation pass — some may be intentionally kept as spares).
- Normalize inconsistent file extension casing where safe to do so (scripted rename + reference update together, never by hand).
- Remove `.DS_Store` from the repo and add it to `.gitignore`.
- Run a proper unused-CSS report (informational only, hand-review before deleting anything from `webflow.css`, since some classes are toggled at runtime by the new custom JS rather than statically present in HTML).
- Add descriptive `alt` text to meaningful content images (logos, certifications, project photography); leave `alt=""` only on genuinely decorative background images.

**5. Testing**
- Cross-browser/device pass on all 9 pages (or 7, depending on the orphaned-pages decision) comparing against the Phase 1 visual baseline.
- Functional pass on: mobile nav open/close at the 991px breakpoint, all lightbox galleries (grouping + next/prev), scroll/load animations, contact form end-to-end (confirm the business actually receives a submission), all external download links, all internal navigation links, favicon/OG image rendering when a link is shared.
- Confirm no console errors after `webflow.js`/jQuery removal.

**6. Optimization**
- Compress/re-export images if needed (260MB is heavy for shared hosting; this is optional polish, not a blocker, and must not alter visual appearance).
- Add `robots.txt` and `sitemap.xml` for the 7 public pages.
- Add a custom `404.html` and wire it via `.htaccess` (`ErrorDocument 404`).
- Add basic `.htaccess` hardening (`Options -Indexes`) and static asset caching headers.
- Add `<link rel="canonical">` per page.
- Consider making meta descriptions page-specific rather than duplicated across all 9 pages (content task, not a technical migration requirement).

**7. Packaging and deployment**
- Final directory should map 1:1 to `public_html` — no build step, no `node_modules`, no compilation; every file in the repo (after cleanup) is upload-ready as-is.
- Exclude `.git`, `.DS_Store`, and this `docs/` audit folder itself from the production upload (or keep `docs/` if the client wants the audit trail preserved on the server — low risk either way, just not user-facing).
- Do a staged upload to a Hostinger/GoDaddy staging subdomain (or password-protected directory) before pointing the live domain, to validate `.htaccess` behavior and the contact form's new backend under real hosting conditions.

---

## Open questions for the client (needed before implementation begins)

1. **Contact form:** which replacement approach is preferred — plain `mailto:`, a third-party form service, or a server-side script on the new host?
2. **WhatsApp:** the brief mentions WhatsApp as a contact channel, but none exists in the current export. Should a WhatsApp link be added as part of this migration, or is that out of scope?
3. **Orphaned pages:** should `material-interno.html` and `style-guide.html` be included in the deployed site, kept as unlisted internal pages, or dropped?
4. **Scroll/load animations:** worth faithfully rebuilding with custom JS, or acceptable to simplify/drop given they're purely decorative?
5. **Hotjar:** keep as-is on the new domain, or remove?
6. **Google Fonts:** keep loading from Google's CDN, or self-host (matching the existing Tahoma approach) for one less external dependency?
