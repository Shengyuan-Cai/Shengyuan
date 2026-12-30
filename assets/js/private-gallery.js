/**
 * Private gallery: a lock icon opens a dialog that asks for the passphrase, decrypts
 * the photos in the browser and shows them as a strip that rolls slowly and without end.
 * The strip rests under the mouse, and can be swiped, scrolled or dragged by hand.
 * The encrypted file is made by scripts/lock-gallery.py.
 */
(function () {
  const dialog = document.querySelector('.private-dialog');
  if (!dialog) return;

  const ROUNDS = 600000; // same number in scripts/lock-gallery.py
  const form = dialog.querySelector('form');
  const input = dialog.querySelector('#private-passphrase');
  const message = dialog.querySelector('.private-message');
  const strip = dialog.querySelector('.rolling');

  document.querySelector('.private-open').addEventListener('click', () => dialog.showModal());
  dialog.querySelector('.private-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());

  // Format of `openssl enc -pbkdf2`: "Salted__", 8 bytes of salt, encrypted data
  async function unlock(passphrase) {
    const response = await fetch(dialog.dataset.file);
    if (!response.ok) throw new Error('download');
    const file = new Uint8Array(await response.arrayBuffer());
    const secret = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: file.slice(8, 16), iterations: ROUNDS}, secret, 384);
    const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-CBC', false, ['decrypt']);
    try {
      const data = await crypto.subtle.decrypt({name: 'AES-CBC', iv: bits.slice(32)}, key, file.slice(16));
      return JSON.parse(new TextDecoder().decode(data)).gallery;
    } catch (error) {
      throw new Error('passphrase');
    }
  }

  async function show(photos) {
    const set = document.createElement('ul');
    set.className = 'rolling-set';
    for (const {caption, jpeg} of photos) {
      const image = new Image();
      image.src = `data:image/jpeg;base64,${jpeg}`;
      image.alt = caption || 'Photo';
      image.draggable = false;
      await image.decode();
      const text = document.createElement('span');
      text.textContent = caption;
      const item = document.createElement('li');
      item.append(image, text);
      set.append(item);
    }
    form.hidden = true;
    strip.hidden = false;
    strip.append(set);
    roll(set);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    message.textContent = 'Opening…';
    try {
      const photos = await unlock(input.value.trim());
      input.value = '';
      await show(photos);
      message.textContent = '';
    } catch (error) {
      message.textContent = error.message === 'passphrase' ? 'That passphrase does not fit.' : 'The gallery could not be loaded.';
    }
    button.disabled = false;
  });

  function roll(first) {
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

    // Copies of the set fill the strip, so that the end is never seen
    function fill() {
      span = first.getBoundingClientRect().width;
      if (!span) return;
      const sets = 1 + Math.ceil(strip.clientWidth / span);
      while (strip.children.length > sets) strip.lastElementChild.remove();
      while (strip.children.length < sets) {
        const copy = first.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        strip.append(copy);
      }
    }

    function loop(now) {
      const dt = Math.max(0, Math.min(now - last, 250)) / 1000;
      last = now;
      if (Math.abs(strip.scrollLeft - position) > 2) position = strip.scrollLeft; // moved by hand
      const resting = hovered || drag || now < touchedUntil;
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
      if (e.pointerType === 'mouse' && e.button === 0) drag = {x: e.clientX, from: strip.scrollLeft};
    });
    strip.addEventListener('dragstart', (e) => e.preventDefault());
    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      strip.scrollLeft = (((drag.from + drag.x - e.clientX) % span) + span) % span;
    });
    ['pointerup', 'pointercancel'].forEach((name) => window.addEventListener(name, () => (drag = null)));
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
  }
})();
