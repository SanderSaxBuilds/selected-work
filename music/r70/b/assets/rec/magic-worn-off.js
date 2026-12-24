(()=>{
const cv=document.querySelector('.night'),obj=document.querySelector('.obj');
/* The page itself is the light. It comes off in pieces and falls into the night of the cover. Every piece has its own way to fall
   and gets one step darker five times on it, then it is night again. The night, the slope and the stone do not move */
lanes(cv,{tex:{night:cv.dataset.night},obj,from:0,
 u:(t,W,H,o,d)=>{const u=W/1440;return{s:o[2]/1240,fall:t+1.5*(1-Math.exp(-t/.7)),top:d?[860*u,1060*u,384*u,96*u]:[0,1,10,10],deep:d?500*u:440,H1:H}},
 px:`
const vec3 A[6]=vec3[6](vec3(.949,.961,.976),vec3(.851,.765,.663),vec3(.718,.604,.455),vec3(.588,.463,.302),vec3(.357,.231,.082),vec3(.212,.106,.043));
const vec3 B[6]=vec3[6](vec3(.949,.961,.976),vec3(.898,.863,.906),vec3(.663,.604,.702),vec3(.443,.384,.486),vec3(.325,.267,.357),vec3(.184,.141,.208));
float topAt(float x){return mix(top.z,top.w,clamp((x-top.x)/(top.y-top.x),0.,1.));}
vec4 px(vec2 p){
 if(p.y>=H1)return vec4(0);
 float g=40.*s;vec2 q=p-obj.xy+vec2(480.,892.)*s;                 // the grid lies on the cover, 40 px of it are one block
 vec2 G=vec2(g*2.);float lane=floor(q.x/G.x),v=g*(1.1+1.1*h2(vec2(lane,3.)))*fall,y=q.y-v+2000.*g,R=floor(y/G.y);
 vec2 l=vec2(fract(q.x/G.x),fract(y/G.y)),k=vec2(0),z=vec2(1);float e=h2(vec2(lane,R));
 if(e>.42){z=vec2(1.,.5);k.y=floor(l.y*2.)*.5;if(e>.66){z.x=.5;k.x=floor(l.x*2.)*.5;}}
 vec2 mid=(vec2(lane,R)+k+z*.5)*G;float my=mid.y+v-2000.*g+obj.y-892.*s,mx=mid.x+obj.x-480.*s;
 float dep=my-topAt(mx),id=h2(vec2(lane*2.+k.x*2.,R*2.+k.y*2.)+.5),w=h2(vec2(R*2.+k.y*2.,lane*2.+k.x*2.)+9.);
 float a=dep/(deep*(.17+1.03*pow(id,2.)));                          // how far on its way
 if(p.y<topAt(p.x)&&a<0.)return vec4(0);
 vec2 c=floor(q/g);c.x=min(49.,abs(mod(c.x+50.,100.)-50.));
 vec3 bg=texelFetch(night,ivec2(int(c.x),int(clamp(c.y,0.,49.))),0).rgb;
 a=max(0.,a*7.-1.);if(a>=6.)return vec4(bg,1.);                    // the first part of the way it is still the white of the page
 int i=int(a);bool gold=w<.52;vec3 n0=gold?A[i]:B[i],n1=i>4?bg:gold?A[i+1]:B[i+1],col=mix(n0,n1,smoothstep(.7,1.,a-float(i)));
 return vec4(max(col,bg),1.);}`});
})();
