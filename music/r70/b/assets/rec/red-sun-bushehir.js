(()=>{
const cv=document.querySelector('.sea'),sky=document.querySelector('.sky'),obj=document.querySelector('.obj');
/* Everything above the line of the water stands still. The water is slabs, thin at the horizon and thick in front, every row drifts
   its own way. A slab has one step of colour at a time, and the nearer it comes to the line under the sun the hotter the step */
lanes(cv,{tex:{trees:cv.dataset.trees,water:cv.dataset.water},obj,from:0,
 u:(t,W,H,o,d)=>({hz:sky.offsetHeight,cx:o[0]+o[2]/2,wd:o[2]*.5,k:d?W/1440*1.35:1,H1:H,big:d?1:0,un:d?Math.min(W,1840)/50:W/25}),
 px:`
vec3 ink(float x,float row){return texelFetch(water,ivec2(int(clamp(x,0.,.999)*64.),int(row)),0).rgb;}
vec4 px(vec2 p){
 if(p.y<hz){                                                     // trees, blocks of the cover, still
  float c=un,n=floor(p.x/c)+(big>0.?0.:13.),m=floor((hz-p.y)/c);if(m>12.)return vec4(0);n=min(49.,49.-abs(mod(n,100.)-49.));
  vec4 q=texelFetch(trees,ivec2(int(max(n,0.)),12-int(m)),0);return vec4(q.rgb,step(.5,q.a));}
 float a=5.*k,g=1.082,y=p.y-hz,r=floor(log(1.+y*(g-1.)/a)/log(g)),y0=a*(pow(g,r)-1.)/(g-1.),h=a*pow(g,r);
 if(y0+h>H1-hz)return vec4(0);
 float s=h2(vec2(r,7.)),w=h*(4.6+3.*s)+18.*k,mv=(mod(r,2.)*2.-1.)*t*(7.+h*.7)*(.7+.6*s),q=(p.x+mv)/w,n=floor(q);
 if(q<n+.84*h2(vec2(n,r+90.)))n-=1.;                             // slabs of different length
 float b0=n+.84*h2(vec2(n,r+90.)),b1=n+1.+.84*h2(vec2(n+1.,r+90.)),mid=(b0+b1)*.5*w-mv;
 float e=h2(vec2(n,r)),f=h2(vec2(r,n+31.)),d=abs(mid-cx)/(wd*(.7+.55*h2(vec2(r,3.))));
 float hot=1.2-d*.95-e*.6;                                       // how much sun this slab gets
 if(e>.9)hot=-1.;if(e<.07&&d<2.6)hot=.12+f*.2;
 vec3 cold=ink(pow(f,1.3)*.7+.28*step(.7,e)+.02,1.);if(hot<=0.)return vec4(cold,1.);
 float st=min(hot,.999)*8.;st=floor(st)+smoothstep(.35,1.,fract(st));   // eight steps, a slab goes over from one to the next in half a second
 return vec4(mix(cold,ink(pow(st/8.,1.35)*.93+f*.06,0.),smoothstep(0.,.11,hot)),1.);}`});
})();
