// Gutter water: thin crests running along the wet band, toward the drain in the far gutter.
(function () {
  var cv = [].slice.call(document.querySelectorAll('canvas.water'));
  if (!cv.length) return;
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function rnd(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  var DRAIN = [1.7, 2.6];
  var st = cv.map(function (c, i) {
    var r = rnd(97 + i * 31), far = c.getAttribute('data-gutter') === '2', s = [];
    for (var k = 0; k < 150; k++) s.push({ x: r() * 4.8, v: r(), l: 0.04 + r() * 0.2, sp: 0.10 + r() * 0.16, a: 0.25 + r() * 0.75, ph: r() * 6.28 });
    return { c: c, x: c.getContext('2d'), far: far, s: s, on: false, w: 0, h: 0, m: 1, x0: 0 };
  });
  function size() {
    st.forEach(function (o) {
      var c = o.c, d = Math.min(window.devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      c.width = Math.round(w * d); c.height = Math.round(h * d);
      o.w = c.width; o.h = c.height; o.m = c.height / parseFloat(getComputedStyle(c).getPropertyValue('--h'));
      o.x0 = parseFloat(getComputedStyle(c).getPropertyValue('--x0')) || 0;
    });
  }
  function draw(o, t) {
    var g = o.x, m = o.m, h = o.h;
    g.clearRect(0, 0, o.w, h);
    g.lineCap = 'round';
    for (var i = 0; i < o.s.length; i++) {
      var p = o.s[i], dir = 1, x, sp = p.sp;
      if (o.far) {
        dir = p.x < 2.15 ? 1 : -1;
        var near = Math.max(0, 1 - Math.abs(p.x - 2.15) / 2.2);
        sp *= 1 + 1.6 * near;
      }
      x = p.x + dir * ((t * sp + p.ph) % 2.4);
      if (o.far) { if (dir > 0 && x > DRAIN[0]) x -= 2.4; if (dir < 0 && x < DRAIN[1]) x += 2.4; }
      else x = ((x % 4.8) + 4.8) % 4.8;
      var y = (0.15 + 0.7 * p.v) * h + Math.sin(t * 1.7 + p.ph + x * 9) * 0.06 * h;
      var px = (x - o.x0) * m, len = p.l * m;
      if (px < -len || px > o.w + len) continue;
      var fade = 1;
      if (o.far) fade = Math.min(1, Math.abs(x - (dir > 0 ? DRAIN[0] : DRAIN[1])) / 0.25);
      var a = p.a * fade * (0.55 + 0.45 * Math.sin(t * 2.3 + p.ph * 3));
      var gr = g.createLinearGradient(px - dir * len, 0, px, 0);
      gr.addColorStop(0, 'rgba(210,222,235,0)');
      gr.addColorStop(1, 'rgba(225,234,244,' + (0.32 * a).toFixed(3) + ')');
      g.strokeStyle = gr; g.lineWidth = Math.max(1, 0.006 * m);
      g.beginPath(); g.moveTo(px - dir * len, y); g.lineTo(px, y); g.stroke();
      if (p.a > 0.85 && Math.sin(t * 5 + p.ph * 7) > 0.92) {
        g.fillStyle = 'rgba(255,250,236,' + (0.8 * fade).toFixed(3) + ')';
        g.beginPath(); g.arc(px, y, Math.max(1, 0.005 * m), 0, 6.283); g.fill();
      }
    }
  }
  var last = 0, raf = 0, t0 = performance.now();
  function loop(now) {
    raf = 0;
    if (document.hidden || rm.matches) return;
    var any = false;
    if (now - last >= 33) {
      last = now;
      st.forEach(function (o) { if (o.on) { draw(o, (now - t0) / 1000); } });
    }
    st.forEach(function (o) { any = any || o.on; });
    if (any) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && !document.hidden && !rm.matches && st.some(function (o) { return o.on; })) raf = requestAnimationFrame(loop); }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { st.forEach(function (o) { if (o.c === e.target) o.on = e.isIntersecting; }); });
    kick();
  }, { rootMargin: '100px 0px' });
  st.forEach(function (o) { io.observe(o.c); });
  size();
  window.addEventListener('resize', function () { size(); kick(); });
  document.addEventListener('visibilitychange', kick);
  if (rm.addEventListener) rm.addEventListener('change', function () { if (rm.matches) st.forEach(function (o) { o.x.clearRect(0, 0, o.w, o.h); }); kick(); });
})();
