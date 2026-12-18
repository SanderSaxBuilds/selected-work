/* r46b record hero: the record's own art, alive while you look at it, still while you scroll.
   data-mode 2 = slit scan (a slow scan line drags the record into light streaks), 4 = halftone wave (the record printed in dots, a wave of ink runs through it).
   The clock only runs when the page is at rest, so nothing moves with the scroll. ?at=seconds freezes the clock for stills. */
(()=>{const cv=document.getElementById('fx');if(!cv)return;
const D=cv.dataset,MODE=+D.mode===4?4:2,FY=+D.fy||.5,FX=+(D.fx||.5),EX=+(D.ex||1);
const Q=new URLSearchParams(location.search),AT=Q.has('at')?+Q.get('at'):null;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl=cv.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:AT!==null});if(!gl)return;
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const HEAD=`precision mediump float;varying vec2 v;uniform sampler2D A;uniform float T,AS,FY,IA,FX,EX;
vec2 cov(vec2 u){if(AS>IA)return vec2(u.x,FY+(u.y-.5)*IA/AS);float hw=.5*AS/IA;return vec2(clamp(FX,hw,1.-hw)+(u.x-.5)*AS/IA,u.y);}
vec3 c(vec2 u){return texture2D(A,clamp(cov(u),.001,.999)).rgb;}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
`;
const MAIN={
2:`void main(){float L=.4-.3*cos(T*.26)+.012*sin(T*.9);float g=smoothstep(L-.004,L+.05,v.x);
 float back=L-v.x;float sx=L-back*.09+.006*sin(v.y*40.+T*2.)+.01*sin(T*.7+v.x*3.);vec2 su=vec2(sx,v.y+.004*sin(v.x*30.-T*3.)+.003*sin(v.x*90.+T*5.));
 vec3 st=c(su);st*=.9+.18*h(vec2(floor(v.x*900.),floor(T*12.)));float age=1.-smoothstep(0.,.6,back);st=mix(st*.6,st*1.22,age);
 vec3 im=c(v);vec3 s=mix(st,im,g);float edge=exp(-abs(v.x-L)*160.);s+=vec3(1.,.6,.45)*edge*.3;gl_FragColor=vec4(s,1.);}`,
4:`void main(){float N=AS>1.?124.:46.;vec2 g=vec2(N,N/AS);vec2 px=v*g;vec2 cell=floor(px),f=fract(px)-.5;vec2 qc=(cell+.5)/g;
 vec3 col=min(c(qc)*EX,vec3(1.));float Lm=dot(col,vec3(.3,.59,.11));float wave=.5+.5*sin(qc.x*9.+qc.y*5.-T*1.1);
 float rad=sqrt(Lm)*.66*mix(.5,1.18,wave);float d=1.-smoothstep(rad-.07,rad+.07,length(f));
 vec3 s=mix(vec3(.05,.04,.04),col*1.3,d);gl_FragColor=vec4(s,1.);}`};
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o}
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,HEAD+MAIN[MODE]));gl.linkProgram(pr);gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
const U={};['T','AS','FY','IA','FX','EX'].forEach(k=>U[k]=gl.getUniformLocation(pr,k));
let ok=false,W=0,H=0,iw=1,ih=1;
const img=new Image();img.decoding='async';img.onload=()=>{iw=img.naturalWidth;ih=img.naturalHeight;const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 ok=true;cv.classList.add('on');draw();run()};
img.src=D.src;
function size(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);let w=r.width*d,h=r.height*d;const m=1e6/(w*h);if(m<1){w*=Math.sqrt(m);h*=Math.sqrt(m)}w=Math.round(w);h=Math.round(h);if(w!==W||h!==H){W=cv.width=w;H=cv.height=h;gl.viewport(0,0,w,h)}}
/* the clock: it only moves while the page is at rest */
let clock=AT??(still?8:0),raf=0,last=0,seen=true,moving=false,hold=0;
function draw(){if(!ok)return;size();gl.uniform1f(U.T,clock);gl.uniform1f(U.AS,W/H);gl.uniform1f(U.FY,1.-FY);gl.uniform1f(U.IA,iw/ih);gl.uniform1f(U.FX,FX);gl.uniform1f(U.EX,EX);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
function tick(n){raf=0;if(moving||!seen||document.hidden)return;raf=requestAnimationFrame(tick);if(!last){last=n;return}if(n-last<33)return;clock+=Math.min(.1,(n-last)/1000);last=n;draw()}
function run(){if(AT!==null||still||!ok){draw();return}if(!raf&&!moving&&seen&&!document.hidden){last=0;raf=requestAnimationFrame(tick)}}
addEventListener('scroll',()=>{moving=true;if(raf){cancelAnimationFrame(raf);raf=0}clearTimeout(hold);hold=setTimeout(()=>{moving=false;run()},220)},{passive:true});
new IntersectionObserver(e=>{seen=e[0].isIntersecting;run()}).observe(cv);
document.addEventListener('visibilitychange',run);
addEventListener('resize',()=>{draw()});
})();
