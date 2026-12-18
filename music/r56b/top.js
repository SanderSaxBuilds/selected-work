/* r56b: one shot at a time, a star, a dark Soviet room, the outside, cut like a slow walk. Natural colour pulled most of the way to grey, never tinted. Real bonfire sparks come through now and then as points. Each cut comes on like a tube lamp, a few flickers. ?at=seconds seeks and freezes a frame. window.__draws counts draws. */
(() => {
  const cv = document.getElementById('fx');
  if (!cv) return;
  const Q = new URLSearchParams(location.search), AT = Q.has('at') ? +Q.get('at') : null;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: AT !== null, powerPreference: 'low-power' });
  if (!gl) return;

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  /* Pass 1: Liquid swoosh + counter-moving ribbed glass + sparse halftone */
  const FS_SCENE = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D A, B;
uniform float t;
uniform vec2 R;

float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(vec2(i,1.7)),h(vec2(i+1.,1.7)),f);}

vec3 tap(sampler2D S,vec2 p){return texture2D(S,clamp(p,vec2(.002),vec2(.998))).rgb;}

void main(){
  vec2 uv=gl_FragCoord.xy/R;
  /* front picture: a real night image squeezed into the band, so it reads stretched sideways */
  float row=floor(uv.y*13.);
  float slip=(n(row*3.1+t*.35)-.5)*.07*smoothstep(.55,.9,n(row*.7+t*.12+4.));
  float pan=sin(t*.045)*.08;
  vec2 fa=vec2(.5+(uv.x-.5)*.72+pan+slip*.5,.5+(uv.y-.5)*.42);
  vec3 fr=tap(A,fa)*.5+tap(A,fa-vec2(.012,0.))*.3+tap(A,fa-vec2(.028,0.))*.2;
  /* background stuff: the other set, pulled much wider, moving the other way */
  vec3 o=smoothstep(vec3(.03),vec3(.95),fr);o=pow(o,vec3(1.32));o=o/(1.+o*.7)*1.45;
  o*=1.-.36*smoothstep(.34,0.,abs(uv.y-.5))*smoothstep(.15,.4,uv.x)*smoothstep(.85,.6,uv.x);
  o*=.62+.38*smoothstep(0.,.08,uv.x)*smoothstep(1.,.92,uv.x);
  gl_FragColor=vec4(o,1.);
}`;

  /* Pass 2: Real 8x8 YCbCr DCT quantization + isolated 1-block macroblock holds + chroma bleed */
  const FS_JPEG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D S, K;
uniform vec2 R, BR;
uniform float t, c;
/* the real stars of the sky footage, found as bright points against their own surroundings and laid back over the broken picture in their own colour */
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 starAt(vec2 p){
  vec2 e=vec2(2./480.,2./270.);
  vec3 c=texture2D(K,p).rgb; float l=lm(c);
  float m=(lm(texture2D(K,p+vec2(e.x,0.)).rgb)+lm(texture2D(K,p-vec2(e.x,0.)).rgb)+lm(texture2D(K,p+vec2(0.,e.y)).rgb)+lm(texture2D(K,p-vec2(0.,e.y)).rgb))*.25;
  return c*smoothstep(.05,.18,l-m);
}
/* a real point of light in the shot itself: brighter than every neighbour */
vec3 ptAt(sampler2D S,vec2 p){
  vec2 e=vec2(3.5/480.,3.5/270.);
  vec3 c=texture2D(S,p).rgb; float l=lm(c);
  float m=max(max(lm(texture2D(S,p+vec2(e.x,0.)).rgb),lm(texture2D(S,p-vec2(e.x,0.)).rgb)),max(lm(texture2D(S,p+vec2(0.,e.y)).rgb),lm(texture2D(S,p-vec2(0.,e.y)).rgb)));
  return c*smoothstep(.14,.32,l-m);
}
uniform sampler2D A;

float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}

vec3 rgb2ycbcr(vec3 c){
  float y=dot(c,vec3(.299,.587,.114));
  float cb=(c.b-y)*.564+.5;
  float cr=(c.r-y)*.713+.5;
  return vec3(y,cb,cr);
}
vec3 ycbcr2rgb(vec3 ycc){
  float y=ycc.x, cb=ycc.y-.5, cr=ycc.z-.5;
  return clamp(vec3(y+1.402*cr, y-.344136*cb-.714136*cr, y+1.772*cb),0.,1.);
}

void main(){
  vec2 uv=gl_FragCoord.xy/R;
  vec2 pos=uv*BR;
  vec2 blkId=floor(pos/8.);

  /* Isolated, slow-changing 1-block horizontal holds (~8% of blocks, never full-row tears) */
  float holdSeed=h(vec2(blkId.x,blkId.y+floor(t*.45)*.01));
  float hold=step(.915,holdSeed);
  vec2 blk=(blkId-vec2(hold,0.))*8.;
  vec2 loc=mod(pos,8.);

  /* 4x4 orthonormal 1D DCT-II matrix (column-major) */
  mat4 D=mat4(
    vec4(.5, .6532815, .5, .2705981),
    vec4(.5, .2705981,-.5,-.6532815),
    vec4(.5,-.2705981,-.5, .6532815),
    vec4(.5,-.6532815, .5,-.2705981)
  );
  mat4 Dt=mat4(
    vec4(.5, .5, .5, .5),
    vec4(.6532815, .2705981,-.2705981,-.6532815),
    vec4(.5,-.5,-.5, .5),
    vec4(.2705981,-.6532815, .6532815,-.2705981)
  );

  /* Sample 4x4 grid inside the 8x8 luma block */
  mat4 Y;
  for(int ix=0;ix<4;ix++){
    vec4 col;
    for(int iy=0;iy<4;iy++){
      vec2 sp=(blk+vec2(float(ix)*2.+1.,float(iy)*2.+1.))/BR;
      vec3 c=texture2D(S,clamp(sp,0.,1.)).rgb;
      col[iy]=dot(c,vec3(.299,.587,.114));
    }
    Y[ix]=col;
  }

  /* 2D DCT */
  mat4 C=D*Y*Dt;

  /* Quantize more strongly on brighter/held blocks, keep dark charcoal calm */
  float dc=C[0][0]*.25;
  float qScale=mix(.055,.16,smoothstep(.08,.52,dc))+.06*hold;
  mat4 Qm=mat4(
    vec4(.42, .8,  1.3, 2.1),
    vec4(.8,  1.15,1.8, 2.7),
    vec4(1.3, 1.8, 2.45,3.5),
    vec4(2.1, 2.7, 3.5, 4.8)
  )*qScale;

  C[0]=floor(C[0]/Qm[0]+.5)*Qm[0];
  C[1]=floor(C[1]/Qm[1]+.5)*Qm[1];
  C[2]=floor(C[2]/Qm[2]+.5)*Qm[2];
  C[3]=floor(C[3]/Qm[3]+.5)*Qm[3];

  /* 8x8 IDCT reconstruction */
  float ax=(2.*loc.x+1.)*3.14159265/16.;
  float ay=(2.*loc.y+1.)*3.14159265/16.;
  vec4 bx=vec4(.5, .7071068*cos(ax), .7071068*cos(2.*ax), .7071068*cos(3.*ax));
  vec4 by=vec4(.5, .7071068*cos(ay), .7071068*cos(2.*ay), .7071068*cos(3.*ay));
  float yRec=dot(by,C*bx);

  /* 4:2:0 Chroma subsampling + slight diagonal bleed across 16x16 macroblocks */
  vec2 cPos=blk+loc;
  vec2 cBlk=(floor(cPos/16.)*16.+8.)/BR;
  vec2 cBlkD=(floor((cPos+vec2(8.,4.))/16.)*16.+8.)/BR;
  vec3 ycc0=rgb2ycbcr(texture2D(S,clamp(cBlk,0.,1.)).rgb);
  vec3 ycc1=rgb2ycbcr(texture2D(S,clamp(cBlkD,0.,1.)).rgb);
  vec2 chroma=mix(ycc0.yz,ycc1.yz,.36);
  chroma=floor(chroma*16.+.5)/16.;

  vec3 col=ycbcr2rgb(vec3(yRec,chroma));

  /* Faint 8x8 block edge and subtle grain */
  vec2 seam=step(vec2(7.15),loc);
  col*=1.-.03*max(seam.x,seam.y)*smoothstep(.06,.38,dc);
  col+=(h(gl_FragCoord.xy+fract(t)*13.)-.5)*.008;

  float pan=sin(t*.045)*.08;
  vec2 fa=vec2(.5+(uv.x-.5)*.72+pan,.5+(uv.y-.5)*.42);
  vec3 pt=ptAt(A,fa)*.6+ptAt(A,fa-vec2(.008,0.))*.4;
  vec2 kp=vec2(.5+(uv.x-.5)*.55+t*.006,.5+(uv.y-.5)*.6);
  vec3 st=starAt(kp)*.5+starAt(kp-vec2(.006,0.))*.3+starAt(kp-vec2(.014,0.))*.2;
  col=smoothstep(vec3(.04),vec3(.96),col)+pt*1.4+st*1.6;
  /* slightly monotone: the footage keeps a third of its own colour */
  col=mix(vec3(lm(col)),col,.32);
  /* the cut comes on like a tube lamp */
  float fl=c<.07?0.:c<.13?.55:c<.2?.08:c<.27?.8:c<.33?.3:1.;
  col*=fl;
  gl_FragColor=vec4(col,1.);
}`;

  const sh = (ty, src) => {
    const o = gl.createShader(ty);
    gl.shaderSource(o, src);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o));
    return o;
  };
  const mkProg = (fs) => {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    return p;
  };

  const prScene = mkProg(FS_SCENE), prJpeg = mkProg(FS_JPEG);
  if (!prScene || !prJpeg) return;

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  const aScene = gl.getAttribLocation(prScene, 'a');
  const aJpeg = gl.getAttribLocation(prJpeg, 'a');

  const US = {};
  for (const u of ['A', 'B', 't', 'R']) US[u] = gl.getUniformLocation(prScene, u);
  const UJ = {};
  for (const u of ['S', 'K', 'A', 'R', 'BR', 't', 'c']) UJ[u] = gl.getUniformLocation(prJpeg, u);

  const fbo = gl.createFramebuffer();
  const fboTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, fboTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  let ok = false, w = 0, h = 0, bw = 8, bh = 8, sc = 1, atlasTex = null;

  function size() {
    const r = cv.getBoundingClientRect();
    sc = r.width < 900 ? .85 : .6;
    w = Math.max(8, Math.round(r.width * sc));
    h = Math.max(8, Math.round(r.height * sc));
    cv.width = w;
    cv.height = h;
    /* Low-res FBO with subtle horizontal stretch when scaled back up */
    bw = Math.max(16, Math.round(w / 2.0));
    bh = Math.max(16, Math.round(h / 1.0));
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  const ORD = [1, 3, 0, 5, 2, 6, 4, 7];

  function draw(ms) {
    if (!ok) return;
    const tt = (ms * .001) % 3600;

    /* Pass 1: Render layered scene into low-res FBO */
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, bw, bh);
    gl.useProgram(prScene);
    gl.enableVertexAttribArray(aScene);
    gl.vertexAttribPointer(aScene, 2, gl.FLOAT, false, 0, 0);
    vids.forEach((v, j) => {
      gl.activeTexture(gl.TEXTURE0 + j);
      gl.bindTexture(gl.TEXTURE_2D, vtex[j]);
      if (v.readyState >= 2) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
    });
    gl.uniform1i(US.A, 0);
    gl.uniform1i(US.B, 1);
    gl.uniform1f(US.t, tt);
    gl.uniform2f(US.R, bw, bh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    /* Pass 2: Real 8x8 DCT JPEG quantization & upscale to canvas */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(prJpeg);
    gl.enableVertexAttribArray(aJpeg);
    gl.vertexAttribPointer(aJpeg, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.uniform1i(UJ.S, 0);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, vtex[1]);
    gl.uniform1i(UJ.K, 2);
    gl.uniform2f(UJ.R, w, h);
    gl.uniform2f(UJ.BR, bw, bh);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, vtex[0]);
    gl.uniform1i(UJ.A, 3);
    gl.uniform1f(UJ.t, tt);
    gl.uniform1f(UJ.c, sinceCut());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const SETS = ['set_i.mp4', 'set_k.mp4'];
  const CUTS = [0, 2.6, 6.1, 9.6, 12.6, 16.1, 19.6, 23.1, 26.1, 29.6, 33.1, 36.1, 39.6, 43.1, 46.1, 49.1];
  function sinceCut() {
    const ct = vids[0].currentTime || 0;
    let last = 0;
    for (const x of CUTS) if (x <= ct) last = x;
    return ct - last;
  }
  const vids = SETS.map(s => {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.src = s;
    return v;
  });
  const vtex = vids.map(() => {
    const tx = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([8, 8, 10]));
    for (const [p, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
    ]) gl.texParameteri(gl.TEXTURE_2D, p, v);
    return tx;
  });
  const ready = v => new Promise(r => v.readyState >= 2 ? r() : v.addEventListener('loadeddata', r, { once: true }));
  const seek = (v, s) => new Promise(r => { v.addEventListener('seeked', r, { once: true }); v.currentTime = s % (v.duration || 30); });
  const playAll = () => vids.forEach(v => { if (v.paused) v.play().catch(() => {}); });
  const pauseAll = () => vids.forEach(v => { if (!v.paused) v.pause(); });
  Promise.all(vids.map(ready)).then(async () => {
    ok = true;
    size();
    clock = AT !== null ? AT * 1000 : (still ? 1800 : 0);
    if (AT !== null || still) {
      await Promise.all(vids.map((v, j) => seek(v, (AT !== null ? AT : 1.8) + j * 7.3)));
      draw(clock);
      window.__ready = 1;
      return;
    }
    vids[1].currentTime = 7.3;
    playAll();
    draw(clock);
    go();
  });

  addEventListener('resize', () => { size(); draw(clock); });

  let clock = 0, prev = 0, raf = 0, busy = 0, seen = true;
  const hush = () => { busy = performance.now() + 220; };
  addEventListener('scroll', hush, { passive: true });
  addEventListener('wheel', hush, { passive: true });
  addEventListener('touchmove', hush, { passive: true });

  window.__draws = 0;
  function tick(t) {
    raf = 0;
    if (document.hidden || !seen) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(t - prev, 100);
    if (t < busy) { pauseAll(); prev = t; return; }
    playAll();
    prev = t;
    clock += dt;
    draw(clock);
    window.__draws++;
  }
  function go() {
    if (!raf && seen && !document.hidden) {
      prev = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  document.addEventListener('visibilitychange', go);
  new IntersectionObserver(es => {
    seen = es[0].isIntersecting;
    if (seen) go();
    else { pauseAll(); if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  }).observe(cv);
})();
