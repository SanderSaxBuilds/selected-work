/* One persistent frame buffer. Sample the two nearest exposures and retain the
   exact old-frame weight on the display, regardless of the refresh rate. */
function vision(canvas, still, frames, buffer) {
  const ctx=canvas.getContext('2d',{alpha:false})
  let last=-1, oldP=0, eye
  function eyelid(){
    const shade=buffer(768,384)
    const c=shade.getContext('2d')
    // A broken oblique lash line, soft at the centre, heavy at the temples.
    for(let x=0;x<768;x++) {
      const u=x/384-1
      const e=185+155*u*u+18*u+4*Math.cos(u*14)+1.36*Math.sin(1.4*x)
      const ink=c.createLinearGradient(0,e-97,0,e+46)
      ink.addColorStop(0,'#050506')
      ink.addColorStop(.59,'rgba(5,5,6,.9)')
      ink.addColorStop(.79,'rgba(5,5,6,.35)')
      ink.addColorStop(1,'rgba(5,5,6,0)')
      c.fillStyle=ink
      c.fillRect(x,0,1,384)
    }
    return shade
  }
  return (w,h,p,t,dpr) => {
    const clear=still||p>=.985
    const q=clear ? 0 : p
    const dt=Math.min(.1,Math.max(.001,t-last))
    const breath=clear ? 0 : Math.sin(1.25*t+q*3)
    const intensity=clear?0:Math.min(1,.151+.695*q+(.054+.092*q)*breath+.033*Math.cos(.68*t))
    const i=intensity*(frames.length-1)
    const lo=Math.floor(i)
    const fraction=i-lo
    const memory=clear||oldP>=.985||last<0||t-last>.32 ? 0 : Math.exp(-dt/(.044+.185*q))
    const fresh=1-memory
    const phone=w/h<.88
    const side=Math.max(w*1.06,h*(phone?1.08:1.11))*(1+.17*intensity+.019*breath)
    const cx=phone?.474:.498
    const cy=phone?.503:.494
    ctx.setTransform(dpr,0,0,dpr,0,0)
    if(!memory){
      ctx.fillStyle='#050506'
      ctx.fillRect(0,0,w,h)
    }
    ctx.translate(w*.5,h*.48)
    ctx.rotate(clear?0:.008*breath+.04*q*Math.sin(t*.69))
    const exposure=(img,alpha) => {
      ctx.globalAlpha=alpha
      ctx.drawImage(img,-cx*side,-cy*side,side,side)
    }
    const high=fresh*fraction
    exposure(frames[lo],(fresh-high)/(1-high))
    if(high>0) exposure(frames[lo+1],high)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    if(!eye) eye=eyelid()
    const lidHeight=.54*h
    const level=clear?.055:.076+.301*q**1.58+.028*breath
    const edge=h*level-lidHeight*.50
    function close(y) {
      ctx.fillStyle='#050506'
      if(y>0) ctx.fillRect(0,0,w,y+1)
      ctx.drawImage(eye,0,y,w,lidHeight)
    }
    ctx.globalAlpha=1
    close(edge)
    ctx.translate(w,h)
    ctx.scale(-1,-1)
    close(edge+h*(clear?.032:.05-.035*q))
    ctx.setTransform(dpr,0,0,dpr,0,0)
    oldP=p
    last=t
  }
}

