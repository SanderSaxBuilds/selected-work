(()=>{
const root=document.documentElement,END=40;
/* the sun goes down: the light leans further and further, then it rests */
const mix=(a,b,k)=>a+(b-a)*k,ease=t=>{const x=Math.min(1,t/END);return 1-Math.pow(1-x,2.4)};
const wide=innerWidth>760,a0=wide?34:30,a1=wide?47:47;let from=0;try{from=+(sessionStorage.sun||'').split(' ')[0]||0}catch{}
const s=sun.move(document.body,t=>root.style.setProperty('--a',mix(a0,a1,ease(t)).toFixed(3)+'deg'),{end:END,from});
addEventListener('pagehide',()=>{try{sessionStorage.sun=s.t.toFixed(2)+' '+getComputedStyle(root).getPropertyValue('--a').trim()}catch{}});

/* The light under a cover. The cover pours out of its own bottom edge, 16 cells wide, and every cell gets longer and wider on its
   way, so far out four of them fill the light. One cell is one colour, every edge is hard. Drawn upright, the lean is one transform */
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const C=16,R=32,N=23,E=2.15,SPEED=.42,q=(a,b,x)=>{x=(x-a)/(b-a);return x<0?0:x>1?1:x*x*(3-2*x)};
const EDGE=[.93,1,.86,.965];                                    // it ends in four steps, one per wide cell
document.querySelectorAll('.light').forEach((cv,n)=>{
 const x=cv.getContext('2d'),P=cv.dataset.p.split(' ').map(c=>'#'+c),D=cv.dataset.d;let W=0,H=0;
 const size=()=>{const d=Math.min(devicePixelRatio||1,2),w=Math.round(cv.offsetWidth*d),h=Math.round(cv.offsetHeight*d);if(w===W&&h===H)return;cv.width=W=w;cv.height=H=h};
 const draw=t=>{
  if(!W)size();x.clearRect(0,0,W,H);
  const run=from>0||calm?1:q(-1.6,2.4,t),L=H*run,ph=t*SPEED+n*3,k0=Math.floor(ph),y=v=>L*(Math.exp(E*v)-1)/(Math.exp(E)-1);
  for(let i=0;i<=N;i++){                                        // near rows first, every next one covers the foot of the one before
   const v=(i+ph-k0-1)/N,y0=Math.max(0,y(v));if(v>=1)break;
   const a=q(.10,.34,v),b=q(.44,.72,v),r=(((i-k0-1)%R)+R)%R;
   let l=0,c=-1,h=H-y0;
   for(let j=0;j<C;j++){                                        // the first of two, then the first of four takes the place of the others
    const w=j%4===0?mix(1+a,4,b):j%4===2?(1+a)*(1-b):(1-a)*(1-b);if(w<.07)continue;
    const e=Math.round((l+w)*W/C),g=Math.round(l*W/C),m=+D[r*C+j];l+=w;if(e<=g)continue;
    x.fillStyle=P[m];x.fillRect(g,y0,e-g,h)}}
  for(let j=0;j<4;j++){const g=Math.round(j*W/4),f=Math.round(L*EDGE[(j+n)%4]);x.clearRect(g,f,Math.round((j+1)*W/4)-g,H-f)}
  x.clearRect(0,0,1,H);x.clearRect(W-1,0,1,H);                  // a bare pixel on both sides, so the leaning edges come out smooth
 };
 const m=sun.move(cv,draw,{from:0});let w0=innerWidth;addEventListener('resize',()=>{if(innerWidth!==w0){w0=innerWidth;size();draw(m.t)}});
});

/* the five small lights beside the word Albums: which one is in front */
const sw=document.querySelector('.swipe'),items=[...sw.children],pg=[...document.querySelectorAll('.pager a')];
const mark=()=>{const pad=parseFloat(getComputedStyle(sw).scrollPaddingLeft)||0;let b=0,m=1e9;
 items.forEach((e,i)=>{const d=Math.abs(e.offsetLeft-pad-sw.scrollLeft);if(d<m){m=d;b=i}});
 if(sw.scrollLeft+sw.clientWidth>=sw.scrollWidth-4)b=items.length-1;
 pg.forEach((e,i)=>i===b?e.setAttribute('aria-current','true'):e.removeAttribute('aria-current'))};
let to;sw.addEventListener('scroll',()=>{clearTimeout(to);to=setTimeout(mark,90)},{passive:true});mark();
pg.forEach((e,i)=>e.addEventListener('click',v=>{v.preventDefault();sw.scrollTo({left:items[i].offsetLeft-(parseFloat(getComputedStyle(sw).scrollPaddingLeft)||0),behavior:calm?'auto':'smooth'})}));
})();
