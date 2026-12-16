(() => {
'use strict'
const track = document.querySelector('.track')
const stage = document.querySelector('.stage')
const image = document.querySelector('#aperture img')
const replay = image.parentElement
const canvas = document.querySelector('canvas')
const voices = [...document.querySelectorAll('.voice')]
const endTitle = document.querySelector('.end-title')
const footer = stage.querySelector('footer')
const still = matchMedia('(prefers-reduced-motion: reduce)')
const portrait = matchMedia('(max-width:760px) and (orientation:portrait)')
const clamp = v => Math.max(0,Math.min(1,v))
function ease(a,b,x) {
  const n=clamp((x-a)/(b-a))
  return n*n*(3-2*n)
}

// The two coordinates of the slit are bearing and log distance. Sampling
// the grain along the arc gives every strand a different exposure history.
const fragment = `#version 300 es
precision highp float;
uniform sampler2D art;
uniform vec2 size;
uniform vec3 box;
uniform float travel, velocity, phase, narrow;
out vec4 pixel;
float sat(float x){return clamp(x,0.,1.);}
float ramp(float lo,float hi,float t){return smoothstep(lo,hi,t);}
float grain(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711,.0058371))))-.5;}
vec3 tap(vec2 uv){return texture(art,clamp(uv,0.,1.)).rgb;}
float scan(vec2 uv){
 vec3 c=tap(uv);
 return c.r-.31*c.b+.77*c.g;
}
float p5(float x){float y=x*x;return y*y*x;}
vec3 tunnel(vec2 v, float t) {
 float r=max(.0001,length(v));
 float z=log(r+.004);
 float a=atan(v.y,v.x);
 float bend=.44*r+.06*sin(4.*a-.6*r)+.16*sin(2.*a+t*.16);
 float q=a+bend-.08*sin(.5*t+z);
 float w=.5+.5*sin(q);
 float p=z-t;
 // Narrow moving cuts through red, through the hot rim, and the grey beneath it.
 float sa=.5+.5*cos(q*2.+.8);
 float b=scan(vec2(.25+.5*sa,.348+.029*sin(p*2.+q*7.)+.04*cos(3.*q)));
 float c=scan(vec2(.16+.68*w,.437+.04*sin(p*3.3-2.*q)));
 float d=scan(vec2(.12+.77*w,.668+.025*cos(p+q*5.)));
 float strand=sat(5.5*(b-.935))+sat(6.*(c-.985))+.28*sat(9.*(d-.385));
 float ridge=.5+.5*cos(1.65*p-3.*q+.82*sin(q*5.));
 float fringe=.5+.5*cos(q*8.+.26*sin(p*1.5));
 float wall=pow(sat(.5+.5*sin(2.*q+.72*cos(3.*q)+.28*sin(p))),1.7);
 float line=.5+.5*sin(31.*q+2.*sin(8.*q)+.12*sin(p));
 float flux=.3+ridge*.8+.45*fringe;
 float s3=sat(strand*.77);
 float r2=ridge*ridge;
 float hot=s3*s3*s3*(.35+2.*r2*r2)*(.42+line*.8);
 float core=exp(-r*4.);
 vec3 col=vec3(.045,.023,.019);
 col+=vec3(.84,.06,.015)*wall*(.23+.72*strand)*flux;
 col+=vec3(.71,.095,.035)*(p5(fringe)*.2+strand*.14)*flux;
 col+=vec3(1.7,.54,.18)*hot*(.18+wall);
 col+=vec3(.54,.43,.32)*p5(1.-wall)*fringe*fringe*(.08+.54*strand)*flux;
 col*=.3+.7*ramp(.055,.43,r);
 col+=vec3(.85,.035,.008)*core;
 // A succession of exposures of the actual outline, receding through the cut.
 if(r<.55){
  float s=1.+.16*sin(t*.55);
  vec2 ctr=vec2(.49,.437);
  vec2 k=ctr+v*1.52/s;
  vec3 arc=tap(k);
  float mask=ramp(.38,.84,arc.r-arc.g)*ramp(.205,.336,k.y)*(1.-ramp(.29,.53,r));
  col=mix(col,arc*vec3(1.3,1.45,1.25),mask);
 }
 for(int i=0;i<2;i++){
   float f=fract(t*.38+float(i)*.5);
   vec2 u=vec2(.49,.437)+v*(1.53*exp(-2.1*f));
   vec3 ray=tap(u);
   float edge=ramp(.81,1.,ray.r)*ramp(.17,.43,ray.g)*ramp(.24,.32,u.y);
   col+=vec3(.88,.24,.058)*edge*sin(f*3.14159)*.8;
 }
 return col;
}
void main(){
 vec2 uv=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size;
 vec2 pos=uv*size;
 float m=ramp(.43,.84,travel);
 vec2 origin=mix(mix(vec2(.708,.448),vec2(.52,.61),narrow),vec2(.5,.43),m);
 vec2 v=(uv-origin)*size/mix(size.y,size.x*1.12,narrow);
 v*=1.-.26*ramp(0.,.53,travel)+.26*m;
 v.y*=1.08;
 v.x+=.13*v.y*v.y;
 vec3 col=tunnel(v,phase);
 float shadow=mix(.13+.87*ramp(.29,.68,uv.x),.17+.83*ramp(.3,.55,uv.y),narrow);
 shadow=mix(shadow,1.,m);
 col=min(col,vec3(1.5,1.15,1.05))*shadow*(1.+.21*velocity);
 col+=vec3(.015,.006,.004);
 col*=1.-.88*ramp(.59,.93,travel);
 col+=grain(gl_FragCoord.xy)*.037;
 // Each column opens from a collapsed row to its full, unmodified depth.
 if(travel>.5){
  vec2 st=(pos-box.xy)/box.z;
  float x=st.x;
  if(x>=0. && x<=1. && st.y>-.3 && st.y<1.3){
   float drift=scan(vec2(x,.38))-.75;
   float open=ramp(.645,.963,travel-(drift*.038+.018*sin(x*16.)));
   float readY=mix(.12,clamp(st.y,0.,1.),open);
   vec3 strip=tap(vec2(x,readY));
   float outside=max(-st.y,st.y-1.);
   float gain=mix(1.-ramp(.0,.5,outside),1.,step(outside,0.));
   if(st.y>1.) strip=mix(strip,tap(vec2(x*.67,.12)),.45*ramp(1.,1.13,st.y));
   if(st.y>1.) gain*=1.-ramp(.0,.26,st.y-1.);
   if(st.y<0.) gain*=1.-ramp(.0,.27,-st.y);
   float band=ramp(.566,.70,travel-.053*drift)*gain;
   col=mix(col,strip,band);
  }
 }
 // The dark curtain at the top and bottom edges, painted here instead of a separate page layer.
 vec3 dusk=vec3(.039,.016,.008);
 col=mix(col,dusk,.68*(1.-sat(uv.y/.2)));
 col=mix(col,dusk,.91*sat((uv.y-.62)/.38));
 pixel=vec4(col,1.);
}`
let gl,loc={},last=0,phase=.15,velocity=0,progress=0,previous=0,frame=0,range=1,ready=false,started=false,inView=true
let encore=null
// Weak GPUs, or a browser without hardware acceleration, get fewer pixels.
// If frames keep running long while the tunnel moves, the budget steps down and stays down.
let budget=1000000,slow=0,slowSum=0
function pace(dt){
 if(dt>.0195){
  slowSum+=dt
  if(++slow>=6&&budget>420000){
   // Step straight to roughly the size this device can hold at 60 fps.
   budget=Math.max(400000,budget*Math.max(.4,Math.min(.8,(.0165/(slowSum/slow))**2)))
   slow=0;slowSum=0
   measure()
  }
 } else if(slow>0&&--slow===0)slowSum=0
}
replay.addEventListener('click',()=>{
 if(encore===null){encore=performance.now();refresh()}
})
function init() {
 gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'})
 if(!gl) return
 const pr=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,`#version 300 es
 void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`],[gl.FRAGMENT_SHADER,fragment]]) {
   const shader=gl.createShader(type)
   gl.shaderSource(shader,src)
   gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(pr,shader)
 }
 gl.linkProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr))
 gl.useProgram(pr)
 for(const key of ['size','box','narrow','travel','phase','velocity'])loc[key]=gl.getUniformLocation(pr,key)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image)
}
function measure() {
 if(!ready)return
 const b=stage.getBoundingClientRect(),r=image.getBoundingClientRect()
 // About one million pixels at most. The art is grain and glow, CSS upscaling is fine.
 const res=Math.min(devicePixelRatio||1,1.5,Math.sqrt(budget/(b.width*b.height)))
 canvas.width=Math.round(b.width*res)
 canvas.height=Math.round(b.height*res)
 range=Math.max(1,track.offsetHeight-stage.offsetHeight)
 if(gl) {
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.uniform2f(loc.size,canvas.width,canvas.height)
  gl.uniform3f(loc.box,(r.left-b.left)*res,(r.top-b.top)*res,r.width*res)
  gl.uniform1f(loc.narrow,portrait.matches?1:0)
 }
 refresh(true)
}
function refresh(force) {
 if(force===true)last=0
 if(ready&&!frame&&inView&&!document.hidden)frame=requestAnimationFrame(draw)
}
function draw(now) {
 frame=0
 const dt=last?Math.min(.05,Math.max(.001,(now-last)/1000)):1/60
 if(last)pace((now-last)/1000)
 last=now
 const target=still.matches||!gl?1:clamp(scrollY/range)
 if(!started){previous=progress=target;started=true}
 const delta=target-previous
 previous=target
 velocity=Math.max(velocity*Math.exp(-dt*5),Math.min(1,Math.abs(delta)/(dt*1.2)))
 // Wheel steps glide: exponential approach with a 0.12 s time constant.
 progress+=(target-progress)*(1-Math.exp(-dt/.12))
 if(Math.abs(progress-target)<.0005)progress=target
 const p=progress
 // As on the original, the finished artwork can be opened again in place.
 let exposure=p
 if(encore!==null){
  const age=(now-encore)/1000
  if(age>=1.85||p<.99||still.matches)encore=null
  else exposure-=.344*ease(0,.43,age)*(1-ease(.43,1.85,age))
 }
 const locked=still.matches||!gl||p<.99
 if(replay.disabled!==locked)replay.disabled=locked
 if(!still.matches)phase+=dt*(.14+velocity*.79)+delta*3.1
 if(gl) {
  gl.uniform1f(loc.travel,exposure)
  gl.uniform1f(loc.phase,phase)
  gl.uniform1f(loc.velocity,velocity)
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 const ranges=[[-1,-.5,.072,.178],[.146,.214,.323,.409],[.382,.457,.535,.625]]
 voices.forEach((el,i)=>{
  const [a,b,c,d]=ranges[i]
  const fade=ease(a,b,p)*(1-ease(c,d,p))
  el.style.opacity=fade
  const fly=i===0?p*3:(p-(b+c)*.5)*3
  el.style.transform='translateY('+(-50-41*fly)+'%) scale('+(1+fly*.23)+')'
 })
 // The first-screen links step back as the fall begins, then the listen section follows the cover.
 const away=ease(.05,.2,p)
 footer.style.opacity=1-away
 footer.style.transform='translateY('+(away*18)+'px)'
 footer.style.visibility=away>.99?'hidden':'visible'
 endTitle.style.opacity=ease(.72,.80,p)
 if(!still.matches && gl && (p<.994||p!==target||encore!==null||velocity>.002))refresh()
}
function advance() {
 scrollTo({top:Math.min(range,scrollY+.3*range),behavior:'smooth'})
 refresh()
}
document.querySelector('.fall').onclick=advance
addEventListener('scroll',refresh,{passive:true})
addEventListener('resize',measure)
still.addEventListener('change',measure)
document.addEventListener('visibilitychange',()=>refresh(true))
new IntersectionObserver(e=>{inView=e[0].isIntersecting;if(inView)refresh(true)}).observe(stage)
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;image.style.visibility='visible';refresh()})
canvas.addEventListener('webglcontextrestored',()=>{init();image.style.visibility='hidden';measure()})
image.decode().then(()=>{init();if(!gl)image.style.visibility='visible';ready=true;measure()})
})()
