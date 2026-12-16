/* Fantasy, r45. A flat vector waiting room you keep walking back into.
   The walk is pure scaling about the door centre. Each room is drawn again inside the previous
   doorway at scale k, so after a scale of 1/k the next room fills the screen exactly, the same
   picture the previous room showed through its door, and the walk carries on with no jump. */
(()=>{
'use strict'
const ART={"eyes":[[132,233,27.5,33.0,21.4,8,"L"],[378,222,30.8,37.0,24.0,-6,"R"]]}
const svg=document.getElementById('room')
const stage=document.querySelector('.stage')
const walk=document.querySelector('.walk')
const intro=document.querySelector('.intro')
if(!svg||!stage||!walk)return
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const LAST=4
const DARK='#23241a'
const LINES=[null,['While we live','in fantasy'],['depended','and hooked'],['barely alive']]
const WARM=[0,.07,.14,.21]
const CLAY='#dcc596'
const BASE={ceil:'#808164',cline:'#75765a',back:'#6c6d4f',left:'#5d5e41',right:'#77785a',floor:'#4c4d35',fline:'#424330',board:'#33341f'}

const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')}
const f1=v=>Math.round(v*10)/10
const pts=a=>a.map(q=>f1(q[0])+','+f1(q[1])).join(' ')

let G=null, irises=[], lamps=[]
let tT=0, tE=0, p=0, drawnKey=''
let gx=0, gy=0, gxT=0, gyT=0, pointerUsed=false
let flickT0=-1, flickDone=false
let raf=0, last=0, onScreen=true, walkTop=0, walkSpan=1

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
 const F=(port?.9*H:.9*W)
 const dh=bh*(port?.5:.74)
 const dw=Math.min(dh*.44, bw*(port?.36:.26))
 const dx=vx-dw/2, dy=bb-dh
 const C=[vx, bb-dh/2]
 const k=Math.min(dw/W, dh/(2*Math.max(C[1],H-C[1])))
 return {W,H,port,vx,vy,a,hc,hf,zb,P,bl,br,bt,bb,bw,bh,u,F,dh,dw,dx,dy,C,k,z0:.1,ft:Math.max(3,dw*.1)}
}

function palette(n){
 const w=WARM[n]||0, o={}
 for(const key in BASE)o[key]=mix(BASE[key],CLAY,w)
 return o
}

function poster(n,g){
 const s=[1,1,1.3,1.55][n]*(g.port?.92:1)
 let pw, x, y
 if(g.port){
  pw=Math.min(g.bw*.42*s, g.bw*.78)
  x=g.vx-pw/2
  const room=g.dy-g.ft-g.bt
  y=g.bt+Math.max(room*.07, (room-pw*1.13-(n?g.bh*.11:0))*.5)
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
   `<g class="iris" data-n="${n}"${n?'':' transform="translate(-4 3)"'}><circle cx="${e[0]}" cy="${e[1]}" r="${f1(e[2]*.56)}" fill="#1a3cb4"/><circle cx="${e[0]}" cy="${e[1]}" r="${f1(e[2]*.25)}" fill="#0b1a55"/><circle cx="${f1(e[0]-e[2]*.24)}" cy="${f1(e[1]-e[2]*.26)}" r="${f1(e[2]*.12)}" fill="#f4e3bf"/></g>`
 }
 s2+=`</g>`
 s2+=`<text x="${f1(x+m)}" y="${f1(y+m+as+(ph-m-as)*.62)}" font-family="Lineal" font-weight="500" font-size="${f1(fs)}" fill="${DARK}">Fantasy</text>`
 return {markup:s2, bottom:y+ph}
}

function sign(n,g,posterBottom){
 const lines=LINES[n]; if(!lines)return ''
 const fs=g.port?Math.min(g.bw*.062,21):g.bh*.048
 const lh=fs*1.2, pad=fs*.75
 const wTxt=Math.max(...lines.map(l=>l.length))*fs*.52
 const pw=wTxt+pad*2, ph=lines.length*lh+pad*1.5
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
 lines.forEach((l,i)=>{s+=`<text x="${f1(x+pad)}" y="${f1(y+pad*.75+lh*(i+.78))}" font-family="Lineal" font-weight="500" font-size="${f1(fs)}" fill="#f2e1bd">${l}</text>`})
 return s
}

function room(n,g){
 if(n>LAST)return ''
 const {W,H,P,a,hc,hf,zb,z0,u,F}=g
 if(n===LAST)return `<rect x="${-6*W}" y="${-6*H}" width="${13*W}" height="${13*H}" fill="${DARK}"/>`
 const c=palette(n)
 const poly=(q,fill,extra='')=>`<polygon points="${pts(q)}" fill="${fill}"${extra}/>`
 let s=''
 // planes
 s+=poly([P(-a,-hc,z0),P(a,-hc,z0),P(a,-hc,zb),P(-a,-hc,zb)],c.ceil)
 s+=poly([P(-a,hf,z0),P(a,hf,z0),P(a,hf,zb),P(-a,hf,zb)],c.floor)
 s+=poly([P(-a,-hc,z0),P(-a,-hc,zb),P(-a,hf,zb),P(-a,hf,z0)],c.left)
 s+=poly([P(a,-hc,z0),P(a,-hc,zb),P(a,hf,zb),P(a,hf,z0)],c.right)
 s+=`<rect x="${f1(g.bl)}" y="${f1(g.bt)}" width="${f1(g.bw)}" height="${f1(g.bh)}" fill="${c.back}"/>`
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
 s+=`<path d="${fl}" stroke="${c.fline}" stroke-width="${sw}" fill="none"/>`
 s+=`<path d="${cl}" stroke="${c.cline}" stroke-width="${sw}" fill="none"/>`
 // ceiling light panel, two tiles wide, one tile deep
 const j=g.port?0:2
 const lz1=zb-(j+1)*dz, lz2=zb-j*dz, lw=Math.min(step,a*.42)
 s+=`<polygon class="lamp" data-n="${n}" points="${pts([P(-lw,-hc,lz1),P(lw,-hc,lz1),P(lw,-hc,lz2),P(-lw,-hc,lz2)])}" fill="#f3e8cb"/>`
 // skirting along the three walls
 const kb=.09*u
 s+=poly([P(-a,hf-kb,z0),P(-a,hf-kb,zb),P(-a,hf,zb),P(-a,hf,z0)],c.board)
 s+=poly([P(a,hf-kb,z0),P(a,hf-kb,zb),P(a,hf,zb),P(a,hf,z0)],c.board)
 s+=`<rect x="${f1(g.bl)}" y="${f1(g.bb-kb/zb)}" width="${f1(g.bw)}" height="${f1(kb/zb)}" fill="${c.board}"/>`
 // bench along the left wall
 if(!g.port){
  const X0=-a, X1=-a+.46*u, Ys=hf-.46*u, t=.07*u
  const z1=zb*.72, z2=zb*.94
  const leg=.06*u
  s+=poly([P(X1-leg,Ys+t,z1+.02),P(X1,Ys+t,z1+.02),P(X1,hf,z1+.02),P(X1-leg,hf,z1+.02)],DARK)
  s+=poly([P(X1,Ys+t,z2-.03),P(X1,Ys+t,z2-.06),P(X1,hf,z2-.06),P(X1,hf,z2-.03)],DARK)
  s+=poly([P(X0,Ys,z1),P(X1,Ys,z1),P(X1,Ys,z2),P(X0,Ys,z2)],mix(c.back,'#2a2b1d',.35))
  s+=poly([P(X1,Ys,z1),P(X1,Ys,z2),P(X1,Ys+t,z2),P(X1,Ys+t,z1)],'#2c2d1f')
  s+=poly([P(X0,Ys,z1),P(X1,Ys,z1),P(X1,Ys+t,z1),P(X0,Ys+t,z1)],'#2c2d1f')
 }
 // second door on the right wall, room four only
 if(n===3){
  const z1=zb*(g.port?.88:.7), z2=zb*(g.port?.97:.86), Hd=g.dh*zb, fz=.035
  s+=poly([P(a,hf,z1-fz),P(a,hf-Hd-g.ft*zb,z1-fz),P(a,hf-Hd-g.ft*zb,z2+fz),P(a,hf,z2+fz)],DARK)
  s+=poly([P(a,hf,z1),P(a,hf-Hd,z1),P(a,hf-Hd,z2),P(a,hf,z2)],'#2e2f21')
 }
 // poster and sign on the back wall
 const pr=poster(n,g)
 s+=pr.markup
 s+=sign(n,g,pr.bottom)
 // doorway: frame, then the dark opening the next room is drawn into
 s+=`<rect x="${f1(g.dx-g.ft)}" y="${f1(g.dy-g.ft)}" width="${f1(g.dw+2*g.ft)}" height="${f1(g.dh+g.ft)}" fill="${DARK}"/>`
 s+=`<rect x="${f1(g.dx)}" y="${f1(g.dy)}" width="${f1(g.dw)}" height="${f1(g.dh)}" fill="${n===3?DARK:mix(c.back,c.floor,.45)}"/>`
 return s
}

function defs(g){
 let s='<defs>'

 s+='</defs>'
 return s
}

function build(){
 G=geo()
 const g=G, k=g.k, C=g.C
 // every room is its own group, all built once. Room n sits at scale k^(n-p) about the door
 // centre and is clipped to the previous room's doorway, which in room n's own coordinates
 // is the doorway scaled by 1/k. Transforms are computed here in doubles, nothing is nested.
 let s=defs(g)
 const dx=C[0]+(g.dx-C[0])/k, dy=C[1]+(g.dy-C[1])/k
 s=s.replace('</defs>',`<clipPath id="dk" clipPathUnits="userSpaceOnUse"><rect x="${dx}" y="${dy}" width="${g.dw/k}" height="${g.dh/k}"/></clipPath></defs>`)
 for(let n=0;n<=LAST;n++)s+=`<g class="rm"${n?' clip-path="url(#dk)"':''}>${room(n,g)}</g>`
 svg.setAttribute('viewBox',`0 0 ${g.W} ${g.H}`)
 svg.setAttribute('preserveAspectRatio','none')
 svg.innerHTML=s
 rooms=[...svg.querySelectorAll('.rm')]
 shown=rooms.map(()=>true)
 irises=[...svg.querySelectorAll('.iris')].filter(e=>e.dataset.n!=='0')
 lamps=[...svg.querySelectorAll('.lamp[data-n="2"]')]
 drawnKey=''
 walkTop=walk.offsetTop
 walkSpan=Math.max(1, walk.offsetHeight-stage.offsetHeight)
 document.documentElement.classList.add('drawn')
}
let rooms=[], shown=[], introQ=-1

const ease=f=>.4*f+.6*f*f*(3-2*f)
function mapT(t){
 const v=Math.min(1,Math.max(0,t))*LAST, n=Math.floor(v)
 return n>=LAST?LAST:n+ease(v-n)
}

function flickerAlpha(ms){
 if(ms<0)return 1
 if(ms<70)return .18
 if(ms<150)return 1
 if(ms<210)return .4
 if(ms<430)return 1
 if(ms<480)return .55
 return 1
}

function draw(now){
 const fa=flickT0<0?1:flickerAlpha(now-flickT0)
 const key=p.toFixed(5)+'|'+gx.toFixed(3)+'|'+gy.toFixed(3)+'|'+fa
 if(key===drawnKey)return
 drawnKey=key
 const k=G.k, C=G.C
 for(let n=0;n<=LAST;n++){
  // a room is drawn while some of it can show: not yet covered by the next one, and its doorway
  // in the previous room at least a few pixels wide (below that the doorway fill stands in)
  const on=n>p-1+1e-6&&(n===0||G.dw*Math.pow(k,n-1-p)>=2.5)
  if(on!==shown[n]){shown[n]=on; rooms[n].setAttribute('visibility',on?'visible':'hidden')}
  if(!on)continue
  const S=Math.pow(k,n-p)
  rooms[n].setAttribute('transform',`matrix(${S} 0 0 ${S} ${C[0]*(1-S)} ${C[1]*(1-S)})`)
 }
 if(irises.length){const tr=`translate(${(gx*10).toFixed(2)} ${(gy*4.5).toFixed(2)})`;for(const e of irises)e.setAttribute('transform',tr)}
 for(const l of lamps)l.setAttribute('opacity',fa)
 if(intro){
  const q=Math.min(p,.4)
  if(q!==introQ){
   introQ=q
   intro.style.opacity=Math.max(0,1-q/.32)
   intro.style.transform=`translate3d(0,${(-q*60).toFixed(1)}px,0)`
  }
 }
}

function frame(now){
 raf=0
 const dt=Math.min(.1,Math.max(0,(now-last)/1000)); last=now
 const a=1-Math.exp(-dt/.12)
 tE+=(tT-tE)*a; if(Math.abs(tT-tE)<.0002)tE=tT
 p=mapT(tE)
 if(!pointerUsed){gxT=Math.sin(p*2.3)*.85; gyT=Math.sin(p*1.4+.6)*.45}
 gx+=(gxT-gx)*a; gy+=(gyT-gy)*a
 if(Math.abs(gxT-gx)<.002)gx=gxT
 if(Math.abs(gyT-gy)<.002)gy=gyT
 if(!flickDone&&p>=1.97){flickDone=true;flickT0=now}
 const flicking=flickT0>=0&&now-flickT0<560
 if(onScreen)draw(now)
 if(flickT0>=0&&!flicking&&now-flickT0>=560)flickT0=-1
 if(tE!==tT||gx!==gxT||gy!==gyT||flicking)kick()
}
function kick(){if(!raf&&onScreen&&!document.hidden){last=performance.now();raf=requestAnimationFrame(frame)}}

function readScroll(){tT=(window.scrollY-walkTop)/walkSpan; tT=Math.min(1,Math.max(0,tT))}

function start(){
 build()
 if(reduce){p=0;tE=tT=0;draw(performance.now());return}
 readScroll(); tE=tT; p=mapT(tE)
 draw(performance.now())
 addEventListener('scroll',()=>{readScroll();kick()},{passive:true})
 addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return
  pointerUsed=true
  gxT=Math.max(-1,Math.min(1,(e.clientX/G.W-.5)*2.2))
  gyT=Math.max(-1,Math.min(1,(e.clientY/G.H-.45)*2.2))
  kick()
 },{passive:true})
 let rz=0
 addEventListener('resize',()=>{
  cancelAnimationFrame(rz)
  rz=requestAnimationFrame(()=>{
   const w=stage.clientWidth, h=stage.clientHeight
   if(G&&Math.abs(w-G.W)<1&&Math.abs(h-G.H)<1){walkTop=walk.offsetTop;walkSpan=Math.max(1,walk.offsetHeight-stage.offsetHeight);readScroll();kick();return}
   build(); readScroll(); tE=tT; p=mapT(tE); draw(performance.now())
  })
 })
 if('IntersectionObserver' in window){
  new IntersectionObserver(es=>{for(const e of es){onScreen=e.isIntersecting; if(onScreen){readScroll();kick()}}}).observe(stage)
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){readScroll();kick()}})
}

const go=()=>{try{start()}catch(err){console.warn(err)}}
const art=new Image(); art.src='poster-art.webp'
Promise.all([document.fonts?document.fonts.ready:0, art.decode?art.decode().catch(()=>0):0]).then(go,go)
})()
