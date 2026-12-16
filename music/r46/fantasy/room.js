/* Fantasy, r46. One flat vector waiting room. One effect: as the first screen scrolls away the
   camera pushes slowly toward the one door, a plain scale about the door centre. The only other
   motion is the poster's cobalt eyes following a mouse cursor. */
(()=>{
'use strict'
const ART={"eyes":[[132,233,27.5,33.0,21.4,8,"L"],[378,222,30.8,37.0,24.0,-6,"R"]]}
const svg=document.getElementById('room')
const stage=document.querySelector('.stage')
if(!svg||!stage)return
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const DARK='#23241a'
const SIGN=['While we live','in fantasy']
const C={ceil:'#808164',cline:'#75765a',back:'#6c6d4f',left:'#5d5e41',right:'#77785a',floor:'#4c4d35',fline:'#424330',board:'#33341f'}
// How far the camera has moved toward the door once the first screen has fully left.
const PUSH=.8

const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')}
const f1=v=>Math.round(v*10)/10
const pts=a=>a.map(q=>f1(q[0])+','+f1(q[1])).join(' ')
const clamp=v=>Math.min(1,Math.max(0,v))

let G=null, irises=[]
let p=0, started=false, drawnKey='', heroH=1
let gx=-.4, gy=.67, gxT=-.4, gyT=.67
let raf=0, last=0, onScreen=true

function geo(){
 const W=stage.clientWidth, H=stage.clientHeight
 const port=W/H<.85
 const vx=W/2, vy=H*.40
 const a=W*.53, hc=vy*1.06, hf=(H-vy)*1.06
 const zb=1.06/(port?.74:.5)
 const P=(X,Y,z)=>[vx+X/z, vy+Y/z]
 const bl=vx-a/zb, br=vx+a/zb, bt=vy-hc/zb, bb=vy+hf/zb
 const bw=br-bl, bh=bb-bt
 const u=hf/1.55
 const dh=bh*(port?.5:.74)
 const dw=Math.min(dh*.44, bw*(port?.36:.26))
 const dx=vx-dw/2, dy=bb-dh
 return {W,H,port,vx,vy,a,hc,hf,zb,P,bl,br,bt,bb,bw,bh,u,dh,dw,dx,dy,C:[vx,bb-dh/2],z0:.1,ft:Math.max(3,dw*.1)}
}

function poster(g){
 const s=g.port?.92:1
 let pw, x, y
 if(g.port){
  pw=Math.min(g.bw*.42*s, g.bw*.78)
  x=g.vx-pw/2
  const room=g.dy-g.ft-g.bt
  y=g.bt+Math.max(room*.07, (room-pw*1.13-g.bh*.11)*.5)
 }else{
  pw=g.bh*.33*s
  const ax=g.bl, bx=g.dx-g.ft
  pw=Math.min(pw,(bx-ax)*.8)
  x=(ax+bx)/2-pw/2
  y=g.bt+g.bh*.44-pw*1.13*.5
 }
 const ph=pw*1.13, m=pw*.07, as=pw-2*m, sc=as/584
 const fr=Math.max(1.2,pw*.012)
 const tf=`matrix(${f1(sc*1000)/1000} 0 0 ${f1(sc*1000)/1000} ${f1(x+m)} ${f1(y+m)})`
 const fs=pw*.062
 let s2=`<rect x="${f1(x-fr)}" y="${f1(y-fr)}" width="${f1(pw+2*fr)}" height="${f1(ph+2*fr)}" fill="${DARK}"/>`+
  `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(pw)}" height="${f1(ph)}" fill="#efe0be"/>`+
  `<g transform="${tf}"><image href="poster-art.webp" width="584" height="584" preserveAspectRatio="none"/>`
 for(const e of ART.eyes){
  s2+=`<ellipse cx="${e[0]}" cy="${e[1]}" rx="${e[3]}" ry="${e[4]}" transform="rotate(${e[5]} ${e[0]} ${e[1]})" fill="#2a2a1d"/>`+
   `<g class="iris"><circle cx="${e[0]}" cy="${e[1]}" r="${f1(e[2]*.56)}" fill="#1a3cb4"/><circle cx="${e[0]}" cy="${e[1]}" r="${f1(e[2]*.25)}" fill="#0b1a55"/><circle cx="${f1(e[0]-e[2]*.24)}" cy="${f1(e[1]-e[2]*.26)}" r="${f1(e[2]*.12)}" fill="#f4e3bf"/></g>`
 }
 s2+=`</g>`
 s2+=`<text x="${f1(x+m)}" y="${f1(y+m+as+(ph-m-as)*.62)}" font-family="Lineal" font-weight="500" font-size="${f1(fs)}" fill="${DARK}">Fantasy</text>`
 return {markup:s2, bottom:y+ph}
}

function sign(g,posterBottom){
 const fs=g.port?Math.min(g.bw*.062,21):g.bh*.048
 const lh=fs*1.2, pad=fs*.75
 const wTxt=Math.max(...SIGN.map(l=>l.length))*fs*.52
 const pw=wTxt+pad*2, ph=SIGN.length*lh+pad*1.5
 let x, y
 if(g.port){
  x=g.vx-pw/2
  y=Math.min(g.dy-g.ft-ph-g.bh*.035, posterBottom+g.bh*.04)
 }else{
  const ax=g.dx+g.dw+g.ft, bx=g.br
  x=ax+(bx-ax)*.2
  y=g.bt+g.bh*.36
 }
 let s=`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(pw)}" height="${f1(ph)}" fill="${DARK}"/>`
 SIGN.forEach((l,i)=>{s+=`<text x="${f1(x+pad)}" y="${f1(y+pad*.75+lh*(i+.78))}" font-family="Lineal" font-weight="500" font-size="${f1(fs)}" fill="#f2e1bd">${l}</text>`})
 return s
}

function room(g){
 const {P,a,hc,hf,zb,z0,u,W}=g
 const poly=(q,fill)=>`<polygon points="${pts(q)}" fill="${fill}"/>`
 let s=''
 // planes
 s+=poly([P(-a,-hc,z0),P(a,-hc,z0),P(a,-hc,zb),P(-a,-hc,zb)],C.ceil)
 s+=poly([P(-a,hf,z0),P(a,hf,z0),P(a,hf,zb),P(-a,hf,zb)],C.floor)
 s+=poly([P(-a,-hc,z0),P(-a,-hc,zb),P(-a,hf,zb),P(-a,hf,z0)],C.left)
 s+=poly([P(a,-hc,z0),P(a,-hc,zb),P(a,hf,zb),P(a,hf,z0)],C.right)
 s+=`<rect x="${f1(g.bl)}" y="${f1(g.bt)}" width="${f1(g.bw)}" height="${f1(g.bh)}" fill="${C.back}"/>`
 // tile grids on floor and ceiling
 const step=.6*u, dz=zb*.12, sw=f1(Math.max(1,W/1250))
 let fl='', cl=''
 for(let X=0; X<=a; X+=step){for(const sx of X?[X,-X]:[0]){
  const A=P(sx,hf,z0),B=P(sx,hf,zb),A2=P(sx,-hc,z0),B2=P(sx,-hc,zb)
  fl+=`M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}`
  cl+=`M${f1(A2[0])} ${f1(A2[1])}L${f1(B2[0])} ${f1(B2[1])}`
 }}
 for(let z=zb-dz; z>z0*1.5; z-=dz){
  const A=P(-a,hf,z),B=P(a,hf,z),A2=P(-a,-hc,z),B2=P(a,-hc,z)
  fl+=`M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}`
  cl+=`M${f1(A2[0])} ${f1(A2[1])}L${f1(B2[0])} ${f1(B2[1])}`
 }
 s+=`<path d="${fl}" stroke="${C.fline}" stroke-width="${sw}" fill="none"/>`
 s+=`<path d="${cl}" stroke="${C.cline}" stroke-width="${sw}" fill="none"/>`
 // ceiling light panel, two tiles wide, one tile deep
 const j=g.port?0:2
 const lz1=zb-(j+1)*dz, lz2=zb-j*dz, lw=Math.min(step,a*.42)
 s+=poly([P(-lw,-hc,lz1),P(lw,-hc,lz1),P(lw,-hc,lz2),P(-lw,-hc,lz2)],'#f3e8cb')
 // skirting along the three walls
 const kb=.09*u
 s+=poly([P(-a,hf-kb,z0),P(-a,hf-kb,zb),P(-a,hf,zb),P(-a,hf,z0)],C.board)
 s+=poly([P(a,hf-kb,z0),P(a,hf-kb,zb),P(a,hf,zb),P(a,hf,z0)],C.board)
 s+=`<rect x="${f1(g.bl)}" y="${f1(g.bb-kb/zb)}" width="${f1(g.bw)}" height="${f1(kb/zb)}" fill="${C.board}"/>`
 // bench along the left wall
 if(!g.port){
  const X0=-a, X1=-a+.46*u, Ys=hf-.46*u, t=.07*u
  const z1=zb*.72, z2=zb*.94
  const leg=.06*u
  s+=poly([P(X1-leg,Ys+t,z1+.02),P(X1,Ys+t,z1+.02),P(X1,hf,z1+.02),P(X1-leg,hf,z1+.02)],DARK)
  s+=poly([P(X1,Ys+t,z2-.03),P(X1,Ys+t,z2-.06),P(X1,hf,z2-.06),P(X1,hf,z2-.03)],DARK)
  s+=poly([P(X0,Ys,z1),P(X1,Ys,z1),P(X1,Ys,z2),P(X0,Ys,z2)],mix(C.back,'#2a2b1d',.35))
  s+=poly([P(X1,Ys,z1),P(X1,Ys,z2),P(X1,Ys+t,z2),P(X1,Ys+t,z1)],'#2c2d1f')
  s+=poly([P(X0,Ys,z1),P(X1,Ys,z1),P(X1,Ys+t,z1),P(X0,Ys+t,z1)],'#2c2d1f')
 }
 // poster and the one wall sign on the back wall
 const pr=poster(g)
 s+=pr.markup
 s+=sign(g,pr.bottom)
 // the doorway: frame and a dark opening
 s+=`<rect x="${f1(g.dx-g.ft)}" y="${f1(g.dy-g.ft)}" width="${f1(g.dw+2*g.ft)}" height="${f1(g.dh+g.ft)}" fill="${DARK}"/>`
 s+=`<rect x="${f1(g.dx)}" y="${f1(g.dy)}" width="${f1(g.dw)}" height="${f1(g.dh)}" fill="#2c2d20"/>`
 return s
}

function build(){
 G=geo()
 svg.setAttribute('viewBox',`0 0 ${G.W} ${G.H}`)
 svg.setAttribute('preserveAspectRatio','none')
 svg.innerHTML=room(G)
 irises=[...svg.querySelectorAll('.iris')]
 drawnKey=''
 heroH=Math.max(1,stage.offsetHeight)
 document.documentElement.classList.add('drawn')
}

function draw(){
 const key=p.toFixed(5)+'|'+gx.toFixed(3)+'|'+gy.toFixed(3)
 if(key===drawnKey)return
 drawnKey=key
 // The push is a CSS transform on the drawing, so the compositor scales it without repainting.
 const S=1+PUSH*p, c=G.C
 svg.style.transform=`matrix(${S.toFixed(5)},0,0,${S.toFixed(5)},${(c[0]*(1-S)).toFixed(2)},${(c[1]*(1-S)).toFixed(2)})`
 const tr=`translate(${(gx*10).toFixed(2)} ${(gy*4.5).toFixed(2)})`
 for(const e of irises)e.setAttribute('transform',tr)
}

function target(){return reduce.matches?.35:clamp(window.scrollY/heroH)}
function frame(now){
 raf=0
 const dt=last?Math.min(.05,Math.max(.001,(now-last)/1000)):1/60
 last=now
 // Wheel steps and the eyes glide toward their targets with a 0.1 s time constant.
 const k=1-Math.exp(-dt/.1)
 const t=target()
 if(!started||reduce.matches){p=t;started=true}
 else p+=(t-p)*k
 if(Math.abs(p-t)<.0004)p=t
 gx+=(gxT-gx)*k; gy+=(gyT-gy)*k
 if(Math.abs(gxT-gx)<.002)gx=gxT
 if(Math.abs(gyT-gy)<.002)gy=gyT
 draw()
 if(p!==t||gx!==gxT||gy!==gyT)kick()
 else last=0
}
// Draw only while the room is on screen and the tab is open, and only while something moves.
function kick(){if(!raf&&G&&onScreen&&!document.hidden)raf=requestAnimationFrame(frame)}

function start(){
 build()
 started=false
 kick()
 addEventListener('scroll',kick,{passive:true})
 addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||reduce.matches)return
  gxT=Math.max(-1,Math.min(1,(e.clientX/G.W-.5)*2.2))
  gyT=Math.max(-1,Math.min(1,(e.clientY/G.H-.45)*2.2))
  kick()
 },{passive:true})
 let rz=0
 addEventListener('resize',()=>{
  cancelAnimationFrame(rz)
  rz=requestAnimationFrame(()=>{
   if(G&&Math.abs(stage.clientWidth-G.W)<1&&Math.abs(stage.clientHeight-G.H)<1){heroH=Math.max(1,stage.offsetHeight);kick();return}
   build(); started=false; kick()
  })
 })
 reduce.addEventListener('change',()=>{started=false;kick()})
 if('IntersectionObserver' in window){
  new IntersectionObserver(es=>{for(const e of es){onScreen=e.isIntersecting; if(onScreen){last=0;kick()}}}).observe(stage)
 }
 document.addEventListener('visibilitychange',()=>{last=0;kick()})
}

const go=()=>{try{start()}catch(err){console.warn(err)}}
const art=new Image(); art.src='poster-art.webp'
Promise.all([document.fonts?document.fonts.ready:0, art.decode?art.decode().catch(()=>0):0]).then(go,go)
})()
