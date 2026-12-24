(()=>{
const cv=document.querySelector('.stone'),obj=document.querySelector('.obj');
/* The sun goes through one of the cut stones in the crown, and the stone lies on the page as a great light: table, stars, kites and girdle,
   and in every one of them a bent view of the facets underneath. The outline holds still. The sun moves, so the views move and the colours change over */
flat(cv,{obj,from:3,
 vars:(t,W,H,o)=>{const d=W>760,u=d?W/1440:W/390;
  return {c:d?[(690+16*Math.sin(t/19))*u,710*u,560*u]:[176*u,395*u,262*u],lean:d?.52:.34,flatn:d?.66:.86,sun:t*.13,tilt:.5+.5*Math.sin(t*.11+.4)}},
 frag:`
const float PI=3.14159265;
const vec3 C[12]=vec3[12](vec3(.055,.06,.05),vec3(.17,.17,.11),vec3(.05,.24,.22),vec3(.10,.10,.78),vec3(.33,.31,.19),vec3(.08,.42,.38),vec3(.25,.49,.20),vec3(.72,.55,.30),vec3(.20,.62,.72),vec3(.90,.70,.26),vec3(.93,.80,.55),vec3(.99,.93,.74));
float side(vec2 p,vec2 a,vec2 b){return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);}
/* a brilliant from above. gives kind, place round the stone, direction it looks */
vec3 crown(vec2 q){
 float r=length(q),a=atan(q.y,q.x),k=floor(a/(PI/4.)+.5),b=a-k*PI/4.;vec2 f=r*vec2(cos(b),abs(sin(b)));
 vec2 T=vec2(.5,0),E=.5*cos(PI/8.)*vec2(cos(PI/8.),sin(PI/8.)),S=.74*vec2(cos(PI/8.),sin(PI/8.)),A=vec2(1,0),B=vec2(cos(PI/8.),sin(PI/8.));
 if(side(f,A,B)<0.)return vec3(-1);                                        // outside
 if(side(f,T,E)>0.)return vec3(0.,0.,0.);                                  // table
 float s=b<0.?-1.:1.;
 if(side(f,T,S)>0.)return vec3(1.,k+.5*s,(k+.5*s)*PI/4.);                  // star
 if(side(f,A,S)>0.)return vec3(2.,k,k*PI/4.);                              // kite
 return vec3(3.,k+.25*s,(k+.25*s)*PI/4.);}                                 // girdle
vec2 under(vec2 q){                                                        // the facets on the back of the stone
 float r=length(q),a=atan(q.y,q.x),k=floor(a/(PI/4.)+.5),b=a-k*PI/4.;vec2 f=r*vec2(cos(b),abs(sin(b)));
 vec2 M=.16*vec2(cos(PI/8.),sin(PI/8.));float s=b<0.?-1.:1.;
 return side(f,M,vec2(1,0))<0.?vec2(k,.35):vec2(k+.3*s,.8);}
vec4 at(vec2 p){
 vec2 d=p-c.xy;d.x+=lean*d.y;d.y/=flatn;vec2 q=d/c.z;vec3 f=crown(q);if(f.x<0.)return vec4(0);
 float z=f.x<.5?0.:f.x<1.5?.16:f.x<2.5?.3:.42;vec2 n=vec2(cos(f.z),sin(f.z))*z,l=vec2(cos(sun),sin(sun));
 float w=.35*sin(sun*.7+f.y*1.9);vec2 g=mat2(cos(w),sin(w),-sin(w),cos(w))*(q*(f.x<.5?1.15:1.5)-n*(2.1+.5*tilt)-l*(.10+.08*z));
 vec2 v=under(g);float az=v.x*PI/4.;
 float x=h1(vec2(v.x*4.+31.,f.y*4.+f.x*17.+v.y*9.)),b=.5+.5*dot(normalize(vec2(cos(az),sin(az))*v.y+n*1.6+.001),l);   // how it stands to the sun
 float s=b*.72+x*.42-.06;int i=int(clamp(floor(s*12.),0.,11.));
 return vec4(C[i],1);}`});
})();
