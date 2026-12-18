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
  front.src = 'enamel.jpg'
  back.src = 'cats-eye.jpg'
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
  // Blue Hour. The curve of an enamel road stripe folds over a passing bank of reflectors.
  vec3 enamel(vec2 p){return plate(A,p,vec2(184,96),.77);}
  vec3 expose(vec2 p,float t,float wide){
    float s=t*.082;
    float x=p.x,y=p.y;
    float a=.31+.17*cos(.63*s+.4);
    float b=.78+.14*sin(.72*s-.68);
    float sheet=swell(vec2(x*7.+s*.51,2.8*y-s*.31));
    float buckle=swell(vec2(x*10.-.38*s,4.*y+.26*s)+sheet);
    float rise=.09*sin(7.*x-.9+s*.62)+.059*sheet+.069*buckle;
    // Drag successive reflector faces into a narrow pool. Preserve the gaps between them.
    float k=.64+.105*sin(s*.94);
    float u=(x-k)*.58+.43+.075*sin(s*.87);
    float v=.66+.88*(y-.5+rise+.18*(x-.5))+.14*sin(s*.76-.2);
    float lane=bell((v-.65)*4.);
    u+=.032*sheet+.042*sin(v*5.+s*.7)+.011*buckle;
    u-=.088*smoothstep(.34,.48,u);
    vec2 traffic=vec2(u,v);
    vec3 amber=plate(B,traffic,vec2(264,80),.55);
    vec3 ghost=plate(B,traffic+vec2(.019,-.041),vec2(264,80),.55);
    float glow=bell((x-b)*4.5);
    vec3 c=(amber*.83+ghost*vec3(.34,.18,.03))*(.06+glow*(.18+1.1*lane));
    // A strip of whitened paint. Read the outside and inside of the same bend at different speeds.
    float cx=x-a+.16*(y-.45)+.044*sin(4.3*y+s*.78)+.041*buckle;
    float drift=.17+.16*cos(.49*s);
    float turn=cx*cx*1.38;
    float Y=y-.29+turn+rise*.91-.134*cos(.56*s)-.149*sheet+.089*buckle;
    vec2 w=vec2(.48+Y*.51,drift+cx*1.38+.033*sheet);
    float light=bell(cx*3.6);
    vec3 close=enamel(w);
    vec3 edge=enamel(w-vec2(.025,.061));
    vec3 trail=enamel(w*vec2(.95,.85)+vec2(-.10,.11));
    vec3 paint=close*vec3(.65,.74,.93)+edge*vec3(.01,.09,.44);
    paint+=trail*vec3(.09,.18,.56)*(.55+.42*cos(cx*16.+s*.65));
    c+=paint*(.04+light*1.18);
    vec2 curb=vec2(.17+y*.32+rise+.045*sin(.83*s),.04+.28*x+.041*sin(.65*s));
    c+=enamel(curb)*vec3(.09,.22,.45)*bell((x-.12)*6.)*bell((y-.56)*4.);
    // Glimpse the reverse edge in the right margin, from a different part of the marking.
    vec3 far=enamel(vec2(.45+.38*(1.-y)-.49*(x-b)+rise,.70-.9*(x-b)+.11*cos(s)));
    c+=far*vec3(.18,.27,.50)*bell((x-b-.09)*6.);
    return c*vec3(1.,.96,1.04)+vec3(.018,.019,.029);
  }
  vec3 printFrame(vec2 p,float t,float wide){
    float s=t*.082;
    float dent=swell(p*vec2(7.,3.3)+.6*s);
    vec2 q=p+vec2(.014*dent,.017*dent);
    vec2 f=fract(q*grid-.5);
    q+=.76*(smoothstep(vec2(.23),vec2(.77),f)-f)/grid;
    vec3 frame=texture2D(decoded,q).rgb;
    vec3 c=mix(texture2D(raw,q).rgb,frame,.81);
    vec3 displaced=texture2D(decoded,q+vec2(.013,.002)).rgb;
    c.b+=.35*(displaced.b-frame.b);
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
    const blocks = width<900 ? [14, 10] : [27, 12]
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
