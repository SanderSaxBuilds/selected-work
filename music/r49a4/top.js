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
  front.src = 'burn.jpg'
  back.src = 'negative.jpg'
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
  // Red Proof. Keep the fine edge and the broad, late chroma exposure out of register.
  vec3 expose(vec2 p,float t,float wide){
    float x=p.x, y=p.y;
    float s=t*.077;
    float h=swell(vec2(x*6.6-.24*s,y*2.7+s*.21));
    float f=x+.09*sin(.66*s);
    float water=.10*cos(6.45*f+.72*s)+.05*h;
    vec2 q=vec2(.13+.61*x+.14*cos(.58*s)+.054*y,.09+y*.68+water+.126*sin(.79*s));
    vec3 neg=plate(B,q,vec2(304,120),.61);
    float press=smoothstep(.07,.39,.56-x+.15*cos(s*.88)+h*.34);
    neg*=.51-.19*press;
    // Pinch the original red edge, then let its broad chroma extend down and to the right.
    float off=.65+.20*sin(.63*s+.71);
    float X=(x-off)*mix(.97,1.28,wide);
    float skew=.41*sin(1.15*s+.2)+.41;
    float lean=X*skew+.39*X*X;
    float crease=.022*swell(vec2(x*18.-.3*s,y*5.6+.26*s));
    float v=y-.38-lean+.15*cos(s*.68)+.113*h+crease;
    float drag=X-.23*smoothstep(-.23,.14,X);
    vec2 flame=vec2(.53+drag+.125*y+.04*h,.43+.81*v+.048*sin(14.*X-.78*s));
    vec3 hot=plate(A,flame,vec2(144,88),.42);
    vec3 leak=plate(A,flame*vec2(.91,.93)+vec2(.012,-.068),vec2(144,88),.85);
    vec3 echo=plate(A,vec2(.45+X*.7+.22*cos(s*.7),.6+v*.92+water),vec2(144,88),.27);
    float inked=smoothstep(.26,.82,.45*hot.r+.55*leak.r);
    float lum=bell((x-off)*3.6)*bell((v+.02)*2.8);
    vec3 bed=neg*(.52+.57*bell((x-.13-.24*cos(s*.81))*4.5));
    vec3 red=hot*vec3(.83,.72,.76)+leak*vec3(.56,.07,.09);
    vec3 c=mix(bed,red,sat(lum*(inked+.3)));
    c+=vec3(1.,.28,.13)*max(0.,echo.r-.60)*.62*bell((v-.21)*4.2);
    screenInk=press*(.13+luma(neg))*2.3*smoothstep(-.38,.33,h+.07);
    return c+vec3(.033,.015,.021);
  }
  vec3 printFrame(vec2 p,float t,float wide){
    float h=swell(p*vec2(8.,2.)+vec2(-t*.029,t*.013));
    vec2 q=p+vec2(.005*h,.021*h);
    vec4 src=texture2D(raw,q);
    vec3 c=mix(src.rgb,texture2D(decoded,q).rgb,.69);
    vec2 screen=vec2((p.x+.007*h)*css.x,(p.y+.044*h)*css.y);
    vec2 g=mat2(.966,.259,-.259,.966)*screen/mix(4.7,7.2,wide);
    float rad=.015+.399*src.a;
    float ink=1.-smoothstep(rad-.08,rad+.08,length(fract(g)-.5));
    c+=ink*vec3(.91,.62,.73)*src.a;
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
  const quality = 9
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
    const blocks = width<900 ? [15, 9] : [31, 10]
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
