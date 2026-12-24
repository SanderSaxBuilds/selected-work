/* The light on the record pages. A small scene is drawn into a 512 x 1024 picture, and the page shows that picture as
   JPEG shows one when it is starved: whole blocks, every one a single flat colour, colour on blocks twice as big, blocks
   growing along the light. Hard edges everywhere, nothing soft. Nothing is loaded, nothing is a video.

   blocks(canvas, {tex, scene, geo, levels, gain, end, from, flat, focus, tone, chroma, obj})
     tex     url of one picture, bound as `pic`
     scene   GLSL body of  vec3 scene(vec2 uv, vec2 px)   uv along the light, px on the page, t seconds, obj = x y w h
     geo     (t, W, H, obj) => {x0,y0,w0, x1,y1,w1}       upper left corner and width, lower left corner and width
     levels  first row (of 1024) of every block size: 1 2 4 8 16 32 64 128
     gain    t => 8 numbers, how much of each finer block size is already there (a progressive file arriving)
     tone    GLSL of  vec3 tone(vec3 m)   the last word on the colour of a block, for a picture of only a few colours
     focus   u v ru rv, the finer blocks arrive only around this place
     flat    true: the scene does not move, draw it once. 'repeat': the picture is a strip without a seam                                                                      */
(()=>{
const VS=`#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`,
HEAD=`#version 300 es
precision highp float;precision highp int;out vec4 o;uniform sampler2D pic;uniform float t;uniform vec2 res;uniform vec4 obj;uniform vec3 A,B;
const vec3 G=vec3(.949,.961,.976);
`,
P2=(tone='')=>HEAD+`${tone||'vec3 tone(vec3 m){return m;}'}
uniform float lv[8],gn[8];uniform float dpr,chroma;uniform vec4 fo;
vec3 f(ivec2 c,int k){return texelFetch(pic,c>>k,k).rgb;}
vec4 at(vec2 q){
 float v=(q.y-A.y)/(B.y-A.y);float x=mix(A.x,B.x,v),w=mix(A.z,B.z,v),u=(q.x-x)/w;
 if(v<0.||v>=1.||u<0.||u>=1.)return vec4(0);
 vec2 r=vec2(u*512.,v*1024.);ivec2 c=ivec2(r);int k=0;for(int i=1;i<8;i++)if(r.y>=lv[i])k=i;
 float s=float(1<<k);vec3 m=f(c,k);
 if(k<8&&chroma>0.){vec3 z=f(c,min(k+1,8));const vec3 L=vec3(.299,.587,.114);float fine=0.;if(k>0){fine=gn[k-1];if(fo.z>0.)fine*=smoothstep(1.18,.82,length(((floor(r/s)+.5)*s/vec2(512.,1024.)-fo.xy)/fo.zw));}
  m=mix(m,clamp(dot(m,L)+z-dot(z,L),0.,1.),chroma*(1.-fine));}
 vec3 last=f(c,k);for(int j=7;j>=0;j--)if(j<k&&gn[j]>0.){vec3 n=f(c,j);float w=1.;
  if(fo.z>0.){vec2 z=(vec2((c>>(j+1))<<(j+1))+float(1<<j))/vec2(512.,1024.);w=smoothstep(1.18,.82,length((z-fo.xy)/fo.zw));}
  m+=gn[j]*w*(n-last);last=n;}
 return vec4(clamp(tone(m),0.,1.),1);}
void main(){vec2 q=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr;vec4 s=vec4(0);
 for(int i=0;i<3;i++)s+=at(q+vec2(float(i)-1.,float(i-1)*.12)/(3.*dpr));s/=3.;o=vec4(s.rgb*G,s.a);}`;
window.blocks=(cv,{tex,scene,geo,levels,gain=()=>[0,0,0,0,0,0,0,0],end=Infinity,from=0,flat=false,chroma=1,focus=[0,0,0,0],tone,obj:oe})=>{
 const gl=cv.getContext('webgl2',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return;
 const prog=fs=>{const p=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);const u={};return {p,u:n=>n in u?u[n]:u[n]=gl.getUniformLocation(p,n)}};
 const im=new Image();im.decoding='async';im.src=tex;
 im.decode().then(()=>{
  const p1=prog(HEAD+`vec3 scene(vec2 uv,vec2 px){${scene}}
void main(){vec2 uv=gl_FragCoord.xy/vec2(512.,1024.);float y=mix(A.y,B.y,uv.y),x=mix(A.x,B.x,uv.y)+uv.x*mix(A.z,B.z,uv.y);o=vec4(scene(uv,vec2(x,y)),1);}`),p2=prog(P2(tone));
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const mk=(min,mag,wrap)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mag);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);return x};
  const src=mk(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,flat==='repeat'?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
  const mid=mk(gl.NEAREST_MIPMAP_NEAREST,gl.NEAREST,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.generateMipmap(gl.TEXTURE_2D);
  const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mid,0);
  let W=0,H=0,D=1,O=[0,0,1,1],baked=false,dead=false;
  const size=()=>{const r=cv.getBoundingClientRect(),q=(oe||cv).getBoundingClientRect();W=r.width;H=r.height;D=Math.min(devicePixelRatio||1,W>760?1.5:2);
   const w=Math.round(W*D),h=Math.round(H*D);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}O=[q.left-r.left,q.top-r.top,q.width,q.height];baked=false};
  const common=(p,g,t)=>{gl.useProgram(p.p);gl.uniform1i(p.u('pic'),0);gl.uniform1f(p.u('t'),t);gl.uniform2f(p.u('res'),cv.width,cv.height);gl.uniform4f(p.u('obj'),...O);gl.uniform3f(p.u('A'),g.x0,g.y0,g.w0);gl.uniform3f(p.u('B'),g.x1,g.y1,g.w1)};
  const draw=t=>{if(dead)return;const g=geo(t,W,H,O);
   if(!(flat===true&&baked)){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,512,1024);common(p1,g,t);gl.bindTexture(gl.TEXTURE_2D,src);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindTexture(gl.TEXTURE_2D,mid);gl.generateMipmap(gl.TEXTURE_2D);baked=true}
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);common(p2,g,t);gl.bindTexture(gl.TEXTURE_2D,mid);
   gl.uniform1fv(p2.u('lv'),(typeof levels==='function'?levels(W):levels));gl.uniform1fv(p2.u('gn'),gain(t));gl.uniform1f(p2.u('dpr'),D);gl.uniform1f(p2.u('chroma'),chroma);gl.uniform4f(p2.u('fo'),...focus);
   gl.drawArrays(gl.TRIANGLES,0,3)};
  size();const s=sun.move(cv,draw,{end,from});cv.classList.add('on');
  let w0=innerWidth;addEventListener('resize',()=>{if(innerWidth===w0)return;w0=innerWidth;size();draw(s.t)});
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;cv.classList.remove('on')});
 }).catch(()=>{});
};
})();
