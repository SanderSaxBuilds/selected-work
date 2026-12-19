(() => {
  const ol = document.querySelector('.rows ol');
  const wins = new Map([...document.querySelectorAll('.win')].map(w => [w.dataset.slug, w]));
  const rows = new Map([...document.querySelectorAll('.rows a')].map(a => [a.dataset.slug, a]));
  const set = (slug, on) => {
    const w = wins.get(slug), r = rows.get(slug);
    if (w) w.classList.toggle('hl', on);
    if (r) r.classList.toggle('hl', on);
    if (ol) ol.classList.toggle('hl', on && !!r);
  };
  for (const el of [...wins.values(), ...rows.values()]) {
    const s = el.dataset.slug;
    el.addEventListener('mouseenter', () => set(s, true));
    el.addEventListener('mouseleave', () => set(s, false));
    el.addEventListener('focus', () => set(s, true));
    el.addEventListener('blur', () => set(s, false));
  }
})();
