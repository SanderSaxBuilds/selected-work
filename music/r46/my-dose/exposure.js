/* My Dose. One effect: the dose rises with the scroll. The exposures advance (two
   neighbours always crossfaded by the fractional part, never a hard swap) while the
   eyelids close in. p is the eased scroll progress of the first screen, 0 at the top.
   Nothing moves on its own, a frame is drawn only when p changes. WebGL, one pass. */
(() => {
  'use strict'
  const $ = sel => document.querySelector(sel)
  const status = $('[role="status"]')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const canvas = $('canvas')
  const stage = $('.stage')
  const gl = canvas.getContext('webgl2',{alpha:false,depth:false,stencil:false,antialias:false,powerPreference:'low-power'})
  let ready=false, frame=0, w=1, h=1, ratio=1, inView=true, last=0, p=-1, drawn=-1
  let program, u={}, textures=[], eyeTex
  const COUNT=13

  const fragment=`#version 300 es
precision highp float;
uniform sampler2D a,b,eye;
uniform vec2 res,dev;
uniform float fraction,side,angle,edgeTop,edgeBottom,lid;
uniform vec2 anchor,center;
out vec4 o;
float closeLid(vec2 P,float edge){
  if(P.y<edge+1.) return 1.;
  float y=(P.y-edge)/lid;
  return y<1. ? texture(eye,vec2(P.x/res.x,y)).a : 0.;
}
void main(){
  vec2 P=vec2(gl_FragCoord.x,dev.y-gl_FragCoord.y)/dev*res;
  vec2 d=P-anchor;
  float c=cos(-angle),s=sin(-angle);
  d=vec2(c*d.x-s*d.y,s*d.x+c*d.y);
  vec2 uv=(d+center*side)/side;
  vec3 col=mix(texture(a,uv).rgb,texture(b,uv).rgb,fraction);
  vec3 ground=vec3(5.,5.,6.)/255.;
  col=mix(col,ground,closeLid(P,edgeTop));
  col=mix(col,ground,closeLid(res-P,edgeBottom));
  o=vec4(col,1.);
}`

  // A broken oblique lash line, soft at the centre, heavy at the temples.
  function eyelid(){
    const shade=document.createElement('canvas')
    shade.width=768;shade.height=384
    const c=shade.getContext('2d')
    for(let x=0;x<768;x++) {
      const v=x/384-1
      const e=185+155*v*v+18*v+4*Math.cos(v*14)+1.36*Math.sin(1.4*x)
      const ink=c.createLinearGradient(0,e-97,0,e+46)
      ink.addColorStop(0,'#050506')
      ink.addColorStop(.59,'rgba(5,5,6,.9)')
      ink.addColorStop(.79,'rgba(5,5,6,.35)')
      ink.addColorStop(1,'rgba(5,5,6,0)')
      c.fillStyle=ink
      c.fillRect(x,0,1,384)
    }
    return shade
  }
  function texture(src){
    const t=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,t)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)
    return t
  }
  function build(){
    program=gl.createProgram()
    for(const [kind,src] of [[gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'],[gl.FRAGMENT_SHADER,fragment]]){
      const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(program,s)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    for(const k of ['a','b','eye','res','dev','fraction','side','angle','edgeTop','edgeBottom','lid','anchor','center'])u[k]=gl.getUniformLocation(program,k)
    gl.uniform1i(u.a,0);gl.uniform1i(u.b,1);gl.uniform1i(u.eye,2)
  }
  function draw(p){
    // The visible part of the hero's scroll carries the whole dose.
    const q=Math.min(1,p/.8)
    const intensity=Math.min(1,.151+.75*q)
    const i=Math.max(0,Math.min(COUNT-1.0001,intensity*(COUNT-1)))
    const lo=Math.floor(i)
    const phone=w/h<.88
    const side=Math.max(w*1.06,h*(phone?1.08:1.11))*(1+.17*intensity)
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,exposure(lo))
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,exposure(lo+1))
    gl.uniform1f(u.fraction,i-lo)
    gl.uniform1f(u.side,side)
    gl.uniform1f(u.angle,.03*q)
    gl.uniform2f(u.anchor,w*.5,h*.48)
    gl.uniform2f(u.center,phone?.474:.498,phone?.503:.494)
    const lid=.54*h
    const edge=h*(.076+.301*q**1.58)-lid*.5
    gl.uniform1f(u.lid,lid)
    gl.uniform1f(u.edgeTop,edge)
    gl.uniform1f(u.edgeBottom,edge+h*(.05-.035*q))
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  const image = file => new Promise((ok,no)=>{
    const img=new Image()
    img.onload=()=>img.decode().then(()=>ok(img),()=>ok(img))
    img.onerror=no
    img.src=file+'.webp'
  })
  const target=()=>reduced.matches?.35:Math.min(1,Math.max(0,scrollY/Math.max(1,h)))
  function measure(){
    w=stage.clientWidth
    h=stage.clientHeight
    // About 0.65 million pixels at most, DPR capped at 1.5. The footage is soft and grainy.
    const r=Math.min(devicePixelRatio||1,1.5,Math.sqrt(650000/(w*h)))
    const width=Math.round(w*r), height=Math.round(h*r)
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width
      canvas.height=height
    }
    ratio=r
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
    if(Math.abs(goal-p)<.0005)p=goal
    if(p!==drawn){draw(p);drawn=p}
    if(p!==goal){last=now;request()}
    else last=0
  }
  let images
  // Exposures go to the GPU one at a time: the two in view at once, the rest in idle
  // moments after load, so no single upload blocks the page for long.
  function exposure(k){
    if(!textures[k]){gl.activeTexture(gl.TEXTURE3);textures[k]=texture(images[k])}
    return textures[k]
  }
  function warm(){
    let next=0
    while(next<COUNT&&textures[next])next++
    if(next>=COUNT||!ready)return
    exposure(next)
    setTimeout(warm,60)
  }
  function setup(){
    build()
    textures=[]
    gl.activeTexture(gl.TEXTURE2)
    eyeTex=texture(eyelid())
    ready=true
    p=-1
    measure()
    document.body.classList.add('enhanced')
    setTimeout(warm,300)
  }
  async function init() {
    if(!gl)throw Error('no webgl2')
    const set=matchMedia('(max-width:680px)').matches?'m':'e'
    images=await Promise.all(Array.from({length:COUNT},(_,i)=>image(set+i)))
    setup()
    reduced.addEventListener('change',()=>{p=-1;drawn=-1;request()})
    new ResizeObserver(()=>measure()).observe(stage)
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
