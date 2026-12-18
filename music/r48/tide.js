// The print is laid out in units of canvas height. The horizon falls at 57/90.
// Refract it in two dimensions, leaving the type and controls untouched.
function makeTide() {
  const canvas = document.querySelector('#tide')
  const print = document.querySelector('#print')
  const gl = canvas.getContext('webgl2', {
    alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'low-power'
  })
  let loaded = false, artWidth = 2.48, ratio = 1, program, map, uniforms
  const vertex = '#version 300 es\n' + String.raw`
    out vec2 uv;
    void main(){
      vec2 p = vec2(gl_VertexID==1 ? 2. : 0., gl_VertexID==2 ? 2. : 0.);
      uv = vec2(p.x,1.-p.y);
      gl_Position = vec4(p*2.-1.,0.,1.);
    }
  `
  const fragment = '#version 300 es\n' + String.raw`
    precision highp float;
    in vec2 uv;
    out vec4 color;
    uniform sampler2D plate;
    uniform vec2 aspect;
    uniform float time;
    uniform vec3 ink;
    uniform vec3 light;
    uniform float phase;

    void main() {
      float x = (uv.x-.5)*aspect.x;
      float y = uv.y*.90-.57;
      float t = time+.14*phase;
      vec2 p = vec2(x,y);
      float d=length(vec2(x,y+.122));
      float beam = 0.;
      if (y>0.) {
        // Long, slow swells carry shorter broken highlights.
        float depth = smoothstep(0.,.095,y);
        float k = 30.*log(1.+y*7.);
        float flow = sin(k*1.65-1.17*t+sin(x*18.+t*.45));
        float swell = sin(23.*x+cos(t*.63)+k*2.8-t*.77);
        float glint = sin(61.*x+6.7*k-1.6*t+.8*flow);
        p.x += (.009*flow+.005*swell+.003*glint)*(.34+depth);
        p.y += (.0018*flow+.0011*swell+.00062*glint)*(.05+depth);
        beam = (.06*swell+.042*flow)*smoothstep(0.,.033,y);
      } else {
        // The etched edge stays in register. Two independent distortions run through the ink.
        float shore = smoothstep(.001,.14,-y);
        float field = sin(15.*x+sin(17.*y+t*.26)+.25*t);
        float curl = cos(16.*y+field+.21*t);
        float mask = smoothstep(.158,.31,d)*shore;
        float band = sin(38.*y+2.5*field+1.6*curl+.6*t);
        p.x += (.008*curl+.004*band+.009*sin(field+t*.3))*mask;
        p.y += (.005*field+.0025*band+.009*cos(curl+field+t*.19))*mask;
        float edge = 1.-smoothstep(.08,.165,d);
        p.x += (.0044*sin(.43*t)+x*.08*cos(.8*t))*edge;
        p.y += .0016*cos(t*.49)*edge;
        p.x += .0021*sin(124.*y+.88*t)*smoothstep(-.1,-.01,y);
        float rim = sin(92.*d-1.45*t+field);
        beam = .15*band*mask + .11*rim*(1.-smoothstep(.15,.27,d));
      }
      vec2 coord = vec2(p.x/aspect.y+.5,(p.y+.57)/.90);
      vec3 c = texture(plate,coord).rgb;
      float r = max(0.,c.r-c.g-.009);
      float yel = max(0.,c.g-c.b);
      vec3 outInk = c + r*(ink-vec3(1.,0.,0.)) + yel*(light-vec3(1.,1.,0.));
      outInk += beam*(r+.7*yel)*(.35*ink+.38*light);
      color=vec4(outInk,1.);
    }
  `
  function init(){
    function shader(type, source){
      const id=gl.createShader(type)
      gl.shaderSource(id,source)
      gl.compileShader(id)
      if(!gl.getShaderParameter(id,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(id))
      return id
    }
    program=gl.createProgram()
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex))
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment))
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    uniforms={}
    for (const id of ['time','aspect','ink','light','phase']) uniforms[id]=gl.getUniformLocation(program,id)
    map=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,map)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  }

  // Red ink, second ink and an accent used to mark the position on the scale.
  const inks={
    'red-sun-bushehir':[1,0,0, 1,1,0, '#ff5836'],
    'magic-worn-off':[.37,.21,.61, 1,.60,.18, '#ffad71'],
    'full-extension':[.32,.58,.27, 1,1,.06, '#cdda61'],
    'face':[.10,.54,.48, .67,1,.31, '#7ae4b4'],
    'holdat':[.52,.22,.64, 1,.75,.91, '#e397ff'],
    'through-the-time':[1,.04,.0, 1,.55,.36, '#ff7356'],
    'breadcrumbs':[.24,.38,.65, 1,.92,.42, '#a0cfff'],
    'on-sound':[.82,.06,.46, .74,.60,1, '#ff8cc3'],
    'fantasy':[.94,.36,.06, 1,.96,.65, '#ffb771'],
    'my-dose':[.21,.24,.92, .78,.92,1, '#9ebaff'],
    'panned-out':[.31,.14,.72, 1,.23,.03, '#ff9063']
  }
  let from=inks['red-sun-bushehir'].slice(0,6).concat(0)
  let to=from.slice()
  function tune(slug,index){
    const recipe=inks[slug]
    to=recipe.slice(0,6).concat(index*3.7%31)
    document.documentElement.style.setProperty('--accent',recipe[6])
    if(!gl) print.style.filter='hue-rotate('+(slug==='red-sun-bushehir'?0:index*27)+'deg)'
  }
  function resize(){
    if(!gl)return
    const rect=canvas.getBoundingClientRect(),scale=Math.min(2,window.devicePixelRatio||1,2160/rect.width)
    canvas.width=Math.round(rect.width*scale)
    canvas.height=Math.round(rect.height*scale)
    ratio=Math.min(artWidth-.02,.90*rect.width/rect.height)
    gl.viewport(0,0,canvas.width,canvas.height)
  }
  function upload(){
    if(!gl || !print.naturalWidth)return
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,print)
    gl.generateMipmap(gl.TEXTURE_2D)
    artWidth=.9*print.naturalWidth/print.naturalHeight
    resize()
    loaded=true
    document.dispatchEvent(new Event('printready'))
  }
  function paint(time,step){
    if(!loaded)return
    for(let i=0;i<7;i++)from[i]+=(to[i]-from[i])*step
    gl.uniform1f(uniforms.time,time*.001)
    gl.uniform1f(uniforms.phase,from[6])
    gl.uniform2f(uniforms.aspect,ratio,artWidth)
    gl.uniform3f(uniforms.ink,from[0],from[1],from[2])
    gl.uniform3f(uniforms.light,from[3],from[4],from[5])
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(canvas.style.visibility!=='visible')canvas.style.visibility='visible'
  }
  canvas.style.visibility='hidden'
  if(gl){
    init()
    print.addEventListener('load',upload)
    if(print.complete)upload()
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();loaded=false;canvas.style.visibility='hidden'})
    canvas.addEventListener('webglcontextrestored',()=>{init();upload()})
  }
  return {tune,resize,paint}
}
