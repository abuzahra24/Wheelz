'use strict';

/* Apply the saved theme before paint and keep the toggle in sync. */
const wheelzTheme = (() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  let choice;
  try { choice = localStorage.getItem('wheelz.theme'); } catch { /* Use the system preference. */ }

  function apply(theme) {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    document.querySelectorAll('[data-theme-toggle]').forEach(toggle => {
      toggle.setAttribute('aria-pressed', String(theme === 'dark'));
      toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    });
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta && document.head) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.append(meta);
    }
    if (meta) meta.content = theme === 'dark' ? '#111413' : '#F8F8F4';
    document.dispatchEvent(new CustomEvent('wheelz:theme', { detail: theme }));
  }
  const preferred = () => system.matches ? 'dark' : 'light';
  if (choice !== 'light' && choice !== 'dark') choice = null;
  apply(choice || preferred());
  system.addEventListener('change', () => { if (!choice) apply(preferred()); });

  const glyph = '<svg class="theme-glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" ' +
    'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
    '<g class="theme-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41' +
    'M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></g>' +
    '<path class="theme-moon" d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

  function decorate() {
    let toggles = [...document.querySelectorAll('[data-theme-toggle]')];
    if (!toggles.length) {
      const floating = document.createElement('button');
      floating.type = 'button';
      floating.className = 'theme-toggle theme-toggle-floating';
      floating.dataset.themeToggle = '';
      document.body.append(floating);
      toggles = [floating];
    }
    toggles.forEach(toggle => {
      toggle.innerHTML = glyph;
      toggle.classList.add('theme-toggle-animated');
    });
    apply(root.dataset.theme);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', decorate);
  else decorate();

  function switchTo(next) {
    choice = next;
    try { localStorage.setItem('wheelz.theme', next); } catch { /* Keep this page's theme. */ }
    apply(next);
  }

  document.addEventListener('click', event => {
    const toggle = event.target.closest('[data-theme-toggle]');
    if (!toggle) return;
    switchTo(root.dataset.theme === 'dark' ? 'light' : 'dark');
  });
  return { apply };
})();
