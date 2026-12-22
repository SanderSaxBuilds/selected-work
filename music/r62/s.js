(()=>{
const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)],B=document.body,P=$('#pager'),R=[...P.children],room=$('#room'),shelf=$('#shelf'),S=$$('a',shelf);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,wide=matchMedia('(min-width:900px) and (min-aspect-ratio:1/1)');
let cur=START,X=[],busy=0,lock=0;
/* pack the covers: whole, no gaps, singles together, albums together, as big as this screen allows */
function pack(){const w=$('.wall');if(!w||window.fit)return;const all=w.parentNode,W=all.clientWidth,H=all.clientHeight-$('.foot').offsetHeight-Math.max(84,Math.min(170,innerHeight*.13)),L=30;let best;
 for(const s of TILES.s)for(const a of TILES.a){let c;
  if(W<H*1.15){const hs=W*s[1]/s[0],ha=W*a[1]/a[0];c={h:hs+ha+2*L,w:W,s,a,us:W/s[0],ua:W/a[0],ax:0,ay:hs+L}}
  else{let h=H-L,k=s[0]/s[1]+a[0]/a[1];h=Math.min(h,W/k);c={h:h+L,w:h*k,s,a,us:h/s[1],ua:h/a[1],ax:h*s[0]/s[1],ay:0}}
  if(c.h>H+1)continue;const min=Math.min(...s[2].map(t=>t[2]*c.us),...a[2].map(t=>t[2]*c.ua)),area=(c.h-L*(c.ay?2:1))*c.w,big=Math.max(...s[2].map(t=>t[2]*c.us));
  c.v=area/(W*H)*.7+Math.min(min/Math.min(W,H),.26)*2.2+Math.min(big/Math.min(W,H),.6)*.3;if(!best||c.v>best.v)best=c}
 if(!best){best={h:W*2.2,w:W,s:TILES.s[0],a:TILES.a[0],us:1,ua:1,ax:0,ay:0}}
 w.style.cssText=`width:${best.w}px;height:${best.h}px`;const h=$$('h2',w);h[0].style.cssText='left:0;top:0';h[1].style.cssText=`left:${best.ax}px;top:${best.ay}px`;
 for(const [g,t,u,ox,oy] of [['.s',best.s,best.us,0,L],['.a',best.a,best.ua,best.ax,best.ay+L]]){const T=[...t[2]].sort((p,q)=>q[2]-p[2]||p[1]-q[1]||p[0]-q[0]);
  $$(g,w).forEach((e,i)=>{const [x,y,z]=T[i],l=Math.round(ox+x*u),r=Math.round(ox+(x+z)*u),p=Math.round(oy+y*u),b=Math.round(oy+(y+z)*u);e.style.cssText=`left:${l}px;top:${p}px;width:${r-l}px;height:${b-p}px`;$('img',e).sizes=r-l+'px'})}}
const measure=()=>{X=R.map(e=>e.offsetLeft+e.offsetWidth/2-P.clientWidth/2);X[0]=0},rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),G=ROOMS.map(rgb);
const pos=()=>{const s=P.scrollLeft;for(let i=0;i<X.length-1;i++)if(s<X[i+1])return i+Math.max(0,(s-X[i])/(X[i+1]-X[i]));return X.length-1};
function paint(){const p=pos(),i=Math.min(p|0,G.length-1),j=Math.min(i+1,G.length-1),t=p-i;room.style.backgroundColor=$('#bar').style.backgroundColor=`rgb(${G[i].map((v,k)=>Math.round(v+(G[j][k]-v)*t))})`;const n=Math.round(p);if(n!==cur){const o=cur;cur=n;mark();setTimeout(()=>{if(cur!==o&&R[o])R[o].scrollTop=0},500)}}
function mark(){B.classList.toggle('whole',WALL&&cur===0);S.forEach((a,i)=>{const on=i===cur-(WALL?1:0);a.classList.toggle('on',on);on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')})}
const url=()=>{const u=new URL(PATHS[cur],ROOTURL);const h0=new URL(PATHS[0],ROOTURL).pathname;if(location.pathname!==u.pathname)history[location.pathname===h0?'pushState':'replaceState'](null,'',u.pathname+location.search);document.title=TITLES[cur]};
let idle,raf;P.addEventListener('scroll',()=>{B.classList.add('busy');cancelAnimationFrame(raf);raf=requestAnimationFrame(paint);clearTimeout(idle);idle=setTimeout(()=>{B.classList.remove('busy');paint();url()},220)},{passive:true});
const go=(i,how)=>{i=Math.max(0,Math.min(R.length-1,i));P.scrollTo({left:X[i],behavior:how||(calm?'instant':'smooth')})};
/* pick a cover up out of the wall, put it back */
function lift(from,to,i,push){const run=()=>{if(from)from.style.viewTransitionName='';go(i,'instant');paint();if(to)to.style.viewTransitionName='sleeve'};
 if(push)history.pushState(null,'',new URL(PATHS[i],ROOTURL).pathname+location.search);
 if(!document.startViewTransition||calm){go(i,'instant');paint();url();return}
 if(from)from.style.viewTransitionName='sleeve';const v=document.startViewTransition(run);v.finished.catch(()=>{}).then(()=>{[from,to].forEach(e=>e&&(e.style.viewTransitionName=''));url()});v.ready.catch(()=>{})}
const tile=i=>$(`.wall [data-i="${i}"] .m,.wall [data-i="${i}"] img`),front=i=>R[i]&&$('.front,.sheet',R[i]);
const home=()=>{if(WALL&&cur)lift(front(cur),tile(cur),0,true)};
$$('.wall [data-i]').forEach(a=>a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();const i=+a.dataset.i;lift(tile(i),front(i),i,true)}));
$$('[data-home]').forEach(b=>b.addEventListener('click',e=>{if(WALL){e.preventDefault();home()}}));
addEventListener('popstate',()=>{const i=PATHS.findIndex(p=>new URL(p,ROOTURL).pathname===location.pathname);if(i<0||i===cur)return;i?lift(tile(i),front(i),i):lift(front(cur),tile(cur),0)});
/* flip along the shelf */
let on=0;const flip=e=>{const r=shelf.getBoundingClientRect(),i=Math.max(0,Math.min(S.length-1,Math.floor((e.clientX-r.left)/r.width*S.length)));go(i+(WALL?1:0),'instant')};
shelf.addEventListener('pointerdown',e=>{if(e.button)return;on=1;moved=0;shelf.setPointerCapture(e.pointerId)});
let moved=0;shelf.addEventListener('pointermove',e=>{if(on){moved=1;flip(e)}});['pointerup','pointercancel'].forEach(t=>shelf.addEventListener(t,e=>{if(on&&!moved&&t==='pointerup'){const a=document.elementFromPoint(e.clientX,e.clientY)?.closest('#shelf a');a&&go(S.indexOf(a)+(WALL?1:0),Math.abs(S.indexOf(a)+(WALL?1:0)-cur)>1?'instant':0)}on=0}));
shelf.addEventListener('click',e=>{if(e.detail)e.preventDefault();else{const a=e.target.closest('a');if(a){e.preventDefault();go(S.indexOf(a)+(WALL?1:0))}}});
/* mouse: drag, wheel, keys, and the neighbour at the edge */
let d=null;P.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;d={x:e.clientX,s:P.scrollLeft,m:0,c:cur}});
addEventListener('pointermove',e=>{if(!d)return;const k=e.clientX-d.x;if(!d.m&&Math.abs(k)<6)return;if(!d.m){d.m=1;P.classList.add('drag')}P.scrollLeft=d.s-k});
addEventListener('pointerup',e=>{if(!d)return;const q=d;d=null;if(!q.m)return;const k=e.clientX-q.x,n=Math.round(pos()),t=n!==q.c?n:Math.abs(k)>60?q.c-Math.sign(k):q.c;go(t);const f=()=>P.classList.remove('drag');'onscrollend' in window?P.addEventListener('scrollend',f,{once:true}):0;setTimeout(f,700);const eat=x=>{x.preventDefault();x.stopPropagation()};addEventListener('click',eat,true);setTimeout(()=>removeEventListener('click',eat,true),60)});
P.addEventListener('dragstart',e=>e.preventDefault());
P.addEventListener('click',e=>{const r=e.target.closest('#pager>*'),i=R.indexOf(r);if(i>=0&&i!==cur){e.preventDefault();e.stopPropagation();go(i)}},true);
P.addEventListener('wheel',e=>{if(!wide.matches||Math.abs(e.deltaY)<=Math.abs(e.deltaX)||e.ctrlKey)return;const b=e.target.closest('.scrolls');if(b&&b.scrollHeight>b.clientHeight+2)return;e.preventDefault();const n=Date.now();if(n-lock<420||Math.abs(e.deltaY)<8)return;lock=n;go(cur+Math.sign(e.deltaY))},{passive:false});
addEventListener('keydown',e=>{if(e.altKey||e.metaKey||e.ctrlKey)return;const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(k){e.preventDefault();go(cur+k)}else if(e.key==='Escape')home();else if(e.key==='Home'){go(0)}else if(e.key==='End')go(R.length-1)});
/* pinch out to see the whole lot */
let z=1;addEventListener('gesturechange',e=>{z=e.scale});addEventListener('gestureend',()=>{if(z<.75&&(visualViewport?.scale||1)<=1.01)home();z=1});
$$('.more').forEach(b=>b.addEventListener('click',()=>{b.closest('ul').classList.add('open');b.parentNode.remove()}));
addEventListener('load',()=>$$('img[loading]').forEach(i=>i.loading='eager'));
document.addEventListener('visibilitychange',()=>B.classList.toggle('away',document.hidden));
history.scrollRestoration='manual';window.fit&&fit();pack();measure();mark();go(cur,'instant');paint();document.title=TITLES[cur];B.classList.add('ok');
let w=innerWidth,h=innerHeight;addEventListener('resize',()=>{if(innerWidth===w&&Math.abs(innerHeight-h)<2)return;w=innerWidth;h=innerHeight;const c=cur;window.fit&&fit();pack();measure();go(c,'instant');paint()});
document.fonts&&document.fonts.ready.then(()=>{if(window.fit)fit()});
})()
