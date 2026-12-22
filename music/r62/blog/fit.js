/* a post is set like a poster: every line as wide as its block. long posts run as text, as big as they fit */
(()=>{const cv=document.createElement('canvas').getContext('2d'),wd=(t)=>{cv.font='100px Tanklager,sans-serif';return cv.measureText(t).width/100};
function split(W,n){const w=W.map(x=>x.w),N=w.length,sp=wd(' '),pre=[0];w.forEach((x,i)=>pre.push(pre[i]+x));const len=(i,j)=>pre[j]-pre[i]+sp*(j-i-1),tot=len(0,N)/n,D=[...Array(n+1)].map(()=>Array(N+1).fill(1e9)),C=[...Array(n+1)].map(()=>Array(N+1).fill(0));D[0][0]=0;
 for(let k=1;k<=n;k++)for(let j=k;j<=N;j++)for(let i=k-1;i<j;i++){const c=D[k-1][i]+(Math.log(len(i,j)/tot))**2;if(c<D[k][j]){D[k][j]=c;C[k][j]=i}}
 const out=[];let j=N;for(let k=n;k;k--){const i=C[k][j];out.unshift({t:W.slice(i,j).map(x=>x.t).join(' '),l:len(i,j)});j=i}return out}
window.fit=()=>document.querySelectorAll('[data-fit]').forEach(e=>{const s=getComputedStyle(e),w=e.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight),h=e.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom)-14,box=e.firstElementChild;
 if(e.dataset.fit==='big'){const T=box.dataset.t||(box.dataset.t=box.textContent.trim()),W=T.split(/\s+/).map(t=>({t,w:wd(t)}));let best;
  for(let n=1;n<=Math.min(W.length,16);n++){const L=split(W,n);let hh=0;L.forEach(l=>{l.s=Math.min(w/l.l*.995,h*.62);hh+=l.s*1.04});const k=Math.min(1,h/hh),v=hh*k/h*(k**2.6);if(!best||v>best.v)best={v,L,k}}
  box.innerHTML='';best.L.forEach(l=>{const q=document.createElement('span');q.textContent=l.t+' ';q.style.fontSize=(l.s*best.k).toFixed(2)+'px';box.append(q)})}
 else{let a=14,b=64;for(let i=0;i<9;i++){const m=(a+b)/2;box.style.fontSize=m+'px';box.scrollHeight<=h&&box.scrollWidth<=w+1?a=m:b=m}box.style.fontSize=Math.floor(a*4)/4+'px'}})})()
