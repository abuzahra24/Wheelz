'use strict';

wheelzReady.then(() => {
  const { node, all, one, set, button, anchor, read, save, link, params, money, dateLabel, dialog } = wheelz;
  const demo = node('23:86');
  const demoTemplate = demo.cloneNode(true);
  const past = node('23:128');
  const savedCards = node('23:229');
  const savedSection = savedCards.parentElement;
  const upcoming = document.createElement('div');
  upcoming.className = 'rental-stack';
  demo.before(upcoming);
  const cancelled = document.createElement('section');
  cancelled.className = 'rental-stack cancelled-rentals';
  cancelled.setAttribute('aria-label', 'Cancelled rentals');
  cancelled.hidden = true;
  upcoming.after(cancelled);
  const savedDefault = wheelzStore.savedDemoCars;
  const originalSaved = all('[data-name=CarCard]', savedCards);
  const savedTemplate = originalSaved[0].cloneNode(true);
  let active = '';
  const seededPast = all(':scope > .frame-227', past);
  const finished = document.createElement('div');
  finished.className = 'rental-stack';
  past.lastElementChild.before(finished);
  demo.dataset.countdown = wheelz.defaults.start;

  const openVoucher = (element, voucher) => anchor(element, link('summary', voucher ? { voucher } : {}));
  function remove(voucher) {
    dialog('Clear saved request?', '<p>This request will be removed from this browser.</p>', () => {
      if (!voucher) save('hideDemoRental', true);
      else save('rentals', read('rentals', []).filter(row => row.voucher !== voucher));
      render();
    }, 'Clear request');
  }
  function addRecord(row, target) {
    const card = demoTemplate.cloneNode(true);
    const car = findCar(row.carId);
    const photo = one('img', node('23:87', card));
    wheelzImages.setSource(photo, carPhoto(car));
    photo.alt = car.name;
    const values = { 90: row.status === 'cancelled' ? 'Cancelled' : new Date(row.end) <= Date.now() ? 'Past rental' : 'Pending host confirmation',
      93: 'VOUCHER ' + row.voucher, 94: car.name, 95: car.provider + ' · ' + wheelz.points[row.pickup],
      107: 'PICKUP · ' + dateLabel(row.start).toUpperCase(), 111: money(row.trip),
      114: money(row.deposit), 117: money(row.due) };
    Object.entries(values).forEach(([id, value]) => set('23:' + id, value, card));
    card.dataset.countdown = row.start;
    updateCountdown(card);
    openVoucher(node('23:119', card), row.voucher);
    button(node('23:127', card), () => remove(row.voucher));
    target.append(card);
  }
  function updateCountdown(card) {
    const wait = Math.max(0, new Date(card.dataset.countdown) - Date.now());
    for (const [id, amount] of [[98, wait / 86_400_000], [101, wait / 3_600_000 % 24], [104, wait / 60_000 % 60]]) {
      set('23:' + id, String(Math.floor(amount)).padStart(2, '0'), card);
    }
  }
  function render() {
    const bookings = wheelzStore.visibleRentals();
    const current = bookings.filter(row => row.status === 'upcoming' && new Date(row.end) > Date.now());
    const completed = bookings.filter(row => row.status === 'upcoming' && new Date(row.end) <= Date.now());
    const cancelledBookings = bookings.filter(row => row.status === 'cancelled');
    const showDemo = false ;
    demo.hidden = true ;
    upcoming.replaceChildren();
    current.forEach(row => addRecord(row, upcoming));
    upcoming.hidden = !current.length || Boolean(active && active !== 'upcoming');
    past.hidden = Boolean(active && active !== 'past');
    finished.replaceChildren();
    completed.forEach(row => addRecord(row, finished));
    finished.hidden = !completed.length;
    savedSection.hidden = Boolean(active && active !== 'saved');
    cancelled.hidden = active !== 'cancelled';
    cancelled.replaceChildren();
    if (active === 'cancelled') {
      const heading = document.createElement('h2');
      heading.textContent = 'Cancelled rentals';
      if (!cancelledBookings.length) {
        const empty = document.createElement('p');
        empty.textContent = 'No cancelled requests on this device.';
        cancelled.append(heading, empty);
      } else {
        cancelled.append(heading);
        cancelledBookings.forEach(row => addRecord(row, cancelled));
      }
    }
    set('23:72', String(current.length ));
    set('23:84', String(cancelledBookings.length));
    set('23:76', String(seededPast.length + completed.length));
    const saved = wheelzStore.savedCars();
    set('23:80', String(saved.length));
    if (saved.join() === savedDefault.join()) {
      savedCards.replaceChildren(...originalSaved);
    } else {
      savedCards.replaceChildren();
      saved.forEach(carId => {
        const card = savedTemplate.cloneNode(true);
        wireCarCard(card, findCar(carId), {}, true);
        savedCards.append(card);
      });
      if (!saved.length) {
        const message = document.createElement('p');
        message.textContent = 'Save a car while browsing to see it here.';
        savedCards.append(message);
      }
    }
  }
  openVoucher(node('23:119', demo));
  button(node('23:127', demo), () => remove(null));
  originalSaved.forEach((card, index) => wireCarCard(card, findCar(savedDefault[index])));
  for (const [id, car] of [[159, 'borg-family-suv'], [188, 'stanley-city-hatch'], [217, 'gleem-executive']]) {
    anchor(node('23:' + id), link('vehicle', { id: car }));
  }
  anchor(node('23:221'), 'results.html');
  button(node('23:131'), () => {
    const text = 'Wheelz demo receipts\nBorg Family SUV · EGP 7,350\nStanley City Hatch · EGP 980\nGleem Executive · EGP 3,200\n';
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = 'wheelz-receipts.txt';
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const tabs = [['upcoming', 73], ['past', 77], ['saved', 81], ['cancelled', 85]].map(([tab, id]) => {
    const trigger = button(node('23:' + id).parentElement, () => select(tab), tab + ' rentals');
    trigger.setAttribute('aria-pressed', String(tab === 'upcoming'));
    return [tab, trigger];
  });
  function select(tab) {
    active = tab;
    for (const [key, trigger] of tabs) {
      trigger.setAttribute('aria-pressed', String(tab === key));
      trigger.classList.toggle('is-selected', tab === key);
      trigger.classList.toggle('filter-unselected', tab !== key);
    }
    render();
    updateVisibleCountdowns();
  }
  let countdownTimer;
  function updateVisibleCountdowns() {
    clearTimeout(countdownTimer);
    if (document.hidden) return;
    let next = Infinity;
    const now = Date.now();
    for (const card of all('[data-countdown]')) {
      if (card.closest('[hidden]')) continue;
      updateCountdown(card);
      const remaining = new Date(card.dataset.countdown) - now;
      if (remaining > 0) next = Math.min(next, remaining % 60_000 + 1);
    }
    if (Number.isFinite(next)) countdownTimer = setTimeout(updateVisibleCountdowns, next);
  }
  document.addEventListener('visibilitychange', updateVisibleCountdowns);
  
  fetch(API_BASE + '/bookings')
  .then(res => res.json())
  .then(serverBookings => {
    if (!Array.isArray(serverBookings)) return;
    const local = read('rentals', []);
    const merged = [...serverBookings];
    for (const item of local) {
      if (!merged.some(b => b.voucher === item.voucher)) merged.push(item);
    }
    save('rentals', merged);
    render();
    updateVisibleCountdowns();
  })
  .catch(err => console.warn('Rentals API fetch error:', err));

  if (tabs.some(([tab]) => tab === params.get('tab'))) select(params.get('tab'));
  else render();
  updateVisibleCountdowns();
  document.addEventListener('wheelz:saved-cars', render);
  window.addEventListener('storage', event => {
    if (event.key === 'wheelz.savedCars' || event.key === 'wheelz.rentals') {
      render();
      updateVisibleCountdowns();
    }
  });
});
