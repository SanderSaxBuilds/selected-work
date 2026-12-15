(() => {
'use strict'
const hall=document.querySelector('.hall'), canvas=hall.querySelector('canvas')
const img=hall.querySelector('img'), more=hall.querySelector('.more')
const cursor=hall.querySelector('input'), now=hall.querySelector('output')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const slim=matchMedia('(max-width:770px) and (orientation:portrait)')
const audio=hall.querySelector('audio')
const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false})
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
   for(int i=9;i>=0;i--){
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
       mixY=max(mixY,1.);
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
let data,locations,frame=0,last=0,lastTime=-1,range=0,drag=false,seekTime=0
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
function wake(){if(!frame&&data)frame=requestAnimationFrame(draw)}
function size(){
 if(!data)return
 const rect=hall.getBoundingClientRect()
 const res=Math.min(devicePixelRatio,2,Math.sqrt(2850000/(rect.width*rect.height)))
 canvas.width=Math.round(res*rect.width)
 canvas.height=Math.round(res*rect.height)
 range=document.documentElement.scrollHeight-innerHeight
 if(gl){
   gl.viewport(0,0,canvas.width,canvas.height)
   gl.uniform2f(locations.size,canvas.width,canvas.height)
   gl.uniform1f(locations.narrow,slim.matches?1:0)
 }
 last=0
 wake()
}
function draw(ts){
 frame=0
 const playing=!audio.paused&&!audio.ended
 const seconds=playing?data.previewStart+audio.currentTime:
   reduce.matches||drag?seekTime:clamp(scrollY/Math.max(range,1))*data.duration
 if(lastTime!==seconds){
   if(!drag)cursor.value=seconds
   const time=stamp(seconds)
   if(time!==now.value)now.value=time
   cursor.setAttribute('aria-valuetext',time+' of '+stamp(data.duration))
   document.querySelector('.timeline').style.setProperty('--pos',100*seconds/data.duration+'%')
   lastTime=seconds
 }
 const dt=(ts-last)*.001
 // A held chord for reduced motion. The transport stays usable.
 const t=(reduce.matches?data.previewStart+4.7:seconds)*data.fps
 const i=Math.min(Math.floor(t),Math.floor(data.rows.length/11)-2)
 const f=clamp(t-i)
 let moving=false
 for(let k=0;k<11;k++){
   const j=i*11+k
   const next=(data.rows[j]*(1-f)+data.rows[j+11]*f)/255
   const diff=next-levels[k]
   const speed=playing?(k===10?15:44):(k===10?10:18)
   if(Math.abs(diff)>.002 && last && !reduce.matches){
    levels[k]+=diff*(1-Math.exp(-speed*dt))
    moving=true
   }else levels[k]=next
 }
 if(gl && (!reduce.matches||!last)){
  gl.uniform1fv(locations.level,levels)
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 last=ts
 if(moving||playing)wake()
}
function scrub(){
 if(!data)return
 seekTime=Number(cursor.value)
 if(!audio.paused) {
   const offset=seekTime-data.previewStart
   if(offset>=0&&offset<data.previewLength)audio.currentTime=offset
   else audio.pause()
 }
 if(!reduce.matches)window.scrollTo({top:range*seekTime/data.duration,behavior:'instant'})
 wake()
}
function expand(show){
 more.setAttribute('aria-expanded',String(show))
 hall.classList.toggle('expanded',show)
}
more.addEventListener('click',()=>expand(!hall.classList.contains('expanded')))
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&hall.classList.contains('expanded')){expand(false);more.focus()}
})
cursor.addEventListener('pointerdown',()=>{drag=true})
for(const event of ['pointerup','pointercancel','blur'])cursor.addEventListener(event,()=>{drag=false;wake()})
cursor.addEventListener('input',scrub)
cursor.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return
 e.preventDefault()
 cursor.value=Number(cursor.value)+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)*(e.shiftKey?10:1)
 scrub()
})
for(const event of ['play','pause','ended','seeked'])audio.addEventListener(event,wake)
addEventListener('scroll',wake,{passive:true})
addEventListener('resize',size)
reduce.addEventListener('change',size)
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();still()})
canvas.addEventListener('webglcontextrestored',()=>{img.hidden=true;canvas.hidden=false;initGL();size()})
Promise.all([img.decode(),fetch('score.json').then(r=>r.json())]).then(([,analysis])=>{
 data=analysis
 cursor.max=data.duration
 document.querySelector('.duration').textContent=stamp(data.duration)
 const path=data.profile.map((v,i)=>{
    const h=3+v*.19
    return 'M'+(3*i)+' '+(50-h)+'h2v'+(2*h)+'h-2Z'
 }).join('')
 document.getElementById('bars').setAttribute('d',path)
 initGL()
 size()
})
})()
