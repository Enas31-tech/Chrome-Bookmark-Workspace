(()=>{'use strict';
const $=(sel)=>document.querySelector(sel);
const ROOT_KEY='workspaceGuideV22821'; // Separate from workspaceV2: never changes user settings.
const initial={tourSeen:false,contexts:{shortcut:false,edit:false,workspace:false,palette:false}};
const ctx={
 shortcut:{title:'建立第一個常用捷徑',body:'新增的捷徑會顯示在首頁常用網站區，之後也能重新編輯。',select:'.shortcutAdd'},
 edit:{title:'編輯 Chrome 書籤',body:'修改名稱或網址後，變更會同步至 Chrome 原生書籤。',select:'#cards .card'},
 workspace:{title:'切換工作空間',body:'不同工作空間可有獨立的常用網站與顯示名稱。',select:'#workspaceSwitch'},
 palette:{title:'儲存自訂配色',body:'已儲存的配色可直接點擊套用，也能懸停重新命名或覆蓋。',select:'#savedPaletteSlots'}
};
const steps=[
 {select:'header h1',title:'認識工作台',body:'在這裡快速管理工作、設計與日常使用的網站。'},
 {select:'#navigation',title:'瀏覽 Chrome 書籤',body:'左側保留原生 Chrome 書籤分類，可以展開多層資料夾。'},
 {select:'.shortcutAdd',title:'新增常用捷徑',body:'使用圓形加號新增常用網站，建立你的快速入口。'},
 {select:'#workspaceSwitch',title:'切換工作空間',body:'透過 Dock 快速切換不同的工作空間。'},
 {select:'#cards .card',title:'管理書籤卡片',body:'將滑鼠移至卡片可使用編輯操作，長按可進入卡片編輯模式。'},
 {select:'#googleAppsButton',title:'Google 九宮格',body:'點擊九宮格可快速開啟 Google 常用服務。'},
 {select:'#settingsBtn',title:'個人化設定',body:'從設定調整色彩、字體、版面及工作空間。'}
];
let data=structuredClone(initial),persist=Promise.resolve(),tour=false,step=0,ctxKey=null,ctxReplay=false,ctxTarget=null,originalScroll=0,originalSide=0,restoreFocus=null,frame=0,closedSettingsForGuide=false;
const guideRoot=$('#guideRoot'),bubble=$('#guideBubble'),focus=$('#guideFocus'),context=$('#guideContext');
async function load(){try{const raw=(await chrome.storage.local.get(ROOT_KEY))[ROOT_KEY];if(raw&&typeof raw==='object'){data={tourSeen:raw.tourSeen===true,contexts:{...initial.contexts,...(raw.contexts||{})}}}}catch(err){console.warn('導覽設定無法讀取',err)}updateStatus()}
function save(){const frozen=structuredClone(data);persist=persist.catch(()=>{}).then(()=>chrome.storage.local.set({[ROOT_KEY]:frozen})).catch(e=>console.warn('導覽狀態儲存失敗',e));return persist}
function updateStatus(){const el=$('#guideStatus');if(el)el.textContent='首次導覽：'+(data.tourSeen?'已完成／略過':'尚未完成')+'　情境提示：'+Object.values(data.contexts).filter(Boolean).length+'/4 已讀'}
function findTarget(selector){const el=$(selector);return el&&el.isConnected&&el.getClientRects().length?el:null}
function rect(el){const b=el.getBoundingClientRect(),x=Math.max(8,Math.min(innerWidth-8,b.left)),y=Math.max(8,Math.min(innerHeight-8,b.top)),right=Math.max(x,Math.min(innerWidth-8,b.right)),bottom=Math.max(y,Math.min(innerHeight-8,b.bottom));return {x,y,w:Math.max(1,right-x),h:Math.max(1,bottom-y)}}
function position(b,target){const box=rect(target),W=b.offsetWidth||355,H=b.offsetHeight||230,spaceBelow=innerHeight-(box.y+box.h),spaceAbove=box.y;
 let top=spaceBelow>H+18?box.y+box.h+15:spaceAbove>H+18?box.y-H-15:Math.max(10,(innerHeight-H)/2);
 let left=Math.max(12,Math.min(innerWidth-W-12,box.x+Math.min(box.w/2,120)-W/2));
 b.style.left=Math.round(left)+'px';b.style.top=Math.round(Math.min(innerHeight-H-10,Math.max(10,top)))+'px';}
function clearShades(){for(const p of document.querySelectorAll('.guideShade')){p.style.width='0';p.style.height='0'}}
function redrawTour(){if(!tour)return;const target=findTarget(steps[step].select);if(!target){if(step<steps.length-1){step++;showStep()}else finishTour();return}const b=rect(target),gap=7,L=Math.max(0,b.x-gap),T=Math.max(0,b.y-gap),R=Math.min(innerWidth,b.x+b.w+gap),B=Math.min(innerHeight,b.y+b.h+gap);
 Object.entries({top:[0,0,innerWidth,T],left:[0,T,L,B-T],right:[R,T,innerWidth-R,B-T],bottom:[0,B,innerWidth,innerHeight-B]}).forEach(([k,v])=>{const p=$(`[data-guide-shade="${k}"]`);p.style.left=v[0]+'px';p.style.top=v[1]+'px';p.style.width=Math.max(0,v[2])+'px';p.style.height=Math.max(0,v[3])+'px'});
 Object.assign(focus.style,{left:L+'px',top:T+'px',width:(R-L)+'px',height:(B-T)+'px'});position(bubble,target)}
function showStep(){const s=steps[step],target=findTarget(s.select);$('#guideTitle').textContent=s.title;$('#guideDescription').textContent=s.body;$('#guideStepCount').textContent=(step+1)+' / '+steps.length;$('#guidePrevious').disabled=step===0;$('#guideNext').textContent=step===steps.length-1?'完成導覽':'下一步';const bars=$('#guideProgress');bars.replaceChildren();steps.forEach((_,i)=>{const x=document.createElement('i');if(i<=step)x.className='active';bars.append(x)});if(target){target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});}requestAnimationFrame(redrawTour)}
function hideCtx(){context.hidden=true;ctxKey=null;ctxTarget=null;ctxReplay=false}
function startTour(index=0){if(tour)finishTour(false);hideCtx();if($('#settings').open){$('#settings').close();closedSettingsForGuide=true}originalScroll=scrollY;originalSide=$('.sidebar')?.scrollTop||0;restoreFocus=document.activeElement;step=index;tour=true;guideRoot.hidden=false;document.body.dataset.guideTour='1';showStep();bubble.focus({preventScroll:true})}
function finishTour(mark=true){if(!tour)return;tour=false;guideRoot.hidden=true;document.body.removeAttribute('data-guide-tour');clearShades();window.scrollTo({top:originalScroll,behavior:'instant'});if($('.sidebar'))$('.sidebar').scrollTop=originalSide;if(mark){data.tourSeen=true;void save()}updateStatus();closedSettingsForGuide=false;restoreFocus?.focus?.({preventScroll:true})}
function showCtx(key,replay=false){if(tour||ctxKey||!ctx[key]||!replay&&data.contexts[key])return;const target=findTarget(ctx[key].select);if(!target)return;ctxKey=key;ctxReplay=replay;ctxTarget=target;$('#guideContextMeta').textContent=replay?'重新觀看情境提示':'首次操作提示';$('#guideContextTitle').textContent=ctx[key].title;$('#guideContextText').textContent=ctx[key].body;$('#guideLater').textContent=replay?'關閉':'稍後再說';$('#guideAcknowledge').textContent=replay?'完成重看':'知道了';context.hidden=false;position(context,target)}
function closeCtx(mark){if(!ctxKey)return;const old=ctxKey,willMark=mark&&!ctxReplay;hideCtx();if(willMark){data.contexts[old]=true;void save()}updateStatus()}
function geometry(){if(tour)redrawTour();else if(ctxKey&&ctxTarget?.isConnected)position(context,ctxTarget);else if(ctxKey)hideCtx()}
window.addEventListener('resize',geometry);window.addEventListener('scroll',geometry,true);
window.addEventListener('workspace-guide:action',event=>{const k=event.detail?.type;if(ctx[k]&&!tour){if(k==='palette'&&$('#settings').open){showCtx(k)}else requestAnimationFrame(()=>showCtx(k))}});
$('#guideNext').addEventListener('click',()=>{if(step===steps.length-1)finishTour();else {step++;showStep()}});
$('#guidePrevious').addEventListener('click',()=>{if(step>0){step--;showStep()}});
$('#guideSkip').addEventListener('click',()=>finishTour());
$('#guideAcknowledge').addEventListener('click',()=>closeCtx(true));$('#guideLater').addEventListener('click',()=>closeCtx(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(tour){e.preventDefault();finishTour()}else if(ctxKey){e.preventDefault();closeCtx(false)}}},true);
$('#guideReplay').addEventListener('click',()=>startTour());$('#guideResetTour').addEventListener('click',()=>{data.tourSeen=false;void save();updateStatus()});
$('#guideResetContexts').addEventListener('click',()=>{data.contexts={...initial.contexts};hideCtx();void save();updateStatus()});
document.querySelectorAll('[data-guide-replay]').forEach(btn=>btn.addEventListener('click',()=>{const key=btn.dataset.guideReplay;if(key==='palette')showCtx(key,true);else{$('#settings').close();requestAnimationFrame(()=>showCtx(key,true))}}));
$('#settings').addEventListener('close',()=>{if(ctxKey==='palette')hideCtx()});
// Welcome only after the real application has populated its folder tree and workspaces.
(async()=>{await load();if(!data.tourSeen){let attempts=0;const ready=()=>{if(data.tourSeen)return;if($('#workspaceSwitch')?.children.length && $('header h1')){startTour();return}if(attempts++<35)setTimeout(ready,220)};setTimeout(ready,450)}})();
window.__workspaceGuideDiagnostic={getState:()=>structuredClone(data),isTourOpen:()=>tour,isContextOpen:()=>!!ctxKey,showTour:()=>startTour(),showContext:(key)=>showCtx(key,true),target:()=>tour?steps[step].select:ctxKey?ctx[ctxKey].select:null};
})();