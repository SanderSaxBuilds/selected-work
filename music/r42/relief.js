/* Each fold runs from one audio bin to the next. Radius follows smoothed RMS,
   the lip follows peak level and the four inks come from the same cover. */
(() => {
  const data = JSON.parse(document.getElementById('press').textContent);
  const TAU = 2 * Math.PI;
  const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
  const rgb = c => 'rgb('+c.map(x=>Math.round(x)).join(',')+')';
  const charcoal = [13,11,11];

  function draw(canvas,record,side) {
    const [palette,twist,offset,rms,peak,style] = record;
    const [low,mid,hi,foil] = palette;
    const n = rms.length;
    const ratio = Math.min(2.5, Math.max(side ? 2 : 1.6, devicePixelRatio || 1));
    const w = canvas.width = Math.round(canvas.clientWidth*ratio);
    const h = canvas.height = Math.round(canvas.clientHeight*ratio);
    if(!w || !h) return;
    const ctx = canvas.getContext('2d');
    const phone = side && innerWidth<=560;
    const ox = side ? -w*.32 : w*.5, oy = side ? h*(phone?-.56:side===1?.83:.17) : h*.5;
    const sx = side ? w*1.316 : w*.498;
    const sy = side ? phone ? h*1.54 : Math.max(w*1.35,h*1.23) : h*.498;
    const wrap = i => (i+n)%n;
    const sample = (i,r) => {
      let sum=0;
      for(let j=-r;j<=r;j++) sum+=rms[wrap(i+j)];
      return sum/(r*2+1)/255;
    };
    const env = rms.map((v,i) => sample(i,4)*.67+sample(i,1)*.22+v/255*.11);
    const min = Math.min(...env), max = Math.max(...env);
    const vertices = env.map((v,i) => {
      const a = i*TAU/n+offset;
      const power=(v-min)/(max-min || 1);
      const r = .76+.21*power+.03*(peak[i]/255);
      return { a,r,power,tip:peak[i]/255 };
    });
    // Nested impressions, progressively rotated and scaled. The quiet
    // passages cut into the outline, the loudest ones carry the most light.
    if(['sun','tier','tide','bend','grain'].includes(style)){
      const [layers,spin,depth,weight] = {
        sun:[20,.22,.57,.15], tier:[9,-.42,1,.75], tide:[33,1.18,1.2,.42],
        bend:[11,-.62,1.38,.8], grain:[48,-.24,1.34,.25]
      }[style];
      const range=side?.94:.32;
      const count=side?Math.round(layers*(phone?.46:1.04)):layers;
      const grain=style==='grain', sun=style==='sun',bend=style==='bend';
      for(let j=0;j<=count;j++){
        const u=j/count, scale=1-range*u;
        const theta=offset+spin*u;
        const lip=vertices.map(({a,r,tip,power})=>{
          const t=a+theta;
          const rad=scale*(1-(1-r)*depth);
          return [ox+sx*rad*Math.cos(t),oy+sy*rad*Math.sin(t)];
        });
        const v=vertices[Math.floor(j*n/(count+1))];
        const power=.5*v.power+.5*v.tip;
        const light=.5+.5*Math.cos(u*4.4+offset);
        const brightness=power*.3+light*.34+.26;
        const start=mix(low,mid,brightness);
        const dx=Math.cos(theta+1.1)*sx, dy=Math.sin(theta+1.1)*sy;
        const g=ctx.createLinearGradient(ox-dx,oy-dy,ox+dx,oy+dy);
        g.addColorStop(0, rgb(mix(start,hi,.3+.3*light)));
        g.addColorStop(.19, rgb(mix(low,mid,.4*brightness)));
        g.addColorStop(.43, rgb(mix(mid,hi,brightness*.62)));
        g.addColorStop(.64, rgb(mix(low,mid,.3)));
        g.addColorStop(.88, rgb(mix(start,hi,brightness*.73)));
        g.addColorStop(1,rgb(mix(start,foil,brightness*.8)));
        ctx.beginPath();
        ctx.moveTo((lip[0][0]+lip[n-1][0])/2,(lip[0][1]+lip[n-1][1])/2);
        for(let k=0;k<n;k++){
          const p=lip[k],q=lip[wrap(k+1)];
          ctx.quadraticCurveTo(...p,(p[0]+q[0])/2,(p[1]+q[1])/2);
        }
        ctx.closePath();
        ctx.fillStyle=g;
        if(!grain)ctx.fill();
        if(j>0&&!grain){
          ctx.strokeStyle=rgb(mix(charcoal,low,brightness));
          ctx.lineWidth=Math.max(.7,Math.min(sx,sy)*range/count*weight);
          ctx.stroke();
        }
        ctx.strokeStyle=grain?g:rgb(mix(hi,foil,light*.67));
        ctx.lineWidth=grain ? Math.max(.7,Math.min(sx,sy)*range/count*power) :
          (sun ? .72 : bend && j%3===0 ? 2.2 : .9)*ratio;
        ctx.globalAlpha=grain?1:.4+.55*power;
        ctx.stroke();
        ctx.globalAlpha=1;
      }
      return;
    }
    function pt(i,t,delta=0){
      const {a,r}=vertices[wrap(i)];
      const angle=a + twist*(1-t) + delta;
      const f=r*t;
      return [ox+Math.cos(angle)*sx*f,oy+Math.sin(angle)*sy*f];
    }
    const begin=side?.09:.62;
    function edge(i,reverse,delta=0){
      const pos=t=>pt(i,begin+(1-begin)*t,delta);
      if(!reverse){
        ctx.lineTo(...pos(0));
        ctx.bezierCurveTo(...pos(.333),...pos(.666),...pos(1));
      }else{
        ctx.lineTo(...pos(1));
        ctx.bezierCurveTo(...pos(.666),...pos(.333),...pos(0));
      }
    }
    for(let i=0;i<n;i++){
      const {a,r,power,tip}=vertices[i];
      if(side && Math.cos(a+twist*.34)<-.25) continue;
      const p=pt(i,1),q=pt(i+1,1);
      const tilt=(vertices[wrap(i+1)].r-r)*n/TAU;
      const incidence=.5+.5*Math.cos(a*2+offset*.5-1.4);
      const reflect=Math.max(0,Math.cos(a*3-.8+offset*.3))**5;
      const shine=Math.max(.08,Math.min(1,.21+.36*incidence+.38*reflect+.14*tip-.24*Math.tanh(tilt)));
      const dark=mix(charcoal,low,.28+incidence*.7);
      const body=mix(low,mid,shine);
      const lip=mix(mid,hi,shine**2);
      const edgeInk=mix(hi,foil,shine);
      const g=ctx.createLinearGradient(...pt(i,begin),...p);
      g.addColorStop(0,rgb(mix(dark,mid,.22)));
      g.addColorStop(.37,rgb(mix(body,hi,reflect*.34)));
      g.addColorStop(.63,rgb(mix(body,dark,.62)));
      g.addColorStop(.85,rgb(mix(body,lip,power*.48)));
      g.addColorStop(.96,rgb(mix(body,lip,shine)));
      g.addColorStop(1,rgb(mix(lip,edgeInk,shine)));
      ctx.fillStyle=g;
      ctx.beginPath();
      edge(i,false,-.38/Math.max(sx,sy));
      edge(i+1,true,.38/Math.max(sx,sy));
      ctx.closePath();
      ctx.fill();
      // A dark facet and a fine return edge give the folds their relief.
      const width=style==='cliff'?.9:style==='iris'?.65:style==='scale'?.72:.55;
      ctx.beginPath();
      edge(i,false);
      ctx.lineTo(p[0]+(q[0]-p[0])*width,p[1]+(q[1]-p[1])*width);
      const u=pt(i,begin),v=pt(i+1,begin);
      const m=pt(i,.93,TAU/n*width);
      if(style==='cliff')ctx.lineTo(...v);
      else if(style==='scale'){
        ctx.lineTo(...pt(i+1,.96));
        ctx.lineTo(...pt(i,.91));
        ctx.lineTo(...pt(i+1,.87));
        ctx.lineTo(...pt(i,.82));
        ctx.lineTo(...v);
      }else{
        ctx.bezierCurveTo(...m,...pt(i,.76,TAU/n*width*.42),...u);
      }
      ctx.closePath();
      const face=ctx.createLinearGradient(...pt(i,begin),...p);
      face.addColorStop(0,rgb(mix(low,mid,reflect)));
      face.addColorStop(.65,rgb(mix(body,dark,power)));
      face.addColorStop(.85,rgb(mix(dark,body,.14)));
      face.addColorStop(1,rgb(mix(low,mid,shine*.62)));
      ctx.fillStyle=face;
      ctx.fill();
      ctx.beginPath();
      edge(i+1,false);
      ctx.lineWidth=Math.max(.55,Math.min(sx,sy)*TAU/n*.041);
      ctx.strokeStyle=rgb(mix(body,edgeInk,shine*.68));
      ctx.stroke();
    }
  }

  const cover = document.querySelector('.relief');
  if(cover){
    const update=()=>draw(cover,data,0);
    update();
    let dim=cover.clientWidth;
    new ResizeObserver(()=>{
      if(dim!==cover.clientWidth){ dim=cover.clientWidth;update(); }
    }).observe(cover);
    return;
  }
  const flanks = [...document.querySelectorAll('.flank')];
  const initial = ['holdat','red-sun-bushehir'];
  let current='', size='';
  const render=()=>{
    flanks.forEach((panel,i)=>{
      const [base,layer]=panel.children;
      draw(base,data[initial[i]],i+1);
      if(current)draw(layer,data[current],i+1);
    });
  };
  const select=key=>{
    if(key===current)return;
    current=key;
    flanks.forEach((panel,i)=>{
      const layer=panel.lastElementChild;
      if(key)draw(layer,data[key],i+1);
      layer.style.opacity=key?1:0;
      panel.firstElementChild.style.opacity=key?0:1;
    });
  };
  const update=()=>{
    const box=flanks[0].getBoundingClientRect();
    const next=[box.width,box.height,devicePixelRatio].join('/');
    if(next!==size){size=next;render()}
  };
  update();
  new ResizeObserver(update).observe(flanks[0]);
  document.querySelectorAll('.group a[data-s]').forEach(a=>{
    a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')select(a.dataset.s)});
    a.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')select('')});
    a.addEventListener('focus',()=>select(a.dataset.s));
    a.addEventListener('blur',()=>select(''));
  });
  const albums=document.querySelector('.albums');
  albums.addEventListener('scrollend',()=>{
    if(innerWidth>=900)return;
    const entries=Array.from(albums.querySelectorAll('a[data-s]'));
    const nearest=entries.reduce((prev,next)=>{
      const visible=el=>{
        const r=el.getBoundingClientRect();
        return Math.min(r.right,innerWidth)-Math.max(r.left,0);
      };
      return visible(next)>visible(prev)?next:prev;
    });
    select(nearest===entries[0]?'':nearest.dataset.s);
  });
})();
