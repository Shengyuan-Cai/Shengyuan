/**
 * Visitor map: pointing at a dot, or tapping it, shows its country and visits at once.
 * The nearest dot counts, because neighbouring countries nearly touch at this size.
 */
(function () {
  const map = document.querySelector('.visitors-map');
  if (!map) return;

  const REACH = {mouse: 12, touch: 24}; // px around the pointer
  const label = map.querySelector('.visitors-label');
  const dots = [...map.querySelectorAll('circle')];
  let active = null;

  function show(dot) {
    if (dot === active) return;
    if (active) active.classList.remove('active');
    active = dot;
    label.hidden = !dot;
    if (!dot) return;
    dot.classList.add('active');
    dot.parentNode.append(dot); // on top of its neighbours
    label.textContent = dot.dataset.label;
    const box = map.getBoundingClientRect();
    const {left, top, width} = dot.getBoundingClientRect();
    const half = label.offsetWidth / 2;
    const x = left + width / 2 - box.left;
    label.style.left = `${Math.min(box.width - half, Math.max(half, x))}px`; // inside the card
    label.style.top = `${top - box.top}px`;
  }

  function point(e) {
    let nearest = null;
    let least = REACH[e.pointerType] || REACH.touch;
    for (const dot of dots) {
      const {left, top, width, height} = dot.getBoundingClientRect();
      const distance = Math.hypot(left + width / 2 - e.clientX, top + height / 2 - e.clientY);
      if (distance < least) [nearest, least] = [dot, distance];
    }
    show(nearest);
  }

  map.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && point(e));
  map.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && show(null));
  document.addEventListener('click', (e) => (map.contains(e.target) ? point(e) : show(null)));
})();
