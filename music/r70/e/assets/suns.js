// The scroll position owns selection. Only an explicit choice or restoration
// positions a reel. All drag, momentum and snap behaviour belongs to the UA.
const halves = [...document.querySelectorAll('.side')]
let fromRecord = false
try {
  const url = new URL(document.referrer)
  fromRecord = url.origin === location.origin && new URL('../',url).pathname === new URL('./',location.href).pathname
} catch {}
let initial = history.state?.suns
if(!initial && fromRecord) {
  try { initial = JSON.parse(sessionStorage.getItem('two-suns')) } catch {}
}
const picks = [1,0]

const mast = document.querySelector('.mast')
function remember(){
  history.replaceState({suns:picks},'')
  try {sessionStorage.setItem('two-suns',JSON.stringify(picks))} catch {}
}
for (const [index,panel] of halves.entries()){
  const roll = panel.querySelector('.roll')
  const slides = [...roll.children]
  const buttons = [...panel.querySelectorAll('.rail button')]
  const label = panel.querySelector('.caption a')
  const date = panel.querySelector('time')
  const ordinal = panel.querySelector('.counter span')
  let active = -1
  const position = i => i * (roll.getBoundingClientRect().width + 8)
  function sharpen(i){
    const img = slides[i]?.firstElementChild
    if(!img?.dataset.full) return
    const hi = new Image()
    hi.sizes = img.sizes
    hi.srcset = img.dataset.full
    hi.decode().then(()=>{
      img.srcset = hi.srcset
      delete img.dataset.full
    }).catch(()=>{})
  }
  function show(i){
    if(i === active || !slides[i])return
    const item = slides[i]
    active = picks[index] = i
    buttons.forEach((b,n)=>{
      b.setAttribute('aria-pressed',n===i)
      slides[n].inert = n!==i
      slides[n].firstElementChild.style.viewTransitionName = n===i?'cover-'+item.dataset.slug:'none'
    })
    label.href = item.getAttribute('href')
    label.textContent = item.getAttribute('aria-label')
    label.classList.toggle('long',item.dataset.slug==='face')
    date.textContent = item.dataset.date
    date.dateTime = item.dataset.iso
    ordinal.textContent = (i+1)+' of '+slides.length
    panel.style.cssText = item.dataset.paint
    mast.style.setProperty(index?'--right':'--left',panel.style.getPropertyValue(index?'--edge':'--light'))
    sharpen(i)
  }
  function choose(i){
    if(!slides[i])return
    show(i)
    roll.scrollLeft = position(i)
  }
  const start = slides[initial?.[index]]?initial[index]:picks[index]
  choose(start)
  // A full-page relayout can reset the native overflow boxes. Restore an
  // interrupted selection without steering an actual pan or its momentum.
  let panning=false
  let end
  const engage=()=>{panning=true;clearTimeout(end)}
  const settle=()=>{clearTimeout(end);end=setTimeout(()=>{panning=false},180)}
  for(const type of ['pointerdown','touchstart','touchmove','wheel','keydown']){
    roll.addEventListener(type,()=>{engage();if(type==='wheel'||type==='keydown')settle()},{passive:true})
  }
  for(const type of ['pointerup','pointercancel','touchend','touchcancel','scrollend']){
    roll.addEventListener(type,settle,{passive:true})
  }
  roll.addEventListener('scroll',()=>{
    if(!panning && active>0 && roll.scrollLeft===0 && roll.clientWidth) {
      roll.scrollLeft=position(active)
      return
    }
    if(panning)settle()
    const i = Math.round(roll.scrollLeft/position(1))
    if(i!==active && slides[i]) {show(i);remember()}
  },{passive:true})
  buttons.forEach((b,i)=>{
    b.addEventListener('click',()=>{choose(i);remember()})
    b.addEventListener('keydown',e=>{
      const j = ({ArrowUp:i-1,ArrowDown:i+1,Home:0,End:buttons.length-1})[e.key]
      if(buttons[j]){
        e.preventDefault()
        buttons[j].focus({preventScroll:true})
        choose(j)
        remember()
      }
    })
  })
  roll.addEventListener('keydown',e=>{
    const i=({ArrowLeft:active-1,ArrowRight:active+1,Home:0,End:slides.length-1})[e.key]
    if(slides[i]){
      e.preventDefault()
      if(e.target!==roll)roll.focus({preventScroll:true})
      choose(i)
      remember()
    }
  })
  new ResizeObserver(()=>{if(roll.clientWidth)choose(active)}).observe(roll)
}
remember()
