/* r46e top: slow liquid metal behind the name. The year's records are only what it reflects, so no cover is ever readable.
   One record's light turns into the next over seven seconds everywhere at once, nothing opens or closes.
   The clock only runs while the page is at rest, so nothing moves with the scroll. ?at=seconds freezes time for stills, ?s=slug picks the record. */
(()=>{const cv=document.getElementById('fx');if(!cv)return;
const Q=new URLSearchParams(location.search),AT=Q.has('at')?+Q.get('at'):null;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl=cv.getContext('webgl',{antialias:false,alpha:false,premultipliedAlpha:false,preserveDrawingBuffer:AT!==null});if(!gl)return;
const SL=['breadcrumbs','face','fantasy','full-extension','holdat','magic-worn-off','my-dose','on-sound','panned-out','red-sun-bushehir','through-the-time'];
const GAIN=[13,.85,1,.9,1,1.4,3.6,7,4.5,1.3,1.2];
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D A;uniform float K,T,AS;uniform vec2 Q,G;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
/* a record's picture as the thing the metal reflects, mirrored at its edges */
vec3 tl(float q,vec2 m){m=abs(fract(m*.5)*2.-1.);m=.012+m*.976;return texture2D(A,(vec2(mod(q,4.),floor(q/4.))+m)/vec2(4.,3.)).rgb;}
/* the surface: slow folds, each one bent by the ones before it */
float H(vec2 p){float a=.62,s=0.;mat2 r=mat2(.8,.6,-.6,.8);
 for(int i=0;i<5;i++){float f=float(i);p+=a*sin(p.yx*1.55+vec2(T*(.21+.03*f),-T*(.17+.02*f))+f*vec2(1.7,4.1));p=r*p*1.17;s+=sin(p.x+f*.9)*a;a*=.74;}return s;}
void main(){vec2 p=vec2(v.x*AS,v.y)*1.38+vec2(T*.018,0.);const float e=.006;
 float c=H(p);vec2 g=vec2(H(p+vec2(e,0.))-c,H(p+vec2(0.,e))-c)/e;
 vec3 n=normalize(vec3(-g*.42,1.));
 vec2 m=n.xy*.62+.5+vec2(T*.011,c*.07);
 /* the slit, kept as fine streaks that run along the folds */
 vec2 u=vec2(c*.85+T*.015,m.y*.35+m.x*.2),u2=vec2(c*3.1-T*.02,.5+m.x*.12);
 vec3 a=tl(Q.x,m)*.6+tl(Q.x,u)*.3+tl(Q.x,u2)*.22,b=tl(Q.y,m)*.6+tl(Q.y,u)*.3+tl(Q.y,u2)*.22;
 a*=a*G.x;b*=b*G.y;vec3 l=mix(a,b,K);l=l*1.75/(1.+.75*dot(l,vec3(.3,.59,.11)));
 float steep=1.-n.z;
 vec3 d=normalize(vec3(.55*cos(T*.09),.75,.62));float sp=pow(max(dot(n,normalize(d+vec3(0.,0.,1.))),0.),46.);
 float rim=pow(steep,3.);
 vec3 o=l*(.3+1.15*steep)+l*rim*1.1+mix(vec3(1.,.95,.88),l*2.+.15,.45)*sp*.5;
 o*=.72+.28*smoothstep(-1.4,1.2,c);
 o*=1.-.3*smoothstep(.34,0.,abs(v.y-.5))*smoothstep(.5,.2,abs(v.x-.5));
 o+=(h(gl_FragCoord.xy)-.5)*.022;gl_FragColor=vec4(o,1.);}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o}
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
const U={};['A','K','T','AS','Q','G'].forEach(k=>U[k]=gl.getUniformLocation(pr,k));gl.uniform1i(U.A,0);
let ok=false;const light=new Promise(r=>{const i=new Image();i.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,i);for(const[p,q]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,q);ok=true;r()};i.src='top-light.webp'});
let W=0,Hh=0;function size(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);let w=Math.round(r.width*d),h=Math.round(r.height*d);const m=6e5/(w*h);if(m<1){w=Math.round(w*Math.sqrt(m));h=Math.round(h*Math.sqrt(m))}
 if(w!==W||h!==Hh){W=cv.width=w;Hh=cv.height=h;gl.viewport(0,0,w,h)}}
/* the clock: it only moves while the page is at rest, a record change waits for it too */
const FADE=7,START=30;let clock=AT??START,cur=-1,prev=-1,next=-1,ts=-99;
function go(s){const q=SL.indexOf(s);if(q<0||q===cur)return;if(cur<0){cur=prev=q;return}if(clock-ts<FADE){next=q;return}prev=cur;cur=q;ts=clock;next=-1}
function draw(){if(!ok||cur<0)return;size();let k=Math.min(1,(clock-ts)/FADE);if(k>=1&&next>=0&&next!==cur){prev=cur;cur=next;next=-1;ts=clock;k=0}
 gl.uniform1f(U.K,k*k*(3-2*k));gl.uniform2f(U.Q,prev,cur);gl.uniform2f(U.G,GAIN[prev],GAIN[cur]);gl.uniform1f(U.T,clock);gl.uniform1f(U.AS,W/Hh);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
let raf=0,last=0,seen=true,moving=false,hold=0;
function tick(n){raf=0;if(moving||!seen||document.hidden)return;raf=requestAnimationFrame(tick);if(!last){last=n;return}if(n-last<33)return;clock+=Math.min(.1,(n-last)/1000);last=n;draw()}
function run(){if(AT!==null||still){draw();return}if(!raf&&!moving&&seen&&!document.hidden){last=0;raf=requestAnimationFrame(tick)}}
addEventListener('scroll',()=>{moving=true;if(raf){cancelAnimationFrame(raf);raf=0}clearTimeout(hold);hold=setTimeout(()=>{moving=false;run()},220)},{passive:true});
new IntersectionObserver(e=>{seen=e[0].isIntersecting;run()}).observe(cv);
document.addEventListener('visibilitychange',run);
addEventListener('resize',draw);
/* the hub's name script names the record, the metal slowly takes its light, but not while you scroll */
document.addEventListener('r45rec',e=>{if(AT!==null||moving)return;go(e.detail)});
go(Q.get('s')||'through-the-time');light.then(run);
})();
