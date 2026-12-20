'use strict';

const wheelzStore = (() => {
  const read = (key, fallback, storage = localStorage) => {
    try { return JSON.parse(storage.getItem('wheelz.' + key)) ?? fallback; }
    catch { return fallback; }
  };
  const save = (key, value, storage = localStorage) => {
    try { storage.setItem('wheelz.' + key, JSON.stringify(value)); return true; }
    catch { return false; }
  };
  const savedDemoCars = ['montaza-crossover', 'agami-family-van', 'stanley-city-hatch'];
  const savedCars = () => read('savedCars', savedDemoCars);
  function toggleCar(id) {
    const list = savedCars();
    const selected = !list.includes(id);
    if (!save('savedCars', selected ? [...list, id] : list.filter(entry => entry !== id))) return !selected;
    document.dispatchEvent(new CustomEvent('wheelz:saved-cars'));
    return selected;
  }
  const rentals = () => read('rentals', []);
  const accounts = () => read('accounts', []);
  function user() {
    const session = read('user', null, sessionStorage) || read('user', null);
    if (!session) return null;
    const original = accounts().find(account => account.email === session.email);
    return { ...session, mobile: original?.mobile || '', ...read('profile.' + session.email, {}) };
  }
  function signOut() {
    const local = save('user', null);
    const session = save('user', null, sessionStorage);
    return local && session;
  }
  function visibleRentals() {
    const email = user()?.email;
    return rentals().filter(record => !record.accountEmail || record.accountEmail === email);
  }
  function signIn(account, remember = true) {
    const { first, last, email, role } = account;
    const profile = { first, last, email, role };
    const target = remember ? localStorage : sessionStorage;
    if (!save('user', profile, target)) return false;
    save('user', null, remember ? sessionStorage : localStorage);
    return true;
  }
  async function credential(password, salt) {
    const bytes = new TextEncoder().encode(salt + ':' + password);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,'0')).join('');
  }
  async function register(profile, password) {
    if (profile.email === demo.email || accounts().some(item => item.email === profile.email)) return 'Email already registered. Sign in instead.';
    const salt = crypto.randomUUID();
    const verifier = await credential(password, salt);
    const current = accounts();
    if (current.some(item => item.email === profile.email)) return 'Email already registered. Sign in instead.';
    if (!save('accounts', [...current, { ...profile, salt, verifier }])) return 'This browser could not save the account.';
    return '';
  }
  return { read, save, savedDemoCars, savedCars, toggleCar, rentals, visibleRentals, user, signIn, signOut, register };
})();
