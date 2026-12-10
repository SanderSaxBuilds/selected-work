/* r34 top: the name has mass. Light lines read from the eleven covers bend round the letters, and pulses of the records' light run along them left to right */
(()=>{const cv=document.getElementById("heavy"),top=cv&&cv.parentElement,wm=document.getElementById('wordmark');if(!cv)return;
const BAKE=new URLSearchParams(location.search).has('bake'),still=matchMedia('(prefers-reduced-motion:reduce)').matches&&!BAKE;
const gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:BAKE,powerPreference:'low-power'});if(!gl)return;
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;
uniform vec2 uRes;uniform float uT;uniform float uDpr;uniform vec2 uTouch;uniform float uTA;uniform sampler2D uTex;uniform sampler2D uMask;uniform vec3 uC1;uniform vec3 uC2;
float M(vec2 uv,float b){return texture2D(uMask,uv,b).r;}
vec3 wall(vec2 q,float b){return texture2D(uTex,vec2(q.x/11.,1.-q.y),b).rgb;}
float h1(float n){return fract(sin(n*91.731)*43758.545);}
vec3 sat(vec3 c,float k){return mix(vec3(dot(c,vec3(.3,.59,.11))),c,k);}
void main(){vec2 P=gl_FragCoord.xy/uDpr;float a=uRes.x/uRes.y;vec2 p=P/uRes.y;vec2 m=vec2(P.x/uRes.x,1.-P.y/uRes.y);
 vec2 ex=vec2(1./1024.,0.),ey=vec2(0.,1./256.);
 vec2 g1=vec2(M(m+ex*6.,3.5)-M(m-ex*6.,3.5),M(m-ey*6.,3.5)-M(m+ey*6.,3.5));
 vec2 g2=vec2(M(m+ex*20.,5.5)-M(m-ex*20.,5.5),M(m-ey*20.,5.5)-M(m+ey*20.,5.5));
 vec2 al=-(g1*.3+g2*.9);
 vec2 dt=p-uTouch;al-=uTA*.02*dt/max(dot(dt,dt),.006);
 vec2 q=p+al;vec2 dr=vec2(uT*.035,0.);
 float k=1.+length(al)*1.5;
 float ph=q.y*70.;float line=pow(abs(sin(ph)),18.);float id=floor(ph/3.14159);
 vec2 z=vec2(q.x*.07,q.y);vec3 src=vec3(wall(z+dr*.2+al*.04,.4).r,wall(z+dr*.2,.4).g,wall(z+dr*.2-al*.04,.4).b);
 float lum=dot(src,vec3(.3,.59,.11));
 vec3 rec=mix(uC1,uC2,h1(id*.37+1.));
 vec3 col=mix(sat(src,1.3),rec*(.35+lum*1.4),.5);
 col*=(.28+.42*line)*k;
 col+=mix(wall(q+dr,4.5),rec*.6,.4)*smoothstep(.02,.12,length(al))*.35;
 /* pulses: a sharp head running right with a long tail, only on some lines, each at its own speed */
 float on=step(.42,h1(id+3.1));float sp=.06+.09*h1(id+11.);float x0=fract(uT*sp+h1(id+7.))*(a+1.4)-.7;float d=q.x-x0;
 float pulse=on*(d<0.?exp(d*2.2):exp(-d*d*260.));
 col+=(rec*1.5+vec3(.25,.22,.18))*line*pulse*(.9+.8*k);
 col*=1.-.5*M(m,3.2);
 col*=smoothstep(0.,.22,m.y)*mix(1.,smoothstep(1.,.62,m.y),.85);
 col=max(col,0.);col=col/(1.+col*.3);
 gl_FragColor=vec4(mix(vec3(.051,.043,.043),col+vec3(.051,.043,.043),1.),1);}`;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(o));return null}return o};
const v=sh(gl.VERTEX_SHADER,VS),fr=sh(gl.FRAGMENT_SHADER,FS);if(!v||!fr)return;
const pr=gl.createProgram();gl.attachShader(pr,v);gl.attachShader(pr,fr);gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;gl.useProgram(pr);
const bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const U={};['uRes','uT','uDpr','uTouch','uTA','uTex','uMask','uC1','uC2'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
const tex=(src,rs)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,rs?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);return t};
let strip=null,mask=null,W=0,H=0,dpr=1,ok=false;const mc=document.createElement('canvas');mc.width=1024;mc.height=256;
const C={a:[.9,.2,.1],b:[1,.5,.3],ta:[.9,.2,.1],tb:[1,.5,.3]};
window.r34tint=(p,q)=>{C.ta=p.map(x=>x/255);C.tb=q.map(x=>x/255)};
const T={x:0,y:0,s:0,tg:0};
function size(){const r=top.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(devicePixelRatio||1,1.5);cv.width=Math.max(1,Math.round(W*dpr));cv.height=Math.max(1,Math.round(H*dpr));gl.viewport(0,0,cv.width,cv.height);
 const w=wm.getBoundingClientRect(),x=mc.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,1024,256);x.fillStyle='#000';x.fillRect(0,0,1024,256);
 x.setTransform(1024/W,0,0,256/H,0,0);x.fillStyle='#f00';x.font=`800 ${parseFloat(getComputedStyle(wm).fontSize)}px "Syne",sans-serif`;x.textAlign='center';x.textBaseline='middle';
 x.fillText('SanderSax',w.left-r.left+w.width/2,w.top-r.top+w.height*.52);if(mask)gl.deleteTexture(mask);mask=tex(mc,false)}
function render(t){if(!ok)return;for(const[o,n]of[[C.a,C.ta],[C.b,C.tb]])for(let i=0;i<3;i++)o[i]+=(n[i]-o[i])*.05;T.s+=(T.tg-T.s)*.08;
 gl.uniform2f(U.uRes,W,H);gl.uniform1f(U.uT,t);gl.uniform1f(U.uDpr,dpr);gl.uniform2f(U.uTouch,T.x,T.y);gl.uniform1f(U.uTA,T.s);gl.uniform3fv(U.uC1,C.a);gl.uniform3fv(U.uC2,C.b);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,strip);gl.uniform1i(U.uTex,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mask);gl.uniform1i(U.uMask,1);gl.drawArrays(gl.TRIANGLES,0,3)}
const img=new Image();img.decoding='async';
const fonts=document.fonts&&document.fonts.load?document.fonts.load('800 100px "Syne"'):Promise.resolve();
img.onload=()=>fonts.then(()=>{strip=tex(img,true);size();ok=true;C.a=C.ta.slice();C.b=C.tb.slice();render(still?24:BAKE?+new URLSearchParams(location.search).get('bake')||12:8);cv.classList.add('on');if(BAKE)window.__bake=1;kick()});
img.src='r34/covers-strip.webp';
let raf=0,last=0,seen=true,t0=0,busy=0;
addEventListener('touchmove',e=>{if(!top.contains(e.target))busy=performance.now()+260},{passive:true});
function tick(n){raf=0;if(document.hidden||!seen)return;raf=requestAnimationFrame(tick);if(n<busy||n-last<33.3)return;last=n;if(!t0)t0=n;render((n-t0)/1000+8)}
function kick(){if(still||BAKE||!ok)return;if(!raf&&seen&&!document.hidden)raf=requestAnimationFrame(tick)}
new IntersectionObserver(es=>{seen=es[0].isIntersecting;if(seen)kick();else if(raf){cancelAnimationFrame(raf);raf=0}}).observe(top);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick()});
window.r34size=()=>{if(ok){size();render(t0?(performance.now()-t0)/1000+8:8)}};
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(ok){size();render(t0?(performance.now()-t0)/1000+8:8)}},120)});
const at=(X,Y)=>{const r=top.getBoundingClientRect();T.x=(X-r.left)/r.height;T.y=(r.bottom-Y)/r.height};
top.addEventListener('touchstart',e=>{const t=e.touches[0];at(t.clientX,t.clientY);T.tg=1},{passive:true});
top.addEventListener('touchmove',e=>{const t=e.touches[0];at(t.clientX,t.clientY)},{passive:true});
['touchend','touchcancel'].forEach(n=>top.addEventListener(n,()=>{T.tg=0},{passive:true}));
top.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;at(e.clientX,e.clientY);T.tg=1});
top.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')T.tg=0});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;cv.classList.remove('on')});
})();
