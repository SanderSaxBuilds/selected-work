/* shared by the three doors: the films, the record sheet, the address bar */
(function(){
'use strict';
var R=window.RECORDS, B=window.BASE||'../';
var FOCX={ttt:.5,crumbs:.5,onsound:.5,fantasy:.5,dose:.5,panned:.5,holdat:.5,redsun:.5,magic:.5,fullext:.46,face:.5};
function img(u,ok){var i=new Image();i.onload=function(){i.ok=1;ok&&ok()};i.src=u;return i}
var S={R:R,FOCX:FOCX};
var box=document.createElement('div');box.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:.01;pointer-events:none';box.setAttribute('aria-hidden','true');document.body.appendChild(box);
S.still=img(B+'f/all.webp',function(){S.dirty=1});
var v=S.all=document.createElement('video');
v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.preload='auto';v.src=B+'f/all.mp4';v.tabIndex=-1;box.appendChild(v);
function kick(){if(!document.hidden){var p=v.play();p&&p.catch(function(){})}}
v.addEventListener('canplay',kick);
document.addEventListener('visibilitychange',function(){document.hidden?v.pause():kick()});
addEventListener('pointerdown',kick);
/* the big film of one record, kept in step with the small one */
var big={};
S.big=function(k){
  var b=big[k];
  if(!b){b=big[k]=document.createElement('video');b.muted=true;b.defaultMuted=true;b.loop=true;b.playsInline=true;b.setAttribute('playsinline','');b.setAttribute('muted','');b.preload='auto';b.src=B+'f/'+k+'.mp4';b.t0=0;b.tabIndex=-1;box.appendChild(b);
    b.addEventListener('canplay',function(){if(!b.synced){b.synced=1;try{b.currentTime=(v.currentTime+.06)%8}catch(e){}}});
    b.addEventListener('seeked',function(){if(!b.t0)b.t0=performance.now()});}
  for(var j in big)if(j!==k&&!big[j].paused)big[j].pause();
  if(b.paused){var p=b.play();p&&p.catch(function(){})}
  return b};
S.stopBig=function(){for(var j in big)big[j].pause()};
/* draw record i so it covers the box, looking at focus fx,fy with extra zoom z */
S.draw=function(g,i,x,y,w,h,o){
  o=o||{};var r=R[i],cw=o.cw||w,ch=o.ch||h,fx=o.fx==null?FOCX[r.k]:o.fx,fy=o.fy==null?.5:o.fy,z=o.z||1;
  function put(src,sx,sy,sw,sh){
    var s=Math.max(cw/sw,ch/sh)*z,vw=w/s,vh=h/s;
    var px=sx+Math.min(Math.max(fx*sw-vw/2,0),sw-vw),py=sy+Math.min(Math.max(fy*sh-vh/2,0),sh-vh);
    g.drawImage(src,px,py,vw,vh,x,y,w,h)}
  var c=i%4,q=i/4|0,m=1;
  var b=o.big&&big[r.k],full=b&&b.readyState>1&&b.t0?Math.min(1,(performance.now()-b.t0)/260):0;
  if(full<1){
    if(v.readyState>1&&v.videoWidth){var a=v.videoWidth/4,d=v.videoHeight/3;put(v,c*a+m,q*d+m,a-2*m,d-2*m)}
    else if(S.still.ok){var e=S.still.width/4,f=S.still.height/3;put(S.still,c*e+m,q*f+m,e-2*m,f-2*m)}}
  if(full>0){g.globalAlpha=full;put(b,0,0,b.videoWidth,b.videoHeight);g.globalAlpha=1}};
/* the record sheet */
var MAIN=['Spotify','Apple Music','YouTube'];
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;')}
function a(u,t,c){return '<a href="'+u+'" target="_blank" rel="noopener"'+(c?' class="'+c+'"':'')+'>'+t+'</a>'}
S.sheet=function(i){
  var r=R[i],l=r.links,m=[],n=[];
  MAIN.forEach(function(k){l.forEach(function(x){if(x[0]===k)m.push(a(x[1],k))})});
  l.forEach(function(x){if(MAIN.indexOf(x[0])<0)n.push(a(x[1],x[0]))});
  var h='<div class="first"><h1 class="'+(r.title.length>24?'long':'')+'">'+esc(r.title)+'</h1><p class="date">'+r.date+'</p><nav class="main" aria-label="Listen">'+m.join('')+'</nav></div>';
  h+='<img class="cover" alt="'+esc(r.title).replace(/"/g,'')+', the cover" src="'+B+'cov/'+r.k+'.webp" width="1400" height="1400" loading="lazy">';
  if(r.tracks.length)h+='<ol class="tracks">'+r.tracks.map(function(t){return '<li>'+a(t[2],'<span>'+esc(t[0])+'</span><time>'+t[1]+'</time>')+'</li>'}).join('')+'</ol>';
  h+='<nav class="more" aria-label="More places to listen">'+n.join('')+'</nav>';
  return h};
S.idx=function(){var s=location.hash.slice(1);for(var i=0;i<R.length;i++)if(R[i].slug===s)return i;return -1};
/* inside a record a sideways swipe goes to the next one */
S.sideways=function(el){var x,y,on;
  el.addEventListener('touchstart',function(e){on=e.touches.length===1;x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
  el.addEventListener('touchend',function(e){if(!on)return;on=0;var t=e.changedTouches[0],dx=t.clientX-x,dy=t.clientY-y,i=S.idx();if(i<0||Math.abs(dx)<55||Math.abs(dx)<2*Math.abs(dy))return;S.step(dx<0?1:-1)},{passive:true})};
S.step=function(d){var n=S.idx()+d;if(n>=0&&n<R.length)location.replace('#'+R[n].slug)};
window.SITE=S;
})();
