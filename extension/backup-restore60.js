/* V2.2.8.70: validated, portable, non-destructive settings backup merge. */
(function(global){
 'use strict';
 const copy=value=>JSON.parse(JSON.stringify(value));
 const has=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
 const HEX=/^#[0-9a-fA-F]{6}$/;
 // Capture every persistent user setting, including previously omitted advanced colors.
 // Workspace and active workspace are handled separately by name.
 const FIELDS=['version','wsMode','selection','group','sub','engine','searchMode','imageSearchHistory',
 'linkOpenMode','searchHistory','cardMode','theme','font','fontSize','radius','density','bgImage',
 'blockOrder','visible','editing','cardEditing','cardOrder','iconPrefs','iconPrefsByArea',
 'folderIcons','collapsedFolders','dockSize','activeIconTarget','paletteVariant','contrastMode',
 'manualContrastAccent','contrastCoverage','paletteBase','paletteHistory','contrastStrength',
 'customBaseColor','activeColorSource','paletteSaturation','paletteBrightness','contrastScope',
 'lockedColorValues','colorLocks','fixedThemeId','savedPalettes','paletteMode','manualThemeOverrides',
 'aceLocked','aceOverrides','themeModePreset','privacy'];
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const str=v=>typeof v==='string';
 const validId=v=>str(v)&&v.length>0&&v.length<=256;
 const asUrl=v=>{try{if(!str(v)||v.length>65536)return null;const u=new URL(v);return ['http:','https:'].includes(u.protocol)?u.href:null}catch{return null}};
 const riskyKeys=new Set(['__proto__','prototype','constructor']);
 // Fixed local service IDs; never accept arbitrary Chrome storage keys from backup files.
 const PIN_IDS=Object.freeze('account search gmail maps youtube drive calendar translate photos docs sheets keep meet chat slides forms classroom earth news finance books one play shopping arts activity contacts findhub ads trends fonts cloud'.split(' '));
 const PIN_PREFIX='googleAppsPinned71:',PIN_KEYS=Object.freeze(PIN_IDS.map(id=>PIN_PREFIX+id));
 const PIN_RECOVERY='workspaceV2BeforeImportGooglePins72';
 function assertPins(ids){
  if(!Array.isArray(ids)||ids.length>PIN_IDS.length||new Set(ids).size!==ids.length||ids.some(id=>!PIN_IDS.includes(id)))throw Error('Google 置頂服務備份格式無效');
 }
 function readPins(raw){return PIN_IDS.filter(id=>raw[PIN_PREFIX+id]===true)}
 function pinUpdates(ids){assertPins(ids);const selected=new Set(ids);return Object.fromEntries(PIN_IDS.map(id=>[PIN_PREFIX+id,selected.has(id)]))}
 function verifyPins(ids,raw){assertPins(ids);const actual=readPins(raw);if(actual.length!==ids.length||!ids.every(id=>actual.includes(id)))throw Error('Google 置頂服務還原比對失敗')}
 const googlePins=Object.freeze({keys:PIN_KEYS,recoveryKey:PIN_RECOVERY,read:readPins,updates:pinUpdates,verify:verifyPins});

 function assertJson(value,depth=0){
  if(depth>48)throw Error('備份巢狀層級過深');
  if(value===null||['string','boolean'].includes(typeof value))return;
  if(typeof value==='number'&&Number.isFinite(value))return;
  if(typeof value!=='object')throw Error('備份中包含無效資料型別');
  if(Array.isArray(value)&&value.length>100000)throw Error('備份資料數量過大');
  for(const [key,v] of Object.entries(value)){
   if(riskyKeys.has(key))throw Error('備份包含不安全的欄位名稱');
   assertJson(v,depth+1);
  }
 }
 function uniqueRows(rows,check,label){
  if(!Array.isArray(rows)||rows.length>100000)throw Error(label+'格式無效');
  const ids=new Set();
  for(const row of rows){
   if(!obj(row)||!validId(row.id)||ids.has(row.id)||!check(row))throw Error(label+'資料或 ID 無效');
   ids.add(row.id);
  }
 }
 const textFields=(row,keys)=>keys.every(k=>!has(row,k)||str(row[k]));
 const localImage=value=>value===''|| (str(value)&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(value));
 function checkImage(row,key){return !has(row,key)||localImage(row[key])}
 function assertBackup(backup){
  if(!obj(backup)||backup.type!=='bookmark-workspace-v2'||!obj(backup.settings))throw Error('備份格式不符');
  assertJson(backup);
  if(has(backup,'googleAppsPinned'))assertPins(backup.googleAppsPinned);
  if(has(backup,'backupVersion')&&(!Number.isInteger(backup.backupVersion)||backup.backupVersion<1||backup.backupVersion>5))throw Error('備份版本不支援');
  const s=backup.settings,spaces=s.spaces;
  if(!Array.isArray(spaces)||!spaces.length||spaces.length>500)throw Error('工作空間資料數量無效');
  const names=new Set();
  uniqueRows(spaces,w=>str(w.name)&&!!w.name.trim()&&textFields(w,['icon','description'])&&checkImage(w,'iconImage'),'工作空間');
  for(const w of spaces){
   if(names.has(w.name.trim()))throw Error('備份內含重複工作空間名稱：'+w.name);
   names.add(w.name.trim());
   uniqueRows(w.quick,q=>!!asUrl(q.url)&&
     (!has(q,'bookmarkId')||q.bookmarkId===null||q.bookmarkId===''||validId(q.bookmarkId))&&
     textFields(q,['alias','title','group','sub','iconText'])&&checkImage(q,'iconImage'),'常用網站捷徑');
   if(has(w,'groups')){
    uniqueRows(w.groups,g=>str(g.name)&&!!g.name.trim(),'分類');
    for(const g of w.groups)if(has(g,'subs'))uniqueRows(g.subs,v=>str(v.name)&&!!v.name.trim(),'子分類');
   }
  }
  if(has(s,'active')&&(!validId(s.active)||!spaces.some(v=>v.id===s.active)))throw Error('目前工作空間 ID 無效');
  const theme=s.theme;
  if(theme!==undefined){
   if(!obj(theme))throw Error('外觀配色格式無效');
   for(const [k,v] of Object.entries(theme)){
    if(['accent','bg','card','ink','muted','line','soft'].includes(k)&&(!str(v)||!HEX.test(v)))throw Error('配色色碼無效：'+k);
   }
  }
  for(const key of ['paletteBase','customBaseColor']){
   if(has(s,key)&&(!str(s[key])||!HEX.test(s[key])))throw Error('主色色碼無效：'+key);
  }
  for(const key of ['selection','group','sub','engine','linkOpenMode','wsMode','font','density','bgImage','searchMode','cardMode'])
   if(has(s,key)&&!str(s[key]))throw Error('設定欄位格式無效：'+key);
  if(has(s,'bgImage')&&s.bgImage&&!asUrl(s.bgImage))throw Error('背景圖片網址無效');
  for(const key of ['visible','iconPrefs','iconPrefsByArea','favorites','aliases','folderIcons','collapsedFolders','cardOrder','privacy','colorLocks','lockedColorValues','manualThemeOverrides','aceLocked','aceOverrides'])
   if(has(s,key)&&!obj(s[key]))throw Error('設定欄位格式無效：'+key);
  for(const [k,v] of Object.entries(s.favorites||{}))if(typeof v!=='boolean')throw Error('收藏資料格式無效');
  for(const [k,v] of Object.entries(s.aliases||{}))if(!str(v))throw Error('書籤別名格式無效');
  for(const v of Object.values(s.folderIcons||{}))if(!str(v)&&(!obj(v)||!textFields(v,['text'])||!checkImage(v,'image')))throw Error('資料夾圖標格式無效');
  for(const v of Object.values(s.collapsedFolders||{}))if(typeof v!=='boolean')throw Error('資料夾展開狀態無效');
  if(s.privacy&&Object.values(s.privacy).some(v=>typeof v!=='boolean'))throw Error('隱私設定格式無效');
  for(const key of ['blockOrder','searchHistory','imageSearchHistory','paletteHistory','savedPalettes'])
   if(has(s,key)&&!Array.isArray(s[key]))throw Error('設定欄位格式無效：'+key);
  const paletteTokens=['accent','bg','card','ink','muted','line','soft'];
  const validPalette=entry=>obj(entry)&&str(entry.paletteBase)&&HEX.test(entry.paletteBase)&&obj(entry.theme)&&paletteTokens.every(k=>str(entry.theme[k])&&HEX.test(entry.theme[k]))&&textFields(entry,['name']);
  if(s.paletteHistory?.some(v=>!validPalette(v)))throw Error('配色歷史格式無效');
  if(s.savedPalettes?.some(v=>v!==null&&!validPalette(v)))throw Error('自訂配色格式無效');
  if(s.blockOrder?.some(v=>!str(v)))throw Error('版面順序資料無效');
  for(const key of ['bookmarkRefs','folderRefs'])if(has(backup,key)&&!obj(backup[key]))throw Error('備份索引格式無效：'+key);
  for(const v of Object.values(backup.bookmarkRefs||{}))if(!asUrl(v))throw Error('備份書籤索引網址無效');
  for(const v of Object.values(backup.folderRefs||{}))if(!Array.isArray(v)||!v.length||v.some(x=>!str(x)))throw Error('備份資料夾索引無效');
  return s;
 }
 // Only portable identity (URL, or full title path for a folder) may map native Chrome IDs.
 // Duplicate URL/path matches are ambiguous unless the exact ID also matches the identity.
 function indexLive(rows,identity){
  const ids=new Map(),matches=new Map();
  for(const row of rows){const value=identity(row);if(!value)continue;
   ids.set(String(row.id),value);const list=matches.get(value)||[];list.push(String(row.id));matches.set(value,list)}
  return {resolve(id,value){if(!value)return null;if(ids.get(String(id))===value)return String(id);const list=matches.get(value)||[];return list.length===1?list[0]:null}};
 }
 function prepareImport(backup,bookmarks,folders){
  assertBackup(backup);
  const next=copy(backup),s=next.settings;
  const count={remapped:0,detached:0,skippedAnnotations:0,skippedFolderSettings:0};
  const bm=indexLive(bookmarks,row=>asUrl(row.url));
  const fo=indexLive(folders,row=>Array.isArray(row.titlePath)&&row.titlePath.length?JSON.stringify(row.titlePath):null);
  // Older backups carry URLs in their shortcut rows; use only unambiguous evidence for annotations.
  const refs=new Map();
  function remember(id,url){
   if(!id||!url)return;
   const key=String(id);if(refs.has(key)&&refs.get(key)!==url)refs.set(key,null);else if(!refs.has(key))refs.set(key,url);
  }
  for(const [id,url] of Object.entries(next.bookmarkRefs||{}))remember(id,asUrl(url));
  for(const w of s.spaces)for(const q of w.quick)if(q.bookmarkId)remember(q.bookmarkId,asUrl(q.url));
  for(const w of s.spaces){
   if(!w.groups?.length)w.groups=[{id:'restore-general',name:'一般',subs:[]}];
   for(const g of w.groups)if(!g.subs)g.subs=[];
   for(const q of w.quick){
    if(!q.bookmarkId)continue;
    const id=bm.resolve(q.bookmarkId,asUrl(q.url));
    if(!id){delete q.bookmarkId;count.detached++;continue;}
    if(id!==q.bookmarkId)count.remapped++;
    q.bookmarkId=id;
   }
  }
  for(const key of ['favorites','aliases']){
   if(!has(s,key))continue;
   const mapped={};
   for(const [id,v] of Object.entries(s[key])){
    const local=bm.resolve(id,refs.get(id));
    if(!local){count.skippedAnnotations++;continue;}
    if(has(mapped,local)&&canonicalJSON(mapped[local])!==canonicalJSON(v))throw Error('備份有衝突的書籤註記');
    mapped[local]=v;
   }
   s[key]=mapped;
  }
  const mapFolder=id=>{
   const saved=next.folderRefs?.[id];
   return Array.isArray(saved)?fo.resolve(id,JSON.stringify(saved)):null;
  };
  for(const key of ['folderIcons','collapsedFolders']){
   if(!has(s,key))continue;
   const mapped={};
   for(const [id,v] of Object.entries(s[key])){
    const local=mapFolder(id);
    if(!local){count.skippedFolderSettings++;continue;}
    if(has(mapped,local)&&canonicalJSON(mapped[local])!==canonicalJSON(v))throw Error('備份有衝突的資料夾設定');
    mapped[local]=v;
   }
   s[key]=mapped;
  }
  if(s.selection?.startsWith('f:')){
   const local=mapFolder(s.selection.slice(2));
   if(local)s.selection='f:'+local;
   else {delete s.selection;count.skippedFolderSettings++;}
  }
  // Legacy custom card order has no portable native-ID schema. Preserve local order.
  if(has(s,'cardOrder')){count.skippedFolderSettings+=Object.keys(s.cardOrder||{}).length;delete s.cardOrder;}
  delete next.bookmarkRefs;delete next.folderRefs;
  assertBackup(next);return {backup:next,count};
 }
 function buildPortableRefs(settings,bookmarks,folders){
  const wanted=new Set([...Object.keys(settings.favorites||{}),...Object.keys(settings.aliases||{})]);
  for(const w of settings.spaces||[])for(const q of w.quick||[])if(q?.bookmarkId)wanted.add(String(q.bookmarkId));
  const bookmarkRefs={};
  for(const b of bookmarks)if(wanted.has(String(b.id))&&asUrl(b.url))bookmarkRefs[b.id]=asUrl(b.url);
  const folderWanted=new Set([...Object.keys(settings.folderIcons||{}),...Object.keys(settings.collapsedFolders||{})]);
  if(settings.selection?.startsWith('f:'))folderWanted.add(settings.selection.slice(2));
  const folderRefs={};
  for(const f of folders)if(folderWanted.has(String(f.id))&&f.titlePath?.length)folderRefs[f.id]=copy(f.titlePath);
  return {bookmarkRefs,folderRefs};
 }
 function mergeSettings(original,backup){
  const imported=assertBackup(backup);
  const next=copy(original);
  for(const key of FIELDS){
   if(!has(imported,key))continue; // Old backup: preserve current values for missing fields.
   if(['theme','visible','iconPrefs','folderIcons','collapsedFolders','privacy'].includes(key)){
    next[key]={...(next[key]||{}),...copy(imported[key])};
   }else if(key==='iconPrefsByArea'){
    const incoming=imported[key];if(!incoming||typeof incoming!=='object'||Array.isArray(incoming))throw Error('圖標設定格式無效');
    const merged=copy(next.iconPrefsByArea||{});
    for(const area of ['quick','all'])if(incoming[area])merged[area]={...(merged[area]||{}),...copy(incoming[area])};
    next[key]=merged;
   }else next[key]=copy(imported[key]);
  }
  const byName=new Map(next.spaces.map((w,i)=>[w.name.trim(),i]));
  const ids=new Set(next.spaces.map(w=>w.id));
  for(const importedSpace of imported.spaces){
   const w=copy(importedSpace),name=w.name.trim();
   if(byName.has(name)){
    const index=byName.get(name);w.id=next.spaces[index].id;
    next.spaces[index]=w;
   }else{
    if(ids.has(w.id)){let n=1;while(ids.has('import-'+n))n++;w.id='import-'+n;}
    ids.add(w.id);byName.set(name,next.spaces.length);next.spaces.push(w);
   }
  }
  // Restore the selected workspace by NAME rather than foreign Chrome profile IDs.
  // Without this mapping an import can succeed while the visible workspace remains unchanged.
  const selected=imported.spaces.find(w=>w.id===imported.active);
  if(selected){
   const match=next.spaces.find(w=>w.name.trim()===selected.name.trim());
   if(match)next.active=match.id;
  }
  // Restore bookmark annotations from the backup while keeping unmentioned local keys.
  // Retain the prior merge policy for bookmark-specific local annotations.
  next.favorites={...(original.favorites||{}),...(imported.favorites||{})};
  next.aliases={...(original.aliases||{}),...(imported.aliases||{})};
  // The selected workspace should never point to a non-existing ID.
  if(!next.spaces.some(s=>s.id===next.active))next.active=next.spaces[0].id;
  return next;
 }
 // Chrome storage can return object properties in a different order.
 // Sort object keys recursively, leaving array order intact.
 const canonicalJSON=value=>JSON.stringify(value,(_key,v)=>
  v&&typeof v==='object'&&!Array.isArray(v)
   ?Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])):v);
 function settingFingerprint(s,legacyOrder=false){
  const v={active:s.active,spaces:s.spaces,favorites:s.favorites,aliases:s.aliases};for(const key of FIELDS)if(has(s,key))v[key]=s[key];
  return legacyOrder?JSON.stringify(v):canonicalJSON(v);
 }
 function inspectRestore(previous,proposed,backup){
  const imported=assertBackup(backup),changed=[];
  for(const key of FIELDS)if(has(imported,key)&&canonicalJSON(previous[key])!==canonicalJSON(proposed[key]))changed.push(key);
  const replaced=imported.spaces.filter(w=>previous.spaces.some(old=>old.name.trim()===w.name.trim())).length;
  return {workspaces:imported.spaces.length,overwritten:replaced,newSpaces:imported.spaces.length-replaced,
    appearanceIncluded:has(imported,'theme'),appearanceChanged:changed.some(k=>['theme','paletteBase','customBaseColor','paletteMode','activeColorSource','fixedThemeId','contrastMode','contrastStrength','contrastScope','aceOverrides','manualThemeOverrides'].includes(k)),
    changedKeys:changed, selected:proposed.spaces.find(w=>w.id===proposed.active)?.name||''};
 }

 // Verify the actual backup intent, not merely equality of a locally built target and storage.
 function verifyImportedBackup(backup, restored){
  const imported=assertBackup(backup);
  if(!restored || !Array.isArray(restored.spaces))throw Error('重新讀取的工作空間格式無效');
  const errors=[];
  for(const w of imported.spaces){
   const result=restored.spaces.find(s=>s.name.trim()===w.name.trim());
   if(!result){errors.push('工作空間不存在：'+w.name);continue;}
   for(const field of Object.keys(w)){
    if(field==='id')continue; // ID may legitimately map to a local workspace ID.
    if(canonicalJSON(result[field])!==canonicalJSON(w[field]))errors.push('工作空間資料不同：'+w.name+'.'+field);
   }
  }
  const wanted=imported.spaces.find(w=>w.id===imported.active);
  if(wanted && restored.spaces.find(w=>w.id===restored.active)?.name!==wanted.name)errors.push('目前工作空間未還原');
  for(const field of FIELDS){
   if(!has(imported,field))continue;
   // Startup normalization applies to a few legacy/ephemeral fields.
   if(['editing','cardEditing','searchMode','font','contrastMode'].includes(field))continue;
   if(['theme','visible','iconPrefs','folderIcons','collapsedFolders','privacy'].includes(field)){
    for(const [k,v] of Object.entries(imported[field]||{}))
     if(canonicalJSON(restored[field]?.[k])!==canonicalJSON(v))errors.push('設定不同：'+field+'.'+k);
   }else if(field==='iconPrefsByArea'){
    for(const [area,params] of Object.entries(imported[field]||{}))for(const [k,v] of Object.entries(params||{}))
     if(canonicalJSON(restored[field]?.[area]?.[k])!==canonicalJSON(v))errors.push('設定不同：'+field+'.'+area+'.'+k);
   }else if(canonicalJSON(restored[field])!==canonicalJSON(imported[field]))errors.push('設定不同：'+field);
  }
  for(const field of ['favorites','aliases']){
   for(const [k,v] of Object.entries(imported[field]||{}))
    if(canonicalJSON(restored[field]?.[k])!==canonicalJSON(v))errors.push('設定不同：'+field+'.'+k);
  }
  if(errors.length)throw Error('備份還原比對失敗：'+errors.slice(0,4).join('、')+(errors.length>4?' 等 '+errors.length+' 項':''));
  return {spaces:imported.spaces.length, appearance:imported.theme?.accent||null, selected:wanted?.name||''};
 }
 global.WorkspaceBackup59={mergeSettings,assertBackup,settingFingerprint,inspectRestore,FIELDS,verifyImportedBackup,prepareImport,buildPortableRefs,googlePins};
})(typeof window!=='undefined'?window:globalThis);
