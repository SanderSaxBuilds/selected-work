/* Panned Out. One effect: the camera pans out. The two etched plates (the road square
   and the wide coast) are printed once, fully inked, then handed to WebGL as two
   textures. Scrolling the first screen pulls the camera back from the bend to the
   whole coast. Nothing is stroked while scrolling, a frame is one textured pass,
   drawn only when the eased progress changes. */
(() => {
  'use strict'
  const $ = sel => document.querySelector(sel)
  const status = $('[role="status"]')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const canvas = $('canvas')
  const stage = $('.stage')
  const gl = canvas.getContext('webgl2',{alpha:false,depth:false,stencil:false,antialias:false,powerPreference:'low-power'})
  const GROUND='#0e0e0c'
  // World rectangles of the two printed plates.
  const ROAD={x:0,y:0,w:1000,h:1000}, COAST={x:-2270,y:-1770,w:5540,h:3980}
  const FEATHER=170
  const limit = n => Math.max(0,Math.min(1,n))
  const ease = (a,b,n) => { n=limit((n-a)/(b-a)); return n*n*(3-2*n) }
  let ready=false, frame=0, w=1, h=1, inView=true, last=0, p=-1, drawn=-1
  let program, u={}, plates

  const fragment=`#version 300 es
precision highp float;
uniform sampler2D road,coast;
uniform vec2 res,dev,pivot,cam;
uniform float scale;
out vec4 o;
const vec3 ground=vec3(14.,14.,12.)/255.;
void main(){
  vec2 P=vec2(gl_FragCoord.x,dev.y-gl_FragCoord.y)/dev*res;
  vec2 world=(P-pivot)/scale+cam;
  vec2 cu=(world-vec2(${COAST.x}.,${COAST.y}.))/vec2(${COAST.w}.,${COAST.h}.);
  vec3 col=ground;
  if(all(greaterThanEqual(cu,vec2(0.)))&&all(lessThanEqual(cu,vec2(1.))))col=texture(coast,cu).rgb;
  // The road square fades into the coast at its edges, so no seam shows.
  vec2 e=min(world,vec2(${ROAD.w}.)-world);
  float a=smoothstep(0.,${FEATHER}.,min(e.x,e.y));
  if(a>0.)col=mix(col,texture(road,world/${ROAD.w}.).rgb,a);
  o=vec4(col,1.);
}`

  // Print a plate: the base hatching, then every tenth accent mark, as in the finished r45 plate.
  function print(rect,img,px,lines,width){
    const surface=document.createElement('canvas')
    surface.width=Math.round(rect.w*px);surface.height=Math.round(rect.h*px)
    const c=surface.getContext('2d',{alpha:false,willReadFrequently:true})
    c.fillStyle=GROUND
    c.fillRect(0,0,surface.width,surface.height)
    c.drawImage(img,0,0,surface.width,surface.height)
    c.setTransform(px,0,0,px,-rect.x*px,-rect.y*px)
    c.lineCap=c.lineJoin='round'
    c.lineWidth=width
    for(let i=0;i<lines.length;i+=10){
      const pts=lines[i]
      c.strokeStyle=chalk[pts[0]>6?8:pts[0]>3?5:2]
      c.beginPath()
      c.moveTo(pts[2]/2,pts[3]/2)
      for(let j=4;j<pts.length;j+=2)c.lineTo(pts[j]/2,pts[j+1]/2)
      c.stroke()
    }
    return surface
  }
  function texture(unit,src){
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)
    gl.generateMipmap(gl.TEXTURE_2D)
  }
  function setup(){
    program=gl.createProgram()
    for(const [kind,src] of [[gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'],[gl.FRAGMENT_SHADER,fragment]]){
      const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(program,s)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    for(const k of ['road','coast','res','dev','pivot','cam','scale'])u[k]=gl.getUniformLocation(program,k)
    texture(0,plates[0]);texture(1,plates[1])
    gl.uniform1i(u.road,0);gl.uniform1i(u.coast,1)
    ready=true
    p=-1
    measure()
    document.body.classList.add('enhanced')
  }
  function draw(p){
    // The pull back is finished a little before the first screen has left.
    const q=limit(p/.72)
    const mobile=w/h<.97
    const cw=mobile?360:685
    const end=mobile ? 2020 : Math.min(4700,2740*w/h)
    const travel=q*(1.13-.13*q)
    const scale=w/((cw*Math.pow(end/cw,travel)))
    // The vanishing point drifts down a little so it stays in the part still on screen.
    const center=h*((mobile?.494:.52)-.014*travel+.2*ease(0,1,p))
    gl.uniform1f(u.scale,scale)
    gl.uniform2f(u.pivot,w/2,center)
    gl.uniform2f(u.cam,574-74*ease(0,.82,q),259+241*ease(.12,.95,q))
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  const image = file => new Promise((ok,no)=>{
    const img=new Image()
    img.onload=()=>img.decode().then(()=>ok(img),()=>ok(img))
    img.onerror=no
    img.src=file+'.webp'
  })
  const target=()=>reduced.matches?.35:limit(scrollY/Math.max(1,h))
  function measure(){
    w=stage.clientWidth
    h=stage.clientHeight
    // About 0.8 million pixels at most, DPR capped at 1.5.
    const r=Math.min(devicePixelRatio||1,1.5,Math.sqrt(800000/(w*h)))
    const width=Math.round(w*r), height=Math.round(h*r)
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width
      canvas.height=height
    }
    gl.viewport(0,0,width,height)
    gl.uniform2f(u.res,w,h)
    gl.uniform2f(u.dev,width,height)
    drawn=-1
    request()
  }
  function request(){
    if(!frame && ready && inView && !document.hidden) frame=requestAnimationFrame(render)
  }
  function render(now){
    frame=0
    const dt=last?Math.min(.05,(now-last)/1000):1/60
    const goal=target()
    if(p<0||reduced.matches)p=goal
    // Wheel steps glide: exponential approach, 0.1 s time constant.
    else p+=(goal-p)*(1-Math.exp(-dt/.1))
    if(Math.abs(goal-p)<.0004)p=goal
    if(p!==drawn){draw(p);drawn=p}
    if(p!==goal){last=now;request()}
    else last=0
  }
  async function init() {
    if(!gl)throw Error('no webgl2')
    const [underpass,coast]=await Promise.all(['underpass','coast'].map(image))
    const small=matchMedia('(max-width:680px)').matches
    plates=[print(ROAD,underpass,small?1.6:2.048,road,1.12),print(COAST,coast,small?.4:.5,horizon,1.86)]
    setup()
    reduced.addEventListener('change',()=>{p=-1;drawn=-1;request()})
    new ResizeObserver(()=>{if(ready)measure()}).observe(stage)
    new IntersectionObserver(entries=>{
      inView=entries[0].isIntersecting
      if(inView){p=-1;request()}
    }).observe(stage)
    addEventListener('scroll',()=>request(),{passive:true})
    document.addEventListener('visibilitychange',()=>{last=0;request()})
    addEventListener('pageshow',()=>request())
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;cancelAnimationFrame(frame);frame=0;document.body.classList.remove('enhanced')})
    canvas.addEventListener('webglcontextrestored',()=>{try{setup()}catch(e){}})
  }
  init().catch(()=>{
    document.body.classList.remove('enhanced')
    status.textContent='Still artwork. All listening links are available.'
  })
})()
