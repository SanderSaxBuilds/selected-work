'use strict';

// Each horizontal section has two independent halves. x is distance from
// the pupil, not distance from the centre of the photograph. This lets the
// fibres shorten at the limbus and fan open at the slit at different rates.
function section(v, p, gaze, seconds, width) {
  const mobile = width <= 740;
  const wide = mobile ? .417 : width <= 1040 ? .36 : .282;
  const arc = v*v;
  const beat = Math.sin(seconds*1.48);
  const reflex = .0028*beat + .0017*Math.sin(seconds*3.13+.7);
  const closed = (mobile ? .065 : .047)*(1-.966*arc);
  const open = wide*(1-(mobile ? .056 : .194)*arc);
  const radius = closed+(open-closed)*p + reflex*(1-arc)*(1-p*.7);
  const turn = .5 + gaze.x*(1-.62*arc)*(1-.74*p);
  const lens = (mobile ? .83 : .52) + .018*arc;
  const scale = lens*(1-.50*p) + .006*beat;
  const flow = Math.sin(seconds*1.45+v*8.1)*.0028 + .002*Math.sin(v*21-seconds*.84);
  const row = .5 + (v-gaze.y+flow) * (.407-.052*p);
  const pitch = (mobile ? 1.16 : 1.24)*scale;
  return [turn-radius, turn+radius, pitch+gaze.x*.7, pitch-gaze.x*.7, row];
}

// Progressive fallback for machines with WebGL disabled. The same material
// coordinates are sampled in short runs of scanlines in a single canvas.
function rows(canvas, image) {
  const g = canvas.getContext('2d', {alpha:false});
  return (p, gaze, seconds, width) => {
    const w = canvas.width, h = canvas.height;
    const half = image.width/2, step = Math.max(2, Math.round(h/235));
    g.fillStyle = '#050501';
    g.fillRect(0,0,w,h);
    let prev = section(-1,p,gaze,seconds,width);
    for (let y=0; y<h; y+=step) {
      const edge = Math.min(h,y+step);
      const curr = section(2*edge/h-1,p,gaze,seconds,width);
      const sy = prev[4]*image.height, sh = (curr[4]-prev[4])*image.height;
      const a = (prev[0]+curr[0])*w*.5, b = (prev[1]+curr[1])*w*.5;
      const left = (prev[2]+curr[2])*w*.5, right = (prev[3]+curr[3])*w*.5;
      g.drawImage(image,0,sy,half,sh,a-left,y,left,edge-y);
      g.drawImage(image,half,sy,half,sh,b,y,right,edge-y);
      prev = curr;
    }
  };
}

function mesh(canvas, image) {
  const gl = canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
  if (!gl) return rows(canvas,image);
  const program = gl.createProgram();
  function stage(kind, code) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,code);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
  }
  stage(gl.VERTEX_SHADER, '#version 300 es\n'+
    'in vec4 vertex; out vec2 uv; void main(){ uv=vertex.zw; gl_Position=vec4(vertex.x*2.-1.,-vertex.y,0.,1.); }');
  stage(gl.FRAGMENT_SHADER, '#version 300 es\n'+
    'precision highp float; in vec2 uv; uniform sampler2D iris; out vec4 ink; void main(){ink=texture(iris,uv);}');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
  gl.generateMipmap(gl.TEXTURE_2D);
  const count=128, stride=(count+1)*8;
  const arr=new Float32Array(stride*2), attrib=gl.getAttribLocation(program,'vertex');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,arr.byteLength,gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(attrib,4,gl.FLOAT,false,0,0);
  gl.enableVertexAttribArray(attrib);
  gl.clearColor(5/255,5/255,1/255,1);
  return (p,gaze,seconds,width) => {
    for (let i=0;i<=count;i++) {
      const v=2*i/count-1;
      const [l,r,left,right,y]=section(v,p,gaze,seconds,width);
      const a=i*8, b=stride+a;
      arr[a]=l-left; arr[a+1]=v; arr[a+2]=0; arr[a+3]=y;
      arr[a+4]=l; arr[a+5]=v; arr[a+6]=.5; arr[a+7]=y;
      arr[b]=r; arr[b+1]=v; arr[b+2]=.5; arr[b+3]=y;
      arr[b+4]=r+right; arr[b+5]=v; arr[b+6]=1; arr[b+7]=y;
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,arr);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,stride/4);
    gl.drawArrays(gl.TRIANGLE_STRIP,stride/4,stride/4);
  };
}

// One effect. The pupil opens as the hero scrolls away. p is 0 at the top and 1
// when the hero has left the screen, the slit is fully open by the time the
// centre of the eye reaches the top edge.
function aperture(p) {
  const x = Math.min(1,Math.max(0,p/.5));
  return 1-(1-x)**2.4;
}
const centre = {x:0,y:0};

function focusEye() {
  const hero = document.querySelector('header');
  const canvas = hero.querySelector('canvas');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const source = new Image();
  let w=0,h=0,top=0,last=0,raf=0,open=-1,draw,fresh=true,drawn=0,shown=-1,visible=true;
  function schedule() {
    if (draw && visible && !raf && !document.hidden) raf=requestAnimationFrame(frame);
  }
  function resize() {
    w=canvas.clientWidth; h=hero.offsetHeight; top=hero.offsetTop;
    // About one million pixels at most, the soft fibres upscale without a visible change.
    const ch=canvas.clientHeight;
    const density=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1000000/(w*ch)));
    const bw=Math.round(w*density), bh=Math.round(ch*density);
    if (canvas.width!==bw) canvas.width=bw;
    if (canvas.height!==bh) canvas.height=bh;
    fresh=true;
    schedule();
  }
  function frame(now) {
    raf=0;
    const dt=last && now-last<200 ? now-last : 16;
    last=now;
    const p=Math.min(1,Math.max(0,(scrollY-top)/Math.max(1,h)));
    const dest=motion.matches ? aperture(0) : aperture(p);
    // Wheel steps glide open, a 0.1 s time constant toward the scroll position.
    if (open<0 || motion.matches) open=dest;
    else open+=(dest-open)*(1-Math.exp(-dt/100));
    const busy=Math.abs(dest-open)>.0005;
    if (!busy) open=dest;
    if (fresh || (busy ? now-drawn>=30 : open!==shown)) {
      fresh=false; drawn=now; shown=open;
      draw(open,centre,0,w);
    }
    if (busy) schedule();
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault(); draw=null; cancelAnimationFrame(raf); raf=0;
  });
  canvas.addEventListener('webglcontextrestored',()=>{draw=mesh(canvas,source);resize()});
  addEventListener('scroll',schedule,{passive:true});
  motion.addEventListener('change',()=>{fresh=true;schedule()});
  document.addEventListener('visibilitychange',()=>{fresh=true;schedule()});
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(e=>{visible=e[e.length-1].isIntersecting;if(visible){fresh=true;schedule()}}).observe(hero);
  source.onload=()=>source.decode().catch(()=>{}).then(()=>{draw=mesh(canvas,source);if(draw) resize()});
  source.src='iris.webp';
}
if (typeof document!=='undefined') focusEye();
