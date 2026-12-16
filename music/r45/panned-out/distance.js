/* The base hatching is printed once during the build. The long accent marks are
   baked into two tiled world-space layers (the road square and the wide coast), so a
   frame only composites the tiles in view, strokes the batch that is still fading in,
   and draws the moving nib. Ink coverage stays reversible in either direction. */
function panorama(canvas, still, [photo,underpass,coast], buffer, small) {
  const ctx = canvas.getContext('2d',{alpha:false})
  const ground = '#0e0e0c'
  const limit = n => Math.max(0,Math.min(1,n))
  const ease = (a,b,n) => { n=limit((n-a)/(b-a)); return n*n*(3-2*n) }
  const BATCH=300
  // World rectangles of the two printed plates.
  const ROAD={x:0,y:0,w:1000,h:1000}, COAST={x:-2270,y:-1770,w:5540,h:3980}
  // A plate is cut into tiles, so baking a finished batch only touches (and copies)
  // the few tiles its marks cross, and a frame composites only the tiles in view.
  // Tiles raster on the CPU, which strokes thin marks far cheaper than a GPU target.
  const TILE=512, M=3
  function plate(rect,img,px,lines,width) {
    const W=Math.round(rect.w*px), H=Math.round(rect.h*px)
    const nx=Math.ceil(W/TILE), ny=Math.ceil(H/TILE)
    const tiles=[]
    for(let ty=0;ty<ny;ty++)for(let tx=0;tx<nx;tx++){
      const x0=tx*TILE, y0=ty*TILE, tw=Math.min(TILE,W-x0), th=Math.min(TILE,H-y0)
      const surface=buffer(tw+2*M,th+2*M)
      tiles.push({x0,y0,tw,th,surface,c:surface.getContext('2d',{alpha:false,willReadFrequently:true}),
        l:tx>0,r:tx<nx-1,t:ty>0,b:ty<ny-1})
    }
    const k2=img.width/W
    const pad=width*px/2+M+1
    const steps=[]
    for(let start=0;start<lines.length;start+=BATCH){
      // Marks of one batch, grouped by the tiles they cross.
      const batch=new Map()
      for(let i=start;i<Math.min(lines.length,start+BATCH);i+=10){
        const pts=lines[i], path=new Path2D()
        let a=1e9,b=1e9,c=-1e9,d=-1e9
        path.moveTo(pts[2]/2,pts[3]/2)
        for(let j=2;j<pts.length;j+=2){
          const X=(pts[j]/2-rect.x)*px, Y=(pts[j+1]/2-rect.y)*px
          if(j>2)path.lineTo(pts[j]/2,pts[j+1]/2)
          a=Math.min(a,X);b=Math.min(b,Y);c=Math.max(c,X);d=Math.max(d,Y)
        }
        const mark=[chalk[pts[0]>6?8:pts[0]>3?5:2],path]
        const tx0=Math.max(0,Math.floor((a-pad)/TILE)), tx1=Math.min(nx-1,Math.floor((c+pad)/TILE))
        const ty0=Math.max(0,Math.floor((b-pad)/TILE)), ty1=Math.min(ny-1,Math.floor((d+pad)/TILE))
        for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
          const n=ty*nx+tx
          if(!batch.has(n))batch.set(n,[])
          batch.get(n).push(mark)
        }
      }
      steps.push(batch)
    }
    const alphaOf=(i,progress)=>limit((progress*lines.length-i*BATCH)/Math.min(BATCH,lines.length-i*BATCH))
    function stroke(g,marks){
      g.lineCap=g.lineJoin='round'
      g.lineWidth=width
      for(const [color,path] of marks){
        g.strokeStyle=color
        g.stroke(path)
      }
    }
    let done=-1
    function reset(){
      for(const t of tiles){
        t.c.setTransform(1,0,0,1,0,0)
        t.c.fillStyle=ground
        t.c.fillRect(0,0,t.surface.width,t.surface.height)
        t.c.drawImage(img,(t.x0-M)*k2,(t.y0-M)*k2,(t.tw+2*M)*k2,(t.th+2*M)*k2,0,0,t.tw+2*M,t.th+2*M)
      }
      done=0
    }
    // Bake every batch that is fully inked. Going backwards, the plate is reprinted
    // only every few batches (and once more when the scroll settles), so scrolling up stays smooth.
    function bake(progress,exact){
      let k=0
      while(k<steps.length && alphaOf(k,progress)>=1)k++
      if(done<0 || k<done-(exact?0:2)) reset()
      if(k>done){
        for(let i=done;i<k;i++)for(const [n,marks] of steps[i]){
          const t=tiles[n]
          t.c.setTransform(px,0,0,px,M-t.x0-rect.x*px,M-t.y0-rect.y*px)
          stroke(t.c,marks)
        }
        done=k
      }
      return k
    }
    const all=batch=>{const out=[];for(const marks of batch.values())for(const m of marks)if(!out.includes(m))out.push(m);return out}
    const live=steps.map(()=>null)
    return {
      // Composite the tiles in view in the current world transform, then the batch still fading in.
      draw(progress,exact,view){
        bake(progress,exact)
        const u=1/px
        for(const t of tiles){
          const wx=rect.x+t.x0*u, wy=rect.y+t.y0*u
          if(wx>view[2]||wy>view[3]||wx+t.tw*u<view[0]||wy+t.th*u<view[1])continue
          // Inner edges overlap their neighbour by one plate pixel so no seam shows.
          const l=t.l?1:0, r=t.r?1:0, tp=t.t?1:0, b=t.b?1:0
          ctx.drawImage(t.surface,M-l,M-tp,t.tw+l+r,t.th+tp+b,wx-l*u,wy-tp*u,(t.tw+l+r)*u,(t.th+tp+b)*u)
        }
        for(let i=Math.max(0,done);i<steps.length;i++){
          const a=alphaOf(i,progress)
          if(a<=0)break
          ctx.globalAlpha=a
          stroke(ctx,live[i]||(live[i]=all(steps[i])))
        }
        ctx.globalAlpha=1
      },
      stale(progress){
        let k=0
        while(k<steps.length && alphaOf(k,progress)>=1)k++
        return k!==done
      }
    }
  }
  const roadPlate=plate(ROAD,underpass,small?1.6:2.048,road,1.12)
  const coastPlate=plate(COAST,coast,small?.4:.5,horizon,1.86)
  const nib = (paths,progress,count) => {
    const index = Math.min(paths.length-1,Math.floor(paths.length*progress))
    const start=Math.max(0,index-count)
    ctx.lineCap=ctx.lineJoin='round'
    for(let i=start;i<=index;i++){
      const pts=paths[i]
      ctx.strokeStyle=chalk[pts[0]<7 ? Math.min(6,pts[0]+2) : pts[0]===7 ? 8 : pts[0]]
      ctx.lineWidth=pts[1]*1.08
      ctx.globalAlpha=(1-(index-i)/count)*.79*(1-ease(.96,1,progress))
      ctx.beginPath()
      ctx.moveTo(pts[2]*.5,pts[3]*.5)
      const end = 4+(pts.length-4)*limit((index-i+progress*paths.length-index)/6)
      for(let j=4;j<end;j+=2) ctx.lineTo(pts[j]*.5,pts[j+1]*.5)
      ctx.stroke()
    }
    ctx.globalAlpha=1
  }
  let f=0,g=0,coastShown=false
  const draw=(w,h,p,t,dpr,exact) => {
    if(still)p=1
    const mobile=w/h<.97
    const cw=mobile?360:685
    const end=mobile ? 2020 : Math.min(4700,2740*w/h)
    const travel=p*(1.13-.13*p)
    const scale=w/((cw*Math.pow(end/cw,travel)))
    const x=574-74*ease(0,.82,p)
    const y=259+241*ease(.12,.95,p)
    const center=h*((mobile?.494:.52)-.014*travel)
    f=still?1:.32*ease(0,2.7,t)+.68*ease(0,.68,p)
    g=still?1:ease(.06,.965,p)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    ctx.fillStyle=ground
    ctx.fillRect(0,0,w,h)
    ctx.translate(w/2,center)
    ctx.scale(scale,scale)
    ctx.translate(-x,-y)
    const view=[x-w*.5/scale,y-center/scale,x+w*.5/scale,y+(h-center)/scale]
    coastShown=view[0]<0 || view[2]>1000 || view[1]<0 || view[3]>1000
    if(coastShown){
      coastPlate.draw(g,exact,view)
      if (!still && g<1) nib(horizon,g,92)
    }
    roadPlate.draw(f,exact,view)
    if(!still && f<1) nib(road,f,105)
    const real=ease(.64,.98,p)
    if(real>0 && photo.width){
      ctx.globalAlpha=real*.94
      ctx.drawImage(photo,0,0,1000,1000)
      ctx.globalAlpha=1
    }
  }
  // True while a plate still holds more ink than the current progress (after a scroll back).
  draw.stale=()=>roadPlate.stale(f)||(coastShown&&coastPlate.stale(g))
  return draw
}
