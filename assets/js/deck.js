/* Pitch deck: arrow keys and two buttons over an ordinary sideways scroller, so swiping works too. */
(function () {
  'use strict';
  var deck = document.querySelector('.deck'), n = deck.children.length, out = document.querySelector('.deck-nav output'), buttons = document.querySelectorAll('[data-go]');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function now() { return Math.round(deck.scrollLeft / deck.clientWidth); }
  function go(i) { deck.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * deck.clientWidth, behavior: calm ? 'auto' : 'smooth' }); }
  function draw() { var i = now(); out.textContent = (i + 1) + ' of ' + n; buttons[0].disabled = i === 0; buttons[1].disabled = i === n - 1; }
  deck.addEventListener('scroll', draw, { passive: true });
  buttons.forEach(function (b) { b.addEventListener('click', function () { go(now() + Number(b.dataset.go)); }); });
  document.addEventListener('keydown', function (e) {
    if (e.target.closest('input,textarea')) return;
    var to = { ArrowRight: now() + 1, PageDown: now() + 1, ArrowLeft: now() - 1, PageUp: now() - 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); go(to); }
  });
  draw();
})();
