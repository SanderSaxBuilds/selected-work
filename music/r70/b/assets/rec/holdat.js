(()=>{
const cv=document.querySelector('.wall'),obj=document.querySelector('.obj');
/* A wall of the cover's own bricks, and the gold stands on it. The sun comes past the gold from behind, so its shape lies on the wall,
   three times as big, and every brick it reaches is gold for as long as it lies there. The wall and the gold do not move */
const wave=(t,T,p=0)=>.5-.5*Math.cos((t/T+p)*2*Math.PI);
lanes(cv,{tex:{bricks:cv.dataset.bricks,gold:[obj.currentSrc||obj.src,'linear']},obj,from:0,
 u:(t,W,H,o,d)=>{const u=d?W/1440:W/390,a=wave(t,38,.05),k=1-Math.exp(-t/.9);
  return {c:d?12*u:8*u,H1:H,mx:o[0]+o[2]*.5,lamp:d?[(-190+760*a)*u,(-90-560*(1-k))*u,1100*u,900*u]:[(-250+330*a)*u,(-40-330*(1-k))*u,520*u,560*u]}},
 px:`
vec4 px(vec2 p){
 vec2 B=vec2(12.5,4.5)*c;float r=floor(p.y/B.y),sh=mod(r,2.)*.5+.18*h1(r+3.)-mx/B.x+.5,n=floor(p.x/B.x+sh);vec2 q=vec2((p.x/B.x+sh-n)*12.5,(p.y/B.y-r)*4.5);
 float rows=floor(H1/B.y),e=h2(vec2(n,r)+.5),f=h2(vec2(r,n)+7.),off=abs((n-sh+.5)*B.x-mx)/B.x;
 if(r>=rows||q.x>=12.||q.y>=4.)return vec4(0);                                   // the page is the mortar
 if(off>1.2+r*1.7+e*1.3)return vec4(0);if(r>rows-3.5&&f<.8-.34*(rows-1.-r))return vec4(0);     // steps down from the gold, and the wall is not finished
 vec2 m=vec2(n-sh+.5,r+.45)*B,l=(m-lamp.xy)/lamp.zw;l.x+=(l.y-.5)*.3;             // where this brick is in the light
 float v=l.x>0.&&l.x<1.&&l.y>0.&&l.y<1.?textureLod(gold,l,4.6).a:0.;
 vec2 i=floor(q);float on=step(.2+.24*(i.x+.5)/12.+.05*h2(i+n*9.+r),v);           // it fills cell by cell, from one end
 float k=floor((e<.1?.2+.26*f:.56+.439*f)*43.);                                   // which brick of the cover this one is
 ivec2 t0=ivec2(int(i.x),int(k)*4+int(i.y));
 return vec4(texelFetch(bricks,on>.5?t0+ivec2(12,0):t0,0).rgb,1.);}`});
})();
