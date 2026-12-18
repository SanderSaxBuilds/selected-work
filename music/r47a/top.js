/* r47a top: the 5 Dec psychedelic liquid (r20) brought back behind the name, at about half its old speed.
   The records are melted into the liquid, never readable. The clock only runs while the page is at rest. ?at=seconds freezes time for stills. */
(()=>{const cv=document.getElementById('fx');if(!cv)return;
const Q=new URLSearchParams(location.search),AT=Q.has('at')?+Q.get('at'):null;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:AT!==null,powerPreference:'low-power'});if(!gl)return;
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D T;uniform float t,mx;uniform vec2 R;uniform vec3 c1,c2,c3;uniform vec2 k;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec3 tl(float q,vec2 p){vec2 m=abs(fract(p*.5)*2.-1.);m=.012+m*.976;return texture2D(T,(vec2(mod(q,4.),floor(q/4.))+m)/vec2(4.,2.),1.2).rgb;}
void main(){vec2 uv=gl_FragCoord.xy/R,p=vec2(uv.x*R.x/R.y,uv.y)*1.25;float s=t;
vec2 q=vec2(fb(p*1.2+vec2(0.,s)),fb(p*1.2+vec2(5.2,-s*1.3)));
vec2 r=vec2(fb(p*1.5+2.4*q+vec2(1.7-s,9.2)),fb(p*1.5+2.4*q+vec2(8.3,2.8+s*.8)));
float cl=smoothstep(.5,.72,fb(p*.55+vec2(s*.35,-s*.22)+7.));
vec2 w=p*.38+mix(1.25,.22,cl)*r+vec2(s*.5,-s*.2);
vec3 a=tl(k.x,w),b=tl(k.y,w*1.1+q*.5+vec2(.3,0.)),col=mix(a,b,mx);
float l=dot(col,vec3(.3,.59,.11)),f=.5+.5*sin(6.2831*(l*1.4+r.x*1.6-s*.9));
vec3 pal=mix(c1,c2,smoothstep(.18,.62,f));pal=mix(pal,c3,smoothstep(.8,.97,f));
vec3 ir=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+f+l*.6));
vec3 o=mix(col,pal,mix(.5,.22,cl))*(.42+.7*l);o=mix(o,o*ir*1.6,.26);
float bd=sin(6.2831*(l*3.+r.y*2.4-s*1.2));o*=.78+.32*smoothstep(-.2,.9,bd);
float e=smoothstep(.0,.12,uv.x)*smoothstep(1.,.88,uv.x);o*=.55+.45*e;o*=1.-.22*smoothstep(.3,0.,abs(uv.y-.52));
gl_FragColor=vec4(o*.82,1.);}`;
const sh=(ty,src)=>{const o=gl.createShader(ty);gl.shaderSource(o,src);gl.compileShader(o);return o};
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const al=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
const U={};for(const u of['t','mx','R','c1','c2','c3','k'])U[u]=gl.getUniformLocation(pr,u);
const C=[[226,34,12],[255,122,82],[214,200,184]];
let ok=false,w=0,h=0;
function size(){const r=cv.getBoundingClientRect(),sc=r.width<900?1:.6;w=Math.max(8,Math.round(r.width*sc));h=Math.max(8,Math.round(r.height*sc));cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}
const ORD=[1,3,0,5,2,6,4,7];
/* 7.2 s per record, the second half of each is a slow blend into the next */
function draw(ms){if(!ok)return;const ph=ms/7200,i=Math.floor(ph),fr=ph-i,m=fr<.5?0:(fr-.5)/.5;
 gl.uniform1f(U.t,(ms*.00022)%600);gl.uniform1f(U.mx,m*m*(3-2*m));gl.uniform2f(U.k,ORD[i%8],ORD[(i+1)%8]);gl.uniform2f(U.R,w,h);
 gl.uniform3f(U.c1,C[0][0]/255,C[0][1]/255,C[0][2]/255);gl.uniform3f(U.c2,C[1][0]/255,C[1][1]/255,C[1][2]/255);gl.uniform3f(U.c3,C[2][0]/255,C[2][1]/255,C[2][2]/255);
 gl.drawArrays(gl.TRIANGLES,0,3)}
const im=new Image();im.decoding='async';im.onload=()=>{const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
 for(const[p,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);
 ok=true;size();clock=AT!==null?AT*1000:(still?1800:0);draw(clock);if(AT===null&&!still)go()};
im.src='liquid-atlas.webp';
addEventListener('resize',()=>{size();draw(clock)});
/* own clock that only advances at rest, so the picture never moves with the scroll */
let clock=0,prev=0,raf=0,busy=0,seen=true;const hush=()=>{busy=performance.now()+220};
addEventListener('scroll',hush,{passive:true});addEventListener('wheel',hush,{passive:true});addEventListener('touchmove',hush,{passive:true});
window.__draws=0;
function tick(t){raf=0;if(document.hidden||!seen)return;raf=requestAnimationFrame(tick);const dt=Math.min(t-prev,100);if(t<busy){prev=t;return}if(dt<33.3)return;prev=t;clock+=dt;draw(clock);window.__draws++}
function go(){if(!raf&&seen&&!document.hidden){prev=performance.now();raf=requestAnimationFrame(tick)}}
document.addEventListener('visibilitychange',go);
new IntersectionObserver(es=>{seen=es[0].isIntersecting;if(seen)go();else if(raf){cancelAnimationFrame(raf);raf=0}}).observe(cv);
})();
