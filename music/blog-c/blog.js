// The background follows the line you point at, or the line in view once scrolling stops.
const links=[...document.querySelectorAll('.posts a')],pics={};
document.querySelectorAll('.pic').forEach(p=>pics[p.dataset.for]=p);
let cur=null;
function show(a){if(a===cur)return;if(cur){cur.classList.remove('on');pics[cur.dataset.pic].classList.remove('on')}cur=a;a.classList.add('on');pics[a.dataset.pic].classList.add('on')}
links.forEach(a=>{a.addEventListener('pointerenter',()=>show(a));a.addEventListener('focus',()=>show(a))});
let t;function settle(){const mid=innerHeight*.45;let best=links[0],d=1e9;links.forEach(a=>{const r=a.getBoundingClientRect(),c=Math.abs((r.top+r.bottom)/2-mid);if(c<d){d=c;best=a}});show(best)}
addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(settle,160)},{passive:true});
show(links[0]);
