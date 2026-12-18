/* r47c top: the r47b refraction fuse, torn and stretched. Rows of the picture are smeared sideways by different amounts, a few columns are pulled tall, and a cold second light bleeds in next to the red.
   r47b: a refraction fuse. Curved light bands and a dot-matrix pass through slow glass lumps that split the light at their edges,
   the records only melt in underneath, never readable. A wide light slowly drifts across. The clock only runs while the page is at rest. ?at=seconds freezes time for stills. */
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
uniform sampler2D T;uniform float t,mx,px;uniform vec2 R;uniform vec2 k;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec3 tl(float q,vec2 p){vec2 m=abs(fract(p*.5)*2.-1.);m=.012+m*.976;return texture2D(T,(vec2(mod(q,4.),floor(q/4.))+m)/vec2(4.,2.),1.5).rgb;}
/* the pattern: rows of curved bands like seats in a dark hall, cut by fine horizontal streaks */
float pat(vec2 w,float c){float d=length(w-vec2(.4,-2.3));float b=sin(d*6.5+c*2.);b=smoothstep(-.35,.95,b);
 float st=.5+.5*sin(w.y*58.+sin(w.x*2.)*1.5);return b*(.66+.34*st)*.95+.12*c;}
vec3 ramp(float f){vec3 a=vec3(.09,.065,.06),b=vec3(.24,.11,.08),c=vec3(.86,.13,.05),d=vec3(1.,.5,.36);
 return f<.4?mix(a,b,f/.4):f<.8?mix(b,c,(f-.4)/.4):mix(c,d,(f-.8)/.2);}
void main(){vec2 uv=gl_FragCoord.xy/R,p0=vec2(uv.x*R.x/R.y,uv.y)*1.25;float s=t;
/* stretch: each band of rows is smeared sideways by its own amount, some by a lot */
float sy=fb(vec2(uv.y*5.5,s*.35)+4.);float S=mix(1.,26.,smoothstep(.3,.6,sy));float cx=R.x/R.y*.62;
p0.x=(p0.x-cx)/S+cx;
/* tearing: thin rows slide against each other */
float rw=floor(gl_FragCoord.y/(3.+9.*h(vec2(floor(gl_FragCoord.y/14.),3.))));float tr=step(.62,n(vec2(rw*.37,s*1.7)));
p0.x+=tr*(h(vec2(rw,floor(s*2.)))-.5)*.9;
/* a few columns are pulled tall */
float sx=fb(vec2(uv.x*3.2,-s*.25)+9.);float V=mix(1.,9.,smoothstep(.55,.75,sx));p0.y=(p0.y-.62)/V+.62;
/* slit scan: the left of the band runs a little behind the right */
s+=uv.x*.9*smoothstep(.4,.75,sy);
vec2 p=p0*vec2(.42,1.35);
vec2 q=vec2(fb(p*1.1+vec2(0.,s)),fb(p*1.1+vec2(5.2,-s*1.2)));
vec2 r=vec2(fb(p*1.4+2.2*q+vec2(1.7-s,9.2)),fb(p*1.4+2.2*q+vec2(8.3,2.8+s*.7)));
/* glass: a slow height field, its slope bends everything behind it */
vec2 gp=p*.8+vec2(s*.22,-s*.15)+3.;float L=fb(gp);
vec2 nr=vec2(fb(gp+vec2(.03,0.))-L,fb(gp+vec2(0.,.03))-L)/.03;float sl=length(nr);
vec2 w=p0*.3+.42*r+nr*.16+vec2(s*.3,-s*.1);
vec3 cv1=tl(k.x,w*.8),cv2=tl(k.y,w*.88+q*.4),cov=mix(cv1,cv2,mx);float cl=dot(cov,vec3(.3,.59,.11));
/* light splits along the slope: red, green and blue each see the pattern at a slightly different place */
vec2 d=nr*.016+vec2(.004+.03*smoothstep(4.,18.,S)+.02*tr,0.);
vec3 o=vec3(ramp(clamp(pat(w+d,cl),0.,1.)).r,ramp(clamp(pat(w,cl),0.,1.)).g,ramp(clamp(pat(w-d,cl),0.,1.)).b);
o=mix(o,o*vec3(.8,.9,1.15)+vec3(0.,.02,.05),smoothstep(1.6,3.,sl)*.4);
float hz=smoothstep(.36,.6,fb(vec2(p0.x*.5,uv.y*2.2)+vec2(s*.15,-s*.1)+21.));
vec3 cold=vec3(o.b*.5+o.g*.35,o.r*.78+o.g*.2,o.r*1.02+o.b*.4);cold=mix(cold,cold.bgr*vec3(1.1,.6,1.2),smoothstep(.55,.8,uv.x+.3*sin(s*.7)));
o=mix(o,cold,hz*.9);
o*=1.+.75*smoothstep(3.,16.,S)+.5*tr;
/* dot matrix that comes and goes, its grid also bent by the glass */
float dm=smoothstep(.58,.72,fb(p*.45+vec2(-s*.3,s*.18)+11.));
vec2 cg=(gl_FragCoord.xy/px+nr*14.)/6.5;vec2 cf=fract(cg)-.5;float lu=dot(o,vec3(.3,.59,.11));
float dot1=smoothstep(.36*sqrt(lu+.05)+.04,.36*sqrt(lu+.05)-.02,length(cf));
o=mix(o,o*.25+dot1*vec3(1.,.62,.48)*(.35+lu),dm*.8);
/* a wide light drifts across very slowly */
float lx=fract(s*.035)*2.4-.7,lt=exp(-pow((uv.x-lx)*2.2,2.));o*=.78+.7*lt+.18*cl;o+=lt*vec3(.05,.035,.03);
float e=smoothstep(.0,.1,uv.x)*smoothstep(1.,.9,uv.x);o*=.6+.4*e;o*=1.-.2*smoothstep(.3,0.,abs(uv.y-.52));
o+=(h(gl_FragCoord.xy)-.5)*.045;
gl_FragColor=vec4(o*.9,1.);}`;
const sh=(ty,src)=>{const o=gl.createShader(ty);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o};
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const al=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
const U={};for(const u of['t','mx','R','k','px'])U[u]=gl.getUniformLocation(pr,u);
let ok=false,w=0,h=0,sc=1;
function size(){const r=cv.getBoundingClientRect();sc=r.width<900?.85:.6;w=Math.max(8,Math.round(r.width*sc));h=Math.max(8,Math.round(r.height*sc));cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}
const ORD=[1,3,0,5,2,6,4,7];
/* 9 s per record, the second half of each a slow blend into the next */
function draw(ms){if(!ok)return;const ph=ms/9000,i=Math.floor(ph),fr=ph-i,m=fr<.5?0:(fr-.5)/.5;
 gl.uniform1f(U.t,(ms*.0002)%600);gl.uniform1f(U.mx,m*m*(3-2*m));gl.uniform2f(U.k,ORD[i%8],ORD[(i+1)%8]);gl.uniform2f(U.R,w,h);gl.uniform1f(U.px,sc);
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
