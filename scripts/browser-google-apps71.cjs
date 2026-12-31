'use strict';
// Exercise the real extension in an isolated Chromium profile; no personal profile, accounts or website requests.
const {spawn}=require('node:child_process');
const {mkdtempSync,rmSync,realpathSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {resolve,join}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const phase=process.env.WORKSPACE_UPGRADE_PHASE||'';
const ext=realpathSync(resolve(process.env.WORKSPACE_UPGRADE_EXTENSION||'extension'));
const id=createHash('sha256').update(ext).digest('hex').slice(0,32).replace(/./g,c=>String.fromCharCode(97+parseInt(c,16)));
const url='chrome-extension://'+id+'/newtab.html';
const profile=process.env.WORKSPACE_UPGRADE_PROFILE||mkdtempSync(join(tmpdir(),'workspace-grid71-'));
if(phase&&!process.env.WORKSPACE_UPGRADE_PROFILE)throw Error('Upgrade requires explicitly isolated test profile');
const browser=spawn(process.env.CHROME_BIN||'chromium',['--headless','--no-sandbox','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND','--disable-extensions-except='+ext,'--load-extension='+ext,'--user-data-dir='+profile,'--remote-debugging-pipe','about:blank'],{stdio:['ignore','ignore','pipe','pipe','pipe']});
let seq=0,buffer='',stderr='';const pending=new Map();
browser.stderr.on('data',b=>{stderr=(stderr+b).slice(-3000)});
browser.stdio[4].setEncoding('utf8');
browser.stdio[4].on('data',chunk=>{
 buffer+=chunk.toString();let end;
 while((end=buffer.indexOf('\0'))!==-1){
  const raw=buffer.slice(0,end);buffer=buffer.slice(end+1);
  if(!raw)continue;const msg=JSON.parse(raw),p=pending.get(msg.id);
  if(!p)continue;pending.delete(msg.id);clearTimeout(p.timer);if(msg.error)p.reject(Error(JSON.stringify(msg.error)));else p.resolve(msg.result);
 }
});
browser.on('error',e=>{console.error('Chromium startup failed:',e.message)});
browser.on('exit',code=>{for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('Chromium exited: '+code+' '+stderr))}pending.clear()});
function command(method,params={},sessionId){
 return new Promise((resolve,reject)=>{
  const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method+' '+stderr))},15000);
  pending.set(id,{resolve,reject,timer});browser.stdio[3].write(JSON.stringify({id,method,params,...sessionId&&{sessionId}})+'\0');
 });
}
async function page(){
 const {targetId}=await command('Target.createTarget',{url:'about:blank'});
 const {sessionId}=await command('Target.attachToTarget',{targetId,flatten:true});
 const cmd=(method,params)=>command(method,params,sessionId);
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');await cmd('Network.setBlockedURLs',{urls:['http://*','https://*']});
 const run=async expression=>{
  const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
  return r.result.value;
 };
 const until=async expression=>{
  const end=Date.now()+15000;let last;
  while(Date.now()<end){try{if(await run(expression))return}catch(e){last=e}await new Promise(r=>setTimeout(r,80))}
  // Keep failures actionable without logging storage values or reducing assertion coverage.
  let details;
  try{details=await run('JSON.stringify({readyState:document.readyState,guideOpen:window.__workspaceGuideDiagnostic?.isTourOpen(),tourSeen:window.__workspaceGuideDiagnostic?.getState().tourSeen,panelHidden:document.querySelector("#googleAppsPanel")?.hidden,buttonExpanded:document.querySelector("#googleAppsButton")?.getAttribute("aria-expanded"),pins:document.querySelectorAll(".googleAppPin:not(:disabled)").length})')}catch{}
  throw Error('Condition timed out: '+expression+' '+(last?.message||'')+' '+(details||''));
 };
 const viewport=(width,height)=>cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 const click=async selector=>{
  await cmd('Page.bringToFront');
  const q=JSON.stringify(selector);
  await until('!!document.querySelector('+q+')');
  const r=await run('(()=>{const e=document.querySelector('+q+');e.scrollIntoView({block:"nearest"});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,hit:e.contains(document.elementFromPoint(x,y))}})()');
  assert.ok(r.hit,'Pointer blocked: '+selector+' '+JSON.stringify(r));
  await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount:1});
  await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount:1});
 };
 const prepareLauncher=async()=>{
  // First-use guidance starts asynchronously, including on the old .71 build.
  // Wait for its actual decision, then dismiss it using the visible control.
  // Merely waiting for pin storage allows the delayed overlay to intercept clicks.
  await until('document.readyState==="complete" && !!window.__workspaceGuideDiagnostic && (window.__workspaceGuideDiagnostic.getState().tourSeen || window.__workspaceGuideDiagnostic.isTourOpen())');
  const guide='window.__workspaceGuideDiagnostic';
  if(phase==='check'){
   assert.equal(await run(guide+'.getState().tourSeen'),true,'Upgrade did not retain completed onboarding');
   assert.equal(await run(guide+'.isTourOpen()'),false,'Upgrade unexpectedly reopened onboarding');
  }else if(await run(guide+'.isTourOpen()')){
   await click('#guideSkipAll');
   console.log('First-use onboarding dismissed via its visible control');
  }
  await until('(async()=>'+guide+'.getState().tourSeen && !'+guide+'.isTourOpen() && (await chrome.storage.local.get("workspaceGuideV22821")).workspaceGuideV22821?.tourSeen===true)()');
  await until('!!document.querySelector(".googleAppPin:not(:disabled)") && document.querySelector("#googleAppsPanel").hidden && document.querySelector("#googleAppsButton").getAttribute("aria-expanded")==="false"');
 };
 const open=async()=>{
  await prepareLauncher();
  await click('#googleAppsButton');
  await until('!document.querySelector("#googleAppsPanel").hidden && document.querySelector("#googleAppsButton").getAttribute("aria-expanded")==="true" && !!document.querySelector(".googleAppPin:not(:disabled)")');
 };
 const escape=async()=>{await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await until('document.querySelector("#googleAppsPanel").hidden')};
 const search=async value=>run('(()=>{const e=document.querySelector(".googleAppsSearch");e.value='+JSON.stringify(value)+';e.dispatchEvent(new Event("input",{bubbles:true}))})()');
 const navigate=async()=>{await cmd('Page.navigate',{url});await until('!!document.querySelector("#googleAppsButton") && location.protocol==="chrome-extension:"')};
 await viewport(1280,800);await navigate();
 return {run,until,viewport,open,escape,search,click,navigate,cmd};
}
const bounds='(()=>{const p=document.querySelector("#googleAppsPanel").getBoundingClientRect(),g=document.querySelector("#googleAppsGrid"),h=g.querySelector(".googleAppsHeading").getBoundingClientRect(),cell=g.querySelector(".googleAppTile").getBoundingClientRect();return {x:p.x,y:p.y,right:p.right,bottom:p.bottom,w:document.documentElement.clientWidth,h:document.documentElement.clientHeight,cols:getComputedStyle(g).gridTemplateColumns.split(" ").length,heading:h.width,cell:cell.width}})()';
const count='document.querySelectorAll(".googleAppItem").length';
const first='document.querySelector(".googleAppItem").dataset.appKey';
const pin=id=>'[data-app-key="'+id+'"][data-control="pin"]';
const state=id=>'document.querySelector('+JSON.stringify(pin(id))+').getAttribute("aria-pressed")';
async function layout(p,width,height){
 const b=await p.run(bounds);assert.equal(b.cols,3);assert.ok(b.heading>2*b.cell);assert.ok(b.x>=0&&b.y>=0&&b.right<=b.w+.5&&b.bottom<=b.h+.5,JSON.stringify(b));
 console.log('Real Chromium layout passed:',width,height,b);
}
(async()=>{
 const version=await command('Browser.getVersion');console.log(version.product);
 const p=await page();await p.open();assert.equal(await p.run(count),32);
 if(phase==='seed'){
  assert.equal(await p.run('chrome.runtime.getManifest().version'),'2.2.8.71');
  await p.search('gmail');await p.click(pin('gmail'));await p.until(state('gmail')+'==="true"');
  await p.until('(async()=>!!(await chrome.storage.local.get("workspaceV2")).workspaceV2)()');
  const seeded=await p.run('(async()=>{const {workspaceV2:s}=await chrome.storage.local.get("workspaceV2");s.fontSize=21;const b=await chrome.bookmarks.create({title:"Dot synthetic upgrade bookmark",url:"https://example.invalid/dot-upgrade"});await chrome.storage.local.set({workspaceV2:s,dotUpgradeTest:{id:chrome.runtime.id,bookmark:b.id}});return true})()');
  assert.equal(seeded,true);console.log('Real .71 synthetic state and pin saved');return;
 }
 if(phase==='check'){
  assert.equal(await p.run('chrome.runtime.getManifest().version'),'2.2.8.72');
  assert.equal(await p.run(first),'gmail');assert.equal(await p.run(state('gmail')),'true');
  const retained=await p.run('(async()=>{const {workspaceV2:s,dotUpgradeTest:t}=await chrome.storage.local.get(["workspaceV2","dotUpgradeTest"]);if(!t)return false;const [b]=await chrome.bookmarks.get(t.bookmark);return t.id===chrome.runtime.id&&s.fontSize===21&&b.title==="Dot synthetic upgrade bookmark"&&b.url==="https://example.invalid/dot-upgrade"})()');
  assert.equal(retained,true);console.log('Same-ID .71 to .72 upgrade: native bookmark, workspace font size and Gmail pin retained');
 }

 assert.equal(await p.run('document.title'), '我的書籤工作台 V'+await p.run('chrome.runtime.getManifest().version'));
 assert.equal(await p.run('document.querySelectorAll(".googleAppBadge").length'),32);
 assert.equal(await p.run('document.querySelectorAll("#googleAppsGrid img").length'),0);
 assert.equal(await p.run('new Set([...document.querySelectorAll(".googleAppBadge")].map(e=>e.textContent)).size'),32);
 assert.equal(await p.run('([...document.querySelectorAll(".googleAppBadge")].every(e=>e.getBoundingClientRect().width===44&&getComputedStyle(e).display!=="none"))'),true);
 if(phase==='check'){await layout(p,1280,800);return}
 await layout(p,1280,800);
 for(const [q,n] of [['GMAIL',1],['雲端硬碟',1],['google sheets',1],['no-such-service',0]]){await p.search(q);assert.equal(await p.run(count),n)}
 assert.equal(await p.run('!!document.querySelector(".googleAppsEmpty")'),true);
 await p.search('drive');await p.click(pin('drive'));await p.until(state('drive')+'==="true"');
 await p.search('');assert.equal(await p.run(count),32);assert.equal(await p.run(first),'drive');
 const q=await page();await q.open();assert.equal(await q.run(first),'drive');
 await q.search('gmail');await q.click(pin('gmail'));await q.until(state('gmail')+'==="true"');
 await p.until(first+'==="gmail"');assert.equal(await p.run(count),32);
 await p.cmd('Page.reload');await p.until('!!document.querySelector("#googleAppsButton")&&document.querySelector("#googleAppsPanel").hidden');await p.open();
 assert.equal(await p.run(first),'gmail');assert.equal(await p.run('document.querySelectorAll(".googleAppItem")[1].dataset.appKey'),'drive');
 await p.click(pin('drive'));await p.until(state('drive')+'==="false"');await q.search('drive');await q.until(state('drive')+'==="false"');
 console.log('Search, pins, reload and cross-tab state passed');
 await p.escape();assert.equal(await p.run('document.activeElement.id'),'googleAppsButton');
 for(const [width,height] of [[768,500],[360,640],[320,320]]){await p.viewport(width,height);await p.open();await layout(p,width,height);await p.escape()}
 // Smoke-test the actual new-tab UI after closing the launcher. A fetch spy uses no external service.
 await p.run('(()=>{const original=window.fetch;window.__iconifyRequestsTest=0;window.fetch=(url,...args)=>{if(String(url).startsWith("https://api.iconify.design/")){window.__iconifyRequestsTest++;return Promise.reject(new Error("offline test"));}return original(url,...args)}})()');
 await p.run('document.querySelector("#settingsBtn").click()');
 await p.until('document.querySelector("#settings").open');
 assert.equal(await p.run('window.__iconifyRequestsTest'),0,'Settings must not preload hidden Iconify choices');
 await p.run(`document.querySelector('[data-settings-tab="workspace"]').click();document.querySelector("#openWorkspaceIconLibrary").click()`);
 await p.until('document.querySelector("#sharedIconDialog").open');
 assert.equal(await p.run('window.__iconifyRequestsTest'),12,'Explicit icon picker still loads its built-in choices');
 await p.run('document.querySelector("#sharedIconClose").click();document.querySelector("#settings").close()');
 await p.run('(()=>{const e=document.querySelector("#webSearch");e.value="日常";e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))})()');
 await new Promise(r=>setTimeout(r,350));assert.equal(await p.run('document.querySelector("#smartSuggestions").hidden'),true,'Escape must cancel pending suggestions');
 await p.run('document.querySelector("#webSearch").dispatchEvent(new Event("input",{bubbles:true}))');
 await p.until('!document.querySelector("#smartSuggestions").hidden && document.querySelector("#smartSuggestions").textContent.includes("日常工作")');
 await p.run('document.querySelector("#webSearch").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');
 assert.equal(await p.run('document.querySelector("#smartSuggestions").hidden'),true);
 console.log('Version, explicit Iconify loading and search dismissal passed');
 // Exercise the actual export/import UI in the disposable profile. Capture the downloaded
 // Blob locally; no external request. Confirm only these synthetic test imports.
 await p.viewport(1280,800);
 const exported=async selector=>{
  await p.run(`(()=>{window.__dotExportBlob=null;const original=URL.createObjectURL;URL.createObjectURL=blob=>{window.__dotExportBlob=blob;URL.createObjectURL=original;return original.call(URL,blob)};document.querySelector("#settingsBtn").click();document.querySelector('[data-settings-tab="data"]').click()})()`);
  await p.until('!document.querySelector('+JSON.stringify(selector)+').disabled');
  await p.run('document.querySelector('+JSON.stringify(selector)+').click()');
  await p.until('!!window.__dotExportBlob');
  return p.run('window.__dotExportBlob.text().then(JSON.parse)');
 };
 const originalBackup=await exported('#exportConfig');
 assert.deepEqual(originalBackup.googleAppsPinned,['gmail']);
 const native=await p.run('chrome.bookmarks.create({title:"Synthetic pin backup test",url:"https://example.invalid/pin-backup"})');
 const importBackup=async backup=>{
  await p.run(`(()=>{window.confirm=()=>true;window.__dotImportMarker=true;const e=document.querySelector("#importConfig"),d=new DataTransfer();d.items.add(new File([`+JSON.stringify(JSON.stringify(backup))+`],"synthetic.json",{type:"application/json"}));e.files=d.files;e.dispatchEvent(new Event("change",{bubbles:true}))})()`);
  await p.until('(async()=>!window.__dotImportMarker&&(await chrome.storage.local.get("workspaceV2RestoreJournal261")).workspaceV2RestoreJournal261?.phase==="verified")()');
 };
 await importBackup({...originalBackup,googleAppsPinned:['drive']});
 await q.until(state('drive')+'==="true"');await q.search('gmail');await q.until(state('gmail')+'==="false"');
 const recovery=await exported('#exportRecovery70');assert.deepEqual(recovery.googleAppsPinned,['gmail']);
 const legacy={...originalBackup};delete legacy.googleAppsPinned;
 await importBackup(legacy);await q.search('drive');await q.until(state('drive')+'==="true"');
 await importBackup({...originalBackup,googleAppsPinned:[]});await q.until(state('drive')+'==="false"');
 await importBackup(recovery);await q.search('gmail');await q.until(state('gmail')+'==="true"');
 assert.equal(await p.run('chrome.bookmarks.get('+JSON.stringify(native.id)+').then(rows=>rows[0].url)'),native.url);
 console.log('Real Chromium JSON export, pin restoration, cross-tab sync, legacy preservation, empty list and recovery export passed');

 // Native synthetic bookmarks exist only in the disposable Chromium profile.
 await p.viewport(1280,800);
 const generated=await p.run(`(async()=>{
  const tree=await chrome.bookmarks.getTree(),root=tree[0].children.find(x=>x.id==='1')||tree[0].children.find(x=>!x.url);
  const ids=[];
  for(const name of ['Dot paging A','Dot paging B']){
   const folder=await chrome.bookmarks.create({parentId:root.id,title:name});ids.push(folder.id);
   for(let offset=0;offset<240;offset+=40){
    await Promise.all(Array.from({length:40},(_,i)=>chrome.bookmarks.create({parentId:folder.id,title:'Alpha '+String(offset+i).padStart(3,'0'),url:'https://example.invalid/'+folder.id+'/'+(offset+i)})));
   }
  }
  return ids;
 })()`);
 for(const id of generated)await p.until('document.querySelector('+JSON.stringify('#navigation [data-folder-id="'+id+'"] .count')+')?.textContent==="240"');
 const find='document.querySelectorAll("#cards .card").length';
 const select=async id=>p.run('document.querySelector('+JSON.stringify('#navigation [data-folder-id="'+id+'"] .navitem')+').click()');
 const more=async()=>p.run('document.querySelector("#cards .loadMoreBookmarks").click()');
 const filter=async value=>p.run('(()=>{const e=document.querySelector("#bookmarkSearch");e.value='+JSON.stringify(value)+';e.dispatchEvent(new Event("input",{bubbles:true}))})()');
 await select(generated[0]);await p.until(find+'===120');
 await more();await p.until(find+'===240');
 await p.run('document.querySelector("#sort").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.equal(await p.run(find),240,'same result set retains load more');
 await select(generated[1]);await p.until(find+'===120');
 await more();await p.until(find+'===240');
 await p.run('window.__quickDOMBeforePaging=document.querySelector("#quickCards").firstElementChild');
 await filter('Alpha');await p.until(find+'===120');
 assert.equal(await p.run('window.__quickDOMBeforePaging===document.querySelector("#quickCards").firstElementChild'),true,'filter does not recreate shortcuts');
 await more();await p.until(find+'===240');
 await p.run('(()=>{const e=document.querySelector("#sort");e.value="recent";e.dispatchEvent(new Event("change",{bubbles:true}))})()');
 await p.until(find+'===120');
 console.log('480 native synthetic bookmarks: paging reset/retention and unchanged quick DOM passed');
 console.log('Real Chromium nine-grid acceptance passed');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
 try{await command('Browser.close')}catch{}
 if(browser.exitCode===null)await Promise.race([new Promise(r=>browser.once('exit',r)),new Promise(r=>setTimeout(r,3000))]);
 if(browser.exitCode===null)browser.kill();
 // Chromium may still be closing, so let it settle before removing only our own test profile.
 await new Promise(r=>setTimeout(r,500));if(!phase)try{rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch{}
});
