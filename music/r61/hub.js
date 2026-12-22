// One push through eleven covers. Scroll is the only clock.
(() => {
const D = window.DOORS, N = D.length, doc = document, root = doc.documentElement;
const cv = doc.getElementById('push'), gl = cv.getContext('webgl2', {antialias:false, alpha:false, powerPreference:'high-performance'});
if (!gl) return;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // then covers cut from one to the next
root.classList.add('live');

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D A,B,C,H,L; uniform vec2 R; uniform vec3 cam; uniform vec4 ha,hb,hc; // hole cx,cy,w,open
uniform vec3 la; uniform vec4 lg; uniform float P,pxA,shA,shB; uniform vec2 tp; uniform vec2 par; uniform float T;
out vec4 o;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float sdf(vec2 u, vec4 h, float cell){ // u in cover units, returns distance in units of the opening
  if(h.z<=0.) return -9.;
  vec2 q=(u-h.xy)/h.z; vec2 a=q*.5+.5; vec2 c=clamp(a,.004,.996);
  vec2 t=(vec2(mod(cell,4.),floor(cell/4.))+c)/vec2(4.,3.);
  return (textureLod(H,t,0.).r-.502)*1.004-length(a-c)*2.;
}
vec3 cover(sampler2D t, vec2 u, vec2 dx, vec2 dy){ return textureGrad(t,u,dx,dy).rgb; }
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y), s=(f-.5*R)/R.y;
  vec2 u=cam.xy+s*cam.z; vec2 du=vec2(cam.z/R.y,0.);
  // the photo you are leaving breaks into its own pixels, coarser away from the opening
  vec2 v=u; float lod=-1.; float S=1800.;
  float far=length((u-ha.xy)/cam.z);
  float lv=0.;
  if(pxA>.0){
    float mg=log2(max(cam.z*S/R.y,1e-4));
    for(float l=7.; l>=0.; l-=1.){
      float n=exp2(l)/S; vec2 c=(floor(u/n)+.5)*n;
      float d=min(length((c-ha.xy)/cam.z),.8);
      float want=pxA*(.5+.7*d)+mg+(hash(floor(u/n)+l)-.5)*1.2*min(pxA*.4,1.);
      if(want>=l||(l<.5&&mg<-.7)){ v=c; lod=l+.001; lv=l; break; }
    }
  }
  float sd=sdf(v,ha,la.x);
  float op=ha.w+(hash(floor(v*S/exp2(floor(max(lod,0.)))))-.5)*smoothstep(.4,.7,P)*ha.w*.55;
  float edge=sd+op; float aa=max(du.x/ha.z*1.2,1e-4);
  float m= lod>0. ? step(0.,edge) : smoothstep(-aa,aa,edge);
  if(P>=.999) m=1.;
  vec3 col=vec3(0.);
  if(m<1.){ col = lod>0. ? textureLod(A,v,lod).rgb : cover(A,u,du,du.yx); }
  if(m>0.){
    vec2 cu=(u-ha.xy)/ha.z+.5 - par*(1.-P)*.06; vec2 cd=du/ha.z;
    vec3 c2=vec3(0.);
    if(la.y>=0.){
      c2=cover(B,cu,cd,cd.yx);
      float s2=sdf(cu,hb,la.y)+hb.w, a2=max(cd.x/hb.z*1.2,1e-4), m2=smoothstep(-a2,a2,s2);
      if(m2>0. && la.z>=0.){ vec2 gu=(cu-hb.xy)/hb.z+.5-par*.06; vec2 gd=cd/hb.z; vec3 c3=cover(C,gu,gd,gd.yx); c3*=mix(.25,1.,smoothstep(0.,.12,s2)); c2=mix(c2,c3,m2); }
      else if(m2>0.) c2=mix(c2,vec3(0.),m2);
    }
    // the opening has thickness, so the picture behind sits deeper
    c2*=mix(mix(.12,1.,smoothstep(.0,.13,edge)),1.,smoothstep(.35,.8,P));
    col=mix(col,c2,m);
  }
  // ground for the type
  float g=mix(shA,shB,smoothstep(.5,.95,P)); vec2 w=f/R;
  col*=1.-g*smoothstep(.52,1.,w.y)*(.55+.45*smoothstep(1.1,.0,w.x));
  col*=1.-mix(tp.x,tp.y,smoothstep(.5,.95,P))*smoothstep((lg.y+lg.w*2.6)/R.y,(lg.y+lg.w*.4)/R.y,w.y);
  // logo, chrome lit by whatever photo is on screen
  vec2 q=(f-lg.xy)/lg.zw;
  if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
    vec4 t=texture(L,q); if(t.a>.004){
      vec2 n=t.rg*2.-1.; float h=t.b;
      vec2 e=vec2(.5+(q.x-.5)*.7+n.x*.42, .5+n.y*.55);
      vec3 ea=textureLod(A,e,6.).rgb, eb= la.y>=0. ? textureLod(B,e,6.).rgb : vec3(.02);
      vec3 env=mix(ea,eb,smoothstep(.35,.9,P)); float y=dot(env,vec3(.3,.5,.2));
      vec3 hue=clamp(env/(y+.05),0.,2.1);
      float k=clamp(n.y*.5+n.x*.34+.5,0.,1.);
      float b=1.05-.38*smoothstep(.14,.44,k)-.52*smoothstep(.49,.52,k)+.80*smoothstep(.54,.78,k)-.45*smoothstep(.88,1.,k);
      b=mix(b,.86-.62*smoothstep(.42,.60,q.y)+.35*smoothstep(.66,.95,q.y), smoothstep(.16,.0,length(n))*.75);
      vec3 ch=mix(vec3(b),b*hue,.42)*(.98+.35*y);
      ch+=smoothstep(.62,.98,-n.y*.8-n.x*.35+.2*(1.-h))*.5;
      float sd=texture(L,q-vec2(.0012,.018)).a; col*=1.-.55*sd; col=mix(col,clamp(ch,0.,1.),t.a);
    }
  }
  o=vec4(col,1.);
}`;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(x);return x;};
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const al=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
const U={};for(let i=0,n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(pr,i).name;U[a]=gl.getUniformLocation(pr,a);}
'ABCHL'.split('').forEach((k,i)=>gl.uniform1i(U[k],i));

const tex=(px)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(px));return t;};
const put=(t,im,mip,wrap)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 if(mip){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);dirty=1;};
const load=u=>fetch(u).then(r=>r.blob()).then(b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'}));
let dirty=1;
const black=tex([0,0,0,255]), hole=tex([0,0,0,255]), logo=tex([128,128,0,0]);
load('holes.png').then(i=>put(hole,i,false,gl.CLAMP_TO_EDGE)); load('logo-n.webp').then(i=>{put(logo,i,true,gl.CLAMP_TO_EDGE);root.classList.add('chrome');});
const T=D.map(()=>({t:tex([0,0,0,255]),r:0}));
const want=(i,big)=>{const q=T[i];if(!q)return;const r=big?2:1;if(q.r>=r||q.w>=r)return;q.w=r;load(`covers/${D[i].k}-${big?1800:640}.webp`).then(im=>{if(q.r<r){put(q.t,im,true,gl.MIRRORED_REPEAT);q.r=r;}}).catch(()=>{q.w=q.r;});};
const need=i=>{want(i,0);want(i+1,0);want(i+2,0);want(i-1,0);want(i,1);want(i+1,1);if(T[i]&&T[i].r==2){want(i+2,1);want(i-1,1);}};

let W,Hh,dpr,seg=[],tot=0,stops=[];
const rest=i=>{const a=W/Hh;if(i>=N)return{x:.5,y:.5,h:1};const d=D[i];let h=a<1?1:1/a;const w=h*a;
 // phones keep the opening on screen, wide screens keep it in height
 let x=a<1?d.fx:.5,y=a<1?.5:d.fy;x=Math.min(1-w/2,Math.max(w/2,x));y=Math.min(1-h/2,Math.max(h/2,y));return{x,y,h};};
const inPar=(i,r)=>{const o=D[i].o;return{x:o[0]+(r.x-.5)*o[2],y:o[1]+(r.y-.5)*o[2],h:r.h*o[2]};};
const mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const titles=[...doc.querySelectorAll('.t')], track=doc.getElementById('track');
function size(){
 W=innerWidth;const nh=cv.clientHeight||innerHeight;Hh=nh;dpr=Math.min(devicePixelRatio||1,W<700?2:1.5);
 cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr);gl.viewport(0,0,cv.width,cv.height);
 stops=[0];for(let i=0;i<N;i++){const a=rest(i),b=inPar(i,rest(i+1));const z=Math.log2(a.h/b.h);stops.push(stops[i]+Math.round(Math.min(2.4,.75+z*.24)*Math.min(Hh,900)));}
 tot=stops[N];track.style.height=(tot+Hh)+'px';dirty=1;
}
const at=y=>{let i=0;while(i<N&&y>=stops[i+1])i++;return i>=N?N:i+(y-stops[i])/(stops[i+1]-stops[i]);};
const to=g=>{const i=Math.min(N,Math.floor(g));return i>=N?stops[N]:mix(stops[i],stops[i+1],g-i);};
let until=0,cur=at(scrollY),px=0,py=0,tx=0,ty=0,last=-1,on=-1;
function draw(){
 const i=Math.min(N-1,Math.floor(cur)),p=Math.min(1,cur-i),d=D[i],a=rest(i),b=inPar(i,rest(i+1));
 need(i);
 const k=b.h/a.h,e=Math.pow(k,p),q=(1-e)/(1-k),cam={x:mix(a.x,b.x,q),y:mix(a.y,b.y,q),h:a.h*e};
 const t=[T[i].t,T[i+1]?T[i+1].t:black,T[i+2]?T[i+2].t:black,hole,logo];
 t.forEach((x,n)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,x);});
 gl.uniform2f(U.R,cv.width,cv.height);gl.uniform3f(U.cam,cam.x,cam.y,cam.h);
 const cx=Math.abs(b.x-d.o[0])+b.h*W/Hh/2,cy=Math.abs(b.y-d.o[1])+b.h/2,full=(Math.hypot(cx,cy)/d.o[2]+.35)*1.45;
 const op=mix(-d.r,.0,ss(0,.22,p))+Math.pow(Math.max(0,(p-.4)/.6),2.2)*full;
 gl.uniform4f(U.ha,d.o[0],d.o[1],d.o[2],op);
 const n=D[i+1];gl.uniform4f(U.hb,n?n.o[0]:0,n?n.o[1]:0,n?n.o[2]:0,n?-n.r:-9);gl.uniform4f(U.hc,0,0,0,0);
 gl.uniform3f(U.la,i,n?i+1:-1,D[i+2]?i+2:-1);
 gl.uniform1f(U.P,p);gl.uniform1f(U.pxA,ss(.02,.9,p)*7.2);gl.uniform1f(U.shA,d.s);gl.uniform1f(U.shB,n?n.s:0);gl.uniform2f(U.tp,d.t,n?n.t:0);
 gl.uniform2f(U.par,px,py);
 const lb=doc.querySelector('.logo i').getBoundingClientRect();gl.uniform4f(U.lg,lb.left*dpr,lb.top*dpr,lb.width*dpr,lb.height*dpr);
 gl.drawArrays(gl.TRIANGLES,0,3);
 // titles belong to their picture and travel with it
 titles.forEach((el,j)=>{let vis=0,S=1,X=0,Y=0;
  if(j===i){vis=1-ss(.10,.42,p);S=a.h/cam.h;X=(a.x-cam.x)/cam.h*Hh+W/2;Y=(a.y-cam.y)/cam.h*Hh+Hh/2;}
  else if(j===i+1){vis=ss(.70,.96,p);S=b.h/cam.h;X=(b.x-cam.x)/cam.h*Hh+W/2;Y=(b.y-cam.y)/cam.h*Hh+Hh/2;}
  el.style.visibility=vis>.01?'visible':'hidden';if(vis>.01){el.style.opacity=vis;el.style.transform=p<.001||(j===i+1&&p>.999)?'none':`translate(${X-W/2*S}px,${Y-Hh/2*S}px) scale(${S})`;el.style.pointerEvents=vis>.6?'':'none';}});
 const now=Math.round(cur);if(now!==on){on=now;root.dataset.at=now>=N?'end':D[now].k;if(now<N)doc.getElementById('on').href=D[now].slug+'/#in';{const w=root.classList.contains('deep');if(w!==now>0){root.classList.toggle('deep',now>0);until=performance.now()+800;}}
  try{history.replaceState(null,'',now?'#'+(now>=N?'end':D[now].slug):location.pathname);}catch(e){}}
}
let touching=false,idle=0,ani=0,dir=0,ly=scrollY;
const stopAni=()=>{if(ani){cancelAnimationFrame(ani);ani=0;}};
const glide=(y,ms)=>{stopAni();if(still){scrollTo(0,y);return;}const s=scrollY,t0=performance.now(),dd=y-s;if(Math.abs(dd)<2)return;const f=t=>{const x=Math.min(1,(t-t0)/ms),e=x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;scrollTo(0,s+dd*e);ani=x<1?requestAnimationFrame(f):0;};ani=requestAnimationFrame(f);};
const go=j=>{j=Math.max(0,Math.min(N,j));glide(stops[j],Math.min(2600,900+Math.abs(j-cur)*700));};
const settle=()=>{if(window.__hold||touching||ani||root.classList.contains('open'))return;const g=at(scrollY),f=g-Math.floor(g);if(f<.004||f>.996)return;
 const j=dir>=0?(f>.12?Math.ceil(g):Math.floor(g)):(f<.88?Math.floor(g):Math.ceil(g));glide(stops[j],500+Math.abs(j-g)*900);};
addEventListener('scroll',()=>{const y=scrollY;if(!ani&&y!==ly)dir=y-ly;ly=y;clearTimeout(idle);if(!ani)idle=setTimeout(settle,170);dirty=1;},{passive:true});
addEventListener('wheel',stopAni,{passive:true});addEventListener('touchstart',()=>{touching=true;stopAni();},{passive:true});
addEventListener('touchend',()=>{touching=false;clearTimeout(idle);idle=setTimeout(settle,170);},{passive:true});
addEventListener('keydown',e=>{if(root.classList.contains('open')){if(e.key==='Escape')menu(false);return;}
 const k={ArrowDown:1,PageDown:1,ArrowRight:1,ArrowUp:-1,PageUp:-1,ArrowLeft:-1}[e.key];if(k){e.preventDefault();go(Math.round(cur)+k);}});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){tx=e.clientX/W*2-1;ty=e.clientY/Hh*2-1;dirty=1;}},{passive:true});
const inHole=e=>{const i=Math.min(N-1,Math.round(cur));if(cur>N-.5)return false;const a=rest(i),o=D[i].o,x=a.x+(e.clientX-W/2)/Hh*a.h,y=a.y+(e.clientY-Hh/2)/Hh*a.h,r=Math.max(o[2]/2,30/Hh*a.h);return Math.hypot(x-o[0],y-o[1])<r;};
cv.addEventListener('click',e=>{const i=Math.round(cur);if(i>=N)return;if(Math.abs(cur-i)>.05)return;if(inHole(e))go(i+1);else location.href=D[i].slug+'/';});
cv.addEventListener('pointermove',e=>{cv.style.cursor=cur>N-.5?'':(inHole(e)?'zoom-in':'pointer');});
const mb=doc.getElementById('all'),ix=doc.getElementById('index');
const menu=v=>{root.classList.toggle('open',v);mb.setAttribute('aria-expanded',v);mb.textContent=v?'Close':'All releases';ix.inert=!v;if(v)ix.querySelector('a').focus({preventScroll:true});else mb.focus({preventScroll:true});};
ix.inert=true;mb.addEventListener('click',()=>menu(!root.classList.contains('open')));
doc.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();go(+b.dataset.go);}));
addEventListener('resize',()=>{const g=cur;const ow=W;size();if(ow!==W||true){scrollTo(0,to(g));cur=g;}});
let was=performance.now();
function frame(){
 const now=performance.now(),dt=Math.min(120,now-was);was=now;
 const g=still?Math.round(at(scrollY)):at(scrollY),d=still?0:g-cur;if(still&&g!==cur){cur=g;dirty=1;}{const k=1-Math.exp(-dt/200);px+=(tx-px)*k;py+=(ty-py)*k;}const mv=Math.abs(tx-px)+Math.abs(ty-py)>.002;
 if(Math.abs(d)>.0004){cur+=d*(1-Math.exp(-dt/(ani?24:61)));dirty=1;}else if(d){cur=g;dirty=1;}
 if(dirty||mv||performance.now()<until){dirty=0;draw();}
 requestAnimationFrame(frame);
}
size();
const h=location.hash.slice(1);if(h){const j=h==='end'?N:D.findIndex(d=>d.slug===h);if(j>0){history.scrollRestoration='manual';scrollTo(0,stops[j]);cur=j;}}
cur=at(scrollY);frame();window.__go=go;window.__set=g=>{window.__hold=1;scrollTo(0,to(g));cur=g;dirty=1;};
gl.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload();});
})();
