/* Flat blocks for the pages of FULL EXTENSION, FACE, Red Sun and Magic Worn Off. One shader, a few small pictures, hard edges
   only: every block has one colour and its edge is cut clean. Runs on the clock in clock.js, so it stands still while anything scrolls.
   lanes(canvas,{tex:{name:url | [url,'linear']}, obj, u:(t,W,H,obj,desktop)=>({name:number or array}), px, end, from, aa})
     px  GLSL with  vec4 px(vec2 p)   p in page pixels from the upper left corner of the canvas, colour and 0 or 1 */
(()=>{
const VS='#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}';
window.lanes=(cv,{tex={},px,u,obj,end=Infinity,from=0,aa=[[-.33,-.12],[0,.33],[.33,-.2]]})=>{
 const gl=cv.getContext('webgl2',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return;
 const names=Object.keys(tex),load=x=>{const i=new Image();i.decoding='async';i.src=Array.isArray(x)?x[0]:x;return i.decode().then(()=>i)};
 Promise.all(names.map(n=>load(tex[n]))).then(im=>{
  const q=cv.getBoundingClientRect();let W=q.width,H=q.height,D=1,O=[0,0,1,1],dead=false;
  const val=u(from,W,H,O,W>760),decl=Object.entries(val).map(([n,v])=>`uniform ${Array.isArray(v)?'vec'+v.length:'float'} ${n};`).join('');
  const fs=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;out vec4 o;uniform float t,dpr;uniform vec2 res;uniform vec4 obj;${names.map(n=>`uniform sampler2D ${n};`).join('')}${decl}
float h1(float n){n=fract(n*.1031);n*=n+33.33;n*=n+n;return fract(n);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
${px}
void main(){vec2 q=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec4 s=vec4(0);${aa.map(([x,y])=>`{vec4 c=px((q+vec2(${x.toFixed(3)},${y.toFixed(3)}))/dpr);s+=vec4(c.rgb*c.a,c.a);}`).join('')}o=s/${aa.length.toFixed(1)};}`;
  const P=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(h));return}gl.attachShader(P,h)}
  gl.bindAttribLocation(P,0,'p');gl.linkProgram(P);gl.useProgram(P);const L={},at=n=>n in L?L[n]:L[n]=gl.getUniformLocation(P,n);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  names.forEach((n,i)=>{const lin=Array.isArray(tex[n]);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,lin?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,lin?gl.LINEAR:gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im[i]);if(lin)gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(at(n),i)});
  const size=()=>{const r=cv.getBoundingClientRect(),e=(obj||cv).getBoundingClientRect();W=r.width;H=r.height;D=Math.min(devicePixelRatio||1,W>760?1.5:2);
   const w=Math.round(W*D),h=Math.round(H*D);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}O=[e.left-r.left,e.top-r.top,e.width,e.height]};
  const draw=t=>{if(dead)return;gl.viewport(0,0,cv.width,cv.height);gl.uniform1f(at('t'),t);gl.uniform1f(at('dpr'),D);gl.uniform2f(at('res'),cv.width,cv.height);gl.uniform4f(at('obj'),...O);
   for(const [n,v] of Object.entries(u(t,W,H,O,W>760))){if(Array.isArray(v))gl['uniform'+v.length+'f'](at(n),...v);else gl.uniform1f(at(n),v)}
   gl.drawArrays(gl.TRIANGLES,0,3)};
  size();const s=sun.move(cv,draw,{end,from});cv.classList.add('on');
  let w0=innerWidth;addEventListener('resize',()=>{if(innerWidth===w0)return;w0=innerWidth;size();draw(s.t)});
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;cv.classList.remove('on')});
 }).catch(()=>{});
};
})();
