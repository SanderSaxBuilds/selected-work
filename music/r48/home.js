(() => {
  'use strict'
  const $=selector=>document.querySelector(selector)
  function element(tag,cls,text){
    const node=document.createElement(tag)
    if(cls)node.className=cls
    if(text)node.textContent=text
    return node
  }
  // A listening order that crosses records. The numbers here are original track positions.
  const keys={H:'holdat',R:'red-sun-bushehir',M:'magic-worn-off',X:'full-extension',F:'face',
    T:'through-the-time',B:'breadcrumbs',O:'on-sound',A:'fantasy',D:'my-dose',P:'panned-out'}
  const order=[
    'F1','H4','M5','F8','X3','R8','B','H2','F7','R9','A','F4','X6','M1',
    'D','H5','F9','X5','H7','M6','F5','X7','R3','F6','H9','R1','T',
    'R2','O','H8','M9','F3','X1','R4','P','M4','H1','F2','R7','M2',
    'X2','F12','R5','H6','M7','X4','H3','R6','M3','R10','F11','H10','M8','F13','M10','F10'
  ]
  const songs=order.map(code=>{
    const slug=keys[code[0]], record=records[slug]
    const [name,guest,length,spotify]=record.tracks[Number(code.slice(1)||1)-1]
    return {slug,record,name,guest,length,spotify}
  })
  let active=27
  const slider=$('#tune'), track=$('.track'), player=$('#player')
  const tide=makeTide(), logo=makeWordmark()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const motion=$('#motion')
  let paused=reduced.matches, frame=0, last=0, due=0, time=0, resting=true, timer=0, measured=false
  const panel=()=>document.querySelector('dialog[open]')
  function paint(step) {
    tide.paint(time,step)
    if(measured)logo.paint(time,step)
  }
  function step(timestamp){
    frame=0
    if(!resting||document.hidden||paused||panel())return
    // Keep a 60 Hz drawing budget even on high-refresh displays.
    if(timestamp<due-.5){frame=requestAnimationFrame(step);return}
    due=Math.max(due+1000/60,timestamp+1)
    const delta=last?Math.min(timestamp-last,50):0
    time+=delta
    last=timestamp
    paint(1-Math.exp(-delta/250))
    frame=requestAnimationFrame(step)
  }
  function stop(){
    cancelAnimationFrame(frame)
    frame=0
    last=due=0
  }
  function run(){
    if(!frame&&!paused&&resting&&!document.hidden&&!panel())frame=requestAnimationFrame(step)
  }
  function hold(){
    stop()
    resting=false
    clearTimeout(timer)
    timer=setTimeout(()=>{resting=true;run()},210)
  }
  addEventListener('scroll',hold,{passive:true,capture:true})
  addEventListener('wheel',hold,{passive:true})
  document.addEventListener('visibilitychange',()=>document.hidden?stop():run())
  document.addEventListener('printready',()=>paint(1))
  function motionState(){
    motion.textContent=paused?'Resume motion':'Pause motion'
    paused?stop():run()
  }
  reduced.addEventListener('change',()=>{paused=reduced.matches;motionState()})
  motion.onclick=()=>{paused=!paused;motionState()}
  motionState()
  document.fonts.load('800 100px Syne','SanderSax').then(()=>{
    logo.start(time)
    measured=true
    paint(1)
    run()
  })
  // Measure the title in Lineal and keep even the longest titles on a single line.
  const meter=document.createElement('canvas').getContext('2d')
  function fit(){
    const heading=$('.details h2'), guest=$('#guest')
    heading.style.fontSize=''
    const details=$('.details')
    details.classList.remove('stacked')
    const size=parseFloat(getComputedStyle(heading).fontSize)
    meter.font=size+'px Lineal'
    meter.letterSpacing=(-.047*size)+'px'
    const width=meter.measureText(songs[active].name).width
    const credit=guest.hidden?0:Math.ceil(guest.getBoundingClientRect().width)+.3*size
    let available=heading.clientWidth-credit
    const small=matchMedia('(max-width:760px)').matches
    const stacked=credit>0 && size*available/width<(small?33:36)
    if(stacked){
      available=heading.clientWidth
      details.classList.add('stacked')
    }
    if(width>available)heading.style.fontSize=Math.max(21,Math.floor(size*available/width))+'px'
    details.classList.toggle('shade',small?stacked:details.getBoundingClientRect().right>innerWidth*.35)
  }
  new ResizeObserver(()=>{
    tide.resize()
    if(measured)logo.resize(time)
    paint(1)
    fit()
  }).observe(player)
  document.fonts.ready.then(fit)
  const ticks=$('.graduations')
  for(let i=0;i<=(songs.length-1)*4;i++)ticks.append(element('i',i%4===0?'major':''))
  function select(index,initial=false,commit=true){
    active=(index+songs.length)%songs.length
    const {slug,record,name,guest,length,spotify}=songs[active]
    $('#name').textContent=name
    $('#guest').textContent=guest
    $('#guest').hidden=!guest
    $('#record span').textContent=length?record.title:new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(record.date))
    $('#record').href='../r46/'+slug+'/'
    $('#record').setAttribute('aria-label','Open '+record.title+' and all listening links')
    $('#record').title=record.title
    $('#record').classList.toggle('long',slug==='face')
    $('#duration').textContent=length
    $('#duration').hidden=!length
    $('#listen').href=spotify
    $('#listen').setAttribute('aria-label','Listen to '+name+' on Spotify')
    $('#number').textContent=String(active+1).padStart(2,'0')
    slider.value=active+1
    slider.setAttribute('aria-valuetext',(active+1)+' of '+songs.length+', '+name+' '+guest)
    track.style.setProperty('--pos',active/(songs.length-1)*100+'%')
    tide.tune(slug,active)
    logo.tint(record.chrome)
    if(initial||paused)paint(1)
    if(!initial&&commit){
      const hash='#'+slug+(length?'/'+(record.tracks.findIndex(t=>t[3]===spotify)+1):'')
      history.replaceState(null,'',hash)
      document.title=name+' | SanderSax'
    }
    fit()
  }
  function restore(){
    const [slug,number]=location.hash.slice(1).split('/')
    const idx=songs.findIndex(s=>s.slug===slug&&s.record.tracks[Number(number||1)-1]?.[3]===s.spotify)
    select(idx<0?27:idx,true)
  }
  restore()
  addEventListener('hashchange',restore)
  slider.oninput=()=>select(Number(slider.value)-1,false,false)
  slider.onchange=()=>select(Number(slider.value)-1)
  $('#previous').onclick=()=>select(active-1)
  $('#next').onclick=()=>select(active+1)
  $('#shuffle').onclick=()=>select(active+1+Math.floor(Math.random()*(songs.length-1)))
  document.addEventListener('keydown',e=>{
    if(panel()||e.target===slider||e.metaKey||e.altKey||e.ctrlKey)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      select(active+(e.key==='ArrowRight'?1:-1))
    }
  })
  const preview=$('#preview')
  slider.onpointermove=e=>{
    if(e.pointerType!=='mouse'||e.buttons)return
    const box=track.getBoundingClientRect()
    const pos=Math.min(1,Math.max(0,(e.clientX-box.left)/box.width))
    const i=Math.round(pos*(songs.length-1))
    preview.textContent=(i+1)+' / '+songs[i].name
    preview.hidden=false
    preview.style.left=Math.max(0,Math.min(box.width-preview.offsetWidth,pos*box.width-preview.offsetWidth/2))+'px'
  }
  slider.onpointerdown=slider.onpointerleave=()=>{preview.hidden=true}
  let swipe=null
  $('.scene').onpointerdown=e=>{
    if(!e.isPrimary||e.button)return
    e.currentTarget.setPointerCapture(e.pointerId)
    swipe=[e.clientX,e.clientY]
  }
  $('.scene').onpointercancel=()=>{swipe=null}
  $('.scene').onpointerup=e=>{
    if(!swipe||!e.isPrimary)return
    const dx=e.clientX-swipe[0], dy=e.clientY-swipe[1]
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.4)select(active+(dx>0?-1:1))
    swipe=null
  }

  function open(dialog){
    stop()
    dialog.showModal()
    dialog.querySelector('.scroll').scrollTop=0
  }
  for(const dialog of document.querySelectorAll('dialog')){
    dialog.querySelector('.exit').onclick=()=>dialog.close()
    dialog.addEventListener('close',run)
    dialog.onclick=e=>{if(e.target===dialog) dialog.close()}
  }
  $('#artist').onclick=()=>open($('#bio'))
  $('[data-song]').onclick=e=>{
    $('#bio').close()
    select(songs.findIndex(s=>s.name===e.currentTarget.dataset.song))
  }
  const find=$('#find'),list=$('#songs')
  const normalize=s=>s.toLowerCase().replace(/[^\p{L}\d]/gu,'')
  function showList(){
    list.replaceChildren()
    const q=normalize(find.value)
    songs.forEach(({name,guest,record,length,slug},i)=>{
      const hook=slug==='through-the-time'?'Lisa Orlova':''
      if(!normalize([name,guest,record.title,record.date,hook].join(' ')).includes(q))return
      const row=element('button')
      if(i===active)row.setAttribute('aria-current','true')
      const title=element('span','',name+(guest?' '+guest:''))
      if(length)title.append(element('small','',record.title))
      row.append(element('small','',String(i+1).padStart(2,'0')),title)
      row.onclick=()=>{$('#index').close();select(i)}
      list.append(row)
    })
    if(!list.children.length)list.append(element('p','','No songs found. Try another title or guest.'))
    list.scrollTop=0
  }
  find.oninput=showList
  find.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()}
  $('#open-index').onclick=()=>{
    find.value=''
    showList()
    open($('#index'))
    if(matchMedia('(pointer:fine)').matches)find.focus({preventScroll:true})
  }
  const platforms={Spotify:'spotify','Apple Music':'applemusic','YouTube Music':'youtubemusic',YouTube:'youtube','Amazon Music':'amazon',TIDAL:'tidal',Deezer:'deezer',SoundCloud:'soundcloud'}
  function service(label,url,icon){
    const a=element('a',icon==='radio'?'radio-link':'')
    a.href=url
    const glyph=document.createElementNS('http://www.w3.org/2000/svg','svg')
    const use=document.createElementNS(glyph.namespaceURI,'use')
    glyph.setAttribute('aria-hidden','true')
    if(icon){
      use.setAttribute('href','#'+icon)
    }else{
      use.setAttribute('href','services.svg#i-'+(platforms[label]||'note'))
      glyph.classList.add('solid')
    }
    if(url.startsWith('https:')){
      a.target='_blank'
      a.rel='noopener'
    }
    glyph.append(use)
    a.append(glyph,label)
    return a
  }
  $('#platforms').onclick=()=>{
    const {slug,record,name,guest,length,spotify}=songs[active]
    const items=$('#services')
    items.replaceChildren()
    $('#more-title').textContent=name
    if(guest)items.append(element('p','credit',guest))
    if(slug==='through-the-time')items.append(element('p','','Hook sung by Lisa Orlova'))
    if(name==='Anita')items.append(service('Anita on KINGPIN HIP HOP','https://www.youtube.com/watch?v=xEyk7IDBjeI&t=2809s','radio'))
    if(length){
      items.append(service('Spotify',spotify),element('h3','record-title',record.title), element('p','','Listen to the full record'))
    }
    for(const [label,url] of Object.entries(record.services))items.append(service(label,url))
    const link=service('Open record page','../r46/'+slug+'/','disc')
    link.className='record-link'
    items.append(link)
    open($('#more'))
  }
})()
