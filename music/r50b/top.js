/* r50: Neon Sluice and Halftone, smaller blocks drawn wide so the picture reads as a stretched low-res jpeg.
   Based on Option 2 — Sluice & Halftone: two-pass WebGL shader.
   Pass 1 renders slow liquid-swoosh currents from the atlas behind a counter-moving ribbed glass lens and sparse halftone grid.
   Pass 2 applies subtle directional low-res upscale, isolated single-macroblock holds, 4:2:0 chroma bleed, and real 2D 8x8 DCT quantization.
   Clock advances only at rest (freezes 220ms on scroll/wheel/touchmove), ?at=seconds freezes a frame, window.__draws counts draws. */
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
uniform sampler2D T;
uniform float t, mx, px;
uniform vec2 R, k;

float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.02+vec2(2.3,7.1);a*=.5;}return s;}

vec3 tl(float q,vec2 p){
  vec2 m=abs(fract(p*.5)*2.-1.);
  m=.02+m*.96;
  return texture2D(T,(vec2(mod(q,4.),floor(q/4.))+m)/vec2(4.,2.),2.4).rgb;
}

/* Charcoal -> cold slate-steel -> oxblood/crimson -> pale chalk */
vec3 palette(float v, float cool){
  vec3 ch=vec3(.045,.048,.055);
  vec3 sl=vec3(.16,.21,.27);
  vec3 ox=vec3(.74,.11,.10);
  vec3 ck=vec3(.92,.88,.84);
  vec3 mid=mix(ox,sl,cool*.65);
  return v<.32?mix(ch,mid*.55,v/.32):v<.75?mix(mid*.55,mix(ox,ck,.2),(v-.32)/.43):mix(mix(ox,ck,.2),ck,(v-.75)/.25);
}

void main(){
  vec2 uv=gl_FragCoord.xy/R;
  vec2 p0=vec2(uv.x*R.x/R.y*1.00,uv.y);
  float s=t;

  /* Background layer: slow liquid swoosh flowing right-to-left */
  vec2 flow=p0*vec2(.38,1.15)+vec2(-s*.24,s*.06);
  float f1=fb(flow*1.2);
  float f2=fb(flow*1.6+vec2(f1*2.1,-f1*1.4)+vec2(s*.18,4.1));
  float swoosh=sin((p0.y*3.2+f2*2.6-p0.x*.35)*2.4);
  swoosh=smoothstep(-.25,.88,swoosh);

  /* Midground: melted atlas texture carried by the swoosh */
  vec2 aw=p0*.25+vec2(f1,f2)*.42+vec2(-s*.15,s*.07);
  vec3 cov=mix(tl(k.x,aw),tl(k.y,aw*1.12+vec2(.3,.2)),mx);
  float cl=dot(cov,vec3(.3,.59,.11));

  /* Foreground layer: counter-moving ribbed glass lens (drifts left-to-right) */
  vec2 gp=p0*vec2(.55,1.4)+vec2(s*.19,s*.09);
  float rib=sin(p0.x*5.5-s*.7+fb(gp)*3.2)*.5+.5;
  float lensH=fb(gp*1.3)+rib*.35;
  vec2 nr=vec2(
    fb((gp+vec2(.04,0.))*1.3)-fb(gp*1.3),
    fb((gp+vec2(0.,.04))*1.3)-fb(gp*1.3)
  )/.04;

  /* Refracted split: red and slate-blue shift in opposite directions across the ribs */
  float vR=clamp(swoosh*(.72+.28*rib)+cl*.24+nr.x*.12,0.,1.);
  float vG=clamp(swoosh*(.72+.28*rib)+cl*.24,0.,1.);
  float vB=clamp(swoosh*(.72+.28*rib)+cl*.24-nr.x*.14,0.,1.);
  float coolMask=smoothstep(.35,.78,fb(p0*.45+vec2(s*.12,-s*.08)+6.3));

  vec3 o=vec3(
    palette(vR,coolMask).r,
    palette(vG,coolMask).g,
    palette(vB,coolMask).b
  );

  /* Sparse halftone dot-matrix veil in localized pockets */
  float hm=smoothstep(.56,.74,fb(p0*.55+vec2(s*.22,s*.14)+9.2));
  vec2 hg=(gl_FragCoord.xy/max(px,.35)+nr*7.)/4.6;
  vec2 hf=fract(hg)-.5;
  float lu=dot(o,vec3(.3,.59,.11));
  float dotM=smoothstep(.34*sqrt(lu+.06)+.05,.34*sqrt(lu+.06)-.03,length(hf));
  o=mix(o,o*.32+dotM*mix(vec3(.88,.76,.70),vec3(.65,.76,.88),coolMask)*(.38+lu),hm*.72);

  /* Wide unhurried spotlight */
  float lx=fract(s*.026+.35)*2.2-.6;
  float spot=exp(-pow((uv.x-lx)*1.9,2.));
  o*=.54+.68*spot+.15*cl;
  o+=spot*vec3(.025,.028,.038);

  /* Calm edges and subtle vertical breathing room behind wordmark */
  float e=smoothstep(0.,.09,uv.x)*smoothstep(1.,.91,uv.x);
  o*=.6+.4*e;
  o*=1.-.16*smoothstep(.28,0.,abs(uv.y-.5));
  gl_FragColor=vec4(clamp(o,0.,1.),1.);
}`;

  /* Pass 2: Real 8x8 YCbCr DCT quantization + isolated 1-block macroblock holds + chroma bleed */
  const FS_JPEG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D S;
uniform vec2 R, BR;
uniform float t;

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
  col+=(h(gl_FragCoord.xy+fract(t)*13.)-.5)*.03;

  gl_FragColor=vec4(col*.92,1.);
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
  for (const u of ['T', 't', 'mx', 'R', 'k', 'px']) US[u] = gl.getUniformLocation(prScene, u);
  const UJ = {};
  for (const u of ['S', 'R', 'BR', 't']) UJ[u] = gl.getUniformLocation(prJpeg, u);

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
    bw = Math.max(16, Math.round(w / 4.2));
    bh = Math.max(16, Math.round(h / 1.05));
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  const ORD = [1, 3, 0, 5, 2, 6, 4, 7];

  function draw(ms) {
    if (!ok) return;
    const ph = ms / 9000, i = Math.floor(ph), fr = ph - i, m = fr < .5 ? 0 : (fr - .5) / .5;
    const tt = (ms * .0002) % 600;

    /* Pass 1: Render layered scene into low-res FBO */
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, bw, bh);
    gl.useProgram(prScene);
    gl.enableVertexAttribArray(aScene);
    gl.vertexAttribPointer(aScene, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.uniform1i(US.T, 0);
    gl.uniform1f(US.t, tt);
    gl.uniform1f(US.mx, m * m * (3 - 2 * m));
    gl.uniform2f(US.k, ORD[i % 8], ORD[(i + 1) % 8]);
    gl.uniform2f(US.R, bw, bh);
    gl.uniform1f(US.px, sc);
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
    gl.uniform2f(UJ.R, w, h);
    gl.uniform2f(UJ.BR, bw, bh);
    gl.uniform1f(UJ.t, tt);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const im = new Image();
  im.decoding = 'async';
  im.onload = () => {
    atlasTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [p, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
    ]) gl.texParameteri(gl.TEXTURE_2D, p, v);
    ok = true;
    size();
    clock = AT !== null ? AT * 1000 : (still ? 1800 : 0);
    draw(clock);
    if (AT === null && !still) go();
  };
  im.src = 'liquid-atlas.webp';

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
    if (t < busy) { prev = t; return; }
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
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }).observe(cv);
})();
