'use strict';

// All car data comes from the Express/MongoDB API (GET /api/vehicles) — nothing is hard-coded here.
// When the pages are served by the backend (http://localhost:5000) the API is on the same origin.
const API_BASE = location.protocol === 'file:' ? 'http://localhost:5000/api' : location.origin + '/api';

let fleet = [];
const wheelzReady = fetch(API_BASE + '/vehicles')
  .then(res => {
    if (!res.ok) throw new Error('API responded ' + res.status);
    return res.json();
  })
  .then(data => { fleet = Array.isArray(data) ? data : []; })
  .catch(err => {
    console.error('Could not load vehicles from ' + API_BASE + '/vehicles:', err);
    document.addEventListener('DOMContentLoaded', () => window.wheelzToast?.('Could not reach the Wheelz API. Start the backend with npm run dev.', 'error'));
  })
  .then(() => new Promise(resolve => {
    // Page scripts are deferred: wait for the DOM and shared.js before they run.
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', resolve, { once: true });
    else resolve();
  }));

const findCar = id => fleet.find(car => car.id === id || car._id === id || car.name === id) || fleet[0];
const carPhoto = car => {
  if (!car) return 'assets/img/car-silver.webp';
  const names = { 'car-compact-silver': 'car-silver', 'car-hatch-red': 'car-red', 'car-sedan-black': 'car-black' };
  return 'assets/img/' + (names[car.image] || car.image) + '.webp';
};
const DAY_MS = 86_400_000;
const billedDays = (start, end) => {
  const elapsed = new Date(end) - new Date(start);
  return Number.isFinite(elapsed) && elapsed > 0 ? Math.ceil(elapsed / DAY_MS) : 0;
};
const pickupDetails = {
  'sidi-gaber': { name: 'Sidi Gaber Station', handover: 'Sidi Gaber Station · Gate 2', fee: 0 },
  'borg-el-arab': { name: 'Borg El Arab Airport', handover: 'Borg El Arab Airport', fee: 150 },
  'san-stefano': { name: 'San Stefano', handover: 'San Stefano', fee: 0 },
  host: { name: 'Host’s address', handover: 'Deliver to my address', fee: 250 }
};
const extraDetails = {
  driver: { name: 'Driver', price: 900, perDay: true },
  seat: { name: 'Child seat', price: 75, perDay: true },
  mileage: { name: 'Extra 100 km pack', price: 300, perDay: false },
  protection: { name: 'Full protection', price: 250, perDay: true }
};
const carPickupPoints = car => car.type === 'host' ? [car.point, 'host'] : [car.point];
const quoteRental = (car, booking) => {
  const days = billedDays(booking.start, booking.end);
  const base = days * car.rate;
  const fee = pickupDetails[booking.pickup]?.fee ?? 0;
  const selected = booking.extras || {};
  const extraRows = Object.entries(extraDetails).filter(([id]) => selected[id] > 0).map(([id, extra]) => ({
    id, count: selected[id], name: extra.name, price: extra.price,
    units: selected[id] * (extra.perDay ? days : 1)
  }));
  const trip = base + fee + extraRows.reduce((sum, item) => sum + item.price * item.units, 0);
  return { days, base, fee, extraRows, trip, deposit: car.deposit, due: trip + car.deposit,
    mileage: days * car.km + (selected.mileage || 0) * 100 };
};

function wireCarCard(card, car, dates = {}, replace = false) {
  if (!car) return;
  const suffix = id => card.querySelector('[data-node-id$=";3:' + id + '"]');
  const days = billedDays(dates.start || wheelz.defaults.start, dates.end || wheelz.defaults.end);
  const place = { 'sidi-gaber': 'SIDI GABER', 'san-stefano': 'SAN STEFANO', 'borg-el-arab': 'BORG EL ARAB' };
  const title = suffix('72');
  if (title) wheelz.anchor(title, wheelz.link('vehicle', { ...dates, id: car.id }));
  const arrows = suffix('97');
  if (arrows) wheelz.anchor(arrows.parentElement, wheelz.link('vehicle', { ...dates, id: car.id }), 'View ' + car.name);
  const image = suffix('64')?.querySelector('img');
  if (image) {
    image.alt = car.name;
    if (replace) wheelzImages.setSource(image, carPhoto(car));
  }
  if (replace || dates.start || dates.end) {
    const values = { 69: car.type === 'agency' ? 'AGENCY' : 'PRIVATE HOST', 72: car.name,
      73: (place[car.point] || 'ALEXANDRIA') + ' · ' + Number(car.rating || 4.8).toFixed(1) + ' ★ (' + (car.count || 1) + ')',
      78: car.gearbox === 'automatic' ? 'Auto' : 'Manual', 84: car.seats + ' seats',
      88: car.includedDriver ? 'Driver incl.' : car.km + ' km/day', 93: wheelz.money(car.rate),
      95: 'Trip ' + wheelz.money(days * car.rate) + (car.deposit ? ' · deposit ' + wheelz.money(car.deposit) : ' · no deposit with driver') };
    for (const [id, text] of Object.entries(values)) {
      const element = suffix(id);
      if (element) element.textContent = text;
    }
  }
  const heart = suffix('66');
  if (heart) {
    const toggle = wheelz.button(heart.parentElement, () => {
      toggle.setAttribute('aria-pressed', String(wheelzStore.toggleCar(car.id)));
    }, 'Save ' + car.name);
    toggle.dataset.savedCar = car.id;
    toggle.setAttribute('aria-pressed', String(wheelzStore.savedCars().includes(car.id)));
  }
}