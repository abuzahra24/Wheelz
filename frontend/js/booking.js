'use strict';

wheelzReady.then(() => {
  const { node, one, all, set, link, button, anchor, dialog, dateLabel, money, escape, params, read, save } = wheelz;
  const extras = {
    driver: { name: 'Driver', price: 900, perDay: true },
    seat: { name: 'Child seat', price: 75, perDay: true },
    mileage: { name: 'Extra 100 km pack', price: 300, perDay: false },
    protection: { name: 'Full protection', price: 250, perDay: true }
  };
  const pickups = { 'sidi-gaber': 'Sidi Gaber Station · Gate 2', 'borg-el-arab': 'Borg El Arab Airport',
    'san-stefano': 'San Stefano', host: 'Deliver to my address' };
  const pickupFees = { 'sidi-gaber': 0, 'borg-el-arab': 150, 'san-stefano': 0, host: 250 };
  const totals = (car, booking) => {
    const days = billedDays(booking.start, booking.end);
    const base = days * car.rate;
    const fee = pickupFees[booking.pickup] || 0;
    const extraRows = Object.entries(booking.extras).filter(([, count]) => count > 0).map(([id, count]) => {
      const extra = extras[id];
      return { id, count, name: extra.name, price: extra.price, units: count * (extra.perDay ? days : 1) };
    });
    const trip = base + fee + extraRows.reduce((sum, extra) => sum + extra.price * extra.units, 0);
    return { days, base, fee, extraRows, trip, deposit: car.deposit, due: trip + car.deposit,
      mileage: days * car.km + (booking.extras.mileage || 0) * 100 };
  };
  // Voucher codes follow the design: WZ-<day><month>-<car initials>, e.g. WZ-1812-CC.
  const voucherCode = (car, start) => {
    const date = new Date(start);
    const stamp = String(date.getDate()).padStart(2, '0') + String(date.getMonth() + 1).padStart(2, '0');
    const initials = car.name.split(/\s+/).map(word => word[0]).join('').slice(0, 2).toUpperCase();
    const base = 'WZ-' + stamp + '-' + initials;
    const taken = new Set(read('rentals', []).map(row => row.voucher));
    let code = base;
    for (let n = 2; taken.has(code); n++) code = base + n;
    return code;
  };
  const extraText = row => row.name + ' · ' + row.units + ' × ' + money(row.price);

  function plan() {
    const route = wheelz.trip();
    const prior = params.has('edit') ? read('draft', null) : null;
    const car = findCar(params.get('id') || prior?.carId);
    const booking = prior || { ...route, carId: car.id, extras: { driver: 0, seat: 1, mileage: 0, protection: 0 } };
    if (!prior && !params.has('pickup')) booking.pickup = car.point;
    const id = n => node('21:' + n);
    const put = (n, value) => set('21:' + n, value);
    const form = document.createElement('form');
    form.id = 'rental-form';
    const driverSection = id(315);
    driverSection.before(form);
    form.append(driverSection);
    const review = id(392);
    review.type = 'submit';
    review.setAttribute('form', form.id);

    function field(labelNode, valueNode, options) {
      const labelElement = id(labelNode);
      const label = document.createElement('label');
      for (const attr of labelElement.attributes) label.setAttribute(attr.name, attr.value);
      label.htmlFor = 'driver-' + options.name;
      label.textContent = labelElement.textContent;
      labelElement.replaceWith(label);
      const current = id(valueNode);
      const input = document.createElement(options.tag || 'input');
      for (const attr of current.attributes) input.setAttribute(attr.name, attr.value);
      input.classList.add('wheelz-input');
      const { tag, value, ...attributes } = options;
      for (const [key, value] of Object.entries(attributes)) input.setAttribute(key, value);
      input.id = label.htmlFor;
      if (tag === 'select') {
        for (let year = 0; year <= 10; year++) {
          const option = document.createElement('option');
          option.value = year;
          option.textContent = year === 10 ? '10+ years' : year + ' ' + (year === 1 ? 'year' : 'years');
          input.append(option);
        }
      }
      if (value !== undefined) input.value = value;
      current.replaceWith(input);
      return input;
    }
    const name = field(322, 324, { name: 'name', required: '', autocomplete: 'name', value: prior?.driverName || 'Karim Mostafa' });
    const mobile = field(328, 330, { name: 'mobile', required: '', type: 'tel', inputmode: 'tel', autocomplete: 'tel', value: prior?.mobile || '010 1234 56', 'aria-describedby': 'wheelz-mobile-help' });
    id(334).id = 'wheelz-mobile-help';
    const age = field(337, 339, { name: 'age', required: '', type: 'text', inputmode: 'numeric', pattern: '[0-9]{2,3}', value: prior?.age || '29' });
    const licence = field(343, 345, { name: 'licence', required: '', tag: 'select', value: prior?.licence || '3' });
    const arrival = field(349, 351, { name: 'arrival', placeholder: 'e.g. Train 905 from Cairo', value: prior?.arrival || '' });
    const extraHeading = { driver: id(270), mileage: id(301), protection: id(313) };
    const timeControls = {};
    let dateChanged = false;
    const pickupControls = {};
    const pickLabel = (value, prefix) => prefix + ' · ' + dateLabel(value).split(' · ')[0].toUpperCase();
    const inputDate = value => /^\d{4}-\d{2}-\d{2}T\d\d:\d\d$/.test(value);

    function refresh() {
      const sum = totals(car, booking);
      put(364, dateLabel(booking.start));
      put(367, dateLabel(booking.end));
      put(204, pickLabel(booking.start, 'PICKUP'));
      put(214, pickLabel(booking.end, 'RETURN'));
      put(370, sum.days + ' days × ' + money(car.rate));
      put(371, money(sum.base));
      const extraNotes = sum.extraRows.map(extraText);
      put(373, extraNotes.length ? extraNotes.join(' · ') : 'Extras');
      put(374, money(sum.extraRows.reduce((n, row) => n + row.units * row.price, 0)));
      put(376, booking.pickup === 'sidi-gaber' ? 'Pickup at Sidi Gaber' : pickups[booking.pickup]);
      put(377, sum.fee ? money(sum.fee) : 'Free');
      put(380, sum.mileage + ' km');
      put(383, money(sum.trip));
      put(386, money(sum.deposit));
      put(390, money(sum.deposit) + ' returns after drop-off');
      put(391, money(sum.due));
      put(287, booking.extras.seat);
      for (const control of Object.values(timeControls)) {
        const selected = booking[control.key].slice(11) === control.time;
        control.element.classList.toggle('is-selected', selected);
        control.element.classList.toggle('filter-unselected', !selected);
        control.element.setAttribute('aria-pressed', String(selected));
      }
      for (const [point, element] of Object.entries(pickupControls)) {
        element.setAttribute('aria-pressed', String(booking.pickup === point));
        element.classList.toggle('pickup-is-active', booking.pickup === point);
        element.classList.toggle('pickup-is-inactive', booking.pickup !== point);
      }
      Object.entries(extraHeading).forEach(([key, element]) => {
        if (!element) return;
        element.setAttribute('aria-checked', String(booking.extras[key] > 0));
        element.classList.toggle('extra-switch-on', booking.extras[key] > 0);
      });
      id(272).classList.toggle('pickup-is-inactive', !booking.extras.seat);
      if (dateChanged) put(227, sum.days ? sum.days + ' billed ' + (sum.days === 1 ? 'day' : 'days') + ' · ' + sum.mileage + ' km included. A 59-minute grace period applies.' : 'Choose a return later than your pickup.');
    }
    function editDates() {
      dialog('Edit rental dates',
        '<label>Pickup<input required type="datetime-local" name="start" value="' + escape(booking.start) + '"></label>' +
        '<label>Return<input required type="datetime-local" name="end" value="' + escape(booking.end) + '"></label>',
        (data, dialogForm) => {
          const start = String(data.get('start'));
          const end = String(data.get('end'));
          if (!billedDays(start, end)) {
            const input = dialogForm.elements.end;
            input.setCustomValidity('Return must be later than pickup.');
            input.addEventListener('input', () => input.setCustomValidity(''), { once: true });
            input.reportValidity();
            return false;
          }
          booking.start = start;
          booking.end = end;
          dateChanged = true;
          nextDate = 'start';
          calendarMonth = new Date(start);
          drawCalendar();
          refresh();
        });
    }
    button(id(95), editDates);
    for (const [key, ids] of [['start', [207, 209, 211, 213]], ['end', [217, 219, 221, 223]]]) {
      for (const textId of ids) {
        const timeLabel = id(textId);
        const time = timeLabel.textContent.trim();
        const element = button(timeLabel.parentElement, () => {
          booking[key] = booking[key].slice(0, 10) + 'T' + time;
          dateChanged = true;
          refresh();
        }, (key === 'start' ? 'Pickup at ' : 'Return at ') + time);
        element.setAttribute('aria-pressed', String(booking[key].slice(11) === time));
        timeControls[textId] = { time, element, key };
      }
    }

    const calendarRows = [122, 136, 151, 166, 181].map(id).filter(Boolean);
    const calendar = calendarRows[0].parentElement;
    const allCalendarRows = all(':scope > div', calendar).slice(2, 7);
    let calendarMonth = new Date(booking.start);
    let nextDate = 'start';
    let dynamicCalendar;
    const isoDay = day => [calendarMonth.getFullYear(), String(calendarMonth.getMonth() + 1).padStart(2, '0'),
      String(day).padStart(2, '0')].join('-');
    function chooseDay(day) {
      const value = isoDay(day) + 'T' + booking[nextDate].slice(11);
      if (nextDate === 'start') {
        booking.start = value;
        if (!billedDays(booking.start, booking.end)) booking.end = isoDay(day) + 'T23:00';
        nextDate = 'end';
      } else if (new Date(value) > new Date(booking.start)) {
        booking.end = value;
        nextDate = 'start';
      }
      dateChanged = true;
      drawCalendar();
      refresh();
    }
    function drawCalendar() {
      if (!dynamicCalendar) {
        dynamicCalendar = document.createElement('div');
        dynamicCalendar.className = 'booking-calendar-grid';
        allCalendarRows[0].before(dynamicCalendar);
        allCalendarRows.forEach(row => { row.hidden = true; });
      }
      dynamicCalendar.replaceChildren();
      put(103, calendarMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }));
      const first = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
      const offset = (first.getDay() + 6) % 7;
      const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      for (let i = 0; i < offset; i++) dynamicCalendar.append(document.createElement('span'));
      for (let day = 1; day <= days; day++) {
        const element = document.createElement('button');
        element.type = 'button';
        element.textContent = day;
        element.setAttribute('aria-label', (nextDate === 'start' ? 'Pickup ' : 'Return ') + isoDay(day));
        if ([booking.start.slice(0, 10), booking.end.slice(0, 10)].includes(isoDay(day))) element.className = 'is-selected';
        element.addEventListener('click', () => chooseDay(day));
        dynamicCalendar.append(element);
      }
    }
    function month(offset) {
      calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + offset, 1);
      drawCalendar();
    }
    button(id(100), () => month(-1), 'Previous month');
    button(id(105)?.parentElement, () => month(1), 'Next month');
    allCalendarRows.flatMap(row => all('p', row)).forEach(text => {
      const number = Number(text.textContent);
      if (number >= 1 && number <= 31) button(text.parentElement, () => chooseDay(number), 'Select December ' + number);
    });

    const points = [['sidi-gaber', 230], ['borg-el-arab', 238], ['host', 245]];
    for (const [point, fieldId] of points) {
      const pickup = button(id(fieldId), () => { booking.pickup = point; refresh(); }, pickups[point]);
      pickup.setAttribute('aria-pressed', String(booking.pickup === point));
      pickupControls[point] = pickup;
    }
    for (const [key, element] of Object.entries(extraHeading)) {
      if (!element) continue;
      button(element, () => { booking.extras[key] = booking.extras[key] ? 0 : 1; refresh(); }, extras[key].name);
      const toggle = id(Number(element.dataset.nodeId.split(':').at(-1)));
      toggle.setAttribute('role', 'switch');
      toggle.setAttribute('aria-checked', String(booking.extras[key] > 0));
      extraHeading[key] = toggle;
    }
    button(id(284), () => { booking.extras.seat = Math.max(0, booking.extras.seat - 1); refresh(); }, 'Remove a child seat');
    button(id(288), () => { booking.extras.seat = Math.min(3, booking.extras.seat + 1); refresh(); }, 'Add a child seat');
    const uploads = [['29:288', 'Driving licence', '29:284'], ['29:278', 'ID or passport', '29:266'], ['29:290', 'Driving licence', '29:284']];
    for (const [trigger, title, description] of uploads) {
      const element = node(trigger);
      if (!element) continue;
      button(element, () => dialog(title,
        '<label>Choose a demo file<input required type="file" name="document" accept=".jpg,.jpeg,.png,.pdf"></label>',
        (data, uploadForm) => {
          const file = data.get('document');
          if (!file || file.size > 10 * 1024 * 1024 || !/\.(jpe?g|png|pdf)$/i.test(file.name)) {
            const input = uploadForm.elements.document;
            input.setCustomValidity('Choose a JPG, PNG or PDF up to 10 MB.');
            input.addEventListener('change', () => input.setCustomValidity(''), { once: true });
            input.reportValidity();
            return false;
          }
          set(description, file.name);
        }, 'Use file'), title);
    }
    const photo = one('img', id(357));
    if (true) {
      wheelzImages.setSource(photo, carPhoto(car));
      photo.alt = car.name;
      put(359, car.name);
      put(360, (car.provider + ' · ' + wheelz.points[car.point]).toUpperCase());
      put(319, 'Checked against ' + car.provider + '’s rules: age 23+, licence held ' + car.licence + ' year(s)+.');
    }
    for (const input of [name, mobile, age, licence]) {
      input.addEventListener('input', () => input.setCustomValidity(''));
    }
    mobile.addEventListener('input', () => {
      mobile.closest('[data-name=Frame]').classList.toggle('input-is-valid', /^01[0125]\d{8}$/.test(mobile.value.replace(/[\s-]/g, '')));
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      dialog('Portfolio demo only', '<p>This booking form is for interface demonstration only. No booking or personal information will be saved or sent. Please do not enter real personal, identity, or payment details.</p>');
      return;
      const phone = mobile.value.replace(/[\s-]/g, '');
      name.setCustomValidity(name.value.trim().length < 2 ? 'Enter your full name.' : '');
      mobile.setCustomValidity(/^01[0125]\d{8}$/.test(phone) ? '' : 'Enter an 11-digit Egyptian mobile number.');
      age.setCustomValidity(Number(age.value) >= 23 ? '' : 'The main driver must be at least 23.');
      licence.setCustomValidity(Number(licence.value) >= car.licence ? '' : 'This car requires a licence held for at least ' + car.licence + ' year(s).');
      if (!form.reportValidity()) return;
      if (!inputDate(booking.start) || !inputDate(booking.end) || !billedDays(booking.start, booking.end)) {
        editDates();
        return;
      }
      const draft = { ...booking, driverName: name.value.trim(), mobile: phone, age: Number(age.value),
        licence: Number(licence.value), arrival: arrival.value.trim(),
        voucher: prior?.voucher || voucherCode(car, booking.start) };
      if (save('draft', draft)) location.href = link('summary', { draft: 1 });
      else dialog('Booking could not be saved', '<p>Enable local storage in this browser and try again.</p>');
    });
    if (prior || params.has('start') || params.has('end') || true) refresh();
  }

  function summary() {
    const saved = wheelzStore.visibleRentals();
    const requested = params.get('voucher');
    const draft = requested ? null : read('draft', null);
    const booking = requested ? saved.find(row => row.voucher === requested) : draft;
    const print = node('22:288');
    const caption = 'I22:288;12:35';
    const confirmed = booking && saved.some(row => row.voucher === booking.voucher);
    if (booking) {
      const car = findCar(booking.carId);
      const sum = totals(car, booking);
      const data = {
        71: car.provider + ' confirms within 2 hours. Show this voucher at the handover desk.',
        89: booking.voucher, 172: car.name,
        173: (car.gearbox === 'automatic' ? 'Automatic' : 'Manual') + ' · ' + car.seats + ' seats · or similar',
        179: dateLabel(booking.start), 182: dateLabel(booking.end), 185: sum.days + ' days',
        189: pickups[booking.pickup], 192: booking.driverName, 195: sum.mileage + ' km included',
        202: sum.extraRows.map(extra => extra.name + ' × ' + extra.count).join(' · ') || '—',
        205: car.provider, 242: money(sum.deposit) + ' by card or cash — it comes back after return.',
        265: 'Daily fare · ' + sum.days + ' × ' + money(car.rate),
        266: money(sum.base), 268: sum.extraRows.filter(row => row.id !== 'driver').map(extraText).join(' · ') || 'Extras',
        269: money(sum.extraRows.filter(row => row.id !== 'driver').reduce((value, row) => value + row.units * row.price, 0)),
        272: money(sum.fee), 275: sum.extraRows.some(row => row.id === 'driver') ? money(sum.days * extras.driver.price) : '—',
        278: money(sum.trip), 282: money(sum.deposit), 286: money(sum.due)
      };
      Object.entries(data).forEach(([id, text]) => set('22:' + id, text));
      const carPhotoBlock = all('img', node('22:30')).find(image => image.getAttribute('src')?.includes('/img/'));
      if (carPhotoBlock && true) wheelzImages.setSource(carPhotoBlock, carPhoto(car));
      if (draft && !confirmed) {
        set(caption, 'Confirm request');
        node('22:67').firstElementChild.textContent = 'Review your request';
        node('22:67').lastElementChild.textContent = dateLabel(booking.start);
        set('22:71', 'Check your dates, pickup and price before sending your request.');
        set('22:150', 'Ready to confirm');
      } else if (booking.status === 'cancelled') {
        set('22:150', 'Cancelled');
        node('22:67').firstElementChild.textContent = 'Request cancelled';
      } else {
        node('22:67').lastElementChild.textContent = dateLabel(booking.start);
      }
    }
    button(print, () => {
      if (!draft || read('rentals', []).some(row => row.voucher === draft.voucher)) {
        window.print();
        return;
      }
      dialog('Portfolio demo only',
        '<p>This is a visual booking-flow prototype. No booking will be submitted or stored. Please do not enter real personal, identity, or payment information.</p>');
    });

    button(node('22:293'), () => {
      const event = booking || { voucher: 'WZ-1812-CC', start: wheelz.defaults.start, end: wheelz.defaults.end };
      const format = value => value.replaceAll('-', '').replace(':', '') + '00';
      const calendar = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wheelz//Rental//EN', 'BEGIN:VEVENT',
        'UID:' + event.voucher + '@wheelz.local', 'DTSTART:' + format(event.start), 'DTEND:' + format(event.end),
        'SUMMARY:Wheelz rental', 'DESCRIPTION:Voucher ' + event.voucher, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
      const local = URL.createObjectURL(new Blob([calendar], { type: 'text/calendar' }));
      const download = document.createElement('a');
      download.href = local;
      download.download = 'wheelz-' + event.voucher + '.ics';
      download.click();
      setTimeout(() => URL.revokeObjectURL(local), 1000);
      window.wheelzToast?.('Added to calendar · ' + download.download, 'success');
    });
    // Voucher code: click to copy.
    const code = node('22:89');
    if (code) {
      code.title = 'Copy voucher code';
      code.setAttribute('role', 'button');
      code.tabIndex = 0;
      code.classList.add('copyable');
      const copy = async () => {
        const value = code.textContent.trim();
        try {
          await navigator.clipboard.writeText(value);
          window.wheelzToast?.('Voucher code ' + value + ' copied', 'success');
        } catch {
          const range = document.createRange();
          range.selectNodeContents(code);
          const selection = getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          window.wheelzToast?.('Voucher code selected. Copy it from the page.');
        }
      };
      code.addEventListener('click', copy);
      code.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); copy(); } });
    }
    button(node('22:295'), () => dialog('Cancel this request?',
      '<p>The voucher will appear under Cancelled in My Rentals.</p>', async () => {
        if (booking && confirmed) {
          // Persist the cancellation in MongoDB so it survives a reload / server restart.
          try {
            const res = await fetch(API_BASE + '/bookings/' + encodeURIComponent(booking.voucher) + '/cancel', { method: 'PATCH' });
            if (!res.ok && res.status !== 404) throw new Error((await res.json()).error || 'Cancel failed');
          } catch (err) {
            dialog('Booking could not be cancelled', '<p>' + escape(err.message) + '</p>');
            return;
          }
        }
        if (booking) {
          const allRentals = read('rentals', []);
          const cancelled = { ...booking, ...totals(findCar(booking.carId), booking), status: 'cancelled', accountEmail: booking.accountEmail || wheelzStore.user()?.email };
          save('rentals', [...allRentals.filter(row => row.voucher !== booking.voucher), cancelled]);
          if (draft?.voucher === booking.voucher) save('draft', null);
        }
        location.href = link('rentals', { tab: 'cancelled' });
      }, 'Cancel request'));
    if (draft && !confirmed) {
      const edit = node('22:295').cloneNode(false);
      edit.removeAttribute('data-node-id');
      edit.textContent = 'Edit rental';
      edit.classList.add('summary-edit');
      node('22:295').before(edit);
      anchor(edit, link('plan', { edit: 1, id: draft.carId }));
    }
  }

  if (document.body.dataset.page === 'plan') plan();
  else summary();
});
