(() => {
  'use strict'
  const $ = (s, el = document) => el.querySelector(s)
  const all = (s, el = document) => [...el.querySelectorAll(s)]
  const clock = $('.clock time')
  const bangkok = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  })
  function tick() {
    const now = new Date()
    clock.textContent = bangkok.format(now)
    clock.dateTime = now.toISOString()
    setTimeout(tick, 1020 - now.getMilliseconds())
  }
  tick()

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const canvas = $('.particles')
  // Only one live drawing surface. The point cloud was sampled from the
  // installed Syne 800 glyphs at build time, so the very first frame can move.
  async function arrive() {
    const logo = $('.logo'), dust = $('.dust')
    let raf, done = false
    function finish() {
      if (done) return
      done = true
      cancelAnimationFrame(raf)
      document.body.classList.add('settled')
      logo.style.removeProperty('opacity')
      dust.style.removeProperty('opacity')
      canvas.hidden = true
      canvas.width = canvas.height = 1
      canvas.style.display = 'none'
      reduced.removeEventListener('change', finish)
      window.removeEventListener('pagehide', finish)
    }
    if (reduced.matches || scrollY > 20) return finish()
    reduced.addEventListener('change', finish)
    window.addEventListener('pagehide', finish)
    try {
      const response = await fetch('assets/grains.bin')
      if (!response.ok) return finish()
      const uv = new Uint16Array(await response.arrayBuffer())
      if (done) return
      const rect = canvas.getBoundingClientRect()
      const box = logo.getBoundingClientRect()
      const small = rect.width < 760
      const zoom = Math.min(1.4, devicePixelRatio, 1540 / rect.width, 1090 / rect.height)
      const w = canvas.width = Math.round(rect.width * zoom)
      const h = canvas.height = Math.round(rect.height * zoom)
      const ctx = canvas.getContext('2d', {alpha:true, willReadFrequently:true})
      const frame = ctx.createImageData(w,h)
      const pixels = new Uint32Array(frame.data.buffer)
      const count = Math.min(uv.length / 2, small ? 5900 : 20000)
      const tx = new Float32Array(count), ty = tx.slice(), dx = tx.slice(), dy = tx.slice()
      const spin = tx.slice(), hold = tx.slice(), mix = tx.slice()
      const rnd = Math.random
      for (let i = 0; i < count; ++i) {
        const x = uv[i*2]/65535, y = uv[i*2+1]/65535
        tx[i] = (box.left - rect.left + x * box.width) * zoom
        ty[i] = (box.top - rect.top + y * box.height) * zoom
        dx[i] = rnd()*w - tx[i]
        dy[i] = rnd()*h - ty[i]
        hold[i] = rnd()*.35 + x*.11
        spin[i] = Math.sin(x*11 + y*2.8)*h*.143
        mix[i] = rnd()
      }
      const start = performance.now()
      const clamp = x => Math.max(0,Math.min(1,x))
      const smooth = x => (x=clamp(x),x*x*(3-2*x))
      function paint(now) {
        const s = Math.max(0, (now-start)/2450)
        if (s >= 1 || done) return finish()
        const lock = smooth((s-.36)/.61)
        const resolution = smooth((s-.35)/.56)
        dust.style.opacity = (.16+.84*resolution).toFixed(3)
        logo.style.opacity = lock.toFixed(3)
        pixels.fill(0)
        const fog = 1-smooth((s-.69)/.31)
        const tick = (now*.023)|0
        let seed = tick & 65535
        for (let i=0; i<count; i++) {
          seed=(Math.imul(seed,1664525)+1013904223)|0
          const p=clamp((s*1.30-hold[i]*.98)/.84)
          const ease=(1-p)*(1-p)*(1-p)*(1+p)
          const curl=4*ease*(1-ease)
          const x=(tx[i]+dx[i]*ease+curl*spin[i]+(seed>>25)*ease*.28)|0
          const y=(ty[i]+dy[i]*ease+curl*(spin[i]*.4+dx[i]*.09)+((seed&127)-64)*ease*.29)|0
          if (x<0 || x>=w-1 || y<0 || y>=h-1) continue
          const a=((47+mix[i]*181)*fog)|0, index=y*w+x
          pixels[index]=(a<<24)|0xdbedff
          if (mix[i]>.78) pixels[index+1]=pixels[index+w]=((a>>1)<<24)|0xcce4fc
          if (p<.8) {
            const extra = index + (seed>>23)*w + (seed&255) - 128
            if (extra>=0 && extra<pixels.length) pixels[extra]=((a>>1)<<24)|0xd3eaff
          }
        }
        ctx.putImageData(frame,0,0)
        raf = requestAnimationFrame(paint)
      }
      paint(start)
    } catch { finish() }
  }
  if (canvas) arrive()

  const audio = $('audio')
  const sound = $('.sound')
  const spine = $('.spine')
  const parts = all('.part')
  const releases = all('.release')
  let enabled = false, current = null, paused = null, active = null, animation, sequence = 0
  let lastPart = parts.find(el => el.dataset.src)
  function setSound(on) {
    enabled = on
    if (!sound) return
    sound.setAttribute('aria-checked', String(on))
    $('.mode',sound).textContent = on ? 'on' : 'off'
  }
  function mark(track, on) {
    if (!track) return
    const parent = spine || track
    parent.classList.toggle('playing',on)
    if (!spine) return
    const index = track.dataset.track
    for (const el of all('[data-track="'+index+'"], [data-entry="'+index+'"]')) {
      el.classList.toggle('picked',on)
      if (el.tagName !== 'BUTTON') continue
      el.setAttribute('aria-pressed',String(on))
      el.setAttribute('aria-label',el.getAttribute('aria-label').replace(/^(Play|Pause)/,on ? 'Pause' : 'Play'))
      const label = $('.play-text',el)
      if (label) label.textContent = on ? 'Pause preview' : 'Play preview'
    }
  }
  function stop(remember=false) {
    sequence++
    cancelAnimationFrame(animation)
    paused = remember===true && spine && !audio.ended ? current : null
    audio.pause()
    mark(current,false)
    current = null
  }
  async function play(el) {
    if (!el || !el.dataset.src || !enabled) return stop()
    if (el === current) return
    const resume = paused === el
    stop()
    current = el
    const id = sequence
    const needle = $('.needle',spine || el)
    const lo = +el.dataset.from, hi = +el.dataset.to
    if (!resume) audio.src = el.dataset.src
    function progress() {
      if (current !== el || id !== sequence) return
      const fraction = Math.min(1,(audio.currentTime/audio.duration)||0)
      needle.style.left = (100*(lo+(hi-lo)*fraction)).toFixed(4)+'%'
      animation=requestAnimationFrame(progress)
    }
    try {
      await audio.play()
      if (sequence !== id) return
      mark(el,true)
      progress()
    } catch (e) {
      if (id === sequence) { stop(); setSound(false) }
    }
  }
  audio.addEventListener('ended',stop)
  window.addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop() })
  if (sound) sound.addEventListener('click',()=>{
    setSound(!enabled)
    if (!enabled) stop(true)
    else play(spine ? lastPart : active)
  })

  if (spine) {
    for (const button of all('button[data-track]')) {
      button.addEventListener('click',()=>{
        const el=parts[+button.dataset.track]
        if (el===current) { stop(true); return }
        setSound(true)
        lastPart=el
        play(el)
      })
    }
    for (const part of parts) {
      const row = $('[data-entry="'+part.dataset.track+'"]')
      if (!row) continue
      const pair = (a,b) => {
        const toggle = on => b.classList.toggle('pointed',on)
        a.addEventListener('pointerenter',e=>{if (e.pointerType==='mouse') toggle(true)})
        a.addEventListener('pointerleave',()=>toggle(false))
        a.addEventListener('focusin',()=>toggle(true))
        a.addEventListener('focusout',()=>toggle(false))
      }
      pair(part,row)
      pair(row,part)
      if (!part.dataset.src) part.addEventListener('click',stop)
    }
    return
  }

  let armed = null, pointer = '', leaveTimer
  function tune(el) {
    clearTimeout(leaveTimer)
    if (el===active) return
    if (active) active.classList.remove('tuned')
    active=el
    if (active) {
      // Cue the featured track even when the listener keeps sound off.
      $('.needle',active).style.left = (100 * +active.dataset.from).toFixed(4)+'%'
      active.classList.add('tuned')
    }
    if (enabled && el) play(el)
    else stop()
  }
  function leave(el) {
    clearTimeout(leaveTimer)
    leaveTimer = setTimeout(()=>{
      if (el===active && armed!==el && !el.matches(':focus-visible')) tune(null)
    },85)
  }
  document.addEventListener('pointerdown',e=>{
    pointer=e.pointerType
    if (armed && !e.target.closest('.release,.sound')) {
      armed=null
      tune(null)
    }
  },true)
  document.addEventListener('keydown',e=>{
    pointer=''
    armed=null
    if (e.key==='Escape') { tune(null); document.activeElement.blur() }
  },true)
  for (const el of releases) {
    el.addEventListener('pointerenter',e=>{
      if (e.pointerType==='mouse') { armed=null; tune(el) }
    })
    el.addEventListener('pointerleave',e=>{
      if (e.pointerType==='mouse') leave(el)
    })
    el.addEventListener('focus',()=>{ if (!pointer || el.matches(':focus-visible')) tune(el) })
    el.addEventListener('blur',()=>leave(el))
    el.addEventListener('click',e=>{
      const type=e.pointerType || pointer
      if (e.detail && (type==='touch'||type==='pen') && armed!==el) {
        e.preventDefault()
        armed=el
        tune(el)
      }
    })
  }
})()
