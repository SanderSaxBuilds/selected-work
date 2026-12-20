/* The picture also serves as the fallback when playback is unavailable. */
(() => {
  const print = document.querySelector('.opening .print');
  if (!print) return;
  const video = print.querySelector('video');
  const wide = matchMedia('(min-width: 800px), (min-width: 640px) and (orientation: landscape)');
  const still = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const connection = navigator.connection;
  let scrolling = 0, generation = 0;
  let pageActive = true, started = false, failed = false;
  let visible = inView();

  function inView() {
    const r = print.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  }
  function allowed() {
    return pageActive && visible && !scrolling && !document.hidden &&
      !still.matches && !connection?.saveData && !failed;
  }
  function stop() {
    generation++;
    started = false;
    video.pause();
  }
  function fallback() {
    failed = true;
    video.classList.remove('ready');
    stop();
  }
  function update() {
    if (!allowed()) {
      if (started || !video.paused) stop();
      return;
    }
    if (started || !video.paused) return;
    if (!video.hasAttribute('src')) {
      video.muted = true;
      video.src = wide.matches ? 'wide.mp4' : 'portrait.mp4';
    }
    started = true;
    const id = ++generation;
    video.play().then(() => {
      if (generation === id) started = false;
    }).catch(() => {
      if (generation === id) fallback();
    });
  }
  function reset() {
    stop();
    failed = false;
    video.classList.remove('ready');
    video.removeAttribute('src');
    video.load();
    visible = inView();
    update();
  }
  function onScroll() {
    clearTimeout(scrolling);
    scrolling = setTimeout(() => {
      scrolling = 0;
      visible = inView();
      update();
    }, 240);
    update();
  }
  video.addEventListener('playing', () => {
    if (!allowed()) stop();
    else if (!video.paused) video.classList.add('ready');
  });
  video.addEventListener('error', () => {
    if (video.hasAttribute('src')) fallback();
  });
  wide.addEventListener('change', reset);
  still.addEventListener('change', reset);
  connection?.addEventListener?.('change', reset);
  document.addEventListener('visibilitychange', update);
  for (const event of ['wheel', 'touchmove', 'scroll']) {
    addEventListener(event, onScroll, {passive: true});
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(print);
  }
  addEventListener('pagehide', () => { pageActive = false; update(); });
  addEventListener('pageshow', () => { pageActive = true; visible = inView(); update(); });
  update();
})();
