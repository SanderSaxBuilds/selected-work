/* One clock for every moving light on the site.
   It runs on requestAnimationFrame only while the page is at rest. The moment something scrolls or a finger is
   down it stops where it is, and goes on 200 ms after everything is still. Off screen and hidden tabs do not count. */
(()=>{
const HOLD=200,subs=[],still=matchMedia('(prefers-reduced-motion:reduce)');
let until=0,down=0,raf=0,last=0;
const now=()=>performance.now();
const kick=()=>{if(!raf){last=0;raf=requestAnimationFrame(tick)}};
const hold=()=>{until=now()+HOLD;kick()};
function tick(n){raf=0;
 const held=down>0||n<until;
 let dt=last&&!held?Math.min(n-last,50)/1000:0;last=held?0:n;
 let alive=false;
 for(const s of subs){if(!s.on||s.t>=s.end)continue;alive=true;if(dt){s.t=Math.min(s.end,s.t+dt);s.draw(s.t)}}
 if(alive)raf=requestAnimationFrame(tick)}
addEventListener('scroll',hold,{capture:true,passive:true});
addEventListener('wheel',hold,{passive:true});
addEventListener('touchstart',e=>{down=e.touches.length;hold()},{passive:true});
for(const k of ['touchend','touchcancel'])addEventListener(k,e=>{down=e.touches.length;hold()},{passive:true});
addEventListener('keydown',e=>{if(/^(Arrow|Page|Home|End| )/.test(e.key))hold()});
document.addEventListener('visibilitychange',()=>{last=0;down=0;if(!document.hidden)kick()});
const io=new IntersectionObserver(es=>{for(const e of es)for(const s of subs)if(s.el===e.target)s.on=e.isIntersecting;kick()},{rootMargin:'40px'});
window.sun={
 /* el: what has to be on screen, draw(t): the picture at t seconds of rest, end: when it comes to rest, from: where to start */
 move(el,draw,{end=Infinity,from=0}={}){
  const s={el,draw,end,t:from,on:false};
  if(still.matches){draw(s.t=isFinite(end)?end:from);return s}
  subs.push(s);draw(from);io.observe(el);return s},
 state:()=>({running:!!raf,held:down>0||now()<until,subs:subs.map(s=>+s.t.toFixed(3))}),
 seek(t){for(const s of subs){s.t=Math.min(t,s.end);s.draw(s.t)}}
};
})();
/* a tapped cover travels into the next page. Only that one cover carries the name, only for that moment */
(()=>{
const name=(e,n)=>{if(e)e.style.viewTransitionName=n};
let t;const clear=()=>{name(t,'');name(document.querySelector('.obj'),'');t=null};
addEventListener('click',e=>{const a=e.target.closest?.('a[data-slug]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;clear();name(document.querySelector('.obj'),'none');t=a.querySelector('.cover');name(t,'cover')});
addEventListener('pageswap',e=>{e.viewTransition?.finished.then(clear,clear)});
addEventListener('pageshow',e=>{if(e.persisted)clear()});
})();
