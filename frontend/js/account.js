'use strict';

wheelzReady.then(() => {
  const { read, save, user, visibleRentals } = wheelzStore;
  const account = user();
  const page = document.body.dataset.page;
  if (!account) {
    location.replace(wheelz.link('signin', { next: page + '.html' }));
    return;
  }

  const form = document.querySelector('[data-account-form]');
  const fields = form.elements;
  const kind = form.dataset.accountForm;
  const key = kind + '.' + account.email;
  const initial = kind === 'profile' ? account : {
    name: [account.first, account.last].filter(Boolean).join(' '),
    email: account.email,
    ...read(key, {})
  };
  for (const field of form.querySelectorAll('[name]')) field.value = initial[field.name] || '';

  const status = form.querySelector('[role="status"]');
  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    status.textContent = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (user()?.email !== account.email) {
      location.reload();
      return;
    }

    const values = {};
    for (const field of form.querySelectorAll('[name]:not([readonly])')) {
      const value = field.value.trim();
      if (field.required && !value) field.setCustomValidity('Complete this field.');
      values[field.name] = value;
    }
    if (kind === 'profile' && values.mobile) {
      if (!wheelzAuth.phoneValid(values.mobile)) {
        fields.mobile.setCustomValidity('Enter a valid Egyptian mobile number.');
      } else {
        values.mobile = wheelzAuth.normalizePhone(values.mobile);
      }
    }

    if (!form.reportValidity()) return;
    const saved = save(key, values);
    status.textContent = saved ? 'Changes saved.' : 'Changes could not be saved on this browser.';
    status.classList.toggle('account-error', !saved);
    if (saved && kind === 'profile') fields.mobile.value = values.mobile;
  });

  const charges = document.querySelector('[data-billing-charges]');
  if (charges) {
    const records = visibleRentals().filter(record => record.status !== 'cancelled' && Number.isFinite(record.due));
    for (const record of records.slice().reverse()) {
      const row = document.createElement('li');
      const details = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = findCar(record.carId).name;
      const voucher = document.createElement('a');
      voucher.href = wheelz.link('summary', { voucher: record.voucher });
      voucher.textContent = record.voucher + ' · View voucher';
      details.append(title, voucher);

      const amount = document.createElement('span');
      amount.textContent = wheelz.money(record.due);
      row.append(details, amount);
      charges.append(row);
    }
    charges.hidden = !records.length;
    document.querySelector('[data-billing-empty]').hidden = Boolean(records.length);
  }

  document.querySelector('.account-content').hidden = false;
});
