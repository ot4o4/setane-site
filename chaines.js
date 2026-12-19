'use strict';
// Preserve the original IDs so a visitor's saved channels survive the redesign.
const stationGroups = [
  ['sn', 'Le meilleur du Sénégal'],
  ['sport', 'Sport'],
  ['info', 'Info'],
  ['culture', 'Films & musique'],
  ['other', 'Autres chaînes']
];
const stations = [
  ['s1','tfm','TFM','sn','tv','Télé Futurs Médias, ses émissions de société, ses divertissements et ses journaux télévisés.'],
  ['s0','rts1','RTS 1','sn','tv','La télévision nationale sénégalaise, entre actualité, culture, sport et rendez-vous de société.'],
  ['s3','sentv','SEN TV','sn','tv','Les débats, magazines et émissions d’actualité de la chaîne sénégalaise.'],
  ['s9','walf','Walf TV','sn','tv','Les journaux, débats et magazines de Walf TV au Sénégal.'],
  ['s2','2stv','2STV','sn','tv','Musique, culture, débats et divertissements sénégalais.'],
  ['s10','7tv','7TV','sn','tv','Des entretiens, des reportages et des débats sur la vie au Sénégal.'],
  ['s11','leral','Leral TV','sn','tv','L’actualité du Sénégal en images, avec des reportages et des interviews.'],
  ['s12','rts2','RTS 2','sn','tv','Les programmes de la deuxième chaîne de la Radiodiffusion Télévision Sénégalaise.'],
  ['s5','bein','beIN SPORTS XTRA','sport','ball','Retrouvez des rencontres et des temps forts du sport international.'],
  ['s13','fifa','FIFA+ French','sport','ball','Du football en français, des grands matchs aux histoires des joueurs.'],
  ['s14','lequipe','L’Équipe','sport','ball','Les compétitions, les analyses et les débats de la rédaction sportive.'],
  ['s7','france24','France 24','info','news','L’actualité internationale en français, avec des reportages, des analyses et des débats.'],
  ['s15','africa24','Africa 24','info','news','L’actualité politique, économique et culturelle du continent africain.'],
  ['s16','aljazeera','Al Jazeera','info','news','Journaux, entretiens et reportages sur les grands événements internationaux.'],
  ['s17','sony','Sony One Hits Action','culture','film','Une sélection de films d’action, de thrillers et de films d’aventure.'],
  ['s18','trace','Trace Urban','culture','music','Les clips et les artistes des scènes hip-hop, R&B et afro.'],
  // Three extra channels from the original site use category covers and the supplied campaign logos.
  ['s4','cin','CANAL+','other','film','Un univers de films, de séries et de grands rendez-vous sportifs.',[1740,1954,1998,2005,125]],
  ['s6','fra','TF1','other','tv','Information, fictions et grands divertissements de la chaîne française.',[2168,2328,2014,2023,126]],
  ['s8','ser','Novelas TV','other','film','Les passions, intrigues familiales et rebondissements des telenovelas.',[2582,2775,2052,2070,141]]
].map(([id,key,title,group,kind,copy,crop])=>({
  id,key,title,group,kind,copy,crop,region:group==='sn'?'sn':'world',
  sub:group==='sn'?'Sénégal':({ball:'Sport',news:'Information',film:'Cinéma et séries',music:'Musique',tv:'Généraliste'})[kind]
}));

function stationMark(item) {
  if (!item.crop) {
    const square=['tfm','sentv','walf','2stv','7tv','leral'].includes(item.key);
    return '<img class="'+(square?'square-mark':'')+'" src="assets/chaines/lg-'+item.key+'.webp" alt="" draggable="false" loading="lazy">';
  }
  const [left,right,y1,y2,h]=item.crop, w=right-left;
  const style='width:'+284100/w+'%;height:'+355200/h+'%;left:'+(-100*left/w)+'%;top:'+(-100*y1/h)+'%;transform-origin:'+100*left/2841+'% '+100*y1/3552+'%;transform:skewY('+Math.atan((y1-y2)/(h*1.57))+'rad)';
  return '<span class="poster-mark"><img src="assets/affiche-setane.jpg" width="3072" height="3840" loading="lazy" style="'+style+'" alt="" draggable="false"></span>';
}
function channelArt(item) {
  const cover=(item.crop?'':'ch-')+item.key;
  return '<span class="ch-cover" aria-hidden="true">'+
    '<span class="ch-panel"><img class="ch-art" src="assets/chaines/'+cover+'.webp" loading="lazy" alt="" draggable="false">'+
    '<span class="ch-mark">'+stationMark(item)+'</span></span>'+
    '<svg viewBox="0 0 200 291.0345" class="ch-outline" preserveAspectRatio="none"><use href="#ch-shape"/></svg>'+
    '<span class="ch-badge"><svg viewBox="0 0 24 24"><use href="#ch-'+item.kind+'"/></svg></span></span>';
}
function station(item) {
  return '<button type="button" class="station" aria-label="'+item.title+'" title="'+item.title+'" data-detail="'+item.id+'">'+channelArt(item)+'</button>';
}
function channelRows(collection, overview=false) {
  return stationGroups.map(([id,name])=>{
    const cards=collection.filter(c=>c.group===id);
    if (!cards.length || (overview && id==='other')) return '';
    const arrows=overview&&id==='sn'?'<div class="ch-arrows" hidden><button class="circle" aria-label="Chaînes précédentes" data-slide="-1">'+icon('left')+'</button><button class="circle" aria-label="Chaînes suivantes" data-slide="1">'+icon('right')+'</button></div>':'';
    return '<section class="ch-group ch-'+id+'" aria-label="'+name+'"><div class="ch-heading"><h3>'+name+'</h3>'+arrows+'</div><div class="ch-strip">'+cards.map(station).join('')+'</div></section>';
  }).join('');
}
function mountChannelRows() {
  const host=document.getElementById('stations');
  host.innerHTML=channelRows(stations,true);
  const row=host.querySelector('.ch-sn .ch-strip'), arrows=host.querySelector('.ch-arrows');
  function update(){
    arrows.hidden=row.scrollWidth<=row.clientWidth+1;
    arrows.firstElementChild.disabled=row.scrollLeft<=1;
    arrows.lastElementChild.disabled=row.scrollLeft+row.clientWidth>=row.scrollWidth-1;
  }
  arrows.addEventListener('click',e=>{
    const button=e.target.closest('[data-slide]');
    if (!button)return;
    const gap=row.children[1].offsetLeft-row.children[0].offsetLeft;
    row.scrollBy({left:gap*Number(button.dataset.slide)*Math.max(1,Math.floor(row.clientWidth/gap)-1),behavior:reduced.matches?'instant':'smooth'});
  });
  row.addEventListener('scroll',update,{passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(row);
  else window.addEventListener('resize',update);
  update();
  host.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    const card=e.target.closest('.station');
    if (!card)return;
    const next=e.key==='ArrowRight'?card.nextElementSibling:card.previousElementSibling;
    if(next){e.preventDefault();next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',inline:'nearest',behavior:reduced.matches?'instant':'smooth'});}
  });
}
