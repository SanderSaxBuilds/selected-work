/* r57: real night footage in its own colour, slow, plain hard cuts, nothing drawn over it. Stops while the page scrolls, plays at rest. ?at=seconds shows one frame. */
(() => {
  const cv = document.getElementById('fx');
  if (!cv) return;
  const v = document.createElement('video');
  v.id = 'fx'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
  v.src = 'set_n.mp4';
  v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%;display:block';
  cv.replaceWith(v);
  const Q = new URLSearchParams(location.search), AT = Q.has('at') ? +Q.get('at') : null;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (AT !== null || still) {
    v.addEventListener('loadeddata', () => { v.currentTime = AT !== null ? AT : 2; }, { once: true });
    v.addEventListener('seeked', () => { window.__ready = 1; }, { once: true });
    return;
  }
  let seen = true, timer = 0;
  const play = () => { if (seen && !document.hidden && v.paused) v.play().catch(() => {}); };
  const hush = () => { if (!v.paused) v.pause(); clearTimeout(timer); timer = setTimeout(play, 220); };
  addEventListener('scroll', hush, { passive: true });
  addEventListener('wheel', hush, { passive: true });
  addEventListener('touchmove', hush, { passive: true });
  document.addEventListener('visibilitychange', () => document.hidden ? v.pause() : play());
  new IntersectionObserver(es => { seen = es[0].isIntersecting; seen ? play() : v.pause(); }).observe(v);
  play();
})();
