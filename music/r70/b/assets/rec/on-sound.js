(()=>{
const cv=document.querySelector('.rows'),obj=document.querySelector('.obj');
/* Rows of seats round the cover, each row bigger than the one before it, so near seats are near. A light leaves the stage,
   passes row after row and gets longer on its way, the next one is already behind it */
flat(cv,{obj,tex:{seats:cv.dataset.seats},from:3,
 vars:(t,W,H,o)=>{const d=W>760;return {mid:[o[0]+o[2]/2,o[1]+o[3]/2],r0:o[2]*(d?.735:.745),gr:d?1.215:1.2,n:d?33:31,lo:d?-.12:.42,hi:d?2.93:2.722}},
 frag:`
vec4 at(vec2 p){
 vec2 q=p-mid;float r=length(q),lg=log(gr);float k0=floor(log(r/r0)/lg);
 vec4 best=vec4(0);
 for(float i=1.;i>=-1.;i--){float k=k0+i;if(k<0.)continue;
  float rc=r0*pow(gr,k+.5),dt=6.2831853/n,sh=mod(k,2.)*.5;                    // every second row stands half a seat aside
  float a=atan(q.y,q.x);if(a<-1.6)a+=6.2831853;float j=floor(a/dt-sh);
  for(float m=-1.;m<=1.;m++){float jj=j+m,ac=(jj+.5+sh)*dt;if(ac<lo||ac>hi)continue;
   vec2 c=rc*vec2(cos(ac),sin(ac)),up=-vec2(cos(ac),sin(ac)),rt=vec2(-up.y,up.x);
   float w=rc*dt*.95;vec2 z=vec2(dot(q-c,rt),-dot(q-c,up))/w+.5;
   if(z.x<0.||z.x>=1.||z.y<0.||z.y>=1.)continue;
   z=(floor(z*8.)+.5)/8.;float s=floor(h1(vec2(jj,k)+3.)*8.);
   vec4 A=textureLod(seats,vec2((z.x+s)/8.,z.y*.5),3.),B=textureLod(seats,vec2((z.x+s)/8.,z.y*.5+.5),3.);
   if(A.a<.5)continue;
   // the light comes over a seat pixel by pixel, from the stage side up, and goes the same way
   float f=fract(t/5.2-(k+.3*h1(vec2(jj,k))+.8*(1.-z.y)+.35*h1(z*8.+jj*9.+k))/6.5);
   float on=smoothstep(0.,.025,f)*(1.-smoothstep(.27,.32,f));
   vec3 C=mix(A.rgb/A.a,B.rgb/B.a,on);
   best=vec4(C,1);return best;}
 }
 return best;}`});
})();
