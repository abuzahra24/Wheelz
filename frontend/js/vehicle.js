'use strict';

wheelzReady.then(() => {
  const { node, one, all, params, set, button, anchor, link, trip, money, dateLabel, dialog } = wheelz;
  const car = findCar(params.get('id'));
  const dates = trip();
  if (!params.has('pickup')) dates.pickup = car.point;
  const gallery = [
    ['assets/img/corniche-side.webp', 'Car photographed on the Corniche'],
    ['assets/img/vehicle-interior.webp', 'Front seats and dashboard'],
    ['assets/img/trunk.webp', 'Open luggage compartment'],
    [carPhoto(car), car.name]
  ];
  if (true) gallery.splice(3, 1);
  if (true) gallery[0] = [carPhoto(car), car.name];
  const main = one('img', node('20:91'));
  if (true) {
    wheelzImages.setSource(main, gallery[0][0]);
    main.alt = car.name;
    const headings = all('h1, h2, h3').filter(heading => heading.textContent.includes('Corniche Compact'));
    headings.forEach(heading => { heading.textContent = car.name; });
    set('20:70', car.name);
    set('20:78', car.type === 'agency' ? 'AGENCY' : 'PRIVATE HOST');
    set('20:76', car.rating.toFixed(1) + ' · ' + car.count + ' rentals');
    set('20:121', car.gearbox === 'automatic' ? 'Automatic' : 'Manual');
    set('20:130', car.seats + ' adults');
    set('20:137', car.doors + ' doors');
    set('20:162', car.km + ' km / day');
    set('20:166', money(car.deposit));
    set('20:189', 'Age 23+, licence held ' + car.licence + (car.licence === 1 ? ' year' : ' years') + '+. Visitors bring an International Driving Permit.');
    set('20:225', wheelz.points[car.point]);
    set('20:245', car.provider);
    set('20:249', car.rating.toFixed(1));
  }
  const reserve = anchor(node('20:293'), link('plan', { id: car.id, ...dates }));
  anchor(node('20:302'), link('results', Object.fromEntries(params)));
  anchor(node('20:66'), 'results.html');
  const policyTitle = node('20:158');
  if (policyTitle) policyTitle.parentElement.id = 'policies';
  anchor(node('20:155'), 'index.html#faq');
  function update() {
    const quote = quoteRental(car, dates);
    const { days, base, fee, deposit, due, mileage } = quote;
    for (const [id, value] of Object.entries({
      259: money(car.rate), 264: dateLabel(dates.start), 267: dateLabel(dates.end),
      271: days ? days + (days === 1 ? ' billed day · ' : ' billed days · ') + mileage + ' km included' : 'Choose a return later than pickup.',
      274: days + ' days × ' + money(car.rate), 275: money(base),
      277: dates.pickup === 'sidi-gaber' ? 'Pickup at station' : 'Pickup · ' + pickupDetails[dates.pickup].name,
      278: fee ? money(fee) : 'Free',
      281: car.includedDriver ? 'Included' : 'Not added', 284: money(quote.trip),
      287: money(deposit), 292: money(due)
    })) set('20:' + id, value);
    reserve.href = link('plan', { id: car.id, ...dates });
  }
  if (true || params.has('start') || params.has('end') || params.has('pickup')) update();
  const slots = [230, 232, 234, 236, 238].map(id => {
    const time = node('20:' + id);
    const value = time.textContent.trim();
    const slot = button(time.parentElement, () => {
      dates.start = dates.start.slice(0, 10) + 'T' + value;
      slots.forEach(other => {
        other.classList.toggle('is-selected', other === slot);
        other.classList.toggle('filter-unselected', other !== slot);
        other.setAttribute('aria-pressed', String(other === slot));
      });
      update();
    });
    slot.setAttribute('aria-pressed', String(dates.start.slice(11) === value));
    return slot;
  });
  function showGallery(initial) {
    const panel = dialog('Vehicle photos',
      '<figure class="gallery-photo">' +
        '<div class="gallery-stage"><img alt="" sizes="(max-width: 880px) calc(100vw - 52px), 828px" decoding="async"></div>' +
        '<figcaption aria-live="polite"></figcaption>' +
        '<button type="button" data-step="-1" aria-label="Previous">' + wheelz.icon('arrow-left') + '</button>' +
        '<button type="button" data-step="1" aria-label="Next">' + wheelz.icon('arrow-right') + '</button>' +
      '</figure>');
    panel.classList.add('gallery-dialog');
    const title = one('h2', panel);
    const actions = one('.dialog-actions', panel);
    const close = one('[data-close]', actions);
    const header = document.createElement('header');
    header.className = 'gallery-header';
    title.before(header);
    header.append(title, close);
    actions.remove();
    close.focus({ preventScroll: true });

    const image = one('img', panel);
    const caption = one('figcaption', panel);
    let index = initial;
    function render() {
      const [src, alt] = gallery[index];
      wheelzImages.setSource(image, src);
      image.alt = alt;
      caption.textContent = (index + 1) + ' / ' + gallery.length + ' · ' + alt;
    }
    function move(step) {
      index = (index + step + gallery.length) % gallery.length;
      render();
    }
    all('[data-step]', panel).forEach(control => control.addEventListener('click', () => move(Number(control.dataset.step))));
    panel.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    render();
  }
  set('20:107', 'All ' + gallery.length + ' photos');
  button(node('20:100'), () => showGallery(2), 'View vehicle photos');
  button(node('20:99'), () => showGallery(1), gallery[1][1]);
  button(node('20:91'), () => showGallery(0), 'Open main vehicle photo');
  const heart = node('20:88')?.parentElement;
  if (heart) {
    const toggle = button(heart, () => toggle.setAttribute('aria-pressed', String(wheelzStore.toggleCar(car.id))), 'Save ' + car.name);
    toggle.dataset.savedCar = car.id;
    toggle.setAttribute('aria-pressed', String(wheelzStore.savedCars().includes(car.id)));
  }
  const share = node('20:85')?.parentElement;
  if (share) button(share, () => {
    const panel = dialog('Share this car', '<label>Vehicle link<input readonly></label>');
    const input = one('input', panel);
    input.value = location.href;
    input.select();
  }, 'Share ' + car.name);
  all('[data-name=CarCard]').forEach((card, index) => wireCarCard(card, fleet.filter(other => other !== car)[index], dates, true));
});
