'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {webcrypto}=require('node:crypto');
require('../extension/workspace-storage68.js');
require('../extension/backup-restore60.js');
const S=global.WorkspaceStorage68,B=global.WorkspaceBackup59;
const cp=S.copy;
const code=fs.readFileSync('extension/app.js','utf8');
function block(from,to){const i=code.indexOf(from),j=code.indexOf(to,i+from.length);assert.ok(i>=0&&j>i,from);return code.slice(i,j);}
const url1='https://example.com/a',url2='https://example.org/b',other='https://other.example/';
const base=()=>({spaces:[{id:'local',name:'工作',groups:[{id:'g',name:'一般',subs:[]}],quick:[]}],active:'local',favorites:{'8':true},aliases:{'8':'本機'},theme:{accent:'#112233'},privacy:{remoteSuggestions:false,remoteFavicons:false},folderIcons:{old:'📁'},collapsedFolders:{old:false}});
const backup=(quick,extras={})=>({type:'bookmark-workspace-v2',backupVersion:5,settings:{spaces:[{id:'foreign',name:'工作',groups:[{id:'g',name:'一般',subs:[]}],quick}],active:'foreign',theme:{accent:'#445566'},...extras}});
const q=(id,url,bookmarkId)=>({id,url,...(bookmarkId===undefined?{}:{bookmarkId}),group:'g',sub:'all',alias:''});
function fakeLocks(){let pending=Promise.resolve();return {request(name,opts,fn){assert.equal(name,'bookmark-workspace-v2-storage');const run=pending.catch(()=>{}).then(fn);pending=run;return run;}}}
function tabSession(state,read,write,locks){
 let local=cp(state),seen=cp(state);
 return async desired=>S.exclusive(async()=>{const updated=S.nextState(local,desired,seen,await read());await write(updated.value);local=cp(desired);seen=updated.observed;return updated.value;},locks);
}
test('two tab independent changes merge under shared lock',async()=>{
 const start={theme:{accent:'blue',ink:'black'},spaces:[]};
 let saved=cp(start);
 const locks=fakeLocks(),read=async()=>cp(saved),write=async v=>{saved=cp(v)};
 const a=tabSession(start,read,write,locks),b=tabSession(start,read,write,locks);
 await Promise.all([a({theme:{accent:'green',ink:'black'},spaces:[]}),b({theme:start.theme,spaces:['new']})]);
 assert.deepEqual(saved,{theme:{accent:'green',ink:'black'},spaces:['new']});
});
test('same-field conflict rejects instead of silently overwriting',()=>{
 const start={theme:{accent:'blue'}};
 assert.throws(()=>S.nextState(start,{theme:{accent:'red'}},start,{theme:{accent:'green'}}),/其他分頁/);
});
test('a later stale edit cannot overwrite unobserved remote change',()=>{
 const start={theme:{accent:'blue'},quick:[]},latest={theme:{accent:'green'},quick:[]};
 const a=S.nextState(start,{theme:start.theme,quick:['x']},start,latest);
 assert.deepEqual(a.value,{theme:{accent:'green'},quick:['x']});
 assert.deepEqual(a.observed,{theme:{accent:'blue'},quick:['x']});
 assert.throws(()=>S.nextState({theme:start.theme,quick:['x']},{theme:{accent:'red'},quick:['x']},a.observed,a.value),/其他分頁/);
});
test('non-overlapping nested settings merge; concurrently edited arrays conflict',()=>{
 const original={theme:{accent:'blue',ink:'black'},spaces:['a']};
 assert.deepEqual(S.nextState(original,{theme:{accent:'green',ink:'black'},spaces:['a']},original,{theme:{accent:'blue',ink:'gray'},spaces:['a']}).value.theme,{accent:'green',ink:'gray'});
 assert.throws(()=>S.nextState(original,{...original,spaces:['b']},original,{...original,spaces:['c']}),/其他分頁/);
});
test('initial save and missing old version fields stay usable; concurrent removal fails closed',()=>{
 assert.deepEqual(S.nextState({a:1},{a:2},undefined,undefined).value,{a:2});
 const initial=S.nextState({theme:{accent:'blue'},privacy:{remoteFavicons:false}},{theme:{accent:'blue'},privacy:{remoteFavicons:true}},{theme:{accent:'blue'}},{theme:{accent:'blue'}});
 assert.equal(initial.value.privacy.remoteFavicons,true);
 assert.throws(()=>S.nextState({a:1},{a:2},{a:1},undefined),/移除/);
});
test('no shared Web Locks support fails closed',async()=>{await assert.rejects(S.exclusive(()=>assert.fail('unexpected write'),{}),/不支援安全/);});
test('quota preflight permits safe writes and rejects oversized combined restore before storage.set',async()=>{
 let writes=0;
 const fake={QUOTA_BYTES:2000,getBytesInUse:async k=>k===null?1000:400,set:async()=>writes++};
 assert.ok((await S.ensureCapacity(fake,{workspaceV2:{text:'abc'}},{reserve:50})).projected<2000);
 await assert.rejects(S.ensureCapacity(fake,{workspaceV2:{text:'a'.repeat(1000)},workspaceV2BeforeImport261:{text:'b'.repeat(1000)},journal:{phase:'pending'}},{reserve:50}),/儲存空間不足/);
 assert.equal(writes,0);
});
test('malformed quick, invalid URL, duplicates, illegal prototype fields rejected before merge',()=>{
 for(const v of [[null],[q('q','javascript:alert(1)','42')],[q('q',url1,'42'),q('q',url2,'43')]])assert.throws(()=>B.assertBackup(backup(v)));
 const polluted=JSON.parse(JSON.stringify(backup([])).replace('"privacy":','"privacy":'));
 Object.defineProperty(polluted.settings,'__proto__',{value:{polluted:true},enumerable:true});
 assert.throws(()=>B.assertBackup(polluted),/不安全/);
 assert.throws(()=>B.assertBackup(backup([],{folderIcons:{'x':{image:'https://remote.example/img'}}})),/圖標/);
});
test('cross-profile ID reuse maps by URL; missing and ambiguous remain standalone',()=>{
 const raw=backup([q('a',url1,'42'),q('b',url2,'77'),q('c','https://missing.example/','88'),q('d',other,'900')],{favorites:{'42':true,'88':true},aliases:{'42':'提供者別名','77':'唯一'},folderIcons:{'x':'📂'},collapsedFolders:{'x':true},selection:'f:x'});
 raw.bookmarkRefs={'42':url1,'77':url2,'88':'https://missing.example/'};
 raw.folderRefs={'x':['Bar','工作']};
 const before=cp(raw),original=base();
 const native=[{id:'42',url:'https://wrong.example/'},{id:'51',url:url1},{id:'52',url:url2},{id:'11',url:other},{id:'12',url:other}];
 const {backup:portable,count}=B.prepareImport(raw,native,[{id:'folder-new',titlePath:['Bar','工作']}]);
 const merged=B.mergeSettings(original,portable),quick=merged.spaces[0].quick;
 assert.deepEqual(quick.map(x=>x.bookmarkId),['51','52',undefined,undefined]);
 assert.equal(quick[2].url,'https://missing.example/');
 assert.deepEqual(merged.favorites,{'8':true,'51':true});
 assert.equal(merged.aliases['51'],'提供者別名');
 assert.equal(merged.aliases['8'],'本機');
 assert.equal(merged.folderIcons['folder-new'],'📂');assert.equal(merged.folderIcons.old,'📁');
 assert.equal(merged.selection,'f:folder-new');
 assert.equal(count.detached,2);assert.equal(count.remapped,2);assert.equal(count.skippedAnnotations,1);
 B.verifyImportedBackup(portable,merged);
 assert.deepEqual(raw,before);
});
test('legacy backup without portable evidence skips unsafe annotation and folder IDs',()=>{
 const raw=backup([q('a',url1,'42')],{favorites:{'99':true},aliases:{'99':'錯誤 ID'},folderIcons:{'7':'📂'},selection:'f:7',cardOrder:{'7':['42']}});
 raw.backupVersion=4;
 const {backup:portable,count}=B.prepareImport(raw,[{id:'42',url:url1},{id:'99',url:other}],[]);
 const result=B.mergeSettings(base(),portable);
 assert.equal(result.spaces[0].quick[0].bookmarkId,'42');assert.equal(result.aliases['99'],undefined);
 assert.equal(result.folderIcons['7'],undefined);assert.equal(result.selection,undefined);
 assert.equal(count.skippedAnnotations,2);assert.equal(count.skippedFolderSettings,3);
});
test('v5 export records only referenced native URLs and folder paths',()=>{
 const s=base();s.spaces[0].quick.push(q('q',url1,'42'));
 const r=B.buildPortableRefs(s,[{id:'42',url:url1},{id:'8',url:url2},{id:'unrelated',url:other}],[{id:'old',titlePath:['Root','Folder']},{id:'x',titlePath:['Other']}]);
 assert.deepEqual(r.bookmarkRefs,{'8':url2,'42':url1});assert.deepEqual(r.folderRefs,{old:['Root','Folder']});
});
test('live bookmark updates/deletions still reconcile, independent URLs retained',()=>{
 const make=new Function('state','items','safeUrl',block('function quickItem(', 'function renderQuick(')+';return {quickItem,reconcileBookmarkShortcuts}');
 const st=base();st.spaces[0].quick=[q('live',url1,'42'),q('dead',url2,'missing'),q('ind',other),null];
 const api=make(st,[{id:'42',url:url2}],x=>{try{return new URL(x).href}catch{return null}});
 assert.ok(api.reconcileBookmarkShortcuts());
 assert.equal(st.spaces[0].quick.length,2);assert.equal(st.spaces[0].quick[0].url,url2);assert.equal(api.quickItem(st.spaces[0].quick[1]).url,other);
});
test('same-layer drag before/after regression including reverse moves',()=>{
 const requested=new Function(block('function requestedSiblingOrder(', 'async function moveFolderWithVerifiedOrder(')+';return requestedSiblingOrder')();
 const rows=['A','B','C'].map(id=>({id}));
 assert.deepEqual(requested(rows,'C','A',false),['C','A','B']);
 assert.deepEqual(requested(rows,'A','C',true),['B','C','A']);
 assert.deepEqual(requested(rows,'B','A',false),['B','A','C']);
 assert.deepEqual(requested(rows,'B','C',true),['A','C','B']);
});
test('Ctrl+Shift foreground, Ctrl/middle background and Shift window unchanged',()=>{
 const actions=[];
 const chrome={tabs:{create:y=>actions.push(['tab',y.active,y.url])},windows:{create:y=>actions.push(['window',y.focused,y.url])}};
 const f=new Function('chrome','state','safeUrl','window','location','linkPointerModifiers',block('function resolvedLinkModifiers(','function openByLinkEvent(')+';return openWorkspaceLink')(chrome,{linkOpenMode:'current'},x=>x,{open:()=>{}},{assign:x=>actions.push(['current',x])},null);
 f(url1,{ctrlKey:true,shiftKey:true});f(url1,{ctrlKey:true});f(url1,{button:1});f(url1,{shiftKey:true});f(url1,null);
 assert.deepEqual(actions,[['tab',true,url1],['tab',false,url1],['tab',false,url1],['window',true,url1],['current',url1]]);
});
test('favicon privacy setting disables external URLs and custom image bypasses automatic fetch',()=>{
 const makeTag=t=>({tag:t,className:'',textContent:'',set src(x){this.value=x},get src(){return this.value}});
 const prepare=new Function('state','document','iconTextFor','setupFavicon',block('function faviconFallback68(','function makeQuickShortcut(')+';return faviconNode68');
 const off=prepare({privacy:{remoteFavicons:false}},{createElement:makeTag},()=> 'E',()=>{});
 assert.equal(off(url1).tag,'span');assert.equal(off(url1,'data:image/png;base64,AA==').src,'data:image/png;base64,AA==');
 const on=prepare({privacy:{remoteFavicons:true}},{createElement:makeTag},()=> 'E',()=>{});
 assert.match(on(url1).src,/^https:\/\/www.google.com\/s2\/favicons/);
});
function suggestionHarness({remote=true,request,timers={set:setTimeout,clear:clearTimeout}}){
 const emitted=[],input={value:'測試',setAttribute:()=>{}},box={hidden:true};
 const local=term=>[{kind:'local',label:'本機'+term}];
 const show=rows=>{emitted.push(rows);box.hidden=!rows.length};
 const make=new Function('state','searchInput','suggestBox','localSuggestions','showSmartSuggestions','fetch','AbortController','setTimeout','clearTimeout',
  'let suggestionRows=[],suggestIndex=-1,suggestTimer=null,suggestAbort=null,suggestSerial=0;'+
  block('function cancelPendingSuggestions(', 'function syncImageSearchUI(')+
  block('async function updateSmartSuggestions(', "$('#webForm').addEventListener('submit'")+
  ';return {updateSmartSuggestions,dismissSuggestions};');
 return {...make({privacy:{remoteSuggestions:remote},searchMode:'web',engine:'google'},input,box,local,show,request,AbortController,timers.set,timers.clear),input,box,emitted};
}
test('remote suggestions are opt-in, local search still returned',async()=>{
 const calls=[],request=async url=>{calls.push(url);return {ok:true,json:async()=>['',['線上']]}};
 let h=suggestionHarness({remote:false,request});
 await h.updateSmartSuggestions();assert.equal(calls.length,0);assert.equal(h.emitted.at(-1)[0].label,'本機測試');
 h=suggestionHarness({request});await h.updateSmartSuggestions();assert.equal(calls.length,1);assert.equal(h.emitted.at(-1)[1].label,'線上');
});
test('Escape cancels debounce and a late response cannot reopen dismissed suggestions',async()=>{
 const handles=new Map();let next=0;const timers={set(fn){const id=++next;handles.set(id,fn);return id},clear(id){handles.delete(id)}};
 const calls=[];const request=(url,{signal})=>new Promise(resolve=>calls.push({url,signal,resolve}));
 const h=suggestionHarness({request,timers});
 h.input.oninput();assert.equal(handles.size,1);
 h.input.onkeydown({key:'Escape'});assert.equal(handles.size,0);assert.equal(calls.length,0);assert.equal(h.box.hidden,true);
 const first=h.updateSmartSuggestions();assert.equal(calls.length,1);assert.equal(h.box.hidden,false);
 h.input.onkeydown({key:'Escape'});assert.equal(calls[0].signal.aborted,true);assert.equal(h.box.hidden,true);
 calls[0].resolve({ok:true,json:async()=>['',['過期線上']]});await first;
 assert.equal(h.box.hidden,true);assert.equal(h.emitted.length,1);
 const reopened=h.updateSmartSuggestions();calls[1].resolve({ok:true,json:async()=>['',['新線上']]});await reopened;
 assert.equal(h.emitted.at(-1)[1].label,'新線上');assert.equal(h.box.hidden,false);
});
test('new typing invalidates an outstanding request before the new debounce elapses',async()=>{
 const handles=new Map();let next=0;const timers={set(fn){const id=++next;handles.set(id,fn);return id},clear(id){handles.delete(id)}};
 const calls=[];const request=(url,{signal})=>new Promise(resolve=>calls.push({signal,resolve}));
 const h=suggestionHarness({request,timers});const first=h.updateSmartSuggestions();
 h.input.value='新查詢';h.input.oninput();assert.equal(calls[0].signal.aborted,true);assert.equal(handles.size,1);assert.equal(h.box.hidden,true);
 calls[0].resolve({ok:true,json:async()=>['',['過期線上']]});await first;
 assert.equal(h.emitted.length,1);
 const second=h.updateSmartSuggestions();assert.equal(handles.size,0);calls[1].resolve({ok:true,json:async()=>['',['新線上']]});await second;
 assert.equal(h.emitted.at(-1)[0].label,'本機新查詢');assert.equal(h.emitted.at(-1)[1].label,'新線上');
});
test('settings does not preload remote icons; explicit picker still loads choices',()=>{
 const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{replaceChildren(){},show(){this.open=true},showModal(){this.open=true}});return nodes.get(id)};
 const selectors=['iconDestination','renderWSPreview','renderTheme','showSuggestions','renderSavedPalettes','renderPaletteHistory','syncContrastControls','renderLivePreview','settingsVisibility'];
 const noop=()=>{};let hiddenLoads=0,explicitLoads=[];
 new Function('$','state','document','window','Event','renderOnlineChoices',...selectors,
  block("$('#settingsBtn').onclick=()=>{","$('#customAccent').oninput="))(
  node,{active:'work'},{body:{classList:{toggle(){}}}},{dispatchEvent(){}},class {},()=>{hiddenLoads++},...selectors.map(()=>noop));
 node('#settingsBtn').onclick();assert.equal(hiddenLoads,0);assert.equal(node('#settings').open,true);
 const launch=new Function('$','iconDestination','renderIconCandidate','selectIconTab','renderSymbols','PREFERRED_EMOJI','renderSharedIcons','ICON_CHOICES','iconCandidate',
  block('function launchIconPicker(', 'async function assignSharedIcon(')+';return launchIconPicker')(
  node,noop,noop,noop,noop,[],ids=>explicitLoads.push(ids),[['lucide:star','星星']],null);
 launch('workspace','work');assert.deepEqual(explicitLoads,[['lucide:star']]);assert.equal(node('#sharedIconDialog').open,true);
});
test('startup restore mismatch never rewrites current workspaceV2',async()=>{
 const current=base();current.theme.accent='#abcdef';
 const expected=base();const updates=[];
 const journal={version:1,phase:'pending',expected,backup:backup([])};
 const chrome={storage:{local:{get:async()=>({workspaceV2:current,J:journal}),set:async v=>updates.push(v)}}};
 const diag=[],locks=fakeLocks(),guarded={...S,exclusive:fn=>S.exclusive(fn,locks)};
 const fn=new Function('navigator','WorkspaceStorage68','WorkspaceBackup59','crypto','TextEncoder','chrome','RESTORE_JOURNAL261','state','recordRestoreDiagnostic261',
  block('async function fingerprintHash68(', '// Actual extension:')+';return verifyRestoreAtStartup261;')(
  {locks},guarded,B,webcrypto,TextEncoder,chrome,'J',current,async(...a)=>diag.push(a));
 await fn();
 assert.equal(diag[0][0],'failed');assert.ok(updates.every(v=>!Object.hasOwn(v,'workspaceV2')));
 assert.equal(current.theme.accent,'#abcdef');
});
test('production save() integrates shared locks, raw baselines and quota',async()=>{
 const initial={theme:{accent:'blue',ink:'black'},spaces:[]};
 let persisted=cp(initial);
 const locks=fakeLocks(),notices=[];
 const area={QUOTA_BYTES:10485760,get:async()=>({workspaceV2:cp(persisted)}),getBytesInUse:async()=>1000,set:async v=>{persisted=cp(v.workspaceV2)}};
 const make=new Function('chrome','WorkspaceStorage68','clone','state','storageNotice68','toast','$',
  'let workspaceSaveQueue=Promise.resolve(),restorationBusy261=false,storageReady68=true,externalChanges68=false,storageFailure68=false,localBaseline68=clone(state),storedBaseline68=clone(state),ownWrite68;const RESTORE_JOURNAL261="J";'+block('function save(){','chrome.storage.onChanged.addListener(')+';return {state,save}');
 const guarded={...S,exclusive:fn=>S.exclusive(fn,locks)};
 const a=make({storage:{local:area}},guarded,cp,cp(initial),x=>notices.push(x),()=>{},()=>null);
 const b=make({storage:{local:area}},guarded,cp,cp(initial),x=>notices.push(x),()=>{},()=>null);
 a.state.theme.accent='green';b.state.spaces.push('new');
 await Promise.all([a.save(),b.save()]);
 assert.deepEqual(persisted,{theme:{accent:'green',ink:'black'},spaces:['new']});
 b.state.theme.accent='red';await assert.rejects(b.save(),/其他分頁/);
 assert.equal(persisted.theme.accent,'green');assert.ok(notices.length);
});
function importHarness(fileBackup,quota=10485760,{consent=true,pending=false,pins={}}={}){
 const current=base();let data={workspaceV2:cp(current),...(pending?{J:{phase:"pending"}}:{}),...pins},reloads=0,confirmations=[],statuses=[],writes=[];
 const area={QUOTA_BYTES:quota,get:async()=>cp(data),getBytesInUse:async keys=>keys===null?S.estimate(data):S.estimate(Object.fromEntries(keys.filter(k=>Object.hasOwn(data,k)).map(k=>[k,data[k]]))),set:async v=>{writes.push(cp(v));data={...data,...cp(v)}}};
 const input={};const chrome={storage:{local:area}};
 const make=new Function('$','WorkspaceBackup59','WorkspaceStorage68','chrome','clone','workspaceSaveQueue','freshNativeRefs68','confirm','importStatus59','fingerprintHash68','verifyPersistentRestore261','recordRestoreDiagnostic261','window','toast',
  'let restorationBusy261=false,ownWrite68;const RESTORE_JOURNAL261="J";'+block("$('#importConfig').onchange=async e=>{","$('#resetSettings').onclick")+';return $("#importConfig").onchange');
 const guarded={...S,exclusive:fn=>S.exclusive(fn,fakeLocks())};
 const handler=make(()=>input,B,guarded,chrome,cp,Promise.resolve(),async()=>({bookmarks:[{id:'51',url:url1}],folders:[]}),msg=>{confirmations.push(msg);return consent},(msg,b)=>statuses.push([msg,b]),async value=>String(B.settingFingerprint(value).length),async (backup,target)=>{B.verifyImportedBackup(backup,data.workspaceV2);assert.deepEqual(data.workspaceV2,target);if(Object.hasOwn(backup,'googleAppsPinned'))B.googlePins.verify(backup.googleAppsPinned,data)},async()=>{}, {location:{reload(){reloads++}}},()=>{});
 const inputFile={target:{files:[{size:JSON.stringify(fileBackup).length,text:async()=>JSON.stringify(fileBackup)}],value:'file.json'}};
 return {run:async()=>{await handler(inputFile);return {data,writes,reloads,confirmations,statuses,current}}};
}
test('production import rejects malformed input without writing workspace',async()=>{
 const r=await importHarness(backup([null])).run();
 assert.equal(r.writes.length,0);assert.equal(r.confirmations.length,0);assert.equal(r.reloads,0);assert.deepEqual(r.data.workspaceV2,r.current);
});
test('production import checks capacity first and makes one protected workspace commit',async()=>{
 const input=backup([q('q1',url1,'42'),q('q2','https://missing.example/','88')]);
 let r=await importHarness(input,1000).run();assert.equal(r.writes.length,0);assert.equal(r.reloads,0);assert.deepEqual(r.data.workspaceV2,r.current);
 r=await importHarness(input).run();assert.equal(r.writes.length,1);assert.equal(r.reloads,1);
 assert.equal(r.data.J.version,3);assert.ok(!Object.hasOwn(r.data.J,'backup'));assert.ok(!Object.hasOwn(r.data.J,'expected'));
 assert.equal(r.data.workspaceV2.spaces[0].quick[0].bookmarkId,'51');assert.ok(!Object.hasOwn(r.data.workspaceV2.spaces[0].quick[1],'bookmarkId'));
 assert.deepEqual(r.data.workspaceV2BeforeImport261,r.current);
});
test('storage reduction can recover capacity without sacrificing strict import reserve',async()=>{
 const fake={QUOTA_BYTES:2000,getBytesInUse:async k=>k===null?1980:1500};
 const updates={workspaceV2:{text:'a'.repeat(1380)}};
 await assert.rejects(S.ensureCapacity(fake,updates,{reserve:250}),/儲存空間不足/);
 const result=await S.ensureCapacity(fake,updates,{reserve:250,allowReduction:true});
 assert.ok(result.projected<result.used);
});
test('malformed palette snapshots rejected, valid history and empty slots supported',()=>{
 assert.throws(()=>B.assertBackup(backup([],{paletteHistory:[null]})),/配色歷史/);
 assert.throws(()=>B.assertBackup(backup([],{savedPalettes:[{theme:{}}]})),/自訂配色/);
 const theme=Object.fromEntries(['accent','bg','card','ink','muted','line','soft'].map(k=>[k,'#445566']));
 const valid={theme,paletteBase:'#123456',name:'測試'};
 assert.doesNotThrow(()=>B.assertBackup(backup([],{paletteHistory:[valid],savedPalettes:[valid,null,null]})));
});

function reorderObjects69(value){
 if(Array.isArray(value))return value.map(reorderObjects69);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,reorderObjects69(value[k])]));
 return value;
}
test('Chrome property-order changes do not invalidate restore readback',async()=>{
 const submitted=backup([q('1',url1,'51'),q('2',url2)]);
 const target=B.mergeSettings(base(),submitted),stored=reorderObjects69(target);
 assert.notEqual(JSON.stringify(stored),JSON.stringify(target));
 assert.equal(B.settingFingerprint(stored),B.settingFingerprint(target));
 const verify=new Function('chrome','WorkspaceBackup59',block('async function verifyPersistentRestore261(', "\n$('#importConfig').onchange")+';return verifyPersistentRestore261')({storage:{local:{get:async()=>({workspaceV2:stored})}}},B);
 await verify(submitted,target);
 stored.spaces[0].quick[0].alias='changed';
 await assert.rejects(verify(submitted,target),/工作空間資料不同/);
 stored.spaces[0].quick[0].alias='';
 stored.spaces[0].quick.reverse();
 assert.notEqual(B.settingFingerprint(stored),B.settingFingerprint(target));
 await assert.rejects(verify(submitted,target),/工作空間資料不同/);
});
test('startup journal supports canonical and legacy hashes without rewriting workspace',async()=>{
 const target=B.mergeSettings(base(),backup([q('1',url1,'51'),q('2',url2)]));
 const stored=reorderObjects69(target);
 async function check(version,actual,expectedPhase){
  const updates=[],diag=[],locks=fakeLocks(),guarded={...S,exclusive:fn=>S.exclusive(fn,locks)};
  const journal={version,phase:'pending',expectedActive:target.active,expectedAccent:target.theme.accent,expectedSpaces:target.spaces.length};
  const chrome={storage:{local:{get:async()=>({workspaceV2:actual,J:journal}),set:async v=>updates.push(v)}}};
  const api=new Function('navigator','WorkspaceStorage68','WorkspaceBackup59','crypto','TextEncoder','chrome','RESTORE_JOURNAL261','state','recordRestoreDiagnostic261',
   block('async function fingerprintHash68(', '// Actual extension:')+';return {verifyRestoreAtStartup261,fingerprintHash68};')(
   {locks},guarded,B,webcrypto,TextEncoder,chrome,'J',actual,async(...a)=>diag.push(a));
  journal.expectedHash=await api.fingerprintHash68(target,version===2);
  await api.verifyRestoreAtStartup261();
  assert.equal(diag[0][0],expectedPhase);assert.ok(updates.every(v=>!Object.hasOwn(v,'workspaceV2')));
  assert.equal(updates[0].J.phase,expectedPhase);
 }
 await check(3,stored,'verified');
 await check(2,target,'verified');
 await check(2,stored,'failed');
 const altered=cp(stored);altered.spaces[0].quick.reverse();
 await check(3,altered,'failed');
});


function deletion70({pending=false,failSave=false,failCreate=false}={}){
 const state=base();state.spaces[0].quick=[q('q1',url1,'8')];
 const native=new Map([['8',{id:'8',parentId:'1',index:0,title:'測試',url:url1}]]);
 const el=new Map(),notes=[];let creates=0;
 const $=s=>{if(!el.has(s))el.set(s,{hidden:true});return el.get(s)};
 const chrome={storage:{local:{get:async()=>pending?{J:{phase:'pending'}}:{}}},bookmarks:{remove:async id=>native.delete(id),create:async value=>{creates++;if(failCreate&&creates===1)throw Error('parent unavailable');const row={...value,id:'9'};native.set(row.id,row);return row}}};
 const api=new Function('$','chrome','state','clone','confirm','toast','save','refresh','setTimeout','clearTimeout','RESTORE_JOURNAL261',block('let pendingDelete=null','function simple(')+';return {removeBookmark,restoreDeletedBookmark}')(
 $,chrome,state,cp,()=>true,msg=>notes.push(msg),async()=>{if(failSave)throw Error('forced save rejection')},async()=>{},()=>1,()=>{},'J');
 return {api,state,native,notes,$,creates:()=>creates};
}
test('pending restore prevents native deletion before it starts',async()=>{
 const h=deletion70({pending:true});await h.api.removeBookmark(h.native.get('8'));
 assert.equal(h.native.has('8'),true);assert.equal(h.$('#undoDelete').hidden,true);assert.match(h.notes[0],/未刪除.*正在驗證還原/);
});
test('native deletion and undo stay accurate when metadata save fails',async()=>{
 const h=deletion70({failSave:true});await h.api.removeBookmark(h.native.get('8'));
 assert.equal(h.native.has('8'),false);assert.equal(h.$('#undoDelete').hidden,false);assert.match(h.notes[0],/已刪除.*未能儲存/);
 await h.api.restoreDeletedBookmark();assert.equal(h.native.get('9').url,url1);assert.equal(h.$('#undoDelete').hidden,true);assert.match(h.notes[1],/已復原.*未能儲存/);
 await h.api.restoreDeletedBookmark();assert.equal(h.creates(),1);
});
test('native undo can retry after native create fails, preserving shortcut metadata',async()=>{
 const h=deletion70({failCreate:true});await h.api.removeBookmark(h.native.get('8'));
 await h.api.restoreDeletedBookmark();assert.equal(h.$('#undoDelete').hidden,false);
 await h.api.restoreDeletedBookmark();assert.equal(h.$('#undoDelete').hidden,true);
 assert.equal(h.state.spaces[0].quick[0].bookmarkId,'9');assert.equal(h.state.favorites['9'],true);
 assert.equal(h.state.aliases['9'],'本機');assert.match(h.notes.at(-1),/已復原 Chrome 書籤/);
});
test('recovery export validates a v5 snapshot without guessing native references or writing data',async()=>{
 const state=base();state.spaces[0].quick=[q('q1',url1,'8')];
 let snapshot;const key='workspaceV2BeforeImport261';
 const chrome={storage:{local:{get:async k=>{assert.deepEqual(k,[key,B.googlePins.recoveryKey]);return {[key]:snapshot}}}}};
 const read=new Function('chrome','WorkspaceBackup59','clone',block('const PRE_IMPORT_BACKUP70=', 'async function refreshRecoveryExport70(')+';return preImportBackup70;')(chrome,B,cp);
 assert.equal(await read(),null);
 snapshot={spaces:[]};await assert.rejects(read(),/工作空間/);
 snapshot=state;const backup=await read();
 assert.equal(backup.backupVersion,5);assert.equal(Object.hasOwn(backup,'bookmarkRefs'),false);assert.equal(Object.hasOwn(backup,'folderRefs'),false);
 const moved=B.prepareImport(backup,[{id:'8',url:url2},{id:'9',url:url1}],[]);
 assert.equal(moved.backup.settings.spaces[0].quick[0].bookmarkId,'9');
 assert.equal(moved.backup.settings.aliases['9'],'本機');assert.equal(snapshot.spaces[0].quick[0].bookmarkId,'8');
});
test('downloaded recovery backup reuses import consent and pending-journal protection',async()=>{
 const file=backup([q('q1',url1,'8')]);let h=await importHarness(file,undefined,{consent:false}).run();
 assert.equal(h.confirmations.length,1);assert.equal(h.writes.length,0);assert.equal(h.reloads,0);
 h=await importHarness(file,undefined,{pending:true}).run();
 assert.equal(h.confirmations.length,0);assert.equal(h.writes.length,0);assert.equal(h.reloads,0);
});


test('optional pins field validates only distinct known service keys; absent remains valid',()=>{
 const value=backup([]),pins=B.googlePins;
 assert.doesNotThrow(()=>B.assertBackup(value));
 for(const bad of [null,'gmail',{},['gmail','gmail'],['unknown'],['workspaceV2'],[42]])assert.throws(()=>B.assertBackup({...value,googleAppsPinned:bad}),/Google 置頂/);
 for(const valid of [[],['gmail','drive']]){const input={...value,googleAppsPinned:valid};const prepared=B.prepareImport(input,[],[]).backup;assert.deepEqual(prepared.googleAppsPinned,valid);assert.deepEqual(pins.read(pins.updates(valid)),valid)}
});
test('atomic import includes pins, recovery snapshot and journal; omitted field preserves current pins',async()=>{
 const pins=B.googlePins,prefix='googleAppsPinned71:',start={[prefix+'gmail']:true,[prefix+'drive']:true,[prefix+'unknown']:true};
 let r=await importHarness(backup([]),undefined,{pins:start}).run();
 assert.equal(r.writes.length,1);assert.deepEqual(pins.read(r.data),['gmail','drive']);assert.equal(r.data[prefix+'unknown'],true);
 assert.deepEqual(r.data[pins.recoveryKey].ids,['gmail','drive']);assert.equal(Object.hasOwn(r.data.J,'expectedGooglePins'),false);
 assert.ok(pins.keys.every(k=>!Object.hasOwn(r.writes[0],k)));
 r=await importHarness({...backup([]),googleAppsPinned:['calendar']},undefined,{pins:start}).run();
 assert.equal(r.writes.length,1);assert.equal(r.reloads,1);assert.deepEqual(pins.read(r.data),['calendar']);assert.deepEqual(r.data.J.expectedGooglePins,['calendar']);assert.deepEqual(r.data[pins.recoveryKey].ids,['gmail','drive']);assert.equal(r.data[prefix+'unknown'],true);
 assert.ok(pins.keys.every(k=>Object.hasOwn(r.writes[0],k)));
 r=await importHarness({...backup([]),googleAppsPinned:[]},undefined,{pins:start}).run();
 assert.deepEqual(pins.read(r.data),[]);assert.deepEqual(r.data[pins.recoveryKey].ids,['gmail','drive']);assert.match(r.confirmations[0],/0 項/);
 r=await importHarness({...backup([]),googleAppsPinned:['calendar']},undefined,{pins:start,consent:false}).run();assert.equal(r.writes.length,0);assert.deepEqual(pins.read(r.data),['gmail','drive']);
 r=await importHarness({...backup([]),googleAppsPinned:['unknown']},undefined,{pins:start}).run();assert.equal(r.writes.length,0);assert.equal(r.confirmations.length,0);
});
test('real restore verifier rejects pin mismatch without silently accepting workspace-only match',async()=>{
 const input={...backup([]),googleAppsPinned:['gmail']},target=B.mergeSettings(base(),input),data={workspaceV2:target,...B.googlePins.updates(['drive'])};
 const verify=new Function('chrome','WorkspaceBackup59',block('async function verifyPersistentRestore261(', "\n$('#importConfig').onchange")+';return verifyPersistentRestore261')({storage:{local:{get:async()=>data}}},B);
 await assert.rejects(verify(input,target),/Google 置頂/);
 Object.assign(data,B.googlePins.updates(['gmail']));await verify(input,target);
});

test('recovery export includes only a pin snapshot linked to the prior workspace',async()=>{
 const state=base(),key='workspaceV2BeforeImport261',pinKey=B.googlePins.recoveryKey;
 const data={[key]:state,[pinKey]:{settingsHash:'matching',ids:['gmail']}};
 const chrome={storage:{local:{get:async()=>cp(data)}}};
 const read=new Function('chrome','WorkspaceBackup59','clone','fingerprintHash68',block('const PRE_IMPORT_BACKUP70=', 'async function refreshRecoveryExport70(')+';return preImportBackup70;')(chrome,B,cp,async()=> 'matching');
 assert.deepEqual((await read()).googleAppsPinned,['gmail']);
 data[pinKey].settingsHash='old snapshot';assert.equal(Object.hasOwn(await read(),'googleAppsPinned'),false);
 data[pinKey]={settingsHash:'matching',ids:['not-a-service']};await assert.rejects(read(),/Google 置頂/);
});
test('startup journal also verifies recorded pins and does not overwrite mismatching state',async()=>{
 const target=B.mergeSettings(base(),backup([])),updates=[],diag=[],locks=fakeLocks(),guarded={...S,exclusive:fn=>S.exclusive(fn,locks)};
 const journal={version:3,phase:'pending',expectedActive:target.active,expectedAccent:target.theme.accent,expectedSpaces:target.spaces.length,expectedGooglePins:['gmail']};
 const data={workspaceV2:target,J:journal,...B.googlePins.updates(['drive'])};
 const chrome={storage:{local:{get:async()=>cp(data),set:async v=>updates.push(v)}}};
 const api=new Function('navigator','WorkspaceStorage68','WorkspaceBackup59','crypto','TextEncoder','chrome','RESTORE_JOURNAL261','state','recordRestoreDiagnostic261',block('async function fingerprintHash68(', '// Actual extension:')+';return {verifyRestoreAtStartup261,fingerprintHash68};')({locks},guarded,B,webcrypto,TextEncoder,chrome,'J',target,async(...a)=>diag.push(a));
 journal.expectedHash=await api.fingerprintHash68(target);await api.verifyRestoreAtStartup261();
 assert.equal(diag[0][0],'failed');assert.equal(updates[0].J.phase,'failed');assert.ok(updates.every(v=>!Object.hasOwn(v,'workspaceV2')&&B.googlePins.keys.every(k=>!Object.hasOwn(v,k))));
 Object.assign(data,B.googlePins.updates(['gmail']));await api.verifyRestoreAtStartup261();assert.equal(diag[1][0],'verified');
});

function bookmarkPagingFixture(){
 const state={active:'work',selection:'all',cardMode:'compact',favorites:{},aliases:{}};
 const folders=[{id:'a',title:'A',path:'A',parentId:'root'},{id:'b',title:'B',path:'B',parentId:'root'}];
 const items=folders.flatMap(f=>Array.from({length:360},(_,index)=>({id:f.id+index,folderId:f.id,title:(index<240?'Alpha':'Beta')+' '+String(index).padStart(3,'0'),url:'https://example.invalid/'+f.id+index,path:f.path,index,dateAdded:index})));
 function node(){return {dataset:{},children:[],append(...children){this.children.push(...children)},replaceChildren(){this.children=[]}}}
 const els=Object.fromEntries(['#cards','#sort','#folderHeading','#folderBreadcrumb','#summary'].map(k=>[k,node()]));
 els['#sort'].value='default';
 const $=k=>els[k];
 const makeButton=(label,fn,cls)=>({...node(),textContent:label,onclick:fn,className:cls});
 const makeCard=item=>({...node(),item});
 const api=new Function('$','state','items','folders','document','folderDesc','selectedFolderInfo','bookmarkBarRoot','makeCard','wireReorder','makeButton',
  "let bookQ='';"+block('function bookmarkGroupFolder(', 'let pressVisualTimer=')+";return {renderAll,query(q){bookQ=q}}")(
  $,state,items,folders,{createElement:node},id=>new Set([id]),()=>({title:state.selection,path:[state.selection]}),()=> 'root',makeCard,()=>{},makeButton);
 const cards=()=>els['#cards'].children.filter(n=>n.item);
 const more=()=>els['#cards'].children.find(n=>n.className==='loadMoreBookmarks');
 return {state,els,api,cards,more};
}
test('large bookmark lists reset pagination on folder, query, order or workspace changes only',()=>{
 const h=bookmarkPagingFixture(),{api,state,els,cards,more}=h;
 api.renderAll();assert.equal(cards().length,120);
 more().onclick();assert.equal(cards().length,240);
 api.renderAll();assert.equal(cards().length,240,'same result set retains load more');
 state.selection='f:b';api.renderAll();assert.equal(cards().length,120);assert.ok(cards().every(x=>x.item.folderId==='b'));
 more().onclick();assert.equal(cards().length,240);
 api.query('alpha');api.renderAll();assert.equal(cards().length,120);assert.ok(cards().every(x=>x.item.title.startsWith('Alpha')));
 more().onclick();assert.equal(cards().length,240);assert.equal(more(),undefined);
 api.query('ALPHA');api.renderAll();assert.equal(cards().length,240,'case-only change has same scope');
 api.query('no match');api.renderAll();assert.equal(cards().length,0);
 api.query('');api.renderAll();assert.equal(cards().length,120);
 more().onclick();els['#sort'].value='recent';api.renderAll();assert.equal(cards().length,120);assert.equal(cards()[0].item.index,359);
 more().onclick();state.active='home';api.renderAll();assert.equal(cards().length,120);
});
test('bookmark filtering does not recreate unrelated shortcut DOM',()=>{
 const handler=code.match(/\$\('#bookmarkSearch'\)\.oninput=(.*?);\$\('#sort'\)/)?.[1];
 assert.ok(handler);
 const calls=[];const h=new Function('renderAll','renderQuick',"let bookQ='';const handle="+handler+";return value=>{handle({target:{value}});return bookQ}")(()=>calls.push('all'),()=>calls.push('quick'));
 assert.equal(h('Alpha'),'Alpha');assert.deepEqual(calls,['all']);
});
