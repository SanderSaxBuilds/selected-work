/* Option 1 — Theatre Pull: two-pass WebGL shader.
   Pass 1 renders curved theatre-row bands, melted atlas color, rippled glass refraction, and a drifting dot-matrix into a low-res FBO.
   Pass 2 applies localized horizontal JPEG stretch, 4:2:0 chroma subsampling bleed, and real 2D 8x8 DCT block quantization + IDCT reconstruction.
   Clock advances only at rest (freezes 220ms on scroll/wheel/touchmove), ?at=seconds freezes a frame, window.__draws counts draws. */
(() => {
  const cv = document.getElementById('fx');
  if (!cv) return;
  const Q = new URLSearchParams(location.search), AT = Q.has('at') ? +Q.get('at') : null;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: AT !== null, powerPreference: 'low-power' });
  if (!gl) return;

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  /* Pass 1: Layered scene (atlas melt -> curved theatre bands -> rippled glass refraction -> dot-matrix -> drifting light) */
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
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}

vec3 tl(float q,vec2 p){
  vec2 m=abs(fract(p*.5)*2.-1.);
  m=.015+m*.97;
  return texture2D(T,(vec2(mod(q,4.),floor(q/4.))+m)/vec2(4.,2.),2.2).rgb;
}

/* Curved theatre-row bands with fine horizontal light streaks */
float pat(vec2 w,float c){
  float d=length(w-vec2(.35,-2.15));
  float b=smoothstep(.08,.92,sin(d*6.8+c*2.2));
  float st=.5+.5*sin(w.y*52.+sin(w.x*2.2)*1.4);
  return b*(.65+.35*st)*.94+.12*c;
}

/* Soot-black -> tarnished brass -> vermilion -> warm bone */
vec3 ramp(float f){
  vec3 a=vec3(.055,.045,.045);
  vec3 b=vec3(.34,.22,.11);
  vec3 c=vec3(.84,.14,.06);
  vec3 d=vec3(.96,.84,.72);
  return f<.36?mix(a,b,f/.36):f<.76?mix(b,c,(f-.36)/.4):mix(c,d,(f-.76)/.24);
}

void main(){
  vec2 uv=gl_FragCoord.xy/R;
  vec2 p0=vec2(uv.x*R.x/R.y,uv.y)*1.2;
  vec2 p=p0*vec2(.44,1.3);
  float s=t;

  /* Background layer: slow warped record atlas melt */
  vec2 q=vec2(fb(p*1.05+vec2(0.,s*.85)),fb(p*1.05+vec2(5.2,-s*.95)));
  vec2 r=vec2(fb(p*1.35+2.0*q+vec2(1.7-s*.8,9.2)),fb(p*1.35+2.0*q+vec2(8.3,2.8+s*.6)));

  /* Foreground layer: slow rippled glass height field bending what moves behind it */
  vec2 gp=p*.75+vec2(s*.2,-s*.14)+3.1;
  float L=fb(gp);
  vec2 nr=vec2(fb(gp+vec2(.035,0.))-L,fb(gp+vec2(0.,.035))-L)/.035;
  float sl=length(nr);

  vec2 w=p0*.28+.38*r+nr*.15+vec2(s*.26,-s*.08);
  vec3 cv1=tl(k.x,w*.75), cv2=tl(k.y,w*.84+q*.35);
  vec3 cov=mix(cv1,cv2,mx);
  float cl=dot(cov,vec3(.3,.59,.11));

  /* Chromatic refraction split along glass slope */
  vec2 disp=nr*.018+vec2(.005,0.);
  vec3 o=vec3(
    ramp(clamp(pat(w+disp,cl),0.,1.)).r,
    ramp(clamp(pat(w,cl),0.,1.)).g,
    ramp(clamp(pat(w-disp,cl),0.,1.)).b
  );
  /* Subtle warm-brass tint from atlas luminance */
  o=mix(o,o*vec3(.92,.96,1.08)+vec3(.02,.015,.0),smoothstep(1.5,3.2,sl)*.35);

  /* Drifting dot-matrix veil, also bent by the glass */
  float dm=smoothstep(.54,.72,fb(p*.42+vec2(-s*.26,s*.16)+11.4));
  vec2 cg=(gl_FragCoord.xy/max(px,.35)+nr*9.)/4.2;
  vec2 cf=fract(cg)-.5;
  float lu=dot(o,vec3(.3,.59,.11));
  float dot1=smoothstep(.35*sqrt(lu+.05)+.05,.35*sqrt(lu+.05)-.03,length(cf));
  o=mix(o,o*.28+dot1*vec3(.96,.76,.56)*(.35+lu),dm*.75);

  /* Wide slow light drifting across */
  float lx=fract(s*.032)*2.4-.7;
  float lt=exp(-pow((uv.x-lx)*2.1,2.));
  o*=.58+.64*lt+.16*cl;
  o+=lt*vec3(.045,.032,.022);

  /* Edge calm and subtle center-band vignette for wordmark legibility */
  float e=smoothstep(0.,.1,uv.x)*smoothstep(1.,.9,uv.x);
  o*=.62+.38*e;
  o*=1.-.18*smoothstep(.3,0.,abs(uv.y-.52));
  gl_FragColor=vec4(clamp(o,0.,1.),1.);
}`;

  /* Pass 2: Real 8x8 YCbCr DCT block quantization + 4:2:0 chroma bleed + subtle horizontal pixel pull */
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

  /* Localized horizontal pull: gentle stretch in slow-moving bands, calm elsewhere */
  float band=sin(uv.y*9.5+t*.35)*sin(uv.y*3.2-t*.18);
  float pullZone=smoothstep(.25,.85,band)*smoothstep(.15,.85,sin(uv.x*4.2+t*.22)*.5+.5);
  vec2 suv=uv;
  suv.x=mix(uv.x, floor(uv.x*BR.x*.42)/(BR.x*.42) + fract(uv.x*BR.x*.42)*0.35/(BR.x*.42), pullZone*.55);

  /* Coordinates in low-res JPEG buffer space */
  vec2 pos=suv*BR;
  vec2 blk=floor(pos/8.)*8.;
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

  /* Sample 4x4 grid across the 8x8 luma block (16 taps) */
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

  /* 2D DCT: C = D * Y * Dt */
  mat4 C=D*Y*Dt;

  /* Spatially varying JPEG quantization strength: calm in dark areas, crunchier in active zones */
  float dc=C[0][0]*.25;
  float qScale=mix(.065,.175,smoothstep(.08,.55,dc)+pullZone*.35);
  mat4 Qm=mat4(
    vec4(.45, .85, 1.35, 2.2),
    vec4(.85, 1.2, 1.85, 2.8),
    vec4(1.35,1.85,2.5,  3.6),
    vec4(2.2, 2.8, 3.6,  5.0)
  )*qScale;

  /* Quantize DCT coefficients (high frequencies collapse to 0 -> authentic Gibbs ringing) */
  C[0]=floor(C[0]/Qm[0]+.5)*Qm[0];
  C[1]=floor(C[1]/Qm[1]+.5)*Qm[1];
  C[2]=floor(C[2]/Qm[2]+.5)*Qm[2];
  C[3]=floor(C[3]/Qm[3]+.5)*Qm[3];

  /* Continuous 8x8 IDCT reconstruction at sub-block pixel (loc.x, loc.y) */
  float ax=(2.*loc.x+1.)*3.14159265/16.;
  float ay=(2.*loc.y+1.)*3.14159265/16.;
  vec4 bx=vec4(.5, .7071068*cos(ax), .7071068*cos(2.*ax), .7071068*cos(3.*ax));
  vec4 by=vec4(.5, .7071068*cos(ay), .7071068*cos(2.*ay), .7071068*cos(3.*ay));
  float yRec=dot(by,C*bx);

  /* 4:2:0 Chroma bleed: sample at 16x16 macroblock + slight horizontal chroma shift */
  vec2 cBlk=(floor(pos/16.)*16.+8.)/BR;
  vec2 cBlkR=(floor((pos+vec2(8.,0.))/16.)*16.+8.)/BR;
  vec3 ycc0=rgb2ycbcr(texture2D(S,clamp(cBlk,0.,1.)).rgb);
  vec3 ycc1=rgb2ycbcr(texture2D(S,clamp(cBlkR,0.,1.)).rgb);
  vec2 chroma=mix(ycc0.yz,ycc1.yz,.32);
  /* Heavy chroma quantization */
  chroma=floor(chroma*18.+.5)/18.;

  vec3 col=ycbcr2rgb(vec3(yRec,chroma));

  /* Subtle 8x8 block boundary seam + fine film grain */
  vec2 seam=step(vec2(7.1),loc);
  col*=1.-.035*max(seam.x,seam.y)*smoothstep(.05,.4,dc);
  col+=(h(gl_FragCoord.xy+fract(t)*10.)-.5)*.032;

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

  /* Low-res FBO for authentic scaled-up JPEG resolution */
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
    /* Low-res buffer: ~3.2x wider compression horizontally than vertically -> natural stretched low-res JPEG */
    bw = Math.max(16, Math.round(w / 3.4));
    bh = Math.max(16, Math.round(h / 2.2));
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
