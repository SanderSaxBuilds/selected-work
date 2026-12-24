(()=>{
const cv=document.querySelector('.suns'),obj=document.querySelector('.obj');
/* The wood throws its shade down the page, and through the leaves the sun falls on the lawn in small round suns. Every gap between leaves
   makes a picture of the sun, so when something passes in front of it, all of them turn to crescents together, and round again after that */
const wave=(t,T,p=0)=>.5-.5*Math.cos((t/T+p)*2*Math.PI),wide=innerWidth>760;
flat(cv,{obj,tex:{lawn:wide?cv.dataset.d:cv.dataset.p,wood:wide?cv.dataset.wd:cv.dataset.wp},from:0,
 vars:(t,W,H,o)=>{const d=W>760,u=d?W/1440:W/390,a=.9+.6*Math.sin(t/37),e=wave(t,22,.09);
  return {g:o[1]+o[3]*(d?.6034:.4596),far:(d?34:17)*u,cx:(d?830:190)*u,s:(d?.36:.44),cut:[Math.cos(a),Math.sin(a),2.02-1.6*e],go:t*.03,l0:d?.4838:.3685,big:d?1:0,u}},
 frag:`
float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453);}
/* how many suns lie on this point. The lawn goes away from us, so they come in rows, every row farther and smaller */
float suns(vec2 p,float k,float seed){float n=0.,S=s*k,r0=floor(log((p.y-g+far)/far)/S);
 for(int j=-1;j<2;j++){float R=r0+float(j),D=far*exp((R+.5)*S),U=(p.x-cx)/(D*s)/k+go+seed,c0=floor(U);
  for(int i=-1;i<2;i++){vec2 c=vec2(c0+float(i),R);float a=h2(c+seed),b=h2(c.yx+seed+3.7),z=h2(c*1.7+seed+9.1);
   vec2 m=c+.5+vec2(.7,.5)*(vec2(a,b)-.5);float d=far*exp(m.y*S),x=cx+(m.x-go-seed)*k*d*s,X=x*dpr/res.x,Y=m.y*S,
    way=abs(X-.5-(big>.5?.3*sin(Y*2.1+3.9):.3*sin(Y*1.75+2.2))),                    // the thick of them runs in a winding line, the rest lies about
    r=(.15+.36*z*z)*mix(.5,1.,smoothstep(.3,.05,way))*step(way*1.1+.06,z+.2);if(r<.06)continue;
   vec2 q=(p-vec2(x,g-far+d))/(r*k*s*d);q.y/=mix(.5,.8,clamp(m.y*S/3.,0.,1.));
   if(dot(q,q)<1.){vec2 f=q-cut.xy*cut.z;if(dot(f,f)>1.)n+=1.;}}}
 return n;}
vec4 at(vec2 p){
 if(p.y<g-far*.2)return vec4(0);
 vec2 w=(p-obj.xy)/obj.zw;if(w.y>1.||texture(wood,w).a<.5)return vec4(0);        // where the shade ends it is day anyway
 float n=suns(p,1.,0.)+suns(p,.62,21.);if(n<.5)return vec4(0);
 vec3 c=texture(lawn,vec2(w.x,(w.y-l0)/(1.-l0))).rgb;
 return vec4(min(vec3(1),n>1.5?c*.5+vec3(.52,.47,.35):c),1);}`});
})();
