/* V2.2.8.72: local Google service directory, search and pinned shortcuts. */
(()=>{'use strict';
const wrap=document.querySelector('#googleAppsWrap'),button=document.querySelector('#googleAppsButton'),panel=document.querySelector('#googleAppsPanel'),grid=document.querySelector('#googleAppsGrid');
if(!wrap||!button||!panel||!grid)return;
const apps=[["帳戶", "Account", "https://myaccount.google.com/", "account"], ["Google 搜尋", "Search", "https://www.google.com/", "search"], ["Gmail", "Gmail", "https://mail.google.com/", "gmail"], ["地圖", "Maps", "https://maps.google.com/", "maps"], ["YouTube", "YouTube", "https://www.youtube.com/", "youtube"], ["雲端硬碟", "Drive", "https://drive.google.com/", "drive"], ["日曆", "Calendar", "https://calendar.google.com/", "calendar"], ["翻譯", "Translate", "https://translate.google.com/", "translate"], ["相簿", "Photos", "https://photos.google.com/", "photos"], ["文件", "Docs", "https://docs.google.com/", "docs"], ["試算表", "Sheets", "https://sheets.google.com/", "sheets"], ["Keep", "Keep", "https://keep.google.com/", "keep"], ["Meet", "Meet", "https://meet.google.com/", "meet"], ["Chat", "Chat", "https://chat.google.com/", "chat"], ["簡報", "Slides", "https://slides.google.com/", "slides"], ["表單", "Forms", "https://forms.google.com/", "forms"], ["Classroom", "Classroom", "https://classroom.google.com/", "classroom"], ["地球", "Earth", "https://earth.google.com/web/", "earth"], ["新聞", "News", "https://news.google.com/", "news"], ["財經", "Finance", "https://www.google.com/finance/", "finance"], ["圖書", "Books", "https://books.google.com/", "books"], ["Google One", "Google One", "https://one.google.com/", "one"], ["Play", "Play", "https://play.google.com/store", "play"], ["購物", "Shopping", "https://shopping.google.com/", "shopping"], ["藝術與文化", "Arts & Culture", "https://artsandculture.google.com/", "arts"], ["我的活動", "My Activity", "https://myactivity.google.com/", "activity"], ["聯絡人", "Contacts", "https://contacts.google.com/", "contacts"], ["尋找裝置", "Find Hub", "https://www.google.com/android/find/", "findhub"], ["廣告", "Google Ads", "https://ads.google.com/", "ads"], ["趨勢", "Trends", "https://trends.google.com/", "trends"], ["字型", "Fonts", "https://fonts.google.com/", "fonts"], ["雲端平台", "Google Cloud", "https://cloud.google.com/", "cloud"]];
// Unbranded local text badges; no product logo or Google account access.
const badges="AC SE GM MA YT DR CA TR PH DO SH KE ME CH SL FO CL EA NE FI BO ON PL SP AR MY CO FH AD TN FT GC".split(" ");
const labels={
 'zh-TW':['常用 Google 應用','更多 Google 應用','置頂服務','搜尋 Google 服務…','找不到相符的服務','置頂','取消置頂','無法儲存置頂設定，請稍後重試','新分頁','搜尋結果','Google 應用程式'],
 'zh-CN':['常用 Google 应用','更多 Google 应用','置顶服务','搜索 Google 服务…','找不到匹配的服务','置顶','取消置顶','无法保存置顶设置，请稍后重试','新标签页','搜索结果','Google 应用程序'],
 en:['Google apps','More from Google','Pinned apps','Search Google apps…','No matching apps','Pin','Unpin','Could not save pinned apps. Try again.','New tab','Search results','Google apps'],
 ja:['Google アプリ','その他の Google アプリ','固定したアプリ','Google アプリを検索…','一致するアプリがありません','固定','固定解除','固定の設定を保存できませんでした','新しいタブ','検索結果','Google アプリ'],
 ko:['Google 앱','더 많은 Google 앱','고정된 앱','Google 앱 검색…','일치하는 앱 없음','고정','고정 해제','고정 설정을 저장하지 못했습니다','새 탭','검색 결과','Google 앱'],
 fr:['Applications Google','Autres applications','Applications épinglées','Rechercher des applications…','Aucune application trouvée','Épingler','Désépingler','Impossible de sauvegarder les favoris','Nouvel onglet','Résultats','Applications Google'],
 de:['Google-Apps','Weitere Google-Apps','Angeheftete Apps','Google-Apps suchen…','Keine passenden Apps','Anheften','Lösen','Angeheftete Apps konnten nicht gespeichert werden','Neuer Tab','Suchergebnisse','Google-Apps'],
 es:['Aplicaciones Google','Más aplicaciones','Aplicaciones fijadas','Buscar aplicaciones…','No hay resultados','Fijar','Desfijar','No se pudieron guardar las aplicaciones fijadas','Nueva pestaña','Resultados','Aplicaciones Google'],
 'pt-BR':['Apps do Google','Mais apps','Apps fixados','Pesquisar apps…','Nenhum app encontrado','Fixar','Desafixar','Não foi possível salvar os apps fixados','Nova guia','Resultados','Apps do Google']
};
const search=document.createElement('input');
search.type='search';search.className='googleAppsSearch';search.autocomplete='off';
search.setAttribute('aria-controls','googleAppsGrid');
const status=document.createElement('p');status.className='googleAppsStatus';status.setAttribute('role','status');status.hidden=true;
const scroll=grid.parentElement;panel.prepend(search,status);
const storage=globalThis.chrome?.storage?.local;
const prefix='googleAppsPinned71:';
const keys=apps.map(app=>prefix+app[3]);
const pinned=new Set(),pending=new Set();
let ready=false,failed=false;
const initializingChanges=new Map();
const norm=value=>String(value).normalize('NFKC').toLowerCase().trim();
function locale(){return window.workspaceI18n?.getLocale?.()||'zh-TW'}
function words(){return labels[locale()]||labels.en}
function close(){panel.hidden=true;button.setAttribute('aria-expanded','false')}
function place(){
 if(panel.hidden)return;
 const margin=8,gap=8,r=button.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
 const below=vh-r.bottom-gap-margin,above=r.top-gap-margin;
 const useAbove=below<240&&above>below;
 const available=useAbove?above:below;
 const height=Math.max(0,Math.min(480,available>=180?available:vh-2*margin));
 // clientWidth excludes the vertical scrollbar; CSS viewport units do not.
 panel.style.width=Math.max(0,Math.min(344,vw-2*margin))+'px';
 panel.style.maxHeight=height+'px';
 const width=panel.offsetWidth;
 panel.style.left=Math.max(margin,Math.min(r.right-width+48,vw-width-margin))+'px';
 panel.style.top=Math.max(margin,Math.min(useAbove?r.top-gap-panel.offsetHeight:r.bottom+gap,vh-panel.offsetHeight-margin))+'px';
}
function show(){search.value='';scroll.scrollTop=0;panel.hidden=false;button.setAttribute('aria-expanded','true');render();place();search.focus()}
function updateStatus(){status.hidden=!failed;status.textContent=failed?words()[7]:''}
function heading(title){const h=document.createElement('h3');h.className='googleAppsHeading';h.textContent=title;grid.append(h)}
function makeTile(app,l,zh){
 const [zhname,enname,url,icon]=app,name=zh?zhname:enname,isPinned=pinned.has(icon);
 const tile=document.createElement('div');tile.className='googleAppTile';
 const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.className='googleAppItem';a.title=name;a.setAttribute('aria-label',name+' ('+l[8]+')');a.dataset.appKey=icon;a.dataset.control='link';
 const badge=document.createElement('span');badge.className='googleAppBadge';badge.textContent=badges[apps.indexOf(app)];badge.setAttribute('aria-hidden','true');
 const label=document.createElement('span');label.className='googleAppName';label.textContent=name;
 a.append(badge,label);a.addEventListener('click',close);a.addEventListener('auxclick',e=>{if(e.button===1)close()});
 const pin=document.createElement('button');pin.type='button';pin.className='googleAppPin';pin.dataset.appKey=icon;pin.dataset.control='pin';pin.textContent=isPinned?'★':'☆';pin.disabled=!ready;pin.setAttribute('aria-busy',String(pending.has(icon)));pin.setAttribute('aria-pressed',String(isPinned));pin.title=(isPinned?l[6]:l[5])+' '+name;pin.setAttribute('aria-label',pin.title);
 pin.addEventListener('click',()=>toggle(icon));
 tile.append(a,pin);grid.append(tile);
}
function render(){
 const l=words(),zh=/^zh/.test(locale()),focus=document.activeElement,focusKey=grid.contains(focus)?focus.dataset.appKey:null,control=focusKey?focus.dataset.control:null;
 search.placeholder=l[3];search.setAttribute('aria-label',l[3]);button.setAttribute('aria-label',l[10]);button.title=l[10];panel.setAttribute('aria-label',l[10]);updateStatus();
 const query=norm(search.value),tokens=query.split(/\s+/).filter(Boolean);
 const matches=apps.filter(app=>tokens.every(t=>norm(app.join(' ')).includes(t)));
 const favorites=matches.filter(a=>pinned.has(a[3])),others=matches.filter(a=>!pinned.has(a[3]));
 grid.replaceChildren();
 if(favorites.length){heading(l[2]);favorites.forEach(a=>makeTile(a,l,zh))}
 if(query){
  if(others.length){heading(l[9]);others.forEach(a=>makeTile(a,l,zh))}
 }else{
  const common=others.filter(a=>apps.indexOf(a)<12),more=others.filter(a=>apps.indexOf(a)>=12);
  if(common.length){heading(l[0]);common.forEach(a=>makeTile(a,l,zh))}
  if(more.length){heading(l[1]);more.forEach(a=>makeTile(a,l,zh))}
 }
 if(!matches.length){const empty=document.createElement('p');empty.className='googleAppsEmpty';empty.textContent=l[4];grid.append(empty)}
 if(focusKey){const next=grid.querySelector('[data-app-key="'+focusKey+'"][data-control="'+control+'"]');if(next&&!next.disabled)next.focus({preventScroll:true});else if(!panel.hidden)search.focus({preventScroll:true})}
}
async function toggle(icon){
 if(!ready||pending.has(icon)||!apps.some(a=>a[3]===icon))return;
 const value=!pinned.has(icon);pending.add(icon);
 try{
  // Share the restore lock so a pin edit cannot interleave with a backup snapshot/commit.
  await WorkspaceStorage68.exclusive(async()=>{
   const journal='workspaceV2RestoreJournal261';
   const stored=await storage.get([journal,prefix+icon]);
   if(stored[journal]?.phase==='pending')throw Error('正在驗證還原，請稍後再試');
   if(value)await storage.set({[prefix+icon]:true});else await storage.remove(prefix+icon);
  });
  failed=false;
 }catch(e){failed=true;console.warn('Google app pin save failed',e)}
 finally{pending.delete(icon);render()}
}
function changed(changes,area){
 if(area!=='local')return;
 let touched=false;
 for(const key of keys){if(!Object.hasOwn(changes,key))continue;const icon=key.slice(prefix.length);const value=changes[key].newValue===true;if(!ready)initializingChanges.set(icon,value);if(value)pinned.add(icon);else pinned.delete(icon);touched=true}
 if(touched)render();
}
async function init(){
 if(!storage){failed=true;render();return}
 try{chrome.storage.onChanged.addListener(changed);const stored=await storage.get(keys);for(const key of keys){const icon=key.slice(prefix.length);const value=initializingChanges.has(icon)?initializingChanges.get(icon):stored[key]===true;if(value)pinned.add(icon);else pinned.delete(icon)}initializingChanges.clear();ready=true}
 catch(e){failed=true;console.warn('Google app pin load failed',e)}
 render();
}
button.addEventListener('click',e=>{e.stopPropagation();panel.hidden?show():close()});
search.addEventListener('input',()=>{scroll.scrollTop=0;render()});
document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!wrap.contains(e.target))close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();close();button.focus()}});
window.addEventListener('resize',place);window.addEventListener('scroll',place,{passive:true});
window.addEventListener('workspace-locale-change',render);render();init();
})();
