'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('extension/google-apps44.js','utf8');
const allApps=JSON.parse(source.match(/const apps=(\[.*?\]);/s)[1]);
const prefix='googleAppsPinned71:';
require('../extension/backup-restore60.js');
const Pins=global.WorkspaceBackup59.googlePins;
function sharedStore(initial={}){
 const values={...initial},listeners=[];let queue=Promise.resolve();
 const exclusive=fn=>{const result=queue.catch(()=>{}).then(fn);queue=result;return result};
 function emit(changes){for(const fn of listeners)fn(changes,'local')}
 return {values,listeners,exclusive,chrome:{storage:{local:{
  get:async keys=>Object.fromEntries(keys.filter(k=>Object.hasOwn(values,k)).map(k=>[k,values[k]])),
  set:async record=>{const changes={};for(const [k,v] of Object.entries(record)){changes[k]={oldValue:values[k],newValue:v};values[k]=v}emit(changes)},
  remove:async key=>{const old=values[key];delete values[key];emit({[key]:{oldValue:old}})}
 },onChanged:{addListener:fn=>listeners.push(fn)}}}};
}
function launcher(store){
 let doc;
 class El{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.attrs={};this.handlers={};this.value='';this.hidden=false;this.scrollTop=0;this.offsetHeight=480}
  get offsetWidth(){return parseFloat(this.style.width)||344}
  addEventListener(type,fn){(this.handlers[type]??=[]).push(fn)}
  fire(type,props={}){for(const fn of this.handlers[type]||[])fn({target:this,stopPropagation(){},preventDefault(){},...props})}
  append(...children){for(const child of children){child.parentElement=this;this.children.push(child)}}
  prepend(...children){for(const child of children)child.parentElement=this;this.children.unshift(...children)}
  replaceChildren(){this.children=[]}
  setAttribute(key,value){this.attrs[key]=value}
  contains(child){return this===child||this.children.some(e=>e.contains(child))}
  querySelector(sel){return walk(this).find(e=>sel===('[data-app-key="'+e.dataset.appKey+'"][data-control="'+e.dataset.control+'"]'))||null}
  focus(){doc.activeElement=this}
  getBoundingClientRect(){return {top:40,bottom:80,right:1000}}
 }
 const wrap=new El('div'),button=new El('button'),panel=new El('section'),scroll=new El('div'),grid=new El('div');
 panel.hidden=true;wrap.append(button,panel);panel.append(scroll);scroll.append(grid);
 const byId={googleAppsWrap:wrap,googleAppsButton:button,googleAppsPanel:panel,googleAppsGrid:grid};
 doc=new El('document');doc.activeElement=button;doc.documentElement={clientWidth:1100,clientHeight:800};doc.createElement=tag=>new El(tag);doc.querySelector=sel=>byId[sel.slice(1)];
 const window=new El('window');window.workspaceI18n={getLocale:()=> 'zh-TW'};
 vm.runInNewContext(source,{document:doc,window,chrome:store.chrome,WorkspaceStorage68:{exclusive:store.exclusive},console:{warn(){}}});
 const search=panel.children[0],status=panel.children[1];
 return {grid,search,status,button,panel,doc,window,lookup:(app,control)=>walk(grid).find(e=>e.dataset.appKey===app&&e.dataset.control===control),tiles:()=>walk(grid).filter(e=>e.dataset.control==='link').map(e=>e.dataset.appKey),headings:()=>grid.children.filter(e=>e.tagName==='h3').map(e=>e.textContent)};
}
function walk(root){return root.children.flatMap(e=>[e,...walk(e)])}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('launcher keeps all 32 services exactly once and distinguishes both headings',async()=>{
 const l=launcher(sharedStore());await tick();assert.equal(l.tiles().length,32);assert.deepEqual(l.tiles(),allApps.map(a=>a[3]));assert.deepEqual(l.headings(),['常用 Google 應用','更多 Google 應用']);
 const mail=l.lookup('gmail','link');assert.equal(mail.href,'https://mail.google.com/');assert.equal(mail.target,'_blank');assert.equal(mail.rel,'noopener noreferrer');
});
test('search is local, case-insensitive, supports Chinese and multiple words, handles no result',async()=>{
 const l=launcher(sharedStore());await tick();l.button.fire('click');
 for(const [q,expected] of [['GMAIL',['gmail']],['雲端硬碟',['drive']],['google sheets',['sheets']],['not-a-real-service',[]]]){l.search.value=q;l.search.fire('input');assert.deepEqual(l.tiles(),expected)}
 assert.equal(l.grid.children[0].textContent,'找不到相符的服務');
 l.search.value='';l.search.fire('input');assert.equal(l.tiles().length,32);
});
test('pins persist across reload, never duplicate tiles, and independent tabs synchronize',async()=>{
 const store=sharedStore(),a=launcher(store),b=launcher(store);await tick();
 a.lookup('gmail','pin').fire('click');await tick();assert.equal(store.values[prefix+'gmail'],true);assert.equal(a.tiles()[0],'gmail');assert.equal(b.tiles()[0],'gmail');assert.equal(a.tiles().length,32);assert.equal(a.lookup('gmail','pin').attrs['aria-pressed'],'true');
 b.lookup('drive','pin').fire('click');await tick();assert.equal(store.values[prefix+'drive'],true);assert.equal(a.tiles()[1],'drive');
 const c=launcher(store);await tick();assert.deepEqual(c.tiles().slice(0,2),['gmail','drive']);
 c.lookup('gmail','pin').fire('click');await tick();assert.equal(Object.hasOwn(store.values,prefix+'gmail'),false);assert.equal(a.tiles()[0],'drive');assert.equal(c.tiles().length,32);
 assert.deepEqual(Object.keys(store.values),[prefix+'drive']);
});
test('rejected storage write leaves original pin state and shows error',async()=>{
 const store=sharedStore();store.chrome.storage.local.set=async()=>{throw Error('quota')};const l=launcher(store);await tick();l.lookup('gmail','pin').fire('click');await tick();assert.equal(l.lookup('gmail','pin').attrs['aria-pressed'],'false');assert.equal(l.status.hidden,false);assert.equal(l.tiles().length,32);
});
test('opening focuses search; Escape and link activation close without changing pins',async()=>{
 const l=launcher(sharedStore());await tick();l.button.fire('click');assert.equal(l.panel.hidden,false);assert.equal(l.doc.activeElement,l.search);l.doc.fire('keydown',{key:'Escape'});assert.equal(l.panel.hidden,true);assert.equal(l.doc.activeElement,l.button);
 l.button.fire('click');l.lookup('gmail','link').fire('click');assert.equal(l.panel.hidden,true);
});

test('panel stays within the scrollbar-excluded viewport and recovers after resize',async()=>{
 const l=launcher(sharedStore());await tick();l.button.fire('click');
 for(const [viewport,clientWidth] of [[360,345],[320,305],[1100,1085]]){
  l.doc.documentElement.clientWidth=clientWidth;
  l.window.fire('resize');
  const left=parseFloat(l.panel.style.left),width=parseFloat(l.panel.style.width);
  assert.equal(width,Math.min(344,clientWidth-16),viewport+'px viewport');
  assert.ok(left>=8&&left+width<=clientWidth-8);
 }
});

test('all 32 destinations render unique, visible unbranded text badges with no image requests',async()=>{
 const l=launcher(sharedStore());await tick();l.button.fire('click');
 const nodes=walk(l.grid), badges=nodes.filter(e=>e.className==='googleAppBadge');
 assert.equal(badges.length,32);assert.equal(new Set(badges.map(e=>e.textContent)).size,32);
 assert.ok(badges.every(e=>!e.hidden&&e.attrs['aria-hidden']==='true'&&/^[A-Z]{2}$/.test(e.textContent)));
 assert.equal(nodes.filter(e=>e.tagName==='img').length,0);
 for(const [, ,url,key] of allApps)assert.equal(l.lookup(key,'link').href,url);
});

test('fixed pin IDs match the real launcher and import syncs all tabs without touching other keys',async()=>{
 assert.deepEqual(Pins.keys,allApps.map(a=>prefix+a[3]));
 const store=sharedStore({[prefix+'gmail']:true,[prefix+'unrecognized']:true,workspaceV2:{theme:'keep'}}),a=launcher(store),b=launcher(store);await tick();
 await store.exclusive(()=>store.chrome.storage.local.set(Pins.updates(['drive'])));
 assert.equal(a.tiles()[0],'drive');assert.equal(b.tiles()[0],'drive');
 assert.equal(a.lookup('gmail','pin').attrs['aria-pressed'],'false');assert.deepEqual(store.values.workspaceV2,{theme:'keep'});assert.equal(store.values[prefix+'unrecognized'],true);
});
test('pin edits wait for an atomic restore and pending verification blocks writes',async()=>{
 const store=sharedStore(),a=launcher(store);await tick();
 let release;const hold=store.exclusive(async()=>{await new Promise(resolve=>{release=resolve});await store.chrome.storage.local.set({...Pins.updates(['drive']),workspaceV2RestoreJournal261:{phase:'pending'}})});
 await tick();a.lookup('gmail','pin').fire('click');await tick();assert.equal(store.values[prefix+'gmail'],undefined);
 release();await hold;await tick();
 assert.equal(store.values[prefix+'gmail'],false);assert.equal(a.lookup('gmail','pin').attrs['aria-pressed'],'false');assert.equal(a.status.hidden,false);
 await store.chrome.storage.local.set({workspaceV2RestoreJournal261:{phase:'verified'}});
 a.lookup('gmail','pin').fire('click');await tick();assert.equal(store.values[prefix+'gmail'],true);
});
