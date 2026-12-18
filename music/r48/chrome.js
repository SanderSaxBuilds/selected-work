// The r46 wordmark, measured and drawn by its original canvas code.
// Playback uses the same clock as the water, so the reflections stop together.
function makeWordmark() {
const mast=document.querySelector('.mast'),cv=document.getElementById('logo-stage'),cx=cv.getContext('2d'),wm=document.getElementById('wordmark');
const mk=document.createElement('canvas'),mx=mk.getContext('2d'),HA=mast.querySelector('.halo');
const S={c1:[226,34,12],c2:[255,122,82],c3:[214,200,184],t1:[226,34,12],t2:[255,122,82],t3:[214,200,184]};
let lw=0,lh=0,dpr=1,fs=40,cxX=0,cyY=0,ready=false;
const tint=([p,q])=>{S.t1=p;S.t2=q;S.t3=[0,1,2].map(k=>Math.round(p[k]*.3+q[k]*.3+235*.4))};
function measure(){const vw=document.documentElement.clientWidth,g=vw<900?16:48,max=Math.min(vw,1240)-g*2;
 mx.setTransform(1,0,0,1,0,0);mx.font='800 100px "Syne",sans-serif';const u=mx.measureText('SanderSax').width||870;
 fs=Math.max(24,Math.min(132,max*(vw<900?.97:.8)/u*100));wm.style.fontSize=fs.toFixed(1)+'px';
 const r=mast.getBoundingClientRect(),w=wm.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);lw=Math.max(1,Math.round(r.width));lh=Math.max(1,Math.round(r.height));
 cv.width=mk.width=Math.round(lw*dpr);cv.height=mk.height=Math.round(lh*dpr);cxX=lw/2;cyY=(w.top-r.top)+w.height*.52;
 const tw=Math.min(lw,mx.measureText?((mx.font=`800 ${fs}px "Syne",sans-serif`),mx.measureText('SanderSax').width):lw*.8);
 HA.style.setProperty('--hw',(tw*.92).toFixed(0)+'px');HA.style.setProperty('--hh',(fs*.72).toFixed(0)+'px');HA.style.setProperty('--hy',(cyY+fs*.3).toFixed(0)+'px');HA.style.setProperty('--hb',Math.max(10,fs*.2).toFixed(0)+'px')}
const c=(a,al)=>`rgba(${a[0]|0},${a[1]|0},${a[2]|0},${al})`;
function draw(t){if(!lw)return;const{c1,c2,c3}=S;cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,lw,lh);
 if(!ready)return;
 mx.setTransform(dpr,0,0,dpr,0,0);mx.clearRect(0,0,lw,lh);mx.globalCompositeOperation='source-over';
 mx.font=`800 ${fs}px "Syne",sans-serif`;mx.textAlign='center';mx.textBaseline='middle';mx.fillStyle='#fff';mx.fillText('SanderSax',cxX,cyY);
 mx.globalCompositeOperation='source-in';const b=mx.createLinearGradient(0,cyY-fs*.52,0,cyY+fs*.52);b.addColorStop(0,'#f8f3ea');b.addColorStop(.55,'#e6dfd2');b.addColorStop(1,'#bcb2a2');mx.fillStyle=b;mx.fillRect(0,0,lw,lh);
 mx.globalCompositeOperation='source-atop';
 const s1=lw*(.5+.36*Math.sin(t*.00058)),g1=mx.createLinearGradient(s1-lw*.34,cyY-fs*.45,s1+lw*.34,cyY+fs*.45);
 g1.addColorStop(0,'rgba(0,0,0,0)');g1.addColorStop(.3,c(c1,.42));g1.addColorStop(.52,c(c2.map(x=>Math.min(255,x+34)),.55));g1.addColorStop(.74,c(c1,.32));g1.addColorStop(1,'rgba(0,0,0,0)');mx.fillStyle=g1;mx.fillRect(0,0,lw,lh);
 const s2=lw*(.5+.32*Math.cos(t*-.00041+2.1)),g2=mx.createLinearGradient(s2-lw*.24,cyY+fs*.4,s2+lw*.24,cyY-fs*.4);
 g2.addColorStop(0,'rgba(0,0,0,0)');g2.addColorStop(.45,c(c3,.42));g2.addColorStop(.56,'rgba(255,250,242,.72)');g2.addColorStop(1,'rgba(0,0,0,0)');mx.fillStyle=g2;mx.fillRect(0,0,lw,lh);

 const sx=((t*.055)%(lw*1.45))-lw*.22,sg=mx.createLinearGradient(sx-44,0,sx+44,0);sg.addColorStop(0,'rgba(255,252,246,0)');sg.addColorStop(.5,'rgba(255,252,246,.5)');sg.addColorStop(1,'rgba(255,252,246,0)');mx.fillStyle=sg;mx.fillRect(sx-44,cyY-fs*.65,88,fs*1.3);
 HA.style.setProperty('--h1',c1.map(x=>x|0).join(' '));HA.style.setProperty('--h2',c2.map(x=>Math.min(255,(x|0)+20)).join(' '));HA.style.setProperty('--hx',((s1-lw/2)*.12).toFixed(1)+'px');
 cx.save();cx.shadowColor='rgba(8,6,5,.6)';cx.shadowBlur=Math.max(10,fs*.2);cx.shadowOffsetY=Math.max(2,fs*.04);cx.drawImage(mk,0,0,lw,lh);cx.restore();
 cx.font=`800 ${fs}px "Syne",sans-serif`;cx.textAlign='center';cx.textBaseline='middle';cx.lineWidth=.75;cx.strokeStyle='rgba(248,243,234,.3)';cx.strokeText('SanderSax',cxX,cyY)}
const ease=k=>{for(const[a,b]of[[S.c1,S.t1],[S.c2,S.t2],[S.c3,S.t3]])for(let i=0;i<3;i++)a[i]+=(b[i]-a[i])*k};
const paint = (time,step) => { ease(step); draw(time) }
const resize = time => { measure(); draw(time) }
return { tint, paint, resize, start(time) {
  measure(); ready=true; draw(time); wm.classList.add('live'); HA.classList.add('on')
}}
}
