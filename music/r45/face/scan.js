'use strict';

const clamp = (a,b,x) => Math.max(a,Math.min(b,x));
const ease = t => {t=clamp(0,1,t);return t*t*(3-2*t)};
const triangle = (t,centre,radius) => ease(1-Math.abs(t-centre)/radius);

// A virtual camera moves over the master. Every column samples its own
// instant on this path. The delay reverses as the chart runs back up.
function instrument(canvas, image) {
  const g=canvas.getContext('2d',{alpha:false});
  const w=canvas.width, h=canvas.height, side=Math.max(w,h);
  const cuts=[];
  let seed=614;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  let x=0;
  while(x<w) {
    const dx=Math.min(w-x,Math.ceil((.004+random()*.012)*w));
    cuts.push({x,dx,u:(x+dx*.5)/w,phase:random()-.5,age:random()});
    x+=dx;
  }
  // The jagged edges belong to the same strip on departure and in flight.
  const paper=Array.from({length:13},(_,i)=>{
    const width=w*(.35+random()*.5);
    const height=h*(.044+random()*.068);
    const x=(w-width)*(.10+random()*.80);
    const y=h*(.43+random()*.17);
    const poly=[];
    for(let n=0;n<2;n++) {
      for(let k=0;k<=65;k++){
        const u=n ? 1-k/65 : k/65;
        const fray=(random()-.5)*.13 + Math.sin(19*u+4*n+i)*.035
             + Math.sin(47*u-i)*.02;
        poly.push([width*(u-.5),height*(n-.5+fray)]);
      }
    }
    return {x,y,width,height,poly,tilt:(i%2?1:-1)*(.19+random()*.40)};
  });
  // Each strip is cut once into its own small canvas (outline, clip and the
  // missing piece of the sleeve). In flight it is only moved, turned and faded.
  const stroke=Math.max(2,side*.006);
  for(const strip of paper){
    const {width,height,poly}=strip;
    const path=new Path2D();
    path.moveTo(...poly[0]);
    for(let k=1;k<poly.length;k++) path.lineTo(...poly[k]);
    path.closePath();
    strip.path=path;
  }
  function sprite(i){
    const strip=paper[i];
    if(strip.sprite) return strip.sprite;
    const {x,y,width,height,path}=strip;
    const margin=Math.ceil(stroke)+2;
    const sw=Math.ceil(width+2*margin), sh=Math.ceil(height*1.3+2*margin);
    const c=document.createElement('canvas');
    c.width=sw;c.height=sh;
    const s=c.getContext('2d');
    s.translate(sw/2,sh/2);
    s.lineWidth=stroke;s.strokeStyle='#f8f4e9';s.stroke(path);
    s.clip(path);
    // Re-expose the part of the actual sleeve that has gone missing.
    const scale=(.54+.09*Math.sin(i*2.4))/side;
    const iw=width*scale, ih=height*scale*1.4;
    s.drawImage(image,
      (.5+(x+width/2-w/2)*scale-iw/2)*image.width,
      (.5+(y-h*.5)*scale-ih/2)*image.height,
      image.width*iw,image.height*ih,-width/2,-height*.7,width,height*1.4);
    return strip.sprite=c;
  }
  function torn(i,age) {
    const {x,y,width,height,path,tilt}=paper[i];
    if(age<.47){
      g.setTransform(1,0,0,1,x+width/2,y);
      g.globalAlpha=1-ease((age-.15)/.32);
      g.fillStyle='#f8f4e9';g.fill(path);
    }
    const arc=Math.sin(age*Math.PI);
    const c=sprite(i);
    g.setTransform(1,0,0,1,x+width*.5+tilt*age*w*.55,y-h*(age*.49+age*age*.27));
    g.rotate(tilt*age+.075*arc*Math.sin(age*9+i));
    g.scale(1-.16*age,1+.35*arc);
    g.globalAlpha=1-ease((age-.28)/.36);
    g.drawImage(c,-c.width/2,-c.height/2);
    g.setTransform(1,0,0,1,0,0);
    g.globalAlpha=1;
  }
  for(let i=0;i<paper.length;i++) sprite(i);
  return (p,loose,still=false)=>{
    const travel=1-ease((p-.77)/.23);
    const swell=Math.sin(Math.PI*p);
    const clarity=triangle(p,.47,.22);
    const shutter=triangle(p,.23,.13)+triangle(p,.71,.14);
    const zoom=.61-.095*swell-.034*shutter;
    const sweep=(p*2.65+.21)%1.56-.27;
    const scale=image.width/side;
    for (const {x,dx,u,phase,age} of cuts) {
      const window=triangle(u,sweep,.23)*swell;
      const scar=(u>.125&&u<.166) || (u>.283&&u<.307)
        || (u>.59&&u<.607) || (u>.713&&u<.79) || (u>.877&&u<.893);
      const gap=scar ? 1 : (age>.91?.55:.08);
      const delayed=p - (u-.5)*(.053+.19*swell)
             + (window*.075+gap*.037*travel)*(phase>0?1:-1);
      const phaseX=delayed*18, phaseY=delayed*29;
      const t=zoom + .055*Math.cos(phaseX)*swell
            + .038*gap*phase*travel - .051*window;
      const bias=window*phase + .32*gap*travel*phase;
      const ox=.5 + (.061*swell+.123*clarity)*Math.sin(phaseX)
            + bias*.125 + .018*travel*(u-.5);
      const oy=.488 + swell*.048*Math.cos(phaseY)
            + (shutter+.2)*bias*.22 + (.042+phase*.175)*gap*travel
            + window*.095*Math.sin(phaseY);
      const sw=dx*t*scale, sh=h*t*scale;
      const sx=clamp(0,image.width-sw,image.width*ox+(x-w*.5)*t*scale);
      const sy=clamp(0,image.height-sh,image.height*oy-sh*.5);
      g.drawImage(image,sx,sy,sw,sh,x,0,dx,h);
    }
    // The examination line is supplied by the chart. These are the two
    // fine red registration marks on the moving exposure.
    g.fillStyle='#97121c';
    for(const u of [.288,.724]) {
      const x=Math.round(w*u), y=h*.53;
      g.fillRect(x,y-side*.022,Math.max(1,w/940),side*.044);
    }
    if(still) torn(6,.31);
    for(const strip of loose) if(strip.age>=0 && strip.age<1) torn(strip.i,strip.age);
  };
}

function examination(){
  const canvas=document.querySelector('canvas'), gauge=document.querySelector('.index');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const list=Array.from(document.querySelectorAll('#tracks li'));
  const source=new Image();
  let draw, frame=0, cursor=-1, cuts=[], loose=[], target=0, lag=0, previous=0, dirty=true;
  let marker=0, h=0, swipe=0, measuredWidth=0, density=0, drawn=0, shown=-1, wasBusy=false;
  function schedule(){
    if(draw && !frame && !document.hidden) frame=requestAnimationFrame(update);
  }
  function measure(){
    const w=canvas.clientWidth;
    measuredWidth=w; density=devicePixelRatio;
    h=canvas.clientHeight;
    const dpr=Math.min(devicePixelRatio||1,1.5,Math.sqrt(800000/(w*h)));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    draw=instrument(canvas,source);
    const mobile=matchMedia('(max-width:800px)').matches;
    marker=mobile ? h+36 : h*.53;
    cuts=list.map(row=>{
      const r=row.getBoundingClientRect();
      return scrollY+r.top+r.height/2-marker;
    });
    dirty=true;
    loose=[];
    read(false);
    lag=target;
    schedule();
  }
  function read(detach){
    const y=Math.max(0,scrollY);
    let index=0;
    while(index<cuts.length && y>=cuts[index]) index++;
    if(index!==cursor){
      if(detach && !motion.matches && cursor!==-1){
        const count=Math.abs(index-cursor);
        const now=performance.now();
        for(let n=0;n<count;n++){
          const i=index>cursor ? cursor+n : cursor-1-n;
          loose.push({i,start:now+n*Math.min(80,560/count),age:0});
        }
        if(loose.length>13) loose=loose.slice(-13);
      }
      const row=Math.min(12,index);
      list.forEach((el,i)=>el.classList.toggle('read',row===i));
      gauge.textContent=String(row+1).padStart(2,'0')+' / 13';
      cursor=index;
    }
    target=clamp(0,1,y/Math.max(cuts[12]+.25*h,1));
    schedule();
  }
  function update(now) {
    frame=0;
    if(motion.matches){
      if(dirty) draw(0,[],true);
      dirty=false;
      return;
    }
    const dt=previous && now-previous<200 ? now-previous : 16;
    previous=now;
    lag+=(target-lag)*(1-Math.exp(-dt/120));
    if(Math.abs(lag-target)<.0003) lag=target;
    loose=loose.filter(strip=>(strip.age=(now-strip.start)/1220)<1);
    const busy=lag!==target || loose.length>0;
    // The exposure redraws about 30 times a second while it moves, and once more when it settles.
    if(dirty || (busy ? now-drawn>=30 : lag!==shown || wasBusy)){
      dirty=false;drawn=now;shown=lag;
      draw(lag,loose);
    }
    wasBusy=busy;
    if(busy) schedule();
  }
  function start(){
    measure();
    document.fonts.ready.then(measure);
    // On touch devices the address bar can resize the visual viewport
    // mid-gesture without changing the exposure or chart geometry.
    addEventListener('resize',()=>{
      if(canvas.clientWidth!==measuredWidth || canvas.clientHeight!==h || devicePixelRatio!==density)measure();
    });
    addEventListener('scroll',()=>read(true),{passive:true});
    motion.addEventListener('change',measure);
    document.addEventListener('visibilitychange',schedule);
    // Horizontal scrubbing on the eye gives the phone its own examination
    // gesture. Vertical drags remain ordinary document scrolling.
    canvas.addEventListener('pointerdown',e=>{
      if(motion.matches)return;
      swipe={id:e.pointerId,x:e.clientX,at:target};
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      if(swipe && swipe.id===e.pointerId){
        target=clamp(0,1,swipe.at+Math.abs(e.clientX-swipe.x)/canvas.clientWidth*.78*(swipe.at>.5?-1:1));
        schedule();
      }
    });
    canvas.addEventListener('lostpointercapture',()=>{swipe=0;read(false)});
  }
  source.onload=()=>source.decode().catch(()=>{}).then(start);
  source.src='exposure.webp';
}
if(typeof document!=='undefined') examination();
