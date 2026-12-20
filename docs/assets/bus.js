/* FUKUNYAN — #bus 近郊バス時刻表 route filter (ko / ja / en)
 * Chips carry data-bus-filter="all|yufuin|…" and cards carry data-bus="yufuin|…".
 * No dependencies; safe if the section is absent. */
(function () {
  'use strict';
  var chips = Array.prototype.slice.call(document.querySelectorAll('[data-bus-filter]'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-bus]'));
  if (!chips.length || !cards.length) return;

  function apply(id) {
    chips.forEach(function (btn) {
      var on = btn.getAttribute('data-bus-filter') === id;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    cards.forEach(function (card) {
      card.hidden = !(id === 'all' || card.getAttribute('data-bus') === id);
    });
  }

  chips.forEach(function (btn) {
    btn.addEventListener('click', function () {
      apply(btn.getAttribute('data-bus-filter'));
    });
  });
})();
