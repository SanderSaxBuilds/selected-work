/* Light bent round the covers. Every cover is a mass, the picture behind it is the cover itself, larger, passing slowly.
   The canvas lies inside the scrolled content, so it travels with the finger. Time stands still while anything moves. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const Q = new URLSearchParams(location.search), AT = Q.has('at') ? +Q.get('at') : null;
  const wide = matchMedia('(min-width:900px)');
  let busy = 0; const hush = () => { busy = performance.now() + 220 };
  addEventListener('scroll', hush, { passive: true, capture: true });
  addEventListener('touchmove', hush, { passive: true });
  addEventListener('wheel', hush, { passive: true });

  const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
  const FS = (n, m, swap) => `#version 300 es
precision highp float;
uniform sampler2D A[${n}];
uniform vec4 L[${n}];   /* centre x, y, size, ring */
uniform vec4 P[${n}];   /* zoom, start x, start y, gain */
uniform vec4 M[${n}];   /* path: width, height, speed, aspect of the picture */
uniform float G[${n}];   /* which side the light may fall on, or how much of each picture is shown */
uniform vec4 T[${m}];   /* plates that stay dark for type */
uniform vec2 R,V;uniform float t,d,F,E,S;out vec4 o;
/* outside the picture there is night */
float ed(vec2 u){vec2 q=smoothstep(vec2(0.),vec2(S),u)*smoothstep(vec2(0.),vec2(S),1.-u);return q.x*q.y;}
vec3 tx(int i,vec2 u,vec2 gx,vec2 gy){${[...Array(n).keys()].map(i => `if(i==${i})return textureGrad(A[${i}],u,gx,gy).rgb;`).join('')}return vec3(0.);}
float box(vec2 p,vec4 b){vec2 q=max(b.xy-p,p-b.xy-b.zw);return length(max(q,0.))+min(max(q.x,q.y),0.);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/d,b=p;
  for(int i=0;i<${swap ? 1 : n};i++){vec2 q=p-L[i].xy;float e=L[i].w;b-=q*e*e/max(dot(q,q),1.);}
  vec2 bx=dFdx(b),by=dFdy(b);
  float W[${n}];float ws=0.;
  for(int i=0;i<${n};i++){${swap ? 'float w=G[i];' : 'float w=L[i].w/max(length(p-L[i].xy),1.);w*=w;w*=w*w;'}W[i]=w;ws+=w;}
  vec3 c=vec3(0.);
  for(int i=0;i<${n};i++){
    float w=W[i]/ws;if(w<.004)continue;
    float e=L[i].w,r=length(p-L[i].xy),s=1./(L[i].z*P[i].x);
    vec2 k=vec2(s,s*M[i].w);
    float h=t*M[i].z;
    vec2 v=vec2(P[i].y+sin(h)*M[i].x,P[i].z+sin(h*.73+1.1)*M[i].y);
    vec2 z=(b-L[i].xy)*k+v;vec3 g=tx(i,z,bx*k,by*k)*ed(z);
    float mag=1./max(abs(1.-pow(e/r,4.)),.03);
    g*=P[i].w*(.62+.2*min(mag,4.));
    g*=1.-smoothstep(e*E,e*F,r);
    ${swap ? '' : 'if(G[i]!=0.)g*=1.-smoothstep(L[i].z*.5-14.,L[i].z*.5+26.,(p.x-L[i].x)*G[i]);'}
    c+=g*w;
  }
  /* hot parts stay inside the film */
  float l=max(c.r,max(c.g,c.b));c*=1./(1.+.42*l*l);
  float k=1.;for(int i=0;i<${m};i++){k=min(k,smoothstep(-6.,46.,box(p,T[i])));}
  c*=mix(.1,1.,k)*smoothstep(0.,V.x,p.y)*smoothstep(0.,V.y,R.y/d-p.y);
  o=vec4(c+vec3(.043,.035,.031)*(1.-min(l,1.)),1.);
}`;
  const sh = (gl, t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(x); return x };

  function field(box) {
    const swap = box.classList.contains('swap'), hero = box.classList.contains('hero'), cv = box.querySelector('canvas'), els = [...box.querySelectorAll('[data-b]')], n = els.length;
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    if (!gl || !n) return;
    const cfg = els.map(e => JSON.parse(e.dataset.b)), pl = [...box.querySelectorAll('[data-plate]')], m = Math.max(pl.length, 1);
    const Pg = gl.createProgram();
    gl.attachShader(Pg, sh(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(Pg, sh(gl, gl.FRAGMENT_SHADER, FS(n, m, swap)));
    gl.linkProgram(Pg); gl.useProgram(Pg);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(Pg, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(Pg, k), u = { R: U('R'), t: U('t'), d: U('d'), L: U('L'), P: U('P'), M: U('M'), T: U('T'), F: U('F'), E: U('E'), S: U('S'), G: U('G'), V: U('V') };
    let w, h, d, asp = els.map(() => 1), clock = AT ?? +(box.dataset.t || 6), last = 0, vis = true, ready = false;
    const lay = () => {
      const r = box.getBoundingClientRect(); w = r.width; h = r.height;
      d = Math.min(devicePixelRatio || 1, Math.sqrt(+(box.dataset.px || 1.5e6) / (w * h)), 4096 / Math.max(w, h), 1.5);
      const W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
      gl.viewport(0, 0, W, H); gl.uniform2f(u.R, W, H); gl.uniform1f(u.d, d);
      const at = e => { const q = e.getBoundingClientRect(); return [q.left - r.left, q.top - r.top, q.width, q.height] };
      const B = swap ? els.map(() => at(box.querySelector('.big'))) : els.map(at);
      gl.uniform4fv(u.L, B.flatMap((q, i) => [q[0] + q[2] / 2, q[1] + q[3] / 2, q[2], q[2] * .5 * (cfg[i].e || 1.17)]));
      gl.uniform4fv(u.P, cfg.flatMap(c => [(c.z || 2.6) * (hero && wide.matches ? c.wz || 1.3 : 1), hero && wide.matches && c.wx ? c.wx : c.x ?? .5, c.y ?? .5, c.g || 1]));
      gl.uniform4fv(u.M, cfg.flatMap((c, i) => [c.mx ?? .16, c.my ?? .09, c.v || .16, asp[i]]));
      gl.uniform4fv(u.T, pl.length ? pl.flatMap(at) : [-9999, -9999, 1, 1]);
      if (!swap) gl.uniform1fv(u.G, cfg.map(c => c.side || 0));
      const vv = (getComputedStyle(box).getPropertyValue('--fade') || '60 60').trim().split(' ').map(Number); gl.uniform2f(u.V, vv[0] || 1, vv[1] || 1);
      gl.uniform1f(u.S, hero ? .26 : .12); gl.uniform1f(u.E, +(box.dataset.e0 || 1)); gl.uniform1f(u.F, +(box.dataset.e1 || 3));
    };
    const draw = all => {
      const r = cv.getBoundingClientRect(), x0 = Math.max(0, -r.left), x1 = Math.min(w, innerWidth - r.left), y0 = Math.max(0, -r.top), y1 = Math.min(h, innerHeight - r.top);
      if (all) gl.disable(gl.SCISSOR_TEST);
      else { if (x1 <= x0 || y1 <= y0) return; gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x0 * d), Math.floor((h - y1) * d), Math.ceil((x1 - x0) * d) + 1, Math.ceil((y1 - y0) * d) + 1) }
      gl.uniform1f(u.t, clock); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    let show = els.map((e, i) => e.closest('.on') ? 1 : 0), goal = show.slice(), turning = false;
    if (swap) {
      gl.uniform1fv(u.G, show);
      const turn = i => {
        goal = goal.map((_, k) => k === i ? 1 : 0);
        box.querySelectorAll('.it').forEach((e, k) => e.classList.toggle('on', k === i));
        box.querySelectorAll('.big > *').forEach((e, k) => e.classList.toggle('on', k === i));
        if (turning || !ready) return; turning = true; let l0 = performance.now();
        const step = n => { const k = Math.min((n - l0) / 420, .2); l0 = n; let far = 0; show = show.map((v, j) => { const x = v + Math.sign(goal[j] - v) * Math.min(Math.abs(goal[j] - v), k); far = Math.max(far, Math.abs(goal[j] - x)); return x }); gl.uniform1fv(u.G, show); draw(false); far > .001 ? requestAnimationFrame(step) : turning = false };
        requestAnimationFrame(step);
      };
      let to; box.querySelectorAll('.it').forEach((e, i) => { const f = () => { clearTimeout(to); to = setTimeout(turn, 90, i) }; e.addEventListener('pointerenter', f); e.addEventListener('focus', f); e.addEventListener('pointerleave', () => clearTimeout(to)) });
    }
    const pic = (e, c) => c.s ? new Promise((ok, no) => { let k = 0; const i = new Image; i.onload = () => ok(i); i.onerror = () => ++k < 4 ? setTimeout(() => { i.src = c.s + '?' + k }, 300 * k) : no(); i.src = c.s }) : (e.decode ? e.decode().then(() => e) : Promise.resolve(e));
    Promise.all(els.map((e, i) => pic(e, cfg[i]).then(im => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      asp[i] = im.naturalWidth / im.naturalHeight; gl.uniform1i(gl.getUniformLocation(Pg, `A[${i}]`), i);
    }))).then(() => {
      lay(); draw(true); ready = true; cv.style.opacity = 1; box.dataset.on = 1;
      let to; addEventListener('resize', () => { clearTimeout(to); to = setTimeout(() => { lay(); draw(true) }, 120) });
      if (calm || AT !== null) return;
      new IntersectionObserver(e => vis = e[0].isIntersecting).observe(cv);
      let whole = false;
      const tick = n => {
        requestAnimationFrame(tick);
        const dt = Math.min(n - last, 60); if (dt < 30) return; last = n;
        if (!vis || document.hidden || n < busy) { whole = whole || n < busy; return }
        clock += dt / 1000; draw(false);
      };
      requestAnimationFrame(tick);
    }).catch(() => { });
  }
  document.querySelectorAll('.bent').forEach(b => { if (getComputedStyle(b).display !== 'none' && b.offsetParent !== null) field(b) });
  if (document.querySelector('.sky')) wide.addEventListener('change', () => location.reload());
})();
