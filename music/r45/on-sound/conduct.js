(() => {
'use strict'
const track=document.querySelector('.track'), hall=document.querySelector('.hall'), canvas=hall.querySelector(':scope>canvas')
const img=hall.querySelector('img')
const cursor=hall.querySelector('input'), now=hall.querySelector('output')
// The waveform is one small 2D canvas. Its two colours are printed once into
// side buffers, so a move only copies two strips and draws the playhead.
const wave=hall.querySelector('.wave'), pen=wave.getContext('2d',{willReadFrequently:true})
let dim=null,lit=null,waveW=0,waveH=0,drawnX=-1
function print(color){
 const b=document.createElement('canvas')
 b.width=waveW;b.height=waveH
 const c=b.getContext('2d',{willReadFrequently:true}), n=data.profile.length, step=waveW/n
 c.fillStyle=color
 data.profile.forEach((v,i)=>{
   const h=Math.max(1,(3+v*.19)/100*waveH)
   c.fillRect(Math.round(i*step),Math.round(waveH/2-h),Math.max(1,Math.round(step*2/3)),Math.round(2*h))
 })
 return b
}
function shapeWave(){
 const r=wave.getBoundingClientRect(), k=Math.min(devicePixelRatio||1,2)
 const w=Math.max(1,Math.round(r.width*k)), h=Math.max(1,Math.round(r.height*k))
 if(dim&&w===waveW&&h===waveH)return
 waveW=wave.width=w
 waveH=wave.height=h
 dim=print('#c67286');lit=print('#ffb8da')
 drawnX=-1
}
function paintWave(pct){
 const x=Math.max(0,Math.min(waveW,Math.round(pct/100*waveW)))
 if(x===drawnX||!dim)return
 drawnX=x
 pen.clearRect(0,0,waveW,waveH)
 if(x>0)pen.drawImage(lit,0,0,x,waveH,0,0,x,waveH)
 if(x<waveW)pen.drawImage(dim,x,0,waveW-x,waveH,x,0,waveW-x,waveH)
 pen.fillStyle='#fff'
 const w=Math.max(2,Math.round(waveW/400))
 pen.fillRect(Math.min(waveW-w,Math.max(0,x-w/2)),Math.round(waveH*.02),w,Math.round(waveH*.96))
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const slim=matchMedia('(max-width:770px) and (orientation:portrait)')
const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,powerPreference:'high-performance'})
const fragment=`#version 300 es
precision highp float;
uniform vec2 size;
uniform float narrow;
uniform sampler2D room;
uniform float level[11];
out vec4 pixel;
float sat(float x){return clamp(x,0.,1.);}
vec3 printStock(vec3 c){
 float pink=c.g*.68+c.b*.32;
 return vec3(1.13*c.r+.14*pink,.39*c.g+.61*pow(pink,1.2),.29*c.g+.80*c.b)*vec3(1.06,1.,1.06);
}
vec3 at(vec2 p){return printStock(texture(room,clamp(p,.0,1.)).rgb);}
float grain(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711,.00583715))))-.5;}
// Height at the centre-left bank, in thousandths of the original photo.
// Front to back. The near seats pitch up more on the right of the aisle.
const float cut[11]=float[11](714.,650.,619.,592.,568.,549.,530.,515.,501.,487.,473.);
float edge(int i,float x) {
 float k=(cut[i]-473.)/241.;
 float u=x-.34;
 return .001*(cut[i]+k*(-74.*u+119.*u*u-17.*smoothstep(.12,.33,u)));
}
void main() {
 vec2 screen=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size;
 float roar=level[10];
 vec2 uv=(screen-vec2(.5,.475))/(1.+roar*.123)+vec2(.5,.475);
 vec3 black=vec3(.048,.009,.019);
 vec3 col=black;
 float tilt=(uv.x-.5);
 float top=.143+.018*tilt;
 if(uv.y<.4){
   float t=uv.y/top;
   vec2 p=vec2(uv.x,.042+t*.264);
   p.y+=.019*tilt*tilt-.019*level[9];
   vec3 beams=at(p);
   // The exposed ceiling negative folds above the type.
   float take=.24+.68*smoothstep(.20,.99,t);
   col+=beams*take*(1.-smoothstep(.72,1.23,t));
   col+=vec3(.094,.006,.017)*(1.-smoothstep(0.,.38,uv.y));
 }
 float x=.49+tilt*mix(.973,.528,narrow);
 float farY=mix(.429,.465,narrow);
 float stretch=mix(1.23,1.05,narrow);
 float bend=(tilt*tilt-.08)*(.10+.05*roar);
 float y=uv.y-bend;
 if(y>farY-.14 && y<.88) {
   float balcony=.468+(y-farY)/stretch;
   vec3 back=at(vec2(x,balcony));
   col+=back*(.24+.1*roar)*smoothstep(farY-.13,farY,y)*(1.-smoothstep(farY-.01,farY+.005,y));
   float mixY=0.;
   for(int i=0;i<10;i++){
     float volume=level[i];
     float away=float(i)/9.;
     float pull=volume*mix(.046,.028,away);
     float u=.49+(x-.49)/(1.+volume*.026);
     float from=edge(i+1,u);
     float to=edge(i,u);
     float height=to-from;
     float baseline=farY+(from-.473)*stretch;
     float lift=baseline-pull;
     float c=(y-lift)/(height*stretch);
     if(c>=0. && c<1.+pull/(height*stretch)){
       float row=clamp(c/.92,0.,1.);
       vec2 st=vec2(u,mix(from,to,row));
       vec3 seat=at(st);
       vec3 dye=mix(vec3(.98,.56,.63),vec3(1.17,.88,.94),volume);
       seat=seat*dye*(1.04+volume*.16+roar*.08);
       seat+=vec3(.18,.035,.083)*seat.r*pow(1.-row,3.);
       // Light caught on the underside of a lifted row comes from that row's rim.
       if(c>.92){
         vec3 edgeColor=at(vec2(u,from+height*.19));
         seat=black+edgeColor*vec3(.41,.08,.17)*exp(-4.*(c-.92));
         seat+=edgeColor*vec3(1.,.48,.65)*volume*.74*exp(-95.*abs(c-.954));
       }
       col=seat;
       mixY=1.;
       break;
     }
   }
   if(mixY<.5 && y>farY+.14) {
     vec3 floorInk=at(vec2(x,.783+(y-.74)*1.14));
     col+=floorInk*vec3(.30,.08,.125)*(1.-smoothstep(.67,.82,y));
   }
 }
 col=mix(col,black,smoothstep(.695,.81,screen.y));
 col*=.50+.50*smoothstep(.042,.128,screen.y);
 col+=vec3(.029,.024,.024)*grain(gl_FragCoord.xy);
 pixel=vec4(col,1.);
}`
const levels=new Float32Array(11)
let warm=0,data,locations,frame=0,last=0,range=1,drag=false,seekTime=0,seconds=-1,shown='',inView=true,started=false
// About one million pixels at most, fewer on a weak GPU: if frames keep running long the budget steps down and stays down.
let budget=1000000,slow=0,slowSum=0
function pace(dt){
 if(dt>.0195){
  slowSum+=dt
  if(++slow>=6&&budget>420000){
   // Step straight to roughly the size this device can hold at 60 fps.
   budget=Math.max(400000,budget*Math.max(.4,Math.min(.8,(.0165/(slowSum/slow))**2)))
   slow=0;slowSum=0
   size()
  }
 } else if(slow>0&&--slow===0)slowSum=0
}
const clamp=x=>Math.min(1,Math.max(0,x))
function still(){
 canvas.hidden=true
 img.className='flat'
 img.hidden=false
}
function initGL(){
 if(!gl)return still()
 const program=gl.createProgram()
 for(const [kind,src] of [[gl.VERTEX_SHADER,`#version 300 es
 void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`],[gl.FRAGMENT_SHADER,fragment]]){
   const part=gl.createShader(kind)
   gl.shaderSource(part,src)
   gl.compileShader(part)
   if(!gl.getShaderParameter(part,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(part))
   gl.attachShader(program,part)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 locations={}
 for(const key of ['size','narrow','level'])locations[key]=gl.getUniformLocation(program,key)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img)
}
function stamp(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function wake(force){
 if(force===true)last=0
 if(!frame&&data&&inView&&!document.hidden)frame=requestAnimationFrame(draw)
}
function size(){
 if(!data)return
 const rect=hall.getBoundingClientRect()
 const res=Math.min(devicePixelRatio||1,1.5,Math.sqrt(budget/(rect.width*rect.height)))
 canvas.width=Math.round(res*rect.width)
 canvas.height=Math.round(res*rect.height)
 range=Math.max(1,track.offsetHeight-hall.offsetHeight)
 shapeWave()
 if(gl){
   gl.viewport(0,0,canvas.width,canvas.height)
   gl.uniform2f(locations.size,canvas.width,canvas.height)
   gl.uniform1f(locations.narrow,slim.matches?1:0)
 }
 wake(true)
}
function draw(ts){
 frame=0
 const dt=last?Math.min(.05,(ts-last)*.001):1/60
 if(last&&!reduce.matches)pace((ts-last)*.001)
 const target=reduce.matches?seekTime:clamp(scrollY/range)*data.duration
 // The song position glides toward the scroll position, so wheel steps never jump.
 if(!started||reduce.matches||drag){seconds=target;started=true}
 else seconds+=(target-seconds)*(1-Math.exp(-dt/.12))
 if(Math.abs(seconds-target)<.02)seconds=target
 paintWave(100*seconds/data.duration)
 const time=stamp(seconds)
 if(time!==shown){
   shown=time
   now.value=time
   if(!drag)cursor.value=seconds
   cursor.setAttribute('aria-valuetext',time+' of '+stamp(data.duration))
 }
 // A held chord for reduced motion. The transport stays usable.
 const t=(reduce.matches?data.previewStart+4.7:seconds)*data.fps
 const i=Math.max(0,Math.min(Math.floor(t),Math.floor(data.rows.length/11)-2))
 const f=clamp(t-i)
 // A few frames right after loading measure this device, so any resolution change happens before the first scroll.
 let moving=seconds!==target||warm>0
 if(warm>0)warm--
 for(let k=0;k<11;k++){
   const j=i*11+k
   const next=(data.rows[j]*(1-f)+data.rows[j+11]*f)/255
   const diff=next-levels[k]
   const speed=k===10?10:18
   if(Math.abs(diff)>.002 && last && !reduce.matches){
    levels[k]+=diff*(1-Math.exp(-speed*dt))
    moving=true
   }else levels[k]=next
 }
 if(gl){
  gl.uniform1fv(locations.level,levels)
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 last=ts
 if(moving)wake()
 else last=0
}
function scrub(){
 if(!data)return
 seekTime=Number(cursor.value)
 if(!reduce.matches)window.scrollTo({top:range*seekTime/data.duration,behavior:'instant'})
 wake()
}
cursor.addEventListener('pointerdown',()=>{drag=true})
for(const event of ['pointerup','pointercancel','blur'])cursor.addEventListener(event,()=>{drag=false;wake()})
cursor.addEventListener('input',scrub)
cursor.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return
 e.preventDefault()
 cursor.value=Number(cursor.value)+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)*(e.shiftKey?10:1)
 scrub()
})
addEventListener('scroll',wake,{passive:true})
addEventListener('resize',size)
reduce.addEventListener('change',size)
document.addEventListener('visibilitychange',()=>wake(true))
new IntersectionObserver(e=>{inView=e[0].isIntersecting;if(inView)wake(true)}).observe(hall)
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();still()})
canvas.addEventListener('webglcontextrestored',()=>{img.hidden=true;canvas.hidden=false;initGL();size()})
Promise.all([img.decode(),fetch('score.json').then(r=>r.json())]).then(([,analysis])=>{
 data=analysis
 cursor.max=data.duration
 document.querySelector('.duration').textContent=stamp(data.duration)
 initGL()
 warm=14
 size()
})
})()
