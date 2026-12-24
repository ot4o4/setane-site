(() => {
  const decor=$('#ambiance'),sound=$('#sound'),motion=$('#motion'),area=$('.hero');
  const theater=$('#theater');
  const vol=(mute)=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="'+(mute?'m17 10 5 5m0-5-5 5':'M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14')+'"/></svg>';
  const saveData=navigator.connection?.saveData||matchMedia('(prefers-reduced-data: reduce)').matches;
  let paused=reduced.matches||saveData, inView=true, phoneVisible=true;
  // Two soft passes over a tiny copy of the highlights. Never sample the controls or the phone.
  const map=document.createElement('canvas'),highlights=document.createElement('canvas');
  const ctx=map.getContext('2d'),light=highlights.getContext('2d');
  const small=matchMedia('(max-width:720px)');
  let timer=0,lastTime=-1;
  const canBloom=ctx&&light&&'filter' in ctx&&!saveData;
  if(canBloom){
    map.className='light-map';
    decor.after(map);
    map.width=highlights.width=small.matches?120:192;
    map.height=highlights.height=Math.round(map.width*726/1280);
    light.filter='brightness(.8) contrast(3.25) sepia(.94) saturate(2.7)';
  }
  function illuminate(){
    if(!canBloom||decor.paused||document.hidden||reduced.matches)return;
    if(decor.readyState>=2&&lastTime!==decor.currentTime){
      lastTime=decor.currentTime;
      const w=map.width,h=map.height;
      light.drawImage(decor,0,0,w,h);
      ctx.globalAlpha=1;ctx.filter='none';ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=.72;ctx.filter='blur('+w*.024+'px)';ctx.drawImage(highlights,0,0);
      ctx.globalAlpha=.57;ctx.filter='blur('+w*.075+'px)';ctx.drawImage(highlights,0,0);
      ctx.globalCompositeOperation='source-over';
    }
    timer=setTimeout(illuminate,small.matches?125:92);
  }
  decor.addEventListener('playing',()=>{clearTimeout(timer);illuminate()});
  decor.addEventListener('pause',()=>clearTimeout(timer));
  const stage=$('.promo-wrap'), tilt=$('.promo-tilt'), next=$('#nextFilm');
  const clips=$$('.promo-screen',stage);
  let active=0, muted=true, transitionTimer=0;
  const current=()=>clips[active];
  // Native dimensions are available after metadata loads, including rotation metadata.
  function orient(video){
    if(video.videoWidth&&video.videoHeight)video.classList.toggle('vertical',video.videoHeight>video.videoWidth);
    if(video===current())stage.classList.toggle('is-portrait',video.classList.contains('vertical'));
  }
  function switchFilm(){
    const previous=current();
    previous.pause();previous.muted=true;previous.classList.remove('current');
    previous.removeAttribute('id');previous.setAttribute('aria-hidden','true');
    active=(active+1)%clips.length;
    const incoming=current();
    incoming.id='telephone';incoming.removeAttribute('aria-hidden');
    if(incoming.readyState>=1)incoming.currentTime=0;
    stage.classList.add('turning');
    orient(incoming);incoming.classList.add('current');
    clearTimeout(transitionTimer);
    transitionTimer=setTimeout(()=>stage.classList.remove('turning'),1000);
    playback();
  }
  for(const video of clips){
    video.addEventListener('loadedmetadata',()=>orient(video));
    video.addEventListener('resize',()=>orient(video));
    video.addEventListener('ended',()=>{if(video===current())switchFilm()});
    video.onclick=()=>{if(video===current()&&!dragged)toggle()};
    orient(video);
  }
  next.onclick=switchFilm;
  function buttons(blocked){
    sound.innerHTML=vol(muted);
    sound.setAttribute('aria-pressed',String(!muted));
    sound.setAttribute('aria-label',muted?'Activer le son':'Couper le son');
    motion.setAttribute('aria-label',paused?'Lire les vidéos':'Mettre les vidéos en pause');
    motion.innerHTML=icon(paused?'play':'pause');
    sound.title=sound.getAttribute('aria-label');motion.title=motion.getAttribute('aria-label');
    area.classList.toggle('hold',blocked);
  }
  function playback(){
    const blocked=paused||!inView||document.hidden||theater.open||modal.open;
    const phone=current();
    phone.muted=muted;
    for(const video of [phone,decor]){
      if(blocked||(video===phone&&!phoneVisible)){video.pause();continue}
      if(!video.paused)continue;
      video.play().catch(err=>{
        if(err.name!=='NotAllowedError'||video!==current())return;
        if(!muted){muted=true;playback();return}
        paused=true;buttons(true);decor.pause();
      });
    }
    buttons(blocked);
    requestTilt();
  }
  function toggle(){paused=!paused;playback()}
  motion.onclick=toggle;
  sound.onclick=()=>{muted=!muted;if(!muted)paused=false;playback()};

  // Prevent mobile long-press blue highlight / selection / context menu on mockup video and buttons.
  const actionsBar=$('.promo-actions');
  for(const el of [stage,actionsBar,...clips].filter(Boolean)){
    el.addEventListener('contextmenu',e=>e.preventDefault());
    el.addEventListener('dragstart',e=>e.preventDefault());
    el.addEventListener('selectstart',e=>e.preventDefault());
  }

  // Same perspective, inertial pointer tracking and scroll response as Control.
  let tx=0,ty=0,x=0,y=0,frame=0,returnTimer=0,downX=0,downY=0,dragged=false;
  const clamp=n=>Math.max(-1,Math.min(1,n));

  // 4 borderless levitating TV channel logos with varied sizes, Control parallax, squash/bounce, drag & 2s morph.
  const ORB_POOLS=[
    ['fl-2stv','lg-tfm','lg-rts1','fl-sentv'],
    ['lg-bein','lg-lequipe','lg-7tv','lg-rts2'],
    ['lg-aljazeera','lg-france24','lg-africa24','lg-leral'],
    ['lg-fifa','lg-trace','lg-sony','lg-walf']
  ];
  const SQ_LOGOS=new Set(['lg-tfm','lg-7tv','lg-france24','lg-leral','lg-walf']);
  const RECT_LOGOS=new Set(['lg-trace']);
  const ORB_MOVES=[
    {tap:[{transform:'none'},{transform:'translateY(-28px) rotate(-6deg) scale(.95,1.07)'},{transform:'translateY(0) scale(1.14,.86)'},{transform:'translateY(-7px) scale(.97,1.03)'},{transform:'none'}],
     hover:[{transform:'none'},{transform:'rotate(-11deg) scale(1.06)'},{transform:'rotate(8deg) scale(1.04)'},{transform:'none'}],d:680},
    {tap:[{transform:'none'},{transform:'scale(1.18,.84)'},{transform:'scale(.88,1.12)'},{transform:'scale(1.07,.95)'},{transform:'none'}],
     hover:[{filter:'brightness(1)'},{filter:'brightness(1.38) saturate(1.2)'},{filter:'brightness(1)'}],d:640},
    {tap:[{transform:'none'},{transform:'rotate(180deg) scale(1.12)'},{transform:'rotate(360deg) scale(1)'}],
     hover:[{transform:'none'},{transform:'translateX(-5px) rotate(-5deg)'},{transform:'translateX(5px) rotate(5deg)'},{transform:'none'}],d:700},
    {tap:[{transform:'none'},{transform:'translateY(-20px) rotate(12deg) scale(1.16,.88)'},{transform:'translateY(2px) scale(.92,1.08)'},{transform:'none'}],
     hover:[{transform:'none'},{transform:'translateY(-7px) rotate(9deg) scale(1.08)'},{transform:'none'}],d:620}
  ];
  const orbPtr={mx:0,my:0,cx:0,cy:0};
  const pars=$$('.tv-par',stage).map((el,i)=>{
    const sp=parseFloat(el.dataset.speed||'0');
    return {el,orb:$('.tv-orb',el),sp,k:sp<0?-1:1,ux:0,uy:0,ldx:0,ldy:0,hdx:0,hdy:0,held:false,idx:0,pool:ORB_POOLS[i]||ORB_POOLS[0],move:ORB_MOVES[i%ORB_MOVES.length]};
  });
  // Preload all channel logos smoothly in the background.
  ORB_POOLS.flat().forEach(name=>{const img=new Image();img.src=`assets/chaines/${name}.webp`});

  function morphOrb(p){
    if(!p.orb||p.held)return;
    p.idx=(p.idx+1)%p.pool.length;
    const key=p.pool[p.idx];
    const nextSrc=`assets/chaines/${key}.webp`;
    const faces=$$('.tv-face',p.orb);
    if(faces.length<2)return;
    const curFace=faces.find(f=>f.classList.contains('is-on'))||faces[0];
    const nextFace=faces.find(f=>f!==curFace)||faces[1];
    nextFace.src=nextSrc;
    nextFace.classList.toggle('is-sq',SQ_LOGOS.has(key));
    nextFace.classList.toggle('is-rect',RECT_LOGOS.has(key));
    nextFace.classList.remove('is-out','is-on');
    void nextFace.offsetWidth;
    curFace.classList.remove('is-on');
    curFace.classList.add('is-out');
    nextFace.classList.add('is-on');
  }

  let orbTimers=[];
  function startMorphs(){
    stopMorphs();
    if(reduced.matches)return;
    pars.forEach((p,i)=>{
      const delay=i*500;
      const startId=setTimeout(()=>{
        if(!document.hidden&&inView&&phoneVisible)morphOrb(p);
        const iv=setInterval(()=>{
          if(!document.hidden&&inView&&phoneVisible&&!theater.open&&!modal.open)morphOrb(p);
        },2000);
        orbTimers.push(iv);
      },2000+delay);
      orbTimers.push(startId);
    });
  }
  function stopMorphs(){
    orbTimers.forEach(id=>{clearTimeout(id);clearInterval(id)});
    orbTimers=[];
  }

  const pokeOrb=(p,how)=>{
    if(!p.orb?.animate||reduced.matches)return;
    if(p.orb._poke)p.orb._poke.cancel();
    p.orb._poke=p.orb.animate(p.move[how],{duration:how==='tap'?p.move.d:Math.round(p.move.d*.8),easing:'cubic-bezier(.3,1.25,.5,1)',composite:'add'});
  };
  let orbZ=7;
  pars.forEach(p=>{
    if(!p.orb)return;
    p.orb.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')pokeOrb(p,'hover')});
    let g=null;
    p.orb.addEventListener('pointerdown',e=>{
      if(e.button>0)return;
      e.preventDefault();e.stopPropagation();
      pokeOrb(p,'tap');
      try{p.orb.setPointerCapture(e.pointerId)}catch{}
      const r=p.orb.getBoundingClientRect(),b=area.getBoundingClientRect();
      g={x:e.clientX,y:e.clientY,ux:p.ux,uy:p.uy,moved:false,minX:b.left-r.left,maxX:b.right-r.right,minY:b.top-r.top,maxY:b.bottom-r.bottom};
      p.held=true;p.hdx=p.ldx||0;p.hdy=p.ldy||0;
      p.el.style.zIndex=String(++orbZ);
      p.orb.classList.add('held');
    });
    p.orb.addEventListener('pointermove',e=>{
      if(!g)return;
      e.stopPropagation();
      const mx=e.clientX-g.x,my=e.clientY-g.y;
      if(!g.moved&&Math.hypot(mx,my)<5)return;
      g.moved=true;
      p.ux=g.ux+Math.max(g.minX,Math.min(g.maxX,mx));
      p.uy=g.uy+Math.max(g.minY,Math.min(g.maxY,my));
      requestTilt();
    });
    const drop=()=>{
      if(!g)return;
      const wasTap=!g.moved;
      g=null;
      p.ux+=p.hdx-(p.ldx||0);p.uy+=p.hdy-(p.ldy||0);
      p.held=false;
      p.orb.classList.remove('held');
      if(wasTap)morphOrb(p);
      requestTilt();
    };
    p.orb.addEventListener('pointerup',drop);
    p.orb.addEventListener('pointercancel',drop);
  });

  function requestTilt(){
    if(!frame&&!reduced.matches&&!saveData&&phoneVisible&&!area.classList.contains('hold'))frame=requestAnimationFrame(drawTilt);
  }
  function drawTilt(){
    frame=0;
    if(area.classList.contains('hold')||reduced.matches||!phoneVisible)return;
    const r=stage.getBoundingClientRect(),vh=innerHeight||900;
    x+=(tx-x)*.12;y+=(ty-y)*.12;
    orbPtr.cx+=(orbPtr.mx-orbPtr.cx)*.09;
    orbPtr.cy+=(orbPtr.my-orbPtr.cy)*.09;
    const offset=clamp((r.top+r.height/2-vh/2)/vh);
    tilt.style.setProperty('--px',(4-y*5+offset*5).toFixed(2)+'deg');
    tilt.style.setProperty('--py',(-8+x*9).toFixed(2)+'deg');
    const sk=innerWidth<680?.45:1;
    const k=Math.max(-1.2,Math.min(1.2,(r.top+r.height/2-vh/2)/vh));
    for(const p of pars){
      const off=k*p.sp*360*sk;
      p.ldx=orbPtr.cx*p.k*24*sk;
      p.ldy=orbPtr.cy*p.k*16*sk;
      const dx=(p.held?p.hdx:p.ldx)+p.ux,dy=(p.held?p.hdy:p.ldy)+p.uy;
      p.el.style.transform=`translate3d(${dx.toFixed(1)}px,${(off+dy).toFixed(1)}px,0)`;
    }
    if(Math.abs(tx-x)>.002||Math.abs(ty-y)>.002||Math.abs(orbPtr.mx-orbPtr.cx)>.002||Math.abs(orbPtr.my-orbPtr.cy)>.002)requestTilt();
  }
  function aim(e){
    const r=stage.getBoundingClientRect();
    tx=clamp(2*(e.clientX-r.left)/r.width-1);
    ty=clamp(2*(e.clientY-r.top)/r.height-1);
    const ar=area.getBoundingClientRect();
    orbPtr.mx=clamp(2*(e.clientX-ar.left)/ar.width-1);
    orbPtr.my=clamp(2*(e.clientY-ar.top)/ar.height-1);
    requestTilt();
  }
  function rest(){tx=ty=0;orbPtr.mx=orbPtr.my=0;requestTilt()}
  area.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')aim(e)},{passive:true});
  area.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')rest()});
  stage.addEventListener('pointerdown',e=>{
    if(e.target.closest('.tv-orb'))return;
    dragged=false;downX=e.clientX;downY=e.clientY;
    if(e.pointerType!=='mouse'){clearTimeout(returnTimer);aim(e)}
  });
  stage.addEventListener('pointermove',e=>{
    if(e.target.closest('.tv-orb'))return;
    if(e.buttons&&Math.hypot(e.clientX-downX,e.clientY-downY)>8)dragged=true;
    if(e.pointerType!=='mouse')aim(e);
  },{passive:true});
  for(const ev of ['pointerup','pointercancel'])stage.addEventListener(ev,e=>{
    if(e.pointerType!=='mouse')returnTimer=setTimeout(rest,260);
  });
  window.addEventListener('scroll',requestTilt,{passive:true});
  window.addEventListener('resize',requestTilt);
  const observer=new MutationObserver(playback);
  [modal,theater].forEach(el=>observer.observe(el,{attributes:true,attributeFilter:['open']}));
  const watch=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const visible=entry.isIntersecting&&entry.intersectionRatio>=.06;
      if(entry.target===area)inView=visible;
      else phoneVisible=visible;
    }
    playback();
  },{threshold:[0,.06]});
  watch.observe(area);watch.observe(stage);
  document.addEventListener('visibilitychange',playback);
  reduced.addEventListener('change',()=>{paused=reduced.matches||saveData;playback();if(reduced.matches)stopMorphs();else startMorphs()});
  $$('[data-life]').forEach(btn=>btn.onclick=()=>{
    const img=$('img',btn);
    const title=document.createElement('h2');title.className='sr-only';title.id='modalTitle';title.textContent=img.alt;
    modal.dataset.view='life';
    const zoom=img.cloneNode();zoom.removeAttribute('loading');zoom.removeAttribute('height');zoom.removeAttribute('width');
    content.replaceChildren(title,zoom);modal.showModal();
  });
  startMorphs();
  playback();

  // Animation d'arrivée du personnage cartoon OTlabs (se déplace puis pose sa main sur l'épaule)
  const bioArt=$('.bio-art');
  const bioVid=bioArt&&$('.bio-anim',bioArt);
  if(bioArt&&bioVid&&!reduced.matches&&!saveData&&'IntersectionObserver' in window){
    let played=false;
    bioArt.classList.add('armed');
    const playEntrance=()=>{
      bioArt.classList.add('playing');
      bioArt.classList.remove('armed');
      try{bioVid.currentTime=0;}catch{}
      const p=bioVid.play();
      if(p&&typeof p.catch==='function'){
        p.catch(()=>{bioArt.classList.remove('playing','armed');});
      }
    };
    bioVid.addEventListener('ended',()=>{
      bioArt.classList.remove('playing','armed');
    });
    bioArt.addEventListener('click',()=>{
      playEntrance();
    });
    const bioIo=new IntersectionObserver(es=>{
      if(played||!es.some(e=>e.isIntersecting))return;
      played=true;
      bioIo.disconnect();
      playEntrance();
    },{threshold:.35});
    bioIo.observe(bioArt);
  }
})();

/* Le film : affiche, puis lecteur maison (lecture, position, son, plein écran). */
(()=>{
  const film=document.getElementById('makingOf'),box=film&&film.closest('.mkof-box');
  if(!box)return;
  const $=c=>box.querySelector('.mkof-'+c);
  const bar=$('bar'),toggle=$('toggle'),seek=$('seek'),mute=$('mute');
  let idle=0,drag=false;
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  const wake=()=>{
    box.classList.remove('idle');clearTimeout(idle);
    if(!film.paused)idle=setTimeout(()=>box.classList.add('idle'),2600);
  };
  const paint=()=>{
    const p=film.duration?film.currentTime/film.duration:0;
    if(!drag)seek.value=Math.round(p*1000);
    seek.style.setProperty('--p',seek.value/10+'%');
    seek.setAttribute('aria-valuetext',clock(film.currentTime));
    $('time').textContent=clock(film.currentTime);
  };
  const state=()=>{
    toggle.querySelector('use').setAttribute('href',film.paused?'#play':'#pause');
    toggle.setAttribute('aria-label',film.paused?'Reprendre la lecture':'Mettre en pause');
    wake();
  };
  const flip=()=>film.paused?film.play().catch(()=>{}):film.pause();
  const reset=()=>{
    if(document.fullscreenElement===box)document.exitFullscreen().catch(()=>{});
    box.classList.remove('started','idle');bar.hidden=true;film.currentTime=0;
  };
  $('play').onclick=()=>{
    box.classList.add('started');bar.hidden=false;
    film.play().then(()=>toggle.focus({preventScroll:true})).catch(e=>{if(e.name!=='AbortError')reset()});
  };
  toggle.onclick=flip;
  film.onclick=()=>{
    if(matchMedia('(hover:none)').matches&&box.classList.contains('idle'))return wake();
    flip();
  };
  seek.oninput=()=>{drag=true;if(film.duration)film.currentTime=seek.value/1000*film.duration;paint();wake()};
  seek.onchange=()=>{drag=false};
  mute.onclick=()=>{film.muted=!film.muted};
  film.addEventListener('volumechange',()=>{
    mute.setAttribute('aria-pressed',String(film.muted));
    mute.setAttribute('aria-label',film.muted?'Activer le son':'Couper le son');
  });
  $('full').onclick=()=>{
    if(document.fullscreenElement)document.exitFullscreen();
    else if(box.requestFullscreen)box.requestFullscreen().catch(()=>{});
    else if(film.webkitEnterFullscreen)film.webkitEnterFullscreen();
  };
  box.addEventListener('pointermove',wake);box.addEventListener('keydown',wake);
  film.addEventListener('timeupdate',paint);
  film.addEventListener('pause',state);
  film.addEventListener('play',()=>{
    state();
    const sound=document.getElementById('sound');
    if(sound&&sound.getAttribute('aria-pressed')==='true')sound.click();
  });
  film.addEventListener('ended',reset);
})();
