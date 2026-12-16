/* On Sound, r46. One effect: the ten rows of seats lift with the song. Scrolling the first
   screen away plays 28 seconds of the chorus through the hall, bass in the front rows, air at
   the back. score.json holds that stretch as a soft envelope, ten frames a second. */
(() => {
'use strict'
const hall=document.querySelector('.hall'), canvas=hall.querySelector('canvas'), img=hall.querySelector('img')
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
// Every row edge shares one curve across the hall, scaled by how far the row is from the back:
// edge(i)=.001*(cut[i]+(cut[i]-473)/241*curve(x)), which is linear in cut[i] once curve(x) is known.
vec2 edgeLine(float x) {
 float u=x-.34;
 float f=-74.*u+119.*u*u-17.*smoothstep(.12,.33,u);
 return vec2(.001*(1.+f/241.),-.001*473.*f/241.);
}
void main() {
 vec2 screen=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size;
 float roar=level[10];
 vec2 uv=(screen-vec2(.5,.475))/(1.+roar*.035)+vec2(.5,.475);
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
   // Rows only ever lift, so nothing below the front row or far above the back row can be a seat.
   vec2 e=edgeLine(x);
   float to=e.x*cut[0]+e.y;
   bool inRows=y<farY+(to-.473)*stretch+.004 && y>farY+(e.x*cut[10]+e.y-.473)*stretch-.05;
   for(int i=0;i<10;i++){
     if(!inRows)break;
     float volume=level[i];
     float away=float(i)/9.;
     float pull=volume*mix(.046,.028,away);
     float u=.49+(x-.49)/(1.+volume*.026);
     float from=e.x*cut[i+1]+e.y;
     if(i>0)to=e.x*cut[i]+e.y;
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
// About one million pixels at most. A software renderer starts lower, and if frames keep running
// long while the effect moves, the budget steps down to what this device can hold and stays down.
let budget=1000000,slow=0,slowSum=0
function software(g){
 let name=String(g.getParameter(g.RENDERER))
 if(/^webkit webgl$/i.test(name)){const info=g.getExtension('WEBGL_debug_renderer_info');if(info)name=String(g.getParameter(info.UNMASKED_RENDERER_WEBGL))}
 if(/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name))budget=300000
}
function pace(dt,again){
 if(dt>.0195){
  slowSum+=dt
  if(++slow>=4&&budget>320000){
   budget=Math.max(300000,budget*Math.max(.4,Math.min(.8,(.0165/(slowSum/slow))**2)))
   slow=0;slowSum=0
   again()
  }
 } else if(slow>0&&--slow===0)slowSum=0
}
if(gl)software(gl)
const levels=new Float32Array(11)
const clamp=x=>Math.min(1,Math.max(0,x))
let data,locations,frame=0,last=0,p=0,started=false,inView=true,heroH=1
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
// Draw only while the first screen is visible and the tab is open, and only while p moves.
function wake(){
 if(!frame&&data&&gl&&!canvas.hidden&&inView&&!document.hidden)frame=requestAnimationFrame(draw)
}
function size(){
 if(!data)return
 const rect=hall.getBoundingClientRect()
 heroH=Math.max(1,hall.offsetHeight)
 // Device pixel ratio capped at 1.5, the pixel count held to the budget.
 const res=Math.min(devicePixelRatio||1,1.5,Math.sqrt(budget/(rect.width*rect.height)))
 canvas.width=Math.round(res*rect.width)
 canvas.height=Math.round(res*rect.height)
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
 const dt=last?Math.min(.05,Math.max(.001,(ts-last)*.001)):1/60
 if(last)pace((ts-last)*.001,size)
 last=ts
 // p is 0 at the top and 1 once the first screen has left. Reduced motion holds one chord.
 const t=reduce.matches?.35:clamp(scrollY/heroH)
 if(!started||reduce.matches){p=t;started=true}
 // Wheel steps glide toward the scroll position with a 0.1 s time constant.
 else p+=(t-p)*(1-Math.exp(-dt/.1))
 if(Math.abs(p-t)<.0004)p=t
 const n=data.rows.length/11
 const f=p*(n-1), i=Math.min(n-2,Math.floor(f)), w=f-i
 for(let k=0;k<11;k++)levels[k]=(data.rows[i*11+k]*(1-w)+data.rows[i*11+11+k]*w)/255
 gl.uniform1fv(locations.level,levels)
 gl.drawArrays(gl.TRIANGLES,0,3)
 if(p!==t)wake()
 else last=0
}
addEventListener('scroll',wake,{passive:true})
addEventListener('resize',size)
reduce.addEventListener('change',()=>{started=false;wake()})
document.addEventListener('visibilitychange',()=>{last=0;wake()})
new IntersectionObserver(e=>{inView=e[0].isIntersecting;if(inView){last=0;wake()}}).observe(hall)
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);frame=0;still()})
canvas.addEventListener('webglcontextrestored',()=>{img.hidden=true;canvas.hidden=false;initGL();size()})
Promise.all([img.decode(),fetch('score.json').then(r=>r.json())]).then(([,score])=>{
 data=score
 initGL()
 size()
})
})()
