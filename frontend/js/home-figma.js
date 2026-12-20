'use strict';

// Landing page behaviour. Card data comes from the Express/MongoDB API (GET /api/vehicles) via data.js.
wheelzReady.then(() => {
  const root = document.documentElement;

  // ---- Category cards: counts and "from" prices loaded from the API ----
  const categories = [
    { key: 'city', name: 'City Cars', test: car => car.seats <= 5 && car.rate < 1700 },
    { key: 'family', name: 'Family Cars', test: car => car.seats >= 5 },
    { key: 'suv', name: 'SUVs', test: car => /suv|crossover/i.test(car.image) },
    { key: 'driver', name: 'With Driver', test: car => car.driver }
  ];
  const cards = document.querySelectorAll('[data-category-cards] .card');
  const money = value => 'EGP ' + Number(value).toLocaleString('en-US');
  categories.forEach((category, index) => {
    const card = cards[index];
    if (!card) return;
    const cars = fleet.filter(category.test);
    const label = card.querySelector('.card-label');
    label.textContent = cars.length + ' ' + category.name;
    if (cars.length) card.title = 'From ' + money(Math.min(...cars.map(car => car.rate))) + ' / day';
    card.setAttribute('aria-label', label.textContent + (card.title ? ', ' + card.title.toLowerCase() : ''));
  });
  document.querySelectorAll('[data-fleet-count]').forEach(el => { el.textContent = String(fleet.length); });

  // ---- FAQ accordion (one item open at a time, as in the design) ----
  const items = [...document.querySelectorAll('[data-faq] .faq-item')];
  function chevrons() {
    const dark = root.dataset.theme === 'dark';
    items.forEach(item => {
      item.querySelector('.chev').src = 'assets/figma/' + (item.classList.contains('is-open') ? 'chev-open' : 'chev') + (dark ? '-dark' : '') + '.svg';
    });
  }
  items.forEach((item, index) => {
    const button = item.querySelector('button');
    const answer = item.querySelector('p');
    answer.id = 'faq-answer-' + index;
    button.setAttribute('aria-controls', answer.id);
    button.setAttribute('aria-expanded', String(item.classList.contains('is-open')));
    button.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      items.forEach(other => {
        other.classList.toggle('is-open', other === item && open);
        other.querySelector('button').setAttribute('aria-expanded', String(other === item && open));
      });
      chevrons();
    });
  });
  chevrons();
  document.addEventListener('wheelz:theme', chevrons);

  // ---- Testimonial arrows swap the two cards ----
  const reviews = [...document.querySelectorAll('[data-reviews] .review')];
  const swap = () => reviews.forEach(review => {
    review.classList.toggle('review-1');
    review.classList.toggle('review-2');
  });
  document.querySelector('.arrow-prev').addEventListener('click', swap);
  document.querySelector('.arrow-next').addEventListener('click', swap);
});
