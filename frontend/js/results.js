'use strict';

wheelzReady.then(() => {
  const { all, node, one, label, button, dialog, money, params } = wheelz;
  const places = Object.keys(pickupDetails);
  const locations = Object.fromEntries(Object.entries(pickupDetails).map(([key, value]) => [key, value.name]));
  const emptyDemo = params.get('empty') === '1';
  const bounds = { min: 0, max: 4000 };
  const initial = { ...bounds, seats: 0, doors: 0, gearbox: '', provider: '', driver: false, pickup: '', category: '' };
  const route = wheelz.trip();
  const state = { ...initial };
  state.pickup = places.includes(params.get('pickup')) ? params.get('pickup') : '';
  state.category = ['city','family','suv','driver'].includes(params.get('category')) ? params.get('category') : '';
  state.provider = ['agency', 'host'].includes(params.get('provider')) ? params.get('provider') : '';
  if (params.has('seats')) state.seats = Math.max(0, Math.min(8, Number(params.get('seats')) || 0));
  if (emptyDemo) Object.assign(state, { max:1200, seats:7, gearbox:'manual', pickup:'sidi-gaber' });
  let sort = 'featured';
  let mapMode = false;
  let showAll = false;
  const views = [one('[data-scene="default"]'), one('[data-scene="empty"]')];
  const [normal, empty] = views;
  const original = all('[data-name="CarCard"]', normal);
  const template = original[0].cloneNode(true);
  const rows = original.map(card => card.parentElement).filter((row, index, items) => items.indexOf(row) === index);
  const extra = document.createElement('div');
  extra.className = 'additional-results';
  rows.at(-1).after(extra);
  const promo = node('19:355');
  const alert = node('19:481');
  const more = button(node('19:498'), () => { showAll = true; render(); });
  const focusable = [];
  const categories = {
    city: car => car.seats <= 5 && car.rate < 1700,
    family: car => car.seats >= 5,
    suv: car => /suv|crossover/.test(car.image),
    driver: car => car.driver
  };

  function matches(car) {
    return car.rate >= state.min && car.rate <= state.max && car.seats >= state.seats
      && (!state.doors || car.doors === state.doors) && (!state.gearbox || car.gearbox === state.gearbox)
      && (!state.provider || car.type === state.provider) && (!state.driver || car.driver)
      && (!state.pickup || carPickupPoints(car).includes(state.pickup))
      && (!state.category || categories[state.category](car));
  }
  function update(key, value) {
    if (state[key] === value) return;
    state[key] = value;
    showAll = false;
    render();
  }
  function previewBudget(view, key, value) {
    state[key] = value;
    showAll = false;
    updateBudget(view);
  }
  function reset() {
    Object.assign(state, initial);
    sort = 'featured';
    showAll = false;
    const url = new URL(location.href);
    ['empty','pickup','seats','category','provider'].forEach(key => url.searchParams.delete(key));
    if (location.protocol !== 'file:') history.replaceState(null, '', url);
    render();
  }
  function pickupFor(car) {
    return state.pickup && carPickupPoints(car).includes(state.pickup) ? state.pickup : car.point;
  }
  function cardRoute(car) {
    return { start:route.start, end:route.end, returnTo:route.returnTo, pickup:pickupFor(car) };
  }
  const cards = new Map();
  fleet.forEach((car, index) => {
    const card = original[index] || template.cloneNode(true);
    wireCarCard(card, car, cardRoute(car), true);
    cards.set(car.id, card);
  });

  function setFilter(element, name, value, caption) {
    const control = button(element, () => {
      if (name === 'provider') {
        // Two checkboxes: both ticked = any provider; unticking one keeps the other.
        const other = value === 'agency' ? 'host' : 'agency';
        update(name, state.provider === '' ? other : '');
        return;
      }
      update(name, state[name] === value ? initial[name] : value);
    }, caption);
    if (control && name === 'provider') control.setAttribute('role', 'checkbox');
    if (control) focusable.push({ control, name, value });
    return control;
  }
  const sortNames = { featured:'Featured cars', low:'Lowest trip total', high:'Highest trip total', rating:'Highest rating' };
  function showSort() {
    dialog('Sort cars', '<label>Sort by<select name="sort">' +
      Object.entries(sortNames).map(([value, text]) => '<option ' + (value === sort ? 'selected ' : '') +
        'value="' + value + '">' + text + '</option>').join('') + '</select></label>', data => {
      sort = data.get('sort');
      render();
    });
  }
  function addMap(root, before) {
    const map = document.createElement('section');
    map.className = 'results-map';
    map.setAttribute('aria-label', 'Alexandria pickup map');
    map.hidden = true;
    map.innerHTML = '<div class="results-map-art"><span aria-hidden="true">Mediterranean Sea</span><span aria-hidden="true">Alexandria</span></div>' +
      '<div class="results-map-points"><h2>Pickup points</h2><p>Choose a point to filter the cars.</p><ul></ul></div>';
    const keys = places.slice(0, 3);
    for (const [index, key] of keys.entries()) {
      const li = document.createElement('li');
      const marker = document.createElement('button');
      marker.type = 'button';
      marker.dataset.point = key;
      marker.innerHTML = '<b>' + (index + 1) + '</b><span></span><small></small>';
      marker.querySelector('span').textContent = locations[key];
      marker.addEventListener('click', () => update('pickup', state.pickup === key ? '' : key));
      li.append(marker);
      map.querySelector('ul').append(li);
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'results-map-pin';
      pin.dataset.point = key;
      pin.setAttribute('aria-label', 'Filter by ' + locations[key]);
      pin.textContent = index + 1;
      pin.addEventListener('click', () => marker.click());
      map.firstElementChild.append(pin);
    }
    before.after(map);
    return map;
  }

  const settings = views.map((root, index) => {
    const isEmpty = index === 1;
    const prefix = isEmpty ? '23:' : '19:';
    const get = (standard, alternative) => node(prefix + (isEmpty ? alternative : standard), root);
    const sidebar = get(119,746);
    const header = get(70,701);
    const results = get(210,822);
    const mobileFilter = document.createElement('button');
    mobileFilter.type = 'button';
    mobileFilter.className = 'mobile-filter';
    mobileFilter.textContent = 'Filters';
    mobileFilter.setAttribute('aria-expanded', 'false');
    sidebar.id = 'filters-' + index;
    sidebar.classList.add('filter-panel');
    mobileFilter.setAttribute('aria-controls', sidebar.id);
    mobileFilter.addEventListener('click', () => {
      mobileFilter.setAttribute('aria-expanded', String(mobileFilter.getAttribute('aria-expanded') !== 'true'));
    });
    sidebar.before(mobileFilter);
    const description = get(244,856);
    description.setAttribute('aria-live', 'polite');
    const resetAll = button(get(225,837), reset);
    resetAll?.classList.add('clear-all');
    button(get(122,749), reset);
    button(get(205,821), () => results.scrollIntoView({
      block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    }));
    const seatIds = isEmpty ? [763,764,765,766,767] : [134,136,138,142,144];
    [2,4,5,7,8].forEach((value, i) => setFilter(get(seatIds[i],seatIds[i]), 'seats', value, value + ' or more seats'));
    for (const doors of [2,4,5]) setFilter(label(doors + ' doors', sidebar)?.parentElement, 'doors', doors, doors + ' doors');
    for (const [text, value] of [['Automatic','automatic'], ['Manual','manual']]) {
      setFilter(label(text, sidebar)?.parentElement, 'gearbox', value, text);
    }
    for (const [text, value] of [['Rental agency','agency'], ['Private host','host']]) {
      const item = label(text, sidebar)?.parentElement?.parentElement;
      setFilter(item, 'provider', value, text)?.classList.add('result-option');
    }
    setFilter(label('Driver available', sidebar)?.parentElement, 'driver', true, 'Driver available')?.classList.add('result-option');
    for (const key of places.slice(0, 3)) {
      const item = label(locations[key], sidebar)?.parentElement?.parentElement;
      setFilter(item, 'pickup', key, locations[key])?.classList.add('result-option');
    }

    const slider = get(123,752);
    slider.classList.add('budget-slider');
    slider.innerHTML = '<div class="budget-track"></div><input type="range" min="0" max="4000" step="25" aria-label="Minimum daily budget"><input type="range" min="0" max="4000" step="25" aria-label="Maximum daily budget">';
    const [minRange, maxRange] = slider.querySelectorAll('input');
    const budgetView = { slider, minRange, maxRange, minLabel: get(129,758), maxLabel: get(130,759) };
    minRange.addEventListener('input', () => previewBudget(budgetView, 'min', Math.min(+minRange.value, state.max)));
    maxRange.addEventListener('input', () => previewBudget(budgetView, 'max', Math.max(+maxRange.value, state.min)));
    minRange.addEventListener('change', render);
    maxRange.addEventListener('change', render);
    slider.addEventListener('click', event => {
      if (event.target === minRange || event.target === maxRange) return;
      const { left, width } = slider.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (event.clientX - left) / width));
      const step = Number(maxRange.step);
      const value = Math.round((bounds.min + ratio * (bounds.max - bounds.min)) / step) * step;
      const useMin = value <= state.min || (value < state.max && value - state.min < state.max - value);
      (useMin ? minRange : maxRange).focus({ preventScroll: true });
      update(useMin ? 'min' : 'max', value);
    });
    button(get(228,840).parentElement, showSort);
    const sortLabel = get(228,840);
    const gridButton = button(get(238,850).parentElement, () => { mapMode = false; render(); }, 'Grid');
    const mapButton = button(get(239,851), () => { mapMode = true; render(); }, 'Map');
    const map = addMap(root, description);
    const chipTemplate = get(214,826).parentElement;
    const chipClass = chipTemplate.className;
    const chipParent = chipTemplate.parentElement;
    for (const id of isEmpty ? [826,830,834] : [214,218,222]) get(id,id).parentElement.remove();
    chipParent.classList.add('result-chips');
    const availability = get(488,890);
    button(availability, () => dialog('Create a demo alert',
      '<label>Email<input name="email" required type="email" autocomplete="email"></label>', data => {
        wheelz.save('availabilityAlert', { email: data.get('email'), ...state });
        window.wheelzToast?.('Demo availability alert saved', 'success');
      }, 'Save alert'));
    if (isEmpty) {
      button(get(1060,1060), reset);
      button(get(1065,1065), () => {
        Object.assign(state, initial, { gearbox:'automatic', seats:7 });
        render();
      });
      all('[data-name=CarCard]', root).forEach((card, i) => fleet[i + 3] && wireCarCard(card, fleet[i + 3], cardRoute(fleet[i + 3]), true));
    }
    return { root, sidebar, mobileFilter, header, description, sortLabel, gridButton, mapButton, map, resetAll, chipParent,
      chipClass, chips: new Map(), markers: all('[data-point]', map), ...budgetView,
      showLabel:node(isEmpty ? 'I23:821;12:35' : 'I19:205;12:35', root) };
  });

  const days = billedDays(route.start, route.end);
  const firstDay = wheelz.dateLabel(route.start).split(' · ')[0];
  const lastDay = wheelz.dateLabel(route.end).split(' · ')[0];
  const dateRange = (firstDay.slice(-3) === lastDay.slice(-3) ? firstDay.slice(0, -4) : firstDay) + ' – ' + lastDay;
  const emptyContent = all('[data-name="empty-state"], [data-node-id="23:860"], [data-node-id="23:861"]', empty);
  const progress = node('19:495');
  const moreLabel = node('I19:498;12:43');
  const moreRow = more.closest('[data-name="Frame"]');
  const cardParents = [...rows, extra];
  let placementKey;
  function setText(element, value) {
    if (element.textContent !== value) element.textContent = value;
  }
  function setAria(element, attribute, value) {
    if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
  }

  function updateBudget({ slider, minRange, maxRange, minLabel, maxLabel }) {
    minRange.value = state.min;
    maxRange.value = state.max;
    slider.style.setProperty('--lower', state.min / bounds.max * 100 + '%');
    slider.style.setProperty('--upper', state.max / bounds.max * 100 + '%');
    setText(minLabel, money(state.min));
    setText(maxLabel, state.max < bounds.max ? money(state.max) + ' / day' : 'Any budget');
  }
  function render() {
    const visible = fleet.filter(matches);
    if (sort === 'low') visible.sort((a,b) => a.rate - b.rate);
    if (sort === 'high') visible.sort((a,b) => b.rate - a.rate);
    if (sort === 'rating') visible.sort((a,b) => b.rating - a.rating);
    const noMatch = !visible.length;
    const shown = showAll ? visible : visible.slice(0, 6);
    const activeElement = document.activeElement;
    const previousScene = activeElement?.closest('[data-scene]');
    const settingsItem = settings[Number(noMatch)];
    const chips = [
      ['gearbox', state.gearbox && (state.gearbox === 'manual' ? 'Manual' : 'Automatic')],
      ['seats', state.seats && state.seats + '+ seats'],
      ['max', state.max < bounds.max && 'Under ' + money(state.max)],
      ['min', state.min && 'From ' + money(state.min)],
      ['doors', state.doors && state.doors + ' doors'],
      ['provider', state.provider && (state.provider === 'agency' ? 'Rental agency' : 'Private host')],
      ['driver', state.driver && 'Driver available'], ['pickup', locations[state.pickup]],
      ['category', ({ city:'City cars', family:'Family cars', suv:'SUVs', driver:'With driver' })[state.category]]
    ].filter(([, text]) => Boolean(text));
    normal.hidden = noMatch;
    empty.hidden = !noMatch;

    for (const { control, name, value } of focusable) {
      if (!settingsItem.sidebar.contains(control)) continue;
      const selected = name === 'provider' ? (state.provider === '' || state.provider === value) : state[name] === value;
      setAria(control, name === 'provider' ? 'aria-checked' : 'aria-pressed', String(selected));
      control.classList.toggle('is-selected', selected && !control.classList.contains('result-option'));
      control.classList.toggle('filter-unselected', !selected && !control.classList.contains('result-option'));
    }
    {
      const { header, description, sortLabel, gridButton, mapButton, map, resetAll, chipParent, chipClass,
        markers, showLabel } = settingsItem;
      setText(header.firstElementChild, visible.length + (visible.length === 1 ? ' car' : ' cars') +
        (state.pickup ? ' near ' + locations[state.pickup] : ' in Alexandria'));
      setText(header.lastElementChild, dateRange + ' · ' + days + (days === 1 ? ' billed day' : ' billed days'));
      setText(description, noMatch ? '0 cars match · ' + chips.length + ' filters active' :
        'Showing ' + (mapMode ? visible.length : shown.length) + ' of ' + visible.length +
        ' cars · prices include VAT and the trip total for ' + days + (days === 1 ? ' billed day' : ' billed days'));
      setText(showLabel, 'Show ' + visible.length + (visible.length === 1 ? ' car' : ' cars'));
      setText(sortLabel, 'Sort: ' + sortNames[sort]);
      updateBudget(settingsItem);
      const activeChips = new Map(chips);
      for (const [key, chip] of settingsItem.chips) {
        if (activeChips.has(key)) continue;
        chip.remove();
        settingsItem.chips.delete(key);
      }
      let nextChip = resetAll;
      for (const [key, text] of chips.slice().reverse()) {
        let chip = settingsItem.chips.get(key);
        if (!chip) {
          chip = document.createElement('button');
          chip.type = 'button';
          chip.className = chipClass + ' active-filter-chip';
          chip.innerHTML = '<span></span><span aria-hidden="true">×</span>';
          chip.addEventListener('click', () => {
            update(key, initial[key]);
            if (!settingsItem.root.hidden) resetAll.focus();
          });
          settingsItem.chips.set(key, chip);
        }
        setAria(chip, 'aria-label', 'Remove ' + text + ' filter');
        setText(chip.firstElementChild, text);
        if (chip.nextElementSibling !== nextChip) chipParent.insertBefore(chip, nextChip);
        nextChip = chip;
      }
      setAria(gridButton, 'aria-pressed', String(!mapMode));
      gridButton.classList.toggle('is-selected', !mapMode);
      gridButton.classList.toggle('filter-unselected', mapMode);
      setAria(mapButton, 'aria-pressed', String(mapMode));
      mapButton.classList.toggle('is-selected', mapMode);
      map.hidden = !mapMode;
      if (mapMode) markers.forEach(marker => {
        if (marker.lastElementChild) setText(marker.lastElementChild, visible.filter(car => carPickupPoints(car).includes(marker.dataset.point)).length + ' available');
        setAria(marker, 'aria-pressed', String(marker.dataset.point === state.pickup));
      });
    }
    const filtered = chips.length > 0 || sort !== 'featured';
    const showPromo = !filtered && !mapMode && !showAll;
    promo.hidden = !showPromo;
    alert.hidden = !showPromo;
    rows[0].hidden = mapMode;
    rows[1].hidden = mapMode || shown.length <= 3;
    rows[2].hidden = mapMode || shown.length <= (showPromo ? 5 : 6);
    extra.hidden = mapMode || shown.length <= 6;
    more.hidden = mapMode || shown.length >= visible.length;
    moreRow.hidden = mapMode;
    setText(progress, shown.length + ' of ' + visible.length + ' cars shown');
    setText(moreLabel, 'Load ' + (visible.length - shown.length) + ' more cars');
    const nextPlacement = JSON.stringify([state.pickup, showPromo, shown.map(car => car.id)]);
    if (!noMatch && !mapMode && placementKey !== nextPlacement) {
      placementKey = nextPlacement;
      const placements = cardParents.map(() => []);
      shown.forEach((car, index) => {
        const card = cards.get(car.id);
        const row = index < 3 ? 0 : index < (showPromo ? 5 : 6) ? 1 : index === 5 && showPromo ? 2 : 3;
        const url = wheelz.link('vehicle', { ...cardRoute(car), id: car.id });
        for (const link of card.querySelectorAll('a[href^="vehicle.html"]')) {
          if (link.getAttribute('href') !== url) link.href = url;
        }
        placements[row].push(card);
      });
      const shownCards = new Set(placements.flat());
      for (const card of cards.values()) {
        if (!shownCards.has(card)) card.remove();
      }
      placements.forEach((row, index) => {
        const parent = cardParents[index];
        let nextCard = index === 2 ? alert : null;
        for (const card of row.slice().reverse()) {
          if (card.parentElement !== parent || card.nextElementSibling !== nextCard) parent.insertBefore(card, nextCard);
          nextCard = card;
        }
      });
    }
    for (const element of emptyContent) element.hidden = mapMode;
    if (previousScene?.hidden) {
      const wasOpen = previousScene.querySelector('.mobile-filter')?.getAttribute('aria-expanded') === 'true';
      if (wasOpen) settingsItem.mobileFilter.setAttribute('aria-expanded', 'true');
      const replacement = activeElement.type === 'range'
        ? settingsItem.slider.querySelector('[aria-label="' + activeElement.getAttribute('aria-label') + '"]')
        : null;
      if (replacement && replacement.getClientRects().length) replacement.focus({ preventScroll: true });
      else {
        settingsItem.header.tabIndex = -1;
        settingsItem.header.focus({ preventScroll: true });
      }
    }
  }
  document.addEventListener('wheelz:saved-cars', () => {
    const saved = wheelzStore.savedCars();
    all('[data-saved-car]').forEach(element => element.setAttribute('aria-pressed', String(saved.includes(element.dataset.savedCar))));
  });
  render();
});
