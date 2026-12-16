/* r46c top: the year's records behind the name, no colour, only their light. Under it one slow warped slit, on top a second slit running the other way printed in coarse dots, too smeared to read which cover it is.
   The clock only runs while the page is at rest, so nothing moves with the scroll. ?at=seconds freezes time for stills. */
(()=>{const cv=document.getElementById('fx');if(!cv)return;
const Q=new URLSearchParams(location.search),AT=Q.has('at')?+Q.get('at'):null;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl=cv.getContext('webgl',{antialias:false,alpha:false,premultipliedAlpha:false,preserveDrawingBuffer:AT!==null});if(!gl)return;
const FY={'holdat':.2,'red-sun-bushehir':.47,'magic-worn-off':.66,'full-extension':.5,'face':.42,'through-the-time':.44,'breadcrumbs':.62,'on-sound':.56,'fantasy':.36,'my-dose':.5,'panned-out':.52};
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS=`precision mediump float;varying vec2 v;uniform sampler2D A,B;uniform float K,T,R,fa,fb;uniform vec2 Z;
vec2 cov(vec2 q,float fy){return vec2(.5+(q.x-.5)/1.06,fy+q.y/1.06);}
float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
float la(vec2 q){return L(texture2D(A,cov(q,fa)).rgb);}float lb(vec2 q){return L(texture2D(B,cov(q,fb)).rgb);}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 q=vec2(v.x,(v.y-.5)*R);vec2 w=q;
 for(int i=0;i<2;i++){float fi=float(i);w+=vec2(sin(w.y*6.+T*.7+fi*1.3),cos(w.x*5.-T*.55+fi*2.1))*.045;}
 float k=smoothstep(K*1.25-.2,K*1.25,1.-abs(v.x-.5)*2.);
 /* under: one slow slit through the record, in its light only */
 vec2 u=vec2(.5+.4*sin(T*.62)+.12*sin(w.x*3.-T*.45),w.y*1.5);
 float b=smoothstep(.06,.85,mix(lb(u),la(u),k));
 /* on top: a second slit going the other way, printed in coarse dots */
 float S=Z.x>900.?13.:10.;vec2 gp=gl_FragCoord.xy/S;vec2 c=floor(gp),f=fract(gp)-.5;vec2 cv=(c+.5)*S/Z;vec2 qc=vec2(cv.x,(cv.y-.5)*R);
 vec2 u2=vec2(.5+.42*sin(-T*.41+2.)+.1*cos(qc.x*4.+T*.3),qc.y*1.2+.04*sin(T*.35));
 float d2=smoothstep(.05,.9,mix(lb(u2),la(u2),k));float ink=(1.-smoothstep(d2*.5-.06,d2*.5+.06,length(f)))*smoothstep(.04,.2,d2);
 float s=1.-(1.-b*.82)*(1.-ink*.5);
 s+=(h(gl_FragCoord.xy+floor(T*12.))-.5)*.05;
 gl_FragColor=vec4(mix(vec3(.045,.04,.037),vec3(.95,.92,.86),clamp(s,0.,1.)),1.);}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o}
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
const U={};['A','B','K','T','R','fa','fb','Z'].forEach(k=>U[k]=gl.getUniformLocation(pr,k));gl.uniform1i(U.A,0);gl.uniform1i(U.B,1);
const big=matchMedia('(min-width:900px)').matches,tex={},pend={};
function load(s){if(tex[s])return Promise.resolve(tex[s]);if(pend[s])return pend[s];
 return pend[s]=new Promise(r=>{const i=new Image();i.onload=()=>{(i.decode?i.decode():Promise.resolve()).catch(()=>{}).then(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,i);for(const[p,q]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,q);
  tex[s]=t;r(t)})};i.onerror=()=>r(null);i.src='../'+s+'/cover-'+(big?'1080':'720')+'.webp'})}
let W=0,H=0;function size(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);let w=Math.round(r.width*d),h=Math.round(r.height*d);const m=1e6/(w*h);if(m<1){w=Math.round(w*Math.sqrt(m));h=Math.round(h*Math.sqrt(m))}
 if(w!==W||h!==H){W=cv.width=w;H=cv.height=h;gl.viewport(0,0,w,h)}}
/* the clock: it only moves while the page is at rest, a record change waits for it too */
let clock=AT??0,cur=null,prev=null,ts=-9;
async function go(s){const t=await load(s);if(!t||s===cur)return;prev=cur||s;cur=s;ts=clock}
function draw(){if(!cur)return;size();const k=AT!==null?1:Math.min(1,(clock-ts)/1.6);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[cur]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex[prev]||tex[cur]);
 gl.uniform1f(U.fa,FY[cur]??.5);gl.uniform1f(U.fb,FY[prev]??.5);gl.uniform1f(U.K,prev===cur?1:k);gl.uniform1f(U.T,clock);gl.uniform1f(U.R,H/W);gl.uniform2f(U.Z,W,H);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
let raf=0,last=0,seen=true,moving=false,hold=0;
function tick(n){raf=0;if(moving||!seen||document.hidden)return;raf=requestAnimationFrame(tick);if(!last){last=n;return}if(n-last<33)return;clock+=Math.min(.1,(n-last)/1000);last=n;draw()}
function run(){if(AT!==null||still){draw();return}if(!raf&&!moving&&seen&&!document.hidden){last=0;raf=requestAnimationFrame(tick)}}
addEventListener('scroll',()=>{moving=true;if(raf){cancelAnimationFrame(raf);raf=0}clearTimeout(hold);hold=setTimeout(()=>{moving=false;run()},220)},{passive:true});
new IntersectionObserver(e=>{seen=e[0].isIntersecting;run()}).observe(cv);
document.addEventListener('visibilitychange',run);
addEventListener('resize',()=>{size();draw()});
/* the hub's name script names the record every 2.6 s, the top prints it, but not while you scroll */
document.addEventListener('r45rec',e=>{if(AT!==null||moving)return;go(e.detail).then(run)});
const first=Q.get('s')||'through-the-time';go(first).then(run);
Object.keys(FY).forEach((s,i)=>setTimeout(()=>load(s),300+i*120));
})();
