/* The base hatching is printed once during the build. Long accent marks and
   the moving nib stay live, with reversible ink coverage in either direction. */
function panorama(canvas, still, [photo,underpass,coast]) {
  const ctx = canvas.getContext('2d',{alpha:false})
  const ground = '#0e0e0c'
  const limit = n => Math.max(0,Math.min(1,n))
  const ease = (a,b,n) => { n=limit((n-a)/(b-a)); return n*n*(3-2*n) }
  function accents(lines) {
    const steps=[]
    for(let start=0;start<lines.length;start+=300){
      const batch=new Map()
      for(let i=start;i<Math.min(lines.length,start+300);i+=10){
        const pts=lines[i], color=pts[0]>6?8:pts[0]>3?5:2
        if(!batch.has(color))batch.set(color,new Path2D())
        const path=batch.get(color)
        path.moveTo(pts[2]/2,pts[3]/2)
        for(let j=4;j<pts.length;j+=2)path.lineTo(pts[j]/2,pts[j+1]/2)
      }
      steps.push(batch)
    }
    return progress=>{
      ctx.lineCap=ctx.lineJoin='round'
      ctx.lineWidth=lines===road?1.12:1.86
      for(let i=0;i<steps.length && i*300<progress*lines.length;i++){
        ctx.globalAlpha=limit((progress*lines.length-i*300)/Math.min(300,lines.length-i*300))
        for(const [color,path] of steps[i]){
          ctx.strokeStyle=chalk[color]
          ctx.stroke(path)
        }
      }
      ctx.globalAlpha=1
    }
  }
  const markRoad=accents(road),markSky=accents(horizon)
  const nib = (paths,progress,count,beat) => {
    const index = Math.min(paths.length-1,Math.floor(paths.length*progress))
    const start=Math.max(0,index-count)
    ctx.lineCap=ctx.lineJoin='round'
    for(let i=start;i<=index;i++){
      const pts=paths[i]
      ctx.strokeStyle=chalk[pts[0]<7 ? Math.min(6,pts[0]+2) : pts[0]===7 ? 8 : pts[0]]
      ctx.lineWidth=pts[1]*(1.08+beat*1.5)
      ctx.globalAlpha=(1-(index-i)/count)*(.79+.21*beat)*(1-ease(.96,1,progress))
      ctx.beginPath()
      ctx.moveTo(pts[2]*.5,pts[3]*.5)
      const end = 4+(pts.length-4)*limit((index-i+progress*paths.length-index)/6)
      for(let j=4;j<end;j+=2) ctx.lineTo(pts[j]*.5,pts[j+1]*.5)
      ctx.stroke()
    }
    ctx.globalAlpha=1
  }
  return (w,h,p,t,dpr,beat=0) => {
    if(still)p=1
    const mobile=w/h<.97
    const cw=mobile?360:685
    const end=mobile ? 2020 : Math.min(4700,2740*w/h)
    const travel=p*(1.13-.13*p)
    const scale=w/((cw*Math.pow(end/cw,travel)))
    const x=574-74*ease(0,.82,p)
    const y=259+241*ease(.12,.95,p)
    const center=h*((mobile?.494:.52)-.014*travel)
    const f=still?1:.32*ease(0,2.7,t)+.68*ease(0,.68,p)
    const g=still?1:ease(.06,.965,p)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    ctx.fillStyle=ground
    ctx.fillRect(0,0,w,h)
    ctx.translate(w/2,center)
    ctx.scale(scale,scale)
    ctx.translate(-x,-y)
    if(x-w*.5/scale<0 || x+w*.5/scale>1000 || y-center/scale<0 || y+(h-center)/scale>1000){
      ctx.drawImage(coast,-2270,-1770,5540,3980)
      markSky(g)
      if (!still && g<1) nib(horizon,g,92,beat)
    }
    ctx.drawImage(underpass,0,0,1000,1000)
    markRoad(f)
    if(!still && f<1) nib(road,f,105,beat)
    const real=ease(.64,.98,p)
    if(real>0 && photo.width){
      ctx.globalAlpha=real*.94
      ctx.drawImage(photo,0,0,1000,1000)
      ctx.globalAlpha=1
    }
    if (beat>0 && !still) {
      ctx.globalAlpha=beat*.76
      ctx.strokeStyle=chalk[9]
      ctx.lineWidth=1.2+beat*2.2
      ctx.beginPath()
      ctx.moveTo(639,267)
      ctx.bezierCurveTo(455,316,747,463,1000,681)
      ctx.bezierCurveTo(1322,915,2000,1490,3200,2700)
      ctx.stroke()
      ctx.globalAlpha=1
    }
  }
}

