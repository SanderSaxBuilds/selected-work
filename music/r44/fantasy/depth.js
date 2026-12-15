/* A multiplane portrait. All offsets, including the last fraction of a turn,
   vanish at registration. Depth and tilt come from the same scroll position. */
function portrait(canvas, motionOff) {
  const ctx = canvas.getContext('2d', {alpha:false})
  const layers = inks.map(([color, d], i) => ({
    color, shape: new Path2D(d), depth: i < 11 ? (i - 5)/5 : 1.12 + (i-11)*.054
  }))
  const ease = (a,b,t) => {
    t = Math.min(1,Math.max(0,(t-a)/(b-a)))
    return t*t*(3-2*t)
  }
  return (w,h,p,t,dpr) => {
    if (motionOff) p = 1
    const phone = w/h < .86
    const near = ease(0,.43,p)
    const home = ease(.47,1,p)
    const open = ease(.01,.32,p)*(1-ease(.55,1,p))
    const cross = Math.sin(Math.PI*p)
    const excursion = ease(.24,.56,p)*(1-ease(.56,.85,p))
    const size = Math.min(w*.85, h*.945)
    const full = Math.max(w*(phone?1.62:1.19),h*(phone?1.19:1.8))
    const side = full*(1-home) + size*home
    const ax = (.449 - .155*excursion)*(1-home)+.5*home
    const ay = (.394 + .025*near)*(1-home)+.5*home
    ctx.setTransform(dpr,0,0,dpr,0,0)
    ctx.fillStyle = inks[1][0]
    ctx.fillRect(0,0,w,h)
    for(let i=0;i<layers.length;i++){
      const {shape,color,depth:z} = layers[i]
      // The eye planes overtake the camera. The far inks recede in sequence.
      const push = Math.max(-.88,Math.min(.972,z*(.51*open+.20*excursion)))
      const zoom = (1-.51*open)/(1-push)
      const phase = z*1.23 + p*4.5 + .12*Math.sin(t*.83)
      const yaw = open*(.77*Math.sin(phase*.87)+z*.42)
      const theta = open*(z*.22 + Math.sin(phase)*.23) + cross*.035
      const tilt = Math.sin(yaw)*.23*open
      const k = side*zoom/span
      const dx = (z*(.36-.86*near)+.115*Math.cos(phase*1.8))*side*open*zoom
      const dy = (.23*Math.sin(phase*1.86)+.12*z)*side*open*zoom
      ctx.setTransform(dpr,0,0,dpr,0,0)
      ctx.translate(w*.5+dx,h*(.51-.01*home)+dy)
      ctx.rotate(theta)
      ctx.transform(Math.cos(yaw)*k,tilt*k,-.16*tilt*k,k,0,0)
      ctx.translate(-ax*span,-ay*span)
      ctx.fillStyle = color
      ctx.fill(shape, 'evenodd')
    }
  }
}

