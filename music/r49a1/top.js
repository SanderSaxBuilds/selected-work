/* Local JPEG exposures for #fx. The Syne canvas has its own, unchanged renderer. */
(() => {
  'use strict'
  const cv = document.getElementById('fx')
  if (!cv) return
  const query = new URLSearchParams(location.search)
  const at = query.has('at') ? Number(query.get('at')) : null
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches
  // For a still only, keep the exact pixels painted by the original chrome renderer.
  // Its canvas resets the clip when resized. Let it remeasure and paint first.
  if (at !== null) {
    const holdChrome = () => {
      if (document.getElementById('wordmark').classList.contains('live')) {
        document.getElementById('logo-stage').getContext('2d').clip(new Path2D())
      }
    }
    document.fonts.ready.then(holdChrome)
    addEventListener('resize',holdChrome)
  }
  const gl = cv.getContext('webgl', {
    alpha: false, antialias: false, depth: false, stencil: false,
    preserveDrawingBuffer: at !== null || still, powerPreference: 'low-power'
  })
  const front = new Image()
  const back = new Image()
  front.src = 'stalls.jpg'
  back.src = 'balcony.jpg'
  if (!gl) {
    cv.style.background = "linear-gradient(#0b080948,#0b0809ca),url('" + front.src + "') center / 160% 160%"
    return
  }

  const vertex = 'attribute vec2 pos; void main(){gl_Position=vec4(pos,0.,1.);}'
  const common = `
  precision highp float;
  uniform sampler2D A, B, raw, decoded;
  uniform vec2 res, css, grid;
  uniform float sec;
  float screenInk=0.;
  float sat(float x){ return clamp(x,0.,1.); }
  float bell(float x){return exp(-x*x);}
  float luma(vec3 x){return dot(x,vec3(.32,.56,.12));}
  float hash(vec2 p){
    vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float swell(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x), f.y)-.5;
  }
  // Resample the decoded JPEG. Hold part of each pixel, keep a soft subpixel edge in motion.
  vec3 plate(sampler2D tex, vec2 uv, vec2 dims, float hold){
    vec2 q=(1.-abs(mod(uv,2.)-1.))*dims-.5;
    vec2 f=fract(q);
    q=floor(q)+mix(f,smoothstep(vec2(.21),vec2(.79),f),hold)+.5;
    return texture2D(tex,q/dims).rgb;
  }
  // House Lights. Rows of velvet through a buckled print screen.
  vec3 expose(vec2 p,float t,float wide){
    float s=t*.092;
    float x=(p.x-.5)*mix(.77,1.,wide)+.5;
    float y=p.y;
    float f=x+.065*sin(s*.73)+.027*sin(s*1.71);
    float arc=.20*sin(6.4*f-1.2+.66*sin(.81*s))+.095*cos(13.*x+.83*s);
    float pool=bell((x-.70-.18*sin(s*.64))*5.6);
    float dent=swell(vec2(x*9.-.49*s,y*3.7+1.2+.34*s));
    float bend=arc+pool*(dent*.18+.026*sin(x*43.+s*1.16+y*10.));
    // A set of adjacent columns expands while the next image travels behind them.
    float drag=f-.16*smoothstep(.26,.54,f)+.09*smoothstep(.55,.66,f);
    vec2 st=vec2(.16+.78*drag+.027*dent, .25+y*.53+bend*.48+.076*sin(s*.62));
    vec3 seats=plate(A,st,vec2(320,104),.62);
    float strip=x+.18*sin(.71*s+1.1);
    float crease=.027*sin(x*17.-s*1.32+y*3.)+.038*swell(vec2(12.*strip,y*6.-.26*s));
    vec2 q=vec2(.36+strip*.35+.023*dent, .17+.59*y-.09*cos(s*.73)+bend*.74+crease);
    vec3 silk=plate(B,q,vec2(208,72),.36);
    vec3 split=plate(B,q+vec2(.007,.028+.04*pool*dent),vec2(208,72),.42);
    silk.rb=mix(silk.rb,split.rb,vec2(.52,.25));
    float beam=bell((y+.78*bend-.33-.19*cos(.66*s)) * 4.);
    float lamp=.22+1.1*bell((x-.23-.25*cos(.78*s))*5.)+.83*pool;
    float halfTone=smoothstep(-.33,.23,swell(vec2(3.6*x+.34*s,1.9*y-s*.22))+.055);
    float value=sat(.69*luma(seats)+.54*luma(silk));
    float lit=.15+.79*beam+.42*bell((y-.12+bend)*5.);
    vec3 c=seats*(.12+.73*lit)*lamp*(1.-.51*halfTone);
    c+=silk*(.09+.74*beam)*(.22+1.12*pool+.39*lamp);
    screenInk=halfTone*(.12+value)*(.24+.73*lit)*lamp;
    return c*vec3(.93,.78,.72)+vec3(.029,.016,.024);
  }
  vec3 printFrame(vec2 p,float t,float wide){
    float s=t*.092;
    vec2 b=p*vec2(8.,3.)+vec2(-.43*s,.19*s);
    float f=swell(b);
    float bend=swell(b*.59+f*.36);
    vec2 pos=p+vec2(.007*f,.025*bend);
    vec4 u=texture2D(raw,pos);
    vec3 c=mix(u.rgb,texture2D(decoded,pos).rgb,.77);
    vec2 g=(p*css+vec2(17.*f,25.*bend+10.*f)*mix(.55,1.,wide))/mix(4.3,6.4,wide);
    float rad=.03+.36*sqrt(u.a);
    float dots=1.-smoothstep(rad-.09,rad+.09,length(fract(g)-.5));
    c+=dots*vec3(1.,.67,.41)*u.a*.84;
    return c;
  }

  `
  const scene = common + `
  void main(){
    vec2 p=gl_FragCoord.xy/grid;
    float wide=smoothstep(2.8,5.9,css.x/css.y);
    vec3 col=expose(p,sec,wide);
    gl_FragColor=vec4(col,screenInk);
  }`
  const composite = common + `
  void main(){
    vec2 p=gl_FragCoord.xy/res;
    p.y=1.-p.y;
    float wide=smoothstep(2.8,5.9,css.x/css.y);
    vec3 col=printFrame(p,sec,wide);
    float pad=1.-smoothstep(.32,.43,abs(p.x-.5)*wide);
    float shade=bell((p.y-.49)*3.98)*pad;
    col*=1.-.56*shade;
    col*=1.-.47*smoothstep(.73,1.02,p.y);
    // Static fine emulsion, with no temporal grain over the quiet areas.
    float grain=hash(gl_FragCoord.xy)-.5;
    col+=grain*(.026+.047*sat(luma(col)*2.));
    gl_FragColor=vec4(max(vec3(.027,.019,.022),col),1.);
  }`

  function shader(type, source) {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    return s
  }
  // Two separable 8-point cosine transforms, then the two inverses.
  // Store each coefficient divided by eight so the scratch buffers fit in RGBA8.
  // A soft transition at the rounding threshold keeps slow shadows from popping.
  const transform = `
    precision highp float;
    uniform sampler2D src, qTable;
    uniform vec2 grid;
    const float zero=128./255.;
    float basis(float u,float x){
      return u==0. ? 1. : 1.41421356*cos(.3926990817*(x+.5)*u);
    }
    void main(){
      vec2 xy=gl_FragCoord.xy;
      vec2 cell=mod(floor(xy),8.);
      float k=dot(cell,AXIS);
      vec3 sum=vec3(0.);
      for(int i=0;i<8;i++){
        float j=float(i);
        vec3 v=texture2D(src,(xy+AXIS*(j-k))/grid).rgb;
        #ifdef FIRST
          float y=dot(v,vec3(.299,.587,.114));
          v=vec3(y-.5,(v.b-y)*.56433,(v.r-y)*.71327);
        #else
          v-=zero;
        #endif
        #ifdef INVERSE
          sum+=v*basis(j,k);
        #else
          sum+=v*(.125*basis(k,j));
        #endif
      }
      #ifdef QUANT
        vec3 stepSize=texture2D(qTable,(cell+.5)/8.).rgb*.125;
        vec3 bins=sum/stepSize;
        sum=(floor(bins)+smoothstep(vec3(.22),vec3(.78),fract(bins)))*stepSize;
      #endif
      #ifdef LAST
        vec3 rgb=vec3(sum.x+.5)+vec3(1.402*sum.z,-.344136*sum.y-.714136*sum.z,1.772*sum.y);
        gl_FragColor=vec4(rgb,1.);
      #else
        gl_FragColor=vec4(sum+zero,1.);
      #endif
    }`
  const lumaQ = [
    16,11,10,16,24,40,51,61, 12,12,14,19,26,58,60,55,
    14,13,16,24,40,57,69,56, 14,17,22,29,51,87,80,62,
    18,22,37,56,68,109,103,77, 24,35,55,64,81,104,113,92,
    49,64,78,87,103,121,120,101, 72,92,95,98,112,100,103,99
  ]
  const chromaQ = [
    17,18,24,47,99,99,99,99, 18,21,26,66,99,99,99,99,
    24,26,56,99,99,99,99,99, 47,66,99,99,99,99,99,99,
    ...Array(32).fill(99)
  ]
  const quality = 14
  const encodeStep = v => Math.max(1,Math.min(255,Math.round(v*50/quality)))
  const table = new Uint8Array(lumaQ.flatMap((v,i)=>{
    const uv = encodeStep(chromaQ[i])
    return [encodeStep(v),uv,uv,255]
  }))
  let ready = false, stages, targets, cols = 0, rows = 0
  function makeStage(source){
    const pg = gl.createProgram()
    gl.attachShader(pg, shader(gl.VERTEX_SHADER, vertex))
    gl.attachShader(pg, shader(gl.FRAGMENT_SHADER, source))
    gl.bindAttribLocation(pg,0,'pos')
    gl.linkProgram(pg)
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pg))
    gl.useProgram(pg)
    const uniform = name => gl.getUniformLocation(pg,name)
    for(const [name,unit] of Object.entries({A:0,B:1,qTable:2,src:3,raw:4,decoded:5})){
      gl.uniform1i(uniform(name),unit)
    }
    return {pg,time:uniform('sec'),resolution:uniform('res'),css:uniform('css'),grid:uniform('grid')}
  }
  function bind(i,tex){
    gl.activeTexture(gl.TEXTURE0+i)
    gl.bindTexture(gl.TEXTURE_2D,tex)
  }
  function texture(i,filter){
    const tex = gl.createTexture()
    bind(i,tex)
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D,key,filter)
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
    return tex
  }
  function upload() {
    gl.disable(gl.DITHER)
    const horizontal = '#define AXIS vec2(1.,0.)\n'
    const vertical = '#define AXIS vec2(0.,1.)\n'
    stages = [scene, horizontal+'#define FIRST\n'+transform,
      vertical+'#define QUANT\n'+transform,
      vertical+'#define INVERSE\n'+transform,
      horizontal+'#define INVERSE\n#define LAST\n'+transform,composite].map(makeStage)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    for (const [i,img] of [front,back].entries()) {
      texture(i,gl.LINEAR)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    }
    texture(2,gl.NEAREST)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,8,8,0,gl.RGBA,gl.UNSIGNED_BYTE,table)
    targets = Array.from({length:5},(_,i)=>({
      tex:texture(3,i===0||i===4?gl.LINEAR:gl.NEAREST),fb:gl.createFramebuffer()
    }))
    cols=rows=0
    ready = true
    size()
    go()
  }
  function size(){
    if (!ready) return
    const {width,height} = cv.getBoundingClientRect()
    const scale = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(460000 / Math.max(1,width*height)))
    const w = Math.max(1,Math.round(width*scale)), h = Math.max(1,Math.round(height*scale))
    if (cv.width !== w || cv.height !== h) {
      cv.width = w
      cv.height = h
    }
    const blocks = width<900 ? [20, 10] : [40, 11]
    if(cols!==blocks[0]*8 || rows!==blocks[1]*8){
      cols=blocks[0]*8
      rows=blocks[1]*8
      for(const {tex,fb} of targets){
        bind(3,tex)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,cols,rows,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
      }
      bind(4,targets[0].tex)
      bind(5,targets[4].tex)
    }
    for(const stage of stages){
      gl.useProgram(stage.pg)
      gl.uniform2f(stage.resolution,w,h)
      gl.uniform2f(stage.css,width,height)
      gl.uniform2f(stage.grid,cols,rows)
    }
    draw()
  }
  function draw(){
    gl.viewport(0,0,cols,rows)
    for(let i=0;i<stages.length;i++){
      const stage=stages[i]
      gl.useProgram(stage.pg)
      if(i>0&&i<5)bind(3,targets[i-1].tex)
      if(i===5)gl.viewport(0,0,cv.width,cv.height)
      gl.bindFramebuffer(gl.FRAMEBUFFER,targets[i]?.fb || null)
      gl.uniform1f(stage.time,clock/1000)
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
  }

  // r47b rest clock. Keep the 220 ms hold, advance on every refresh at rest.
  let clock = Number.isFinite(at) ? at*1000 : (still ? 1800 : 0)
  let prev = 0, raf = 0, busy = 0, seen = true
  const hush = () => { busy = performance.now()+220 }
  addEventListener('scroll',hush,{passive:true,capture:true})
  addEventListener('wheel',hush,{passive:true})
  addEventListener('touchmove',hush,{passive:true})
  window.__draws = 0
  function tick(t){
    raf = 0
    if (document.hidden || !seen || !ready) return
    raf = requestAnimationFrame(tick)
    const dt = Math.max(0,Math.min(t-prev,100))
    prev = t
    if (t < busy) return
    clock += dt
    draw()
    window.__draws++
  }
  function go(){
    if (at !== null || still || !ready || document.hidden || !seen) {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    } else if (!raf) {
      prev = performance.now()
      raf = requestAnimationFrame(tick)
    }
  }
  document.addEventListener('visibilitychange',go)
  new IntersectionObserver(es => {seen=es[0].isIntersecting; go()}).observe(cv)
  new ResizeObserver(size).observe(cv)
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;go()})
  cv.addEventListener('webglcontextrestored',upload)
  Promise.all([front.decode(),back.decode()]).then(upload)
})()
