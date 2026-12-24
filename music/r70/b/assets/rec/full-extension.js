(()=>{
const cv=document.querySelector('.iris'),obj=document.querySelector('.obj');
/* The eye of the cover, pulled out to both edges of the screen. Every line of it is a lane of blocks, wide at the edges and
   narrow at the slit, and they run in from the left and from the right and meet at the slit. The picture stays, the light runs */
lanes(cv,{tex:{pic:[cv.dataset.tex,'linear']},obj,from:0,
 u:(t,W,H,o,d)=>({run:t*(d?.3:.42)+2.4*(1-Math.exp(-t/.9)),cx:o[0]+o[2]/2,eye:d?[o[1]+o[3]*.5,o[3]*.62,W*.56]:[o[1]+o[3]*.5,o[3]*.74,W*1.3],row:d?W/1440*13:9,grow:d?.27:.31,span:d?W*.5:W*.5}),
 px:`
// what a block may be: fifteen colours of the cover, from the black of the slit to the white of the glint
const vec3 K[15]=vec3[15](vec3(.045,.035,.06),vec3(.165,.10,.045),vec3(.43,.135,.06),vec3(.16,.07,.44),vec3(.36,.38,.10),vec3(.557,.60,.20),vec3(.78,.757,.365),vec3(.847,.824,.30),vec3(.957,.941,.54),vec3(.73,.87,.56),vec3(.80,.60,.14),vec3(.957,.769,.431),vec3(.878,.51,.29),vec3(.59,.72,.82),vec3(.95,.94,.86));
vec3 snap(vec3 c){float g=dot(c,vec3(.3,.59,.11));c=(c-g)*1.75+g*1.06;vec3 r=c;float b=99.;for(int i=0;i<15;i++){vec3 e=c-K[i];float l=dot(e,vec3(.3,.59,.11));e-=l;float d=l*l*1.1+dot(e,e)*1.5;if(d<b){b=d;r=K[i];}}return r;}
const float S[33]=float[33](.0173,.0228,.0283,.0342,.0435,.0529,.0622,.0737,.0853,.097,.1069,.1144,.1219,.1294,.1349,.1374,.14,.1425,.1446,.1416,.1387,.1357,.1301,.1206,.1112,.1017,.0913,.0795,.0677,.0558,.0437,.0317,.0205);
float slit(float y){float v=(y-obj.y)/obj.w*32.;if(v<0.||v>32.)return 0.;int i=int(v);return mix(S[i],S[min(i+1,32)],fract(v))*obj.w;}
vec4 px(vec2 p){
 float top=eye.x-eye.y,y=p.y-top;if(y<0.||y>=2.*eye.y)return vec4(0);
 float r=floor(y/row),g=floor(r/4.),gy=(g*4.+2.)*row,v=gy/eye.y-1.;
 float side=step(cx,p.x),X=eye.z*sqrt(max(0.,1.-abs((floor(r/2.)*2.+1.)*row/eye.y-1.)));
 float x=abs(p.x-cx);if(x>X)return vec4(0);
 float s0=max(0.,min(slit(top+gy-row*1.9),slit(top+gy+row*1.9))-2.),d=x-s0;if(d<0.)return vec4(0,0,0,1);
 float fl=run*(.86+.28*h2(vec2(g,side+3.)))+h2(vec2(g,side))*9.,n=floor(log(1.+d/9.)/grow+fl);
 float a=9.*(exp(grow*(n-fl))-1.),b=9.*(exp(grow*(n+1.-fl))-1.),mid=s0+(a+b)*.5;       // this block, from a to b
 float k=h2(vec2(n,g*2.+side)),sp=k<.34?4.:k<.68?2.:1.,rr=floor(r/sp)*sp+sp*.5;
 vec2 j=vec2(h2(vec2(n,rr+side*50.)),h2(vec2(rr,n*3.+side)))-.5;
 float cy=.468+(rr*row/eye.y-1.)*.43+j.y*.05,q=pow(min(1.,mid/span),.8)*.52+j.x*.06;
 vec2 uv=vec2(.466+(side*2.-1.)*q,cy);
 if(h2(vec2(rr+7.,n*5.+side))<.2&&abs(v)<.8)uv=side>.5?vec2(.95,.36)+j*vec2(.08,.1):vec2(.36,.775)+j*vec2(.1,.03);   // the two strong colours of the cover, the lime corner and the gold rim
 vec3 c=textureLod(pic,uv,1.5).rgb;
 return vec4(snap(c),1.);}`});
})();
