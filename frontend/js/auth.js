'use strict';

const wheelzAuth = (() => {
  const emailValid = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  const normalizePhone = value => value.replace(/[^\d+]/g, '').replace(/^(?:\+20|0020)/, '0').replace(/^1(?=\d{9}$)/, '01').replace(/^001/, '01');
  const phoneValid = value => /^01[0125]\d{8}$/.test(normalizePhone(value));
  const checks = value => [value.length >= 8, /\d/.test(value), /[A-Z]/.test(value), /[^a-zA-Z0-9\s]/.test(value)];
  function field(input, message, showSuccess = true) {
    input.toggleAttribute('aria-invalid', Boolean(message));
    input.closest('.auth-input').classList.toggle('is-invalid', Boolean(message));
    input.closest('.auth-input').classList.toggle('is-valid', !message && Boolean(input.value) && showSuccess);
    const note = document.getElementById(input.id + '-error');
    if (note) {
      note.hidden = !message;
      note.replaceChildren();
      if (message) {
        const mark = document.createElement('span');
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = '×';
        note.append(mark, document.createTextNode(' ' + message));
      }
    }
    return !message;
  }
  function showError(message) {
    const region = document.getElementById('auth-error');
    region.textContent = message;
    region.hidden = !message;
  }
  function bind() {
    const password = document.getElementById('password');
    document.querySelector('.auth-eye').addEventListener('click', event => {
      const toggle = event.currentTarget;
      const visible = password.type === 'password';
      password.type = visible ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', String(visible));
      toggle.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
    });
    document.querySelector('[data-provider="google"]').addEventListener('click', () => wheelz.dialog(
      'Portfolio demo only', '<p>Google sign-in is not connected. Explore the vehicle catalogue without creating an account.</p>'));
    document.querySelector('[data-provider="phone"]').addEventListener('click', () => wheelz.dialog(
      'Portfolio demo only', '<p>Phone verification is not connected. No SMS is sent and no real identity is verified.</p>'));
  }
  return { emailValid, normalizePhone, phoneValid, checks, field, showError, bind };
})();
