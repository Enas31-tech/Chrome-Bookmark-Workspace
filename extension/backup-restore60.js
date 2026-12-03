/* V2.2.8.60: deterministic, non-destructive settings backup merge. */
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
 'aceLocked','aceOverrides','themeModePreset'];
 function assertBackup(backup){
  if(!backup||backup.type!=='bookmark-workspace-v2'||!backup.settings||typeof backup.settings!=='object'||Array.isArray(backup.settings))throw Error('備份格式不符');
  const spaces=backup.settings.spaces;
  if(!Array.isArray(spaces)||!spaces.length||spaces.length>500)throw Error('工作空間資料數量無效');
  const names=new Set();
  for(const w of spaces){
   if(!w||typeof w.id!=='string'||!w.id||typeof w.name!=='string'||!w.name.trim()||!Array.isArray(w.quick))throw Error('工作空間資料無效');
   if(names.has(w.name.trim()))throw Error('備份內含重複工作空間名稱：'+w.name);
   names.add(w.name.trim());
  }
  const theme=backup.settings.theme;
  if(theme!==undefined){
   if(!theme||typeof theme!=='object'||Array.isArray(theme))throw Error('外觀配色格式無效');
   for(const [k,v] of Object.entries(theme)){
    if(['accent','bg','card','ink','muted','line','soft'].includes(k)&&!HEX.test(v))throw Error('配色色碼無效：'+k);
   }
  }
  for(const key of ['paletteBase','customBaseColor']){
   if(has(backup.settings,key)&&!HEX.test(backup.settings[key]))throw Error('主色色碼無效：'+key);
  }
  return backup.settings;
 }
 function mergeSettings(original,backup){
  const imported=assertBackup(backup);
  const next=copy(original);
  for(const key of FIELDS){
   if(!has(imported,key))continue; // Old backup: preserve current values for missing fields.
   if(key==='theme' || key==='visible' || key==='iconPrefs'){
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
 function settingFingerprint(s){
  const v={active:s.active,spaces:s.spaces,favorites:s.favorites,aliases:s.aliases};for(const key of FIELDS)if(has(s,key))v[key]=s[key];
  return JSON.stringify(v);
 }
 function inspectRestore(previous,proposed,backup){
  const imported=assertBackup(backup),changed=[];
  for(const key of FIELDS)if(has(imported,key)&&JSON.stringify(previous[key])!==JSON.stringify(proposed[key]))changed.push(key);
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
    if(JSON.stringify(result[field])!==JSON.stringify(w[field]))errors.push('工作空間資料不同：'+w.name+'.'+field);
   }
  }
  const wanted=imported.spaces.find(w=>w.id===imported.active);
  if(wanted && restored.spaces.find(w=>w.id===restored.active)?.name!==wanted.name)errors.push('目前工作空間未還原');
  for(const field of FIELDS){
   if(!has(imported,field))continue;
   // Startup normalization applies to a few legacy/ephemeral fields.
   if(['editing','cardEditing','searchMode','font','contrastMode'].includes(field))continue;
   if(field==='theme'||field==='visible'||field==='iconPrefs'){
    for(const [k,v] of Object.entries(imported[field]||{}))
     if(JSON.stringify(restored[field]?.[k])!==JSON.stringify(v))errors.push('設定不同：'+field+'.'+k);
   }else if(field==='iconPrefsByArea'){
    for(const [area,params] of Object.entries(imported[field]||{}))for(const [k,v] of Object.entries(params||{}))
     if(JSON.stringify(restored[field]?.[area]?.[k])!==JSON.stringify(v))errors.push('設定不同：'+field+'.'+area+'.'+k);
   }else if(JSON.stringify(restored[field])!==JSON.stringify(imported[field]))errors.push('設定不同：'+field);
  }
  for(const field of ['favorites','aliases']){
   for(const [k,v] of Object.entries(imported[field]||{}))
    if(JSON.stringify(restored[field]?.[k])!==JSON.stringify(v))errors.push('設定不同：'+field+'.'+k);
  }
  if(errors.length)throw Error('備份還原比對失敗：'+errors.slice(0,4).join('、')+(errors.length>4?' 等 '+errors.length+' 項':''));
  return {spaces:imported.spaces.length, appearance:imported.theme?.accent||null, selected:wanted?.name||''};
 }
 global.WorkspaceBackup59={mergeSettings,assertBackup,settingFingerprint,inspectRestore,FIELDS,verifyImportedBackup};
})(typeof window!=='undefined'?window:globalThis);
