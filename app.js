'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const icon=n=>'<svg class="ic" aria-hidden="true"><use href="#'+n+'"/></svg>';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const programs=[
 ['Sénégal','Chaînes nationales','Direct & régions','TFM, RTS 1, SEN TV, 2sTV, Walf TV, 7TV, Leral TV et RTS 2 réunis en direct dans un seul espace.'],
 ['Sony Ciné','Films & blockbusters','Cinéma & séries','Des films d’action, thrillers et grands succès Sony One diffusés en continu sur votre écran.'],
 ['Sport','Matchs & directs','Sport & culture','Matchs des Lions, football international, beIN Sports, FIFA+ et L’Équipe en direct.'],
 ['Trace','Musique & urbain','Divertissement','Trace Urban, clips, afrobeats, concerts et toute l’énergie musicale du continent.'],
 ['Pluto TV','Chaînes en continu','Divertissement','Des chaînes thématiques gratuites 24h/24 dédiées au cinéma, aux séries, à l’humour et à la détente.'],
 ['Divertissement','Humour & art de vivre','Divertissement','Humour, cuisine, voyage, auto, famille et émissions de détente à regarder à tout moment.'],
 ['Séries SN','Séries sénégalaises','Cinéma & séries','Les grandes séries sénégalaises, feuilletons dakarois et histoires de famille réunis dans l’application.'],
 ['Afrique','Chaînes du continent','Direct & régions','Africa 24 et les chaînes panafricaines pour suivre l’actualité, la culture et les débats du continent.'],
 ['Monde arabe','Info, sport & culture','Direct & régions','Al Jazeera et une sélection de chaînes d’information, de sport et de culture du monde arabe.'],
 ['Francophonie','Info & magazines','Direct & régions','France 24, TV5MONDE et les grandes chaînes francophones d’actualité, de débats et de culture.'],
 ['Cinéma & séries','Films & drames','Cinéma & séries','Films, séries dramatiques et grands classiques à découvrir et suivre en streaming.'],
 ['Monde','Chaînes internationales','Direct & régions','Une ouverture sur les grandes chaînes internationales d’actualité et de culture en direct.'],
 ['Événements','Festivals & rendez-vous','Sport & culture','Biennale de Dakar, Festival de Jazz de Saint-Louis, Grand Magal, Gamou et grands rendez-vous du calendrier.'],
 ['ARTE','Documentaires & culture','Sport & culture','Documentaires, grands reportages, arts, sciences et cinéma d’auteur sélectionnés par ARTE.']
].map(([title,sub,genre,copy],i)=>({id:'p'+i,title,sub,genre,copy,i}));
const order=programs, items=[...order,...stations], find=id=>items.find(c=>c.id===id);
const rail=$('#featured'),header=$('#header'),modal=$('#modal'),content=$('#modalContent');
let saved=new Set(),state={view:''};
try{saved=new Set(JSON.parse(localStorage.getItem('setane-list')||'[]').filter(find))}catch{}
function sync(){
 $('#count').hidden=!saved.size;$('#count').textContent=saved.size;
 $$('[data-save]').forEach(b=>{
   const id=b.dataset.save, active=saved.has(id), title=find(id).title;
   b.setAttribute('aria-pressed',active);
   if(b.classList.contains('save'))b.setAttribute('aria-label',active?'Retirer '+title+' de ma liste':'Ajouter '+title+' à ma liste');
   else b.innerHTML=icon(active?'check':'list')+(active?'Retirer de ma liste':'Ajouter à ma liste');
 });
}
function card(p){
 return '<article class="p-card"><button class="p-open" data-detail="'+p.id+'" aria-label="'+p.title+' · '+p.sub+'"><span class="poster-clip"><span class="art art-'+p.i+'"></span></span><span class="card-desc"><strong>'+p.title+'</strong><small>'+p.sub+'</small></span></button><span class="glint"></span><button class="circle save" data-save="'+p.id+'">'+icon('list')+'</button></article>';
}
rail.innerHTML=order.map(card).join(''); mountChannelRows(); sync();
function step(d){
 const spacing=rail.children[1].offsetLeft-rail.children[0].offsetLeft;
 const max=rail.scrollWidth-rail.clientWidth, pos=rail.scrollLeft;
 const target=d>0&&pos>=max-4?0:d<0&&pos<=4?max:pos+d*spacing;
 rail.scrollTo({left:Math.min(max,Math.max(target,0)),behavior:reduced.matches?'instant':'smooth'});
}
$('#before').onclick=()=>step(-1);$('#after').onclick=()=>step(1);
document.addEventListener('pointermove',e=>{
 const node=e.target.closest('.p-card');
 if(!node||e.pointerType==='touch'||reduced.matches)return;
 const r=node.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
 node.style.setProperty('--rx',(-y*12)+'deg');node.style.setProperty('--ry',(x*17)+'deg');
 node.style.setProperty('--glx',50+x*100+'%');node.style.setProperty('--gly',50+y*100+'%');
},{passive:true});
document.addEventListener('pointerout',e=>{
 const c=e.target.closest('.p-card');
 if(c&&!c.contains(e.relatedTarget)){c.style.removeProperty('--rx');c.style.removeProperty('--ry')}
});
const norm=str=>str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('œ','oe').replace(/[^a-z0-9]/g,'');
function results(){
 const box=$('.results',content); if(!box)return;
 if(state.view==='channels'){
   const visible=stations.filter(c=>state.region==='all'||c.region===state.region);
   box.innerHTML=channelRows(visible);
   return;
 }
 let rows;
 if(state.view==='saved')rows=[...saved].map(find);
 else if(state.view==='search'){
   const q=norm(state.query);
   rows=items.filter(c=>{
     const tags=[c.title,c.sub,c.genre||'',c.region==='sn'?'Sénégal':c.region==='world'?'International':''];
     return tags.some(text=>text.split(/[\s’'–-]+/).some((_,i,words)=>norm(words.slice(i).join(' ')).startsWith(q)));
   });
 }
 else rows=order.filter(c=>state.filter==='Tout'||c.genre===state.filter);
 const list=rows.filter(c=>!c.key),tv=rows.filter(c=>c.key);
 let html=list.map(card).join('');
 if(tv.length)html+='<h3>Chaînes TV</h3>'+tv.map(station).join('');
 if(!rows.length)html=state.view==='saved'?'<div class="empty"><p>Votre liste est vide. Utilisez le marque-page pour garder vos programmes et vos chaînes sous la main.</p><button class="btn golden" data-show="all">Explorer les programmes</button></div>':'<div class="empty"><p>Aucun résultat. Essayez le nom d’une chaîne ou d’un programme.</p></div>';
 box.innerHTML=html;sync();
}
function show(view,id,restore=false){
 if(view==='detail'){state.parent=modal.open?state.view:'';state.scroll=modal.scrollTop}
 else if(!restore)state={view,query:'',filter:'Tout',region:'all',parent:''};
 state.view=view;modal.dataset.view=view;
 if(view==='poster'){
   content.innerHTML='<h2 id="modalTitle" class="sr-only">Affiche Setane</h2><img src="assets/affiche-setane.jpg" alt="Affiche Setane, les chaînes et les programmes autour d’un spectateur regardant son téléphone. Votre écran, vos chaînes.">';
 }else if(view==='detail'){
   const c=find(id),pic=c.key?channelArt(c):'<div class="detail-art art art-'+c.i+'"></div>';
   const back=state.parent?'<button class="modal-back" id="back">'+icon('left')+'Retour</button>':'';
   content.innerHTML='<div class="detail">'+pic+'<div class="detail-content">'+back+'<div class="kicker">'+c.sub+'</div><h2 class="modal-title" id="modalTitle">'+c.title+'</h2><p>'+c.copy+'</p><button class="btn glass" data-save="'+c.id+'"></button></div></div>';
   if(back)$('#back').onclick=()=>show(state.parent,null,true);
   sync();
 }else{
   const title={channels:'Toutes les chaînes',saved:'Ma liste',all:'Catégories de l’application',search:'Rechercher'}[view];
   let bar='';
   if(view==='search')bar='<label class="search-field">'+icon('search')+'<input aria-label="Catégorie ou chaîne" type="search" autocomplete="off" placeholder="Catégorie, sport, chaîne TV…"></label>';
   if(view==='channels')bar='<div class="switcher" role="group" aria-label="Filtrer les chaînes">'+[['all','Toutes'],['sn','Sénégal'],['world','International']].map(([id,name])=>'<button data-region="'+id+'" aria-pressed="'+(state.region===id)+'">'+name+'</button>').join('')+'</div>';
   if(view==='all')bar='<div class="genre" role="group" aria-label="Univers">'+['Tout','Direct & régions','Cinéma & séries','Sport & culture','Divertissement'].map(s=>'<button data-filter="'+s+'" aria-pressed="'+(state.filter===s)+'">'+s+'</button>').join('')+'</div>';
   content.innerHTML='<div class="catalog"><h2 class="modal-title" id="modalTitle">'+title+'</h2>'+bar+'<div class="results" aria-live="polite"></div></div>';
   if(view==='search'){
     const input=$('input',content);input.value=state.query;
     input.oninput=()=>{state.query=input.value;results()};
   }
   results();
 }
 if(!modal.open)modal.showModal();
 modal.scrollTop=restore?state.scroll:0;
 (view==='search'?$('input',content):$('.dismiss',modal)).focus({preventScroll:true});
}
$('.dismiss').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
modal.addEventListener('close',()=>{state.view='';content.replaceChildren()});
const menu=$('#menuBtn');
function setMenu(open){
 header.classList.toggle('open',open);menu.setAttribute('aria-expanded',open);
 menu.setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu');menu.innerHTML=icon(open?'close':'menu');
}
menu.onclick=()=>setMenu(!header.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){setMenu(false);menu.focus()}});
let toastTimer;
document.addEventListener('click',e=>{
 if(e.composedPath().includes(menu))return; const btn=e.target.closest('button,a');
 if(header.classList.contains('open')&&btn!==menu)setMenu(false);
 if(!btn)return;
 const d=btn.dataset;
 if(d.show)show(d.show);
 if(d.detail)show('detail',d.detail);
 if(d.save){
   if(saved.has(d.save))saved.delete(d.save);else saved.add(d.save);
   try{localStorage.setItem('setane-list',JSON.stringify([...saved]))}catch{}
   if(state.view==='saved')results();sync();
 }
 if(d.region){
   state.region=d.region;
   $$('[data-region]',content).forEach(b=>b.setAttribute('aria-pressed',b===btn));
   results();
 }
 if(d.filter){state.filter=d.filter;$$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b===btn));results()}
 if('apk' in d){
   const note=$('#toast');note.textContent='Ouvrez le fichier APK sur Android pour installer Setane.';note.classList.add('on');
   clearTimeout(toastTimer);toastTimer=setTimeout(()=>note.classList.remove('on'),4500);
 }
});
const links=$$('nav a'),targets=links.map(a=>$(a.hash));
function onScroll(){
 header.classList.toggle('stuck',scrollY>18);
 let selected=0;
 targets.forEach((t,i)=>{if(t.getBoundingClientRect().top<=innerHeight*.31)selected=i});
 links.forEach((a,i)=>{if(i===selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
}
addEventListener('scroll',onScroll,{passive:true});onScroll();
modal.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();modal.close()}});
