(() => {
  'use strict'
  const $ = sel => document.querySelector(sel)
  const song = document.body.dataset.song
  const title = $('h1').textContent
  const sound = $('audio')
  const button = $('.play')
  const status = $('[role="status"]')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const canvas = $('canvas')
  const stage = $('.stage')
  const track = $('#record')
  let playing = false
  let ready = false
  let timer = 0
  let draw
  let start
  let w, h, ratio, distance
  let lastY = -1
  let inView = true

  function setPlaying(value) {
    playing = value
    button.setAttribute('aria-pressed',String(value))
    button.setAttribute('aria-label',(value ? 'Pause ' : 'Play ') + title + ' preview')
    $('.call').textContent=value ? 'Pause' : 'Preview'
    if(!value) $('.elapsed').style.clipPath='inset(0 100% 0 0)'
    request(true)
  }
  button.hidden=false
  button.addEventListener('click',async () => {
    if (!sound.paused) { sound.pause(); return }
    status.textContent=''
    if (sound.ended) sound.currentTime=0
    try { await sound.play() }
    catch(e) { if(e.name!=='AbortError') status.textContent='The preview could not play. Use a streaming link.' }
  })
  sound.addEventListener('playing',()=>setPlaying(true))
  sound.addEventListener('pause',()=>setPlaying(false))
  sound.addEventListener('ended',()=>setPlaying(false))
  addEventListener('pagehide',()=>sound.pause())
  sound.addEventListener('timeupdate',()=>{
    if (playing && !reduced.matches) $('.elapsed').style.clipPath='inset(0 '+(100-100*sound.currentTime/mix.duration)+'% 0 0)'
  })

  const buffer=(width,height)=>{
    const surface=document.createElement('canvas')
    surface.width=width
    surface.height=height
    return surface
  }
  const image = file => new Promise((ok,no)=>{
    const img=new Image()
    img.onload=()=>ok(img)
    img.onerror=no
    img.src=file+'.webp'
  })
  function measure(){
    const rect=canvas.getBoundingClientRect()
    w=rect.width
    h=rect.height
    distance=track.offsetHeight-stage.offsetHeight
    const pixels=song==='my-dose'?1450000:2200000
    ratio=Math.min(devicePixelRatio||1,2.4,Math.sqrt(pixels/(w*h)))
    const width=Math.round(w*ratio), height=Math.round(h*ratio)
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width
      canvas.height=height
    }
    request(true)
  }
  function pulse() {
    if (!playing || !mix.beat || reduced.matches) return 0
    const ms=sound.currentTime*1000
    for(let i=mix.beat.length-1;i>=0;i--){
      const [hit,strength]=mix.beat[i]
      if(hit<=ms) return strength*Math.exp((hit-ms)/96)
    }
    return 0
  }
  function request(force=false){
    if (force) lastY=-1
    if(!timer && ready && inView && !document.hidden) timer=requestAnimationFrame(render)
  }
  function render(now){
    timer=0
    if(!inView||document.hidden) return
    if (!start) start=now
    const t=(now-start)/1000
    const y=Math.max(0,scrollY)
    const p=distance>0&&!reduced.matches ? Math.min(1,y/distance) : 1
    const animate=!reduced.matches && (
      song==='my-dose' && p<.985 ||
      song==='panned-out' && (t<2.8 || playing) ||
      song==='fantasy' && p>0 && p<1
    )
    if (lastY!==y || animate) draw(w,h,p,t,ratio,pulse())
    lastY=y
    if(animate) request()
  }
  async function init() {
    const frame=matchMedia('(max-width:680px)').matches?'m':'e'
    const imgs=song==='my-dose' ? Array.from({length:13},(_,i)=>frame+i) :
      song==='panned-out' ? ['bend','underpass','coast'] : []
    const images=await Promise.all(imgs.map(image))
    function mount(){
      if(song==='fantasy') draw=portrait(canvas,reduced.matches)
      if(song==='my-dose') draw=vision(canvas,reduced.matches,images,buffer)
      if(song==='panned-out') draw=panorama(canvas,reduced.matches,images,buffer)
      document.body.classList.add('enhanced')
      ready=true
      start=0
      measure()
      if(location.hash==='#services') $('#services').scrollIntoView()
    }
    mount()
    reduced.addEventListener('change',mount)
    const observer=new ResizeObserver(measure)
    observer.observe(stage)
    observer.observe(canvas)
    new IntersectionObserver(entries=>{
      inView=entries[0].isIntersecting
      if(inView) request(true)
    }).observe(stage)
    addEventListener('resize',measure)
    addEventListener('scroll',()=>request(),{passive:true})
    document.addEventListener('visibilitychange',()=>request(true))
    addEventListener('pageshow',()=>request(true))
  }
  init().catch(()=>{
    document.body.classList.remove('enhanced')
    status.textContent='Still artwork. All listening links are available.'
  })
})()
