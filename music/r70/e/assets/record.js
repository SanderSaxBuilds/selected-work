const pair=document.querySelector('.pair')
const scene=pair.querySelector('.scene')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let visible=false, ready=false, touching=false, resting=true, timer
function sync(){
  scene.classList.toggle('live', ready && visible && resting && !touching && !document.hidden && !motion.matches)
}
function rest(){
  resting=false
  sync()
  clearTimeout(timer)
  timer=setTimeout(()=>{resting=true;sync()},210)
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(scene)
for(const type of ['scroll','wheel','touchmove'])window.addEventListener(type,rest,{capture:true,passive:true})
for(const type of ['touchstart','touchend','touchcancel'])window.addEventListener(type,e=>{
  touching=e.touches.length>0
  rest()
},{capture:true,passive:true})
document.addEventListener('visibilitychange',sync)
motion.addEventListener('change',sync)
window.addEventListener('pagehide',()=>scene.classList.remove('live'))
window.addEventListener('pageshow',sync)
Promise.all([...scene.querySelectorAll('img')].map(img=>img.decode())).then(()=>{ready=true;scene.classList.add('decoded');sync()}).catch(()=>{})
// Make both prints individually inspectable without navigating away.
for(const button of pair.children){
  const label=button.getAttribute('aria-label')
  function set(on){
    button.setAttribute('aria-pressed',on)
    button.setAttribute('aria-label',on?'Show both pictures':label)
    pair.classList.toggle('open',on)
    rest()
  }
  button.addEventListener('click',()=>set(!pair.classList.contains('open')))
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && button.getAttribute('aria-pressed')==='true')set(false)
  })
}
