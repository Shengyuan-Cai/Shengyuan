/**
 * Gallery: the strip of photos rolls slowly and without end.
 * It rests under the mouse, and can be swiped, scrolled or dragged by hand.
 */
(function () {
  const strip = document.querySelector('.rolling');
  const first = strip && strip.querySelector('.rolling-set');
  if (!first || !first.children.length) return;

  const SPEED = 32; // pixels per second
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let span = 0; // width of one set, after which the strip repeats
  let position = 0;
  let last = 0;
  let frame = 0;
  let visible = false;
  let hovered = false;
  let touchedUntil = 0;
  let drag = null;
  let dragged = false;

  // Copies of the set fill the strip, so that the end is never seen
  function fill() {
    span = first.getBoundingClientRect().width;
    if (!span) return;
    const sets = 1 + Math.ceil(strip.clientWidth / span);
    while (strip.children.length > sets) strip.lastElementChild.remove();
    while (strip.children.length < sets) {
      const copy = first.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      [...copy.querySelectorAll('a')].forEach((a, i) => {
        a.removeAttribute('data-fancybox'); // the photo is only once in the large view
        a.tabIndex = -1;
        a.dataset.copyOf = i;
      });
      strip.append(copy);
    }
  }

  function loop(now) {
    const dt = Math.max(0, Math.min(now - last, 250)) / 1000;
    last = now;
    if (Math.abs(strip.scrollLeft - position) > 2) position = strip.scrollLeft; // moved by hand
    const resting = hovered || drag || now < touchedUntil || strip.querySelector(':focus-visible') || document.querySelector('.fancybox__container, .fancybox-container');
    if (!resting) {
      position = (position + SPEED * dt) % span;
      strip.scrollLeft = position;
    }
    frame = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || reducedMotion.matches || !span) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }

  strip.addEventListener('pointerenter', (e) => (hovered = e.pointerType === 'mouse'));
  strip.addEventListener('pointerleave', () => (hovered = false));
  ['touchstart', 'touchmove', 'touchend', 'wheel'].forEach((name) =>
    strip.addEventListener(name, () => (touchedUntil = performance.now() + 2500), {passive: true}),
  );

  // Drag with the mouse; touch screens scroll the strip themselves
  strip.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (e.pointerType === 'mouse' && e.button === 0) drag = {x: e.clientX, from: strip.scrollLeft};
  });
  strip.addEventListener('dragstart', (e) => e.preventDefault()); // else the browser drags the link
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const moved = e.clientX - drag.x;
    if (Math.abs(moved) > 5) dragged = true;
    if (dragged) strip.scrollLeft = (((drag.from - moved) % span) + span) % span;
  });
  ['pointerup', 'pointercancel'].forEach((name) => window.addEventListener(name, () => (drag = null)));
  strip.addEventListener(
    'click',
    (e) => {
      const link = e.target.closest('a');
      if (!link) return;
      if (dragged || link.dataset.copyOf) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (!dragged && link.dataset.copyOf) first.querySelectorAll('a')[link.dataset.copyOf].click();
    },
    true,
  );

  new ResizeObserver(() => {
    fill();
    start();
  }).observe(strip);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  }).observe(strip);
  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener('change', start);
})();
