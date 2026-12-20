/* Each post button is a strip of night light drawn in blocks.
   The one you are on (pointer, keyboard, or the one resting in the middle of the phone screen)
   steps into a sharp picture. Nothing changes while the page scrolls. Pressing one breaks it back into blocks. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const REST = 18, SHARP = 1, STEPS = [18, 12, 8, 5, 3, 2, 1], BREAK = [3, 8, 16, 30, 48];
  const strips = [...document.querySelectorAll('canvas.light')].map(c => ({
    c, link: c.closest('a'), head: c.classList.contains('head'),
    x: +c.dataset.x, y: +c.dataset.y, z: +c.dataset.z, b: REST, want: REST, img: null, timer: 0
  }));
  const pics = {};
  const off = document.createElement('canvas');
  const octx = off.getContext('2d');

  function load(s) {
    const src = s.c.dataset.src;
    if (!pics[src]) {
      pics[src] = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = src; });
    }
    pics[src].then(i => { s.img = i; draw(s); });
  }

  function draw(s) {
    if (!s.img) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(s.c.clientWidth * dpr)), h = Math.max(1, Math.round(s.c.clientHeight * dpr));
    if (s.c.width !== w || s.c.height !== h) { s.c.width = w; s.c.height = h; }
    const iw = s.img.naturalWidth, ih = s.img.naturalHeight;
    const k = Math.max(w / iw, h / ih) * s.z;          // cover, then zoom
    const cw = w / k, ch = h / k;                      // crop size in image pixels
    const sx = Math.min(Math.max(s.x * iw - cw / 2, 0), iw - cw);
    const sy = Math.min(Math.max(s.y * ih - ch / 2, 0), ih - ch);
    const block = s.b * dpr;
    const tw = Math.max(1, Math.round(w / block)), th = Math.max(1, Math.round(h / block));
    const ctx = s.c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    if (s.b <= 1) { ctx.drawImage(s.img, sx, sy, cw, ch, 0, 0, w, h); return; }
    off.width = tw; off.height = th;
    octx.imageSmoothingEnabled = true;
    octx.drawImage(s.img, sx, sy, cw, ch, 0, 0, tw, th);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, tw, th, 0, 0, w, h);
  }

  function walk(s, list, done) {           // stepped, one block size per frame group, no easing
    clearInterval(s.timer);
    let i = 0;
    s.timer = setInterval(() => {
      s.b = list[i++]; draw(s);
      if (i >= list.length) { clearInterval(s.timer); s.timer = 0; done && done(); }
    }, 60);
  }

  function aim(s, want) {
    if (s.want === want) return;
    s.want = want;
    if (still) { s.b = want; draw(s); return; }
    const from = STEPS.indexOf(s.b) < 0 ? 0 : STEPS.indexOf(s.b);
    walk(s, want === SHARP ? STEPS.slice(from + 1) : STEPS.slice(0, from).reverse());
  }

  let hovered = null, scrolling = 0;
  function choose() {
    if (scrolling) return;
    let pick = hovered || strips.find(s => s.link && s.link === document.activeElement);
    if (!pick) {                              // the strip resting nearest the middle of the screen
      let best = 1e9;
      for (const s of strips) {
        if (s.head) continue;
        const r = s.c.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const d = Math.abs(r.top + r.height / 2 - innerHeight * .45);
        if (d < best) { best = d; pick = s; }
      }
    }
    for (const s of strips) if (!s.head) aim(s, s === pick ? SHARP : REST);
  }

  for (const s of strips) {
    load(s);
    if (s.head) { s.b = still ? SHARP : STEPS[0]; s.want = SHARP; if (!still) setTimeout(() => walk(s, STEPS.slice(1)), 250); continue; }
    s.link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovered = s; choose(); } });
    s.link.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && hovered === s) { hovered = null; choose(); } });
    s.link.addEventListener('focus', choose);
    s.link.addEventListener('blur', () => setTimeout(choose));
    s.link.addEventListener('click', e => {   // a plain press breaks the light apart, then opens the post
      if (still || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const go = () => { location.href = s.link.href; };
      walk(s, BREAK, go);
      setTimeout(go, 600);
    });
  }

  function hush() {
    clearTimeout(scrolling);
    scrolling = setTimeout(() => { scrolling = 0; choose(); }, 220);
  }
  addEventListener('scroll', hush, { passive: true });
  addEventListener('resize', () => { for (const s of strips) draw(s); choose(); });
  addEventListener('pageshow', e => {        // coming back from a post: the pressed strip is whole again
    if (e.persisted) for (const s of strips) if (!s.head) { s.want = -1; s.b = REST; draw(s); }
    choose();
  });
  choose();
})();
