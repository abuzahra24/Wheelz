'use strict';

const wheelz = (() => {
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const node = (id, root = document) => one('[data-node-id="' + id + '"]', root);
  const label = (value, root = document) => all('p, span, a, button, h2, h3', root)
    .find(element => element.textContent.trim() === value);
  const set = (id, value, root = document) => {
    const element = node(id, root);
    if (element) element.textContent = value;
  };
  const { read, save } = wheelzStore;
  const amount = new Intl.NumberFormat('en-US');
  const money = value => 'EGP ' + amount.format(value);
  const params = new URLSearchParams(location.search);
  const link = (page, values = {}) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined && value !== '') query.set(key, value);
    }
    return page + '.html' + (query.size ? '?' + query : '');
  };
  function control(element, tag, value, ariaLabel) {
    if (!element) return null;
    if (element.localName !== tag) {
      const replacement = document.createElement(tag);
      for (const attribute of element.attributes) replacement.setAttribute(attribute.name, attribute.value);
      replacement.append(...element.childNodes);
      element.replaceWith(replacement);
      element = replacement;
    }
    if (tag === 'button') {
      element.type = 'button';
      for (const child of element.children) {
        if (child.localName === 'p') {
          const span = document.createElement('span');
          for (const attr of child.attributes) span.setAttribute(attr.name, attr.value);
          span.append(...child.childNodes);
          child.replaceWith(span);
        }
      }
      if (value) element.addEventListener('click', value);
    } else {
      element.href = value;
    }
    if (ariaLabel) element.setAttribute('aria-label', ariaLabel);
    return element;
  }
  const button = (element, handler, ariaLabel) => control(element, 'button', handler, ariaLabel);
  const anchor = (element, url, ariaLabel) => control(element, 'a', url, ariaLabel);
  const dialog = (title, markup, onApply, applyLabel = 'Apply') => {
    const panel = document.createElement('dialog');
    panel.className = 'wheelz-dialog';
    panel.setAttribute('aria-label', title);
    const form = document.createElement('form');
    form.innerHTML = '<h2></h2>' + markup +
      '<div class="dialog-actions"><button type="button" data-close>Close</button>' +
      (onApply ? '<button class="dialog-primary" type="submit"></button>' : '') + '</div>';
    one('h2', form).textContent = title;
    panel.setAttribute('aria-label', title);
    one('[data-close]', form).addEventListener('click', () => panel.close());
    if (onApply) one('[type=submit]', form).textContent = applyLabel;
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (onApply?.(new FormData(form), form) !== false) panel.close();
    });
    panel.append(form);
    document.body.append(panel);
    panel.addEventListener('close', () => panel.remove(), { once: true });
    panel.showModal();
    return panel;
  };
  const escape = value => String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
  const points = {
    'sidi-gaber': 'Sidi Gaber Station', 'borg-el-arab': 'Borg El Arab Airport',
    'san-stefano': 'San Stefano', host: 'Host’s address'
  };
  const defaults = {
    pickup: 'sidi-gaber', returnTo: 'same', start: '2026-12-18T10:00',
    end: '2026-12-20T10:00', seats: '5'
  };
  const tripDate = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const dateLabel = value => {
    const date = new Date(value);
    if (Number.isNaN(+date)) return '';
    const parts = tripDate.formatToParts(date);
    const part = type => parts.find(p => p.type === type).value;
    return part('weekday') + ' ' + part('day') + ' ' + part('month') + ' · ' + value.slice(11, 16);
  };
  function trip(values = params) {
    return Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, values.get(key) || value]));
  }
  function search(form) {
    const state = trip();
    const names = ['pickup', 'returnTo', 'start', 'end', 'seats'];
    const segments = all('[data-segment]', form);
    const fields = Object.fromEntries(names.map((name, index) => [name, segments[index]]));
    function update() {
      const values = [points[state.pickup], state.returnTo === 'same' ? 'Same location' : points[state.returnTo],
        dateLabel(state.start), dateLabel(state.end), '2 adults · ' + state.seats + ' seats'];
      segments.forEach((segment, index) => {
        const value = all('p, span', segment).at(-1);
        if (value && values[index]) value.textContent = values[index];
      });
    }
    function pick(name, segment) {
      const title = one('p, span', segment)?.textContent.trim() || segment.dataset.segment;
      const selectable = name === 'pickup' || name === 'returnTo';
      const options = { ...(name === 'returnTo' ? { same: 'Same location' } : {}), ...points };
      let markup;
      if (selectable) {
        markup = '<label>' + escape(title) + '<select name="value">' +
          Object.entries(options).map(([id, text]) => '<option value="' + id + '"' +
            (state[name] === id ? ' selected' : '') + '>' + escape(text) + '</option>').join('') + '</select></label>';
      } else if (name === 'seats') {
        markup = '<label>Seats<input required name="value" type="number" min="2" max="8" value="' + escape(state.seats) + '"></label>';
      } else {
        const min = name === 'end' ? ' min="' + escape(state.start) + '"' : '';
        markup = '<label>' + escape(title) + '<input required type="datetime-local" name="value" value="' + escape(state[name]) + '"' + min + '></label>';
      }
      dialog(title, markup, (data, form) => {
        const previous = state[name];
        state[name] = String(data.get('value'));
        if (new Date(state.end) <= new Date(state.start) && name === 'end') {
          const input = one('input[name=value]', form);
          state.end = previous;
          input.setCustomValidity('Return must be later than pickup.');
          input.addEventListener('input', () => input.setCustomValidity(''), { once: true });
          input.reportValidity();
          return false;
        }
        if (new Date(state.end) <= new Date(state.start)) {
          const next = new Date(state.start);
          next.setDate(next.getDate() + 1);
          next.setMinutes(next.getMinutes() - next.getTimezoneOffset());
          state.end = next.toISOString().slice(0, 16);
        }
        update();
      });
    }
    for (const [name, segment] of Object.entries(fields)) {
      segment?.addEventListener('click', () => pick(name, segment));
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      location.href = link('results', state);
    });
    update();
    return { state, setPickup(value) { state.pickup = value; update(); } };
  }

  const icons = {
    'arrow-left': '<path d="m12 19-7-7 7-7M5 12h14"/>',
    'arrow-up-right': '<path d="M7 17 17 7M7 7h10v10"/>',
    'arrow-right': '<path d="M5 12h14m-7-7 7 7-7 7"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    phone: '<rect width="12" height="20" x="6" y="2" rx="2"/><path d="M11 18h2"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m2 7 10 6 10-6"/>',
    lock: '<rect width="16" height="11" x="4" y="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    shield: '<path d="M12 22c5-2 8-5 8-10V5l-8-3-8 3v7c0 5 3 8 8 10Z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    key: '<circle cx="8" cy="16" r="4"/><path d="m11 13 9-9m-3 3 3 3m-6 0 2 2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    car: '<path d="m5 17-2-1v-4l3-1 2-4h8l3 4 2 1v4l-2 1H5Z"/><path d="M6 17v2m12-2v2M7 13h1m8 0h1"/>',
    building: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 21v-6h6v6"/>',
    google: '<path fill="#4285F4" stroke="none" d="M22 12.2c0-.7-.1-1.4-.2-2.2H12v4h5.6a4.8 4.8 0 0 1-2 3.1l3.2 2.5c2-1.8 3.2-4.3 3.2-7.4Z"/><path fill="#34A853" stroke="none" d="M12 22c2.8 0 5.2-.9 6.9-2.4l-3.3-2.5a6.1 6.1 0 0 1-9.1-3.2l-3.4 2.6a10 10 0 0 0 8.9 5.5Z"/><path fill="#FBBC05" stroke="none" d="M6.5 13.9a6 6 0 0 1 0-3.8L3.1 7.5a10 10 0 0 0 0 9Z"/><path fill="#EA4335" stroke="none" d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9A9.8 9.8 0 0 0 12 2a10 10 0 0 0-8.9 5.5l3.4 2.6A6 6 0 0 1 12 6Z"/>'
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + (icons[name] || '') + '</svg>';
  all('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });
  wheelzTheme.apply(document.documentElement.dataset.theme);
  all('nav').forEach(nav => {
    const logo = one('a[data-name="Logo"]', nav);
    logo?.classList.add('wheelz-logo');
    const account = wheelzStore.user();
    const accountLink = account
    ? '<li><a href="account.html">Account details</a></li><li><a href="billing.html">Billing</a></li>' +
      '<li><a href="rentals.html">My Rentals</a></li><li class="nav-account-exit"><button type="button" data-sign-out>Sign out</button></li>'
    : '<li><a href="signin.html">Sign in</a></li><li><a href="signup.html">Create an account</a></li>';
    const navLinks = '<li><a href="results.html">Cars</a></li><li><a href="index.html#pickup-points">Pickup points</a></li>' +
      '<li><a href="index.html#faq">How it works</a></li>' +
      (account ? '' : '<li><a href="rentals.html">My Rentals</a></li>') + accountLink;
    const menu = document.createElement('button');
    menu.type = 'button';
    menu.className = 'mobile-menu';
    menu.setAttribute('aria-label', 'Open menu');
    menu.innerHTML = icon('menu');
    menu.addEventListener('click', () => dialog('Menu', '<ul class="dialog-links">' + navLinks + '</ul>'));
    const actions = one('.actions', nav);
    if (actions) {
      const accountMenu = document.createElement('details');
      accountMenu.className = 'nav-account';
      accountMenu.innerHTML = '<summary class="nav-account-trigger" aria-label="Account">' + icon('user') +
        '<span>Account</span></summary><ul class="nav-account-links">' + accountLink + '</ul>';
      actions.prepend(accountMenu);
      actions.append(menu);
    }
    const help = label('Help', nav);
    const trigger = help?.closest('[data-name="more"]') || help;
    if (trigger) button(trigger, () => dialog('Help',
      '<ul class="dialog-links"><li><a href="index.html#faq">Help centre</a></li>' +
      '<li><a href="rentals.html">My Rentals</a></li><li><a href="index.html#contact">Contact us</a></li>' + accountLink + '</ul>'));
  });
  document.addEventListener('click', event => {
    if (event.target.closest('[data-sign-out]')) {
      if (wheelzStore.signOut()) location.replace('signin.html');
      else window.wheelzToast?.('This browser could not sign you out.', 'error');
      return;
    }
    const accountMenu = one('.nav-account[open]');
    if (accountMenu && !accountMenu.contains(event.target)) accountMenu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const accountMenu = event.target.closest('.nav-account[open]');
    if (!accountMenu) return;
    accountMenu.open = false;
    one('summary', accountMenu).focus();
  });
  const initialAccount = wheelzStore.user()?.email;
  window.addEventListener('pageshow', event => {
    if (event.persisted && initialAccount !== wheelzStore.user()?.email) location.reload();
  });
  all('footer').forEach(footer => {
    const signUp = label('Subscribe', footer);
    if (signUp) button(signUp.parentElement, () => dialog('Subscribe',
      '<label>Email for rate updates<input name="email" type="email" required autocomplete="email"></label>',
      data => {
        save('rateUpdatesEmail', String(data.get('email')));
        window.wheelzToast?.('Email saved for demo rate updates', 'success');
      }, 'Subscribe'));
  });
  const searches = all('[data-search]').map(search);
  return { one, all, node, label, set, read, save, money, params, link, button, anchor,
    dialog, escape, dateLabel, points, defaults, trip, searches, icon };
})();
