/* Only attach the selected film when motion is allowed and the cover is in view.
   The first frame is a separate responsive image, including without JavaScript. */
(() => {
  const stage = document.querySelector('.hero');
  const video = stage.querySelector('video');
  const toggle = stage.querySelector('button');
  const wide = matchMedia('(min-aspect-ratio: 11/10)');
  const still = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const initial = stage.getBoundingClientRect();
  let inView = initial.top < innerHeight && initial.bottom > 0;
  let scrolling = 0;
  let stopped = !!navigator.connection?.saveData;
  let failed = false;
  let requested = false;
  let ticket = 0;

  function update() {
    toggle.hidden = still.matches || failed;
    toggle.classList.toggle('play', stopped);
    toggle.setAttribute('aria-label', stopped ? 'Play motion' : 'Pause motion');
    if (stopped || scrolling || !inView || document.hidden || toggle.hidden) {
      if (requested || !video.paused) {
        ++ticket;
        requested = false;
        video.pause();
      }
      return;
    }
    if (requested || !video.paused) return;
    if (!video.hasAttribute('src')) {
      video.muted = true;
      video.src = wide.matches ? 'wide.mp4' : 'portrait.mp4';
    }
    const id = ++ticket;
    requested = true;
    video.play().then(() => {
      if (id === ticket) requested = false;
    }).catch(() => {
      if (id !== ticket) return;
      requested = false;
      stopped = true;
      update();
    });
  }

  function reset() {
    ++ticket;
    requested = failed = false;
    video.classList.remove('ready');
    video.pause();
    video.removeAttribute('src');
    video.load();
    update();
  }
  function hush() {
    clearTimeout(scrolling);
    scrolling = setTimeout(() => {
      scrolling = 0;
      update();
    }, 240);
    update();
  }

  video.addEventListener('playing', () => {
    if (!video.paused) video.classList.add('ready');
  });
  video.addEventListener('error', () => {
    failed = true;
    video.classList.remove('ready');
    update();
  });
  toggle.addEventListener('click', () => {
    stopped = !stopped;
    update();
  });
  wide.addEventListener('change', reset);
  still.addEventListener('change', reset);
  document.addEventListener('visibilitychange', update);
  for (const name of ['scroll','wheel','touchmove']) {
    addEventListener(name, hush, {passive:true});
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    update();
  }).observe(stage);
  update();
})();
