(()=>{
const cv=document.querySelector('.road'),obj=document.querySelector('.obj');
/* the light starts as wide as the cover and opens towards you, so the road in it is in true perspective.
   It drives on and on, the strip has no seam and there is no moment where it starts again.
   Every block snaps to one of thirteen colours of the cover: the violets of the asphalt, the two lines, the verge, the signs */
blocks(cv,{tex:cv.dataset.tex,obj,flat:'repeat',from:1,chroma:0,
 geo:(t,W,H,o)=>{const d=W>760,u=d?W/1440:W/390;return {x0:o[0],y0:o[1]+o[3]-.5,w0:o[2],x1:(d?-260:-190)*u,y1:o[1]+o[3]+(d?600:600)*u,w1:(d?1330:640)*u}},
 levels:W=>W>760?[-1,-1,-1,96,320,576,832,2048]:[-1,-1,-1,96,320,576,832,2048],
 tone:`const vec3 C[14]=vec3[14](vec3(.043,.027,.035),vec3(.184,.122,.235),vec3(.286,.208,.322),vec3(.478,.345,.420),vec3(.706,.616,.776),vec3(.914,.863,.761),vec3(.153,.235,.067),vec3(.247,.349,.153),vec3(.631,.616,.165),vec3(.953,.780,.333),vec3(.980,.871,.435),vec3(.949,.298,.220),vec3(.969,.957,.933),vec3(.722,.475,.114));
vec3 tone(vec3 m){vec3 r=m;float b=9.;for(int i=0;i<14;i++){vec3 e=(m-C[i]);float g=dot(e,vec3(.333));e+=(e-g)*.9;float d=dot(e,e);if(d<b){b=d;r=C[i];}}return r;}`,
 scene:`
 float w=mix(A.z,B.z,uv.y),r=B.z/A.z,q=w/A.z;           // q: how near it is, 1 at the cover
 float z=(1.-1./q)/(1.-1./r);                            // how far along the road, straight ahead
 float s=-z*(r-1.)*.42+t*.085;
 vec2 g=vec2(uv.x,-s);
 return textureGrad(pic,vec2(g.x,-g.y),vec2(1./512.,0.),vec2(0.,.0012*(1.+2.*(1.-uv.y)))).rgb;`});
})();
