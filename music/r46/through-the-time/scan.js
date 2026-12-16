/* Through the Time, r46. One effect: a slit scan. The r45 tunnel is printed once as a still
   backdrop, the cover sits in it, and a single row of the cover is read out and stretched into
   the streak under it. Scrolling the first screen moves that row, a line of light, down through
   the cover, as on the first Through the Time page. Nothing else moves. */
(() => {
'use strict'
const hero = document.querySelector('.hero')
const canvas = hero.querySelector('canvas')
const image = hero.querySelector('.cover')
const still = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = v => Math.max(0, Math.min(1, v))

const vertex = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`

// The r45 tunnel, held at one moment. It is drawn only when the size changes.
const backdrop = `#version 300 es
precision highp float;
uniform sampler2D art;
uniform vec2 size, origin;
uniform float narrow;
out vec4 pixel;
float sat(float x){return clamp(x,0.,1.);}
float ramp(float lo,float hi,float t){return smoothstep(lo,hi,t);}
vec3 tap(vec2 uv){return texture(art,clamp(uv,0.,1.)).rgb;}
float scan(vec2 uv){vec3 c=tap(uv);return c.r-.31*c.b+.77*c.g;}
float p5(float x){float y=x*x;return y*y*x;}
vec3 tunnel(vec2 v,float t){
 float r=max(.0001,length(v));
 float z=log(r+.004);
 float a=atan(v.y,v.x);
 float bend=.44*r+.06*sin(4.*a-.6*r)+.16*sin(2.*a+t*.16);
 float q=a+bend-.08*sin(.5*t+z);
 float w=.5+.5*sin(q);
 float p=z-t;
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
 vec3 col=vec3(.045,.023,.019);
 col+=vec3(.84,.06,.015)*wall*(.23+.72*strand)*flux;
 col+=vec3(.71,.095,.035)*(p5(fringe)*.2+strand*.14)*flux;
 col+=vec3(1.7,.54,.18)*hot*(.18+wall);
 col+=vec3(.54,.43,.32)*p5(1.-wall)*fringe*fringe*(.08+.54*strand)*flux;
 col*=.3+.7*ramp(.055,.43,r);
 return col;
}
void main(){
 vec2 uv=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size;
 vec2 v=(uv-origin)*size/mix(size.y,size.x*1.12,narrow);
 v.y*=1.08;
 v.x+=.13*v.y*v.y;
 vec3 col=tunnel(v,1.35);
 float shadow=mix(.13+.87*ramp(.29,.68,uv.x),.17+.83*ramp(.3,.55,uv.y),narrow);
 col=min(col,vec3(1.5,1.15,1.05))*shadow*.62;
 col+=vec3(.015,.006,.004);
 vec3 dusk=vec3(.039,.016,.008);
 col=mix(col,dusk,.68*(1.-sat(uv.y/.2)));
 col=mix(col,dusk,.8*sat((uv.y-.7)/.3));
 pixel=vec4(col,1.);
}`

// Every scroll frame: the stored backdrop, the cover, the scan line and the two streaks.
const composite = `#version 300 es
precision highp float;
uniform sampler2D art, back;
uniform vec2 size;
uniform vec4 box;
uniform float row, res;
out vec4 pixel;
float sat(float x){return clamp(x,0.,1.);}
vec3 tap(vec2 uv){return texture(art,clamp(uv,0.,1.)).rgb;}
float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.0058371))))-.5;}
void main(){
 vec2 pos=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
 vec3 col=texelFetch(back,ivec2(gl_FragCoord.xy),0).rgb;
 vec2 st=(pos-box.xy)/box.zw;
 if(st.x>=0.&&st.x<=1.){
  if(st.y<0.){
   // Above the cover: its first row of red haze, pulled up to the top edge.
   float k=sat(1.+st.y*box.w/max(box.y,1.));
   vec3 s=tap(vec2(st.x,.012));
   col=mix(col,s*(.55+.45*k),.25+.75*k*k);
  }else if(st.y<=1.){
   col=tap(st);
   // The scan: a thin line of light across the cover at the row being read.
   float d=(st.y-row)*box.w/res;
   vec3 lit=tap(vec2(st.x,row));
   col+=(lit*1.4+vec3(.32,.12,.06))*exp(-d*d*.9);
   col+=lit*.5*exp(-abs(d)*.16);
  }else{
   // Below the cover: that same row, stretched down to the bottom of the screen.
   float run=max(size.y-box.y-box.w,1.);
   float k=1.-sat((st.y-1.)*box.w/run);
   vec3 s=tap(vec2(st.x,row));
   s*=.94+.12*grain(vec2(gl_FragCoord.x,7.));
   col=mix(col,s*(.45+.55*k),.2+.8*k*k);
  }
 }
 col+=grain(gl_FragCoord.xy)*.03;
 pixel=vec4(col,1.);
}`

// About one million pixels at most. A software renderer starts lower, and if frames keep running
// long while the effect moves, the budget steps down to what this device can hold and stays down.
let budget=1000000,slow=0,slowSum=0
function software(g){
 let name=String(g.getParameter(g.RENDERER))
 if(/^webkit webgl$/i.test(name)){const info=g.getExtension('WEBGL_debug_renderer_info');if(info)name=String(g.getParameter(info.UNMASKED_RENDERER_WEBGL))}
 if(/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name))budget=480000
}
function pace(dt,again){
 if(dt>.0195){
  slowSum+=dt
  if(++slow>=4&&budget>420000){
   budget=Math.max(400000,budget*Math.max(.4,Math.min(.8,(.0165/(slowSum/slow))**2)))
   slow=0;slowSum=0
   again()
  }
 } else if(slow>0&&--slow===0)slowSum=0
}
let gl=null, back=null, mix=null, art=null, store=null, fbo=null
let ready=false, frame=0, last=0, p=0, started=false, inView=true, heroH=1, res=1, box=[0,0,1,1]

function compile(vs,fs){
 const pr=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,src)
  gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(pr,sh)
 }
 gl.linkProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
 const u={pr}
 for(const k of ['art','back','size','origin','narrow','box','row','res'])u[k]=gl.getUniformLocation(pr,k)
 return u
}
function texture(unit,filter){
 const t=gl.createTexture()
 gl.activeTexture(gl.TEXTURE0+unit)
 gl.bindTexture(gl.TEXTURE_2D,t)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter)
 return t
}
function flat(){
 gl=null
 document.documentElement.classList.add('flat')
}
function init(){
 gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'})
 if(!gl)return flat()
 software(gl)
 back=compile(vertex,backdrop)
 mix=compile(vertex,composite)
 art=texture(0,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image)
 store=texture(1,gl.NEAREST)
 fbo=gl.createFramebuffer()
}
function measure(){
 if(!ready)return
 const h=hero.getBoundingClientRect(), r=image.getBoundingClientRect()
 heroH=Math.max(1,hero.offsetHeight)
 // Device pixel ratio capped at 1.5, the pixel count held to the budget.
 res=Math.min(devicePixelRatio||1,1.5,Math.sqrt(budget/(h.width*h.height)))
 const W=canvas.width=Math.round(h.width*res), H=canvas.height=Math.round(h.height*res)
 box=[(r.left-h.left)*res,(r.top-h.top)*res,r.width*res,r.height*res]
 if(gl){
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D,store)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,store,0)
  gl.viewport(0,0,W,H)
  gl.useProgram(back.pr)
  gl.uniform1i(back.art,0)
  gl.uniform2f(back.size,W,H)
  gl.uniform2f(back.origin,(box[0]+box[2]*.5)/W,(box[1]+box[3]*.47)/H)
  gl.uniform1f(back.narrow,W<H?1:0)
  gl.drawArrays(gl.TRIANGLES,0,3)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.useProgram(mix.pr)
  gl.uniform1i(mix.art,0)
  gl.uniform1i(mix.back,1)
  gl.uniform2f(mix.size,W,H)
  gl.uniform4f(mix.box,...box)
  gl.uniform1f(mix.res,res)
 }
 last=0
 paint()
}
function target(){
 // p is 0 at the top and 1 once the first screen has left. Reduced motion holds one frame.
 return still.matches?.35:clamp(scrollY/heroH)
}
function paint(force){
 if(force===true)started=false
 if(ready&&gl&&!frame&&inView&&!document.hidden)frame=requestAnimationFrame(draw)
}
function draw(now){
 frame=0
 const dt=last?Math.min(.05,Math.max(.001,(now-last)/1000)):1/60
 if(last)pace((now-last)/1000,measure)
 last=now
 const t=target()
 if(!started||still.matches){p=t;started=true}
 // Wheel steps glide toward the scroll position with a 0.1 s time constant.
 else p+=(t-p)*(1-Math.exp(-dt/.1))
 if(Math.abs(p-t)<.0004)p=t
 // The line runs from the haze at the top of the cover, through the arc, into the grey.
 gl.uniform1f(mix.row,.05+.67*clamp(p/.65))
 gl.drawArrays(gl.TRIANGLES,0,3)
 if(p!==t)paint()
 else last=0
}
addEventListener('scroll',paint,{passive:true})
addEventListener('resize',measure)
still.addEventListener('change',()=>paint(true))
document.addEventListener('visibilitychange',()=>{last=0;paint()})
new IntersectionObserver(e=>{inView=e[0].isIntersecting;if(inView){last=0;paint()}}).observe(hero)
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);frame=0;flat()})
canvas.addEventListener('webglcontextrestored',()=>{document.documentElement.classList.remove('flat');init();measure()})
image.decode().catch(()=>0).then(()=>{init();ready=true;measure()})
})()
