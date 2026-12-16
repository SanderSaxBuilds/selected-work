(() => {
'use strict'
const canvas=document.querySelector('canvas'), image=document.querySelector('main img')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'})
function printStill(){
 canvas.hidden=true
 image.hidden=false
 image.className='no-gl'
}
if(!gl){printStill();return}
const shared=`precision highp float;
uniform vec2 screen;
uniform vec2 a,b;
uniform float open,clock,portrait;
uniform sampler2D picture;
uniform vec2 tail[48];
vec2 frame(vec2 p) {
 // Keep the centre of the road intact, let the peripheral branches run out to the edges.
 vec2 d=p-.5;
 float aspect=screen.x/screen.y;
 vec2 st;
 if(aspect>1.){
   float width=mix(1.09,1.,open);
   st.x=.5+.49*tanh(d.x*aspect*1.69)/tanh(aspect*.845);
   st.y=mix(.646+d.y*width-.025*cos(d.x*5.),.5+d.y,open);
 }else{
   st.x=.5+d.x*mix(.8,1.,open);
   st.y=mix(.60+(d.y+.07)*1.57,.5+(d.y+.065)*screen.y/screen.x,open);
 }
 return st;
}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
`
const land=`#version 300 es
`+shared+`
out vec4 color;
float burn(vec2 d){
 float r=length(d);
 float spike=exp(-34.*abs(d.x)-480.*abs(d.y))+.34*exp(-55.*abs(d.y)-450.*abs(d.x));
 return 2.*exp(-45000.*r*r)+.65*exp(-200.*r)+.32*exp(-33.*r)+spike;
}
void main(){
 vec2 uv=vec2(gl_FragCoord.x,screen.y-gl_FragCoord.y)/screen;
 vec2 axis=screen/min(screen.x,screen.y);
 vec2 l=(uv-a)*axis, m=(uv-b)*axis;
 float field=0.;
 for(int i=0;i<18;i+=3){
    vec2 d=(uv-tail[i])*axis;
    d.y*=1.32;
    field=max(field,exp(-dot(d,d)*15.)*(1.-float(i)/21.));
 }
 field=max(field,exp(-dot(m,m)*36.)*.71);
 vec2 st=frame(uv);
 vec3 c=texture(picture,clamp(st,0.,1.)).rgb;
 float y=dot(c,vec3(.35,.54,.11));
 vec3 grey=vec3(y*1.1,y*1.01,y*.87);
 vec3 emulsion=mix(grey,c,.33);
 float edge=smoothstep(0.,.13,st.y)*(1.-smoothstep(.88,1.,st.y));
 // Expose high silver first. Forest shadows need both lights to develop.
 float exposure=mix(field,1.,open);
 float printLight=smoothstep(.04,.84,exposure+.09*(y-.4));
 float grit=hash(gl_FragCoord.xy);
 vec3 silver=pow(max(emulsion,vec3(.0)),vec3(.79))*(.88+.37*y);
 vec3 result=vec3(.015,.015,.011);
 result+=silver*edge*printLight*(.88+.20*grit);
 result+=vec3(.17,.128,.061)*exposure*edge*(1.-y)*(.5+.75*grit);
 result+=vec3(.96,.68,.28)*burn(l)+vec3(.91,.82,.56)*burn(m)*.8;
 result+=vec3(.09,.07,.05)*open;
 float roof=smoothstep(mix(.15,.095,portrait),mix(.42,.32,portrait),uv.y);
 float floor=1.-smoothstep(mix(.60,.51,portrait),mix(.82,.705,portrait),uv.y);
 result*=.13+.87*roof*floor;
 result+=vec3(.006,.005,.002)+.025*(grit-.5);
 color=vec4(result,1.);
}`
const dust=`#version 300 es
`+shared+`
out vec3 fire;
out float fine;
void main() {
 float i=float(gl_VertexID);
 float r=hash(vec2(i,28.22)),k=hash(vec2(15.25,i)),j=hash(vec2(i*.731,i*1.312));
 bool other=i>4200.;
 float age=pow(hash(vec2(i,1.27)),1.6);
 float n=age*22.;
 int first=int(n)+(other?24:0);
 vec2 pos=mix(tail[first],tail[first+1],fract(n));
 vec2 axis=min(screen.x,screen.y)/screen;
 vec2 normal=normalize((tail[first]-tail[first+1])/axis+vec2(.000001));
 normal=vec2(normal.y,-normal.x);
 float thread=floor(j*6.)*.88;
 float floatTime=clock*(.52+k);
 float scatter=(.013+.245*age)*pow(k,3.);
 vec2 flow=vec2(sin(floatTime+61.*r),cos(14.*r+floatTime))*.55+vec2(.24*sin(11.*j+floatTime),-.39);
 vec2 offset=(flow*scatter+normal*(.0013+.043*age)*sin(age*9.+thread+clock*.47));
 offset+=vec2(r-.5,j-.5)*(.003+.008*age);
 vec2 home=pos;
 pos+=offset*axis*(other?.68:1.);
 vec3 negative=texture(picture,clamp(frame(home+(vec2(k,j)-.5)*.082),0.,1.)).rgb;
 float exposure=.45+1.06*negative.r;
 float value=(1.-age*age)*(.19+.8*pow(r,3.))*(.85+.15*sin(clock*1.6+i*.22));
 float core=pow(j,15.)*pow(r,2.);
 vec3 sampleColor=mix(vec3(.42,.25,.085),negative,.58);
 sampleColor*=other?vec3(1.,1.,.95):vec3(1.34,1.,.69);
 fire=sampleColor*value*(.98+exposure+core*5.)*(other?.78:1.)*(1.-.65*open);
 fine=core;
 gl_PointSize=(1.+1.7*k+7.8*core)*clamp(min(screen.x,screen.y)/730.,.85,2.2);
 gl_Position=vec4(pos*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`
const fragment=`#version 300 es
precision highp float;
in vec3 fire;
in float fine;
out vec4 color;
void main(){
 vec2 xy=gl_PointCoord-.5;
 float d=dot(xy,xy);
 color=vec4(fire*(exp(-d*24.)+fine*.19*exp(-d*9.)),1.);
}`
function program(vert,frag) {
 const p=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
   const sh=gl.createShader(type)
   gl.shaderSource(sh,src)
   gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
   gl.attachShader(p,sh)
 }
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
 const args={p}
 for(const k of ['clock','screen','open','portrait','tail','a','b'])args[k]=gl.getUniformLocation(p,k)
 return args
}
const tail=new Float32Array(96)
const lerp=(a,b,s)=>a+(b-a)*s
function ease(from,to,v){
 const u=Math.min(1,Math.max(0,(v-from)/(to-from)))
 return u*u*(3-2*u)
}
let width,height,small,now=0,previous=0,met=-10,next=0,activeUntil=-1,landscape,embers,frame=0,inView=true
// About one million pixels at most, fewer on a weak GPU: if frames keep running long the budget steps down and stays down.
let budget=1000000,slow=0,slowSum=0
function pace(dt){
 if(dt>.0195){
  slowSum+=dt
  if(++slow>=6&&budget>420000){
   // Step straight to roughly the size this device can hold at 60 fps.
   budget=Math.max(400000,budget*Math.max(.4,Math.min(.8,(.0165/(slowSum/slow))**2)))
   slow=0;slowSum=0
   resize()
  }
 } else if(slow>0&&--slow===0)slowSum=0
}
let A,B,sourceA,sourceB,join,target,dragging=false
function idle(t) {
 return [.485+.277*Math.sin(t*.62-.29)+.059*Math.sin(1.31*t-.21),
   .475+.084*Math.cos(1.08*t)+.056*Math.sin(2.49*t)]
}
function ghost(t){
 return [.515+.262*Math.cos(.494*t+.015),.453-.064*Math.sin(.85*t+.28)+.035*Math.sin(1.62*t)]
}
function dist(p,q){return Math.hypot(width*(p[0]-q[0]),height*(p[1]-q[1]))/small}
function towards(p,q,s){return [lerp(p[0],q[0],s),lerp(p[1],q[1],s)]}
function meet(where) {
 if(now-met<5.2 || reduce.matches) return
 met=now
 sourceA=A
 sourceB=B
 join=towards(where,B,.48)
}
function resize() {
 const rect=canvas.getBoundingClientRect()
 width=rect.width
 height=rect.height
 small=Math.min(width,height)
 const px=Math.min(devicePixelRatio||1,1.5,Math.sqrt(budget/(width*height)))
 canvas.width=Math.round(width*px)
 canvas.height=Math.round(height*px)
 gl.viewport(0,0,canvas.width,canvas.height)
 if(!A||reduce.matches){
   for(let i=0;i<24;i++){
    tail.set(idle(-.148*i),2*i)
    tail.set(ghost(-.148*i),48+2*i)
   }
   A=idle(0)
   B=ghost(0)
 }
 wake()
}
// The lights only run while the park is on screen and the tab is visible.
function wake(){if(!frame&&landscape&&inView&&!document.hidden)frame=requestAnimationFrame(draw)}
function rest(){cancelAnimationFrame(frame);frame=0;previous=0}
function draw(ts) {
 frame=0
 const dt=previous?Math.min(.05,(ts-previous)/1000):0
 if(previous&&!reduce.matches)pace((ts-previous)/1000)
 previous=ts
 if(!reduce.matches)now+=dt
 const time=now-met
 const player=dragging||now<activeUntil?target:idle(now)
 const other=ghost(now)
 if(!reduce.matches) {
   if(time<(now<activeUntil?1.16:2.25)) {
     A=towards(sourceA,join,ease(0,.54,time))
     B=towards(sourceB,join,ease(0,.54,time))
   } else {
     A=towards(A,player,1-Math.exp(-dt*(now<activeUntil?16:4.25)))
     B=towards(B,other,1-Math.exp(-dt*4))
     // Let the second light catch any recent part of a stroke, even on a fast swipe.
     if(time>5.2){
       for(let i=0;i<13;i++){
        const p=i?[tail[i*2],tail[i*2+1]]:A
        if(dist(p,B)<.083-i*.0024){meet(p);break}
       }
     }
   }
   if(now>=next){
    tail.copyWithin(2,0,46)
    tail.copyWithin(50,48,94)
    next=now+.112
   }
   tail.set(A,0)
   tail.set(B,48)
 }
 const open=reduce.matches?.78:ease(.32,1.04,time)*(1-ease(2.12,3.67,time))
 for(const obj of [landscape,embers]) {
   gl.useProgram(obj.p)
   gl.uniform2f(obj.screen,canvas.width,canvas.height)
   gl.uniform1f(obj.clock,now)
   gl.uniform1f(obj.open,open)
   gl.uniform1f(obj.portrait,width<height?1:0)
   gl.uniform2fv(obj.a,A)
   gl.uniform2fv(obj.b,B)
   gl.uniform2fv(obj.tail,tail)
   if(obj===landscape){
    gl.disable(gl.BLEND)
    gl.drawArrays(gl.TRIANGLES,0,3)
   } else {
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    gl.drawArrays(gl.POINTS,0,5900)
   }
 }
 if(!reduce.matches)wake()
}
function point(e) {
 if(!A||reduce.matches)return
 const r=canvas.getBoundingClientRect()
 target=[(e.clientX-r.left)/width,(e.clientY-r.top)/height].map(x=>Math.min(1,Math.max(0,x)))
 activeUntil=now+2.15
}
canvas.addEventListener('pointerdown',e=>{dragging=true;canvas.setPointerCapture(e.pointerId);point(e)})
canvas.addEventListener('pointermove',point)
canvas.addEventListener('lostpointercapture',()=>{dragging=false;activeUntil=now+1.35})
canvas.addEventListener('keydown',e=>{
 if(!A||reduce.matches)return
 const v={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]}[e.key]
 if(v){
   e.preventDefault()
   target=(activeUntil>=now?target:A).map((x,i)=>Math.max(.04,Math.min(.96,x+v[i])))
   activeUntil=now+3
 }
 if(e.key==='Enter')meet(A)
})
function init(){
 landscape=program(`#version 300 es
 void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,land)
 embers=program(dust,fragment)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image)
 resize()
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);frame=0;printStill()})
canvas.addEventListener('webglcontextrestored',()=>{canvas.hidden=false;image.hidden=true;init()})
addEventListener('resize',resize)
new IntersectionObserver(e=>{inView=e[0].isIntersecting;inView?wake():rest()}).observe(canvas)
document.addEventListener('visibilitychange',()=>document.hidden?rest():wake())
reduce.addEventListener('change',()=>{A=undefined;now=0;previous=0;next=0;met=-10;activeUntil=-1;resize()})
image.decode().then(init)
})()
