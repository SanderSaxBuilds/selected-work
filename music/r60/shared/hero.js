/* The first frame of each film is the picture itself, so the page never waits for it. */
(() => {
  const print = document.querySelector('.opening .print');
  if (!print) return;
  const video = print.querySelector('video');
  const wide = matchMedia('(min-width: 800px), (min-width: 640px) and (orientation: landscape)');
  const still = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  let timer = 0, visible = true, active = true, failed = false, lastY = scrollY;

  const allowed = () => active && visible && !timer && !document.hidden && !failed &&
    !still.matches && !navigator.connection?.saveData;
  function update() {
    if (!allowed()) { if (!video.paused) video.pause(); return; }
    if (!video.hasAttribute('src')) {
      video.muted = true;
      video.preload = 'auto';
      video.src = wide.matches ? 'wide.mp4?v=68' : 'portrait.mp4?v=68';
    }
    if (video.paused) video.play().catch(e => { if (e.name === 'NotAllowedError') failed = true; });
  }
  function reset() {
    failed = false;
    video.classList.remove('ready');
    video.removeAttribute('src');
    video.load();
    update();
  }
  /* Hold the picture only while the page really moves. */
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - lastY) < 2) return;
    lastY = scrollY;
    clearTimeout(timer);
    timer = setTimeout(() => { timer = 0; update(); }, 150);
    update();
  }, {passive: true});
  video.addEventListener('playing', () => video.classList.add('ready'));
  video.addEventListener('error', () => {
    if (video.hasAttribute('src')) { failed = true; video.classList.remove('ready'); }
  });
  /* A tap wakes the film on phones that block it at first, for example in low power mode. */
  addEventListener('pointerup', () => { if (failed && !video.error) { failed = false; update(); } }, {passive: true});
  wide.addEventListener('change', reset);
  still.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(print);
  addEventListener('pagehide', () => { active = false; update(); });
  addEventListener('pageshow', () => { active = true; update(); });
  update();
})();
