/* r31: nine ways to play with the covers' light, each on the name and on three singles */
(()=>{
const PRE=`precision highp float;
uniform vec2 uRes;uniform vec2 uOff;uniform float uT;uniform float uDpr;uniform vec2 uTouch;uniform float uTA;
uniform sampler2D uTex;uniform sampler2D uMask;uniform vec4 uCov;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 hash2(vec2 p){float h=hash(p);return vec2(h,hash(p+h*17.13+3.1));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 sat(vec3 c,float k){return mix(vec3(dot(c,vec3(.3,.59,.11))),c,k);}
vec3 grade(vec3 c){c=max(c,0.);c=c/(1.+c*.3);return c;}
`;
/* header: p in units of the header height, y up. wall() reads the eleven covers in a row, one cover per unit */
const HP=PRE+`
vec3 wall(vec2 q,float b){return texture2D(uTex,vec2(q.x/11.,1.-q.y),b).rgb;}
float A(){return uRes.x/uRes.y;}
vec2 MUV(vec2 P){return vec2(P.x/uRes.x,1.-P.y/uRes.y);}
`;
/* rows: P in css px, y up. uCov = cover centre x, y and half size. cov() reads this single's cover */
const RP=PRE+`
vec3 cov(vec2 uv,float b){return texture2D(uTex,vec2(uv.x,1.-uv.y),b).rgb;}
vec2 MUV(vec2 P){return vec2(P.x/uRes.x,1.-P.y/uRes.y);}
float edge(vec2 P){return smoothstep(0.,12.,P.y)*smoothstep(0.,12.,uRes.y-P.y);}
float fadeR(vec2 P){return 1.-.62*smoothstep(uCov.x+uCov.z*.6,uRes.x,P.x);}
vec3 fin(vec2 P,vec3 c){vec2 m=MUV(P);float z=clamp(max(texture2D(uMask,m,3.).r*1.6,texture2D(uMask,m,5.).r*2.6),0.,1.);float l=dot(c,vec3(.3,.59,.11));c*=mix(1.,min(1.,.16/max(l,.001)),z);return c;}
float textDark(vec2 P,float k){vec2 m=MUV(P);float a=max(texture2D(uMask,m,2.6).r,min(texture2D(uMask,m,4.6).r*2.2,1.));return 1.-max(k,.72)*a;}
`;

/* ---------- 1 black hole: the covers orbit a dark mass, the far side of the ring bends over the top ---------- */
const DISKH=`
vec3 disk(vec2 s,float inc,float Rin,float Rout,float n){
 vec2 dd=vec2(s.x,s.y/inc);float rr=length(dd);
 if(rr<Rin*.9||rr>Rout)return vec3(0);
 float ang=atan(dd.y,dd.x);
 float u=(ang-uT*.55*pow(Rin/rr,1.5))/6.28318*n;
 float v=clamp((rr-Rin)/(Rout-Rin),0.,1.);
 vec3 c=TEX(u,v);
 float prof=smoothstep(Rin*.95,Rin*1.12,rr)*(1.-smoothstep(Rout*.45,Rout,rr))*pow(Rin/rr,.8);
 float dop=1.-.55*cos(ang);
 c=mix(sat(c,1.4),vec3(1.,.86,.68)*dot(c,vec3(.4)),.3);
 return c*prof*dop*2.4;
}`;
const H1=HP+`#define TEX(u,v) texture2D(uTex,vec2((u)/11.,1.-(v)),1.).rgb
`+DISKH+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;float a=A();vec2 p=P/uRes.y;
 vec2 c=vec2(a*.5+sin(uT*.045)*a*.16,.5+sin(uT*.07)*.02);c=mix(c,uTouch,uTA);
 vec2 d=p-c;float r=length(d);
 float Rs=.19,RE=.29,inc=.17,Rin=.31,Rout=a*.7;
 vec2 b=d-RE*RE*d/max(r*r,1e-5);
 vec3 col=wall(vec2(b.x*.6+uT*.012+3.,.5+b.y*.6),4.)*.16;
 if(b.y>0.)col+=disk(b,inc,Rin,Rout,11.);
 col*=smoothstep(Rs,Rs+2.5/uRes.y,r);
 col+=vec3(1.,.82,.62)*exp(-pow((r-Rs*1.04)/(1.4/uRes.y),2.))*.75;
 if(d.y<0.)col+=disk(d,inc,Rin,Rout,11.);
 col*=1.-.68*texture2D(uMask,MUV(P),3.4).r;
 gl_FragColor=vec4(grade(col),1);}`;
const R1=RP+`#define TEX(u,v) texture2D(uTex,vec2(u,1.-(v)),1.).rgb
`+DISKH+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;vec2 d=(P-uCov.xy)/uCov.z;float r=length(d);
 float RE=1.25,inc=.13,Rin=1.5,Rout=6.5;
 vec2 b=d-RE*RE*d/max(r*r,1e-5);
 vec3 col=cov(vec2(.5+b.x*.09+sin(uT*.04)*.15,.5+b.y*.09),5.)*.16;
 if(b.y>0.)col+=disk(b,inc,Rin,Rout,2.)*.8;
 if(d.y<0.)col+=disk(d,inc,Rin,Rout,2.)*.8;
 col*=fadeR(P)*edge(P)*textDark(P,.55);
 gl_FragColor=vec4(grade(fin(P,col)),1);}`;

/* ---------- 2 heavy letters: the name and the titles have mass, the covers behind bend round them ---------- */
const H2=HP+`
float M(vec2 uv,float b){return texture2D(uMask,uv,b).r;}
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;float a=A();vec2 p=P/uRes.y;vec2 m=MUV(P);
 vec2 ex=vec2(1./1024.,0.),ey=vec2(0.,1./256.);
 vec2 g1=vec2(M(m+ex*6.,3.5)-M(m-ex*6.,3.5),M(m-ey*6.,3.5)-M(m+ey*6.,3.5));
 vec2 g2=vec2(M(m+ex*20.,5.5)-M(m-ex*20.,5.5),M(m-ey*20.,5.5)-M(m+ey*20.,5.5));
 vec2 al=-(g1*.3+g2*.9);
 vec2 dt=p-uTouch;al-=uTA*.02*dt/max(dot(dt,dt),.006);
 vec2 q=p+al;vec2 dr=vec2(uT*.035,0.);
 float k=1.+length(al)*1.5;
 vec2 z=vec2(q.x*.07,q.y);vec3 col=vec3(wall(z+dr*.2+al*.04,.4).r,wall(z+dr*.2,.4).g,wall(z+dr*.2-al*.04,.4).b);
 col=sat(col,1.3)*(.35+.4*pow(abs(sin(q.y*70.)),18.))*k;
 col+=wall(q+dr,4.5)*smoothstep(.02,.12,length(al))*.35;
 col*=1.-.5*M(m,3.2);
 gl_FragColor=vec4(grade(col),1);}`;
const R2=RP+`
float M(vec2 uv,float b){return texture2D(uMask,uv,b).r;}
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;vec2 m=MUV(P);
 vec2 ex=vec2(1./512.,0.),ey=vec2(0.,1./128.);
 vec2 g1=vec2(M(m+ex*5.,3.)-M(m-ex*5.,3.),M(m-ey*5.,3.)-M(m+ey*5.,3.));
 vec2 g2=vec2(M(m+ex*14.,4.6)-M(m-ex*14.,4.6),M(m-ey*14.,4.6)-M(m+ey*14.,4.6));
 vec2 al=-(g1*40.+g2*110.);
 vec2 q=P+al;
 vec3 col=sat(cov(vec2(fract(q.x/uRes.x*.12+uT*.004),q.y/uRes.y*.8+.1),.4),1.3)*(.25+.35*pow(abs(sin(q.y*.42)),16.))*(1.+length(al)*.01);
 col*=fadeR(P)*edge(P)*textDark(P,.5);
 gl_FragColor=vec4(grade(fin(P,col)),1);}`;

/* ---------- 3 deep field: covers as far galaxies, an unseen mass stretches them into arcs ---------- */
const GAL=`
vec3 gal(vec2 s,float sc0,float sc1){vec3 acc=vec3(0);
 for(int L=0;L<2;L++){float sc=L==0?sc0:sc1;vec2 g=s*sc;vec2 id=floor(g);vec2 f=fract(g);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 n=vec2(float(i),float(j));vec2 cid=id+n+float(L)*31.;
   float h=hash(cid);if(h>.5)continue;
   vec2 o=hash2(cid*1.7);vec2 pos=n+o-f;float an=h*40.;
   vec2 e=vec2(cos(an)*pos.x-sin(an)*pos.y,sin(an)*pos.x+cos(an)*pos.y);e.x*=1.+2.2*fract(h*13.);
   float sz=.05+.13*fract(h*7.3);float I=exp(-dot(e,e)/(sz*sz));
   acc+=sat(GC(fract(h*91.7)),1.9)*I*(.5+1.5*fract(h*5.1))*(L==0?1.:.55);}}
 return acc;}
vec3 star(vec2 p,float sc){vec2 g=p*sc;vec2 id=floor(g);vec2 f=fract(g)-.5;float h=hash(id+7.7);if(h>.07)return vec3(0);
 vec2 o=(hash2(id)-.5)*.5;vec2 d=(f-o)/sc*uRes.y;float r=length(d);
 float core=exp(-r*r*.5);float sp=0.;
 for(int k=0;k<3;k++){float an=float(k)*1.0472+.52;vec2 u=vec2(cos(an),sin(an));float al=abs(dot(d,u));float pe=abs(dot(d,vec2(-u.y,u.x)));sp+=exp(-al*.22)*exp(-pe*pe*.9);}
 return vec3(1.,.95,.88)*(core*1.4+sp*.5)*(.4+h*8.);}
`;
const H3=HP+`#define GC(u) wall(vec2((u)*11.,.5),6.5)
`+GAL+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;float a=A();vec2 p=P/uRes.y;
 vec2 c1=vec2(a*.5+.18*sin(uT*.03),.5+.05*sin(uT*.05));c1=mix(c1,uTouch,uTA);vec2 c2=vec2(a*.5-.42+.1*sin(uT*.02+1.),.42);
 vec2 d1=p-c1,d2=p-c2;
 vec2 b=p-.11*d1/max(dot(d1,d1),1e-4)-.03*d2/max(dot(d2,d2),1e-4);
 b+=vec2(.06*(p.x-a*.5),-.06*(p.y-.5));
 vec3 col=vec3(.006,.008,.016)+gal(b+vec2(uT*.006,0.),5.,10.)*1.3;
 for(int k=0;k<3;k++){float fk=float(k);vec2 sk=vec2(a*.5+sin(uT*.06+fk*2.1)*(.35+fk*.25),.5+.05*sin(fk*2.3+uT*.04));
  vec2 cu=(b-sk)/.15+.5;if(cu.x>0.&&cu.x<1.&&cu.y>0.&&cu.y<1.){float sm=smoothstep(0.,.1,cu.x)*smoothstep(1.,.9,cu.x)*smoothstep(0.,.1,cu.y)*smoothstep(1.,.9,cu.y);
   col+=wall(vec2(floor(fk*3.7)+cu.x,cu.y),.2)*sm*1.1;}}
 col+=star(p,5.);
 col*=1.-.5*texture2D(uMask,MUV(P),3.4).r;
 gl_FragColor=vec4(grade(col),1);}`;
const R3=RP+`#define GC(u) cov(vec2(u,fract(u*7.3)),4.5)
`+GAL+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;vec2 p=P/uRes.y;
 vec2 c=vec2((uRes.x-uRes.y*.55)/uRes.y,.5);vec2 d=p-c;
 vec2 b=p-.2*d/max(dot(d,d),1e-4);
 vec3 col=vec3(.006,.008,.016)+gal(b+vec2(uT*.01,0.),4.,8.)*1.1;
 vec2 sk=vec2(c.x+mod(uT*.02,2.6)-1.3,.52);vec2 cu=(b-sk)/.3+.5;
 {vec2 e=(cu-.5)*2.;float sm=exp(-dot(e,e)*2.2);col+=sat(cov(clamp(cu,0.,1.),3.5),1.6)*sm*1.1;}
 col+=star(p,3.)*.6;
 col*=edge(P)*textDark(P,.5);
 gl_FragColor=vec4(grade(fin(P,col)),1);}`;

/* ---------- 4 time tunnel: the covers stretched into light, flying forward through time ---------- */
const H4=HP+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;float a=A();vec2 p=P/uRes.y;
 vec2 d=p-vec2(a*.5,.5);float y=abs(d.y)+.0012;float z=.11/y;
 float lat=d.x*z;float dep=z+uT*(.55+uTA*2.5);
 float v=abs(fract(dep*.028)*2.-1.);
 vec3 c=texture2D(uTex,vec2(lat*.035+(d.y>0.?.37:.71),v),min(z*.35,5.)).rgb;
 c=sat(c,1.35);
 vec3 col=c*smoothstep(0.,.45,y)*1.25;
 col+=vec3(1.,.78,.6)*exp(-y*140.)*.35;
 col*=1.-.5*texture2D(uMask,MUV(P),3.4).r;
 gl_FragColor=vec4(grade(col),1);}`;
const R4=RP+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;
 vec2 vp=vec2(uRes.x+uRes.y*.6,uRes.y*.5);vec2 d=(P-vp)/uRes.y;
 float y=abs(d.y)+.002;float z=.09/y;float lat=d.x*z;float dep=z+uT*.45;
 vec3 c=cov(vec2(fract(lat*.05+.5+(d.y>0.?0.:.37)),abs(fract(dep*.03)*2.-1.)),min(z*.3,4.));
 vec3 col=sat(c,1.3)*smoothstep(0.,.5,y)*.6;
 col*=edge(P)*smoothstep(0.,30.,P.y)*smoothstep(0.,30.,uRes.y-P.y)*textDark(P,.7);
 gl_FragColor=vec4(grade(fin(P,col)),1);}`;

/* ---------- 5 caustics: light through moving water thrown on a dark wall, coloured by the covers ---------- */
const CAU=`
vec3 caus(vec2 p,float D){vec2 g=vec2(0);vec3 H=vec3(0);
 for(int i=0;i<5;i++){float fi=float(i);float an=fi*2.39996+.4;vec2 k=vec2(cos(an),sin(an))*(4.5+fi*2.1);
  float ph=dot(k,p)+uT*(.45+fi*.12)+fi*1.7;float A=.02/(1.+fi*.55);float s=sin(ph),c=cos(ph);
  g+=A*c*k;H+=-A*s*vec3(k.x*k.x,k.y*k.y,k.x*k.y);}
 float det=(1.+D*H.x)*(1.+D*H.y)-D*D*H.z*H.z;
 return vec3(p+D*g,min(1./(abs(det)+.07),9.));}
`;
const H5=HP+CAU+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;vec2 p=P/uRes.y;
 vec3 m=caus(p,1.5+uTA*.8);
 vec3 c=sat(wall(vec2(m.x*.75+uT*.01,.5+(m.y-.5)*.75),3.),1.15);
 vec3 col=c*(.05+.17*pow(m.z,1.3));
 col*=1.-.5*texture2D(uMask,MUV(P),3.4).r;
 gl_FragColor=vec4(grade(col),1);}`;
const R5=RP+CAU+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;vec2 p=P/uRes.y;
 vec3 m=caus(p*.8,1.4);
 vec3 c=sat(cov(fract(m.xy*.35+vec2(.2,.3)),3.),1.5);
 vec3 col=min(c*(.04+.12*pow(m.z,1.25)),vec3(.5));
 col*=fadeR(P)*edge(P)*textDark(P,.55);
 gl_FragColor=vec4(grade(fin(P,col)),1);}`;

/* ---------- 6 star trails: a long exposure, the covers' colours wheel round a pole ---------- */
const TR=`
vec3 trails(vec2 d,float px,float dr0,float r0){float r=length(d);float ph=atan(d.x,d.y);vec3 col=vec3(0);
 for(int L=0;L<3;L++){float dr=dr0*(1.+float(L)*.39);float ri=floor(r/dr);float rc=(ri+.5)*dr;float dist=abs(r-rc);
  float h=hash(vec2(ri,float(L)*7.));
  if(h<.6&&r>r0){float w=.45*px+.9*px*fract(h*3.1);float line=1.-smoothstep(w,w+px,dist);
   float st=fract(h*17.)*6.2832-uT*.03;float len=.2+.7*fract(h*29.);
   float t=mod(ph-st+25.1327,6.2832);float on=step(t,len);float f=on*mix(.2,1.,t/len)*smoothstep(0.,.03,t);
   col+=sat(TC(fract(h*53.)),1.8)*1.7*line*f*(.35+fract(h*11.));}}
 return col;}
`;
const H6=HP+`#define TC(u) wall(vec2((u)*11.,.5),6.)
`+TR+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;float a=A();vec2 p=P/uRes.y;
 vec2 pole=vec2(a*.5,-1.15)+(uTouch-vec2(a*.5,.5))*uTA*.25;
 vec3 col=trails(p-pole,1./uRes.y,.012,0.);
 col+=wall(vec2(p.x*.4+uT*.004,.85),6.5)*.1*smoothstep(.7,0.,p.y);
 col*=1.-.5*texture2D(uMask,MUV(P),3.4).r;
 gl_FragColor=vec4(grade(col),1);}`;
const R6=RP+`#define TC(u) cov(vec2(u,fract(u*7.1)),3.5)
`+TR+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;
 vec3 col=trails((P-uCov.xy)/uRes.y,1./uRes.y,.032,uCov.z*1.05/uRes.y)*.85;
 col*=fadeR(P)*edge(P)*textDark(P,.6);
 gl_FragColor=vec4(grade(fin(P,col)),1);}`;

/* ---------- 7 light leak: the film burns in the covers' colours, the covers show through the burn ---------- */
const H7=HP+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;float a=A();vec2 p=P/uRes.y;
 float fr=floor(uT*12.);vec2 q=p+vec2(0.,.004*sin(uT*13.)+.002*sin(uT*7.3));
 float la=exp(-max(q.x+.2*sin(uT*.13)-.3,0.)*1.5)*smoothstep(.25,.8,fbm(q*vec2(1.3,2.2)+vec2(uT*.05,0.))+.22*sin(uT*.21));
 float lb=exp(-max(a-q.x+.25*sin(uT*.09+1.)-.3,0.)*1.4)*smoothstep(.3,.85,fbm(q*1.7-uT*.04+5.)+.2*sin(uT*.17+2.));
 float lc=exp(-max(1.-q.y,0.)*4.)*smoothstep(.35,.9,fbm(q*2.4+uT*.03+9.))*(.5+.5*sin(uT*.07));
 vec3 ca=sat(wall(vec2(fract(uT*.003)*11.,.5),7.),2.2),cb=sat(wall(vec2(fract(uT*.003+.45)*11.,.5),7.),2.2);
 vec3 col=ca*la*1.7+cb*lb*1.7+vec3(1.,.42,.6)*lc*.8;
 float I=la+lb+lc;col+=vec3(1.,.9,.74)*pow(I,3.)*.5;
 col+=wall(q*.95+vec2(uT*.01,0.),1.3)*I*.35;
 col+=vec3(.2,.9,.6)*exp(-max(q.y,0.)*14.)*.06;
 col*=1.+.05*(hash(vec2(fr,3.))-.5);col+=(hash(P*1.31+fr)-.5)*.05;
 col*=1.-.5*texture2D(uMask,MUV(P),3.4).r;
 gl_FragColor=vec4(grade(col),1);}`;
const R7=RP+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;vec2 p=P/uRes.y;float fr=floor(uT*12.);
 float x0=(uCov.x+uCov.z)/uRes.y;
 float la=exp(-max(p.x-x0-.6+.5*sin(uT*.15),0.)*.7)*smoothstep(.2,.85,fbm(p*vec2(1.1,2.)+vec2(uT*.06,0.))+.2*sin(uT*.23));
 vec3 c=sat(cov(vec2(fract(uT*.01),.5),5.),2.);
 vec3 col=c*la*1.8+vec3(1.,.9,.74)*pow(la,3.)*.35+cov(fract(p*.42+vec2(uT*.006,.3)),1.)*la*.4;
 col+=(hash(P*1.31+fr)-.5)*.04;
 col*=fadeR(P)*edge(P)*textDark(P,.6);
 gl_FragColor=vec4(grade(fin(P,col)),1);}`;

/* ---------- 8 halftone: the covers printed in two screens of dots, a light passes and swells them ---------- */
const HT=`
float scr(vec2 p,float an,float cell,float px,out vec2 cp){float c=cos(an),s=sin(an);vec2 rp=vec2(c*p.x+s*p.y,-s*p.x+c*p.y)/cell;vec2 id=floor(rp)+.5;vec2 f=rp-id;
 vec2 cc=id*cell;cp=vec2(c*cc.x-s*cc.y,s*cc.x+c*cc.y);return length(f);}
`;
const H8=HP+HT+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;float a=A();vec2 p=P/uRes.y;
 float cell=.042,px=1./uRes.y/cell;vec2 dr=vec2(uT*.02,0.);
 float sw=mod(uT*.09,a+1.2)-.6;sw=mix(sw,uTouch.x,uTA);
 vec2 cp;float d1=scr(p,.26,cell,px,cp);vec3 c1=sat(wall(cp+dr,.8),1.6);float L1=dot(c1,vec3(.33))*(.45+.9*exp(-pow((cp.x-sw)/.45,2.)));
 float r1=sqrt(L1)*.62;float dot1=1.-smoothstep(r1-px,r1+px,d1);
 float d2=scr(p,1.31,cell*1.08,px,cp);vec3 c2=wall(cp+dr,.8);float L2=dot(c2,vec3(.33))*(.35+.8*exp(-pow((cp.x-sw)/.45,2.)));
 float r2=sqrt(L2)*.5;float dot2=1.-smoothstep(r2-px,r2+px,d2);
 vec3 col=c1*dot1*1.05+vec3(.95,.92,.86)*dot2*.32;
 col*=1.-.55*texture2D(uMask,MUV(P),3.4).r;
 gl_FragColor=vec4(grade(col),1);}`;
const R8=RP+HT+`
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;vec2 p=P/uRes.y;
 float cell=.075,px=1./uRes.y/cell;float S=1.7;vec2 o=vec2(uT*.008,.2);
 float sw=mod(uT*.08,uRes.x/uRes.y+1.)-.5;
 vec2 cp;float d1=scr(p,.26,cell,px,cp);vec3 c1=sat(cov(fract(cp/S+o),.8),1.6);float L1=dot(c1,vec3(.33))*(.4+.8*exp(-pow((cp.x-sw)/.5,2.)));
 float r1=sqrt(L1)*.6;float dot1=1.-smoothstep(r1-px,r1+px,d1);
 vec3 col=min(c1,vec3(.55))*dot1*.75;
 col*=fadeR(P)*edge(P)*textDark(P,.55);
 gl_FragColor=vec4(grade(fin(P,col)),1);}`;

/* ---------- 9 rays: a light behind the covers, the letters cut shadows into the rays ---------- */
const H9=HP+`
uniform vec2 _u;vec2 LS;
vec3 lit(vec2 p){vec3 c=wall(vec2(p.x*.85+uT*.02,.5+(p.y-.5)*.85),1.2);float l=dot(c,vec3(.33));vec2 d=p-LS;return sat(c,1.6)*(.4+l*2.)*(exp(-dot(d,d)*30.)*5.+exp(-dot(d,d)*4.)*.5);}
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;float a=A();vec2 p=P/uRes.y;
 vec2 ls=vec2(a*.5+sin(uT*.11)*a*.22,.5);ls=mix(ls,uTouch,uTA);LS=ls;
 vec2 dp=(p-ls)*.95/28.;vec2 s=p;float wt=1.;vec3 acc=vec3(0);
 for(int i=0;i<28;i++){s-=dp;float o=texture2D(uMask,vec2(s.x/a,1.-s.y),.6).r;acc+=lit(s)*(1.-o)*wt;wt*=.955;}
 vec3 col=acc/9.+wall(vec2(p.x*.85+uT*.02,.5+(p.y-.5)*.85),3.)*.05;
 col*=1.-.3*texture2D(uMask,MUV(P),2.).r;
 gl_FragColor=vec4(grade(col),1);}`;
const R9=RP+`
vec3 lit(vec2 P){vec2 u=(P-uCov.xy)/(uCov.z*2.)+.5;float inr=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);vec3 c=sat(cov(clamp(u,0.,1.),1.5),1.4);return (c*.6+c*c)*inr*1.2;}
void main(){vec2 P=(gl_FragCoord.xy-uOff)/uDpr;
 vec2 ls=uCov.xy+vec2(-uCov.z*.4,sin(uT*.2)*uCov.z*.5);
 vec2 dp=(P-ls)*.9/26.;vec2 s=P;float wt=1.;vec3 acc=vec3(0);
 for(int i=0;i<26;i++){s-=dp;float o=texture2D(uMask,MUV(s),.4).r;acc+=lit(s)*(1.-o)*wt;wt*=.96;}
 vec3 col=min(acc/13.,vec3(.6))*smoothstep(uCov.x+uCov.z-4.,uCov.x+uCov.z+24.,P.x);
 col*=fadeR(P)*edge(P)*textDark(P,.72);
 gl_FragColor=vec4(grade(fin(P,col)),1);}`;

const WAYS=[['Black hole',H1,R1],['Heavy letters',H2,R2],['Deep field',H3,R3],['Time tunnel',H4,R4],['Caustics',H5,R5],['Star trails',H6,R6],['Light leak',H7,R7],['Halftone',H8,R8],['Rays through the letters',H9,R9]];
const SINGLES=[['through-the-time','10 Nov','2026-11-10','Through the Time'],['breadcrumbs','30 Oct','2026-10-30','Breadcrumbs'],['my-dose','9 Oct','2026-10-09','My Dose']];
const O=s=>s.replace(/O/g,'<span class="o">O</span>');

/* page */
const q=new URLSearchParams(location.search),only=+q.get('w')||0,BAKE=q.has('bake'),still=matchMedia('(prefers-reduced-motion:reduce)').matches&&!BAKE;
const root=document.getElementById('ways');
const secs=[];
WAYS.forEach(([name],i)=>{if(only&&only!==i+1)return;
 const s=document.createElement('section');s.className='way';s.id='w'+(i+1);
 s.innerHTML=`<p class="cap"><span class="n">${i+1}</span><span class="nm">${name}</span></p><div class="frame"><div class="top"><p class="wordmark">SanderSax</p></div><ul class="singles">${SINGLES.map(([sl,dt,iso,t])=>`<li><a href="${sl}/r28.html"><img src="${sl}/cover-300.jpg" width="300" height="300" alt="" decoding="async"><span class="tx"><time class="dt" datetime="${iso}">${O(dt)}</time><span class="t">${O(t)}</span></span></a></li>`).join('')}</ul></div>`;
 root.appendChild(s);secs.push({i,el:s,frame:s.querySelector('.frame'),top:s.querySelector('.top'),wm:s.querySelector('.wordmark'),rows:[...s.querySelectorAll('.singles a')],touch:[0,0],ta:0,tt:0});});

/* images */
const img=u=>new Promise(r=>{const m=new Image();m.decoding='async';m.onload=()=>r(m);m.onerror=()=>r(null);m.src=u});
const IM={};const ready=Promise.all([img('r30/covers-strip.webp').then(m=>IM.strip=m),...SINGLES.map(([s])=>img('r31/c-'+s+'.webp').then(m=>IM[s]=m)),
 document.fonts.load('800 40px "Syne"'),document.fonts.load('400 24px "Lineal"')]);

/* name size like the hub */
const mc=document.createElement('canvas').getContext('2d');
function sizeNames(){for(const S of secs){const w=S.frame.clientWidth,g=w<600?16:40;mc.font='800 100px "Syne",sans-serif';const u=mc.measureText('SanderSax').width||870;
 S.fs=Math.max(24,Math.min(120,(w-g*2)*.97/u*100));S.wm.style.fontSize=S.fs.toFixed(1)+'px';}}

/* masks: red = words, green = the cover square */
function masks(S){const f=S.frame.getBoundingClientRect(),t=S.top.getBoundingClientRect(),w=S.wm.getBoundingClientRect();
 const hc=S.hm||(S.hm=document.createElement('canvas'));hc.width=1024;hc.height=256;const x=hc.getContext('2d');
 x.setTransform(1024/t.width,0,0,256/t.height,0,0);x.fillStyle='#f00';x.font=`800 ${S.fs}px "Syne",sans-serif`;x.textAlign='center';x.textBaseline='middle';
 x.fillText('SanderSax',w.left-t.left+w.width/2,w.top-t.top+w.height*.52);
 S.rm=S.rows.map((a,k)=>{const r=a.getBoundingClientRect(),c=(S.rmc&&S.rmc[k])||document.createElement('canvas');c.width=512;c.height=128;const y=c.getContext('2d');
  y.setTransform(512/r.width,0,0,128/r.height,0,0);const im=a.querySelector('img').getBoundingClientRect();
  y.fillStyle='#0f0';y.fillRect(im.left-r.left,im.top-r.top,im.width,im.height);y.globalCompositeOperation='lighter';y.fillStyle='#f00';y.textBaseline='middle';
  for(const e of a.querySelectorAll('.dt,.t')){const b=e.getBoundingClientRect(),cs=getComputedStyle(e);y.font=`400 ${cs.fontSize} "Lineal",sans-serif`;y.fillText(e.textContent,b.left-r.left,b.top-r.top+b.height*.55);}
  return c});S.rmc=S.rm;S.dirty=true;}

/* gl */
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
function prog(gl,fs){const p=gl.createProgram();for(const [t,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.error(gl.getShaderInfoLog(s));return null}gl.attachShader(p,s)}
 gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.error(gl.getProgramInfoLog(p));return null}
 const U={};for(const n of ['uRes','uOff','uT','uDpr','uTouch','uTA','uTex','uMask','uCov'])U[n]=gl.getUniformLocation(p,n);return{p,U}}
function tex(gl,src,rs,rt){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,rs?gl.REPEAT:gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,rt?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);return t}
function up(S){const cv=document.createElement('canvas');cv.className='gl';S.frame.prepend(cv);
 const gl=cv.getContext('webgl',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!gl){cv.remove();return}
 const [,hs,rs]=WAYS[S.i];const H=prog(gl,hs),R=prog(gl,rs);if(!H||!R){cv.remove();return}
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 S.g={cv,gl,H,R,strip:tex(gl,IM.strip,true,false),cov:SINGLES.map(([s])=>tex(gl,IM[s],true,true)),hm:null,rm:[]};S.dirty=true;gl.enable(gl.SCISSOR_TEST);
 requestAnimationFrame(()=>cv.classList.add('on'))}
function down(S){if(!S.g)return;const e=S.g.gl.getExtension('WEBGL_lose_context');if(e)e.loseContext();S.g.cv.remove();S.g=null}

function draw(S,t){const g=S.g,gl=g.gl,dpr=Math.min(devicePixelRatio||1,2),f=S.frame.getBoundingClientRect();
 const W=Math.round(f.width*dpr),Hh=Math.round(f.height*dpr);if(g.cv.width!==W||g.cv.height!==Hh){g.cv.width=W;g.cv.height=Hh}
 if(S.dirty){if(g.hm)gl.deleteTexture(g.hm);g.rm.forEach(x=>gl.deleteTexture(x));g.hm=tex(gl,S.hm,false,false);g.rm=S.rm.map(c=>tex(gl,c,false,false));S.dirty=false}
 gl.viewport(0,0,W,Hh);gl.scissor(0,0,W,Hh);gl.clearColor(.051,.043,.043,1);gl.clear(gl.COLOR_BUFFER_BIT);
 S.ta+=(S.tt-S.ta)*.06;
 const reg=(el,P,texA,texB,cov)=>{const r=el.getBoundingClientRect();const x=Math.round((r.left-f.left)*dpr),y=Math.round((f.bottom-r.bottom)*dpr),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
  gl.viewport(x,y,w,h);gl.scissor(x,y,w,h);gl.useProgram(P.p);const U=P.U;
  gl.uniform2f(U.uRes,r.width,r.height);gl.uniform2f(U.uOff,x,y);gl.uniform1f(U.uT,t);gl.uniform1f(U.uDpr,dpr);gl.uniform2f(U.uTouch,S.touch[0],S.touch[1]);gl.uniform1f(U.uTA,S.ta);
  gl.uniform4f(U.uCov,cov[0],cov[1],cov[2],0);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texA);gl.uniform1i(U.uTex,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texB);gl.uniform1i(U.uMask,1);
  gl.drawArrays(gl.TRIANGLES,0,3)};
 reg(S.top,g.H,g.strip,g.hm,[0,0,0]);
 S.rows.forEach((a,k)=>{const r=a.getBoundingClientRect(),im=a.querySelector('img').getBoundingClientRect();
  reg(a,g.R,g.cov[k],g.rm[k],[im.left-r.left+im.width/2,r.bottom-(im.top+im.height/2),im.width/2])});}

const live=new Set();
ready.then(()=>{sizeNames();secs.forEach(masks);
 const io=new IntersectionObserver(es=>es.forEach(e=>{const S=secs.find(s=>s.el===e.target);if(e.isIntersecting){if(!S.g)up(S);if(S.g)live.add(S)}else{live.delete(S);down(S)}}),{rootMargin:'300px 0px'});
 secs.forEach(S=>io.observe(S.el));
 const t0=performance.now();const loop=n=>{const t=still?24:(n-t0)/1000+(BAKE?+q.get('bake')||0:0)+8;live.forEach(S=>{if(S.g)draw(S,t)});requestAnimationFrame(loop)};requestAnimationFrame(loop);
 let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{sizeNames();secs.forEach(masks)},120)});
 secs.forEach(S=>{const at=e=>{const r=S.top.getBoundingClientRect();if(e.clientY>r.bottom+20)return false;S.touch=[(e.clientX-r.left)/r.height,(r.bottom-e.clientY)/r.height];return true};
  S.top.addEventListener('pointerdown',e=>{if(at(e))S.tt=1});S.top.addEventListener('pointermove',e=>{if(at(e)&&(e.pointerType==='mouse'||e.buttons))S.tt=1});
  ['pointerup','pointercancel','pointerleave'].forEach(n=>S.top.addEventListener(n,()=>S.tt=0));});
});
})();
