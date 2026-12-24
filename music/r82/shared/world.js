/* The picture of a page, live. The still under the canvas is the same picture at the same place, so the page never waits.
   Time stands still while the page scrolls, in a hidden tab, and for people who ask for less motion.
   data-film   the picture is a film (wide.mp4 / portrait.mp4, or one name)
   data-back, data-mask   two more pictures for the shader
   data-trail  the pointer or finger leaves a trace that fades (seconds)
   data-cycle  a level that comes up and wears off (seconds), also --m on the section
   data-rows   the names in the list push their own strip of the picture
   data-scroll the scroll position is part of the picture, --s on the section */
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), ask = new URLSearchParams(location.search), at = ask.get('at');
  const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const HEAD = `#version 300 es
precision highp float;uniform sampler2D C,B,M,W,X,Y;uniform float K[10];uniform vec2 R,Z,Q;uniform vec4 V;uniform float t,wide,s,m;out vec4 o;
#define PI 3.14159265
vec2 cov(vec2 f,float ia,vec2 at){float a=Z.x/Z.y;vec2 v=a>ia?vec2(1.,ia/a):vec2(a/ia,1.);return (1.-v)*at+f*v;}
vec3 tex(vec2 u){return texture(C,u).rgb;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float g1(float x){return exp(-x*x);}
float h1(float n){return fract(sin(n*91.17)*4375.5);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
`;
  const run = pic => {
    const box = pic.closest('.world') || pic, img = pic.querySelector('img'), src = document.getElementById(pic.dataset.look || 'look'), d = pic.dataset;
    if (!src) return;
    const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) return;
    const P = gl.createProgram();
    for (const [k, c] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, HEAD + src.textContent + '\nvoid main(){vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);o=vec4(clamp(look(V.xy+f/R*V.zw,f/R),0.,1.),1.);}']]) {
      const x = gl.createShader(k); gl.shaderSource(x, c); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(x)); return; }
      gl.attachShader(P, x);
    }
    gl.linkProgram(P); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(gl.getAttribLocation(P, 'a')); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries(['C', 'B', 'M', 'W', 'X', 'Y', 'K', 'R', 'Z', 'Q', 'V', 't', 'wide', 's', 'm'].map(k => [k, gl.getUniformLocation(P, k)]));
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic'), T = [];
    ['C', 'B', 'M', 'W', 'X', 'Y'].forEach((k, i) => {
      gl.uniform1i(U[k], i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[i] = gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      const w = 'mirror' in d && i < 2 ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, 'hard' in d && !i ? gl.NEAREST : gl.LINEAR);
    });
    const put = (i, im, mip) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      if (mip) {
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      }
    };
    /* the trace of the pointer: 96 cells on the long side, each cell fades by itself */
    const TW = 96, TH = 96, trail = d.trail ? new Float32Array(TW * TH) : null, tb = trail && new Uint8Array(TW * TH * 3); let hot = 0, from = null;
    const press = (x, y, r) => { for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const a = (i / TW - x) * pic.clientWidth, b = (j / TH - y) * pic.clientHeight, k = Math.exp(-(a * a + b * b) / (r * r)); const n = j * TW + i; if (k > trail[n]) trail[n] = k; } hot = 1; };
    const fade = dt => { if (!hot) return; let top = 0; const k = dt / +d.trail; for (let n = 0; n < trail.length; n++) { const v = trail[n] = Math.max(0, trail[n] - k); top = Math.max(top, v); tb[n * 3] = tb[n * 3 + 1] = tb[n * 3 + 2] = v * 255; } hot = top; gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, TW, TH, 0, gl.RGB, gl.UNSIGNED_BYTE, tb); };
    let clock = at === null ? 0 : +at, last = 0, stop = 0, seen = true, raf = 0, q = [0, 0], tq = [0, 0], film = null, live = false, dim = [1, 1], rows = new Float32Array(10), hot10 = -1, sNow = 0, lay0 = '';
    const sWant = () => { const r = box.getBoundingClientRect(), n = r.height - innerHeight; return n > 4 ? Math.min(1, Math.max(0, -r.top / n)) : 1; };
    const lay = () => {
      const w = pic.clientWidth, h = pic.clientHeight; if (!w || !h) return;
      const k = Math.min(devicePixelRatio || 1, 2, Math.sqrt((+d.mp || 3.4) * 1e6 / (w * h))), key = [w, h, k].join();
      if (key === lay0) return; lay0 = key;
      cv.width = Math.round(w * k); cv.height = Math.round(h * k); gl.viewport(0, 0, cv.width, cv.height);
      /* same crop as object-fit: cover with the object-position from the style sheet */
      const [iw, ih] = dim, z = Math.max(w / iw, h / ih), vw = w / (iw * z), vh = h / (ih * z);
      const [px, py] = (getComputedStyle(pic).getPropertyValue('--at').trim() || '50% 50%').split(/\s+/).map(v => parseFloat(v) / 100);
      gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.Z, w, h);
      gl.uniform4f(U.V, (1 - vw) * px, (1 - vh) * py, vw, vh); gl.uniform1f(U.wide, w > h * .9 ? 1 : 0);
    };
    const draw = () => {
      if (film && live && film.readyState > 1) put(0, film);
      if (d.cycle) { const c = +d.cycle, x = (clock + 1.4) % c, v = x < 1.4 ? sm(0, 1.4, x) : 1 - Math.min(1, Math.max(0, (x - 3.2) / (c - 6.2))); gl.uniform1f(U.m, v); box.style.setProperty('--m', v.toFixed(3)); }
      gl.uniform1fv(U.K, rows); gl.uniform1f(U.s, sNow); gl.uniform1f(U.t, clock); gl.uniform2f(U.Q, q[0], q[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const tick = now => {
      raf = 0;
      const still = calm.matches || at !== null;
      if (!seen || document.hidden || (still && !('scroll' in d))) return;
      raf = requestAnimationFrame(tick);
      if ('scroll' in d) { const w = sWant(), k = calm.matches ? 1 : 1 - Math.exp(-Math.min((now - last) / 1000, .1) * 9); sNow += (w - sNow) * k; if (Math.abs(w - sNow) < .0004) sNow = w; box.style.setProperty('--s', sNow.toFixed(4)); box.classList.toggle('past', sNow > .5); if (still) { last = now; draw(); return; } }
      else if (now < stop) { last = now; if (film && live && !film.paused) film.pause(); return; }
      if (now - last < ('scroll' in d ? 14 : 30)) return;
      if (film && live && film.paused && now >= stop) film.play().catch(() => {});
      const dt = Math.min((now - last) / 1000, .06), run = now >= stop; last = now; if (run) clock += dt; else if (film && live && !film.paused) film.pause();
      const k = 1 - Math.exp(-dt * 3); q = q.map((v, i) => v + (tq[i] - v) * k);
      if (trail) fade(dt);
      if ('rows' in d) for (let i = 0; i < 10; i++) rows[i] += ((i === hot10 ? 1 : 0) - rows[i]) * (1 - Math.exp(-dt * 7));
      draw();
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const load = async u => { const b = new Image(); b.src = u; await b.decode(); return b; };
    const wideQ = matchMedia('(min-width:800px),(min-width:640px) and (orientation:landscape)'), side = () => wideQ.matches ? 'wide' : 'portrait';
    const start = async () => {
      try {
        const f = d.first ? await load(d.first === 'film' ? (d.film || (d.dir || '') + side()) + '.webp?v=' + (d.v || 1) : d.first) : (await img.decode(), img);
        dim = [f.naturalWidth, f.naturalHeight]; put(0, f, !('film' in d));
        if (d.back) put(1, await load(d.back), 1);
        if (d.mask) put(2, await load(d.mask), 1);
        if (d.x) put(4, await load(d.x), 1);
        if (d.y) put(5, await load(d.y), 1);
      } catch (e) { return; }
      if ('scroll' in d) { sNow = sWant(); box.style.setProperty('--s', sNow.toFixed(4)); box.classList.toggle('past', sNow > .5); }
      lay(); draw(); pic.append(cv); requestAnimationFrame(() => { cv.classList.add('on'); box.classList.add('live'); });
      new ResizeObserver(() => { lay(); draw(); }).observe(pic);
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); else if (film) film.pause(); }).observe(pic);
      const hush = () => { stop = performance.now() + 200; };
      addEventListener('scroll', hush, { passive: true });
      document.addEventListener('visibilitychange', go); calm.addEventListener('change', go);
      const where = e => { const r = pic.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r]; };
      addEventListener('pointermove', e => {
        const [x, y] = where(e); if (e.pointerType === 'mouse') tq = [x - .5, y - .5];
        if (trail && at === null && !calm.matches && y > -.1 && y < 1.1) press(x, y, Math.max(70, pic.clientWidth * .075));
      }, { passive: true });
      if (trail) addEventListener('pointerdown', e => { const [x, y] = where(e); if (y > 0 && y < 1) press(x, y, Math.max(90, pic.clientWidth * .11)); }, { passive: true });
      if ('rows' in d) box.querySelectorAll('.tl li,.go li').forEach(l => { const i = [...l.parentNode.children].indexOf(l); for (const e of ['pointerenter', 'focusin']) l.addEventListener(e, () => { hot10 = i; }); for (const e of ['pointerleave', 'focusout']) l.addEventListener(e, () => { hot10 = -1; }); });
      if ('film' in d && !calm.matches && !(navigator.connection && navigator.connection.saveData)) {
        const v = film = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
        const pick = () => (d.film || (d.dir || '') + side()) + '.mp4?v=' + (d.v || 1);
        v.src = pick();
        v.addEventListener('loadeddata', () => { if (at !== null) { v.currentTime = +at % (v.duration || 1); v.addEventListener('seeked', () => { live = true; draw(); }); } else v.play().then(() => { live = true; }).catch(() => {}); }, { once: true });
        v.load();
        if (!d.film) wideQ.addEventListener('change', async () => { live = false; v.src = pick(); try { const f = await load((d.dir || '') + side() + '.webp?v=' + (d.v || 1)); dim = [f.naturalWidth, f.naturalHeight]; lay0 = ''; put(0, f); lay(); draw(); await v.play(); live = true; } catch (e) {} });
      }
      go();
    };
    start();
  };
  document.querySelectorAll('.pic').forEach(run);
})();
