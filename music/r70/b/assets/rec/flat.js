/* A light made of flat pieces. Every piece is one colour, asked for at its own middle, so nothing inside it can look soft.
   flat(canvas, {tex:{name:url}, frag, end, from, vars})
     frag   GLSL with  vec4 at(vec2 p)   p in css px on the page, returns premultiplied colour, alpha 0 is the bare page
     vars   (t, W, H, obj) => {name: number or list}    obj = x y w h of the element `obj`
   Runs on the clock of the site, so it stands still while anything scrolls. */
(()=>{
const VS=`#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`,
HEAD=`#version 300 es
precision highp float;precision highp int;out vec4 o;uniform float t,dpr;uniform vec2 res;uniform vec4 obj;
const vec3 G=vec3(.949,.961,.976);
float h1(vec2 c){c=fract(c*vec2(.1031,.1030));c+=dot(c,c.yx+33.33);return fract((c.x+c.y)*c.x);}
`,
TAIL=`
void main(){vec2 q=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr;float e=1./dpr;
 o=(at(q+vec2(-.125,-.375)*e)+at(q+vec2(.375,-.125)*e)+at(q+vec2(.125,.375)*e)+at(q+vec2(-.375,.125)*e))*.25;}`;
window.flat=(cv,{tex={},frag,end=Infinity,from=0,vars=()=>({}),obj:oe})=>{
 const gl=cv.getContext('webgl2',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return;
 const names=Object.keys(tex),ims=names.map(n=>{const i=new Image();i.decoding='async';i.src=tex[n];return i});
 Promise.all(ims.map(i=>i.decode())).then(()=>{
  const V=vars(0,390,800,[0,0,1,1]),decl=Object.entries(V).map(([k,v])=>`uniform ${Array.isArray(v)?'vec'+v.length:'float'} ${k};`).join('')+names.map(n=>`uniform sampler2D ${n};`).join('');
  const p=gl.createProgram();for(const [k,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,HEAD+decl+frag+TAIL]]){const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(h));return}gl.attachShader(p,h)}
  gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);gl.useProgram(p);const L={},u=n=>n in L?L[n]:L[n]=gl.getUniformLocation(p,n);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  ims.forEach((im,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(u(names[i]),i)});
  let W=0,H=0,D=1,O=[0,0,1,1],dead=false;
  const size=()=>{const r=cv.getBoundingClientRect(),q=(oe||cv).getBoundingClientRect();W=r.width;H=r.height;D=Math.min(devicePixelRatio||1,W>760?1.5:2);
   const w=Math.round(W*D),h=Math.round(H*D);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}O=[q.left-r.left,q.top-r.top,q.width,q.height]};
  const draw=t=>{if(dead)return;gl.viewport(0,0,cv.width,cv.height);gl.uniform1f(u('t'),t);gl.uniform1f(u('dpr'),D);gl.uniform2f(u('res'),cv.width,cv.height);gl.uniform4f(u('obj'),...O);
   for(const [k,v] of Object.entries(vars(t,W,H,O)))Array.isArray(v)?gl['uniform'+v.length+'f'](u(k),...v):gl.uniform1f(u(k),v);
   gl.drawArrays(gl.TRIANGLES,0,3)};
  size();const s=sun.move(cv,draw,{end,from});cv.classList.add('on');
  let w0=innerWidth;addEventListener('resize',()=>{if(innerWidth===w0)return;w0=innerWidth;size();draw(s.t)});
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;cv.classList.remove('on')});
 }).catch(()=>{});
};
})();
