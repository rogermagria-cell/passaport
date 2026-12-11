'use strict';
const byId = id => document.getElementById(id);
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const flag = code => '<svg class="flag" aria-hidden="true"><use href="flags.svg#'+code+'"/></svg>';
const players = ['Roger','Sergi'];
const names = new Intl.DisplayNames('ca', {type:'region'});
const special = {VA:'Ciutat del Vaticà',CZ:'Txèquia'};
const nameOf = code => special[code] || names.of(code);
const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('ca').trim();
let visits, countries, shapes, filter='Tots', currentPlayer, selected, busy=false, revision=0;
let scale=1, centerX=500, centerY=212.5, drag=null, didDrag=false, mapCountry;
const group = code => visits.Roger.includes(code) ? (visits.Sergi.includes(code)?'both':'roger') : visits.Sergi.includes(code)?'sergi':'';
const label = {both:'Tots dos',roger:'Roger',sergi:'Sergi'};
const dot = owner => '<i aria-hidden="true" class="dot '+owner+'"></i>';
function notify(msg) {
  byId('toast').textContent=msg; byId('toast').hidden=false;
  clearTimeout(notify.timer); notify.timer=setTimeout(()=>byId('toast').hidden=true,2900);
}
function surface() {
  const map=location.hash==='#mapa';
  byId('score-view').hidden=map; byId('map-view').hidden=!map;
  for(const [id,on] of [['nav-duel',!map],['nav-map',map]]) {
    if(on) byId(id).setAttribute('aria-current','page'); else byId(id).removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange',()=>{surface();window.scrollTo(0,0)});
function globeArt(){
  return '<svg class="artglobe" viewBox="0 0 240 240" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.1"><circle cx="120" cy="120" r="115"/><ellipse cx="120" cy="120" rx="74" ry="115"/><ellipse cx="120" cy="120" rx="31" ry="115"/><ellipse cx="120" cy="120" rx="115" ry="38"/><ellipse cx="120" cy="120" rx="115" ry="81"/><path d="M5 120h230M120 5v230"/></g></svg>';
}
function buildCards() {
  byId('players').innerHTML=players.map((p,i)=>{
    const count=visits[p].length, pct=count/countries.length*100;
    return '<article class="ticket '+p.toLowerCase()+'"><div class="ticket-main">'+globeArt()+
      '<svg class="flight" aria-hidden="true" viewBox="0 0 140 70"><path d="M1 65C43 60 77 52 61 39S51 70 88 39l34-29" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4"/><use href="#plane" x="112" y="0" width="21" height="21"/></svg>'+
      '<img class="portrait" src="'+p.toLowerCase()+'.png" alt="'+p+'"><div class="ticket-copy"><h2>'+p+'</h2><strong>'+count+'</strong><span>països visitats</span></div></div>'+
      '<div class="ticket-foot"><button class="add" data-player="'+p+'">'+icon('plus')+'Afegir país</button><div class="progress"><b>'+pct.toLocaleString('ca',{maximumFractionDigits:1})+'% del món</b><div><i style="width:'+pct+'%"></i></div></div></div></article>'+(i===0?'<span class="versus" aria-label="contra">VS</span>':'');
  }).join('');
}
function drawList(){
  const both=countries.filter(c=>group(c.code)==='both').length;
  const all=countries.filter(c=>group(c.code)).length;
  byId('unique').innerHTML=icon('pin')+'<b>'+all+'</b> països diferents';
  const totals={'Tots':all,Roger:visits.Roger.length,Sergi:visits.Sergi.length,'En comú':both};
  byId('filters').innerHTML=Object.entries(totals).map(([f,n])=>'<button data-filter="'+f+'" aria-pressed="'+(filter===f)+'">'+(players.includes(f)?dot(f.toLowerCase()):'')+f+' <small>'+n+'</small></button>').join('');
  byId('country-list').innerHTML=countries.filter(c=>filter==='Tots'?group(c.code):filter==='En comú'?group(c.code)==='both':visits[filter].includes(c.code)).map(c=>{
    const g=group(c.code);
    return '<li>'+flag(c.code)+'<div class="country-name"><b>'+nameOf(c.code)+'</b><small>'+c.region+'</small></div><div class="owners" aria-label="'+label[g]+'" title="'+label[g]+'">'+(g!=='sergi'?'<span class="r">R</span>':'')+(g!=='roger'?'<span class="s">S</span>':'')+'</div></li>';
  }).join('');
}
function render(){
  const diff=visits.Roger.length-visits.Sergi.length;
  byId('leader').textContent=diff===0?'Empat a '+visits.Roger.length:(diff>0?'Roger':'Sergi')+' al capdavant';
  buildCards();drawList();paintMap();
}
function showChoices(){
  const q=fold(byId('query').value);
  const items=countries.filter(c=>(fold(nameOf(c.code)).includes(q)||(c.code==='CZ'&&'republica txeca'.includes(q)))&&!visits[currentPlayer].includes(c.code));
  byId('choices').innerHTML=items.map(c=>'<button data-country="'+c.code+'" aria-pressed="'+(selected===c.code)+'">'+flag(c.code)+'<b>'+nameOf(c.code)+'</b><span>'+(selected===c.code?'✓':'+')+'</span></button>').join('')||'<p>Cap país disponible amb aquesta cerca.</p>';
  byId('confirm').disabled=!selected||busy;byId('selection').textContent=selected?nameOf(selected):'';
}
function openPicker(p){
  currentPlayer=p;selected=null;byId('query').value='';
  byId('who').innerHTML=dot(p.toLowerCase())+'Passaport '+(p==='Roger'?'d’en Roger':'d’en Sergi');
  showChoices();byId('picker').showModal();byId('query').focus();byId('choices').scrollTop=0;
}
byId('players').addEventListener('click',e=>{const b=e.target.closest('[data-player]');if(b)openPicker(b.dataset.player)});
byId('filters').addEventListener('click',e=>{const b=e.target.closest('button');if(b){filter=b.dataset.filter;drawList();byId('filters').querySelector('[aria-pressed=true]').focus()}});
byId('query').addEventListener('input',()=>{selected=null;showChoices()});
byId('choices').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!busy){selected=b.dataset.country;showChoices();byId('confirm').focus()}});
byId('cancel').onclick=()=>byId('picker').close();
byId('picker').addEventListener('click',e=>{if(e.target===byId('picker')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});
byId('confirm').onclick=()=>{
  if(!selected)return;
  const url=PassaportShared.link(currentPlayer,selected);
  window.open(url,'_blank','noopener');
  byId('picker').close();
  notify('Confirma la visita a GitHub per actualitzar el marcador.');
  pendingReturn=true;
};
const project=(lon,lat)=>[500+lon*2.7*(1-.18*(Math.abs(lat)/90)**2),244-lat*2.7];
const tiny=new Set('AD AG BB BH DM FM GD KI KN LC LI MC MH MT MU MV NR PW SC SG SM ST TO TV VC VA WS'.split(' '));
function paintMap(){
  const fill=id=>({roger:'#8969d3',sergi:'#f29959',both:'url(#stripes)'})[group(id)]||'#d9dbcc';
  const paths=shapes.map(s=>'<path data-id="'+s.id+'" fill="'+fill(s.id)+'" d="'+s.d+'"/>').join('');
  const ids=new Set(shapes.map(s=>s.id));
  const dots=countries.filter(c=>(!ids.has(c.code)||tiny.has(c.code))&&group(c.code)).map(c=>{
    const [x,y]=project(c.lon,c.lat);
    return '<circle data-id="'+c.code+'" cx="'+x+'" cy="'+y+'" r="'+Math.max(.4,2.9/scale)+'" fill="'+fill(c.code)+'"/>';
  }).join('');
  byId('land').innerHTML=paths+dots;
  if(mapCountry)mapInfo(mapCountry);
}
function mapInfo(code){
  const c=countries.find(c=>c.code===code);if(!c)return;
  mapCountry=code;byId('map-info').textContent=nameOf(code)+' · '+(label[group(code)]||'Pendent de visitar');
}
function updateMap(){
  const w=1000/scale,h=425/scale;
  centerX=Math.min(1000-w/2,Math.max(w/2,centerX));centerY=Math.min(425-h/2,Math.max(h/2,centerY));
  byId('map').setAttribute('viewBox',[centerX-w/2,centerY-h/2,w,h].join(' '));
  byId('reset').textContent=scale.toLocaleString('ca',{maximumFractionDigits:1})+'×';
  byId('plusmap').disabled=scale>=16;byId('minus').disabled=scale<=1;
  byId('land').querySelectorAll('circle').forEach(el=>el.setAttribute('r',Math.max(.4,2.9/scale)));
}
function zoom(f){scale=Math.max(1,Math.min(16,scale*f));updateMap()}
byId('plusmap').onclick=()=>zoom(2);byId('minus').onclick=()=>zoom(.5);byId('reset').onclick=()=>{scale=1;updateMap()};
const map=byId('map');
map.addEventListener('pointerover',e=>{if(!drag&&e.target.dataset.id)mapInfo(e.target.dataset.id)});
map.addEventListener('pointerdown',e=>{didDrag=false;drag={x:e.clientX,y:e.clientY,cx:centerX,cy:centerY,id:e.pointerId,code:e.target.dataset.id};map.setPointerCapture(e.pointerId)});
map.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)didDrag=true;const mult=1/map.getScreenCTM().a;centerX=drag.cx-dx*mult;centerY=drag.cy-dy*mult;updateMap()});
map.addEventListener('pointerup',()=>{if(drag&&!didDrag)mapInfo(drag.code);drag=null});
map.addEventListener('pointercancel',()=>drag=null);
async function getJSON(url){const res=await fetch(url);if(!res.ok)throw new Error();return res.json()}
let pendingReturn=false;
async function init(){
  surface();
  try{
    let seed;
    [countries,shapes,seed]=await Promise.all([getJSON('countries.json'),getJSON('world.json'),getJSON('visites.json')]);
    visits=PassaportShared.configure(seed,countries);
    countries.sort((a,b)=>nameOf(a.code).localeCompare(nameOf(b.code),'ca'));render();updateMap();sync();
  }catch{byId('error').hidden=false;byId('error').textContent='No s’ha pogut carregar el passaport. Torna a carregar la pàgina.'}
}
async function sync(){
  if(!visits||document.hidden)return;
  try{
    const force=pendingReturn;pendingReturn=false;
    const fresh=await PassaportShared.refresh(force);
    if(!fresh)return;
    byId('error').hidden=true;
    if(JSON.stringify(fresh)===JSON.stringify(visits))return;
    visits=fresh;render();
    if(byId('picker').open){if(visits[currentPlayer].includes(selected))selected=null;showChoices()}
  }catch{
    byId('error').hidden=false;
    byId('error').textContent='No s’ha pogut actualitzar el marcador compartit. Es mostra l’última llista disponible.';
  }
}
document.addEventListener('visibilitychange',sync);window.addEventListener('focus',sync);setInterval(sync,90000);init();
