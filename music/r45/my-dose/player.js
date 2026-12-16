(() => {
  'use strict'
  const $ = sel => document.querySelector(sel)
  const status = $('[role="status"]')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const canvas = $('canvas')
  const stage = $('.stage')
  const track = $('#record')
  let ready=false, frame=0, draw, w=0, h=0, ratio=1, distance=1, inView=true
  let start=0, last=0, p=0, c=0, settled=false
  // About one million pixels at most, fewer on a weak device: if frames keep running
  // long the budget steps down once and stays down.
  let budget=1000000, slow=0, slowSum=0
  function pace(dt){
    if(dt>.0195){
      slowSum+=dt
      if(++slow>=6&&budget>420000){
        budget=Math.max(400000,budget*Math.max(.4,Math.min(.8,(.0165/(slowSum/slow))**2)))
        slow=0;slowSum=0
        measure()
      }
    } else if(slow>0&&--slow===0)slowSum=0
  }
  const buffer=(width,height)=>{
    const surface=document.createElement('canvas')
    surface.width=width
    surface.height=height
    return surface
  }
  const image = file => new Promise((ok,no)=>{
    const img=new Image()
    img.onload=()=>img.decode().then(()=>ok(img),()=>ok(img))
    img.onerror=no
    img.src=file+'.webp'
  })
  function measure(){
    const rect=canvas.getBoundingClientRect()
    w=rect.width
    h=rect.height
    distance=Math.max(1,track.offsetHeight-stage.offsetHeight)
    ratio=Math.min(devicePixelRatio||1,1.5,Math.sqrt(budget/(w*h)))
    const width=Math.round(w*ratio), height=Math.round(h*ratio)
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width
      canvas.height=height
    }
    request(true)
  }
  function request(force){
    if(force===true){settled=false;last=0}
    if(!frame && ready && inView && !document.hidden) frame=requestAnimationFrame(render)
  }
  function render(now){
    frame=0
    if(!start) start=now
    const dt=last?Math.min(.05,(now-last)/1000):1/60
    if(last&&!reduced.matches)pace((now-last)/1000)
    last=now
    const target=reduced.matches?1:Math.min(1,Math.max(0,scrollY/distance))
    // Wheel steps glide: exponential approach, 0.12 s time constant.
    p+=(target-p)*(1-Math.exp(-dt/.12))
    if(Math.abs(target-p)<.0005||reduced.matches)p=target
    // At the end the eye snaps clear in about a fifth of a second.
    const clearTarget=p>=.985?1:0
    c+=(clearTarget-c)*(1-Math.exp(-dt/.06))
    if(Math.abs(clearTarget-c)<.002||reduced.matches)c=clearTarget
    const moving=!reduced.matches&&(p<.985||p!==target||c!==clearTarget)
    if(moving||!settled)draw(w,h,p,(now-start)/1000,ratio,c)
    settled=!moving
    if(moving)request()
    else last=0
  }
  async function init() {
    const set=matchMedia('(max-width:680px)').matches?'m':'e'
    const images=await Promise.all(Array.from({length:13},(_,i)=>image(set+i)))
    function mount(){
      draw=vision(canvas,reduced.matches,images,buffer)
      document.body.classList.add('enhanced')
      ready=true
      start=0
      measure()
    }
    mount()
    reduced.addEventListener('change',mount)
    new ResizeObserver(()=>measure()).observe(stage)
    new IntersectionObserver(entries=>{
      inView=entries[0].isIntersecting
      if(inView) request(true)
    }).observe(stage)
    addEventListener('scroll',()=>request(),{passive:true})
    document.addEventListener('visibilitychange',()=>request(true))
    addEventListener('pageshow',()=>request(true))
  }
  init().catch(()=>{
    document.body.classList.remove('enhanced')
    status.textContent='Still artwork. All listening links are available.'
  })
})()
