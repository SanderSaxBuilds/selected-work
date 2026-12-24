(()=>{
const cv=document.querySelector('.wall'),obj=document.querySelector('.obj');
/* The photographs hang still and so does his eye. Light leaves his iris and goes over the wall in square rings, broken into blocks,
   each block one colour of the cover. It falls on a photograph the way coloured light falls on paper, dark stays dark */
lanes(cv,{tex:{eyes:[cv.dataset.eyes,'linear']},obj,from:0,
 u:(t,W,H,o,d)=>({c:d?W/8:W/3,wide:d?1:0,go:t*(d?.34:.32)+.9*(1-Math.exp(-t/.8)),at:[o[0]+o[2]*.581,o[1]+o[3]*.473]}),
 px:`
const vec3 C[8]=vec3[8](vec3(.027,.541,.235),vec3(.396,.663,.196),vec3(.961,.882,.839),vec3(.773,.380,.290),vec3(.573,.129,.106),vec3(.867,.710,.573),vec3(.149,.459,.039),vec3(.961,.882,.839));
vec4 px(vec2 p){
 vec2 cell=vec2(c,c*.5),n=floor(p/cell),f=fract(p/cell);
 if(p.x>obj.x&&p.x<obj.x+obj.z&&p.y>obj.y&&p.y<obj.y+obj.w)return vec4(0,0,0,1);
 float id=mod(wide>.5?n.x*3.+n.y*5.:n.x+n.y*3.-(n.y>4.5?9.:0.),22.);
 float L=textureLod(eyes,(vec2(mod(id,6.),floor(id/6.))+clamp(f,.01,.99))/vec2(6,4),0.).r;
 vec2 h=cell*.5,b=(floor(p/h)+.5)*h,e=(b-at)/cell,d=(p-at)/cell;      // half a photograph is one lane
 float up=step(abs(e.x)+.01,abs(e.y)),lane=up<.5?floor(p.y/h.y):floor(p.x/h.x),far=up<.5?d.x:d.y,k=step(0.,far)+up*2.;
 float q=abs(far)*(wide>.5?1.05:.82)-go+h2(vec2(lane,k))*.95,m=floor(q);if(h2(vec2(m,lane+k*40.))<.22)m+=1.;
 return vec4(mix(vec3(.012,.075,.05),C[int(mod(m+800.,8.))],L),1.);}`});
})();
