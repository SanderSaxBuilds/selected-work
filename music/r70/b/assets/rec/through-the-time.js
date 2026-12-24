(()=>{
const cv=document.querySelector('.fall'),obj=document.querySelector('.obj');
/* Seven moments of one fall. A new one leaves from exactly behind the shape, the oldest one is so far down that nothing
   of it is left. Beside every body goes a second one, only a line, and it moves away from the first */
blocks(cv,{chroma:0,from:3,tex:cv.dataset.tex,obj,
 geo:(t,W,H,o)=>{const a=W>760?.8:.34,y0=o[1],L=o[2]*(W>760?3.1:4.6);return {x0:o[0]-o[2]*.5,y0,w0:o[2]*1.85,x1:o[0]-o[2]*.5-a*L,y1:y0+L,w1:o[2]*2.1}},
 levels:W=>W>760?[-1,0,48,144,272,416,640,896]:[-1,-1,0,112,224,352,512,768],
 tone:`vec3 tone(vec3 m){float a=1.-m.b;return a<.1?vec3(1):a<.22?vec3(1.,.83,.77):a<.4?vec3(.98,.62,.53):a<.62?vec3(.96,.40,.29):a<.84?vec3(.93,.22,.11):vec3(.86,.11,.04);}`,
 scene:`
 vec3 c=vec3(1);float a=(A.x-B.x)/(B.y-A.y);vec2 q=(px-obj.xy)/obj.z;float asp=obj.w/obj.z;vec2 m0=vec2(.5,asp*.5);
 const float N=6.;float h=fract(t/11.);
 for(float i=N-1.;i>=0.;i--){
  float p=(i+h)/N,d=p*p*2.1+p*1.25,k=1.-p*p*.8;
  vec2 z=q-vec2(-a*d,d)-m0,g=z-vec2(.62*p+.5*p*p,-.52*p);
  float r=-p*2.1,s=sin(r),e=cos(r);z=mat2(e,-s,s,e)*z/vec2(1.+.1*p,1.+.35*p)+m0;
  r=p*1.5;s=sin(r);e=cos(r);g=mat2(e,-s,s,e)*g+m0;                    // the second one turns the other way and gets away
  if(g.x>0.&&g.x<1.&&g.y>0.&&g.y<asp){float b=textureLod(pic,g/vec2(1.,asp),2.4).r;
   c=mix(c,vec3(.93,.2,.09),smoothstep(.10,.34,b)*smoothstep(.97,.66,b)*smoothstep(.02,.1,p)*smoothstep(.95,.6,p));}
  if(z.x>0.&&z.x<1.&&z.y>0.&&z.y<asp){vec3 m=texture(pic,z/vec2(1.,asp)).rgb;
   c=mix(c,mix(vec3(1),vec3(.97,.13,.05),k),m.r);c=mix(c,vec3(1.,.86,.78),m.g*k);}
 }
 return c;`});
})();
