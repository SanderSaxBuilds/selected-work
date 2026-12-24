(()=>{
const cv=document.querySelector('.floor'),obj=document.querySelector('.obj');
const wave=(t,T,p=0)=>.5-.5*Math.cos((t/T+p)*2*Math.PI);
/* Every point of the floor looks back along the sun to the wall. If it meets a window there, it is lit. The sun goes from
   side to side, so both lights slide over the floor together, and the hand reaches after them */
flat(cv,{obj,tex:{hand:cv.dataset.hand,ground:cv.dataset.floor},from:2,
 vars:(t,W,H,o)=>{const d=W>760,u=d?W/1440:W/390,y0=o[1]+o[3]*.932+(d?54:14)*u,vx=(d?900:60)*u,per=(d?.0068:.0062)/u,sy=(d?1.86:1.24)+.09*wave(t,45),
   side=t=>d?.03+.35*(1-wave(t,34,.06)):-.1-.46*wave(t,34,.06),sx=side(t),size=(d?740:370)*u,
   // the middle of the first light as it was a moment ago, that is where the palm wants to be
   h=y0-o[1]-o[3]*(d?.41:.31),dy=h/(sy-per*h),x=vx+(o[0]+o[2]*(d?.135:.15)-vx)*(1+per*dy)-side(t-2.4)*dy,go=wave(t,15,.2);
  return {y0,vx,per,sx,sy,k0:(d?6:4.5)*u,hp:d?[x-size*(.71-.08*go),y0+dy-size*(.25+.1*go),size]:[x-size*(.79-.06*go),y0+dy-size*(.22+.08*go),size]}},
 frag:`
bool in4(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d){vec2 e=b-a,f=c-b,g=d-c,h=a-d;return (p.x-a.x)*e.y-(p.y-a.y)*e.x<=0.&&(p.x-b.x)*f.y-(p.y-b.y)*f.x<=0.&&(p.x-c.x)*g.y-(p.y-c.y)*g.x<=0.&&(p.x-d.x)*h.y-(p.y-d.y)*h.x<=0.;}
bool lit(vec2 p){float dy=p.y-y0,q=1.+per*dy;vec2 w=vec2(vx+(p.x-vx)/q+sx*dy/q,y0-sy*dy/q);w=(w-obj.xy)/obj.zw;
 return in4(w,vec2(.027,.034),vec2(.238,.082),vec2(.219,.86),vec2(.012,.932))||in4(w,vec2(.702,.083),vec2(1.45,.0),vec2(1.45,1.09),vec2(.652,.872));}
const float K=.62;                                         // the pieces lean, like every light on this site
vec2 mid(vec2 p,float s){float dy=p.y-y0;vec2 c=floor(vec2((p.x+K*dy)/s,dy/s))+.5;return vec2(c.x*s-K*c.y*s,c.y*s+y0);}
float rubble(vec2 m,float s){return textureLod(ground,vec2(m.x/res.x*dpr*.97,(m.y-y0)/(res.y/dpr-y0)),log2(s/res.x*dpr*1024./1.2)).r;}
vec4 at(vec2 p){
 if(p.y<y0)return vec4(0);
 bool L=lit(p);float s=L?k0:k0*4.;                          // in the light the pieces are small, in the dark there is not much to tell
 vec2 m=mid(p,k0),hu=(m-hp.xy)/hp.z;vec4 h=vec4(0);
 float e=max(max((hu.y-.96)/.48,(.03-hu.x)/.45),0.);hu+=vec2(.45,-.48)*e;       // the arm goes on out of the picture
 if(hu.x<1.&&hu.y>0.)h=textureLod(hand,hu,log2(k0/hp.z*512.)-.4);
 float a=smoothstep(.36,.64,h.a);
 if(L){float f=rubble(mid(p,k0*2.),k0*2.);f=floor(f*7.+.5)/7.;
  vec3 day=f>.5?G:f>.36?vec3(.82,.845,.862):f>.22?vec3(.62,.655,.675):vec3(.42,.455,.475);
  float l=h.g/max(h.a,.01);vec3 hc=l>.075?vec3(.365,.065,.325):l>.058?vec3(.265,.045,.24):vec3(.16,.025,.15);
  return vec4(mix(day,hc,a),1);}
 float f=rubble(mid(p,s),s);vec3 dark=f>.55?vec3(.088,.092,.125):f>.42?vec3(.05,.052,.075):f>.3?vec3(.022,.022,.036):vec3(.006,.006,.014);
 return vec4(mix(dark,vec3(.105,.022,.095),a),1);}`});
})();
