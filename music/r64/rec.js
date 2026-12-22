/* shared: the covers and the text of a record */
(function(){
'use strict';
var R=window.RECORDS,B='../';
var S={R:R,N:R.length};
function img(u,cb){var i=new Image();i.decoding='async';i.onload=function(){i.ok=1;cb&&cb(i)};i.src=u;return i}
S.im=R.map(function(r){return img(B+'c/'+r.k+'-800.webp',function(){S.dirty=1;S.onload&&S.onload()})});
S.hi={};S.sharp=function(i){if(i<0||i>=R.length)return;if(!S.hi[i])S.hi[i]=img(B+'c/'+R[i].k+'-1400.webp',function(){S.dirty=1})};
S.pic=function(i){return S.hi[i]&&S.hi[i].ok?S.hi[i]:S.im[i].ok?S.im[i]:null};
var MAIN=['Spotify','Apple Music','YouTube'];
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;')}
function a(u,t){return '<a href="'+u+'" target="_blank" rel="noopener">'+t+'</a>'}
S.html=function(i){var r=R[i],m=[],n=[];
  MAIN.forEach(function(k){r.links.forEach(function(x){if(x[0]===k)m.push(a(x[1],k))})});
  r.links.forEach(function(x){if(MAIN.indexOf(x[0])<0)n.push(a(x[1],x[0]))});
  return '<h1'+(r.title.length>24?' class="long"':'')+'>'+esc(r.title)+'</h1><p class="date">'+r.date+'</p><nav class="main" aria-label="Listen">'+m.join('')+'</nav>'+
    (r.tracks.length?'<ol class="tracks">'+r.tracks.map(function(t){return '<li>'+a(t[2],'<span>'+esc(t[0])+'</span><time>'+t[1]+'</time>')+'</li>'}).join('')+'</ol>':'')+
    '<nav class="more" aria-label="More places to listen">'+n.join('')+'</nav>'};
S.idx=function(){var s=location.hash.slice(1);for(var i=0;i<R.length;i++)if(R[i].slug===s)return i;return -1};
/* eleven whole squares of different sizes placed loosely in a box, none touching. Same box, same answer */
S.pack=function(W,H,rel,gap,seed0){
  function clear(P){for(var i=0;i<P.length;i++)for(var j=i+1;j<P.length;j++){var a=P[i],b=P[j],r=(a.s+b.s)/2+gap*.8;if(r>Math.abs(a.x+a.s/2-b.x-b.s/2)&&r>Math.abs(a.y+a.s/2-b.y-b.s/2))return false}return true}
  var N=rel.length,sum=0,i,j,k;rel.forEach(function(r){sum+=r*r});
  for(var fill=.72;fill>.2;fill-=.03){var u=Math.sqrt(W*H*fill/sum),best=null;
    for(var t=0;t<26;t++){var s=seed0+t*977,rnd=function(){s=(s*16807)%2147483647;return s/2147483647},P=[];
      for(i=0;i<N;i++){var z=rel[i]*u;P.push({s:z,x:rnd()*(W-z),y:rnd()*(H-z)})}
      for(k=0;k<420;k++){var worst=0;
        for(i=0;i<N;i++)for(j=i+1;j<N;j++){var a=P[i],b=P[j],ox=(a.s+b.s)/2+gap-Math.abs(a.x+a.s/2-b.x-b.s/2),oy=(a.s+b.s)/2+gap-Math.abs(a.y+a.s/2-b.y-b.s/2);
          if(ox>0&&oy>0){var m=Math.min(ox,oy);if(m>worst)worst=m;var q=k<160&&rnd()<.25?ox>oy:ox<oy;
            if(q){var d=(a.x+a.s/2<b.x+b.s/2?-1:1)*ox*.5;a.x+=d;b.x-=d}else{var e=(a.y+a.s/2<b.y+b.s/2?-1:1)*oy*.5;a.y+=e;b.y-=e}}}
        for(i=0;i<N;i++){var c=P[i];c.x=Math.max(0,Math.min(W-c.s,c.x));c.y=Math.max(0,Math.min(H-c.s,c.y))}
        if(worst<.6&&k>5)break}
      if(clear(P)){best=P;break}}
    if(best)return best}
  return P};
window.SITE=S;
})();
