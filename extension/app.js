
(()=>{'use strict';
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const defaults={version:2,privacy:{remoteSuggestions:false,remoteFavicons:false},spaces:[{id:'work',name:'日常工作',icon:'💼',groups:[{id:'general',name:'全部常用',subs:[]}],quick:[]},{id:'design',name:'設計創作',icon:'🎨',groups:[{id:'general',name:'設計工具',subs:[{id:'resources',name:'素材資源'},{id:'fonts',name:'字型'}]}],quick:[]},{id:'personal',name:'私人生活',icon:'🏠',groups:[{id:'general',name:'日常網站',subs:[]}],quick:[]}],active:'work',wsMode:'dock',favorites:{},aliases:{},selection:'all',group:'all',sub:'all',engine:'google',searchMode:'web',imageSearchHistory:[],linkOpenMode:'current',searchHistory:[],cardMode:'compact',theme:{accent:'#2e7184',bg:'#f4f7f8',card:'#ffffff',ink:'#203f50',muted:'#8a9daa',line:'#dce6ea',soft:'#e5f0f2'},font:'system',fontSize:15,radius:15,density:'normal',bgImage:'',blockOrder:['web','frequent','all'],visible:{web:true,bookmark:true,frequent:true,all:true},editing:false,cardEditing:false,cardOrder:{},iconPrefs:{size:32,columns:7,gap:14,lines:2,shape:"circle"},iconPrefsByArea:{quick:{size:32,columns:7,gap:14,lines:2,shape:"circle"},all:{size:32,columns:7,gap:14,lines:2,shape:"circle"}}};
let state=structuredClone(defaults),nodes=[],items=[],folders=[],parents=new Map(),bookQ='',editSite=null,simpleAction=null,dragQuick=null,timer;
const clone=o=>JSON.parse(JSON.stringify(o)), uid=()=>crypto.randomUUID(),safeUrl=s=>{try{const u=new URL(s.trim());return ['http:','https:'].includes(u.protocol)?u.href:null}catch{return null}},toast=s=>{const el=$('#toast');el.textContent=s;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),3300)};
function normalize(){
 state.privacy={remoteSuggestions:state.privacy?.remoteSuggestions===true,remoteFavicons:state.privacy?.remoteFavicons===true};
 state.selection=typeof state.selection==='string'?state.selection:'all';
 if(Array.isArray(state.spaces))state.spaces=state.spaces.filter(w=>w&&typeof w.id==='string'&&typeof w.name==='string'&&w.name.trim());
 state.linkOpenMode=['new','current','background'].includes(state.linkOpenMode)?state.linkOpenMode:'current';state.searchHistory=Array.isArray(state.searchHistory)?state.searchHistory.filter(x=>typeof x==='string').slice(0,20):[];state.searchMode='web';state.imageSearchHistory=Array.isArray(state.imageSearchHistory)?state.imageSearchHistory.filter(x=>typeof x==='string').slice(0,20):[];if(state.font==='rounded')state.font='sans';if(!Array.isArray(state.spaces)||!state.spaces.length)state.spaces=clone(defaults.spaces);if(!state.spaces.some(s=>s.id===state.active))state.active=state.spaces[0].id;state.spaces.forEach(s=>{s.groups=Array.isArray(s.groups)?s.groups:[];s.quick=Array.isArray(s.quick)?s.quick.filter(q=>q&&typeof q.id==='string'&&safeUrl(q.url)):[];if(!s.groups.length)s.groups=[{id:uid(),name:'一般',subs:[]}]});state.theme={...defaults.theme,...(state.theme||{})};state.visible={...defaults.visible,...(state.visible||{})};state.blockOrder=(Array.isArray(state.blockOrder)?state.blockOrder:defaults.blockOrder).filter(x=>x!=='bookmark');state.favorites=state.favorites||{};state.folderIcons=state.folderIcons||{};state.collapsedFolders=state.collapsedFolders||{};state.aliases=state.aliases||{};state.cardOrder=state.cardOrder||{};state.iconPrefs={...defaults.iconPrefs,...(state.iconPrefs||{})};if(!state.iconPrefsByArea){state.iconPrefsByArea={quick:{...state.iconPrefs},all:{...state.iconPrefs}}}for(const scope of ['quick','all']){state.iconPrefsByArea[scope]={...defaults.iconPrefs,...(state.iconPrefsByArea[scope]||{})}}state.dockSize=Math.max(36,Math.min(80,Number(state.dockSize)||48));state.cardEditing=false;state.spaces.forEach(w=>{w.iconImage=w.iconImage||'';w.description=w.description||''});state.activeIconTarget=state.activeIconTarget||'workspace';state.paletteVariant=Number.isSafeInteger(state.paletteVariant)?Math.max(0,state.paletteVariant):0;state.contrastMode=({offset:'vintage',triad:'lightness'}[state.contrastMode]||state.contrastMode);state.contrastMode=['auto','direct','split','vintage','lightness','manual'].includes(state.contrastMode)?state.contrastMode:'auto';state.manualContrastAccent=/^#[0-9a-f]{6}$/i.test(state.manualContrastAccent||'')?state.manualContrastAccent.toUpperCase():null;state.contrastCoverage=Math.max(5,Math.min(30,Number(state.contrastCoverage)||15));state.paletteBase=/^#[0-9a-f]{6}$/i.test(state.paletteBase||"")?state.paletteBase.toUpperCase():(state.theme.accent||defaults.theme.accent).toUpperCase();state.paletteHistory=Array.isArray(state.paletteHistory)?state.paletteHistory.filter(x=>x&&x.theme&&/^#[0-9a-f]{6}$/i.test(x.paletteBase||"")).slice(0,5):[];state.contrastStrength=Math.max(10,Math.min(75,Number(state.contrastStrength)||40));state.customBaseColor=/^#[0-9a-f]{6}$/i.test(state.customBaseColor||'')?state.customBaseColor.toUpperCase():state.paletteBase;state.activeColorSource=state.activeColorSource==='custom'?'custom':'preset';state.paletteSaturation=Number.isFinite(Number(state.paletteSaturation))?Math.max(0,Math.min(100,Number(state.paletteSaturation))):50;state.paletteBrightness=Number.isFinite(Number(state.paletteBrightness))?Math.max(0,Math.min(100,Number(state.paletteBrightness))):50;state.contrastScope=['low','normal','high'].includes(state.contrastScope)?state.contrastScope:'normal';state.lockedColorValues=state.lockedColorValues&&typeof state.lockedColorValues==='object'?state.lockedColorValues:{};for(const key of Object.keys(state.colorLocks||{})){if(state.colorLocks[key]&&!/^#[0-9a-f]{6}$/i.test(state.lockedColorValues[key]||''))state.lockedColorValues[key]=state.theme[key];}state.fixedThemeId=typeof state.fixedThemeId==='string'?state.fixedThemeId:null;state.savedPalettes=Array.isArray(state.savedPalettes)?state.savedPalettes.slice(0,3):[];while(state.savedPalettes.length<3)state.savedPalettes.push(null)}
// V2.2.8.70: scope saves to user changes and coordinate across same-origin new tabs.
let workspaceSaveQueue=Promise.resolve();
let restorationBusy261=false,storageReady68=false,externalChanges68=false,storageFailure68=false;
let localBaseline68=null,storedBaseline68,ownWrite68;
const RESTORE_JOURNAL261="workspaceV2RestoreJournal261";
const RESTORE_DIAGNOSTIC261="workspaceV2RestoreDiagnostic261";
const current=()=>state.spaces.find(s=>s.id===state.active)||state.spaces[0];
function storageNotice68(message){
 let box=$('#storageNotice68');
 if(!box){box=document.createElement('aside');box.id='storageNotice68';box.className='storageNotice68';box.setAttribute('role','status');document.querySelector('main')?.prepend(box)}
 box.replaceChildren();
 const label=document.createElement('span');label.textContent=message;box.append(label);
 const reload=document.createElement('button');reload.type='button';reload.textContent='重新整理';
 reload.onclick=()=>{if(confirm('重新整理將捨棄這個分頁尚未儲存的操作，但保留已寫入的設定。確定？'))location.reload()};
 box.append(reload);box.hidden=false;
}
function save(){
 if(restorationBusy261||!storageReady68){const rejected=Promise.reject(Error('設定正在初始化或還原，未儲存這次操作；請稍後再試。'));rejected.catch(error=>toast(error.message));return rejected;}
 const snapshot=clone(state);
 const task=workspaceSaveQueue.catch(()=>{}).then(()=>WorkspaceStorage68.exclusive(async()=>{
  const r=await chrome.storage.local.get(['workspaceV2',RESTORE_JOURNAL261]);
  if(r[RESTORE_JOURNAL261]?.phase==='pending')throw Error('另一分頁正在驗證還原結果，請重新整理');
  const latest=r.workspaceV2;
  const next=WorkspaceStorage68.nextState(localBaseline68,snapshot,storedBaseline68,latest);
  if(!WorkspaceStorage68.equal(next.value,latest)){
   await WorkspaceStorage68.ensureCapacity(chrome.storage.local,{workspaceV2:next.value},{allowReduction:true});
   ownWrite68=clone(next.value);
   await chrome.storage.local.set({workspaceV2:next.value});
  }
  localBaseline68=snapshot;storedBaseline68=next.observed;storageFailure68=false;
  if(!WorkspaceStorage68.equal(next.observed,next.value)){externalChanges68=true;storageNotice68('其他分頁已有更新，已安全合併本次修改。重新整理可查看最新設定。')}
  if(!externalChanges68)$('#storageNotice68')?.remove();
 }));
 workspaceSaveQueue=task;
 task.catch(error=>{storageFailure68=true;console.error('設定未儲存',error);storageNotice68('設定未儲存：'+error.message);toast('設定未儲存，請查看提示。')});
 return task;
}
chrome.storage.onChanged.addListener((changes,area)=>{
 if(area!=='local'||!changes.workspaceV2||!storageReady68)return;
 const value=changes.workspaceV2.newValue;
 if(WorkspaceStorage68.equal(value,ownWrite68)||WorkspaceStorage68.equal(value,storedBaseline68))return;
 externalChanges68=true;
 if(!restorationBusy261&&!storageFailure68)storageNotice68('另一個分頁已更新工作台設定。不同欄位的修改可安全合併；若有衝突會停止儲存。重新整理可查看最新設定。');
});
async function verifySavedPalette(slot,candidate){
 await workspaceSaveQueue;
 const record=(await chrome.storage.local.get('workspaceV2')).workspaceV2;
 const persisted=record?.savedPalettes?.[slot];
 if(!persisted || persisted.paletteBase!==candidate.paletteBase ||
    !candidate.theme || Object.keys(candidate.theme).some(key=>persisted.theme?.[key]!==candidate.theme[key])){
  throw Error('儲存資料與目前配色不一致，請再試一次');
 }
 return persisted;
}
async function loadState(){
 const read=async()=>chrome.storage.local.get(['workspaceV2','favorites','workspaceV2Backup224']);
 const initialize=async()=>{
  const r=await read();
  if(r.workspaceV2){
   if(!r.workspaceV2Backup224){
    try{
     const historical={workspaceV2Backup224:clone(r.workspaceV2)};
     await WorkspaceStorage68.ensureCapacity(chrome.storage.local,historical);
     await chrome.storage.local.set(historical);
    }catch(err){console.warn('歷史設定備份未寫入，原始資料保留',err)}
   }
   state={...clone(defaults),...r.workspaceV2};normalize();
   storedBaseline68=clone(r.workspaceV2);localBaseline68=clone(state);
  }else{
   if(r.favorites)state.favorites=r.favorites;normalize();
   await WorkspaceStorage68.ensureCapacity(chrome.storage.local,{workspaceV2:state});
   ownWrite68=clone(state);await chrome.storage.local.set({workspaceV2:clone(state)});
   storedBaseline68=clone(state);localBaseline68=clone(state);
  }
  storageReady68=true;
 };
 if(navigator.locks?.request)await WorkspaceStorage68.exclusive(initialize);
 else {
  const r=await read();if(r.workspaceV2)state={...clone(defaults),...r.workspaceV2};else if(r.favorites)state.favorites=r.favorites;
  normalize();localBaseline68=clone(state);storedBaseline68=r.workspaceV2?clone(r.workspaceV2):undefined;storageReady68=true;
  storageNotice68('此 Chrome 版本不支援安全跨分頁儲存；可閱讀或匯出設定，請更新 Chrome 後再修改。');
 }
 locks={...(state.colorLocks||{})};paletteMainColor=state.paletteBase;paletteVariant=state.paletteVariant||0;paletteModeSelected=Math.max(0,PaletteEngine.MODES.findIndex(x=>x.id===state.paletteMode));applySettings();applyIconPrefs();
}
function parseTree(tree){nodes=tree;items=[];folders=[];parents=new Map();function rec(ns,path=[],level=0){for(const n of ns){if(n.parentId)parents.set(n.id,n.parentId);if(n.url){if(safeUrl(n.url))items.push({...n,path:path.join(' / '),folderId:n.parentId})}else{if(!['0','1','2'].includes(n.id))folders.push({id:n.id,title:n.title,depth:level,path:[...path,n.title].join(' / '),parentId:n.parentId});rec(n.children||[],n.title?[...path,n.title]:path,level+1)}}}rec(tree)}
// V2.2.8.54: distinguish empty bookmarks, Chrome API failures and render failures.
let bookmarkLoadBusy=false,bookmarkRefreshPending=false;
function bookmarkLoadNotice(message,showRetry=true){
 const summary=$('#summary');if(summary)summary.textContent=message;
 let box=document.getElementById('bookmarkLoadNotice54');
 if(!box){box=document.createElement('div');box.id='bookmarkLoadNotice54';box.setAttribute('role','alert');box.style.cssText='padding:16px;margin:14px 0;border:1px solid var(--line,#dce6ea);border-radius:12px;display:flex;flex-wrap:wrap;align-items:center;gap:12px;';const parent=$('#cards')?.parentElement||document.querySelector('main')||document.body;parent.prepend(box)}
 box.replaceChildren();const msg=document.createElement('span');msg.textContent=message;box.append(msg);
 if(showRetry){const retry=document.createElement('button');retry.type='button';retry.textContent='重新讀取書籤';retry.addEventListener('click',()=>void refresh());box.append(retry)}
}
async function refresh(){
 if(bookmarkLoadBusy){bookmarkRefreshPending=true;return}
 bookmarkLoadBusy=true;
 try{
  if(!chrome?.bookmarks?.getTree)throw Error('Chrome 書籤 API 無法使用，請確認擴充功能已啟用並具有書籤權限');
  const tree=await Promise.race([chrome.bookmarks.getTree(),new Promise((_,reject)=>setTimeout(()=>reject(Error('讀取書籤逾時，請重試')),12000))]);
  if(!Array.isArray(tree)||!tree.length||!Array.isArray(tree[0]?.children))throw Error('Chrome 回傳了無效的書籤資料，保留既有捷徑');
  parseTree(tree);
  // Do not persist stale cached URLs after a Chrome bookmark was removed.
  if(reconcileBookmarkShortcuts())await save();
  render();
  document.getElementById('bookmarkLoadNotice54')?.remove();
 }catch(e){console.error('書籤載入失敗',e);bookmarkLoadNotice('無法載入 Chrome 書籤：'+(e?.message||String(e)));toast('書籤讀取失敗，請按重新讀取')}
 finally{
  bookmarkLoadBusy=false;
  if(bookmarkRefreshPending){bookmarkRefreshPending=false;queueMicrotask(()=>void refresh())}
 }
}
function folderDesc(id){const all=new Set([id]);let changed=true;while(changed){changed=false;for(const f of folders)if(all.has(f.parentId)&&!all.has(f.id)){all.add(f.id);changed=true}}return all}
function makeButton(label,fn,cls=''){const b=document.createElement('button');b.textContent=label;b.className=cls;b.addEventListener('click',fn);return b}
function renderNav(){
 const nav=$('#navigation');nav.replaceChildren();
 const folderById=new Map(folders.map(f=>[f.id,f]));
 if(state.selection.startsWith('f:')&&!folderById.has(state.selection.slice(2)))state.selection='all';
 const subtreeCount=id=>{const ids=folderDesc(id);return items.filter(x=>ids.has(x.folderId)).length};
 function appendRow(title,key,depth=0,folder=null){
  const row=document.createElement('div');row.className='navrow'+(depth?' nested':'');row.style.setProperty('--folder-depth',depth);
  const b=makeButton('',()=>{state.selection=key;save();renderNav();renderAll()},'navitem'+(state.selection===key?' active':'')+(depth?' subnav':''));
  b.setAttribute('aria-current',state.selection===key?'page':'false');
  const icon=document.createElement('span');icon.className='short';const cfg=folder?state.folderIcons[folder.id]:null;if(folder){icon.style.setProperty('--folder-glyph-size',Math.max(14,Math.min(28,Number(cfg?.size)||20))+'px');icon.title='目前圖標大小 '+(Math.max(14,Math.min(28,Number(cfg?.size)||20)))+'px'}if(cfg&&typeof cfg==='object'&&cfg.image){const im=document.createElement('img');im.src=cfg.image;im.className='folderIconImg';icon.append(im)}else {const glyph=folder?(typeof cfg==='string'?cfg:cfg?.text||'▱'):key==='all'?'⌂':key==='fav'?'★':'▤';if(folder&&glyph.length>1){const span=document.createElement('span');span.className='folderGlyphText';span.textContent=glyph;span.style.fontSize='var(--folder-glyph-size)';icon.append(span);requestAnimationFrame(()=>{if(!span.isConnected)return;const available=20;const intrinsic=span.scrollWidth;const scale=Math.min(1,available/Math.max(1,intrinsic));span.style.transform='scale('+scale.toFixed(3)+')';});}else icon.textContent=glyph;}
  const t=document.createElement('span');t.className='label';t.textContent=title;
  const c=document.createElement('span');c.className='count';c.textContent=key==='all'?items.length:key==='fav'?items.filter(x=>state.favorites[x.id]).length:subtreeCount(folder.id);
  b.append(icon,t,c);
  if(folder){b.title='點擊檢視此資料夾；右鍵管理';b.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();showFolderMenu(e,folder.id)})}else if(key==='all'){b.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();showRootFolderMenu(e)})}
  row.append(b);
  if(folder){
    row.classList.add('folderDropTarget');row.dataset.folderId=folder.id;
    // V2.2.8.62: folder dragging is available directly, without card editing mode.
    // Pointer-based dragging allows before / inside / after drop zones and Escape cancellation.
    row.draggable=false;
    row.addEventListener('pointerdown',e=>beginSidebarFolderPointer(e,row,folder.id));
    b.addEventListener('click',e=>{if(Date.now()<sidebarDragSuppressClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
  }
  return row;
 }
 const rootRow=appendRow('全部書籤','all');
 rootRow.classList.add('folderDropTarget','sidebarRootDropTarget');
 rootRow.dataset.folderId=bookmarkBarRoot();
 rootRow.title='拖曳到這裡，移至書籤列最上層';
 nav.append(rootRow);if(state.selection==='fav')state.selection='all';
 const byParent=new Map();
 for(const f of folders){const parent=folderById.has(f.parentId)?f.parentId:'root';if(!byParent.has(parent))byParent.set(parent,[]);byParent.get(parent).push(f)}
 const visited=new Set();
 function draw(parent,depth){for(const f of byParent.get(parent)||[]){if(visited.has(f.id))continue;visited.add(f.id);
   const children=byParent.get(f.id)||[];const row=appendRow(f.title||'未命名資料夾','f:'+f.id,depth,f);
   if(children.length){
     const collapsed=!!state.collapsedFolders[f.id];const exp=makeButton(collapsed?'▸':'▾',async()=>{state.collapsedFolders[f.id]=!state.collapsedFolders[f.id];await save();renderNav()},'folderToggle');
     exp.title=collapsed?'展開子資料夾':'收合子資料夾';exp.setAttribute('aria-label',exp.title);exp.setAttribute('aria-expanded',String(!collapsed));
     row.insertBefore(exp,row.firstChild);
   }else{const spacer=document.createElement('span');spacer.className='folderSpacer';row.insertBefore(spacer,row.firstChild)}
   nav.append(row);
   if(children.length&&!state.collapsedFolders[f.id])draw(f.id,depth+1)
 }}
 draw('root',0);
}
function selectedFolderInfo(){
 if(state.selection==='all')return {title:'全部書籤',path:['Chrome 書籤','全部書籤']};
 if(state.selection==='fav')return {title:'我的收藏',path:['Chrome 書籤','我的收藏']};
 const id=state.selection.slice(2),f=folders.find(x=>x.id===id);
 if(!f)return {title:'全部書籤',path:['Chrome 書籤','全部書籤']};
 const lookup=new Map(folders.map(x=>[x.id,x]));const ancestors=[];const seen=new Set();let node=f;
 while(node&&!seen.has(node.id)){ancestors.unshift(node.title||'未命名資料夾');seen.add(node.id);node=lookup.get(node.parentId)}
 return {title:f.title||'未命名資料夾',path:['Chrome 書籤',...ancestors]};
}
function bookmarkBarRoot(){const roots=nodes[0]?.children||[];return roots.find(n=>n.id==='1')?.id||roots.find(n=>!n.url&&/書籤|Bookmark/i.test(n.title||''))?.id||'1'}
function showRootFolderMenu(event){
 const menu=$('#folderMenu');if(!menu)return;menu.replaceChildren();const add=(name,handler)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.textContent=name;b.addEventListener('click',()=>{hideFolderMenu();handler()});menu.append(b)};
 add('＋ 新增資料夾',()=>simple('createFolder',{id:bookmarkBarRoot()}));
 add('＋ 新增書籤',()=>openEdit(null));
 menu.hidden=false;const r=menu.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(event.clientX,innerWidth-r.width-8))+'px';menu.style.top=Math.max(8,Math.min(event.clientY,innerHeight-r.height-8))+'px';
}
function showFolderMenu(event,id){
 const f=folders.find(x=>x.id===id),menu=$('#folderMenu');if(!f||!menu)return;
 menu.replaceChildren();const add=(title,action,danger=false)=>{const b=document.createElement('button');b.type='button';b.textContent=title;b.setAttribute('role','menuitem');if(danger)b.className='danger';b.onclick=()=>{hideFolderMenu();action()};menu.append(b)};
 add('✎ 重新命名',()=>openFolderVisual('rename',f));add('◉ 更換圖標',()=>launchIconPicker('folder',f.id));
 add('＋ 新增子資料夾',()=>simple('createFolder',f));
 add('↗ 移動到其他資料夾',()=>openFolderVisual('move',f));
 add('▤ 刪除空資料夾',async()=>{if(!confirm('僅刪除空資料夾「'+f.title+'」；非空資料夾不會被刪除。是否繼續？'))return;try{const old=clone(f);await chrome.bookmarks.remove(id);await refresh();movementNotice('已刪除空資料夾「'+old.title+'」',async()=>{await chrome.bookmarks.create({parentId:old.parentId,title:old.title})})}catch(e){toast('刪除失敗：資料夾可能仍有書籤或子資料夾')}},true);
 menu.hidden=false;const r=menu.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(event.clientX,innerWidth-r.width-8))+'px';menu.style.top=Math.max(8,Math.min(event.clientY,innerHeight-r.height-8))+'px';
}
let folderVisualMode=null,folderVisualFolder=null,folderVisualDestination=null;
function openFolderVisual(mode,folder){
 folderVisualMode=mode;folderVisualFolder=folder;folderVisualDestination=null;
 const dialog=$('#folderVisualDialog'),name=$('#folderVisualName'),target=$('#folderVisualTargets');
 $('#folderVisualTitle').textContent=mode==='rename'?'重新命名資料夾':mode==='icon'?'更換資料夾圖標':'移動資料夾';
 $('#folderVisualPath').textContent='目前位置：'+folder.path;
 $('#folderVisualError').textContent='';
 $('#folderVisualNameLabel').hidden=mode!=='rename';$('#folderIconControls').hidden=mode!=='icon';$('#folderCustomIcon').value=typeof state.folderIcons[folder.id]==='string'?state.folderIcons[folder.id]:'📁';iconDestination('folder',folder.id);$('#folderVisualTargetWrap').hidden=mode!=='move';
 name.value=folder.title;target.replaceChildren();
 if(mode==='move'){
  const blocked=folderDesc(folder.id);blocked.add(folder.id);
  const roots=nodes[0]?.children?.filter(n=>!n.url)||[];
  const opts=[...roots.filter(n=>!blocked.has(n.id)).map(n=>({id:n.id,path:n.title||'書籤列'})),...folders.filter(f=>!blocked.has(f.id)).map(f=>({id:f.id,path:f.path}))].filter(f=>f.id!==folder.parentId);
  for(const option of opts){const label=document.createElement('label');label.className='folderTargetOption';const input=document.createElement('input');input.type='radio';input.name='folderMoveTarget';input.value=option.id;input.addEventListener('change',()=>{folderVisualDestination=option.id;$('#folderVisualError').textContent=''});const span=document.createElement('span');span.textContent=option.path;label.append(input,span);target.append(label)}
  if(!opts.length)$('#folderVisualError').textContent='目前沒有可移動的目的地。';
 }
 dialog.showModal();if(mode==='rename')name.focus();
}
$('#folderVisualCancel').onclick=()=>$('#folderVisualDialog').close();
$('#folderVisualForm').addEventListener('submit',async e=>{
 e.preventDefault();const folder=folderVisualFolder;if(!folder)return;
 try{
  if(folderVisualMode==='icon'){const icon=$('#folderCustomIcon').value.trim();if(icon.length>16)throw Error('圖標過長');if(!state.folderIcons[folder.id]||typeof state.folderIcons[folder.id]==='string')state.folderIcons[folder.id]=icon||'▱';await save()}else if(folderVisualMode==='rename'){const name=$('#folderVisualName').value.trim();if(!name)throw Error('請輸入資料夾名稱');await chrome.bookmarks.update(folder.id,{title:name})}
  else {if(!folderVisualDestination)throw Error('請先選擇移動目的地');if(folderDesc(folder.id).has(folderVisualDestination))throw Error('不可移至自己的子資料夾');await chrome.bookmarks.move(folder.id,{parentId:folderVisualDestination})}
  $('#folderVisualDialog').close();await refresh();toast(folderVisualMode==='icon'?'資料夾圖標已更新':folderVisualMode==='rename'?'資料夾名稱已更新':'資料夾已移動')
 }catch(err){$('#folderVisualError').textContent=err.message||String(err)}
});
function hideFolderMenu(){const m=$('#folderMenu');if(m)m.hidden=true}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#folderMenu'))hideFolderMenu()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideFolderMenu()});
window.addEventListener('scroll',hideFolderMenu,true);
function fitIconText(label){if(!label.isConnected)return;const parent=label.parentElement;if(!parent)return;const width=parent.clientWidth*.76;const height=parent.clientHeight*.76;if(!width||!height)return;const ctx=document.createElement('canvas').getContext('2d');const family=getComputedStyle(label).fontFamily;for(let fs=Math.min(29,height);fs>=9;fs--){ctx.font=fs+'px '+family;if(ctx.measureText(label.textContent).width<=width){label.style.fontSize=fs+'px';return}}label.style.fontSize='9px';label.title=label.textContent;}
function iconElement(w,cls='wsIcon'){const e=document.createElement('span');e.className=cls;if(w.iconImage){const img=document.createElement('img');img.src=w.iconImage;img.alt='';e.append(img)}else {const label=document.createElement('span');label.className='autoFitIconText';label.textContent=w.icon||'◈';e.append(label);requestAnimationFrame(()=>fitIconText(label))}return e}
function renderSwitch(){document.documentElement.style.setProperty('--dock-size',(state.dockSize||48)+'px');const el=$('#workspaceSwitch');el.replaceChildren();wsInlineRender();const mode=state.wsMode;if(mode==='dropdown'){const select=document.createElement('select');for(const w of state.spaces){const o=new Option(w.icon+' '+w.name,w.id);select.add(o)}select.value=state.active;select.addEventListener('change',()=>changeWS(select.value));el.append(select);return}for(const w of state.spaces){const b=makeButton('',()=>changeWS(w.id),'wsButton '+mode+(w.id===state.active?' active':''));b.title=w.name;b.draggable=true;
let wsPressTimer=null,wsVisualTimer=null,wsPressOrigin=null,wsLongPressed=false;
b.addEventListener('pointerdown',e=>{if(e.button!==0)return;wsLongPressed=false;wsPressOrigin={x:e.clientX,y:e.clientY};
 const r=b.getBoundingClientRect();
 wsVisualTimer=setTimeout(()=>{if(wsPressTimer!==null)addHoldRing(b,e.clientX-r.left,e.clientY-r.top)},200);
 wsPressTimer=setTimeout(()=>{wsPressTimer=null;clearTimeout(wsVisualTimer);removeHoldRing(b);wsLongPressed=true;if(state.active!==w.id){changeWS(w.id).then(()=>wsInlineToggle(true))}else wsInlineToggle(true)},1000)});
const stopWsPress=()=>{clearTimeout(wsVisualTimer);wsVisualTimer=null;if(wsPressTimer!==null){clearTimeout(wsPressTimer);wsPressTimer=null}removeHoldRing(b);wsPressOrigin=null};
for(const ev of ['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,stopWsPress);
b.addEventListener('pointermove',e=>{if(wsPressOrigin&&Math.hypot(e.clientX-wsPressOrigin.x,e.clientY-wsPressOrigin.y)>9)stopWsPress()});
b.addEventListener('click',e=>{if(wsLongPressed){e.stopImmediatePropagation();e.preventDefault();wsLongPressed=false}},true);
b.addEventListener('dragstart',e=>{stopWsPress();e.dataTransfer.setData('text/workspace',w.id)});b.addEventListener('dragover',e=>e.preventDefault());b.addEventListener('drop',async e=>{e.preventDefault();const id=e.dataTransfer.getData('text/workspace');const a=state.spaces.findIndex(x=>x.id===id),z=state.spaces.findIndex(x=>x.id===w.id);if(a<0||z<0||a===z)return;state.spaces.splice(z,0,state.spaces.splice(a,1)[0]);await save();renderSwitch();renderWSPreview()});const ic=iconElement(w);const name=document.createElement('span');name.className='wsText';name.textContent=w.name;b.append(ic,name);el.append(b)}}
async function changeWS(id){if(id!==state.active)wsInlineResetFields();state.active=id;state.group='all';state.sub='all';await save();render();if($('#settings').open)renderWSPreview();window.dispatchEvent(new CustomEvent('workspace-guide:action',{detail:{type:'workspace'}}))}
function quickItem(ref){
 if(!ref||typeof ref!=='object'||!safeUrl(ref.url))return null;
 // A bookmark-backed shortcut is bound to its Chrome bookmark ID, NOT a cached URL.
 // Never resurrect a removed bookmark as a local URL shortcut.
 if(ref.bookmarkId!==undefined&&ref.bookmarkId!==null&&String(ref.bookmarkId)!=='')
  return items.find(x=>x.id===String(ref.bookmarkId))||null;
 return (safeUrl(ref.url)?{id:'local-entry-'+ref.id,title:ref.title||ref.alias||ref.url,url:ref.url,folderId:''}:null);
}
// Reconcile shortcuts against the authoritative Chrome bookmark tree after startup,
// external bookmark deletions and recursive folder removals. Independent URL entries
// (no bookmarkId) are intentionally preserved.
function reconcileBookmarkShortcuts(){
 const live=new Map(items.map(site=>[String(site.id),site]));
 let changed=false;
 for(const space of state.spaces){
  const prior=space.quick.length;
  space.quick=space.quick.filter(ref=>ref&&typeof ref==='object'&&(!ref.bookmarkId||live.has(String(ref.bookmarkId))));
  if(space.quick.length!==prior)changed=true;
  for(const ref of space.quick){
   if(!ref.bookmarkId)continue;
   const site=live.get(String(ref.bookmarkId));
   if(site&&ref.url!==site.url){ref.url=site.url;changed=true}
  }
 }
 for(const id of Object.keys(state.favorites))if(!live.has(String(id))){delete state.favorites[id];changed=true}
 return changed;
}

function renderQuick(){const ws=current(),tabs=$('#groupTabs'),sub=$('#subTabs');tabs.replaceChildren();sub.replaceChildren();tabs.append(makeButton('全部',()=>{state.group='all';state.sub='all';save();renderQuick()},state.group==='all'?'active':''));for(const g of ws.groups){const b=makeButton(g.name,()=>{state.group=g.id;state.sub='all';save();renderQuick()},state.group===g.id?'active':'');b.title='右鍵編輯分類';b.addEventListener('contextmenu',e=>{e.preventDefault();groupContext(g)});tabs.append(b)}tabs.append(makeButton('＋',()=>simple('createGroup')));
const gr=ws.groups.find(g=>g.id===state.group);if(gr){sub.append(makeButton('全部',()=>{state.sub='all';save();renderQuick()},state.sub==='all'?'active':''));for(const s of gr.subs||[]){const b=makeButton(s.name,()=>{state.sub=s.id;save();renderQuick()},state.sub===s.id?'active':'');b.addEventListener('contextmenu',e=>{e.preventDefault();subContext(gr,s)});sub.append(b)}sub.append(makeButton('＋ 子分類',()=>simple('createSub',gr)))}
let result=ws.quick.map(q=>({ref:q,site:quickItem(q)})).filter(x=>x.site);const wrap=$('#quickCards');wrap.replaceChildren();for(const {site,ref} of result){const c=makeQuickShortcut(site,ref);c.dataset.quickId=ref.id;wireReorder(c,ref.id,'quick');wrap.append(c)}const addTile=document.createElement('button');addTile.type='button';addTile.className='shortcut shortcutAdd';addTile.setAttribute('aria-label','新增捷徑');addTile.title='新增常用網站捷徑';const orb=document.createElement('span');orb.className='shortcutOrb';orb.textContent='＋';const label=document.createElement('span');label.className='shortcutLabel';label.textContent='新增捷徑';addTile.append(orb,label);addTile.onclick=openShortcutDialog;wrap.append(addTile);if(state.cardEditing)setCardEdit(true)}
function openQuickContextMenu(event,ref,site){const menu=document.querySelector('#quickContextMenu');menu.replaceChildren();const add=(label,handler)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{menu.hidden=true;handler()};menu.append(b)};
 add('✎ 重新命名',async()=>{const name=prompt('捷徑名稱',ref.alias||site.title);if(name===null)return;ref.alias=name.trim().slice(0,80)||site.title;await save();renderQuick()});
 add('◉ 自訂圖標／貼上 Emoji',()=>launchIconPicker('quick',ref.id));
 add('▧ 使用目前線上選取的圖標',async()=>{if(!state.chosenOnlineIcon){toast('請先於設定內搜尋並選取圖標');return}ref.iconImage=state.chosenOnlineIcon;ref.iconText='';await save();renderQuick()});
 add('↕ 排序捷徑',()=>toast('直接拖曳捷徑即可調整順序'));
 add('－ 從此空間移除',async()=>{if(!confirm('僅移除此空間的捷徑，Chrome 書籤會保留。確定？'))return;const removed=clone(ref),spaceId=state.active;current().quick=current().quick.filter(x=>x.id!==ref.id);await save();renderQuick();movementNotice('已移除常用網站',async()=>{const w=state.spaces.find(x=>x.id===spaceId);if(w){w.quick.push(removed);await save();renderQuick()}});renderAll()});
 menu.hidden=false;menu.style.left=Math.max(8,Math.min(event.clientX,innerWidth-230))+'px';menu.style.top=Math.max(8,Math.min(event.clientY,innerHeight-240))+'px';}
window.addEventListener('pointerdown',e=>{const m=document.querySelector('#quickContextMenu');if(m&&!e.target.closest('#quickContextMenu'))m.hidden=true},true);
// V2.2.8.64 BUG-01: capture combined keyboard modifiers at pointer-down.
// Some Chrome click paths lose Shift even though Ctrl is retained.
let linkPointerModifiers=null;
document.addEventListener('pointerdown',e=>{
 const target=e.target.closest?.('.shortcut,.card');
 linkPointerModifiers=target?{target,at:Date.now(),ctrl:!!(e.ctrlKey||e.metaKey),shift:!!e.shiftKey}:null;
},true);
function resolvedLinkModifiers(event){
 const recent=event&&linkPointerModifiers&&Date.now()-linkPointerModifiers.at<1200&&
  (linkPointerModifiers.target===event.target||linkPointerModifiers.target.contains(event.target));
 return {middle:event?.button===1,
  ctrl:!!(event?.ctrlKey||event?.metaKey||(recent&&linkPointerModifiers.ctrl)),
  shift:!!(event?.shiftKey||(event?.getModifierState?.('Shift'))||(recent&&linkPointerModifiers.shift))};
}
function openWorkspaceLink(url,event=null){
 const safe=safeUrl(url);if(!safe)return;
 const {middle,ctrl,shift}=resolvedLinkModifiers(event);
 // Ctrl+Shift is an explicit foreground tab, not a normal left click.
 if(ctrl&&shift){
  if(chrome.tabs?.create)void chrome.tabs.create({url:safe,active:true});
  else window.open(safe,'_blank','noopener');
  return;
 }
 if(shift&&!ctrl&&!middle){
  if(chrome.windows?.create)void chrome.windows.create({url:safe,focused:true});
  else window.open(safe,'_blank','noopener');
  return;
 }
 if(middle||ctrl){
  if(chrome.tabs?.create)void chrome.tabs.create({url:safe,active:false});
  else window.open(safe,'_blank','noopener');
  return;
 }
 const mode=state.linkOpenMode||'current';
 if(mode==='current')location.assign(safe);
 else if(mode==='background'){
  if(chrome.tabs?.create)void chrome.tabs.create({url:safe,active:false});
  else window.open(safe,'_blank','noopener');
 }else if(chrome.tabs?.create)void chrome.tabs.create({url:safe,active:true});
 else window.open(safe,'_blank','noopener');
}
function openByLinkEvent(e,url){
 if(e.defaultPrevented||Date.now()<ignoreClickUntil||state.cardEditing){e.preventDefault();return}
 e.preventDefault();
 openWorkspaceLink(url,e);
}

const iconTextFor=(url)=>{try{return new URL(url).hostname.replace(/^www\./,'').charAt(0).toUpperCase()||'↗'}catch{return '↗'}};
function setupFavicon(img,url,custom=false){if(custom)return;img.addEventListener('error',()=>{if(!img.isConnected)return;const span=document.createElement('span');span.className='faviconFallback';span.textContent=iconTextFor(url);span.title='網站圖標無法載入';img.replaceWith(span)},{once:true});img.addEventListener('load',()=>{if(img.naturalWidth===0)img.dispatchEvent(new Event('error'))},{once:true})}
function faviconFallback68(url){const span=document.createElement('span');span.className='faviconFallback';span.textContent=iconTextFor(url);span.title='使用本機文字圖標';return span}
function faviconNode68(url,custom=''){
 if(!custom&&!state.privacy.remoteFavicons)return faviconFallback68(url);
 const img=document.createElement('img');img.className='favicon';img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
 setupFavicon(img,url,!!custom);
 img.src=custom||'https://www.google.com/s2/favicons?domain='+encodeURIComponent(new URL(url).hostname)+'&sz=64';
 return img;
}
function makeQuickShortcut(site,ref){
 const tile=document.createElement('div');tile.className='shortcut';tile.dataset.siteId=ref.id;tile.title=ref.alias||state.aliases[site.id]||site.title;
 const a=document.createElement('a');a.draggable=false;a.className='shortcutLink';a.href=site.url;a.target='_blank';a.rel='noopener noreferrer';
 const orb=document.createElement('span');orb.className='shortcutOrb';
 if(ref.iconText){const custom=document.createElement('span');custom.className='autoFitIconText';custom.textContent=ref.iconText;orb.append(custom);requestAnimationFrame(()=>fitIconText(custom))}else orb.append(faviconNode68(site.url,ref.iconImage||''));const label=document.createElement('span');label.className='shortcutLabel';label.textContent=ref.alias||state.aliases[site.id]||site.title;label.title=label.textContent+'\n'+site.url;
 a.append(orb,label);tile.append(a);
 // One consistent open action for the title, icon and blank tile surface.
 // Retain the native link's keyboard semantics and the edit-mode safeguards.
 tile.addEventListener('click',e=>{
  if(state.cardEditing||Date.now()<ignoreClickUntil||e.target.closest('a,button'))return;
  openWorkspaceLink(site.url,e);
 });
 a.addEventListener('click',e=>openByLinkEvent(e,site.url));
 a.addEventListener('auxclick',e=>{if(e.button===1)openByLinkEvent(e,site.url)});
 tile.addEventListener('auxclick',e=>{if(e.button===1&&!e.target.closest('a,button')&&!state.cardEditing){e.preventDefault();openWorkspaceLink(site.url,e)}});
 a.addEventListener('keydown',e=>{
  if(e.key===' '){e.preventDefault();if(e.repeat||state.cardEditing||Date.now()<ignoreClickUntil)return;openWorkspaceLink(site.url);}
 });

 const menu=document.createElement('button');menu.type='button';menu.className='shortcutMenu';menu.title='編輯常用網站';menu.textContent='···';
 menu.addEventListener('click',e=>{e.stopPropagation();const v=prompt('管理常用網站：1 修改別名、2 移動分類、3 從常用移除（不刪除 Chrome 書籤）','1');if(v==='1')simple('aliasQuick',ref);else if(v==='2')simple('quickGroup',ref);else if(v==='3'&&confirm('從此工作空間的常用網站移除？')){current().quick=current().quick.filter(x=>x.id!==ref.id);save();renderQuick()}});
 tile.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();openQuickContextMenu(e,ref,site)});
 tile.append(menu);return tile
}
function groupContext(g){const a=prompt('分類「'+g.name+'」：1 重新命名、2 新增子分類、3 刪除','1');if(a==='1')simple('renameGroup',g);if(a==='2')simple('createSub',g);if(a==='3'&&confirm('刪除分類會將其中常用網站改放到第一個分類，不會刪除 Chrome 書籤。')){const ws=current();ws.groups=ws.groups.filter(x=>x.id!==g.id);if(!ws.groups.length)ws.groups=[{id:uid(),name:'一般',subs:[]}];ws.quick.forEach(x=>{if(x.group===g.id){x.group=ws.groups[0].id;x.sub='all'}});state.group='all';save();renderQuick()}}
function subContext(g,s){const a=prompt('子分類「'+s.name+'」：1 重新命名、2 刪除','1');if(a==='1')simple('renameSub',{g,s});if(a==='2'&&confirm('刪除子分類？網站將回到上層分類。')){g.subs=g.subs.filter(x=>x.id!==s.id);current().quick.forEach(x=>{if(x.sub===s.id)x.sub='all'});state.sub='all';save();renderQuick()}}
function isQuick(site){return current().quick.some(q=>q.bookmarkId===site.id||q.url===site.url)}
async function toggleQuick(site){if(isQuick(site)){current().quick=current().quick.filter(q=>q.bookmarkId!==site.id&&q.url!==site.url);toast('已從此工作空間移除捷徑')}else{if(!current().groups.length)current().groups=[{id:uid(),name:'常用網站',subs:[]}];current().quick.push({id:uid(),bookmarkId:site.id,url:site.url,group:current().groups[0].id,sub:'all',alias:''});toast('已加入此工作空間的常用捷徑')}await save();renderQuick();renderAll()}
function makeCard(site,quick=false,ref=null){const c=document.createElement('article');c.className='card';c.dataset.siteId=site.id;const h=document.createElement('div');h.className='cardHead';const img=faviconNode68(site.url);const a=document.createElement('a');a.draggable=false;a.className='siteName';a.href=site.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=quick?(ref.alias||state.aliases[site.id]||site.title):(state.aliases[site.id]||site.title);a.title=a.textContent+'\n'+site.url;h.append(img,a);c.append(h);const domain=document.createElement('div');domain.className='domain';domain.textContent=new URL(site.url).hostname.replace(/^www\./i,'');domain.title=site.url;c.append(domain);const path=document.createElement('div');path.className='path';path.textContent=quick?'常用網站':site.path||'Chrome 書籤';path.title=path.textContent;c.append(path);const foot=document.createElement('div');foot.className='cardbottom';const star=makeButton(isQuick(site)?'★':'☆',async()=>{await toggleQuick(site)},'star'+(isQuick(site)?' on':''));star.title='加入或移除目前工作空間的常用捷徑';star.setAttribute('aria-label',isQuick(site)?'從常用網站移除':'加入常用網站');foot.append(star);
if(quick){foot.append(makeButton('移除常用',async()=>{current().quick=current().quick.filter(x=>x.id!==ref.id);await save();renderQuick()}));foot.append(makeButton('分類',()=>simple('quickGroup',ref)));foot.append(makeButton('別名',()=>simple('aliasQuick',ref)))}else{foot.append(makeButton('編輯',()=>openEdit(site)));foot.append(makeButton('刪除',()=>removeBookmark(site)))}c.append(foot);c.tabIndex=0;
// A bookmark card contains real buttons and a title link, so expose it as a group.
// The group itself is a keyboard-accessible open target while child controls stay independent.
c.setAttribute('role','group');
c.setAttribute('aria-label','書籤：'+(state.aliases[site.id]||site.title)+'。按 Enter 或空白鍵開啟');
const openCard=e=>openWorkspaceLink(site.url,e);a.addEventListener('click',e=>openByLinkEvent(e,site.url));a.addEventListener('auxclick',e=>{if(e.button===1)openByLinkEvent(e,site.url)});
const isCardControl=el=>!!el.closest('button,a,input,select,textarea,[role=button]');
c.addEventListener('click',e=>{
 if(state.cardEditing||Date.now()<ignoreClickUntil||isCardControl(e.target))return;
 openCard(e);
});
c.addEventListener('auxclick',e=>{if(e.button===1&&!isCardControl(e.target)&&!state.cardEditing){e.preventDefault();openCard(e)}});
c.addEventListener('keydown',e=>{
 if(e.target!==c||state.cardEditing||Date.now()<ignoreClickUntil)return;
 if(e.key==='Enter'||e.key===' '){
  e.preventDefault();
  if(e.repeat)return;
  c.classList.add('card-key-active');
  openCard();
 }
});
c.addEventListener('keyup',e=>{if(e.target===c&&(e.key==='Enter'||e.key===' '))c.classList.remove('card-key-active')});
c.addEventListener('blur',()=>c.classList.remove('card-key-active'));
return c}
function bookmarkGroupFolder(item, selectedId, folderById){
 if(!selectedId)return item.folderId||'__root';
 if(item.folderId===selectedId)return selectedId;
 let node=folderById.get(item.folderId),steps=0;
 while(node&&steps++<40){if(node.parentId===selectedId)return node.id;node=folderById.get(node.parentId)}
 return selectedId;
}
function renderAll(){
 const wrap=$('#cards');wrap.className='cards '+state.cardMode;
 const selection=state.selection,selectedId=selection.startsWith('f:')?selection.slice(2):null;
 const sort=$('#sort').value,q=bookQ.toLowerCase();
 // Keep “load more” only within the same result set. A new search/folder/order starts at 120.
 const pageScope=JSON.stringify([state.active,selection,q,sort]);
 if(wrap.dataset.pageScope!==pageScope){wrap.dataset.pageScope=pageScope;wrap.dataset.visibleLimit='120'}
 const descendants=selectedId?folderDesc(selectedId):null;
 let list=items.filter(x=>selection==='all'||selection==='fav'&&state.favorites[x.id]||descendants&&descendants.has(x.folderId));
 const unfiltered=list.length;
 if(q)list=list.filter(x=>[x.title,x.url,x.path,state.aliases[x.id]].some(y=>String(y||'').toLowerCase().includes(q)));
 const folderById=new Map(folders.map(f=>[f.id,f]));
 const immediateChildren=selectedId?folders.filter(f=>f.parentId===selectedId):[];
 const groupedView=selection==='all'||selection==='fav'||immediateChildren.length>0;
 const folderTitle=id=>folderById.get(id)?.path||({'1':'書籤列','2':'其他書籤'}[id]||'未分類書籤');
 const groupId=item=>bookmarkGroupFolder(item,selectedId,folderById);
 const groups=new Map();for(const item of list){const id=groupedView?groupId(item):'__single';if(!groups.has(id))groups.set(id,[]);groups.get(id).push(item)}
 for(const group of groups.values()){
  group.sort((a,b)=>sort==='recent'?Number(b.dateAdded||0)-Number(a.dateAdded||0):sort==='name'?a.title.localeCompare(b.title,'zh-Hant'):sort==='manual'?(a.folderId===b.folderId?Number(a.index||0)-Number(b.index||0):folderTitle(a.folderId).localeCompare(folderTitle(b.folderId),'zh-Hant')):Number(!!state.favorites[b.id])-Number(!!state.favorites[a.id])||a.title.localeCompare(b.title,'zh-Hant'));
 }
 let keys=[...groups.keys()];
 if(groupedView){if(selectedId){const childOrder=new Map(immediateChildren.map((f,i)=>[f.id,i]));keys.sort((a,b)=>a===selectedId?-1:b===selectedId?1:((childOrder.get(a)??-1)-(childOrder.get(b)??-1)))}else keys.sort((a,b)=>folderTitle(a).localeCompare(folderTitle(b),'zh-Hant'))}
 const info=selectedFolderInfo();$('#folderHeading').textContent=info.title;$('#folderBreadcrumb').textContent=info.path.join(' / ');
 $('#summary').textContent=bookQ?`找到 ${list.length} 個網站（此分類共 ${unfiltered} 筆）`:`共 ${unfiltered} 個網站`;
 wrap.replaceChildren();
 if(!list.length){const empty=document.createElement('div');empty.className='empty';empty.textContent='沒有符合條件的書籤';wrap.append(empty);return}
 const visibleLimit=Number(wrap.dataset.visibleLimit)||120;let shown=0;
 for(const key of keys){if(shown>=visibleLimit)break;const group=groups.get(key),part=group.slice(0,visibleLimit-shown);if(!part.length)continue;
  if(groupedView){const heading=document.createElement('div');heading.className='bookmarkGroupHeading folderGroupDropTarget';
   const folderId=key==='__root'?bookmarkBarRoot():key;
   heading.dataset.folderId=folderId;heading.dataset.folderGroup=key;heading.title='拖曳書籤至此資料夾';heading.tabIndex=0;
   const label=document.createElement('span');label.className='bookmarkGroupLabel';label.textContent=selectedId?(key===selectedId?'目前資料夾':folderById.get(key)?.title||'子資料夾'):folderTitle(key);
   const count=document.createElement('span');count.className='bookmarkGroupCount';count.textContent=group.length+' 個網站';
   const line=document.createElement('span');line.className='bookmarkGroupLine';heading.append(label,count,line);wrap.append(heading);
  }
  for(const item of part){const card=makeCard(item);card.dataset.folderGroup=key;card.dataset.folderId=item.folderId||'';wireReorder(card,item.id,'bookmark');wrap.append(card)}
  shown+=part.length;
 }
 if(shown<list.length){const more=makeButton('載入更多（剩餘 '+(list.length-shown)+' 筆）',()=>{wrap.dataset.visibleLimit=String(visibleLimit+120);renderAll()},'loadMoreBookmarks');wrap.append(more)}
}

let pressVisualTimer=null,pressTimer=null,pressOrigin=null,ignoreClickUntil=0,pressEl=null;
let dragSource=null,dragTarget=null,dragBefore=true,dragKind=null;
let undoOperation=null, undoTimeout=0;
function movementNotice(message,undo){undoOperation=undo||null;clearTimeout(undoTimeout);let region=document.querySelector('#moveNotice');if(!region){region=document.createElement('div');region.id='moveNotice';region.setAttribute('role','status');document.body.append(region)}region.replaceChildren();const label=document.createElement('span');label.textContent=message;region.append(label);if(undo){const btn=document.createElement('button');btn.textContent='↶ 復原';btn.addEventListener('click',async()=>{try{await undoOperation?.();await refresh();movementNotice('已復原上一步移動',null)}catch(e){toast('無法復原：'+e.message)}});region.append(btn)}region.hidden=false;undoTimeout=setTimeout(()=>{region.hidden=true;undoOperation=null},8500)}
function nodePosition(id){const walk=(arr)=>{for(const n of arr){if(n.id===id)return {parentId:n.parentId,index:n.index};const found=walk(n.children||[]);if(found)return found}return null};return walk(nodes)}
async function moveNativeBookmark(id,parentId,index=undefined){const pos=nodePosition(id);if(!pos)throw Error('找不到原位置');recordEditMove(id,pos);const args={parentId};if(index!==undefined)args.index=index;await chrome.bookmarks.move(id,args);await refresh();movementNotice('已移動至「'+(folders.find(f=>f.id===parentId)?.title||'書籤資料夾')+'」',async()=>{await chrome.bookmarks.move(id,{parentId:pos.parentId,index:pos.index})})}
function folderIsDescendant(parent,id){return folderDesc(id).has(parent)}
// Resolve the intended sibling order AFTER removing the dragged item.
function requestedSiblingOrder(siblings,movingId,targetId,after){
 const without=siblings.map(n=>n.id).filter(id=>id!==movingId);
 const at=without.indexOf(targetId);
 if(at<0)throw Error('無法找到目標資料夾的實際位置');
 without.splice(at+(after?1:0),0,movingId);
 return without;
}
async function moveFolderWithVerifiedOrder(id,parentId,expected){
 const wanted=expected.indexOf(id);
 if(wanted<0)throw Error('移動目標順序不完整');
 const verify=async()=> (await chrome.bookmarks.getChildren(parentId)).map(n=>n.id);
 const equals=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 await chrome.bookmarks.move(id,{parentId,index:wanted});
 let actual=await verify();
 // Explicitly verify Chrome's persisted order rather than trusting visual reorder.
 if(!equals(actual,expected)){
  const actualAt=actual.indexOf(id);
  const correction=wanted+(actualAt<wanted?1:-1);
  if(correction>=0&&correction<=actual.length){
   await chrome.bookmarks.move(id,{parentId,index:correction});
   actual=await verify();
  }
 }
 if(!equals(actual,expected))throw Error('Chrome 書籤順序未正確保存，已取消成功提示');
}
async function moveFolderRelative(id,targetId,after){
 if(id===targetId||folderIsDescendant(targetId,id))return;
 const target=folders.find(f=>f.id===targetId),position=nodePosition(id);
 if(!target||!position)return;
 recordEditMove(id,position);
 const siblingNodes=await chrome.bookmarks.getChildren(target.parentId);
 const expected=requestedSiblingOrder(siblingNodes,id,targetId,after);
 if(position.parentId===target.parentId&&expected.indexOf(id)===position.index)return;
 if(position.parentId===target.parentId)await moveFolderWithVerifiedOrder(id,target.parentId,expected);
 else await chrome.bookmarks.move(id,{parentId:target.parentId,index:expected.indexOf(id)});
 await refresh();
 movementNotice('已調整資料夾順序',async()=>{await chrome.bookmarks.move(id,{parentId:position.parentId,index:position.index})});
}
function getDragPayload(e){try{return JSON.parse(e.dataTransfer.getData('text/plain'))}catch{return dragSource}}

// V2.2.8.62: sidebar folders use a self-contained pointer drag state. The
// bookmark card pointer drag remains independent and can drop onto these rows.
let sidebarFolderDrag=null,sidebarDragSuppressClickUntil=0,sidebarExpandTimer=null;
function sidebarClearDropMarks(){
 document.querySelectorAll('#navigation .sidebar-drop-before,#navigation .sidebar-drop-after,#navigation .sidebar-drop-inside').forEach(el=>el.classList.remove('sidebar-drop-before','sidebar-drop-after','sidebar-drop-inside'));
}
function sidebarEndDrag(){
 clearTimeout(sidebarExpandTimer);sidebarExpandTimer=null;
 const d=sidebarFolderDrag;sidebarFolderDrag=null;
 d?.ghost?.remove();d?.row?.classList.remove('dragging');
 sidebarClearDropMarks();document.body.classList.remove('sidebar-folder-dragging');
}
function beginSidebarFolderPointer(e,row,id){
 if(e.button!==0||sidebarFolderDrag||pointerDrag||e.target.closest('.folderToggle,[contenteditable=true],input,select,textarea'))return;
 if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;
 const box=row.getBoundingClientRect();
 sidebarFolderDrag={id,row,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,dx:e.clientX-box.left,dy:e.clientY-box.top,active:false,target:null,ghost:null,expandedId:null};
}
function sidebarDragTarget(x,y,d){
 const hit=document.elementFromPoint(x,y);
 const row=hit?.closest('#navigation .folderDropTarget');
 if(!row)return null;
 const id=row.dataset.folderId;
 if(!id||id===d.id)return null;
 // Do not allow moving a folder into any of its descendants (or through them).
 const descendants=folderDesc(d.id);
 if(descendants.has(id))return null;
 if(row.classList.contains('sidebarRootDropTarget'))return {row,id,zone:'inside'};
 const rect=row.getBoundingClientRect(),relative=(y-rect.top)/Math.max(1,rect.height);
 const zone=relative<.26?'before':relative>.74?'after':'inside';
 return {row,id,zone};
}
function sidebarBeginActiveDrag(d){
 d.active=true;sidebarDragSuppressClickUntil=Date.now()+700;
 d.row.classList.add('dragging');document.body.classList.add('sidebar-folder-dragging');
 const rect=d.row.getBoundingClientRect(),ghost=d.row.cloneNode(true);
 ghost.classList.remove('dragging','folderDropTarget');ghost.classList.add('sidebarFolderGhost');
 ghost.removeAttribute('id');ghost.querySelector('.folderToggle')?.remove();
 ghost.style.width=rect.width+'px';ghost.style.left=(d.startX-d.dx)+'px';ghost.style.top=(d.startY-d.dy)+'px';
 document.body.append(ghost);d.ghost=ghost;
}
async function moveSidebarFolder(d,target){
 if(!target)return;
 const source=nodePosition(d.id);if(!source)throw Error('找不到來源資料夾');
 const {id,zone}=target;
 let parentId,index,description,expected=null;
 if(zone==='inside'){
  parentId=id;
  if(source.parentId===parentId)return;
  if(folderDesc(d.id).has(parentId))throw Error('不能移入自己的子資料夾');
  description='已移入資料夾';
 }else{
  const targetPos=nodePosition(id);
  if(!targetPos)throw Error('找不到目標資料夾');
  parentId=targetPos.parentId;
  if(folderDesc(d.id).has(parentId))throw Error('不能移到自己的子資料夾');
  const siblings=await chrome.bookmarks.getChildren(parentId);
  expected=requestedSiblingOrder(siblings,d.id,id,zone==='after');
  index=expected.indexOf(d.id);
  if(source.parentId===parentId&&source.index===index)return;
  description='已調整資料夾順序';
 }
 if(expected&&source.parentId===parentId){
  await moveFolderWithVerifiedOrder(d.id,parentId,expected);
 }else{
  const args={parentId};if(index!==undefined)args.index=index;
  await chrome.bookmarks.move(d.id,args);
  if(expected){const actual=(await chrome.bookmarks.getChildren(parentId)).map(n=>n.id);
   if(actual.length!==expected.length||actual.some((v,i)=>v!==expected[i]))throw Error('跨層排序結果未與 Chrome 書籤一致');}
 }
 await refresh();
 movementNotice(description,async()=>{await chrome.bookmarks.move(d.id,{parentId:source.parentId,index:source.index})});
}
document.addEventListener('pointermove',e=>{
 const d=sidebarFolderDrag;if(!d||e.pointerId!==d.pointerId)return;
 if(!d.active){if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<6)return;sidebarBeginActiveDrag(d)}
 e.preventDefault();sidebarDragSuppressClickUntil=Date.now()+650;
 d.ghost.style.left=(e.clientX-d.dx)+'px';d.ghost.style.top=(e.clientY-d.dy)+'px';
 const target=sidebarDragTarget(e.clientX,e.clientY,d);
 sidebarClearDropMarks();d.target=target;
 if(target){target.row.classList.add('sidebar-drop-'+target.zone)}
 // Open a collapsed destination after a deliberate hover, not immediately.
 const expandId=target?.zone==='inside'&&state.collapsedFolders?.[target.id]?target.id:null;
 if(expandId!==d.expandedId){
  clearTimeout(sidebarExpandTimer);sidebarExpandTimer=null;d.expandedId=expandId;
  if(expandId)sidebarExpandTimer=setTimeout(()=>{
   if(sidebarFolderDrag!==d||!d.active||d.expandedId!==expandId)return;
   state.collapsedFolders[expandId]=false;void save();renderNav();d.target=null;
  },650);
 }
 const nav=document.querySelector('#navigation');
 if(nav){const r=nav.getBoundingClientRect();if(e.clientY>r.bottom-28)nav.scrollTop+=11;else if(e.clientY<r.top+28)nav.scrollTop-=11}
},{passive:false});
document.addEventListener('pointerup',async e=>{
 const d=sidebarFolderDrag;if(!d||e.pointerId!==d.pointerId)return;
 const target=d.target,active=d.active;sidebarEndDrag();
 if(!active||!target)return;
 try{await moveSidebarFolder(d,target)}catch(err){toast('資料夾移動失敗：'+(err?.message||String(err)))}
});
document.addEventListener('pointercancel',e=>{if(sidebarFolderDrag?.pointerId===e.pointerId)sidebarEndDrag()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sidebarFolderDrag){sidebarDragSuppressClickUntil=Date.now()+650;sidebarEndDrag()}});


let editSession=null,editCancelInProgress=false;
function beginEditSession(){if(editSession)return;editSession={cardOrder:clone(state.cardOrder),quickBySpace:new Map(state.spaces.map(w=>[w.id,clone(w.quick)])),moves:[]};}
function recordEditMove(id,pos){if(state.cardEditing&&editSession&&!editCancelInProgress&&pos?.parentId!=null)editSession.moves.push({id,parentId:pos.parentId,index:pos.index});}
async function cancelCardEdit(){if(!state.cardEditing)return;const snapshot=editSession;editCancelInProgress=true;setCardEdit(false);if(!snapshot){editCancelInProgress=false;return}
 try{
  await workspaceSaveQueue.catch(()=>{});
  state.cardOrder=clone(snapshot.cardOrder);
  for(const ws of state.spaces)if(snapshot.quickBySpace.has(ws.id))ws.quick=clone(snapshot.quickBySpace.get(ws.id));
  for(const m of [...snapshot.moves].reverse()){try{await chrome.bookmarks.move(m.id,{parentId:m.parentId,index:m.index})}catch(err){console.warn('Unable to restore moved bookmark',m.id,err)}}
  await save();await refresh();toast('已取消編輯並還原排列');
 }catch(err){toast('部分編輯無法還原：'+err.message)}finally{editCancelInProgress=false;editSession=null}
}
function removeHoldRing(el){if(!el)return;el.classList.remove('press-holding');el.querySelector(':scope > .holdRing46')?.remove();}
function addHoldRing(el,x,y){
 removeHoldRing(el);
 const ring=document.createElement('span');ring.className='holdRing46';ring.setAttribute('aria-hidden','true');
 ring.style.left=x+'px';ring.style.top=y+'px';
 ring.innerHTML='<svg viewBox="0 0 44 44" width="44" height="44"><circle class="holdTrack46" cx="22" cy="22" r="18"/><circle class="holdArc46" cx="22" cy="22" r="18"/></svg>';
 el.appendChild(ring);
 const arc=ring.querySelector('.holdArc46');const perimeter=2*Math.PI*18;
 arc.style.strokeDasharray=String(perimeter);arc.style.strokeDashoffset=String(perimeter);
 // The SVG animation starts only after the 200ms hold threshold.
 if(arc.animate){ring._animation=arc.animate([{strokeDashoffset:perimeter},{strokeDashoffset:0}],{duration:800,iterations:1,fill:'forwards',easing:'linear'});}
 else {arc.style.transition='stroke-dashoffset 800ms linear';requestAnimationFrame(()=>{if(ring.isConnected)arc.style.strokeDashoffset='0'});}
}
function clearPress(){clearTimeout(pressTimer);clearTimeout(pressVisualTimer);pressTimer=null;pressVisualTimer=null;if(pressEl){removeHoldRing(pressEl);pressEl.style.removeProperty('--hold-x');pressEl.style.removeProperty('--hold-y');pressEl=null}pressOrigin=null}
function clearDragHint(){if(dragTarget)dragTarget.classList.remove('drop-before','drop-after');dragTarget=null;dragSource=null;dragKind=null;document.querySelectorAll('.dragging').forEach(x=>x.classList.remove('dragging'))}
function setCardEdit(on){clearPress();if(on&&!state.cardEditing)beginEditSession();if(!on&&!editCancelInProgress)editSession=null;state.cardEditing=!!on;document.body.classList.toggle('card-editing',!!on);const bar=$('#editModeBar');bar.hidden=!on;document.querySelectorAll('#cards .card,#quickCards .shortcut').forEach(el=>{el.draggable=false;const grip=el.querySelector('.cardDragGrip');if(grip)grip.draggable=false;el.title='直接拖曳卡片即可調整排列'});if(!on)clearDragHint();}
// Long-press entry intentionally removed in V2.2.8.53.

// V2.2.0: Pointer-based card dragging works independently of native HTML drag-and-drop.
let pointerDrag=null;
function clearPointerDrag(){
 const d=pointerDrag;if(!d)return;
 d.ghost?.remove();d.el.classList.remove('dragging');
 document.querySelectorAll('.drop-before,.drop-after,.folderDropInside').forEach(x=>x.classList.remove('drop-before','drop-after','folderDropInside'));
 pointerDrag=null;
}
function pointerDestination(x,y,d){
 if(d.ghost)d.ghost.style.visibility='hidden';
 const found=document.elementFromPoint(x,y);
 if(d.ghost)d.ghost.style.visibility='visible';
 const heading=found?.closest('#cards .folderGroupDropTarget');
 if(heading&&d.kind==='bookmark')return {type:'group',el:heading};
 const folder=found?.closest('.folderDropTarget');
 if(folder)return {type:'folder',el:folder};
 const card=found?.closest(d.kind==='quick'?'#quickCards .shortcut':'#cards .card');
 if(card&&card!==d.el)return {type:'card',el:card};
 // On an empty part of a grouped grid, resolve the folder from the preceding
 // group heading, including the entire vertical region up to the next heading.
 if(d.kind==='bookmark'&&found?.closest('#cards')){
  const headings=[...document.querySelectorAll('#cards .folderGroupDropTarget')];
  for(let i=headings.length-1;i>=0;i--){
   const bounds=headings[i].getBoundingClientRect();
   const next=i+1<headings.length?headings[i+1].getBoundingClientRect().top:Infinity;
   if(y>=bounds.top&&y<next)return {type:'group',el:headings[i]};
  }
 }
 return null;
}
function wirePointerCardDrag(el,id,kind,grip){
 el.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointerDrag)return;
  if(e.target.closest('input,select,textarea,[contenteditable=true]'))return;
  if(e.target.closest('button')&&!e.target.closest('.cardDragGrip'))return;
  const r=el.getBoundingClientRect();
  pointerDrag={el,id,kind,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,active:false,target:null,before:true,ghost:null};
  // The source card stays in the original grid until successful drop.
 });
}
function beginPointerDrag(d){
 d.active=true;ignoreClickUntil=Date.now()+450;d.el.classList.add('dragging');
 const rect=d.el.getBoundingClientRect();
 const ghost=d.el.cloneNode(true);ghost.removeAttribute('id');ghost.classList.remove('dragging');ghost.classList.add('cardPointerGhost');
 ghost.style.width=rect.width+'px';ghost.style.height=rect.height+'px';ghost.style.left=(d.startX-d.dx)+'px';ghost.style.top=(d.startY-d.dy)+'px';
 document.body.append(ghost);d.ghost=ghost;
}
document.addEventListener('pointermove',e=>{
 const d=pointerDrag;if(!d||e.pointerId!==d.pointerId)return;
 if(!d.active){if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<6)return;beginPointerDrag(d)}
 e.preventDefault();d.ghost.style.left=(e.clientX-d.dx)+'px';d.ghost.style.top=(e.clientY-d.dy)+'px';
 const newTarget=pointerDestination(e.clientX,e.clientY,d);
 document.querySelectorAll('.drop-before,.drop-after,.folderDropInside').forEach(n=>n.classList.remove('drop-before','drop-after','folderDropInside'));
 d.target=newTarget;
 if(newTarget?.type==='folder'||newTarget?.type==='group')newTarget.el.classList.add('folderDropInside');
 if(newTarget?.type==='card'){
  const r=newTarget.el.getBoundingClientRect();
  const parent=newTarget.el.parentElement;
  const vertical=getComputedStyle(parent).display==='flex'&&getComputedStyle(parent).flexDirection==='column';
  d.before=vertical?e.clientY<r.top+r.height/2:e.clientX<r.left+r.width/2;
  newTarget.el.classList.add(d.before?'drop-before':'drop-after');
 }
 // Keep scrolling possible while dragging near the viewport edge.
 if(e.clientY>innerHeight-48)window.scrollBy(0,12);
 if(e.clientY<50)window.scrollBy(0,-12);
},{passive:false});
function captureCardPositions(){return new Map([...document.querySelectorAll('#cards .card,#quickCards .shortcut')].filter(e=>e.dataset.siteId||e.dataset.quickId).map(el=>[el.dataset.quickId?'q:'+el.dataset.quickId:'b:'+el.dataset.siteId,el.getBoundingClientRect()]));}
function animateCardReflow(before){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;requestAnimationFrame(()=>{for(const el of document.querySelectorAll('#cards .card,#quickCards .shortcut')){const id=el.dataset.quickId?'q:'+el.dataset.quickId:'b:'+el.dataset.siteId;const old=before.get(id);if(!old)continue;const next=el.getBoundingClientRect();const dx=old.left-next.left,dy=old.top-next.top;if(Math.abs(dx)+Math.abs(dy)<2)continue;el.animate([{transform:`translate(${dx}px, ${dy}px)`,filter:'brightness(1.05)'},{transform:'translate(0,0)',filter:'brightness(1)'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})}})}
async function moveBookmarkAtTarget(bookmarkId, targetBookmarkId, before){
 const source=nodePosition(bookmarkId),target=nodePosition(targetBookmarkId);
 if(!source||!target)throw Error('找不到書籤位置');
 let index=target.index+(before?0:1);
 if(source.parentId===target.parentId&&source.index<index)index--;
 if(source.parentId===target.parentId&&source.index===index)return false;
 recordEditMove(bookmarkId,source);
 await chrome.bookmarks.move(bookmarkId,{parentId:target.parentId,index});
 await refresh();
 movementNotice('已調整書籤順序與位置',async()=>{await chrome.bookmarks.move(bookmarkId,{parentId:source.parentId,index:source.index})});
 return true;
}
function useManualBookmarkOrder(){const select=$('#sort');if(![...select.options].some(o=>o.value==='manual'))select.add(new Option('自訂排列','manual'));select.value='manual'}
document.addEventListener('pointerup',async e=>{
 const d=pointerDrag;if(!d||e.pointerId!==d.pointerId)return;
 const target=d.target,before=d.before,active=d.active;
 const beforePositions=captureCardPositions();clearPointerDrag();
 if(!active||!target)return;
 try{
  if(target.type==='folder'||target.type==='group'){
   const folderId=target.el.dataset.folderId;
   const bookmarkId=d.kind==='bookmark'?d.id:current().quick.find(q=>q.id===d.id)?.bookmarkId;
   if(!bookmarkId||!folderId){toast('無法判斷目標資料夾');return}
   const source=nodePosition(bookmarkId);if(source?.parentId===folderId){toast('已位於此資料夾');return}
   await moveNativeBookmark(bookmarkId,folderId);return;
  }
  const targetId=d.kind==='bookmark'?target.el.dataset.siteId:target.el.dataset.quickId;
  if(!targetId||targetId===d.id)return;
  if(d.kind==='quick'){
   const list=current().quick,a=list.findIndex(v=>v.id===d.id);if(a<0)return;
   const moved=list.splice(a,1)[0],b=list.findIndex(v=>v.id===targetId);if(b<0)return;
   list.splice(b+(before?0:1),0,moved);await save();renderQuick();animateCardReflow(beforePositions);
  }else{
   useManualBookmarkOrder();await moveBookmarkAtTarget(d.id,targetId,before);
   animateCardReflow(beforePositions);
  }
  toast('拖曳位置已儲存');
 }catch(error){console.error('Bookmark drag failed',error);toast('拖曳失敗：'+error.message);await refresh().catch(()=>{})}
});

document.addEventListener('pointercancel',e=>{if(pointerDrag?.pointerId===e.pointerId)clearPointerDrag()});
window.addEventListener('blur',clearPointerDrag);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pointerDrag){clearPointerDrag();ignoreClickUntil=Date.now()+450;}});

function wireReorder(el,id,kind){
 const grip=document.createElement('button');grip.type='button';grip.className='cardDragGrip';grip.textContent='⠿';grip.title='拖曳卡片可直接排序';grip.draggable=false;grip.setAttribute('aria-label','拖曳調整順序');grip.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});el.prepend(grip);wirePointerCardDrag(el,id,kind,grip);
 el.addEventListener('dragstart',e=>e.preventDefault());
}
$('#editModeHelp').addEventListener('click',()=>toast('拖曳卡片至指定位置；Esc 或「完成」返回瀏覽。圖標模式的管理按鈕僅編輯時顯示。'));$('#finishCardEdit').addEventListener('click',()=>{setCardEdit(false);toast('編輯已完成')});$('#cancelCardEdit').addEventListener('click',()=>void cancelCardEdit());document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.cardEditing){e.preventDefault();void cancelCardEdit()}});
function arrangeBlocks(){const main=$('.main'),sec=$('#sections');$('#bookmarkSearchWrap').hidden=state.visible.bookmark===false;for(const name of state.blockOrder){const el=$(`[data-block="${name}"]`);if(!el)continue;(name==='web'||name==='bookmark'?main:sec).append(el);if(name==='web'||name==='bookmark')main.insertBefore(el,sec);el.hidden=state.visible[name]===false;el.draggable=!!state.editing;el.ondragstart=e=>{if(!state.editing){e.preventDefault();return}e.dataTransfer.setData('text/block',name);el.classList.add('dragging')};el.ondragend=()=>el.classList.remove('dragging');el.ondragover=e=>{if(state.editing)e.preventDefault()};el.ondrop=async e=>{if(!state.editing)return;e.preventDefault();const src=e.dataTransfer.getData('text/block'),a=state.blockOrder.indexOf(src),b=state.blockOrder.indexOf(name);if(a<0||b<0||a===b)return;state.blockOrder.splice(b,0,state.blockOrder.splice(a,1)[0]);await save();arrangeBlocks()}}document.body.classList.toggle('editing',!!state.editing)}
function render(){renderNav();renderSwitch();renderQuick();renderAll();arrangeBlocks();updateWorkspaceHeader();wsInlineRender()} 
function updateWorkspaceHeader(){const w=current();const t=document.querySelector('header h1'),sub=document.querySelector('header .subtitle');if(t)t.textContent=w.name;if(sub){sub.textContent=w.description||'';sub.hidden=!w.description}}
function openEdit(site){editSite=site||null;$('#editTitle').textContent=site?'編輯 Chrome 書籤':'新增 Chrome 書籤';const f=$('#editForm');f.elements.title.value=site?.title||'';f.elements.url.value=site?.url||'';const sel=f.elements.parent;sel.replaceChildren();for(const item of folders){const o=new Option('　'.repeat(Math.min(item.depth,5))+item.title,item.id);sel.add(o)}if(!sel.length)sel.add(new Option('書籤列','1'));sel.value=site?.parentId||'1';$('#formError').textContent='';$('#editor').showModal()}
let pendingDelete=null,deleteTimer=null,nativeBookmarkBusy70=false;
function hideDeleteUndo(){clearTimeout(deleteTimer);pendingDelete=null;$('#undoDelete').hidden=true}
async function restoreDeletedBookmark(){
 if(!pendingDelete||nativeBookmarkBusy70)return;
 const backup=pendingDelete;
 nativeBookmarkBusy70=true;clearTimeout(deleteTimer);
 $('#undoDeleteButton').disabled=true;$('#undoDeleteClose').disabled=true;
 let restored;
 try{restored=await chrome.bookmarks.create({parentId:backup.site.parentId,index:backup.site.index,title:backup.site.title,url:backup.site.url})}
 catch(err){toast('Chrome 書籤尚未復原，可再次嘗試：'+err.message);return}
 finally{nativeBookmarkBusy70=false;$('#undoDeleteButton').disabled=false;$('#undoDeleteClose').disabled=false}
 // Native restore succeeded: never retry create after a metadata error.
 hideDeleteUndo();
 if(backup.favorite)state.favorites[restored.id]=true;
 if(backup.alias!==undefined)state.aliases[restored.id]=backup.alias;
 for(const entry of backup.quick){
  const ws=state.spaces.find(w=>w.id===entry.spaceId);
  if(ws){
   const ref={...entry.ref,bookmarkId:restored.id,url:restored.url};
   const i=ws.quick.findIndex(q=>q.id===ref.id);
   if(i<0)ws.quick.push(ref);else if(ws.quick[i].bookmarkId===backup.site.id)ws.quick[i]=ref;
  }
 }
 try{await save();toast('已復原 Chrome 書籤')}
 catch(err){toast('已復原 Chrome 書籤，但工作台設定未能儲存：'+err.message)}
 await refresh();
}
$('#undoDeleteButton').onclick=restoreDeletedBookmark;$('#undoDeleteClose').onclick=hideDeleteUndo;
async function removeBookmark(site){
 if(nativeBookmarkBusy70||!confirm('要刪除 Chrome 書籤「'+site.title+'」嗎？刪除後可於 8 秒內復原。'))return;
 const backup={site:clone(site),favorite:!!state.favorites[site.id],alias:state.aliases?.[site.id],quick:state.spaces.flatMap(w=>w.quick.filter(q=>q.bookmarkId===site.id).map(ref=>({spaceId:w.id,ref:clone(ref)})))};
 nativeBookmarkBusy70=true;
 try{
  const r=await chrome.storage.local.get(RESTORE_JOURNAL261);
  if(r[RESTORE_JOURNAL261]?.phase==='pending')throw Error('正在驗證還原，請重新整理後再刪除');
  await chrome.bookmarks.remove(site.id);
 }catch(err){toast('未刪除 Chrome 書籤：'+err.message);return}
 finally{nativeBookmarkBusy70=false}
 // Arm Undo before settings persistence or redraw: the native delete already happened.
 hideDeleteUndo();pendingDelete=backup;
 $('#undoDeleteText').textContent='已刪除「'+site.title+'」';$('#undoDelete').hidden=false;
 deleteTimer=setTimeout(hideDeleteUndo,8000);
 delete state.favorites[site.id];
 for(const w of state.spaces)w.quick=w.quick.filter(x=>x.bookmarkId!==site.id);
 try{await save()}
 catch(err){toast('Chrome 書籤已刪除，但工作台設定未能儲存：'+err.message)}
 await refresh();
}
function simple(action,entity=null){simpleAction={action,entity};const f=$('#simpleForm'),name=f.elements.name,parent=f.elements.parent;$('#simpleParentWrap').hidden=true;$('#simpleNameWrap').hidden=false;$('#simpleHint').textContent='';name.value='';$('#simpleTitle').textContent=({createFolder:'新增 Chrome 資料夾',renameFolder:'重新命名 Chrome 分類',moveFolder:'移動 Chrome 資料夾',createGroup:'新增常用分類',renameGroup:'編輯常用分類',createSub:'新增子分類',renameSub:'編輯子分類',newWS:'新增工作空間',editWS:'管理工作空間',quickGroup:'移動常用網站分類',aliasQuick:'自訂卡片名稱',addQuick:'加入常用網站'})[action]||'編輯';
if(['renameFolder','renameGroup'].includes(action))name.value=entity.title||entity.name;if(action==='renameSub')name.value=entity.s.name;if(action==='aliasQuick')name.value=entity.alias||'';if(action==='editWS')name.value=entity.name;
if(['createFolder','moveFolder','quickGroup','addQuick'].includes(action)){const opts=action==='createFolder'||action==='moveFolder'?[{id:bookmarkBarRoot(),name:'書籤列'},...folders.filter(x=>x.id!==bookmarkBarRoot()).map(x=>({id:x.id,name:x.path}))]:current().groups.map(x=>({id:x.id,name:x.name}));parent.replaceChildren(...opts.map(x=>new Option(x.name,x.id)));$('#simpleParentWrap').hidden=false;if(action==='moveFolder'||action==='quickGroup'||action==='addQuick')$('#simpleNameWrap').hidden=true;if(action==='createFolder')parent.value=entity?.id||'1';if(action==='quickGroup')parent.value=entity.group||current().groups[0].id}
if(action==='addQuick')$('#simpleHint').textContent='將網站加入當前工作空間；不會移動 Chrome 書籤。';if(action==='editWS')$('#simpleHint').textContent='圖標可在名稱後加上空格與 Emoji；複製或刪除工作空間請使用工作空間下方的編輯區。';$('#simpleDialog').showModal();if(!$('#simpleNameWrap').hidden)name.focus()}
async function addQuick(site){const ws=current();if(isQuick(site)){toast('這個網站已在常用捷徑');return}if(!ws.groups.length)ws.groups=[{id:uid(),name:'常用網站',subs:[]}];ws.quick.push({id:uid(),bookmarkId:site.id,url:site.url,group:ws.groups[0].id,sub:'all',alias:''});await save();renderQuick();renderAll();toast('已加入常用網站捷徑');window.dispatchEvent(new CustomEvent('workspace-guide:action',{detail:{type:'shortcut'}}))}
function openShortcutDialog(){const d=$('#shortcutDialog');d.querySelector('form').reset();$('#shortcutError').textContent='';d.showModal();d.querySelector('input[name=title]').focus()}
$('#shortcutForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,title=f.elements.title.value.trim(),url=safeUrl(f.elements.url.value);if(!title||!url){$('#shortcutError').textContent='請輸入有效名稱與網址';return}try{let site=items.find(x=>x.url===url);if(!site){const root=folders.find(x=>x.parentId==='0')||folders[0];const node=await chrome.bookmarks.create({parentId:root?.id||'1',title,url});site={...node,folderId:node.parentId}}await addQuick(site);$('#shortcutDialog').close();await refresh()}catch(error){$('#shortcutError').textContent='新增失敗：'+error.message}});
$('#simpleForm').addEventListener('submit',async e=>{e.preventDefault();const {action,entity}=simpleAction,f=e.currentTarget,n=f.elements.name.value.trim(),id=f.elements.parent.value,ws=current();try{if(action==='createFolder')await chrome.bookmarks.create({parentId:id||'1',title:n});if(action==='renameFolder')await chrome.bookmarks.update(entity.id,{title:n});if(action==='moveFolder')await chrome.bookmarks.move(entity.id,{parentId:id});if(action==='createGroup')ws.groups.push({id:uid(),name:n,subs:[]});if(action==='renameGroup')entity.name=n;if(action==='createSub')entity.subs.push({id:uid(),name:n});if(action==='renameSub')entity.s.name=n;if(action==='quickGroup'){entity.group=id;const g=ws.groups.find(x=>x.id===id);const choices=['全部',...(g?.subs||[]).map(x=>x.name)];const choice=prompt('選擇子分類：輸入 0–'+(choices.length-1)+'\n'+choices.map((x,i)=>i+' '+x).join('\n'),'0');const ix=Number(choice);entity.sub=Number.isInteger(ix)&&ix>0&&ix<choices.length?g.subs[ix-1].id:'all'}if(action==='aliasQuick')entity.alias=n;if(action==='addQuick'){const g=ws.groups.find(x=>x.id===id),choices=['全部',...(g?.subs||[]).map(x=>x.name)],answer=choices.length>1?prompt('選擇子分類：\n'+choices.map((x,i)=>i+' '+x).join('\n'),'0'):'0',ix=Number(answer);ws.quick.push({id:uid(),bookmarkId:entity.id,url:entity.url,group:id,sub:Number.isInteger(ix)&&ix>0&&ix<choices.length?g.subs[ix-1].id:'all',alias:''})}if(action==='newWS')state.spaces.push({id:uid(),name:n,icon:'◈',groups:[{id:uid(),name:'常用網站',subs:[]}],quick:[]});if(action==='editWS')entity.name=n;$('#simpleDialog').close();await save();await refresh()}catch(err){toast('儲存失敗：'+err.message)}});
$('#editForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,title=f.elements.title.value.trim(),url=safeUrl(f.elements.url.value),parentId=f.elements.parent.value;if(!title||!url){$('#formError').textContent='請輸入有效的 http / https 網址';return}try{if(editSite){await chrome.bookmarks.update(editSite.id,{title,url});if(editSite.parentId!==parentId)await chrome.bookmarks.move(editSite.id,{parentId})}else await chrome.bookmarks.create({title,url,parentId});$('#editor').close();await refresh();toast('Chrome 書籤已儲存');if(editSite)window.dispatchEvent(new CustomEvent('workspace-guide:action',{detail:{type:'edit'}}))}catch(e){$('#formError').textContent=e.message}});
// V2.2.8.18: the page width is controlled by the settings dialog's real state.
// The close event runs for the X button, Escape and programmatic close alike.
const settingsDrawer = $('#settings');
const restoreFullHomepage = () => {
  document.body.classList.remove('settings-drawer-open');
  window.dispatchEvent(new Event('resize'));
};
settingsDrawer.addEventListener('close', restoreFullHomepage);
// Cover cases in which the dialog loses its open attribute independently.
const settingsDrawerObserver = new MutationObserver(() => {
  if (!settingsDrawer.open) restoreFullHomepage();
});
settingsDrawerObserver.observe(settingsDrawer, {attributes:true, attributeFilter:['open']});
if (!settingsDrawer.open) restoreFullHomepage();
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());$('#newFolder').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();showRootFolderMenu({clientX:r.left,clientY:r.bottom+5})};$('#manageGroup').onclick=()=>simple('createGroup');$('#addQuick').onclick=openShortcutDialog;$('#bookmarkSearch').oninput=e=>{bookQ=e.target.value;renderAll()};$('#sort').add(new Option('自訂排列','manual'));$('#sort').onchange=renderAll;$('#cardMode').onchange=()=>{state.cardMode=$('#cardMode').value;save();renderAll()};
// V2.2.8.42 - unified search (local bookmarks, spaces and online suggestions).
const searchInput=$('#webSearch'),suggestBox=$('#smartSuggestions'),searchEngineSelect=$('#engine');let suggestionRows=[],suggestIndex=-1,suggestTimer=null,suggestAbort=null,suggestSerial=0;
function cancelPendingSuggestions(){clearTimeout(suggestTimer);suggestTimer=null;suggestSerial++;suggestAbort?.abort();suggestAbort=null}
function dismissSuggestions(){cancelPendingSuggestions();suggestBox.hidden=true;searchInput.setAttribute('aria-expanded','false');suggestIndex=-1;suggestionRows=[]}
// V2.2.8.52: keyword search uses existing search-engine selector; image content has a separate Lens dialog.
function syncImageSearchUI(){
 searchEngineSelect.hidden=false;searchEngineSelect.style.display='';
 const placeholders={'zh-TW':'搜尋網路上的任何內容…','zh-CN':'搜索网络上的任何内容…',en:'Search the web…',ja:'ウェブを検索…',ko:'웹에서 검색…',fr:'Rechercher sur le Web…',de:'Im Web suchen…',es:'Buscar en la Web…','pt-BR':'Pesquisar na Web…'};
 searchInput.placeholder=placeholders[document.documentElement.lang]||placeholders['zh-TW'];
}
function doWebSearch(q){
 const term=q.trim();if(!term)return;
 const image=state.searchMode==='image';
 const links={google:'https://www.google.com/search?q=',bing:'https://www.bing.com/search?q=',youtube:'https://www.youtube.com/results?search_query='};
 const url=image?'https://www.google.com/search?tbm=isch&q='+encodeURIComponent(term):(links[state.engine]||links.google)+encodeURIComponent(term);
 const key=image?'imageSearchHistory':'searchHistory';state[key]=[term,...state[key].filter(x=>x!==term)].slice(0,20);
 save();dismissSuggestions();openWorkspaceLink(url);
}


// V2.2.8.52: Lens UI, image drop, clipboard and file preview. Images remain local.
const lensButton=$('#googleLensButton'),lensOverlay=$('#lensOverlay'),lensDialog=$('.lensDialog'),lensZone=$('#lensDropzone'),lensFile=$('#lensFileInput'),lensPreview=$('#lensPreview'),lensUrl=$('#lensUrl'),lensStatus=$('#lensStatus');
let lensObjectUrl=null,lensSelectedFile=null,lensPreviousFocus=null,lensDragDepth=0,lensZoneDepth=0;
const lensLocales={
 'zh-TW':['Google Lens 以圖搜圖','使用 Google Lens 搜尋圖片','將圖片拖曳到這裡，或','上傳檔案','或','貼上圖片連結','搜尋','搜尋圖片','更換圖片','移除','按「搜尋圖片」會將所選圖片直接提交至 Google Lens，並在新分頁顯示搜尋結果。','可預覽 PNG、JPG、WebP、GIF 圖片','僅接受圖片檔案','圖片超過 25 MB，請選擇較小的檔案','圖片已準備完成','網址格式不正確','此連結不是一般的 http(s) 圖片網址'],
 'zh-CN':['Google Lens 以图搜图','使用 Google Lens 搜索图片','将图片拖到这里，或','上传文件','或','粘贴图片链接','搜索','前往 Google Lens 上传','更换图片','移除','点击搜索图片，将图片直接发送至 Google Lens 并在新标签页查看结果。','支持预览 PNG、JPG、WebP、GIF 图片','仅接受图片文件','图片超过 25 MB','图片已准备完成','图片地址格式无效','此链接不是 http(s) 图片地址'],
 en:['Search with Google Lens','Search images with Google Lens','Drop an image here or','upload a file','or','Paste an image URL','Search','Search image','Change image','Remove','Search submits your selected image directly to Google Lens in a new tab.','Preview PNG, JPG, WebP and GIF images','Only image files are supported','Image exceeds 25 MB','Image preview ready; select the file again on Google Lens','Invalid image URL','Please use an http(s) image URL'],
 ja:['Google Lens で画像検索','Google Lens で画像検索','ここに画像をドロップ、または','ファイルを選択','または','画像 URL を貼り付け','検索','画像を検索','画像を変更','削除','画像検索で選択した画像を Google Lens に直接送信します。','PNG、JPG、WebP、GIF をプレビュー','画像ファイルのみ対応','25 MB を超えています','画像をプレビューしました。Google Lens で再選択してください','URL が無効です','http(s) URL を入力してください'],
 ko:['Google Lens 이미지 검색','Google Lens로 이미지 검색','여기에 이미지를 놓거나','파일 업로드','또는','이미지 링크 붙여넣기','검색','이미지 검색','이미지 변경','삭제','이미지 검색을 누르면 Google Lens에 바로 전송합니다.','PNG, JPG, WebP, GIF 미리보기','이미지 파일만 지원','25MB 초과','이미지가 준비되었습니다. Google Lens에서 다시 선택하세요','잘못된 주소','http(s) 주소를 입력하세요'],
 fr:['Rechercher avec Google Lens','Recherche par image avec Google Lens','Déposez une image ici ou','importez un fichier','ou','Coller une URL d’image','Rechercher','Rechercher cette image','Changer d’image','Supprimer','La recherche envoie directement cette image à Google Lens.','Aperçu PNG, JPG, WebP, GIF','Images uniquement','Plus de 25 Mo','Aperçu prêt ; réimportez dans Google Lens','URL invalide','Utilisez une URL http(s)'],
 de:['Mit Google Lens suchen','Bildersuche mit Google Lens','Bild hier ablegen oder','Datei auswählen','oder','Bild-URL einfügen','Suchen','Bild suchen','Bild ändern','Entfernen','Die Suche sendet das Bild direkt an Google Lens.','Vorschau PNG, JPG, WebP, GIF','Nur Bilddateien','Über 25 MB','Vorschau bereit; bitte bei Google Lens erneut auswählen','Ungültige URL','Bitte http(s)-URL verwenden'],
 es:['Buscar con Google Lens','Buscar imágenes con Google Lens','Arrastra una imagen aquí o','sube un archivo','o','Pegar URL de imagen','Buscar','Buscar imagen','Cambiar imagen','Quitar','Buscar envía la imagen directamente a Google Lens.','Vista previa PNG, JPG, WebP, GIF','Solo imágenes','Más de 25 MB','Vista previa lista; selecciona el archivo en Google Lens','URL no válida','Usa una URL http(s)'],
 'pt-BR':['Pesquisar com Google Lens','Pesquisar imagens com Google Lens','Solte uma imagem aqui ou','envie arquivo','ou','Colar URL da imagem','Pesquisar','Buscar imagen','Trocar imagem','Remover','A pesquisa envia a imagem diretamente ao Google Lens.','Prévia PNG, JPG, WebP, GIF','Apenas imagens','Mais de 25 MB','Prévia pronta; selecione o arquivo no Google Lens','URL inválida','Use URL http(s)']
};
function lensLang(){return lensLocales[document.documentElement.lang]||lensLocales['zh-TW']}
function syncLensUI(){const t=lensLang();lensButton.title=t[0];lensButton.setAttribute('aria-label',t[0]);$('#lensTitle').textContent=t[1];$('#lensDropLead').textContent=t[2];$('#lensChoose').textContent=t[3];$('#lensOr').textContent=t[4];lensUrl.placeholder=t[5];$('#lensSearchUrl').textContent=t[6];$('#lensOpenGoogle').textContent=t[7];$('#lensReplace').textContent=t[8];$('#lensRemove').textContent=t[9];$('#lensNotice').textContent=t[10];$('#lensFileHelp').textContent=t[11]}
function lensOpen(){dismissSuggestions();lensPreviousFocus=document.activeElement;lensOverlay.hidden=false;document.body.classList.add('lensModalOpen');$('#lensClose').focus()}
function lensClose(){lensOverlay.hidden=true;document.body.classList.remove('lensModalOpen');$('#webForm').classList.remove('lensDragOver');lensZone.classList.remove('lensOver');lensPreviousFocus?.focus?.()}
function lensSetStatus(s){lensStatus.textContent=s||''}
function lensClear(){lensSelectedFile=null;if(lensObjectUrl){URL.revokeObjectURL(lensObjectUrl);lensObjectUrl=null}$('#lensPreviewImage').removeAttribute('src');lensPreview.hidden=true;$('#lensEmpty').hidden=false;$('#lensFileActions').hidden=true;lensFile.value='';lensSetStatus('')}
function lensSetFile(f){if(!f)return;const t=lensLang();if(!f.type.startsWith('image/')){lensOpen();lensSetStatus(t[12]);return}if(f.size>20*1024*1024){lensOpen();lensSetStatus(t[13]);return}lensClear();lensSelectedFile=f;lensObjectUrl=URL.createObjectURL(f);$('#lensPreviewImage').src=lensObjectUrl;$('#lensPreviewName').textContent=f.name||'image';$('#lensPreviewSize').textContent=(f.size/1048576).toFixed(2)+' MB';lensPreview.hidden=false;$('#lensEmpty').hidden=true;$('#lensFileActions').hidden=false;lensOpen();lensSetStatus('')}
function lensImageDrag(data){if(pointerDrag?.active)return false;const types=Array.from(data?.types||[]);return types.includes('Files')||types.includes('text/uri-list')||types.includes('text/html')}
function lensDrop(e){e.preventDefault();e.stopPropagation();lensDragDepth=0;lensZoneDepth=0;$('#webForm').classList.remove('lensDragOver');lensZone.classList.remove('lensOver');const fs=Array.from(e.dataTransfer?.files||[]);if(fs.length){lensSetFile(fs[0]);return}const html=e.dataTransfer?.getData('text/html')||'';let htmlImage='';if(html){const doc=new DOMParser().parseFromString(html,'text/html');htmlImage=doc.querySelector('img[src]')?.getAttribute('src')||'';}const url=htmlImage||e.dataTransfer?.getData('text/uri-list')?.split('\n').find(x=>/^https?:\/\//i.test(x))||'';if(url&&/^https?:\/\//i.test(url)&&(htmlImage||/\.(?:png|jpe?g|webp|gif|avif|bmp)(?:[?#]|$)/i.test(url))){lensUrl.value=url;lensOpen();lensSetStatus('');return}lensOpen();lensSetStatus('請拖入圖片檔案或有效的圖片連結')}
const lensSearchForm=$('#webForm');
lensButton.addEventListener('click',lensOpen);
$('#lensClose').addEventListener('click',lensClose);
lensOverlay.addEventListener('mousedown',e=>{if(e.target===lensOverlay)lensClose()});
document.addEventListener('keydown',e=>{if(lensOverlay.hidden)return;if(e.key==='Escape'){e.preventDefault();lensClose();return}if(e.key==='Tab'){const nodes=Array.from(lensDialog.querySelectorAll('button:not([disabled]),input:not([disabled])')).filter(x=>!x.closest('[hidden]'));if(!nodes.length)return;if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes[nodes.length-1].focus()}else if(!e.shiftKey&&document.activeElement===nodes[nodes.length-1]){e.preventDefault();nodes[0].focus()}}});
$('#lensChoose').addEventListener('click',()=>lensFile.click());$('#lensReplace').addEventListener('click',()=>lensFile.click());lensFile.addEventListener('change',()=>lensSetFile(lensFile.files?.[0]));$('#lensRemove').addEventListener('click',lensClear);
// V2.2.8.57: submit the already selected file directly, using the native multipart form
// shape used by Chromium's Lens new-tab upload. No extra file picker, no fake success.
function lensSubmitFile(){
 if(!lensSelectedFile){lensSetStatus('請先選擇或拖入圖片');return}
 const f=lensSelectedFile;
 if(!/^image\/(png|jpeg|webp|gif|bmp|avif)$/i.test(f.type)){lensSetStatus('此格式無法直接提交，請改用 JPG、PNG 或 WebP');return}
 if(f.size>20*1024*1024){lensSetStatus('圖片不可超過 20 MB');return}
 try{
  const url=new URL('https://lens.google.com/v3/upload');
  url.searchParams.set('ep','cntpubb');url.searchParams.set('hl',navigator.language||'zh-TW');
  url.searchParams.set('st',String(Date.now()));url.searchParams.set('re','df');url.searchParams.set('s','4');
  const form=document.createElement('form');form.method='POST';form.enctype='multipart/form-data';
  form.action=url.toString();form.target='_blank';form.style.display='none';
  const inp=document.createElement('input');inp.type='file';inp.name='encoded_image';
  const dt=new DataTransfer();dt.items.add(f);inp.files=dt.files;form.append(inp);
  document.body.append(form);
  // Must be a user-initiated submission. Browsers may block new tabs or remote requests.
  form.submit();form.remove();
  lensSetStatus('已送出圖片查詢；如沒有開啟結果，請檢查瀏覽器是否封鎖新分頁。');
 }catch(err){console.error('Lens submit failed',err);lensSetStatus('圖片搜尋無法啟動：'+(err.message||String(err)))}
}
$('#lensOpenGoogle').addEventListener('click',lensSubmitFile);
$('#lensSearchUrl').addEventListener('click',()=>{const t=lensLang();let u;try{u=new URL(lensUrl.value.trim())}catch{lensSetStatus(t[15]);return}if(!['http:','https:'].includes(u.protocol)){lensSetStatus(t[16]);return}openWorkspaceLink('https://lens.google.com/uploadbyurl?ep=cntpubu&url='+encodeURIComponent(u.toString()));lensSetStatus('已送出圖片網址查詢')});
lensUrl.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#lensSearchUrl').click()}});
for(const [target,isMain] of [[lensSearchForm,true],[$('#bookmarkSearchWrap'),true],[lensZone,false]].filter(x=>x[0])){
 target.addEventListener('dragenter',e=>{if(!lensImageDrag(e.dataTransfer))return;e.preventDefault();if(isMain){lensDragDepth++;target.classList.add('lensDragOver')}else{lensZoneDepth++;target.classList.add('lensOver')}});
 target.addEventListener('dragover',e=>{if(lensImageDrag(e.dataTransfer)){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
 target.addEventListener('dragleave',e=>{if(isMain){if(--lensDragDepth<=0){lensDragDepth=0;target.classList.remove('lensDragOver')}}else if(--lensZoneDepth<=0){lensZoneDepth=0;target.classList.remove('lensOver')}});
 target.addEventListener('drop',lensDrop);
}
document.addEventListener('paste',e=>{if(lensOverlay.hidden)return;if(document.activeElement===lensUrl)return;const item=Array.from(e.clipboardData?.items||[]).find(x=>x.type.startsWith('image/'));if(item){e.preventDefault();lensSetFile(item.getAsFile())}});
window.addEventListener('workspace-locale-change',syncLensUI);syncLensUI();

window.addEventListener('workspace-locale-change',syncImageSearchUI);

function activateSuggestion(row){dismissSuggestions();if(row.kind==='bookmark')openWorkspaceLink(row.url);else if(row.kind==='space')changeWS(row.id);else doWebSearch(row.value)}
function showSmartSuggestions(rows){suggestionRows=rows.slice(0,12);suggestIndex=-1;suggestBox.replaceChildren();for(const [i,row] of suggestionRows.entries()){const btn=document.createElement('button');btn.type='button';btn.className='smartSuggestion';btn.setAttribute('role','option');btn.setAttribute('aria-selected','false');const icon=document.createElement('span');icon.className='suggestionIcon';icon.textContent=row.kind==='bookmark'?'▣':row.kind==='space'?'▤':row.kind==='history'?'◷':'⌕';const label=document.createElement('span');label.textContent=row.label;const kind=document.createElement('small');kind.textContent=({bookmark:'我的書籤',space:'工作空間',history:'近期搜尋',online:'搜尋建議'})[row.kind];btn.append(icon,label,kind);btn.onmousedown=e=>e.preventDefault();btn.onclick=()=>activateSuggestion(row);suggestBox.append(btn)}suggestBox.hidden=!rows.length;searchInput.setAttribute('aria-expanded',String(!!rows.length))}
function localSuggestions(q){const term=q.trim().toLocaleLowerCase();const out=[];const image=state.searchMode==='image';if(term&&!image){const matches=items.filter(x=>[x.title,x.url,x.path,state.aliases[x.id]].some(v=>String(v||'').toLocaleLowerCase().includes(term))).slice(0,5);for(const b of matches)out.push({kind:'bookmark',label:state.aliases[b.id]||b.title,url:b.url});for(const w of state.spaces.filter(w=>w.name.toLocaleLowerCase().includes(term)).slice(0,2))out.push({kind:'space',label:w.name,id:w.id})}for(const h of (image?state.imageSearchHistory:state.searchHistory).filter(x=>!term||x.toLocaleLowerCase().includes(term)).slice(0,3))out.push({kind:'history',label:h,value:h});return out}
async function updateSmartSuggestions(){cancelPendingSuggestions();const q=searchInput.value.trim(),token=suggestSerial;const local=localSuggestions(q);showSmartSuggestions(local);if(!q||!state.privacy.remoteSuggestions||(state.searchMode!=='image'&&state.engine!=='google'))return;const controller=new AbortController();suggestAbort=controller;try{const response=await fetch('https://suggestqueries.google.com/complete/search?client=firefox&q='+encodeURIComponent(q),{signal:controller.signal});if(!response.ok)throw Error('搜尋服務暫時無法使用');const json=await response.json();if(token!==suggestSerial)return;const existing=new Set(local.map(x=>x.label.toLocaleLowerCase()));const remote=(Array.isArray(json[1])?json[1]:[]).filter(x=>typeof x==='string'&&!existing.has(x.toLocaleLowerCase())).slice(0,8).map(v=>({kind:'online',label:v,value:v}));showSmartSuggestions([...local,...remote])}catch(e){if(e.name!=='AbortError')console.info('搜尋建議使用本機備援',e.message)}finally{if(suggestAbort===controller)suggestAbort=null}}
searchInput.oninput=()=>{dismissSuggestions();suggestTimer=setTimeout(updateSmartSuggestions,220)};
searchInput.onfocus=()=>{void updateSmartSuggestions()};
searchInput.onkeydown=e=>{if(e.key==='Escape'){dismissSuggestions();return}if(!suggestBox.hidden&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();suggestIndex=(suggestIndex+(e.key==='ArrowDown'?1:-1)+suggestionRows.length)%suggestionRows.length;[...suggestBox.children].forEach((b,i)=>{b.classList.toggle('selected',i===suggestIndex);b.setAttribute('aria-selected',String(i===suggestIndex))})}else if(e.key==='Enter'&&!suggestBox.hidden&&suggestIndex>=0){e.preventDefault();activateSuggestion(suggestionRows[suggestIndex])}};
$('#webForm').addEventListener('submit',e=>{e.preventDefault();if(suggestIndex>=0&&!suggestBox.hidden)activateSuggestion(suggestionRows[suggestIndex]);else doWebSearch(searchInput.value)});
$('#engine').onchange=e=>{state.engine=e.target.value;save();updateSmartSuggestions()};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#webForm'))dismissSuggestions()});
document.addEventListener('keydown',e=>{const typing=/input|textarea|select/i.test(document.activeElement?.tagName||'')||document.activeElement?.isContentEditable;if(e.key==='Escape'){dismissSuggestions();return}if(e.key==='/'&&!typing&&!e.ctrlKey&&!e.metaKey){e.preventDefault();searchInput.focus()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchInput.focus()}});
$('#linkOpenMode').onchange=e=>{state.linkOpenMode=e.target.value;save()};
// V2.2.8.34: inline workspace management. Does not change existing workspace data schema.
let wsInlineOpen=false,wsInlineAction='',wsInlineTarget=null;
function wsInlineResetFields(){wsInlineAction='';$('#wsInlineForm').hidden=true;$('#wsInlineDelete').hidden=true;$('#wsInlineInput').value=''}
function wsInlineRender(){const w=current();if(!w)return;const chosen=$('#wsInlineSelected');if(chosen)chosen.textContent='正在編輯：'+w.name;$('#wsInlineManager').hidden=!wsInlineOpen;$('#wsInlineTools').hidden=!wsInlineOpen;}
function wsInlineToggle(shouldOpen=!wsInlineOpen){wsInlineOpen=shouldOpen;wsInlineTarget=state.active;wsInlineResetFields();wsInlineRender()}
function wsInlineStartForm(action){wsInlineOpen=true;wsInlineTarget=state.active;wsInlineResetFields();wsInlineAction=action;const input=$('#wsInlineInput');$('#wsInlineFieldLabel').textContent=action==='new'?'新增工作空間名稱':'重新命名工作空間';input.value=action==='rename'?current().name:'';$('#wsInlineForm').hidden=false;wsInlineRender();input.focus();input.select()}
$('#workspaceManage').onclick=()=>wsInlineStartForm('new');
$('#wsInlineDone').onclick=()=>wsInlineToggle(false);
$('#wsInlineCancel').onclick=()=>wsInlineResetFields();
$('#wsInlineForm').onsubmit=async e=>{e.preventDefault();const name=$('#wsInlineInput').value.trim();if(!name)return;try{if(wsInlineAction==='new'){const w={id:uid(),name,icon:'◈',groups:[{id:uid(),name:'常用網站',subs:[]}],quick:[]};state.spaces.push(w);state.active=w.id;state.group='all';state.sub='all'}else if(wsInlineAction==='rename'){const w=state.spaces.find(x=>x.id===wsInlineTarget);if(!w)return;w.name=name}else return;await save();wsInlineResetFields();render();toast('工作空間已儲存')}catch(error){toast('儲存失敗：'+error.message)}};
$('#wsInlineDeleteCancel').onclick=()=>wsInlineResetFields();
$('#wsInlineDeleteConfirm').onclick=async()=>{if(state.spaces.length<=1){toast('至少需要保留一個工作空間');return}const id=wsInlineTarget;const target=state.spaces.find(x=>x.id===id);if(!target)return;const backup=clone(target);state.spaces=state.spaces.filter(x=>x.id!==id);state.active=state.spaces[0].id;state.group='all';state.sub='all';await save();wsInlineResetFields();render();movementNotice('已刪除工作空間「'+backup.name+'」',async()=>{state.spaces.push(backup);state.active=backup.id;await save();render()})};
document.querySelectorAll('[data-ws-action]').forEach(button=>button.addEventListener('click',async()=>{const action=button.dataset.wsAction,w=current();if(action==='rename')return wsInlineStartForm('rename');wsInlineResetFields();if(action==='icon')return launchIconPicker('workspace',w.id);if(action==='copy'){const copied=clone(w);copied.id=uid();copied.name=w.name+' 複本';state.spaces.push(copied);state.active=copied.id;state.group='all';state.sub='all';await save();render();toast('已複製工作空間');return}if(action==='delete'){if(state.spaces.length<=1)return toast('至少需要保留一個工作空間');wsInlineTarget=w.id;$('#wsInlineDeletePrompt').textContent='確定刪除「'+w.name+'」？僅移除該工作空間設定，Chrome 原生書籤不會受影響。';$('#wsInlineDelete').hidden=false}}));

const themeKeys=[['bg','頁面背景'],['card','卡片背景'],['ink','主要文字'],['muted','次要文字'],['line','邊框'],['soft','輔助底色'],['accent','主題強調色']];
const presets=['#2e7184','#527c62','#8b6eab','#c18b57','#c06b70'];
const fixedContrastThemes=[{"id":"japanese-contrast","name":"日系柔和撞色","hex":["#F5F0E8","#6B897A","#D68B62","#3D4B48"]},{"id":"modern-blue-orange","name":"現代藍橘","hex":["#F2F6F8","#276D91","#E9A15C","#213947"]},{"id":"vintage-green-pink","name":"復古綠粉","hex":["#F8F1E9","#668875","#C87889","#383D37"]},{"id":"cream-purple","name":"奶油黃紫","hex":["#FFF8EA","#8066A9","#E9C363","#3F3851"]},{"id":"dark-neon","name":"暗色霓虹","hex":["#1D232C","#397E92","#EE9671","#F4F5F6"]}];
function fixedThemeTokens(item){const [bg,accent,contrastAccent,ink]=item.hex;const engine=PaletteEngine;const dark=engine.rgbOklch(bg).L<.45;const tint=(a,b,ratio)=>{const x=engine.rgbOklch(a),y=engine.rgbOklch(b);return engine.oklchHex(x.L*(1-ratio)+y.L*ratio,x.C*(1-ratio)+y.C*ratio,x.h)};
const card=dark?'#29313B':'#FFFFFF';const soft=tint(bg,accent,dark?.24:.13),muted=dark?'#B4C2CE':'#52616A',line=tint(bg,ink,dark?.30:.11);
return {bg,card,ink,muted,line,soft,accent,contrastAccent};}
let locks={};let paletteMainColor='#2e7184';
function colorTextValid(v){return /^#[0-9a-f]{6}$/i.test(v)}
let iconEditScope='quick';
const iconShapeName={circle:'圓形',rounded:'圓角方形',square:'方形',none:'無底框'};
function applyIconPrefs(){
 for(const scope of ['quick','all']){
  const p=state.iconPrefsByArea[scope],root=document.documentElement,prefix=scope==='quick'?'quick':'all';
  root.style.setProperty('--'+prefix+'-icon-size',p.size+'px');
  root.style.setProperty('--'+prefix+'-icon-gap',p.gap+'px');
  root.style.setProperty('--'+prefix+'-icon-lines',String(p.lines));
  root.style.setProperty('--'+prefix+'-icon-columns',String(p.columns));
  document.body.dataset[prefix+'IconShape']=p.shape;
 }
}
function renderIconPreview(){
 const p=state.iconPrefsByArea[iconEditScope],wrap=$('#iconModePreview');if(!wrap)return;
 wrap.replaceChildren();wrap.style.setProperty('--preview-columns',String(p.columns));
 wrap.style.setProperty('--preview-size',p.size+'px');wrap.style.setProperty('--preview-gap',p.gap+'px');wrap.style.setProperty('--preview-lines',String(p.lines));wrap.dataset.shape=p.shape;
 $('#iconScopeTitle').textContent='即時預覽｜'+(iconEditScope==='quick'?'我的常用網站':'全部書籤');
 const demos=[['Pinterest','P'],['Canva','C'],['設計素材','素'],['電子商務','商'],['AI 工具','AI'],['雲端空間','雲'],['工作管理','工'],['更多網站','＋']];
 for(let i=0;i<Math.min(p.columns,8);i++){
  const item=document.createElement('div');item.className='iconPreviewItem';const orb=document.createElement('span');orb.className='iconPreviewOrb';orb.textContent=demos[i][1];const t=document.createElement('span');t.className='iconPreviewText';t.textContent=demos[i][0];item.append(orb,t);wrap.append(item)
 }
}
function syncIconControls(){const p=state.iconPrefsByArea[iconEditScope];
 for(const [id,key,value] of [['iconSize','size','iconSizeValue'],['iconColumns','columns','iconColumnsValue'],['iconGap','gap','iconGapValue']]){$('#'+id).value=p[key];$('#'+value).textContent=String(p[key])+(key==='columns'?' 個':'px')}
 $('#iconLines').value=String(p.lines);$('#iconShape').value=p.shape;
 $$('[data-icon-scope]').forEach(b=>{b.classList.toggle('active',b.dataset.iconScope===iconEditScope);b.setAttribute('aria-selected',String(b.dataset.iconScope===iconEditScope))});renderIconPreview();
}
function wireIconSettings(){
 $$('[data-icon-scope]').forEach(b=>b.onclick=()=>{iconEditScope=b.dataset.iconScope;syncIconControls()});
 for(const [id,key,label] of [['iconSize','size','iconSizeValue'],['iconColumns','columns','iconColumnsValue'],['iconGap','gap','iconGapValue']]){
  $('#'+id).addEventListener('input',async e=>{state.iconPrefsByArea[iconEditScope][key]=Number(e.target.value);$('#'+label).textContent=e.target.value+(key==='columns'?' 個':'px');applyIconPrefs();renderIconPreview();await save()})
 }
 for(const [id,key] of [['iconLines','lines'],['iconShape','shape']])$('#'+id).addEventListener('change',async e=>{state.iconPrefsByArea[iconEditScope][key]=key==='lines'?Number(e.target.value):e.target.value;applyIconPrefs();renderIconPreview();await save()});
 applyIconPrefs();syncIconControls();
}
function applySettings(){if($('#remoteSuggestions68'))$('#remoteSuggestions68').checked=state.privacy.remoteSuggestions;if($('#remoteFavicons68'))$('#remoteFavicons68').checked=state.privacy.remoteFavicons;if($('#linkOpenMode'))$('#linkOpenMode').value=state.linkOpenMode||'current';const t=state.theme,root=document.documentElement;for(const [k] of themeKeys)root.style.setProperty('--'+k,t[k]);root.style.setProperty('--dock-size',state.dockSize+'px');root.style.setProperty('--radius',state.radius+'px');root.style.setProperty('--fs',state.fontSize+'px');root.style.setProperty('--gap',state.density==='compact'?'10px':state.density==='spacious'?'26px':'18px');
 // A single palette source drives both the real workspace and its miniature preview.
 const contrastActive=state.paletteMode==='contrast';
 root.dataset.paletteScope=contrastActive?(state.contrastScope||'normal'):'off';root.dataset.themeMode=state.paletteMode||'neutral';
 const generatedContrast=contrastActive&&!state.fixedThemeId?PaletteEngine.generateVariant(paletteMainColor,'contrast',Math.max(1,paletteVariant),65,(state.contrastMode==='manual'?'split':state.contrastMode),state.contrastStrength,15,state.paletteSaturation,state.paletteBrightness).tokens:null;
 root.style.setProperty('--contrast-secondary',generatedContrast?generatedContrast.secondaryBorder:t.accent);
 root.style.setProperty('--contrast-soft',generatedContrast?generatedContrast.secondarySoft:t.soft);
 root.style.setProperty('--contrast-strong',generatedContrast?generatedContrast.secondaryAccent:t.accent);
 aceApplyVisuals();
 if(contrastActive){
  root.style.setProperty('--contrast-secondary',aceColorForRole('contrastRule'));
  root.style.setProperty('--contrast-soft',aceColorForRole('contrastTint'));
  root.style.setProperty('--contrast-strong',aceColorForRole('contrastAccent'));
 }
root.style.setProperty('--eac-on',contrastActive?(PaletteEngine.contrast('#182838',aceColorForRole('contrastAccent'))>=4.5?'#182838':'#FFFFFF'):'#182838');root.style.setProperty('--accent-text',PaletteEngine.contrast('#FFFFFF',t.accent)>=4.5?'#FFFFFF':'#182838');
root.style.setProperty('--contrast-secondary-text',contrastActive?(PaletteEngine.contrast('#FFFFFF',aceColorForRole('contrastAccent'))>=4.5?'#FFFFFF':'#15222A'):'#FFFFFF');
root.style.setProperty('--font',state.font==='serif'?'"Noto Serif TC","PMingLiU",serif':state.font==='rounded'?'"V222 Rounded","Microsoft JhengHei",sans-serif':state.font==='sans'?'"Noto Sans TC","Microsoft JhengHei",sans-serif':'system-ui,-apple-system,"Microsoft JhengHei",sans-serif');if($('#liveWorkspace')){if(activeColorEditor){refreshPreviewColors();aceSyncActiveSwatches()}else renderLivePreview()};root.style.setProperty('--bgimage',state.bgImage?'url("'+state.bgImage.replace(/["\\]/g,'')+'")':'none');$('#fontChoice').value=state.font;$('#fontSize').value=state.fontSize;$('#fontSizeLabel').textContent=state.fontSize+'px';$('#roundness').value=state.radius;$('#density').value=state.density;$('#workspaceMode').value=state.wsMode;$('#backgroundImage').value=state.bgImage;$('#editLayout').checked=state.editing;$('#engine').value=state.engine;syncImageSearchUI();$('#cardMode').value=state.cardMode;$('#customAccent').value=state.customBaseColor||paletteMainColor||t.accent}
function rgb(hex){const n=parseInt(hex.slice(1),16);return [(n>>16)&255,(n>>8)&255,n&255]};function hexRGB(a){return '#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('')};function mix(a,b,t){const aa=rgb(a),bb=rgb(b);return hexRGB(aa.map((v,i)=>v*(1-t)+bb[i]*t))};function luminance(hex){const cs=rgb(hex).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return cs[0]*.2126+cs[1]*.7152+cs[2]*.0722};function contrast(a,b){let x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};function readable(bg){return contrast(bg,'#203f50')>=4.5?'#203f50':'#ffffff'}
function generate(accent,mode){
 const dark=mode==='dark';let bg,card,ink,muted,line,soft,a=accent;
 const base={clean:'#f5f8f7',warm:'#faf4e9',dark:'#1e242b',contrast:'#ffffff',muted:'#f0efee',vibrant:'#f7f9f4'}[mode]||'#f6f8f8';
 if(dark){bg=mix(base,accent,.085);card=mix('#2d353d',accent,.095);ink='#f5f7f7';muted='#c3ced3';line=mix('#46525b',accent,.08);soft=mix('#425059',accent,.20);a=mix(accent,'#ffffff',.34)}
 else if(mode==='warm'){bg=mix(base,accent,.012);card='#fffdfa';ink='#50463f';muted='#75695e';line=mix('#e3d9c9',accent,.045);soft=mix('#ede3d4',accent,.08);a=mix(accent,'#685044',.12)}
 else if(mode==='contrast'){bg='#ffffff';card='#f0f3f5';ink='#142c3d';muted='#435769';line=mix('#c5d0d9',accent,.09);soft=mix('#d7e5ed',accent,.25);a=mix(accent,'#152b45',.25)}
 else if(mode==='muted'){bg=mix(base,accent,.018);card='#fcfaf8';ink='#484c52';muted='#666c70';line=mix('#ded8db',accent,.08);soft=mix('#dcd8df',accent,.18);a=mix(accent,'#9999a1',.40)}
 else if(mode==='vibrant'){bg=mix(base,accent,.014);card='#ffffff';ink='#243946';muted='#596d78';line='#dce5e5';soft=mix('#e8f2e6',accent,.25);a=mix(accent,'#182d37',.15)}
 else {bg=mix(base,accent,.012);card='#ffffff';ink='#273e45';muted='#596e75';line='#dde7e6';soft=mix('#eaf0ee',accent,.10);a=mix(accent,'#2a4750',.17)}
 if(contrast(a,card)<3)a=mix(a,ink,.45);if(contrast(muted,bg)<4.5)muted=mix(muted,ink,.3);
 return {accent:a,bg,card,ink,muted,line,soft}
}
function renderTheme(){const colors=$('#themePresets');colors.replaceChildren();
 presets.forEach((hex,i)=>{const b=makeButton('',async()=>{paletteMainColor=hex.toUpperCase();state.paletteBase=paletteMainColor;state.activeColorSource='preset';state.fixedThemeId=null;await save();showSuggestions();renderTheme()},'colorSwatch'+(!state.fixedThemeId&&paletteMainColor.toLowerCase()===hex?' active':''));b.style.background=hex;b.title='原有主題 '+(i+1)+' '+hex;colors.append(b)});
 fixedContrastThemes.forEach(item=>{const b=makeButton('',async()=>{const tokens=fixedThemeTokens(item);for(const k of themeKeys.map(x=>x[0])){if(locks[k])state.theme[k]=state.lockedColorValues?.[k]||state.theme[k];else state.theme[k]=tokens[k]};paletteMainColor=item.hex[1];state.paletteBase=paletteMainColor;state.fixedThemeId=item.id;state.activeColorSource='preset';state.paletteMode='contrast';state.themeModePreset=item.id;await save();applySettings();showSuggestions();renderTheme();renderPaletteHistory();toast('已套用固定主題「'+item.name+'」')},'fixedContrastTheme'+(state.fixedThemeId===item.id?' active':''));b.title=item.name;b.setAttribute('aria-label',item.name);for(const c of [item.hex[1],item.hex[2]]){const sw=document.createElement('i');sw.style.background=c;sw.style.flex='1';b.append(sw)}colors.append(b)});
 const label=$('#customBaseLabel');if(label)label.textContent=state.customBaseColor||paletteMainColor;$('#customAccent').value=state.customBaseColor||paletteMainColor;}

let paletteModeSelected=0,paletteVariant=0;
function paletteSnapshot(){return {theme:clone(state.theme),paletteBase:paletteMainColor.toUpperCase(),paletteMode:state.paletteMode||'neutral',paletteVariant,contrastMode:state.contrastMode,manualContrastAccent:state.manualContrastAccent,contrastStrength:state.contrastStrength,contrastCoverage:state.contrastCoverage,contrastScope:state.contrastScope,paletteSaturation:state.paletteSaturation,paletteBrightness:state.paletteBrightness,activeColorSource:state.activeColorSource,fixedThemeId:state.fixedThemeId,colorLocks:clone(locks),manualThemeOverrides:clone(state.manualThemeOverrides||{}),lockedColorValues:clone(state.lockedColorValues||{})}}
function pushPaletteHistory(){const snapshot=paletteSnapshot();const previous=state.paletteHistory||[];const key=x=>JSON.stringify({theme:x.theme,paletteBase:x.paletteBase,paletteMode:x.paletteMode,contrastMode:x.contrastMode,contrastStrength:x.contrastStrength,contrastCoverage:x.contrastCoverage,colorLocks:x.colorLocks});state.paletteHistory=[snapshot,...previous.filter(x=>key(x)!==key(snapshot))].slice(0,5)}
async function applyPaletteSnapshot(entry){if(!entry||!entry.theme)return;state.theme=clone(entry.theme);paletteMainColor=entry.paletteBase.toUpperCase();state.paletteBase=paletteMainColor;state.paletteMode=entry.paletteMode||'neutral';paletteVariant=Number(entry.paletteVariant)||0;state.paletteVariant=paletteVariant;state.contrastMode=entry.contrastMode||'auto';state.manualContrastAccent=entry.manualContrastAccent||null;state.contrastStrength=Number(entry.contrastStrength)||40;state.contrastCoverage=Number(entry.contrastCoverage)||15;state.contrastScope=entry.contrastScope||'normal';state.paletteSaturation=entry.paletteSaturation??50;state.paletteBrightness=entry.paletteBrightness??50;state.activeColorSource=entry.activeColorSource||'preset';state.fixedThemeId=entry.fixedThemeId||null;locks=clone(entry.colorLocks||{});state.colorLocks=clone(locks);state.manualThemeOverrides=clone(entry.manualThemeOverrides||{});state.lockedColorValues=clone(entry.lockedColorValues||{});state.aceLocked=clone(entry.aceLocked||{});state.aceOverrides=clone(entry.aceOverrides||{});for(const [k,on] of Object.entries(locks)){if(on&&!state.lockedColorValues[k])state.lockedColorValues[k]=state.theme[k]}paletteModeSelected=Math.max(0,PaletteEngine.MODES.findIndex(x=>x.id===state.paletteMode));await save();syncContrastControls();applySettings();renderTheme();showSuggestions();renderSavedPalettes();renderPaletteHistory()}
function renderPaletteHistory(){const root=$('#paletteHistory');if(!root)return;root.replaceChildren();(state.paletteHistory||[]).forEach((entry,i)=>{const b=makeButton('',()=>{},'historyPaletteCard');b.onclick=()=>applyPaletteSnapshot(entry);b.title='套用先前配色 '+entry.paletteBase;const strip=document.createElement('span');strip.className='historyPaletteStrip';for(const k of ['bg','card','soft','accent','ink']){const c=document.createElement('i');c.style.background=entry.theme[k];strip.append(c)}const label=document.createElement('small');label.textContent='上一版 '+(i+1);b.append(strip,label);root.append(b)})}

// E primary: derive a high-contrast layer hierarchy from the CURRENT user hue.
// The second hue is only applied by ACE placement rules; do not make it a large surface.
function eacLayeredContrast(tokens){
 // E is a hierarchy of LIGHTNESS, not a mandatory dark-mode preset.
 // All broad surfaces share the user's chosen hue; the complementary hue stays local.
 const base=PaletteEngine.rgbOklch(paletteMainColor);
 const hue=base.h, chroma=Math.max(.016,Math.min(.085,base.C*.55));
 const f=(L,C)=>PaletteEngine.oklchHex(L,C,hue);
 const candidate={...tokens,
   bg:f(.958,chroma*.26),
   card:f(.998,chroma*.055),
   soft:f(.824,chroma*.62),
   ink:f(.19,chroma*.34),
   muted:f(.385,chroma*.30),
   line:f(.745,chroma*.29),
   accent:paletteMainColor.toUpperCase()
 };
 // Guarantee accessible text on both the page and bright card.
 for(const key of ['ink','muted']){
   const target=key==='ink'?4.5:4.5;
   if(PaletteEngine.contrast(candidate[key],candidate.bg)<target||PaletteEngine.contrast(candidate[key],candidate.card)<target)
      candidate[key]=f(key==='ink'?.16:.30,chroma*.28);
 }
 return candidate;
}

function adjustGenerated(tokens, candidateMode=state.paletteMode){
 const sat=(state.paletteSaturation-50)/50,light=(state.paletteBrightness-50)/50;
 const result=candidateMode==='contrast'?eacLayeredContrast(tokens):{...tokens},dark=candidateMode==='dark';
 for(const key of Object.keys(result)){
  if(key==='ink'||key==='muted'||key==='accent'||locks[key]||!/^#[0-9a-f]{6}$/i.test(result[key]||''))continue;
  const c=PaletteEngine.rgbOklch(result[key]);
  const delta=(key==='bg'||key==='card')?light*.048:light*.075;
  const min=candidateMode==='contrast'?(key==='bg'?.91:key==='card'?.96:key==='soft'?.73:.18):dark?.115:(key==='bg'||key==='card'?.72:.18);
  const max=candidateMode==='contrast'?(key==='bg'?.995:key==='card'?.999:key==='soft'?.93:.93):dark?.50:(key==='bg'||key==='card'?.995:.93);
  result[key]=PaletteEngine.oklchHex(Math.max(min,Math.min(max,c.L+delta)),Math.max(0,c.C*(1+sat*.65)),c.h);
 }
 const ensure=(key,bgs,min)=>{
  if(locks[key])return;
  const passes=v=>bgs.every(b=>PaletteEngine.contrast(v,result[b])>=min);
  if(passes(result[key]))return;
  const candidates=dark?['#F8F5F1','#ECF0F1','#DDE6E9','#FFFFFF']:['#222126','#302A28','#182B35','#101820'];
  result[key]=candidates.find(passes)||(dark?'#FFFFFF':'#101820');
 };
 ensure('ink',['bg','card'],4.5);ensure('muted',['bg','card'],4.5);
 return result;
}
function clearUnlockedColorEdits(){
 // An edit is previewed until the next recalculation. Only explicit locks survive it.
 for(const k of Object.keys(state.manualThemeOverrides||{}))if(!locks[k])delete state.manualThemeOverrides[k];
 for(const k of Object.keys(state.aceOverrides||{}))if(!Object.prototype.hasOwnProperty.call(state.aceLocked||{},k))delete state.aceOverrides[k];
}
function applyCurrentGenerated(){state.fixedThemeId=null;state.activeColorSource='custom';clearUnlockedColorEdits();const id=state.paletteMode||'neutral';const t=PaletteEngine.generateVariant(paletteMainColor,id,paletteVariant,65,(state.contrastMode==='manual'?'split':state.contrastMode),state.contrastStrength,15,state.paletteSaturation,state.paletteBrightness).tokens;const p=adjustGenerated({accent:paletteMainColor.toUpperCase(),bg:t.background,card:t.surface,ink:t.text,muted:t.muted,line:t.border,soft:t.soft});for(const key of Object.keys(p)){if(locks[key])state.theme[key]=state.lockedColorValues?.[key]||state.theme[key];else state.theme[key]=p[key]}state.colorLocks={...locks};applySettings();showSuggestions();save()}
function renderContrastModeCards(){
 const root=$('#contrastModeCards');if(!root)return;root.replaceChildren();
 const styles=[['direct','冷暖互補'],['split','柔和分裂互補'],['vintage','復古偏移撞色'],['lightness','明度對比撞色']];
 const scored=styles.map(([id,name])=>({id,name,t:PaletteEngine.generateVariant(paletteMainColor,'contrast',Math.max(1,paletteVariant),65,id,state.contrastStrength,15,state.paletteSaturation,state.paletteBrightness).tokens}));
 const suggested=PaletteEngine.generateVariant(paletteMainColor,'contrast',Math.max(1,paletteVariant),65,'auto',state.contrastStrength,15,state.paletteSaturation,state.paletteBrightness).tokens.contrastMode;
 for(const {id,name,t} of scored){const selected=state.contrastMode!=='manual'&&(state.contrastMode==='auto'?suggested:state.contrastMode)===id;
  const btn=makeButton('',async()=>{state.contrastMode=id;state.manualContrastAccent=null;applyCurrentGenerated();await save();syncContrastControls()},'contrastFormulaCard'+(selected?' active':''));btn.setAttribute('aria-label',name);btn.title=name;btn.setAttribute('aria-pressed',String(selected));
  const swatches=document.createElement('span');swatches.className='formulaSwatches';for(const color of [paletteMainColor,t.secondaryAccent]){const sw=document.createElement('i');sw.style.background=color;sw.style.flex='1';swatches.append(sw)}btn.append(swatches);if(selected){const check=document.createElement('span');check.className='contrastChosenCheck';check.textContent='✓';check.setAttribute('aria-hidden','true');btn.append(check)}root.append(btn)
 }
 const advanced=$('#advancedContrastColors49');if(!advanced)return;advanced.replaceChildren();
 const colors=['#C18A59','#AA56CC','#F0CCF5','#BA8BC9','#DD9973','#F1C36A','#7E76D8','#D17B99','#69A5BC','#BF9C64'];
 for(const color of colors){const button=makeButton('',async()=>{state.contrastMode='manual';state.manualContrastAccent=color;applyCurrentGenerated();await save();syncContrastControls()},'advancedContrastColor49'+(state.contrastMode==='manual'&&state.manualContrastAccent===color?' active':''));button.style.background=color;button.title='自選撞色 '+color;button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',String(state.contrastMode==='manual'&&state.manualContrastAccent===color));advanced.append(button)}
}
function showSuggestions(){const accent=paletteMainColor.toUpperCase(),el=$('#suggestions');$('#customAccent').value=state.customBaseColor||accent;el.replaceChildren();PaletteEngine.MODES.forEach((mode,index)=>{const generated=PaletteEngine.generateVariant(accent,mode.id,paletteVariant,65,(state.contrastMode==='manual'?'split':state.contrastMode),state.contrastStrength,15,state.paletteSaturation,state.paletteBrightness).tokens;const p=adjustGenerated({accent:accent,bg:generated.background,card:generated.surface,ink:generated.text,muted:generated.muted,line:generated.border,soft:generated.soft},mode.id);const b=makeButton('',async()=>{paletteModeSelected=index;clearUnlockedColorEdits();for(const [key] of themeKeys){if(locks[key])state.theme[key]=state.lockedColorValues?.[key]||state.theme[key];else state.theme[key]=p[key]}state.manualThemeOverrides={};state.paletteBase=paletteMainColor;state.paletteMode=mode.id;state.fixedThemeId=null;state.activeColorSource='custom';state.colorLocks={...locks};pushPaletteHistory();await save();applySettings();renderTheme();showSuggestions();renderLivePreview();renderPaletteHistory();syncContrastControls();toast('已套用「'+mode.name+'」配色')},'suggestion themeMiniCard'+(!state.fixedThemeId&&paletteModeSelected===index?' chosen':''));const mini=document.createElement('div');mini.className='themeMini';mini.style.background=p.bg;mini.style.color=p.ink;mini.style.colorScheme=(mode.id==='dark'?'dark':'light');b.style.setProperty('--candidate-bg',p.bg);b.style.setProperty('--candidate-card',p.card);b.style.setProperty('--candidate-ink',p.ink);b.style.setProperty('--candidate-line',p.line);b.style.setProperty('--candidate-soft',p.soft);b.style.setProperty('--bg',p.bg);b.style.setProperty('--card',p.card);b.style.setProperty('--ink',p.ink);b.style.setProperty('--muted',p.muted);b.style.setProperty('--line',p.line);b.style.setProperty('--soft',p.soft);b.style.setProperty('--accent',p.accent);const side=document.createElement('div');side.className='themeMiniSide';side.style.background=mode.id==='contrast'?p.soft:p.card;const main=document.createElement('div');main.className='themeMiniMain';for(const color of [p.ink,p.accent,p.line]){const line=document.createElement('i');line.style.background=color;side.append(line)}const search=document.createElement('i');search.style.background=p.card;search.className='miniSearch';main.append(search);const cards=document.createElement('div');cards.className='miniCards';for(let i=0;i<3;i++){const tile=document.createElement('i');tile.style.background=p.card;tile.style.border='1px solid '+p.line;const dot=document.createElement('em');dot.style.background=i===1&&mode.id==='contrast'?(generated.secondarySoft||p.soft):i===1?p.accent:p.soft;tile.append(dot);cards.append(tile)}main.append(cards);mini.append(side,main);const label=document.createElement('span');label.textContent=mode.name;label.style.color=p.ink;b.append(mini,label);el.append(b)});const detail=$('#paletteDetail');if(detail)detail.replaceChildren();renderContrastModeCards();renderLivePreview()}

// V2.2.8.2: a single persistent color editor must not be destroyed on each input event.
let activeColorEditor=null;
function closeColorEditor(){if(activeColorEditor){activeColorEditor.remove();activeColorEditor=null}}
function openColorEditor(key,name,anchor){
 if(activeColorEditor?.dataset.colorKey===key){closeColorEditor();return}
 closeColorEditor();
 const pop=document.createElement('div');pop.className='stableColorEditor';pop.dataset.colorKey=key;pop.setAttribute('role','dialog');pop.setAttribute('aria-label','編輯'+name);
 const heading=document.createElement('strong');heading.textContent=name;
 const pick=document.createElement('input');pick.type='color';pick.value=state.theme[key];pick.setAttribute('aria-label',name+'選色');
 const hex=document.createElement('input');hex.type='text';hex.value=state.theme[key];hex.maxLength=7;hex.setAttribute('aria-label',name+' HEX');
 const error=document.createElement('small');error.className='colorEditorError';error.setAttribute('role','status');
 const actions=document.createElement('div');actions.className='stableColorActions';
 const lock=document.createElement('button');lock.type='button';
 const reset=document.createElement('button');reset.type='button';reset.textContent='還原此色';
 const done=document.createElement('button');done.type='button';done.textContent='完成';done.onclick=closeColorEditor;
 const syncLock=()=>{lock.textContent=locks[key]?'解除鎖定':'鎖定';lock.setAttribute('aria-pressed',String(!!locks[key]))};syncLock();
 const commit=(value,fromPicker=false)=>{
  if(!colorTextValid(value)){error.textContent='請輸入 #RRGGBB 格式';hex.setAttribute('aria-invalid','true');return}
  const v=value.toUpperCase();error.textContent='';hex.removeAttribute('aria-invalid');state.theme[key]=v;pick.value=v;if(fromPicker)hex.value=v;
  // Manual edits show immediately, but do not survive recalculation unless explicitly locked.
  state.manualThemeOverrides={...(state.manualThemeOverrides||{}),[key]:v};if(locks[key])state.lockedColorValues={...(state.lockedColorValues||{}),[key]:v};
  // No preview reconstruction here: editing controls keep focus, selection and picker state.
  applySettings();refreshPreviewColors();save();
 };
 pick.addEventListener('input',e=>commit(e.target.value,true));
 hex.addEventListener('change',()=>{commit(hex.value,true)});
 hex.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();commit(hex.value,true)}});
 lock.onclick=()=>{const next=!locks[key];locks[key]=next;state.lockedColorValues={...(state.lockedColorValues||{})};if(next)state.lockedColorValues[key]=state.theme[key];else {delete state.lockedColorValues[key];if(state.manualThemeOverrides)delete state.manualThemeOverrides[key]}state.colorLocks={...locks};syncLock();refreshPreviewColors();save()};
 reset.onclick=()=>{if(state.manualThemeOverrides)delete state.manualThemeOverrides[key];const v=PaletteEngine.generateVariant(paletteMainColor,state.paletteMode||'neutral',paletteVariant,65,(state.contrastMode==='manual'?'split':state.contrastMode),state.contrastStrength,15,state.paletteSaturation,state.paletteBrightness).tokens;const map={bg:'background',card:'surface',ink:'text',muted:'muted',line:'border',soft:'soft',accent:'accent'};commit(v[map[key]],true);if(state.manualThemeOverrides)delete state.manualThemeOverrides[key];save()};
 const controls=document.createElement('div');controls.className='stableColorInputs';controls.append(pick,hex);actions.append(lock,reset,done);pop.append(heading,controls,error,actions);$('#settings').append(pop);activeColorEditor=pop;
 const rect=anchor.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
 let left=Math.max(8,Math.min(innerWidth-w-8,rect.left));let top=rect.top-h-10;
 if(top<8)top=Math.min(innerHeight-h-8,rect.bottom+10);
 pop.style.left=left+'px';pop.style.top=Math.max(8,top)+'px';
}
function refreshPreviewColors(){
 const t=state.theme;
 const mini=document.querySelector('#liveWorkspace .livePage');if(mini){
  for(const [key] of themeKeys)mini.style.setProperty('--'+key,t[key]);
  mini.style.background=t.bg;mini.style.color=t.ink;mini.style.borderColor=t.line;
  const side=mini.querySelector('.liveSide');if(side){side.style.background=t.card;side.style.color=t.ink;side.style.borderColor=t.line}
  const heading=mini.querySelector('.liveMain>b');if(heading)heading.style.color=t.ink;
  const search=mini.querySelector('.liveSearch');if(search){search.style.background=t.card;search.style.borderColor=t.line;search.style.color=t.muted}
  mini.querySelectorAll('.liveShortcuts span').forEach((e,i)=>{e.style.background=t.soft;e.style.color=t.ink});
  mini.querySelectorAll('.liveCards span').forEach(e=>{e.style.background=t.card;e.style.borderColor=t.line;e.style.color=t.ink});
  mini.querySelectorAll('.liveDock span').forEach(e=>{const isActive=e.dataset.active==='true';e.style.background=isActive?t.soft:t.card;e.style.borderColor=isActive?t.accent:t.line});
  applyContrastPreviewDecorations(mini);
 }
 document.querySelectorAll('#liveColorRows .liveColorDot').forEach(e=>{const k=e.dataset.colorKey;if(!k)return;e.style.background=t[k];e.title=e.dataset.colorName+' '+t[k];e.classList.toggle('is-locked',!!locks[k]);e.textContent=locks[k]?'🔒':''});
 aceSyncActiveSwatches();
 aceApplyVisuals();
}
function applyContrastPreviewDecorations(mini){
 const t=state.theme,side=mini.querySelector('.liveSide');if(!side)return;
 side.style.borderLeft='';mini.querySelectorAll('.liveShortcuts span').forEach(e=>e.style.removeProperty('box-shadow'));
 mini.querySelectorAll('.liveCards span').forEach(e=>{e.style.boxShadow='';e.style.borderColor=t.line});
 const dock=mini.querySelector('.liveDock span');if(dock)dock.style.borderColor=t.accent;
 if(state.paletteMode!=='contrast')return;
 const derived=PaletteEngine.generateVariant(paletteMainColor,'contrast',Math.max(1,paletteVariant),65,(state.contrastMode==='manual'?'split':state.contrastMode),state.contrastStrength,15,state.paletteSaturation,state.paletteBrightness).tokens;
 const secondary=aceColorForRole('contrastRule'),soft=aceColorForRole('contrastTint'),scope=state.contrastScope||'normal';
 // Mirror the real navitem.active pseudo-element rather than coloring the full sidebar.
 side.style.borderLeft='3px solid '+secondary;
 if(scope==='normal'||scope==='high'){
  const first=mini.querySelector('.liveShortcuts span');if(first)first.style.boxShadow='inset 0 0 0 2px '+secondary;
  if(dock)dock.style.borderColor=secondary;
 }
 if(scope==='high'){
  const second=mini.querySelector('.liveShortcuts span:nth-child(2)');if(second)second.style.boxShadow='inset 0 0 0 2px '+secondary;
  mini.querySelectorAll('.liveCards span').forEach(card=>{card.style.boxShadow='inset 0 2px 0 '+soft})
 }
}
// ACE laboratory: the 3 layers are placement rules, NOT extra fixed palettes.
const aceRoleNames={bg:'頁面背景',card:'卡片背景',ink:'主要文字',muted:'次要文字',line:'邊框',soft:'輔助底色',accent:'主題強調色',contrastAccent:'撞色強調',contrastTint:'撞色淡底',contrastRule:'局部裝飾線'};
function aceContrastTokens(){
 // Fixed contrast themes must use their exact secondary HEX, not a generated hue.
 const fixed=fixedContrastThemes.find(x=>x.id===state.fixedThemeId);
 if(!fixed&&state.contrastMode==='manual'&&state.manualContrastAccent){const second=state.manualContrastAccent;const background=state.theme.bg;return {contrastAccent:second,contrastTint:mix(background,second,.16),contrastRule:second}}
 if(fixed){const second=fixed.hex[2],background=fixed.hex[0];return {contrastAccent:second,contrastTint:mix(background,second,.16),contrastRule:second}}
 const d=PaletteEngine.generateVariant(paletteMainColor,'contrast',Math.max(1,paletteVariant),65,(state.contrastMode==='manual'?'split':state.contrastMode),state.contrastStrength,15,state.paletteSaturation,state.paletteBrightness).tokens;
 return {contrastAccent:d.secondaryAccent,contrastTint:d.secondarySoft,contrastRule:d.secondaryBorder}
}
function aceColorForRole(k){
 if(k in state.theme)return state.theme[k];
 // A fixed theme always uses the complete original palette; stale smart-palette
 // overrides must never change its predefined complementary color.
 if(state.fixedThemeId&&['contrastAccent','contrastTint','contrastRule'].includes(k))return aceContrastTokens()[k];
 const color=state.aceOverrides?.[k]||aceContrastTokens()[k];return state.aceLocked?.[k]||color
}
function aceRoleEntries(){const keys=themeKeys.map(x=>x[0]);if(state.paletteMode==='contrast')keys.push('contrastAccent');if(state.paletteMode==='contrast'&&state.contrastScope!=='low')keys.push('contrastTint');if(state.paletteMode==='contrast'&&state.contrastScope==='high')keys.push('contrastRule');return keys.map(key=>({key,name:aceRoleNames[key],value:aceColorForRole(key)}))}
function aceRenderActiveSwatches(root){if(!root)return;root.replaceChildren();const roles=aceRoleEntries(),groups=[];for(const r of roles){let g=groups.find(x=>x.value.toUpperCase()===r.value.toUpperCase());if(!g){g={value:r.value,roles:[]};groups.push(g)}g.roles.push(r)}
 const label=document.querySelector('#aceRoleCount');if(label)label.textContent='目前 '+roles.length+' 個用途 · '+groups.length+' 種顏色';
 for(const group of groups){const main=group.roles[0];const holder=document.createElement('div');holder.className='liveColorDotWrap aceColorWrap';const dot=document.createElement('button');dot.type='button';dot.className='liveColorDot';dot.dataset.colorKey=main.key;dot.dataset.roleKeys=group.roles.map(r=>r.key).join(',');dot.dataset.colorName=group.roles.map(r=>r.name).join('、');dot.style.background=group.value;dot.title=group.roles.map(r=>r.name).join('、')+' '+group.value;const locked=group.roles.some(r=>r.key in (state.aceLocked||{})||locks[r.key]);dot.classList.toggle('is-locked',locked);dot.textContent=locked?'🔒':'';dot.onclick=()=>{if(group.roles.length===1){aceOpenRoleEditor(main.key,main.name,dot);return}aceOpenRoleEditor(main.key,group.roles.map(r=>r.name).join('、'),dot,group.roles)};holder.append(dot);root.append(holder);if(window.ACERoleInspector)window.ACERoleInspector.bind(dot,group.roles)}
}
function aceSyncActiveSwatches(){const root=document.querySelector('#drawerAdvancedColors');if(root)aceRenderActiveSwatches(root)}
function aceOpenRoleEditor(key,name,anchor,group){if(key in state.theme && (!group||group.length===1)){openColorEditor(key,name,anchor);return}
 if(activeColorEditor){activeColorEditor.remove();activeColorEditor=null}
 const pop=document.createElement('div');pop.className='stableColorEditor aceEditor';pop.dataset.colorKey=key;
 const heading=document.createElement('strong');heading.textContent=name;const picker=document.createElement('input');picker.type='color';picker.value=aceColorForRole(key);const inp=document.createElement('input');inp.type='text';inp.value=aceColorForRole(key);inp.maxLength=7;const msg=document.createElement('small');msg.setAttribute('role','status');
 const targets=group||[{key}];const syncAll=()=>{applySettings();refreshPreviewColors();aceApplyVisuals();aceSyncActiveSwatches();save()};
 const commit=v=>{if(!/^#[0-9A-Fa-f]{6}$/.test(v)){msg.textContent='請輸入 #RRGGBB';return}const val=v.toUpperCase();msg.textContent='';inp.value=val;picker.value=val;state.aceOverrides=state.aceOverrides||{};for(const t of targets){if(t.key in state.theme){state.theme[t.key]=val;state.manualThemeOverrides={...(state.manualThemeOverrides||{}),[t.key]:val};if(locks[t.key])state.lockedColorValues[t.key]=val}else{state.aceOverrides[t.key]=val;if(state.aceLocked?.[t.key])state.aceLocked[t.key]=val}}syncAll()};
 picker.oninput=e=>commit(e.target.value);inp.onchange=e=>commit(e.target.value);
 const action=document.createElement('div');action.className='stableColorActions';const lock=document.createElement('button');const updateLock=()=>lock.textContent=targets.every(t=>t.key in state.theme?!!locks[t.key]:!!state.aceLocked?.[t.key])?'解除鎖定':'鎖定';updateLock();lock.onclick=()=>{const on=!targets.every(t=>t.key in state.theme?!!locks[t.key]:!!state.aceLocked?.[t.key]);state.aceLocked=state.aceLocked||{};state.lockedColorValues=state.lockedColorValues||{};for(const t of targets){if(t.key in state.theme){locks[t.key]=on;if(on)state.lockedColorValues[t.key]=state.theme[t.key];else {delete state.lockedColorValues[t.key];delete state.manualThemeOverrides?.[t.key]}}else if(on)state.aceLocked[t.key]=aceColorForRole(t.key);else {delete state.aceLocked[t.key];delete state.aceOverrides?.[t.key]}}state.colorLocks={...locks};updateLock();syncAll()};
 const reset=document.createElement('button');reset.textContent='還原此色';reset.onclick=()=>{for(const t of targets){if(t.key in state.theme){delete state.manualThemeOverrides?.[t.key];continue}delete state.aceOverrides?.[t.key];delete state.aceLocked?.[t.key]}const next=aceColorForRole(key);inp.value=next;picker.value=next;syncAll()};const done=document.createElement('button');done.textContent='完成';done.onclick=()=>{pop.remove();activeColorEditor=null};action.append(lock,reset,done);const fields=document.createElement('div');fields.className='stableColorInputs';fields.append(picker,inp);pop.append(heading,fields,msg,action);document.querySelector('#settings').append(pop);activeColorEditor=pop;const rect=anchor.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;pop.style.left=Math.max(8,Math.min(window.innerWidth-w-8,rect.left))+'px';pop.style.top=Math.max(8,rect.top-h-10<8?rect.bottom+10:rect.top-h-10)+'px';
}
function aceApplyVisuals(){const root=document.documentElement;if(state.paletteMode!=='contrast'){root.style.removeProperty('--ace-focus');root.style.removeProperty('--ace-tint');root.style.removeProperty('--ace-rule');return}
 root.style.setProperty('--ace-focus',aceColorForRole('contrastAccent'));root.style.setProperty('--ace-tint',aceColorForRole('contrastTint'));root.style.setProperty('--ace-rule',aceColorForRole('contrastRule'));
 const mini=document.querySelector('#liveWorkspace .livePage');if(mini){mini.style.setProperty('--ace-focus',aceColorForRole('contrastAccent'));mini.style.setProperty('--ace-tint',aceColorForRole('contrastTint'));mini.style.setProperty('--ace-rule',aceColorForRole('contrastRule'))}
}
function renderLivePreview(){
 const container=$('#liveWorkspace'), rows=$('#liveColorRows');if(!container||!rows)return;
 const t=state.theme;container.replaceChildren();rows.replaceChildren();
 const mini=document.createElement('div');mini.className='livePage';mini.style.background=t.bg;mini.style.color=t.ink;mini.style.borderColor=t.line;
 const side=document.createElement('div');side.className='liveSide';side.style.background=t.card;side.style.color=t.ink;side.textContent='◉ 我的書籤\n▤ 工作資料\n☆ 常用網站\n▧ 全部書籤';
 const main=document.createElement('div');main.className='liveMain';
 const heading=document.createElement('b');heading.textContent=current().name;heading.style.color=t.ink;
 const search=document.createElement('div');search.className='liveSearch';search.style.background=t.card;search.style.borderColor=t.line;search.style.color=t.muted;search.textContent='搜尋網頁或書籤…';
 const shortcuts=document.createElement('div');shortcuts.className='liveShortcuts';for(const label of ['設計','工具','資料']){const pill=document.createElement('span');pill.textContent=label;pill.style.background=t.soft;pill.style.color=t.ink;shortcuts.append(pill)}
 const cards=document.createElement('div');cards.className='liveCards';for(const label of ['網站卡片','素材圖庫','我的收藏']){const card=document.createElement('span');card.textContent=label;card.style.background=t.card;card.style.borderColor=t.line;if(state.paletteMode==='contrast')card.style.color=t.ink;cards.append(card)}
 const dock=document.createElement('div');dock.className='liveDock';for(const w of state.spaces.slice(0,5)){const orb=document.createElement('span');orb.textContent=(w.icon||'◈').slice(0,2);orb.style.background=w.id===state.active?t.soft:t.card;orb.style.borderColor=w.id===state.active?t.accent:t.line;dock.append(orb)}
 // Preview and homepage share their tokens and the same scope-to-element mapping.
 main.append(heading,search,shortcuts,cards,dock);mini.append(side,main);container.append(mini);
 const label=document.createElement('strong');label.className='liveColorsTitle';label.textContent='進階色彩 · 懸停可編輯及鎖定';rows.append(label);const swatches=document.createElement('div');swatches.className='liveColorDots';rows.append(swatches);
 aceRenderActiveSwatches(swatches);
 aceApplyVisuals();

 mini.querySelectorAll('.liveDock span').forEach((e,i)=>e.dataset.active=String(i===state.spaces.findIndex(w=>w.id===state.active)));
 refreshPreviewColors();
}
/* V2.2.8.15: explicit slot actions and read-after-write verification. */
function savedPaletteSnapshot(slot){
 const previous=state.savedPalettes[slot];
 return {name:previous?.name||'自訂配色 '+String(slot+1).padStart(2,'0'),
  theme:clone(state.theme),colorLocks:clone(locks),paletteBase:paletteMainColor,
  paletteMode:state.paletteMode||'neutral',paletteVariant:paletteVariant,
  contrastMode:state.contrastMode,manualContrastAccent:state.manualContrastAccent,contrastStrength:state.contrastStrength,
  contrastCoverage:state.contrastCoverage,contrastScope:state.contrastScope,
  paletteSaturation:state.paletteSaturation,paletteBrightness:state.paletteBrightness,
  activeColorSource:state.activeColorSource,lockedColorValues:clone(state.lockedColorValues||{}),
  manualThemeOverrides:clone(state.manualThemeOverrides||{}),
  aceLocked:clone(state.aceLocked||{}),aceOverrides:clone(state.aceOverrides||{})};
}
async function commitSavedPalette(slot){
 const previous=state.savedPalettes[slot];
 if(previous&&!confirm('確定覆蓋「'+previous.name+'」？'))return;
 const candidate=savedPaletteSnapshot(slot);
 state.savedPalettes[slot]=candidate;
 try{
  await save();
  // Verify after all queued writes finish; compare values, not JSON key ordering.
  await verifySavedPalette(slot,candidate);
  renderSavedPalettes();
  toast('✓ 配色 '+String(slot+1).padStart(2,'0')+' 已儲存並驗證');window.dispatchEvent(new CustomEvent('workspace-guide:action',{detail:{type:'palette'}}));
 }catch(error){
  state.savedPalettes[slot]=previous;
  renderSavedPalettes();
  alert('無法儲存自訂配色：'+(error?.message||error)+'\n請確認 Chrome 擴充功能儲存空間是否已滿，或從「設定 → 資料」先匯出 JSON 備份。');
 }
}
function renderSavedPalettes(){
 const root=$('#savedPaletteSlots');if(!root)return;
 root.replaceChildren();
 state.savedPalettes.forEach((entry,index)=>{
  const card=document.createElement('div');card.className='savedPaletteCard';
  card.dataset.savedSlot=String(index);card.tabIndex=0;
  card.setAttribute('role','group');card.setAttribute('aria-label','自訂配色 '+String(index+1).padStart(2,'0'));
  const head=document.createElement('div');head.className='savedPaletteHead';
  const title=document.createElement('b');title.textContent=entry?.name||'配色 '+String(index+1).padStart(2,'0');
  const status=document.createElement('small');status.textContent=entry?'已儲存':'尚未儲存';
  head.append(title,status);
  const strip=document.createElement('div');strip.className='savedPaletteStrip';
  for(const k of ['bg','card','accent','ink','soft','line']){
   const color=document.createElement('i');color.style.background=entry?.theme?.[k]||'var(--soft)';strip.append(color);
  }
  const actions=document.createElement('div');actions.className='savedPaletteActions';
  const btn=(label,callback,disabled=false)=>{
   const b=document.createElement('button');b.type='button';b.textContent=label;
   b.disabled=disabled;b.addEventListener('click',e=>{e.stopPropagation();void callback()});actions.append(b);return b;
  };
  btn(entry?'覆蓋儲存':'儲存目前配色',()=>commitSavedPalette(index));
  if(entry){
   btn('套用',async()=>{await applyPaletteSnapshot(entry);toast('已套用「'+entry.name+'」')});
   btn('命名',async()=>{
    const name=prompt('自訂配色名稱',entry.name);if(name===null)return;
    const clean=name.trim().slice(0,30);if(!clean)return;
    const before=entry.name;entry.name=clean;
    try{await save();renderSavedPalettes()}catch(err){entry.name=before;alert('名稱儲存失敗：'+err.message)}
   });
   btn('清除',async()=>{
    if(!confirm('清除此儲存欄位？目前使用的配色不會改變。'))return;
    state.savedPalettes[index]=null;
    try{await save();renderSavedPalettes();toast('已清除配色 '+String(index+1).padStart(2,'0'))}
    catch(err){state.savedPalettes[index]=entry;renderSavedPalettes();alert('清除失敗：'+err.message)}
   });
  }
  card.append(head,strip);
  if(!entry){
   // Primary action must remain visible, even without mouse hover.
   const saveButton=document.createElement('button');saveButton.type='button';
   saveButton.className='savedPaletteSaveDirect';saveButton.textContent='＋ 儲存';
   saveButton.addEventListener('click',e=>{e.stopPropagation();void commitSavedPalette(index)});
   card.append(saveButton);
   card.title='點擊卡片可儲存目前配色';
  }else card.title='點擊卡片可套用已儲存配色；懸停可管理';
  card.append(actions);
  card.addEventListener('click',e=>{
   if(e.target.closest('button'))return;
   if(entry){void applyPaletteSnapshot(entry)}else{void commitSavedPalette(index)}
  });
  card.addEventListener('keydown',e=>{
   if(e.target!==card||!['Enter',' '].includes(e.key))return;
   e.preventDefault();if(entry){void applyPaletteSnapshot(entry)}else{void commitSavedPalette(index)}
  });
  root.append(card);
 });
}
function syncContrastControls(){const m=$('#contrastMode'),st=$('#contrastStrength'),val=$('#contrastStrengthValue');if(m)m.value=state.contrastMode;if(st)st.value=state.contrastStrength<=30?'22':state.contrastStrength<=52?'40':'65';if(val)val.textContent=state.contrastStrength<=30?'柔和':state.contrastStrength<=52?'平衡':'鮮明';const cov=$('#contrastCoverage'),cv=$('#contrastCoverageValue');if(cov)cov.value=state.contrastCoverage;if(cv)cv.textContent=state.contrastCoverage+'%';const wrap=$('#contrastModeWrap');if(wrap)wrap.hidden=state.paletteMode!=='contrast';const scope=$('#contrastScope');if(scope)scope.value=state.contrastScope;for(const [id,v] of [['paletteSaturation',state.paletteSaturation],['paletteBrightness',state.paletteBrightness]]){const ctl=$('#'+id);if(ctl)ctl.value=v;const out=$('#'+id+'Value');if(out)out.textContent=v}renderContrastModeCards()}
function settingsVisibility(){const wrap=$('#visibilityControls');wrap.replaceChildren();for(const [key,title] of [['web','網頁搜尋'],['bookmark','搜尋書籤'],['frequent','常用網站'],['all','全部書籤']]){const lab=document.createElement('label');lab.className='check';const inp=document.createElement('input');inp.type='checkbox';inp.checked=state.visible[key];inp.onchange=async()=>{state.visible[key]=inp.checked;await save();arrangeBlocks()};lab.append(inp,title);wrap.append(lab)}}
function renderWSPreview(){const el=$('#workspacePreview'),picker=$('#workspaceEditTarget');if(!el||!picker)return;el.replaceChildren();el.className='workspacePreview is-'+state.wsMode;if(state.wsMode==='dropdown'){const select=document.createElement('select');for(const w of state.spaces)select.add(new Option(w.name,w.id));select.value=state.active;select.onchange=()=>changeWS(select.value).then(renderWSPreview);el.append(select)}else for(const w of state.spaces){const b=document.createElement('button');b.type='button';b.className=w.id===state.active?'selected':'';const orb=iconElement(w,'previewOrb');const name=document.createElement('span');name.className='previewLabel';name.textContent=w.name;if(state.wsMode!=='tabs')b.append(orb);if(state.wsMode!=='dock')b.append(name);b.title=w.name;b.onclick=()=>changeWS(w.id).then(renderWSPreview);el.append(b)}picker.replaceChildren();for(const w of state.spaces)picker.add(new Option(w.name,w.id));picker.value=state.active;setWSEditInputs()}
function setWSEditInputs(){const w=state.spaces.find(x=>x.id===$('#workspaceEditTarget').value);if(!w)return;$('#workspaceEditName').value=w.name;$('#workspaceEditIcon').value=w.icon||'';const desc=$('#workspaceEditDescription');if(desc)desc.value=w.description||''}
$('#workspaceEditTarget').onchange=async e=>{iconDestination('workspace',e.target.value);await changeWS(e.target.value);renderWSPreview()};
$('#workspaceEditName').onchange=async e=>{const w=state.spaces.find(x=>x.id===$('#workspaceEditTarget').value);if(!w||!e.target.value.trim())return;w.name=e.target.value.trim();await save();renderSwitch();updateWorkspaceHeader();renderWSPreview()};
$('#workspaceEditDescription').oninput=async e=>{const w=state.spaces.find(x=>x.id===$('#workspaceEditTarget').value);if(!w)return;w.description=e.target.value.slice(0,120);await save();updateWorkspaceHeader()};
$('#workspaceEditIcon').onchange=async e=>{const w=state.spaces.find(x=>x.id===$('#workspaceEditTarget').value);if(!w)return;w.icon=e.target.value.trim().slice(0,8)||'◈';w.iconImage='';await save();renderSwitch();renderWSPreview()};
const iconPresets=$('#workspaceIconPresets');for(const icon of ['💼','🎨','🏠','🛍️','📁','⭐','💻','🧩','✏️','📚','🌐','⚙️']){const b=document.createElement('button');b.type='button';b.textContent=icon;b.onclick=async()=>{const w=state.spaces.find(x=>x.id===$('#workspaceEditTarget').value);if(!w)return;w.icon=icon;w.iconImage='';await save();renderSwitch();renderWSPreview()};iconPresets.append(b)}

const CN_ICON_WORDS={'蘋果':'apple','水果':'fruit','香蕉':'banana','咖啡':'coffee','貓':'cat','狗':'dog','房子':'home','家':'home','首頁':'home','資料夾':'folder','文件夾':'folder','設計':'palette','畫畫':'paintbrush','調色盤':'palette','繪畫':'paintbrush','相機':'camera','照片':'image','圖片':'image','圖像':'image','圖標':'icon','書籤':'bookmark','收藏':'star','星星':'star','愛心':'heart','心':'heart','工具':'wrench','工作':'briefcase','公事包':'briefcase','電腦':'computer','筆電':'laptop','手機':'smartphone','平板':'tablet','購物':'shopping','商店':'store','購物車':'shopping-cart','金錢':'money','錢包':'wallet','信用卡':'credit-card','遊戲':'gamepad','音樂':'music','影片':'video','電影':'film','文字':'type','字體':'font','書':'book','閱讀':'book-open','教育':'graduation-cap','資訊':'info','搜尋':'search','放大鏡':'search','齒輪':'settings','設定':'settings','時鐘':'clock','時間':'clock','行事曆':'calendar','日曆':'calendar','地圖':'map','位置':'location','地球':'globe','世界':'globe','社群':'users','人':'user','群組':'users','人物':'user','連結':'link','網站':'globe','網路':'wifi','雲端':'cloud','下載':'download','上傳':'upload','信件':'mail','郵件':'mail','垃圾桶':'trash','刪除':'trash','編輯':'edit','鉛筆':'pencil','筆':'pen','花':'flower','樹':'tree','葉子':'leaf','太陽':'sun','月亮':'moon','夜晚':'moon','雨':'cloud-rain','火':'flame','水':'droplet','愛':'heart','紅包':'gift','禮物':'gift','餐飲':'utensils','食物':'utensils','餐廳':'utensils','旅行':'plane','飛機':'plane','汽車':'car','車':'car','火車':'train','醫療':'heart-pulse','健康':'heart-pulse','安全':'shield','密碼':'lock','鎖':'lock','鑰匙':'key','機器人':'bot','人工智慧':'bot','AI':'bot','蘋果公司':'apple','社交':'users','影片剪輯':'scissors','剪刀':'scissors','靈感':'lightbulb','燈泡':'lightbulb','數據':'chart','圖表':'chart','統計':'chart','新聞':'newspaper','檔案':'file','程式':'code','代碼':'code','開發':'code','印刷':'printer','印表機':'printer'};
function iconQuery(raw){let q=raw.trim();if(!/[㐀-鿿]/.test(q))return q;for(const [zh,en] of Object.entries(CN_ICON_WORDS).sort((a,b)=>b[0].length-a[0].length)){q=q.split(zh).join(' '+en+' ')}q=q.trim().replace(/\s+/g,' ');if(/[㐀-鿿]/.test(q)){const en=q.split(' ').filter(t=>!/[㐀-鿿]/.test(t));if(!en.length)throw Error('尚未收錄此中文詞彙，請換個中文關鍵字或輸入英文');q=en.join(' ')}return q}

const ICON_CHOICES=[['lucide:palette','調色盤'],['lucide:briefcase-business','工作'],['lucide:folder','資料夾'],['lucide:star','星星'],['lucide:home','首頁'],['lucide:shopping-bag','購物'],['lucide:book-open','閱讀'],['lucide:camera','相機'],['lucide:bot','機器人'],['lucide:paintbrush','畫筆'],['lucide:globe','全球'],['lucide:settings','設定']];
const iconPngCache=new Map();
async function obtainIcon(id){if(iconPngCache.has(id))return iconPngCache.get(id);if(!/^[a-z0-9-]+:[a-z0-9-]+$/i.test(id))throw Error('無效圖標名稱');const [prefix,name]=id.split(':');const res=await fetch('https://api.iconify.design/'+encodeURIComponent(prefix)+'/'+encodeURIComponent(name)+'.svg');if(!res.ok)throw Error('無法取得圖標');const xml=await res.text();if(!xml.includes('<svg')||xml.length>90000||/<script|<foreignObject|onload\s*=|javascript:/i.test(xml))throw Error('圖標格式不支援');const img=new Image();const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));try{await new Promise((ok,bad)=>{img.onload=ok;img.onerror=()=>bad(Error('SVG 無法顯示'));img.src=url});const cv=document.createElement('canvas');cv.width=cv.height=128;cv.getContext('2d').drawImage(img,6,6,116,116);const png=cv.toDataURL('image/png');iconPngCache.set(id,png);return png}finally{URL.revokeObjectURL(url)}}
let iconTarget={kind:'workspace',id:null};
async function assignIcon(data){const target=iconTarget.kind==='workspace'?state.spaces.find(w=>w.id===(iconTarget.id||$('#workspaceEditTarget').value)):iconTarget.kind==='folder'?null:current().quick.find(q=>q.id===iconTarget.id);if(iconTarget.kind==='folder'){state.folderIcons[iconTarget.id]={...(typeof state.folderIcons[iconTarget.id]==='object'?state.folderIcons[iconTarget.id]:{}),image:data,text:''};await save();renderNav()}else if(target){target.iconImage=data;target.icon='◈';target.iconText='';await save();renderSwitch();renderWSPreview();renderQuick()}toast('圖標已套用')}
function iconDestination(kind,id){iconTarget={kind,id};const label=$('#iconPickerDestination');if(label)label.textContent=kind==='folder'?'目前套用至：左側資料夾':kind==='quick'?'目前套用至：常用捷徑':'目前套用至：工作空間'}
async function renderOnlineChoices(ids){const target=$('#onlineIconResults');target.replaceChildren();for(const id of ids.slice(0,36)){const b=document.createElement('button');b.type='button';b.className='onlineIconItem';const image=document.createElement('img');image.alt=id;const label=document.createElement('small');label.textContent=id;b.append(image,label);target.append(b);obtainIcon(id).then(src=>{image.src=src;b.onclick=()=>{iconDestination('workspace',$('#workspaceEditTarget').value);assignIcon(src)}}).catch(()=>{image.remove();const bad=document.createElement('span');bad.textContent='重試';b.prepend(bad);b.onclick=()=>renderOnlineChoices([id])})}}
async function iconifySearch(){const q=$('#onlineIconQuery').value.trim();const target=$('#onlineIconResults');target.textContent='搜尋中…';if(!q){await renderOnlineChoices(ICON_CHOICES.map(x=>x[0]));return}if(q.length<1){target.textContent='請輸入關鍵字';return}try{const r=await fetch('https://api.iconify.design/search?query='+encodeURIComponent(iconQuery(q))+'&limit=36');if(!r.ok)throw Error('搜尋暫時無法使用');const json=await r.json();await renderOnlineChoices(json.icons||[])}catch(e){target.textContent=e.message}}
$('#onlineIconSearch').onclick=iconifySearch;$('#onlineIconQuery').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();iconifySearch()}});

let iconCandidate=null,iconPreviewTab='iconify';
function previewAppliedIcon(data){iconCandidate={type:'image',value:data};renderIconCandidate()}
function chooseIconCandidate(type,value){iconCandidate={type,value};renderIconCandidate()}
function renderIconCandidate(){const root=$('#sharedIconPreview');if(!root)return;root.replaceChildren();for(const n of [24,56,64]){const c=document.createElement('div');c.className='iconPreviewUnit';const frame=document.createElement('div');frame.className='iconPreviewCircle';frame.style.width=n+'px';frame.style.height=n+'px';if(iconCandidate?.type==='image'){const im=document.createElement('img');im.src=iconCandidate.value;frame.append(im)}else{const span=document.createElement('span');span.textContent=iconCandidate?.value||'📁';span.style.fontSize=Math.max(7,Math.round(n*.48/Math.max(1,(Array.from(span.textContent).length-1)*.43+1)))+'px';frame.append(span)}const label=document.createElement('small');label.textContent=n+'px';c.append(frame,label);root.append(c)}}
function selectIconTab(tab){iconPreviewTab=tab;document.querySelectorAll('[data-icon-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.iconTab===tab);b.setAttribute('aria-selected',String(b.dataset.iconTab===tab))});document.querySelectorAll('[data-icon-pane]').forEach(p=>p.hidden=p.dataset.iconPane!==tab)}
function renderSymbols(target,values){const el=$(target);el.replaceChildren();for(const value of values){const b=makeButton(value,()=>chooseIconCandidate('text',value),'onlineIconItem charIcon');el.append(b)}}
function launchIconPicker(kind,id){iconDestination(kind,id);const dlg=$('#sharedIconDialog');$('#sharedIconTitle').textContent=kind==='folder'?'更換資料夾圖標':kind==='quick'?'更換常用捷徑圖標':'更換工作空間圖標';$('#sharedIconLocation').textContent='目前套用至：'+(kind==='folder'?'左側資料夾':kind==='quick'?'常用捷徑':'工作空間');$('#sharedIconQuery').value='';$('#sharedIconResults').replaceChildren();$('#sharedIconStatus').textContent='';iconCandidate=null;renderIconCandidate();selectIconTab('iconify');renderSymbols('#sharedEmojiResults',PREFERRED_EMOJI);dlg.showModal();renderSharedIcons(ICON_CHOICES.map(x=>x[0]))}
async function assignSharedIcon(data){chooseIconCandidate('image',data);toast('已選擇圖標，按「套用目前選擇」儲存')}
async function commitIconCandidate(){if(!iconCandidate){$('#sharedIconStatus').textContent='請先選擇圖標';return}const {kind,id}=iconTarget;const value=iconCandidate.value;if(iconCandidate.type==='image'){await assignIcon(value)}else if(kind==='folder')state.folderIcons[id]={...(typeof state.folderIcons[id]==='object'?state.folderIcons[id]:{}),image:'',text:value};else if(kind==='quick'){const q=current().quick.find(x=>x.id===id);if(!q)return;q.iconText=value;q.iconImage=''}else{const w=state.spaces.find(x=>x.id===id);if(!w)return;w.icon=value;w.iconImage=''}await save();renderNav();renderSwitch();renderQuick();renderWSPreview();$('#sharedIconStatus').textContent='✓ 已套用，可繼續選擇';toast('圖標已套用')}
$('#sharedIconApply').onclick=commitIconCandidate;
document.querySelectorAll('[data-icon-tab]').forEach(b=>b.onclick=()=>selectIconTab(b.dataset.iconTab));
$('#sharedIconEmojiText').oninput=e=>chooseIconCandidate('text',e.target.value.trim().slice(0,40));

$('#openWorkspaceIconLibrary').onclick=()=>launchIconPicker('workspace',$('#workspaceEditTarget').value);
async function renderSharedIcons(ids){const el=$('#sharedIconResults');el.replaceChildren();for(const id of ids.slice(0,36)){const b=document.createElement('button');b.type='button';b.className='onlineIconItem';const im=document.createElement('img');im.alt=id;const label=document.createElement('small');label.textContent=id;b.append(im,label);el.append(b);obtainIcon(id).then(data=>{im.src=data;b.onclick=()=>chooseIconCandidate('image',data)}).catch(()=>{b.textContent='載入失敗 · 重試';b.onclick=()=>renderSharedIcons([id])})}}
$('#sharedIconLucide').onclick=()=>renderSharedIcons(ICON_CHOICES.map(x=>x[0]));

const PREFERRED_EMOJI=['💼','🎨','🏠','📁','🛍️','📚','🌐','💡','🤖','🎮','✨','⭐','🍎','📷','🌿','🔖','⚙️','🎵','🚀','🧠','✏️','💻','🗂️','🧩'];
function renderCharacterChoices(values){const root=$('#sharedIconResults');root.replaceChildren();for(const value of values){const b=makeButton(value,()=>{$('#sharedIconText').value=value;$('#sharedIconUseText').click()},'onlineIconItem charIcon');root.append(b)}}
$('#sharedEmojiTab').onclick=()=>renderCharacterChoices(PREFERRED_EMOJI);


$('#sharedIconSearch').onclick=async()=>{const q=$('#sharedIconQuery').value.trim();if(!q){renderSharedIcons(ICON_CHOICES.map(x=>x[0]));return}const el=$('#sharedIconResults');el.textContent='搜尋中…';try{const r=await fetch('https://api.iconify.design/search?query='+encodeURIComponent(iconQuery(q))+'&limit=36');if(!r.ok)throw Error('搜尋失敗');const data=await r.json();renderSharedIcons(data.icons||[])}catch(e){el.textContent=e.message}};
$('#sharedIconQuery').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#sharedIconSearch').click()}};
$('#sharedIconUseText').onclick=async()=>{const t=$('#sharedIconText').value.trim().slice(0,28);if(!t)return toast('請輸入 Emoji 或縮寫');const {kind,id}=iconTarget;if(kind==='folder')state.folderIcons[id]={...(typeof state.folderIcons[id]==='object'?state.folderIcons[id]:{}),image:'',text:t};else if(kind==='quick'){const q=current().quick.find(x=>x.id===id);if(!q)return;q.iconText=t;q.iconImage=''}else{const w=state.spaces.find(x=>x.id===id);if(!w)return;w.icon=t;w.iconImage=''}await save();renderNav();renderSwitch();renderQuick();renderWSPreview();toast('圖標已套用；可繼續選擇')};
$('#sharedIconFile').onchange=async e=>{const f=e.target.files?.[0];e.target.value="";if(f)await prepareCrop(f)};

// Cropping is based on the accepted standalone renderer: common clip, cover/contain, pan and zoom.
const cropState={image:null,zoom:1,x:0,y:0,shape:'circle',fit:'contain',filename:''};
let cropDrag=null;
function cropClip(ctx,n){const edge=n*.02;ctx.beginPath();if(cropState.shape==='circle')ctx.arc(n/2,n/2,n/2-edge,0,Math.PI*2);else if(cropState.shape==='rounded')ctx.roundRect(edge,edge,n-2*edge,n-2*edge,n*.19);else ctx.rect(edge,edge,n-2*edge,n-2*edge);ctx.closePath()}
function drawCrop(canvas,outlined=false){const ctx=canvas.getContext('2d'),n=canvas.width,im=cropState.image;ctx.clearRect(0,0,n,n);if(!im)return;ctx.save();cropClip(ctx,n);ctx.clip();ctx.fillStyle='#edf1f2';ctx.fillRect(0,0,n,n);const usable=n*.80,base=(cropState.fit==='cover'?Math.max:Math.min)(usable/im.width,usable/im.height)*cropState.zoom;const ox=n/2+cropState.x/100*n*.20,oy=n/2+cropState.y/100*n*.20;ctx.drawImage(im,ox-im.width*base/2,oy-im.height*base/2,im.width*base,im.height*base);ctx.restore();if(outlined){ctx.save();cropClip(ctx,n);ctx.lineWidth=n*.008;ctx.strokeStyle='#3d8993';ctx.setLineDash([n*.015,n*.011]);ctx.stroke();ctx.restore()}}
function updateCrop(){drawCrop($('#cropCanvas'),true);for(const n of [24,56,64])drawCrop($('#crop'+n));for(const [key,id] of [['zoom','cropZoom'],['x','cropX'],['y','cropY']])$('#'+id).value=key==='zoom'?cropState.zoom*100:cropState[key];$('#cropFit').value=cropState.fit;$('#cropShape').value=cropState.shape}
async function prepareCrop(file){if(!['image/png','image/jpeg','image/webp'].includes(file.type)){toast('僅支援 PNG、JPG 或 WebP，原圖未變更');return}let bitmap;try{bitmap=await createImageBitmap(file)}catch{toast('圖片讀取失敗，請重新選擇');return}const notes=[];if(bitmap.width<64||bitmap.height<64)notes.push('圖片小於 64px，放大後可能模糊');if(bitmap.width!==bitmap.height)notes.push('非正方形圖片，可調整裁切範圍');if(bitmap.width>2048||bitmap.height>2048)notes.push('原圖解析度較大');if(file.size>500*1024){if(!confirm('圖片超過 500 KB，是否產生縮圖嘗試壓縮？取消不會更改圖標。')){bitmap.close();return}const can=document.createElement('canvas'),ratio=Math.min(1,512/Math.max(bitmap.width,bitmap.height));can.width=Math.max(1,Math.round(bitmap.width*ratio));can.height=Math.max(1,Math.round(bitmap.height*ratio));can.getContext('2d').drawImage(bitmap,0,0,can.width,can.height);bitmap.close();let blob=await new Promise(resolve=>can.toBlob(resolve,'image/webp',.78));if(!blob||blob.size>500*1024){toast('縮圖仍超過 500 KB，請先壓縮圖片');return}bitmap=await createImageBitmap(blob);notes.push('已縮圖壓縮至 '+Math.ceil(blob.size/1024)+' KB')}
 cropState.image=bitmap;cropState.filename=file.name;cropState.zoom=1;cropState.x=0;cropState.y=0;cropState.shape='circle';cropState.fit='contain';$('#cropWarn').textContent=notes.join('；')||'圖片規格正常，可調整顯示範圍';$('#cropInfo').textContent=file.name+' · '+bitmap.width+' × '+bitmap.height+' px';updateCrop();$('#cropDialog').showModal()}
for(const [id,key] of [['cropZoom','zoom'],['cropX','x'],['cropY','y']])$('#'+id).oninput=e=>{cropState[key]=key==='zoom'?Number(e.target.value)/100:Number(e.target.value);updateCrop()};
$('#cropShape').onchange=e=>{cropState.shape=e.target.value;updateCrop()};$('#cropFit').onchange=e=>{cropState.fit=e.target.value;updateCrop()};$('#cropReset').onclick=()=>{cropState.zoom=1;cropState.x=0;cropState.y=0;cropState.fit='contain';updateCrop()};
const cropCanvas=$('#cropCanvas');cropCanvas.onpointerdown=e=>{cropDrag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:cropState.x,sy:cropState.y};cropCanvas.setPointerCapture(e.pointerId)};cropCanvas.onpointermove=e=>{if(!cropDrag||e.pointerId!==cropDrag.id)return;const r=cropCanvas.getBoundingClientRect();cropState.x=Math.max(-100,Math.min(100,Math.round(cropDrag.sx+(e.clientX-cropDrag.x)/r.width*500)));cropState.y=Math.max(-100,Math.min(100,Math.round(cropDrag.sy+(e.clientY-cropDrag.y)/r.height*500)));updateCrop()};cropCanvas.onpointercancel=cropCanvas.onpointerup=()=>cropDrag=null;
function closeCrop(){cropDrag=null;$('#cropDialog').close();if(cropState.image?.close)cropState.image.close();cropState.image=null}
$('#cropCancel').onclick=closeCrop;$('#cropClose').onclick=closeCrop;
$('#cropApply').onclick=async()=>{if(!cropState.image)return;const canvas=document.createElement('canvas');canvas.width=canvas.height=256;drawCrop(canvas);const data=canvas.toDataURL('image/png');if(data.length>700000){toast('裁切後檔案過大，請嘗試更小圖片');return}closeCrop();chooseIconCandidate('image',data);$('#sharedIconStatus').textContent='圖片裁切完成，按套用儲存'};

$('#sharedIconReset').onclick=async()=>{const {kind,id}=iconTarget;if(kind==='folder')delete state.folderIcons[id];else if(kind==='quick'){const q=current().quick.find(x=>x.id===id);if(q){q.iconText='';q.iconImage=''}}else{const w=state.spaces.find(x=>x.id===id);if(w){w.iconImage='';w.icon='◈'}}await save();renderNav();renderSwitch();renderQuick();renderWSPreview();toast('圖標已套用；可繼續選擇')};
$('#sharedIconClose').onclick=()=>$('#sharedIconDialog').close();
$('#workspaceIconFile').onchange=async e=>{const f=e.target.files?.[0];e.target.value="";if(f){iconDestination('workspace',$('#workspaceEditTarget').value);await prepareCrop(f)}};
$('#workspaceIconClear').onclick=async()=>{const w=state.spaces.find(x=>x.id===$('#workspaceEditTarget').value);if(!w)return;w.iconImage='';await save();renderSwitch();renderWSPreview()};
$$('[data-settings-tab]').forEach(btn=>btn.addEventListener('click',()=>{const key=btn.dataset.settingsTab;$$('[data-settings-tab]').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-selected',String(b===btn))});$$('[data-pane]').forEach(p=>p.classList.toggle('active',p.dataset.pane===key));$('.settingsScroll').scrollTop=0;renderLivePreview();$('#livePreviewTitle').textContent=({appearance:'外觀與進階色彩',typography:'字體預覽',layout:'版面預覽',workspace:'工作空間預覽',data:'備份與管理'})[key]||'即時預覽'}));$('#settingsBtn').onclick=()=>{iconDestination('workspace',state.active);renderWSPreview();renderTheme();showSuggestions();renderSavedPalettes();renderPaletteHistory();syncContrastControls();renderLivePreview();settingsVisibility();$('#settings').show();document.body.classList.toggle('settings-drawer-open', $('#settings').open);window.dispatchEvent(new Event('live-drawer-open'))};$('#customAccent').oninput=e=>{state.customBaseColor=e.target.value.toUpperCase();state.activeColorSource='custom';state.fixedThemeId=null;paletteMainColor=state.customBaseColor;state.paletteBase=paletteMainColor;save();showSuggestions();renderTheme();if(locks.accent&&state.lockedColorValues?.accent?.toUpperCase()!==paletteMainColor.toUpperCase())toast('主要識別色已鎖定；請解除鎖定後才能與自訂色一致')};$('#activateCustomColor').onclick=()=>{paletteMainColor=state.customBaseColor;state.paletteBase=paletteMainColor;state.activeColorSource='custom';state.fixedThemeId=null;save();showSuggestions();renderTheme()};$('#suggestPalette').onclick=async()=>{paletteVariant+=1;state.paletteVariant=paletteVariant;await save();showSuggestions();renderPaletteHistory();toast('已產生新配色（第 '+paletteVariant+' 輪），請選擇一張預覽卡套用')};$('#contrastMode').onchange=async e=>{state.contrastMode=e.target.value;state.manualContrastAccent=null;await save();showSuggestions()};$('#contrastStrength').onchange=e=>{state.contrastStrength=Number(e.target.value);if(state.contrastMode==='manual'){state.contrastMode='auto';state.manualContrastAccent=null}applyCurrentGenerated();syncContrastControls()};$('#contrastCoverage').oninput=e=>{/* Deprecated V2 compatibility slider: retained hidden, no color regeneration. */};$('#contrastScope').onchange=async e=>{state.contrastScope=e.target.value;/* V10: coverage affects placement only; never regenerate any color. */await save();applySettings();renderLivePreview();syncContrastControls()};for(const id of ['paletteSaturation','paletteBrightness'])$('#'+id).oninput=e=>{state[id]=Number(e.target.value);applyCurrentGenerated();syncContrastControls()};$('#resetPaletteTweaks').onclick=()=>{state.paletteSaturation=50;state.paletteBrightness=50;applyCurrentGenerated();syncContrastControls()};$('#fontChoice').onchange=e=>{state.font=e.target.value;save();applySettings()};$('#fontSize').oninput=e=>{state.fontSize=Number(e.target.value);save();applySettings()};$('#roundness').oninput=e=>{state.radius=Number(e.target.value);save();applySettings()};$('#density').onchange=e=>{state.density=e.target.value;save();applySettings()};$('#workspaceMode').onchange=e=>{state.wsMode=e.target.value;save();renderSwitch();renderWSPreview()};$('#backgroundImage').onchange=e=>{const v=e.target.value.trim();if(v&&!safeUrl(v)){toast('背景圖片必須是 http / https 網址');return}state.bgImage=v;save();applySettings()};$('#editLayout').onchange=e=>{state.editing=e.target.checked;save();arrangeBlocks()};
async function freshNativeRefs68(){
 const tree=await chrome.bookmarks.getTree();
 if(!Array.isArray(tree))throw Error('無法確認 Chrome 書籤資料');
 const bookmarks=[],folderRows=[];
 function walk(list,base=[]){
  for(const n of list){
   if(n.url){if(safeUrl(n.url))bookmarks.push({id:n.id,url:n.url});continue}
   const titlePath=n.title?[...base,n.title]:base;
   if(n.id!=='0'&&titlePath.length)folderRows.push({id:n.id,titlePath});
   walk(n.children||[],titlePath);
  }
 }
 walk(tree);return {bookmarks,folders:folderRows};
}
for(const key of ['remoteSuggestions','remoteFavicons']){
 const control=$('#'+key+'68');
 control?.addEventListener('change',async()=>{
  state.privacy[key]=control.checked;
  if(key==='remoteSuggestions'){dismissSuggestions()}
  if(key==='remoteFavicons'){renderQuick();renderAll()}
  await save();
 });
}
function importStatus59(message,failed=false){
 const box=$('#importStatus59');if(box){box.textContent=message;box.style.color=failed?'#b45345':'';}
}
const PRE_IMPORT_BACKUP70='workspaceV2BeforeImport261';
async function preImportBackup70(){
 const pins=WorkspaceBackup59.googlePins;
 const data=await chrome.storage.local.get([PRE_IMPORT_BACKUP70,pins.recoveryKey]);
 const stored=data[PRE_IMPORT_BACKUP70];
 if(!stored)return null;
 // Do not join old native IDs to today's Chrome tree; known shortcut URLs suffice for safe remapping.
 const backup={type:'bookmark-workspace-v2',backupVersion:5,exportedAt:new Date().toISOString(),settings:clone(stored)};
 const previousPins=data[pins.recoveryKey];
 if(typeof previousPins?.settingsHash==='string'&&previousPins.settingsHash===await fingerprintHash68(stored))backup.googleAppsPinned=previousPins.ids;
 WorkspaceBackup59.assertBackup(backup);
 if(!backup.settings.theme)throw Error('匯入前備份沒有外觀配色，不能使用目前還原流程');
 return backup;
}
async function refreshRecoveryExport70(){
 const status=$('#recoveryStatus70'),button=$('#exportRecovery70');button.disabled=true;
 try{
  const backup=await preImportBackup70();
  status.textContent=backup?'有可匯出的匯入前設定備份。':'尚無匯入前設定備份。';
  button.disabled=!backup;
 }catch(err){status.textContent='匯入前備份無法匯出：'+err.message}
}
function downloadBackup70(backup,filename){
 const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=filename;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('#exportRecovery70').onclick=async()=>{
 try{
  const backup=await preImportBackup70();
  if(!backup)throw Error('找不到匯入前設定備份');
  downloadBackup70(backup,'書籤工作台_匯入前設定備份.json');
  importStatus59('已匯出匯入前設定備份。要還原時請先匯出目前設定，再用「匯入設定 JSON」選取檔案。');
 }catch(err){importStatus59('匯出失敗：'+err.message,true)}
};
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes[PRE_IMPORT_BACKUP70])void refreshRecoveryExport70()});
$$('[data-settings-tab="data"]').forEach(btn=>btn.addEventListener('click',()=>void refreshRecoveryExport70()));
$('#settingsBtn').addEventListener('click',()=>void refreshRecoveryExport70());
$('#exportConfig').onclick=async()=>{
 try{
  await workspaceSaveQueue;
  // Use persisted state: no backup should claim to contain settings that were not committed.
  const pins=WorkspaceBackup59.googlePins;
  const data=await chrome.storage.local.get(['workspaceV2',...pins.keys]);
  const persisted=data.workspaceV2;
  if(!persisted)throw Error('找不到已儲存的工作台設定');
  const native=await freshNativeRefs68();
  const refs=WorkspaceBackup59.buildPortableRefs(persisted,native.bookmarks,native.folders);
  const backup={type:'bookmark-workspace-v2',backupVersion:5,exportedAt:new Date().toISOString(),settings:clone(persisted),...refs,googleAppsPinned:pins.read(data)};
  WorkspaceBackup59.assertBackup(backup);
  downloadBackup70(backup,'書籤工作台_V2.2.8.72_完整設定備份.json');
  importStatus59('已匯出：'+backup.settings.spaces.length+' 個工作空間；外觀設定 '+(backup.settings.theme?'已包含':'未包含'));
  toast('已匯出工作台設定 JSON');
 }catch(err){console.error('完整設定匯出失敗',err);importStatus59('匯出失敗：'+err.message,true);toast('備份匯出失敗：'+err.message)}
};
$('#importConfigBtn').onclick=()=>$('#importConfig').click();
async function recordRestoreDiagnostic261(phase,description,extra={}){
 const entry={version:'2.2.8.72',phase,description,time:new Date().toISOString(),...extra};
 try{await chrome.storage.local.set({[RESTORE_DIAGNOSTIC261]:entry})}catch(error){console.error('[JSON 還原診斷] 無法寫入診斷',error)}
 console.info('[JSON 還原診斷]',entry);
 return entry;
}
async function showRestoreDiagnostic261(){
 try{
  const r=await chrome.storage.local.get([RESTORE_DIAGNOSTIC261,RESTORE_JOURNAL261]);
  const v=r[RESTORE_DIAGNOSTIC261],j=r[RESTORE_JOURNAL261];
  if(!v&&!j)return;
  let detail=v?'上次 JSON 還原診斷：'+v.phase+'（'+v.time+'）\n'+v.description:'';
  if(j&&j.phase==='pending')detail+='\n正在等待重新開啟分頁後確認設定。';
  importStatus59(detail,!!(v&&v.phase==='failed'));
 }catch(error){console.error('[JSON 還原診斷] 讀取失敗',error)}
}
async function verifyPersistentRestore261(backup,expected){
 const pins=WorkspaceBackup59.googlePins;
 const data=await chrome.storage.local.get(['workspaceV2',...pins.keys]);
 const raw=data.workspaceV2;
 if(Object.hasOwn(backup,'googleAppsPinned'))pins.verify(backup.googleAppsPinned,data);
 if(!raw)throw Error('chrome.storage.local 中找不到 workspaceV2');
 WorkspaceBackup59.verifyImportedBackup(backup,raw);
 if(WorkspaceBackup59.settingFingerprint(raw)!==WorkspaceBackup59.settingFingerprint(expected))
  throw Error('儲存內容與預定匯入內容不一致');
 return raw;
}
$('#importConfig').onchange=async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return;
 let phase='file',didWrite=false;
 try{
  importStatus59('正在讀取並檢查 JSON…');
  if(file.size>10*1024*1024)throw Error('備份檔超過 10MB');
  const submitted=JSON.parse(await file.text());
  WorkspaceBackup59.assertBackup(submitted);
  phase='read';
  await workspaceSaveQueue;
  restorationBusy261=true;
  await WorkspaceStorage68.exclusive(async()=>{
   const pins=WorkspaceBackup59.googlePins;
   const r=await chrome.storage.local.get(['workspaceV2',RESTORE_JOURNAL261,...pins.keys]);
   if(r[RESTORE_JOURNAL261]?.phase==='pending')throw Error('已有匯入待重新開啟分頁驗證，請先重新整理');
   const previous=r.workspaceV2;
   if(!previous)throw Error('無法讀取現有工作台設定');
   const native=await freshNativeRefs68();
   const {backup,count}=WorkspaceBackup59.prepareImport(submitted,native.bookmarks,native.folders);
   const target=WorkspaceBackup59.mergeSettings(previous,backup);
   const report=WorkspaceBackup59.inspectRestore(previous,target,backup);
   if(!report.appearanceIncluded)throw Error('此備份沒有外觀 theme 資料');
   const pinIncluded=Object.hasOwn(backup,'googleAppsPinned');
   const message='將還原 '+report.workspaces+' 個工作空間（同名覆蓋 '+report.overwritten+'、新增 '+report.newSpaces+'），並還原外觀配色。\n' +
    '跨設定檔核對：重新連結 '+count.remapped+' 筆、無法確認 ID 的 '+count.detached+' 筆保留為獨立網址。'+
    '無法安全對照的 '+count.skippedAnnotations+' 筆書籤註記與 '+count.skippedFolderSettings+' 筆資料夾設定將略過（保留本機設定）。\n'+
    (pinIncluded?'Google 九宮格置頂將改為備份中的 '+backup.googleAppsPinned.length+' 項。\n':'此備份未包含 Google 九宮格置頂，保留目前設定。\n')+
    '匯入不會修改 Chrome 原生書籤；建議事先匯出書籤 HTML。';
   if(!confirm(message)){importStatus59('已取消匯入');return}
   phase='prepare';
   const journal={version:3,phase:'pending',createdAt:new Date().toISOString(),
    expectedHash:await fingerprintHash68(target),expectedAccent:target.theme?.accent||null,
    expectedActive:target.active,expectedSpaces:target.spaces.length,
    importedSpaces:report.workspaces,backupVersion:backup.backupVersion||1};
   if(pinIncluded)journal.expectedGooglePins=backup.googleAppsPinned;
   const updates={workspaceV2BeforeImport261:clone(previous),[pins.recoveryKey]:{settingsHash:await fingerprintHash68(previous),ids:pins.read(r)},[RESTORE_JOURNAL261]:journal,workspaceV2:target,...(pinIncluded?pins.updates(backup.googleAppsPinned):{})};
   await WorkspaceStorage68.ensureCapacity(chrome.storage.local,updates);
   phase='commit';
   ownWrite68=clone(target);
   await chrome.storage.local.set(updates);
   didWrite=true;
   phase='readback';
   await verifyPersistentRestore261(backup,target);
   await recordRestoreDiagnostic261('written','已完成儲存讀回核對；等待重新開啟新分頁驗證。',{
    workspaces:report.workspaces,selected:report.selected,accent:target.theme?.accent,
    backupVersion:backup.backupVersion,portable:count});
   importStatus59('資料已寫入，正在重新開啟並進行啟動驗證…');
  });
  if(didWrite)window.location.reload();
 }catch(error){
  console.error('[JSON 匯入階段 '+phase+']',error);
  await recordRestoreDiagnostic261('failed','失敗階段：'+phase+'；'+(error?.message||String(error)));
  // Never blindly reapply an old snapshot when a write or readback fails.
  importStatus59('JSON 匯入失敗（'+phase+'）：'+(error?.message||String(error))+'\n原始備份仍可使用；若資料已寫入，重新開啟後先查看診斷。',true);
  toast('匯入未完成：'+(error?.message||String(error)));
 }finally{restorationBusy261=false}
};$('#resetSettings').onclick=async()=>{if(!confirm('僅還原外觀、字體和版面設定？常用網站與書籤保留。'))return;for(const k of ['theme','font','fontSize','radius','density','bgImage','visible','blockOrder','editing','wsMode'])state[k]=clone(defaults[k]);paletteMainColor=defaults.theme.accent.toUpperCase();state.paletteBase=paletteMainColor;state.activeColorSource='preset';state.fixedThemeId=null;state.paletteSaturation=50;state.paletteBrightness=50;state.paletteMode='neutral';paletteVariant=0;state.paletteVariant=0;locks={};state.colorLocks={};state.lockedColorValues={};state.manualThemeOverrides={};await save();applySettings();render();renderTheme();showSuggestions();renderPaletteHistory()};
async function importSeed(){if(!confirm('匯入內建的 3 筆範例網址？已存在的網址會跳過，不會刪除原本書籤。'))return;try{const seed=await(await fetch('seed.json')).json(),existing=new Set(items.map(x=>safeUrl(x.url))),root=nodes[0]?.children?.find(x=>x.id==='1')||nodes[0]?.children?.find(x=>!x.url);if(!root)throw Error('找不到 Chrome 書籤列');const title='我的書籤工作台｜整理匯入';let base=(await chrome.bookmarks.getChildren(root.id)).find(x=>!x.url&&x.title===title);if(!base)base=await chrome.bookmarks.create({parentId:root.id,title});let count=0;const cache=new Map();for(const x of seed){const url=safeUrl(x.url);if(!url||existing.has(url))continue;let id=base.id;for(const name of [x.category||'未分類',x.sub||'其他']){const key=id+':'+name;if(cache.has(key)){id=cache.get(key);continue}let f=(await chrome.bookmarks.getChildren(id)).find(v=>!v.url&&v.title===name);if(!f)f=await chrome.bookmarks.create({parentId:id,title:name});cache.set(key,f.id);id=f.id}await chrome.bookmarks.create({parentId:id,title:x.name||x.url,url});existing.add(url);count++}await refresh();toast('完成匯入 '+count+' 筆；重複已跳過')}catch(err){toast('匯入失敗：'+err.message)}}$('#importSeed').onclick=importSeed;$('#importSeedSettings').onclick=importSeed;
chrome.bookmarks.onCreated.addListener(()=>void refresh());
chrome.bookmarks.onRemoved.addListener((id)=>{
 // Update immediately; refresh additionally handles a deleted folder's descendants.
 let changed=false;
 for(const space of state.spaces){const before=space.quick.length;
  space.quick=space.quick.filter(q=>q&&String(q.bookmarkId||'')!==String(id));
  if(before!==space.quick.length)changed=true;
 }
 if(state.favorites[id]){delete state.favorites[id];changed=true}
 if(changed)void save().catch(error=>console.error('已刪書籤捷徑同步失敗',error));
 void refresh();
});
chrome.bookmarks.onMoved.addListener(()=>void refresh());
chrome.bookmarks.onChanged.addListener(()=>void refresh());
// On a *new document*, verify the previous import again using real Chrome storage.
// Keep a bounded recovery journal so a crashed/aborted render never silently loses settings.
async function fingerprintHash68(value,legacyOrder=false){
 const bytes=new TextEncoder().encode(WorkspaceBackup59.settingFingerprint(value,legacyOrder));
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
async function verifyRestoreAtStartup261(){
 if(!navigator.locks?.request)return;
 await WorkspaceStorage68.exclusive(async()=>{
  const pins=WorkspaceBackup59.googlePins;
  const data=await chrome.storage.local.get([RESTORE_JOURNAL261,'workspaceV2',...pins.keys]);
  const journal=data[RESTORE_JOURNAL261];
  if(!journal||journal.phase!=='pending')return;
  try{
   const stored=data.workspaceV2;
   if(Object.hasOwn(journal,'expectedGooglePins'))pins.verify(journal.expectedGooglePins,data);
   if(!stored)throw Error('啟動時找不到工作台設定');
   const expected=journal.expected;
   const expectedHash=journal.expectedHash||(expected?await fingerprintHash68(expected):null);
   const legacyOrder=journal.version===2&&!!journal.expectedHash;
   if(!expectedHash||await fingerprintHash68(stored,legacyOrder)!==expectedHash)
    throw Error(legacyOrder?'舊版還原紀錄無法核對，保留目前資料；請確認後重新匯入原始備份':'儲存設定已變更，保留目前資料，不重新覆蓋舊備份');
   const expectedAccent=journal.expectedAccent??expected?.theme?.accent;
   const expectedActive=journal.expectedActive??expected?.active;
   const expectedSpaces=journal.expectedSpaces??expected?.spaces?.length;
   if(state.theme?.accent?.toUpperCase()!==expectedAccent?.toUpperCase()||state.active!==expectedActive||state.spaces.length!==expectedSpaces)
    throw Error('啟動畫面與已儲存的核心工作空間設定不一致');
   await chrome.storage.local.set({[RESTORE_JOURNAL261]:{version:3,phase:'verified',verifiedAt:new Date().toISOString()}});
   await recordRestoreDiagnostic261('verified','新分頁啟動後驗證成功；工作空間、主色及選取狀態一致。',{workspaces:state.spaces.length,accent:state.theme.accent});
  }catch(error){
   console.error('[JSON 還原啟動驗證]',error);
   // Never overwrite a newer edit or destructive old journal target.
   await recordRestoreDiagnostic261('failed','啟動驗證未通過，保留當前設定：'+error.message);
   await chrome.storage.local.set({[RESTORE_JOURNAL261]:{version:3,phase:'failed',error:error.message}});
  }
 });
}
// Actual extension: load existing Chrome storage and real Chrome bookmarks without overriding palettes.
(async()=>{
 try{await loadState();await verifyRestoreAtStartup261();await showRestoreDiagnostic261()}
 catch(error){console.error('工作台設定初始化失敗',error);bookmarkLoadNotice('設定初始化異常，將先嘗試載入書籤：'+(error?.message||String(error)));}
 try{wireIconSettings()}catch(error){console.error('工作台圖標設定初始化失敗',error)}
 await refresh();
})().catch(error=>{console.error('工作台啟動失敗',error);bookmarkLoadNotice('工作台啟動失敗：'+(error?.message||String(error)))});

window.__liveThemeBridge={
 getTheme:()=>state.theme,
 getLocks:()=>({...locks}),
 setHex:(key,hex)=>{state.theme[key]=hex;state.manualThemeOverrides={...(state.manualThemeOverrides||{}),[key]:hex};if(locks[key])state.lockedColorValues={...(state.lockedColorValues||{}),[key]:hex};applySettings();save();},
 toggleLock:key=>{locks[key]=!locks[key];state.colorLocks={...locks};state.lockedColorValues={...(state.lockedColorValues||{})};if(locks[key])state.lockedColorValues[key]=state.theme[key];else delete state.lockedColorValues[key];save();return locks[key];}
};


// V2.2.6: independent size controls, persist with the original storage schema.
const dockSizeRange=$('#dockSizeRange');
if(dockSizeRange){
 const syncDockSize=()=>{dockSizeRange.value=state.dockSize||48;$('#dockSizeLabel').textContent=dockSizeRange.value+'px';document.documentElement.style.setProperty('--dock-size',dockSizeRange.value+'px')};
 dockSizeRange.addEventListener('input',()=>{state.dockSize=Number(dockSizeRange.value);syncDockSize();renderSwitch();renderWSPreview();renderLivePreview()});
 dockSizeRange.addEventListener('change',()=>save());
 syncDockSize();
}
const folderSizeRange=$('#folderIconSizeRange');
if(folderSizeRange){
 const syncFolderSize=()=>{
  const control=$('#folderIconSizeControl'),isFolder=iconTarget?.kind==='folder';control.hidden=!isFolder;
  if(!isFolder)return;
  const config=state.folderIcons[iconTarget.id];
  folderSizeRange.value=Math.max(14,Math.min(28,Number(config?.size)||20));
  $('#folderIconSizeLabel').textContent=folderSizeRange.value+'px';
 };
 document.addEventListener('click',(event)=>{
  if(event.target.closest('[data-icon-tab],#sharedIconApply,#sharedIconReset,#sharedIconSearch,#sharedIconLucide,#openWorkspaceIconLibrary')||event.target.closest('.folderMenu'))queueMicrotask(syncFolderSize);
 },true);
 folderSizeRange.addEventListener('input',()=>{
  const size=Number(folderSizeRange.value);$('#folderIconSizeLabel').textContent=size+'px';
  if(iconTarget.kind!=='folder')return;
  const p=$('#sharedIconPreview');if(p)p.style.setProperty('--folder-current-size',size+'px');
 });
 folderSizeRange.addEventListener('change',async()=>{
  if(iconTarget.kind!=='folder')return;
  const previous=state.folderIcons[iconTarget.id];
  const config=typeof previous==='object'&&previous?previous:{text:typeof previous==='string'?previous:'▱'};
  state.folderIcons[iconTarget.id]={...config,size:Number(folderSizeRange.value)};
  await save();renderNav();toast('側邊欄圖標大小已儲存');
 });
 const folderObserver=new MutationObserver(()=>{if($('#sharedIconDialog').open)syncFolderSize()});
 folderObserver.observe($('#sharedIconDialog'),{attributes:true,attributeFilter:['open']});
}

// Dismiss standalone editor only on outside interaction (not on color selection).
document.addEventListener('pointerdown',e=>{if(activeColorEditor&&!activeColorEditor.contains(e.target)&&!e.target.closest('.liveColorDot'))closeColorEditor()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeColorEditor){e.stopPropagation();closeColorEditor()}},true);

})();
