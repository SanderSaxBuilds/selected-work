// The hub's Syne drawing and light stops, sized to the diary link.
// The clock accumulates idle time only. Entry pages hold one still frame.
(() => {
  const logo = document.querySelector('.brand')
  const canvas = logo.querySelector('canvas')
  const cx = canvas.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const entry = document.body.classList.contains('entry')
  const wide = matchMedia('(min-width: 901px) and (hover: hover)')
  let width, height, fs, visible = false, clock = 1800, last = 0, resume = 0, raf = 0
  const active = () => !document.hidden && visible && !entry && !reduce.matches
  function light(x1, y1, x2, y2, stops) {
    const fill = cx.createLinearGradient(x1, y1, x2, y2)
    for (const [pos, color] of stops) fill.addColorStop(pos, color)
    cx.fillStyle = fill
    cx.fillRect(0, 0, width, height)
  }
  function draw(t) {
    const y = height / 2 + fs * .02
    cx.clearRect(0, 0, width, height)
    cx.font = '800 ' + fs + 'px Syne'
    cx.textAlign = 'center'
    cx.textBaseline = 'middle'
    cx.fillStyle = '#fff'
    cx.fillText('SanderSax', width / 2, y)
    cx.globalCompositeOperation = 'source-in'
    light(0, y-fs*.52, 0, y+fs*.52, [[0,'#f8f3ea'],[.55,'#e6dfd2'],[1,'#bcb2a2']])
    cx.globalCompositeOperation = 'source-atop'
    const s = width * (.5 + .36 * Math.sin(t*.00058))
    light(s-width*.34,y-fs*.45,s+width*.34,y+fs*.45,
      [[0,'transparent'],[.3,'rgba(226,34,12,.42)'],[.52,'rgba(255,156,116,.55)'],[.74,'rgba(226,34,12,.32)'],[1,'transparent']])
    const r = width * (.5 + .32 * Math.cos(t*-.00041+2.1))
    light(r-width*.24,y+fs*.4,r+width*.24,y-fs*.4,
      [[0,'transparent'],[.45,'rgba(214,200,184,.42)'],[.56,'rgba(255,250,242,.72)'],[1,'transparent']])
    const x = (t*.055) % (width*1.45) - width*.22
    light(x-44,0,x+44,0,[[0,'rgba(255,252,246,0)'],[.5,'rgba(255,252,246,.5)'],[1,'rgba(255,252,246,0)']])
    cx.globalCompositeOperation = 'source-over'
    cx.lineWidth = .75
    cx.strokeStyle = 'rgba(248,243,234,.3)'
    cx.strokeText('SanderSax', width/2, y)
  }
  function resize() {
    const box = logo.getBoundingClientRect()
    width = box.width
    height = box.height
    fs = parseFloat(getComputedStyle(logo).fontSize)
    const ratio = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.ceil(width * ratio)
    canvas.height = Math.ceil(height * ratio)
    cx.scale(ratio, ratio)
    draw(clock)
  }
  function tick(now) {
    raf = 0
    if (!active()) return
    if (now < resume) last = now
    else if (now-last >= 40) {
      clock += Math.min(80, now-last) * .66
      last = now
      draw(clock)
    }
    raf = requestAnimationFrame(tick)
  }
  function start() {
    if (!raf && active()) raf = requestAnimationFrame(tick)
  }
  function quiet() { resume = performance.now() + 250 }
  for (const event of ['wheel','touchmove','scroll']) addEventListener(event, quiet, {passive: true})
  if (cx) document.fonts.load('800 32px Syne', 'SanderSax').then(fonts => {
    if (!fonts.length) return
    resize()
    logo.classList.add('ready')
    new ResizeObserver(resize).observe(logo)
    new IntersectionObserver(([item]) => { visible = item.isIntersecting; start() }).observe(logo)
    reduce.addEventListener('change', start)
    document.addEventListener('visibilitychange', start)
  })

  const print = document.querySelector('a.print')
  if (!print) return
  const rows = [...document.querySelectorAll('[data-art]')]
  function display(row) {
    if (row.classList.contains('current')) return
    const picture = document.createElement(row.dataset.art ? 'img' : 'span')
    if (row.dataset.art) { picture.alt = ''; picture.src = row.dataset.art }
    else { picture.className = 'numeral'; picture.textContent = row.dataset.day }
    print.replaceChildren(picture)
    print.href = row.href
    print.setAttribute('aria-label', row.querySelector('span').textContent)
    for (const item of rows) item.classList.toggle('current', item === row)
  }
  for (const row of rows) {
    row.addEventListener('pointerenter', () => {
      if (wide.matches && performance.now() > resume) display(row)
    })
    row.addEventListener('focus', () => { if (wide.matches) display(row) })
  }
  wide.addEventListener('change', () => display(rows[0]))
})()
