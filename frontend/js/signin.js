'use strict';

(() => {
  const form = document.querySelector('.auth-form');
  const { showError } = wheelzAuth;
  wheelzAuth.bind();
  form.addEventListener('submit', event => {
    event.preventDefault();
    showError('Sign-in is not connected in this portfolio demo. Please explore the vehicle catalogue instead. Do not enter a real password.');
  });
  document.getElementById('forgot').addEventListener('click', () => wheelz.dialog('Demo only',
    '<p>There is no real account system or password recovery in this public portfolio demo.</p>'));
})();
