/* r46 top lab: six ways to play the records' light behind the name. ?t=1..6, ?at=seconds freezes time for stills */
(()=>{const cv=document.getElementById('fx');if(!cv)return;
const Q=new URLSearchParams(location.search),MODE=Math.min(6,Math.max(1,+Q.get('t')||1)),AT=Q.has('at')?+Q.get('at'):null;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl=cv.getContext('webgl',{antialias:false,alpha:false,premultipliedAlpha:false,preserveDrawingBuffer:AT!==null});if(!gl)return;
const FY={'holdat':.2,'red-sun-bushehir':.47,'magic-worn-off':.66,'full-extension':.5,'face':.42,'through-the-time':.44,'breadcrumbs':.62,'on-sound':.56,'fantasy':.36,'my-dose':.5,'panned-out':.52};
const VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const HEAD=`precision mediump float;varying vec2 v;uniform sampler2D A,B;uniform float K,T,R,fa,fb;uniform vec2 C;
vec2 cov(vec2 q,float fy){/* band point (x 0..1, y in band-width units from centre) to cover uv, cover is 1.06 band widths wide */
 return vec2(.5+(q.x-.5)/1.06,fy+q.y/1.06);}
vec3 ca(vec2 q){return texture2D(A,cov(q,fa)).rgb;}vec3 cb(vec2 q){return texture2D(B,cov(q,fb)).rgb;}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
`;
/* q: x 0..1 across the band, y measured in band widths from the band centre (R = height/width) */
const MAIN={
/* 1 time tunnel: the record streams out of the name toward you, the light of Through the Time */
1:`void main(){vec2 q=vec2(v.x,(v.y-.5)*R);vec2 d=q-vec2(.5,0.);d.y*=2.2;float r=length(d),a=atan(d.y,d.x);
 vec3 s=vec3(0.);for(int i=0;i<5;i++){float z=fract(log(r+.02)*.9-T*.55+float(i)*.012);vec2 u=vec2(.5+.42*cos(a)*z,.5*R+.42*sin(a)*z*.9);
  vec2 qq=vec2(u.x,u.y-.5*R);s+=mix(cb(qq),ca(qq),smoothstep(r-.1,r+.1,K*1.3));}
 s/=5.;s*=smoothstep(0.,.18,r)*1.25+.15;s=pow(s,vec3(.9))*1.15;gl_FragColor=vec4(s,1.);}`,
/* 2 slit scan: one moving slit of the cover smeared across the band, the old Through the Time scan */
2:`void main(){vec2 q=vec2(v.x,(v.y-.5)*R);
 float sx=.5+.4*sin(T*.6-v.x*.9)+.012*sin(T*3.-v.x*40.);vec2 u=vec2(sx,q.y+.01*sin(v.x*6.+T*1.3));
 vec3 a=ca(u),b=cb(u);float w=smoothstep(K*1.25-.2,K*1.25,1.-abs(v.x-.5)*2.);vec3 s=mix(b,a,w);
 s*=.92+.16*h(vec2(floor(v.x*900.),floor(T*12.)));gl_FragColor=vec4(s*1.08,1.);}`,
/* 3 zoom through: you fall into the record, the next one is waiting in its middle */
3:`void main(){vec2 q=vec2(v.x,(v.y-.5)*R);vec2 d=q-vec2(.5,0.);float z=exp(K*2.0794);/* 8x per record */
 vec2 o=d/z;vec3 s=ca(vec2(.5,0.)+o*1.);float m=max(abs(o.x),abs(o.y)*1.);
 vec2 o2=o*8.;float inside=1.-smoothstep(.12,.55,length(o2)/(1.+K*K*K*4.));vec3 nx=cb(vec2(.5,0.)+o2);
 s=mix(s,nx,inside*smoothstep(.0,.25,K));
 vec3 bl=vec3(0.);for(int i=1;i<5;i++){vec2 oo=d/(z*(1.+float(i)*.035));bl+=ca(vec2(.5,0.)+oo);}s=mix(s,bl/4.,.45*(1.-inside));
 gl_FragColor=vec4(s,1.);}`,
/* 4 halftone wave: the record printed in big dots, a wave of ink runs through it */
4:`void main(){vec2 px=v*vec2(1.,R)*140.;vec2 cell=floor(px),f=fract(px)-.5;vec2 qc=(cell+.5)/140.;vec2 q=vec2(qc.x,qc.y-.5*R);
 float sw=step(h(cell)*.25+qc.x*.75,K*1.2);vec3 c=mix(cb(q),ca(q),sw);float L=lum(c);
 float wave=.55+.45*sin(qc.x*18.-T*3.2+qc.y*40.);float rad=sqrt(L)*.62*mix(.55,1.15,wave);
 float dot_=1.-smoothstep(rad-.06,rad+.06,length(f));vec3 s=mix(vec3(.05,.04,.04),c*1.25,dot_);gl_FragColor=vec4(s,1.);}`,
/* 5 light trails: a long exposure of the record turning round the name */
5:`void main(){vec2 q=vec2(v.x,(v.y-.5)*R);vec2 d=q-vec2(.5,0.);d.y*=2.;vec3 s=vec3(0.),m=vec3(0.);
 for(int i=0;i<10;i++){float an=-(T*.35)+float(i)*.045;mat2 ro=mat2(cos(an),-sin(an),sin(an),cos(an));vec2 e=ro*d;e.y/=2.;
  vec2 u=vec2(.5,0.)+e;vec3 c=mix(cb(u),ca(u),smoothstep(-.1,.1,K-.5));c*=c*1.6;s+=c;m=max(m,c);}
 s=mix(s/10.,m,.55);gl_FragColor=vec4(pow(s,vec3(.8))*1.1,1.);}`,
/* 6 datamosh: blocks of one record drag into the next, the way a broken video melts */
6:`void main(){vec2 q=vec2(v.x,(v.y-.5)*R);vec2 bs=vec2(1./48.,R/7.);vec2 cell=floor(v*vec2(48.,7.));
 float n=h(cell),n2=h(cell+7.3);vec2 mv=(vec2(n,n2)-.5)*vec2(.22,.05);float idle=.5+.5*sin(T*.9+n*6.28);
 float g=smoothstep(n*.8,n*.8+.2,K);float drift=step(.62,h(cell+floor(T*1.5)*.37));vec2 io=mv*.55*drift*idle;vec2 to=mv*(1.-g)*1.4*step(.001,K);vec2 off=to+io;
 vec3 b=cb(q+to*(.6+K)+io),a=ca(q+io);vec3 s=mix(b,a,g);
 float sp=.006*(1.-g)*step(.001,K);s.r=mix(s.r,mix(cb(q+off+vec2(sp,0.)).r,ca(q+vec2(sp,0.)).r,g),.7);
 gl_FragColor=vec4(s*1.05,1.);}`};
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o}
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,HEAD+MAIN[MODE]));gl.linkProgram(pr);gl.useProgram(pr);
const bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
const U={};['A','B','K','T','R','fa','fb','C'].forEach(k=>U[k]=gl.getUniformLocation(pr,k));gl.uniform1i(U.A,0);gl.uniform1i(U.B,1);
const big=matchMedia('(min-width:900px)').matches;
const tex={},pend={};
function load(s){if(tex[s])return Promise.resolve(tex[s]);if(pend[s])return pend[s];
 return pend[s]=new Promise(r=>{const i=new Image();i.onload=()=>{(i.decode?i.decode():Promise.resolve()).catch(()=>{}).then(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,i);for(const[p,q]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,q);
  tex[s]=t;r(t)})};i.onerror=()=>r(null);i.src='../'+s+'/cover-'+(big?'1080':'720')+'.webp'})}
let W=0,H=0;function size(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);let w=Math.round(r.width*d),h=Math.round(r.height*d);const m=1e6/(w*h);if(m<1){w=Math.round(w*Math.sqrt(m));h=Math.round(h*Math.sqrt(m))}
 if(w!==W||h!==H){W=cv.width=w;H=cv.height=h;gl.viewport(0,0,w,h)}}
let cur=null,prev=null,ts=0;const DUR={1:1.1,2:1.2,3:2.6,4:1.0,5:1.4,6:1.1}[MODE];
async function go(s){const t=await load(s);if(!t||s===cur)return;prev=cur||s;cur=s;ts=AT!==null?0:performance.now()/1000;}
function frame(now){const t=AT!==null?AT:now/1000;if(!cur)return;size();
 let k=AT!==null?Math.min(1,(+Q.get('k')||1)):Math.min(1,(t-ts)/DUR);if(MODE===3&&AT===null)k=Math.min(1,(t-ts)/2.6);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[cur]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex[prev]||tex[cur]);
 /* zoom through: the record you fall into is the old one, the new one waits inside */
 if(MODE===3){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[prev]||tex[cur]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex[cur]);gl.uniform1f(U.fa,FY[prev]??.5);gl.uniform1f(U.fb,FY[cur]??.5)}
 else{gl.uniform1f(U.fa,FY[cur]??.5);gl.uniform1f(U.fb,FY[prev]??.5)}
 gl.uniform1f(U.K,prev===cur&&MODE!==3?1:k);gl.uniform1f(U.T,t);gl.uniform1f(U.R,H/W);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
let raf=0,last=0,seen=true;
function tick(n){raf=0;if(document.hidden||!seen)return;raf=requestAnimationFrame(tick);if(n-last<33)return;last=n;frame(n)}
const run=()=>{if(AT!==null||still){frame(performance.now());return}if(!raf)raf=requestAnimationFrame(tick)};
new IntersectionObserver(e=>{seen=e[0].isIntersecting;if(seen)run()}).observe(cv);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)run()});
addEventListener('resize',()=>{size();run()});
/* the hub's name script names the record every 2.6 s, the top follows it */
document.addEventListener('r45rec',e=>{if(AT!==null)return;go(e.detail).then(run)});
const first=Q.get('s')||'through-the-time',from=Q.get('from');
(from?load(from).then(()=>{cur=from;return go(first)}):go(first)).then(run);
const order=Object.keys(FY);order.forEach((s,i)=>setTimeout(()=>load(s),300+i*120));
})();
