'use strict';

/* Shared feedback and one-shot entrances. Content is visible before JS runs. */
const wheelzMotion = (() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  /* ---------- Toasts ---------- */
  let region;
  function toast(message, tone = 'info') {
    if (!region) {
      region = document.createElement('div');
      region.className = 'toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.append(region);
    }
    const item = document.createElement('div');
    item.className = 'toast toast-' + tone;
    item.innerHTML = '<span class="toast-dot" aria-hidden="true"></span><span></span>';
    item.lastElementChild.textContent = message;
    region.append(item);
    requestAnimationFrame(() => item.classList.add('is-in'));
    setTimeout(() => {
      item.classList.remove('is-in');
      item.addEventListener('transitionend', () => item.remove(), { once: true });
      setTimeout(() => item.remove(), 600);
    }, 2600);
  }


  function setupEntrances() {
    if (!('IntersectionObserver' in window) || !Element.prototype.animate || reduce.matches) return;
    const targets = document.querySelectorAll(
      '.hero-copy > *, .callout-price, .callout-mileage, .hero .search-bar, ' +
      'main > section:not(.hero) h2, .fleet-tiles [data-name^="tile/"], .charge-card, ' +
      '.road-item, .reviews [data-node-id="28:406"] > *, ' +
      'main h1, [data-scene] > [data-name="Header"] h1, main [data-name="CarCard"]'
    );
    const observer = new IntersectionObserver(entries => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (reduce.matches || entry.target.matches(':focus-within')) continue;
        entry.target.animate([{ opacity: .72, translate: '0 8px' }, { opacity: 1, translate: 'none' }],
          { duration: 220, delay: Math.min(order++ * 28, 84), easing: 'ease-out' });
      }
    }, { threshold: .06 });
    targets.forEach(target => observer.observe(target));
  }

  const feedback = new WeakMap();
  function play(element, keyframes, duration) {
    if (reduce.matches || !element.animate) return;
    feedback.get(element)?.cancel();
    feedback.set(element, element.animate(keyframes, { duration, easing: 'ease-out' }));
  }

  function setupInteractions() {
    document.addEventListener('click', event => {
      const heart = event.target.closest('[data-saved-car]');
      if (heart) {
        const saved = heart.getAttribute('aria-pressed') === 'true';
        play(heart, [{ scale: 1 }, { scale: 1.13 }, { scale: 1 }], 180);
        toast(saved ? 'Saved to your shortlist' : 'Removed from saved cars', saved ? 'success' : 'info');
        return;
      }

      const card = event.target.closest('[data-name="CarCard"]');
      if (!card || event.defaultPrevented || event.target.closest('a, button, input, label, select, textarea, [role="button"]')) return;
      if (getSelection()?.toString()) return;
      const link = card.querySelector('a[href]');
      if (!link) return;
      if (event.ctrlKey || event.metaKey) open(link.href, '_blank', 'noopener');
      else if (event.shiftKey) open(link.href, '_blank', 'noopener,popup');
      else link.click();
    });

    document.addEventListener('auxclick', event => {
      if (event.button !== 1 || event.target.closest('a, button, input, label, select, textarea')) return;
      const link = event.target.closest('[data-name="CarCard"]')?.querySelector('a[href]');
      if (!link) return;
      event.preventDefault();
      open(link.href, '_blank', 'noopener');
    });

    const shake = element => play(element, [
      { translate: 'none' }, { translate: '3px' }, { translate: '-3px' }, { translate: 'none' }
    ], 180);
    document.addEventListener('invalid', event => shake(event.target), true);
    document.addEventListener('submit', event => {
      const form = event.target;
      queueMicrotask(() => {
        const invalid = form.querySelector('[aria-invalid="true"], .is-invalid:not([hidden])');
        if (!invalid) return;
        shake(invalid);
      });
    }, true);

    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      const button = document.querySelector('.mobile-filter[aria-expanded="true"]:not([hidden])');
      if (!button?.getClientRects().length) return;
      button.setAttribute('aria-expanded', 'false');
      button.focus();
    });
  }

  /* Dark theme: the exported icons are fixed-colour SVGs (navy, near-black,
     lime, white). Where one lands on a surface of similar lightness it gets
     data-ink, which swaps it to a light or dark tint (css/motion.css). */
  const INK_DARK = new Set('icon-alert-2 icon-alert icon-arrow-2 icon-arrow-ur-2 icon-arrow icon-baby-2 icon-bell icon-cal-2 icon-cal icon-camera-2 icon-camera icon-check-3 icon-check-4 icon-check icon-chev-2 icon-chev-l icon-chev-r icon-chev icon-clock-3 icon-clock icon-door icon-file icon-fuel-2 icon-fuel icon-gauge-2 icon-gauge-3 icon-gauge-4 icon-gauge-5 icon-gauge icon-gear-2 icon-gear icon-grid-2 icon-heart-2 icon-heart icon-home-2 icon-idc-2 icon-idc-3 icon-idc icon-info icon-key-2 icon-key-3 icon-lock icon-map icon-minus-2 icon-minus icon-moon icon-pin-2 icon-pin-brand icon-pin icon-plane-3 icon-plane-4 icon-plus icon-share icon-shield-2 icon-shield icon-snow icon-star-3 icon-train-3 icon-train-5 icon-train icon-trash icon-ucheck-2 icon-ucheck-3 icon-upload icon-users-2 icon-users-3 icon-users-4 icon-users icon-wallet icon-wave-3 icon-x-2 icon-x'.split(' '));
  const INK_LIGHT = new Set('icon-arrow-accent icon-arrow-l-2 icon-arrow-l icon-arrow-ur-3 icon-arrow-ur-accent icon-arrow-ur icon-car icon-check-2 icon-check-white icon-clock-2 icon-grid icon-home icon-pin-3 icon-pin-4 icon-plane icon-plus-2 icon-star-2 icon-star icon-train-4 icon-trash-2 icon-wallet-2 icon-wave'.split(' '));
  const luminance = rgb => rgb.reduce((sum, c, i) => {
    c /= 255; c = c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
    return sum + c * [.2126, .7152, .0722][i];
  }, 0);

  const ICON = 'img[src*="icons/"]';
  const tinted = new Set();
  const pending = new Set();
  let frame = 0;

  function surface(element, surfaces) {
    if (!element || element === root) return null;
    if (surfaces.has(element)) return surfaces.get(element);
    const style = getComputedStyle(element);
    const color = style.backgroundColor.match(/[\d.]+/g);
    const value = style.backgroundImage !== 'none' ? null
      : color && (color.length < 4 || Number(color[3]) > .5) ? luminance(color.slice(0, 3).map(Number))
      : surface(element.parentElement, surfaces);
    surfaces.set(element, value);
    return value;
  }

  function inkIcons(images) {
    const dark = root.dataset.theme === 'dark';
    const surfaces = new Map();
    for (const img of images) {
      if (tinted.delete(img)) img.removeAttribute('data-ink');
    }
    if (!dark) return;
    const changes = [];
    for (const img of images) {
      if (!img.isConnected || !img.matches(ICON)) continue;
      const style = getComputedStyle(img);
      const swapped = /icons\/([a-z0-9-]+)\.svg/.exec(style.content);
      const name = swapped ? swapped[1] : img.getAttribute('src').split('/').pop().replace('.svg', '');
      let ink = INK_DARK.has(name) ? .03 : INK_LIGHT.has(name) ? .9 : null;
      if (/brightness\(0\)/.test(style.filter)) ink = /invert/.test(style.filter) ? null : 0;
      else if (style.filter !== 'none') ink = null;
      if (ink === null) continue;
      const bg = surface(img.parentElement, surfaces);
      if (bg === null) continue;
      const ratio = (Math.max(ink, bg) + .05) / (Math.min(ink, bg) + .05);
      if (ratio < 2.6) changes.push([img, bg < .35 ? 'light' : 'dark']);
    }
    for (const [img, ink] of changes) {
      img.dataset.ink = ink;
      tinted.add(img);
    }
  }

  function queueInk() {
    if (frame || !pending.size) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      inkIcons(pending);
      pending.clear();
    });
  }

  function setupIconInk() {
    let dark;
    function themeChanged() {
      const next = root.dataset.theme === 'dark';
      if (dark === next) return;
      dark = next;
      const images = dark ? document.querySelectorAll(ICON) : tinted;
      for (const img of images) pending.add(img);
      queueInk();
    }
    function collect(node, callback) {
      if (!(node instanceof Element)) return;
      if (node.matches(ICON)) callback(node);
      node.querySelectorAll(ICON).forEach(callback);
    }
    themeChanged();
    document.addEventListener('wheelz:theme', themeChanged);
    new MutationObserver(records => {
      if (!dark) return;
      for (const record of records) {
        if (record.type === 'attributes') {
          if (record.target.getAttribute(record.attributeName) === record.oldValue) continue;
          if (record.attributeName === 'src') {
            if (record.target.matches(ICON) || tinted.has(record.target)) pending.add(record.target);
          } else {
            collect(record.target, img => pending.add(img));
          }
          continue;
        }
        record.addedNodes.forEach(node => collect(node, img => pending.add(img)));
        record.removedNodes.forEach(node => collect(node, img => {
          if (!img.isConnected && tinted.delete(img)) img.removeAttribute('data-ink');
        }));
      }
      queueInk();
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['src', 'aria-pressed', 'aria-checked', 'aria-expanded'] });
  }

  setupInteractions();
  setupEntrances();
  setupIconInk();
  window.wheelzToast = toast;
  return { toast };
})();
