/* The cover, live. The picture under the canvas is the same cover at the same place, so the page never waits.
   Time stands still while the page scrolls, in a hidden tab, and for people who ask for less motion. */
(() => {
  const pic = document.querySelector('.pic'), img = pic && pic.querySelector('img'), src = document.getElementById('look');
  if (!pic || !src) return;
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), at = new URLSearchParams(location.search).get('at');
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return;
  const VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `#version 300 es
precision highp float;uniform sampler2D C,B;uniform vec2 R,Z,Q;uniform vec4 V;uniform float t,wide;out vec4 o;
#define PI 3.14159265
vec3 tex(vec2 u){return texture(C,u).rgb;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float g1(float x){return exp(-x*x);}
float h1(float n){return fract(sin(n*91.17)*4375.5);}
${src.textContent}
void main(){vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);o=vec4(clamp(look(V.xy+f/R*V.zw,f/R),0.,1.),1.);}`;
  const P = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(x)); return; }
    gl.attachShader(P, x);
  }
  gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(P, 'a')); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['C', 'B', 'R', 'Z', 'Q', 'V', 't', 'wide'].map(k => [k, gl.getUniformLocation(P, k)]));
  const hard = 'hard' in pic.dataset, aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const put = (unit, im, loc) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, hard ? gl.NEAREST : gl.LINEAR);
    const w = 'mirror' in pic.dataset ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.uniform1i(loc, unit);
  };
  let clock = at === null ? 0 : +at, last = 0, stop = 0, seen = true, raf = 0, q = [0, 0], tq = [0, 0], held = 0;
  const lay = () => {
    const w = pic.clientWidth, h = pic.clientHeight;
    const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.6e6 / (w * h)));
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); gl.viewport(0, 0, cv.width, cv.height);
    /* same crop as object-fit: cover with the object-position from the style sheet */
    const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100), s = Math.max(w, h);
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.Z, w, h);
    gl.uniform4f(U.V, (1 - w / s) * px, (1 - h / s) * py, w / s, h / s);
    gl.uniform1f(U.wide, w > h * .9 ? 1 : 0);
  };
  const draw = () => { gl.uniform1f(U.t, clock); gl.uniform2f(U.Q, q[0], q[1]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const tick = now => {
    raf = 0;
    if (!seen || document.hidden || calm.matches || at !== null) return;
    raf = requestAnimationFrame(tick);
    if (now < stop) { last = now; return; }
    if (now - last < 30) return;
    const dt = Math.min((now - last) / 1000, .06); last = now; clock += dt;
    const k = 1 - Math.exp(-dt * 3); q = q.map((v, i) => v + (tq[i] - v) * k);
    draw();
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const hush = () => { stop = performance.now() + 200; };
  const start = async () => {
    try {
      await img.decode();
      put(0, img, U.C);
      if (pic.dataset.back) { const b = new Image(); b.src = pic.dataset.back; await b.decode(); put(1, b, U.B); }
      lay(); draw();
    } catch (e) { return; }
    pic.append(cv); requestAnimationFrame(() => cv.classList.add('on'));
    new ResizeObserver(() => { lay(); draw(); }).observe(pic);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe(pic);
    addEventListener('scroll', hush, { passive: true }); addEventListener('touchmove', hush, { passive: true });
    document.addEventListener('visibilitychange', go); calm.addEventListener('change', go);
    if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => {
      const r = pic.getBoundingClientRect(); tq = [(e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5];
    }, { passive: true });
    go();
  };
  start();
})();
