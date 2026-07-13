/*!
 * DUSiglo21 - independent static site behaviors.
 * Vanilla JS replacement for Webflow's runtime (navbar, IX2 reveal
 * animations, lightbox galleries, contact form enhancement).
 * No jQuery, no build step.
 */
(function () {
  'use strict';

  var doc = document;
  var docEl = doc.documentElement;

  /* ---------------------------------------------------------------------
   * 0. JS-detected / touch-detected root classes (kept from the original
   *    export so any `.w-mod-js` / `.w-mod-touch` gated CSS keeps working;
   *    also add a plain `js` class for our own styles).
   * ------------------------------------------------------------------- */
  docEl.className += ' js';

  /* ---------------------------------------------------------------------
   * 1. Mobile navigation (replaces webflow.js navbar module).
   *    Reuses the existing Webflow markup/classes (.w-nav, .w-nav-menu,
   *    .w-nav-button, [data-nav-menu-open], .w--open) so all of the
   *    show/hide CSS already shipped in css/webflow.css keeps working
   *    unmodified.
   * ------------------------------------------------------------------- */
  function initNav() {
    var navs = doc.querySelectorAll('.w-nav');
    navs.forEach(function (nav) {
      var menu = nav.querySelector('.w-nav-menu');
      var button = nav.querySelector('.w-nav-button');
      if (!menu || !button) return;

      var breakpoint = 991; // matches data-collapse="medium" used on every page
      var isOpen = false;

      function setOpen(open) {
        isOpen = open;
        if (open) {
          menu.setAttribute('data-nav-menu-open', '');
          button.classList.add('w--open');
          button.setAttribute('aria-expanded', 'true');
        } else {
          menu.removeAttribute('data-nav-menu-open');
          button.classList.remove('w--open');
          button.setAttribute('aria-expanded', 'false');
        }
      }

      button.setAttribute('role', 'button');
      button.setAttribute('tabindex', '0');
      button.setAttribute('aria-label', 'Abrir menú de navegación');
      button.setAttribute('aria-expanded', 'false');

      button.addEventListener('click', function () {
        setOpen(!isOpen);
      });
      button.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setOpen(!isOpen);
        }
      });

      // Close the mobile menu after a nav link is activated.
      menu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          if (isOpen) setOpen(false);
        });
      });

      // Never leave the menu stuck open if the viewport grows past the
      // collapse breakpoint (e.g. tablet rotation, resizing a window).
      window.addEventListener('resize', function () {
        if (isOpen && window.innerWidth > breakpoint) setOpen(false);
      });

      // Close on Escape.
      doc.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && isOpen) setOpen(false);
      });
    });
  }

  /* ---------------------------------------------------------------------
   * 2. Reveal-on-load / reveal-on-scroll animations (replaces webflow.js
   *    IX2 engine). Elements marked with the `is-ix` class carry
   *    data-ix-x / data-ix-y describing their original Webflow starting
   *    offset (falls back to a fade-only reveal when neither is set).
   *    Content is fully visible with JS disabled - this only ever ADDS a
   *    transient hide->reveal effect, never a required visual state.
   * ------------------------------------------------------------------- */
  function initReveal() {
    var els = doc.querySelectorAll('.is-ix');
    if (!els.length) return;

    els.forEach(function (el) {
      var x = el.getAttribute('data-ix-x') || '0px';
      var y = el.getAttribute('data-ix-y') || '0px';
      el.style.transition = 'none';
      el.style.opacity = '0';
      el.style.transform = 'translate3d(' + x + ', ' + y + ', 0)';
    });

    // Force a reflow so the "hidden" starting state above is committed
    // before we hand back to the transition-enabled CSS class.
    void doc.body.offsetHeight;

    els.forEach(function (el) {
      el.style.transition = '';
    });

    function reveal(el) {
      el.style.opacity = '';
      el.style.transform = '';
    }

    if (!('IntersectionObserver' in window)) {
      els.forEach(reveal);
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            reveal(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -5% 0px' }
    );

    els.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ---------------------------------------------------------------------
   * 3. Lightbox photo galleries (replaces webflow.js lightbox module).
   *    Reads the existing embedded `<script type="application/json"
   *    class="w-json">` metadata Webflow left in each `.w-lightbox`
   *    trigger and builds the standard Webflow lightbox DOM
   *    (.w-lightbox-backdrop / -container / -content / ...) so every
   *    visual rule already defined in css/webflow.css applies unchanged.
   *    Triggers sharing the same "group" value navigate together, in DOM
   *    order, matching Webflow's own grouping behavior.
   * ------------------------------------------------------------------- */
  function initLightbox() {
    var triggers = Array.prototype.slice.call(doc.querySelectorAll('.w-lightbox'));
    if (!triggers.length) return;

    var items = triggers.map(function (trigger, index) {
      var scriptEl = trigger.querySelector('script.w-json');
      var data = null;
      try {
        data = scriptEl ? JSON.parse(scriptEl.textContent) : null;
      } catch (err) {
        data = null;
      }
      var item = (data && data.items && data.items[0]) || null;
      var img = trigger.querySelector('img');
      return {
        index: index,
        trigger: trigger,
        group: (data && data.group) || null,
        url: (item && item.url) || (img && img.currentSrc) || (img && img.src),
        caption: (item && item.fileName) || '',
        alt: (img && img.alt) || ''
      };
    }).filter(function (it) {
      return !!it.url;
    });

    if (!items.length) return;

    // Build modal DOM once (hidden until first open).
    var backdrop = doc.createElement('div');
    backdrop.className = 'w-lightbox-backdrop';
    backdrop.setAttribute('data-lightbox-backdrop', '');
    backdrop.style.display = 'none';
    backdrop.innerHTML =
      '<div class="w-lightbox-container" tabindex="0">' +
        '<div class="w-lightbox-content">' +
          '<div class="w-lightbox-view">' +
            '<div class="w-lightbox-frame">' +
              '<figure class="w-lightbox-figure">' +
                '<img class="w-lightbox-img w-lightbox-image" alt="">' +
                '<figcaption class="w-lightbox-caption" hidden></figcaption>' +
              '</figure>' +
            '</div>' +
          '</div>' +
          '<div class="w-lightbox-spinner" hidden></div>' +
          '<div class="w-lightbox-control w-lightbox-left" role="button" tabindex="0" aria-label="Anterior"></div>' +
          '<div class="w-lightbox-control w-lightbox-right" role="button" tabindex="0" aria-label="Siguiente"></div>' +
          '<div class="w-lightbox-control w-lightbox-close" role="button" tabindex="0" aria-label="Cerrar"></div>' +
        '</div>' +
      '</div>';
    doc.body.appendChild(backdrop);

    var imgEl = backdrop.querySelector('.w-lightbox-img');
    var viewEl = backdrop.querySelector('.w-lightbox-view');
    var captionEl = backdrop.querySelector('.w-lightbox-caption');
    var spinnerEl = backdrop.querySelector('.w-lightbox-spinner');
    var leftEl = backdrop.querySelector('.w-lightbox-left');
    var rightEl = backdrop.querySelector('.w-lightbox-right');
    var closeEl = backdrop.querySelector('.w-lightbox-close');

    // css/webflow.css defines `.w-lightbox-view { opacity: 0 }` by default
    // (Webflow's own JS is what normally flips it to visible for the
    // active slide) - replicate that here or every image stays invisible.
    viewEl.style.opacity = '1';

    var currentGroup = items;
    var currentPos = 0;
    var lastFocused = null;

    function groupFor(item) {
      if (!item.group) return [item];
      return items.filter(function (it) {
        return it.group === item.group;
      });
    }

    function show(pos) {
      currentPos = pos;
      var item = currentGroup[pos];
      spinnerEl.hidden = false;
      imgEl.style.opacity = '0';
      imgEl.src = item.url;
      imgEl.alt = item.alt || '';
      if (item.caption) {
        captionEl.textContent = item.caption;
        captionEl.hidden = false;
      } else {
        captionEl.hidden = true;
      }
      var multi = currentGroup.length > 1;
      leftEl.style.display = multi ? 'block' : 'none';
      rightEl.style.display = multi ? 'block' : 'none';
    }

    imgEl.addEventListener('load', function () {
      spinnerEl.hidden = true;
      imgEl.style.opacity = '1';
    });

    function open(item) {
      lastFocused = doc.activeElement;
      currentGroup = groupFor(item);
      var pos = currentGroup.indexOf(item);
      show(pos < 0 ? 0 : pos);
      backdrop.style.display = 'block';
      docEl.classList.add('w-lightbox-noscroll');
      requestAnimationFrame(function () {
        backdrop.style.opacity = '1';
      });
      backdrop.querySelector('.w-lightbox-container').focus();
    }

    function close() {
      backdrop.style.opacity = '0';
      docEl.classList.remove('w-lightbox-noscroll');
      window.setTimeout(function () {
        backdrop.style.display = 'none';
        imgEl.src = '';
      }, 200);
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    function next() {
      show((currentPos + 1) % currentGroup.length);
    }
    function prev() {
      show((currentPos - 1 + currentGroup.length) % currentGroup.length);
    }

    backdrop.style.transition = 'opacity .2s ease';
    backdrop.style.opacity = '0';

    items.forEach(function (item) {
      // These are `<a href="#">` used to trigger a JS modal, not real
      // navigation - expose them to assistive tech as buttons and give
      // them the same Enter/Space activation a real <button> would have.
      item.trigger.setAttribute('role', 'button');
      item.trigger.setAttribute('aria-haspopup', 'dialog');
      item.trigger.addEventListener('click', function (e) {
        e.preventDefault();
        open(item);
      });
      item.trigger.addEventListener('keydown', function (e) {
        if (e.key === ' ') {
          e.preventDefault();
          open(item);
        }
      });
    });

    closeEl.addEventListener('click', close);
    leftEl.addEventListener('click', prev);
    rightEl.addEventListener('click', next);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) close();
    });
    doc.addEventListener('keydown', function (e) {
      if (backdrop.style.display === 'none') return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    });
  }

  /* ---------------------------------------------------------------------
   * 4. Contact form progressive enhancement (contacto.html only).
   *    The form works with plain HTML POST to contact-handler.php with
   *    no JS at all (full page reload -> PHP-rendered confirmation page).
   *    When JS is available, submissions are sent via fetch instead so
   *    the existing .w-form-done / .w-form-fail panels can be swapped in
   *    without leaving the page, matching the original Webflow UX.
   * ------------------------------------------------------------------- */
  function initContactForm() {
    var form = doc.getElementById('email-form');
    if (!form) return;
    var wrapper = form.closest('.w-form') || form.parentNode;
    var doneEl = wrapper.querySelector('.w-form-done');
    var failEl = wrapper.querySelector('.w-form-fail');
    var submitBtn = form.querySelector('[type="submit"]');

    form.addEventListener('submit', function (e) {
      if (typeof window.fetch !== 'function') return; // let native POST happen
      e.preventDefault();

      var waitLabel = submitBtn ? submitBtn.getAttribute('data-wait') : null;
      var originalLabel = submitBtn ? submitBtn.value : null;
      if (submitBtn && waitLabel) submitBtn.value = waitLabel;
      if (submitBtn) submitBtn.disabled = true;

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
      })
        .then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok && data.ok, data: data };
          });
        })
        .catch(function () {
          return { ok: false, data: null };
        })
        .then(function (result) {
          if (result.ok) {
            form.hidden = true;
            if (doneEl) doneEl.hidden = false;
            if (failEl) failEl.hidden = true;
          } else {
            if (failEl) failEl.hidden = false;
            if (doneEl) doneEl.hidden = true;
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            if (originalLabel !== null) submitBtn.value = originalLabel;
          }
        });
    });
  }

  /* --------------------------------------------------------------- */
  function init() {
    initNav();
    initReveal();
    initLightbox();
    initContactForm();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
