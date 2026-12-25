(() => {
'use strict';
const PLAYLISTS={
  iptvOrg:{label:'IPTV-org',url:'https://iptv-org.github.io/iptv/index.m3u',description:'Community-maintained worldwide channel directory.'},
  freeTv:{label:'Free-TV',url:'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8',description:'Free-to-watch channels listed by the Free-TV project.'}
};
let activeSource=localStorage.getItem('xstream-source')||'iptvOrg';
if(!PLAYLISTS[activeSource])activeSource='iptvOrg';
const $=id=>document.getElementById(id);
let channels=[],filtered=[],visible=0,current=null,activePage='home',searchTimer=null,playerHideTimer=null,playRequest=0;
function readStoredArray(key){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value:[];}catch(_){return[];}}
let favorites=new Set(readStoredArray('xstream-favorites'));
let recents=readStoredArray('xstream-recents');
const PAGE_SIZE=60;
const SEASON_END=new Date('2027-01-07T00:00:00');
const SEASON_KEY='xstream-seasonal-enabled';
function seasonalEnabled(){if(Date.now()>SEASON_END.getTime()){localStorage.setItem(SEASON_KEY,'off');return false;}return localStorage.getItem(SEASON_KEY)!=='off';}
function applySeasonal(){document.body.classList.toggle('seasonal-on',seasonalEnabled());const toggle=$('seasonalToggle');if(toggle){toggle.checked=seasonalEnabled();const label=toggle.parentElement.querySelector('.switch-label');if(label)label.textContent=toggle.checked?'On':'Off';}}
function setSeasonal(on){localStorage.setItem(SEASON_KEY,on?'on':'off');applySeasonal();}
const categories=[['Sports','sports'],['Movies','movies'],['News','news'],['Music','music'],['Kids','kids'],['Documentary','documentary'],['Entertainment','entertainment'],['Business','business'],['Education','education'],['Lifestyle','lifestyle'],['Culture','culture'],['Other','other']];
function parseM3U(text){const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/);const out=[];let meta=null;for(const line0 of lines){const line=line0.trim();if(line.startsWith('#EXTINF')){const attrs={};for(const m of line.matchAll(/([\w-]+)="([^"]*)"/g))attrs[m[1]]=m[2];const name=line.slice(line.lastIndexOf(',')+1).trim()||attrs['tvg-name']||'Unknown channel';meta={name,logo:attrs['tvg-logo']||'',group:attrs['group-title']||'Other',country:attrs['tvg-country']||'',language:attrs['tvg-language']||'',id:attrs['tvg-id']||''};}else if(line&&!line.startsWith('#')&&meta){out.push({...meta,url:line,key:meta.id+'|'+meta.name+'|'+line});meta=null;}}return out;}
function categoryOf(c){const s=(c.group+' '+c.name).toLowerCase();if(/sport|football|soccer|basketball|tennis|racing|formula 1|f1/.test(s))return'Sports';if(/movie|cinema|film/.test(s))return'Movies';if(/news|bbc|cnn|al.?jazeera|sky news/.test(s))return'News';if(/music|radio|hits/.test(s))return'Music';if(/kids|cartoon|junior|children/.test(s))return'Kids';if(/docu/.test(s))return'Documentary';if(/business|finance|market/.test(s))return'Business';if(/education|learning/.test(s))return'Education';if(/lifestyle|travel|food|home/.test(s))return'Lifestyle';if(/culture|arts|religion/.test(s))return'Culture';if(/entertainment|variety|general/.test(s))return'Entertainment';const group=(c.group||'').trim();return group||'Other';}
function countryName(c){return c.country.split(/[;,]/)[0].trim()||'International';}
function safe(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function save(){try{localStorage.setItem('xstream-favorites',JSON.stringify([...favorites]));localStorage.setItem('xstream-recents',JSON.stringify(recents));}catch(e){console.warn('X-Stream could not save local preferences:',e);}}
function card(c){const isFav=favorites.has(c.key);return `<div class="channel-card focusable" tabindex="0" data-key="${encodeURIComponent(c.key)}" role="button" aria-label="Watch ${safe(c.name)}"><button class="fav-star" data-fav="${encodeURIComponent(c.key)}" aria-label="Toggle favorite">${isFav?'★':'☆'}</button>${c.logo?`<img loading="lazy" src="${safe(c.logo)}" onerror="this.style.display='none';this.nextElementSibling.style.display='block'">`:''}<span class="fallback-logo" style="display:${c.logo?'none':'block'}">${safe((c.name.match(/[A-Za-z0-9]/)||['L'])[0].toUpperCase())}</span><span class="channel-name">${safe(c.name)}</span></div>`;}
function renderCards(target,list){$(target).innerHTML=list.map(card).join('')||'';}
function renderHome(){ $('channelCount').textContent=channels.length.toLocaleString()+' CHANNELS IN THE LIBRARY';renderCards('recentRow',recents.map(k=>channels.find(c=>c.key===k)).filter(Boolean).slice(0,10));if(!recents.length)$('recentRow').innerHTML='<div class="empty-state">Your recently watched channels will appear here.</div>';renderCards('popularRow',channels.slice(0,12));$('categoryGrid').innerHTML=categories.map(([n])=>`<button class="category-tile" data-category="${n}"><b>${n}</b></button>`).join('');const countries=[...new Set(channels.map(countryName))].filter(x=>x!=='International').sort();$('countryRow').innerHTML=countries.slice(0,24).map(c=>`<button class="country-pill" data-country="${safe(c)}">${safe(c)}</button>`).join('');}
function fillFilters(){const countries=[...new Set(channels.map(countryName))].sort();const cats=[...new Set(channels.map(categoryOf))].sort();$('countryFilter').innerHTML='<option value="">All countries</option>'+countries.map(c=>`<option>${safe(c)}</option>`).join('');$('categoryFilter').innerHTML='<option value="">All categories</option>'+cats.map(c=>`<option>${safe(c)}</option>`).join('');}
function openBrowse(page='live',opts={}){activePage=page;$('homePage').classList.remove('active');$('favoritesPage').classList.remove('active');$('browsePage').classList.add('active');document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));$('browseTitle').textContent=({live:'Live TV',sports:'Sports',movies:'Movies',news:'News',music:'Music'}[page]||'Discover');$('browseEyebrow').textContent=page==='live'?'THE WORLD, LIVE':'EXPLORE';$('browseSub').textContent=page==='live'?'Explore channels from around the world.':`Explore ${page} channels from around the world.`;$('channelSearch').value=opts.search||'';$('countryFilter').value=opts.country||'';$('categoryFilter').value=opts.category||((['sports','movies','news','music'].includes(page))?page[0].toUpperCase()+page.slice(1):'');applyFilters();}
function applyFilters(){const q=$('channelSearch').value.toLowerCase().trim(),country=$('countryFilter').value,cat=$('categoryFilter').value;filtered=channels.filter(c=>(!q||(c.name+' '+c.group+' '+countryName(c)).toLowerCase().includes(q))&&(!country||countryName(c)===country)&&(!cat||categoryOf(c).toLowerCase()===cat.toLowerCase()));visible=0;$('channelGrid').innerHTML='';appendMore();$('emptyState').hidden=filtered.length>0;$('loadMoreWrap').style.display=filtered.length?'block':'none';$('filterChips').innerHTML=[country,cat].filter(Boolean).map(v=>`<button class="chip active" data-clear="${v}">${safe(v)} ×</button>`).join('')+`<span class="chip">${filtered.length.toLocaleString()} channels</span>`;}
function appendMore(){const batch=filtered.slice(visible,visible+PAGE_SIZE);$('channelGrid').insertAdjacentHTML('beforeend',batch.map(card).join(''));visible+=batch.length;$('loadMoreWrap').style.display=visible<filtered.length?'block':'none';}
function showFavorites(){activePage='favorites';$('homePage').classList.remove('active');$('browsePage').classList.remove('active');$('favoritesPage').classList.add('active');document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page==='favorites'));const list=[...favorites].map(k=>channels.find(c=>c.key===k)).filter(Boolean);renderCards('favoritesGrid',list);$('favoritesEmpty').style.display=list.length?'none':'block';}
function toggleFavorite(key){if(favorites.has(key))favorites.delete(key);else favorites.add(key);save();if(activePage==='favorites')showFavorites();else if(activePage==='live'||['sports','movies','news','music'].includes(activePage))applyFilters();else renderHome();if(current&&current.key===key)$('playerFav').textContent=favorites.has(key)?'★':'☆';}
function showPlayerControls(){const shade=$('playerShade');if(!shade)return;shade.classList.add('controls-visible');clearTimeout(playerHideTimer);playerHideTimer=setTimeout(()=>{if(!$('player').classList.contains('hidden'))shade.classList.remove('controls-visible');},5000);}
function play(c){if(!c)return;current=c;const request=++playRequest;$('player').classList.remove('hidden');$('playerTitle').textContent=c.name;$('playerMeta').textContent=[countryName(c),categoryOf(c)].join(' • ');$('playerFav').textContent=favorites.has(c.key)?'★ Save':'☆ Save';const video=$('video');video.pause();video.removeAttribute('src');video.load();$('playerMessage').textContent='Connecting…';$('playPause').textContent='Ⅱ Pause';showPlayerControls();setTimeout(()=>$('playerBack').focus(),80);video.src=c.url;video.play().then(()=>{if(request===playRequest)$('playerMessage').textContent='';}).catch(()=>{if(request===playRequest)$('playerMessage').textContent='This stream may be offline or unsupported. Try another channel.';});recents=[c.key,...recents.filter(k=>k!==c.key)].slice(0,20);save();}
function closePlayer(){clearTimeout(playerHideTimer);playRequest++;const v=$('video');v.pause();v.removeAttribute('src');v.load();$('player').classList.add('hidden');$('playerShade').classList.remove('controls-visible');current=null;setTimeout(()=>{const active=document.querySelector('.nav-item.active')||$('heroBrowse');if(active)active.focus();},80);}
function isFullscreen(){return !!(document.fullscreenElement||document.webkitFullscreenElement||document.mozFullScreenElement||document.msFullscreenElement);}
async function toggleFullscreen(){
  const target=$('player');
  try{
    if(isFullscreen()){
      const exit=document.exitFullscreen||document.webkitExitFullscreen||document.mozCancelFullScreen||document.msExitFullscreen;
      if(exit)await exit.call(document);
    }else{
      const enter=target.requestFullscreen||target.webkitRequestFullscreen||target.webkitRequestFullScreen||target.mozRequestFullScreen||target.msRequestFullscreen;
      if(enter)await enter.call(target);
      else {toast('X-Stream is already using the full available screen.');return;}
    }
  }catch(err){console.warn('Fullscreen change was blocked:',err);toast('Fullscreen is not available in this browser.');}
  updateFullscreenButton();showPlayerControls();
}
function updateFullscreenButton(){const button=$('playerFullscreen');if(!button)return;const active=isFullscreen();button.textContent=active?'Exit full':'Fullscreen';button.setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen');}
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200);}
function showSearch(){ $('searchOverlay').classList.remove('hidden');$('globalSearch').value='';$('searchResults').innerHTML='';setTimeout(()=>$('globalSearch').focus(),100);}
function searchGlobal(q){const results=q?channels.filter(c=>(c.name+' '+countryName(c)+' '+c.group).toLowerCase().includes(q.toLowerCase())).slice(0,12):[];$('searchResults').innerHTML=results.map(c=>`<button class="search-result" data-key="${encodeURIComponent(c.key)}"><b>${safe(c.name)}</b><small>${safe(countryName(c))} · ${safe(categoryOf(c))}</small></button>`).join('')|| (q?'<div class="empty-state">No matching channels.</div>':'');}
async function loadChannels(){
  const source=PLAYLISTS[activeSource]||PLAYLISTS.iptvOrg;
  const selector=$('sourceSelect');
  if(selector)selector.value=activeSource;
  const sourceLabel=$('sourceDescription');
  if(sourceLabel)sourceLabel.textContent=source.description;
  toast('Loading '+source.label+' channel library…');
  $('channelCount').textContent='CONNECTING TO '+source.label.toUpperCase();
  try{
    const response=await fetch(source.url,{cache:'no-store'});
    if(!response.ok)throw new Error('Playlist request failed: '+response.status);
    const text=await response.text();
    const loaded=parseM3U(text);
    if(!loaded.length)throw new Error('No channels were found in the '+source.label+' playlist.');
    channels=loaded;
    fillFilters();
    renderHome();
    if(activePage==='live'||['sports','movies','news','music'].includes(activePage))applyFilters();
    toast(source.label+' ready · '+channels.length.toLocaleString()+' channels');
  }catch(e){
    console.error(e);
    $('channelCount').textContent='CHANNEL LIST COULD NOT LOAD';
    $('channelGrid').innerHTML='';
    $('emptyState').hidden=false;
    $('emptyState').textContent='Could not load '+source.label+'. Check your TV internet connection and choose Settings → Refresh.';
    toast('Could not load '+source.label+'. Check your connection.');
  }
}
function initClock(){const tick=()=>{$('clock').textContent=new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});};tick();setInterval(tick,30000);}
// Delegated interactions work with TV remotes and pointer devices.
document.addEventListener('click',e=>{const fav=e.target.closest('[data-fav]');if(fav){e.stopPropagation();toggleFavorite(decodeURIComponent(fav.dataset.fav));return;}const ch=e.target.closest('[data-key]');if(ch){const c=channels.find(x=>x.key===decodeURIComponent(ch.dataset.key));if(c)play(c);return;}const page=e.target.closest('[data-page]');if(page){const p=page.dataset.page;if(p==='home'){activePage='home';$('browsePage').classList.remove('active');$('favoritesPage').classList.remove('active');$('homePage').classList.add('active');document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page==='home'));}else if(p==='favorites')showFavorites();else openBrowse(p);return;}const cat=e.target.closest('[data-category]');if(cat){openBrowse('live',{category:cat.dataset.category});return;}const country=e.target.closest('[data-country]');if(country){openBrowse('live',{country:country.dataset.country});return;}const clear=e.target.closest('[data-clear]');if(clear){if($('countryFilter').value===clear.dataset.clear)$('countryFilter').value='';if($('categoryFilter').value===clear.dataset.clear)$('categoryFilter').value='';applyFilters();return;}const close=e.target.closest('[data-close]');if(close){$(close.dataset.close).classList.add('hidden');return;}});
document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>{const p=b.dataset.page;if(p==='home'){document.querySelector('[data-page="home"]').click();}else if(p==='favorites')showFavorites();else openBrowse(p);}));
$('heroBrowse').onclick=()=>openBrowse('live');$('heroContinue').onclick=()=>{const c=channels.find(x=>x.key===recents[0]);if(c)play(c);else toast('Watch a channel to start your history.');};$('searchOpen').onclick=showSearch;$('settingsOpen').onclick=()=>$('settingsOverlay').classList.remove('hidden');$('playerBack').onclick=closePlayer;$('playPause').onclick=()=>{const v=$('video');if(v.paused){v.play().then(()=>$('playerMessage').textContent='').catch(()=>$('playerMessage').textContent='Playback could not start.');$('playPause').textContent='Ⅱ Pause';}else{v.pause();$('playPause').textContent='▶ Play';}showPlayerControls();};$('playerFav').onclick=()=>{if(current){toggleFavorite(current.key);$('playerFav').textContent=favorites.has(current.key)?'★ Saved':'☆ Save';showPlayerControls();}};$('nextChannel').onclick=()=>{if(!current||!channels.length)return;const i=channels.findIndex(c=>c.key===current.key);play(channels[(i+1)%channels.length]);};$('playerFullscreen').onclick=toggleFullscreen;document.addEventListener('fullscreenchange',updateFullscreenButton);document.addEventListener('webkitfullscreenchange',updateFullscreenButton);$('refreshBtn').onclick=loadChannels;const sourceSelect=$('sourceSelect');if(sourceSelect){sourceSelect.value=activeSource;sourceSelect.addEventListener('change',e=>{activeSource=PLAYLISTS[e.target.value]?e.target.value:'iptvOrg';try{localStorage.setItem('xstream-source',activeSource);}catch(_){}loadChannels();});}const seasonalToggle=$('seasonalToggle');if(seasonalToggle)seasonalToggle.addEventListener('change',e=>setSeasonal(e.target.checked));$('loadMore').onclick=appendMore;$('channelSearch').addEventListener('input',applyFilters);$('countryFilter').onchange=applyFilters;$('categoryFilter').onchange=applyFilters;$('globalSearch').addEventListener('input',e=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>searchGlobal(e.target.value),120);});
// Player overlays appear on entry and whenever the viewer interacts, then fade away after five seconds.
$('player').addEventListener('pointermove',showPlayerControls);
$('player').addEventListener('pointerdown',e=>{if(e.target===$('video'))showPlayerControls();});
$('video').addEventListener('play',()=>{$('playPause').textContent='Ⅱ Pause';});
$('video').addEventListener('pause',()=>{$('playPause').textContent='▶ Play';});$('video').addEventListener('error',()=>{if(current)$('playerMessage').textContent='This stream could not be played. It may be offline or unsupported.';});$('video').addEventListener('playing',()=>{$('playerMessage').textContent='';});
// TV remote support: spatial D-pad movement, OK/Enter, Back and media keys.
function visibleFocusable(){return [...document.querySelectorAll('button:not(:disabled),[tabindex="0"],input,select')].filter(el=>{if(el.closest('.hidden'))return false;if(el.offsetParent===null)return false;return getComputedStyle(el).visibility!=='hidden';});}
function moveFocus(direction){const current=document.activeElement;const typing=current&&(current.tagName==='INPUT'||current.tagName==='TEXTAREA'||current.tagName==='SELECT');if(typing)return false;const all=visibleFocusable();if(!all.length)return false;if(!current||current===document.body||!all.includes(current)){const first=document.querySelector('.nav-item.active')||all[0];first.focus();return true;}const a=current.getBoundingClientRect();const ax=a.left+a.width/2,ay=a.top+a.height/2;let best=null,bestScore=Infinity;for(const el of all){if(el===current)continue;const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const dx=x-ax,dy=y-ay;let primary,secondary;if(direction==='left'){if(dx>=-2)continue;primary=-dx;secondary=Math.abs(dy);}else if(direction==='right'){if(dx<=2)continue;primary=dx;secondary=Math.abs(dy);}else if(direction==='up'){if(dy>=-2)continue;primary=-dy;secondary=Math.abs(dx);}else{if(dy<=2)continue;primary=dy;secondary=Math.abs(dx);}const score=primary+secondary*2.15;if(score<bestScore){bestScore=score;best=el;}}if(best){best.focus();best.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'});return true;}return false;}
function closeTopLayer(){if(!$('searchOverlay').classList.contains('hidden')){$('searchOverlay').classList.add('hidden');$('searchOpen').focus();return true;}if(!$('settingsOverlay').classList.contains('hidden')){$('settingsOverlay').classList.add('hidden');$('settingsOpen').focus();return true;}if(!$('player').classList.contains('hidden')){closePlayer();return true;}if(activePage!=='home'){document.querySelector('[data-page="home"]').click();document.querySelector('.nav-item.active').focus();return true;}return false;}
document.addEventListener('keydown',e=>{
  const key=e.key,code=e.keyCode,active=document.activeElement;
  const isTextEntry=!!(active&&(active.tagName==='INPUT'||active.tagName==='TEXTAREA'||active.isContentEditable));
  // Backspace must edit text in search/input fields; it is only a Back key outside them.
  if((key==='Backspace'||code===8)&&isTextEntry)return;
  // Let the browser handle Escape when it is exiting native fullscreen.
  if((key==='Escape'||code===27)&&isFullscreen())return;
  const back=key==='Escape'||key==='Backspace'||key==='BrowserBack'||key==='XF86Back'||key==='Back'||code===10009||code===27||code===8;
  const playerOpen=!$('player').classList.contains('hidden');
  if(back){e.preventDefault();closeTopLayer();return;}
  if(playerOpen){
    if(key===' '||key==='MediaPlayPause'||code===415){e.preventDefault();$('playPause').click();return;}
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(key))showPlayerControls();
    return;
  }
  if(!isTextEntry){
    const directions={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Left:'left',Right:'right',Up:'up',Down:'down'};
    const dir=directions[key]||(code===37?'left':code===39?'right':code===38?'up':code===40?'down':null);
    if(dir){e.preventDefault();moveFocus(dir);return;}
  }
  if((key==='Enter'||key==='NumpadEnter'||code===13)&&active&&active.classList.contains('channel-card')){e.preventDefault();active.click();}
});
// Register Samsung media keys where the TV exposes the Tizen TV Input Device API.
try{if(window.tizen&&tizen.tvinputdevice){['MediaPlayPause','MediaPlay','MediaPause','MediaStop','MediaFastForward','MediaRewind'].forEach(k=>{try{tizen.tvinputdevice.registerKey(k);}catch(_){}});}}catch(_){}
window.addEventListener('load',()=>{applySeasonal();initClock();$('homePage').classList.add('active');loadChannels();setTimeout(()=>{const first=document.querySelector('.nav-item.active');if(first)first.focus();},450);});
})();
