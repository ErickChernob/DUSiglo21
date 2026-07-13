# DUSiglo21 — Deployment Guide

This guide covers uploading `public_html_ready.zip` (or the extracted `public_html_ready/` folder)
to a traditional Apache-based host — Hostinger, GoDaddy, or any generic cPanel account.

No build step, no npm, no database. Every file in the package is upload-ready as-is.

---

## 1. Back up the current hosting before touching anything

Before uploading anything new, back up whatever is currently live:

- **Via cPanel File Manager / FTP:** connect to the account and download a full copy of the current
  `public_html/` directory to your local machine (zip it first via File Manager's "Compress" if
  the host supports server-side zipping — faster than downloading thousands of loose files).
- **Via cPanel's built-in backup tool** (if available): cPanel → Files → Backup → "Download a Full
  Website Backup" (or "Home Directory" backup). Hostinger's hPanel has an equivalent under
  Files → Backups.
- **Database:** this site has no database, so no database backup is required.
- Keep the backup until the new deployment has been verified working end-to-end (see §7).

## 2. Upload the files

**Option A — File Manager (simplest, no extra tools needed):**
1. Log into cPanel / hPanel → File Manager, navigate to `public_html/`.
2. Upload `public_html_ready.zip` into `public_html/`.
3. Right-click the uploaded zip → **Extract**. Most file managers extract into the current
   directory, placing `index.html`, `css/`, `js/`, etc. directly inside `public_html/`.
4. **Verify** that `public_html/index.html` exists directly (not `public_html/public_html_ready/index.html`
   or `public_html/some-other-folder/index.html`). If the extractor created an extra nested folder,
   move its contents up one level into `public_html/` and delete the now-empty folder.
5. Delete the uploaded `public_html_ready.zip` from `public_html/` afterward (no need to keep it
   there — it isn't referenced by the site and would otherwise sit in the public web root).

**Option B — FTP/SFTP:**
1. Extract `public_html_ready.zip` locally first.
2. Connect via FTP/SFTP (FileZilla, Cyberduck, etc.) to the hosting account.
3. Upload the **contents** of the extracted `public_html_ready/` folder directly into `public_html/`
   — select all files/folders *inside* `public_html_ready/` and upload them, not the
   `public_html_ready` folder itself. `index.html` must land at `public_html/index.html`.
4. Given the images folder (~110MB across 437 files), prefer an SFTP client with resume support in
   case of interruption, and upload during off-peak hours if the connection is slow.

## 3. Where `index.html` must be located

`index.html` must sit **directly inside** `public_html/` (i.e. `public_html/index.html`), not inside
any subfolder. This is what makes `https://www.dusiglo21.com/` resolve to the homepage. If the site
must live in a subdirectory instead (e.g. a staging path), everything still works because every
internal link in the site uses relative paths (`nosotros.html`, `css/site.css`, `images/...`) —
just be aware the canonical URLs already baked into the pages (`<link rel="canonical">`, `og:image`,
`sitemap.xml`) are hardcoded to `https://www.dusiglo21.com/...` and would need updating if the final
public URL differs from that domain.

## 4. Configure the domain

1. Point the domain's DNS **A record** (and `www` **CNAME** or **A record**) at the hosting
   account's IP address, per the host's instructions (Hostinger/GoDaddy both show the exact records
   to set in their DNS panel). This step is only needed once, when the domain is first pointed at
   this hosting account.
2. In cPanel/hPanel, make sure `dusiglo21.com` (and `www.dusiglo21.com`) is set as the account's
   primary domain / addon domain with its document root pointing at `public_html/`.
3. DNS propagation can take anywhere from a few minutes to 24-48 hours depending on the registrar
   and previous TTL settings.

## 5. Verify SSL (HTTPS)

1. Most hosts (Hostinger, GoDaddy, generic cPanel with AutoSSL) issue a free Let's Encrypt
   certificate automatically once DNS is pointed correctly — check cPanel → Security → SSL/TLS
   Status, or hPanel → SSL, and confirm a certificate is **Active** for both `dusiglo21.com` and
   `www.dusiglo21.com`.
2. If it isn't issued automatically, look for an "AutoSSL" or "Let's Encrypt" button in cPanel/hPanel
   and run it manually — this is normally a one-click action, no certificate files to upload by hand.
3. Once SSL is active, `.htaccess` (included in this package) automatically redirects all HTTP
   traffic to `https://www.dusiglo21.com/...`. Do **not** enable this redirect before confirming
   the certificate is active, or visitors will be redirected to an HTTPS URL that isn't secured yet.
4. Test with `https://www.ssllabs.com/ssltest/` or simply loading `https://www.dusiglo21.com/` in a
   browser and checking for the padlock icon with no warnings.

## 6. Clear hosting cache

- If the host has a server-side cache/CDN layer (Hostinger's "LiteSpeed Cache" or similar, GoDaddy's
  built-in CDN, or Cloudflare if it's in front of the domain), purge/clear it after uploading so
  visitors don't see a stale cached version of the old site.
- In cPanel with LiteSpeed: Plugins → LiteSpeed Cache → "Purge All".
- In Cloudflare (if used): Caching → Configuration → "Purge Everything".
- Also clear your **own browser cache** (or test in a private/incognito window) when verifying the
  deployment — browsers aggressively cache CSS/JS/images, and `.htaccess` in this package sets
  1-week/1-month cache headers on those assets (see `ExpiresByType` rules), so a hard refresh
  (Ctrl/Cmd+Shift+R) is recommended while testing.

## 7. Test the site after deployment

Work through this checklist on the live domain once DNS/SSL are active:

- [ ] `https://www.dusiglo21.com/` loads the homepage (hero, services, client logos, footer).
- [ ] `https://dusiglo21.com/` (no www) and `http://www.dusiglo21.com/` both redirect to
      `https://www.dusiglo21.com/` (tests the `.htaccess` redirect rule).
- [ ] Every nav link works: Nosotros, Proyectos, Maquinaria, Concesiones de Agua, Contacto,
      Descargas (footer), and the external "Suministro Integral de Agua" link.
- [ ] Mobile menu opens/closes correctly on a phone or narrow browser window.
- [ ] Photo galleries open in the lightbox on `maquinaria.html`, `proyectos.html`, and
      `concesiones-de-agua.html`, with working next/prev arrows and close button.
- [ ] The contact form on `contacto.html` submits successfully **and the email actually arrives**
      at `empresa@dusiglo21.com.mx` — this is the one piece of functionality that depends on the
      new host's mail configuration and could not be fully verified before deployment (see
      `MIGRATION_NOTES.md` and `FINAL_QA_REPORT.md`). Send a real test submission after going live.
  - If the email doesn't arrive: check the host's mail logs (cPanel → Email → Track Delivery), and
    confirm the account has outbound mail enabled and, ideally, SPF/DKIM configured for
    `dusiglo21.com.mx` so the message isn't marked as spam.
- [ ] Visiting a made-up URL (e.g. `https://www.dusiglo21.com/does-not-exist`) shows the custom
      404 page, not the host's generic error page.
- [ ] Favicon appears in the browser tab.
- [ ] `https://www.dusiglo21.com/robots.txt` and `https://www.dusiglo21.com/sitemap.xml` both load.
- [ ] Open browser dev tools (F12) → Console on a couple of pages and confirm there are no red
      errors, and Network tab shows no unexpected 404s.

## 8. How to roll back if necessary

1. In cPanel/hPanel File Manager, delete everything inside `public_html/` (or move it aside into a
   folder like `public_html_new_backup/` rather than deleting, in case anything needs to be
   inspected later).
2. Re-upload/restore the backup taken in step 1 into `public_html/`.
3. If a server-side cache/CDN is in use, purge it again after rolling back (see §6).
4. If DNS/SSL changes were made as part of this deployment and need reverting too, change the DNS
   records back and confirm the SSL certificate for the prior configuration is still valid.
5. Because this deployment never touched anything outside `public_html/` (no database, no server
   config changes beyond `.htaccess`, which lives entirely inside `public_html/`), a rollback is a
   simple file-replacement operation with no other systems involved.
