'use strict';

const clamp = (a,b,x) => Math.max(a,Math.min(b,x));
const ease = t => {t=clamp(0,1,t);return t*t*(3-2*t)};
const triangle = (t,centre,radius) => ease(1-Math.abs(t-centre)/radius);

// One effect. A virtual camera moves over the master and every column samples
// its own instant on this path, so the eye is sliced in time as the page
// scrolls. p is 0 at the top and 1 when the eye has left the screen.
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
  return p=>{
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
    // Two fine red registration marks on the moving exposure.
    g.fillStyle='#97121c';
    for(const u of [.288,.724]) {
      const x=Math.round(w*u), y=h*.53;
      g.fillRect(x,y-side*.022,Math.max(1,w/940),side*.044);
    }
  };
}

function examination(){
  const exam=document.querySelector('.exam'), canvas=exam.querySelector('canvas');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const source=new Image();
  let draw, frame=0, lag=-1, previous=0, dirty=true, top=0, height=1;
  let measuredWidth=0, measuredHeight=0, density=0, drawn=0, shown=-1, visible=true;
  function schedule(){
    if(draw && visible && !frame && !document.hidden) frame=requestAnimationFrame(update);
  }
  function measure(){
    const w=canvas.clientWidth, h=canvas.clientHeight;
    // p runs over the eye panel itself, the full hero on desktop, the top band on a phone.
    const box=exam.getBoundingClientRect();
    top=box.top+scrollY; height=box.height;
    if(w===measuredWidth && h===measuredHeight && devicePixelRatio===density && draw){schedule();return}
    measuredWidth=w; measuredHeight=h; density=devicePixelRatio;
    const dpr=Math.min(devicePixelRatio||1,1.5,Math.sqrt(800000/(w*h)));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    draw=instrument(canvas,source);
    dirty=true;
    schedule();
  }
  function update(now) {
    frame=0;
    const dt=previous && now-previous<200 ? now-previous : 16;
    previous=now;
    const target=motion.matches ? 0 : clamp(0,1,(scrollY-top)/height);
    // Wheel steps glide, a 0.1 s time constant toward the scroll position.
    if(lag<0 || motion.matches) lag=target;
    else lag+=(target-lag)*(1-Math.exp(-dt/100));
    if(Math.abs(lag-target)<.0003) lag=target;
    const busy=lag!==target;
    // The exposure redraws about 30 times a second while it moves, and once more when it settles.
    if(dirty || (busy ? now-drawn>=30 : lag!==shown)){
      dirty=false;drawn=now;shown=lag;
      draw(lag);
    }
    if(busy) schedule();
  }
  function start(){
    measure();
    document.fonts.ready.then(measure);
    new ResizeObserver(measure).observe(exam);
    new IntersectionObserver(e=>{visible=e[e.length-1].isIntersecting;if(visible){dirty=true;schedule()}}).observe(exam);
    addEventListener('scroll',schedule,{passive:true});
    motion.addEventListener('change',()=>{dirty=true;schedule()});
    document.addEventListener('visibilitychange',()=>{dirty=true;schedule()});
  }
  source.onload=()=>source.decode().catch(()=>{}).then(start);
  source.src='exposure.webp';
}
if(typeof document!=='undefined') examination();
