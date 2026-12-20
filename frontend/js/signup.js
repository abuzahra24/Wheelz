'use strict';

(() => {
  const form = document.querySelector('.auth-form');
  const { showError } = wheelzAuth;
  wheelzAuth.bind();
  form.addEventListener('submit', event => {
    event.preventDefault();
    showError('Account creation is disabled in this portfolio demo. Do not enter real personal information.');
  });
  const documentsForm = document.querySelector('#documents-step form');
  documentsForm?.addEventListener('submit', event => {
    event.preventDefault();
    showError('Account creation is disabled in this portfolio demo.');
  });
})();
