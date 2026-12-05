/* Magic Worn Off: one night on the ledge. The page is one long exposure from 21:40 to 06:40.
   Scrolling moves the clock. Everything the camera catches stays in the frame (star trails, the cars on the road,
   the lightning, the moon, the plane) until "Restart It" clears the exposure and dawn comes up.
   Drawn only when the scroll moves, at most 30 frames a second, nothing runs on its own. */
(function () {
  const doc = document.documentElement;
  const cv = document.querySelector('.stage canvas');
  if (!cv || !cv.getContext) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width:900px)');
  const PAL = [[190, 210, 255], [225, 232, 255], [255, 247, 236], [255, 226, 184], [255, 196, 150], [255, 170, 120]];
  const TR = 0.78;                       // Restart It: a new exposure begins
  const sm = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  let v = null, J = null, L = {}, cx = null, dpr = 1, vw = 0, vh = 0, s = 1;
  let anchors = [], tNow = -1, hfNow = 0, dirty = true, raf = 0, last = 0;
  let trc = null, trT = -1, dkc = null;   // dkc: the morning sky, built whole, then laid over the night in one pass              // the trail exposure, cached by time

  function load(name) {
    return new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = 'r22a/' + name + '-' + v + '.webp'; });
  }
  function start() {
    v = wide.matches ? 'd' : 'p';
    const names = ['sky-n', 'sky-d', 'town-n', 'town-x', 'town-d', 'ledge-n', 'ledge-d', 'fire', 'embers', 'storm'];
    Promise.all([fetch('r22a/night-' + v + '.json').then(r => r.json())].concat(names.map(load))).then(res => {
      J = res[0]; names.forEach((n, i) => { L[n] = res[i + 1]; });
      // the plain melts into the sky at the horizon instead of meeting it on a line
      ['town-n', 'town-x', 'town-d'].forEach(n => {
        const im = L[n], c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const f = g.createLinearGradient(0, 0, 0, im.height * 0.045);
        f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = f; g.fillRect(0, 0, im.width, im.height * 0.045 + 1);
        L[n] = c;
      });
      fit(); measure(); dirty = true; frame(performance.now() + 100);
      requestAnimationFrame(() => doc.classList.add('live'));
      addEventListener('scroll', kick, { passive: true });
      addEventListener('resize', () => { clearTimeout(fit.t); fit.t = setTimeout(() => { if ((wide.matches ? 'd' : 'p') !== v) { start(); return; } fit(); measure(); kick(); }, 120); });
      document.fonts && document.fonts.ready.then(() => { measure(); kick(); });
    }).catch(() => {});
  }
  function fit() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    vw = innerWidth; vh = innerHeight;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    cx = cv.getContext('2d');
    s = vw / J.W;
    trc = document.createElement('canvas');
    trc.width = cv.width; trc.height = Math.round(J.SH * s * dpr); trT = -1;
    dkc = document.createElement('canvas'); dkc.width = cv.width; dkc.height = cv.height;
  }
  // scroll position -> (time, horizon height). Each song is centred on screen at its hour.
  function measure() {
    const y = el => el.getBoundingClientRect().top + scrollY;
    const mid = el => y(el) + el.offsetHeight / 2 - vh / 2;
    anchors = [[0, 0, 0.60]];
    document.querySelectorAll('.night li').forEach(li => anchors.push([mid(li), +li.dataset.t, 0.60]));
    anchors.push([mid(document.querySelector('.listen')), 0.92, v === 'd' ? 0.45 : 0.30]);
    anchors.push([Math.max(1, doc.scrollHeight - vh), 1, 0.50]);
  }
  function at(sy) {
    for (let i = 1; i < anchors.length; i++) {
      const a = anchors[i - 1], b = anchors[i];
      if (sy <= b[0] || i === anchors.length - 1) {
        const k = Math.min(1, Math.max(0, (sy - a[0]) / Math.max(1, b[0] - a[0])));
        const e = k * k * (3 - 2 * k);
        return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * e];
      }
    }
    return [0, 0.6];
  }
  function kick() { dirty = true; if (!raf) raf = requestAnimationFrame(frame); }
  function frame(ts) {
    raf = 0;
    if (!dirty || document.hidden) return;
    if (ts - last < 33) { raf = requestAnimationFrame(frame); return; }
    last = ts; dirty = false;
    const r = at(scrollY);
    tNow = r[0]; hfNow = still ? 0.5 : r[1];
    draw(tNow, hfNow);
  }
  const arcAt = t => J.arc0 + t * J.arcT;
  // the star trails of the current exposure, in sky coordinates
  function trails(t) {
    if (Math.abs(t - trT) < 0.0004) return;
    trT = t;
    const c = trc.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, trc.width, trc.height);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    const a0 = t < TR ? 0 : arcAt(TR), a1 = Math.max(arcAt(t), a0 + 0.006);
    const px = J.px * s, py = J.py * s, k = Math.max(s, 0.62);
    const fresh = t >= TR ? 1 : 0, NS = Math.min(J.s.length, v === 'd' ? 1100 : 640);
    for (let cls = 0; cls < 3; cls++) {
      const wd = [0.8, 1.1, 1.55][cls], al = [0.28, 0.46, 0.85][cls];
      for (let ci = 0; ci < 6; ci++) {
        c.beginPath();
        let n = 0;
        for (let q = 0; q < NS; q++) {
          const st = J.s[q];
          const b = st[2], sc = b > 0.9 ? 2 : b > 0.45 ? 1 : 0;
          if (sc !== cls || st[3] !== ci) continue;
          const r = st[0] * s;
          c.moveTo(px + r * Math.cos(st[1] - a1), py + r * Math.sin(st[1] - a1));
          c.arc(px, py, r, st[1] - a1, st[1] - a0);
          n++;
        }
        if (!n) continue;
        const P = PAL[ci];
        if (cls === 2) { c.strokeStyle = `rgba(255,170,120,${0.10 + 0.05 * fresh})`; c.lineWidth = wd * k * 3.2; c.stroke(); }
        c.strokeStyle = `rgba(${P[0]},${P[1]},${P[2]},${al})`; c.lineWidth = wd * k; c.stroke();
      }
    }
    // low stars dim in the thick air over the plain
    const H = J.SH * s, g = c.createLinearGradient(0, H * 0.80, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.92)');
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.fillRect(0, H * 0.80, trc.width, H * 0.2 + 2);
  }
  function img(im, y, h, alpha, op) {
    if (alpha <= 0.003) return;
    cx.globalAlpha = Math.min(1, alpha); cx.globalCompositeOperation = op || 'source-over';
    cx.drawImage(im, 0, y, vw, h);
  }
  function along(pts, from, to, ox, oy) {
    const n = pts.length - 1, i0 = Math.max(0, Math.floor(from * n)), i1 = Math.min(n, Math.ceil(to * n));
    cx.beginPath();
    for (let i = i0; i <= i1; i++) { const p = pts[i]; i === i0 ? cx.moveTo(ox + p[0] * s, oy + p[1] * s) : cx.lineTo(ox + p[0] * s, oy + p[1] * s); }
    cx.stroke();
  }
  function draw(t, hf) {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    const hz = hf * vh, SH = J.SH * s, GH = J.GH * s, LH = J.LH * s, y0 = hz - SH;
    const dawnK = sm(0.80, 0.97, t), exp = 1 - sm(TR - 0.02, TR - 0.001, t), lampK = sm(0.86, 0.99, t);
    // leaning out over the edge: the view tips down and closes in on the town
    const pan = Math.min(1, Math.max(0, (0.60 - hf) / 0.30)), z = 1 + (v === 'd' ? 1.0 : 1.5) * pan;
    cx.save(); cx.translate(vw / 2, hz); cx.scale(z, z); cx.translate(-vw / 2, -hz);
    // sky, night then the morning, with the top row carried up past the image
    cx.drawImage(L['sky-n'], 0, 0, J.W, 1, 0, 0, vw, Math.max(1, y0 + 1));
    cx.drawImage(L['sky-n'], 0, y0, vw, SH);
    cx.drawImage(L['sky-n'], 0, J.SH - 1, J.W, 1, 0, hz - 1, vw, GH * 0.05);
    if (dawnK > 0.003) {
      const d = dkc.getContext('2d');
      d.setTransform(1, 0, 0, 1, 0, 0); d.clearRect(0, 0, dkc.width, dkc.height); d.setTransform(cx.getTransform());
      d.drawImage(L['sky-d'], 0, 0, J.W, 1, 0, 0, vw, Math.max(1, y0 + 1));
      d.drawImage(L['sky-d'], 0, y0, vw, SH);
      d.drawImage(L['sky-d'], 0, J.SH - 1, J.W, 1, 0, hz - 1, vw, GH * 0.05);
      cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = dawnK; cx.drawImage(dkc, 0, 0); cx.restore();
    }
    // the exposure: star trails, then what else the night left in it
    trails(t);
    const trA = 1 - sm(0.88, 0.97, t);
    if (trA > 0.003) { cx.globalAlpha = trA; cx.globalCompositeOperation = 'lighter'; cx.drawImage(trc, 0, y0, vw, SH); }
    // A Dark Night: dry lightning over the plain
    img(L.storm, y0, SH, sm(0.375, 0.398, t) * exp);
    cx.globalCompositeOperation = 'lighter';
    // Reaching Zen: the moon comes up behind the right shoulder of the view and the night turns silver
    const moonK = sm(0.44, 0.49, t) * (1 - sm(0.80, 0.92, t));
    if (moonK > 0.003) {
      const gx = vw * 1.06, gy = hz - SH * 0.04, gr = Math.max(vw, vh) * 0.95;
      const g = cx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, 'rgba(206,206,210,.50)'); g.addColorStop(0.18, 'rgba(126,128,138,.26)'); g.addColorStop(0.6, 'rgba(54,56,64,.10)'); g.addColorStop(1, 'rgba(24,24,28,0)');
      cx.globalAlpha = moonK; cx.fillStyle = g; cx.fillRect(0, 0, vw, hz);
      cx.globalAlpha = moonK * 0.55; cx.fillStyle = 'rgb(20,21,27)'; cx.fillRect(0, 0, vw, hz);
    }
    // Twice: the same plane's strobes cross the frame two times
    [[0.62, 0.645], [0.66, 0.685]].forEach(([a, b], i) => {
      const k = sm(a, b, t); if (k <= 0 || exp <= 0.003) return;
      const p = J.planes[i], x0 = p[0] * s, yA = y0 + p[1] * s, x1 = x0 + (p[2] - p[0]) * s * k, yB = yA + (p[3] - p[1]) * s * k;
      cx.lineWidth = 2.2 * Math.max(s, 0.7); cx.lineCap = 'butt';
      cx.setLineDash([3.5, 12]); cx.globalAlpha = 0.9 * exp; cx.strokeStyle = 'rgb(255,248,240)';
      cx.beginPath(); cx.moveTo(x0, yA); cx.lineTo(x1, yB); cx.stroke();
      cx.lineDashOffset = -7; cx.strokeStyle = 'rgb(255,70,60)'; cx.globalAlpha = 0.75 * exp;
      cx.beginPath(); cx.moveTo(x0, yA); cx.lineTo(x1, yB); cx.stroke();
      cx.setLineDash([]); cx.lineDashOffset = 0;
    });
    // the morning star, low in the east
    const ms = sm(0.80, 0.87, t) * (1 - sm(0.96, 1, t));
    if (ms > 0.003) {
      const sx = vw * 0.24, sy = hz - SH * 0.16;
      const g = cx.createRadialGradient(sx, sy, 0, sx, sy, 16 * Math.max(s, 0.6));
      g.addColorStop(0, 'rgba(255,250,240,1)'); g.addColorStop(0.12, 'rgba(255,240,220,.8)'); g.addColorStop(1, 'rgba(255,220,190,0)');
      cx.globalAlpha = ms; cx.fillStyle = g; cx.fillRect(sx - 40, sy - 40, 80, 80);
    }
    // the town
    cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
    cx.drawImage(L['town-n'], 0, hz, vw, GH);
    img(L['town-x'], hz, GH, 1 - sm(0.305, 0.322, t), 'lighter');     // At What Cost?: one district goes dark
    img(L['town-d'], hz, GH, lampK);
    if (moonK > 0.003) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = moonK * 0.5; cx.fillStyle = 'rgb(16,17,22)'; cx.fillRect(0, hz, vw, vh - hz); }
    cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
    // There's Always Somebody, then Same MFs: the same headlights come up the hill road twice, left in the exposure
    const R = J.roads, lw = Math.max(s, 0.6);
    [[0.10, 0.145, 0], [0.19, 0.232, 1.5]].forEach(([a, b, off]) => {
      const k = sm(a, b, t); if (k <= 0 || exp <= 0.003) return;
      cx.globalAlpha = 0.9 * exp; cx.strokeStyle = 'rgb(255,246,226)'; cx.lineWidth = 1.5 * lw;
      along(R[0].slice().reverse(), 0, k, off * s, hz);
      cx.globalAlpha = 0.25 * exp; cx.lineWidth = 5 * lw; along(R[0].slice().reverse(), 0, k, off * s, hz);
    });
    // Ball Out: red tail lights tearing away on the other two roads
    if (exp > 0.003) [1, 2].forEach((ri, j) => {
      const k = sm(0.69 + j * 0.008, 0.725 + j * 0.008, t); if (k <= 0) return;
      cx.globalAlpha = 0.95 * exp; cx.strokeStyle = 'rgb(255,52,40)'; cx.lineWidth = 1.6 * lw; along(R[ri], 0, k, 0, hz);
      cx.globalAlpha = 0.3 * exp; cx.lineWidth = 6 * lw; along(R[ri], 0, k, 0, hz);
    });
    cx.restore();
    // the ledge, pinned to the bottom, eased down when the view leans out over the town
    const slide = pan * (v === 'd' ? 0.72 : 0.46) * LH, ly = vh - LH + slide;
    cx.globalCompositeOperation = 'source-over';
    img(L['ledge-n'], ly, LH, 1);
    img(L['ledge-d'], ly, LH, Math.max(dawnK, moonK * 0.32));
    // Cannot Live Without It: a fire is lit. All Over the Floor: it falls to embers
    img(L.fire, ly, LH, sm(0.035, 0.065, t) * (1 - sm(0.54, 0.585, t)), 'lighter');
    img(L.embers, ly, LH, sm(0.55, 0.59, t) * (1 - sm(0.70, 0.80, t)), 'lighter');
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  if (document.readyState === 'complete') setTimeout(start, 60); else addEventListener('load', () => setTimeout(start, 60));
})();
// stills of the night at each hour, laid under every section once the page has loaded, so a frozen capture or a stalled canvas is never empty
(() => {
  const go = () => {
    document.querySelectorAll('.still source[data-srcset]').forEach(s => { s.srcset = s.dataset.srcset; });
    document.querySelectorAll('.still img[data-src]').forEach(i => { i.src = i.dataset.src; i.decode().catch(() => {}); });
  };
  const later = () => setTimeout(go, 400);
  if (document.readyState === 'complete') later(); else addEventListener('load', later);
})();
