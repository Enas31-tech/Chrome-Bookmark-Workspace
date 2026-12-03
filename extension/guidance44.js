/* V2.2.8.44 full settings-aware guided tour and contextual hint manager */
(()=>{'use strict';
const $=s=>document.querySelector(s);
const ROOT_KEY='workspaceGuideV22821',PREF_KEY='workspaceGuideHintMode44';
const state={tourSeen:false,contexts:{shortcut:false,edit:false,workspace:false,palette:false,search:false,backup:false}};
const contexts={
 shortcut:{title:'新增常用捷徑',text:'可以在這裡新增常用網站，方便下次快速開啟。',selector:'.shortcutAdd'},
 edit:{title:'書籤編輯與排列',text:'編輯書籤內容或長按卡片進入排序模式，按完成儲存、取消放棄。',selector:'#cards .card'},
 workspace:{title:'管理工作空間',text:'點擊圖標即可切換；長按圖標可編輯工作空間。',selector:'#workspaceSwitch'},
 palette:{title:'個人化設定',text:'可在這裡調整主題、圖標和工作台的顯示方式。',selector:'[data-settings-tab="appearance"]'},
 search:{title:'智慧搜尋',text:'輸入關鍵字可找到書籤、工作空間及網路建議。',selector:'#webSearch'},
 backup:{title:'資料備份與匯入',text:'匯入前先備份；合併會保留現有設定，覆蓋則會取代設定。',selector:'#importConfigBtn'}
};
const contextLanguages={
'en':{
 shortcut:['Add a quick site','Save a frequently visited website for quick access.'],
 edit:['Edit bookmarks','Edit bookmarks or hold a card to rearrange. Done saves; Cancel discards.'],
 workspace:['Manage workspaces','Click an icon to switch; press and hold to edit a workspace.'],
 palette:['Personalize','Customize colors, icons and display options here.'],
 search:['Smart search','Search bookmarks, workspaces and online suggestions as you type.'],
 backup:['Back up and import','Back up first. Merge keeps existing settings; Replace overwrites them.']},
'zh-CN':{
 shortcut:['新增常用快捷方式','在这里添加常用网站，方便快速打开。'],edit:['书签编辑与排序','编辑书签，或长按卡片调整顺序；完成保存，取消放弃。'],workspace:['管理工作空间','点击图标切换，长按图标编辑工作空间。'],palette:['个性化设置','在这里调整主题、图标与显示方式。'],search:['智能搜索','输入关键词查找书签、工作空间和网络建议。'],backup:['备份与导入','导入前请备份；合并保留现有设置，覆盖则替换设置。']},
'ja':{
 shortcut:['ショートカットを追加','よく使うサイトを登録してすばやく開けます。'],edit:['ブックマーク編集','編集や長押しによる並べ替えができます。完了で保存、キャンセルで破棄します。'],workspace:['ワークスペース管理','クリックで切り替え、長押しで編集できます。'],palette:['カスタマイズ','色、アイコン、表示方法を調整できます。'],search:['スマート検索','ブックマーク、ワークスペース、検索候補を探せます。'],backup:['バックアップと読み込み','読み込み前に保存してください。結合は保持、置換は上書きします。']},
'ko':{
 shortcut:['바로가기 추가','자주 사용하는 웹사이트를 빠르게 열도록 추가하세요.'],edit:['북마크 편집','북마크를 편집하거나 길게 눌러 정렬하세요. 완료는 저장, 취소는 되돌리기입니다.'],workspace:['작업 공간 관리','아이콘을 클릭해 전환하고 길게 눌러 편집하세요.'],palette:['개인 설정','테마, 아이콘 및 표시 옵션을 변경하세요.'],search:['스마트 검색','북마크, 작업 공간 및 검색 제안을 찾을 수 있습니다.'],backup:['백업 및 가져오기','가져오기 전에 백업하세요. 병합은 유지, 교체는 덮어씁니다.']},
'fr':{
 shortcut:['Ajouter un raccourci','Ajoutez vos sites favoris pour les ouvrir rapidement.'],edit:['Modifier les favoris','Modifiez ou maintenez une carte pour réorganiser. Terminer enregistre; Annuler restaure.'],workspace:['Gérer les espaces','Cliquez pour changer; maintenez pour modifier.'],palette:['Personnalisation','Réglez les couleurs, icônes et affichage.'],search:['Recherche intelligente','Trouvez vos favoris, espaces et suggestions en ligne.'],backup:['Sauvegarde et importation','Sauvegardez avant import. Fusionner conserve; Remplacer écrase.']},
'de':{
 shortcut:['Schnellzugriff hinzufügen','Speichern Sie oft genutzte Websites für schnellen Zugriff.'],edit:['Lesezeichen bearbeiten','Bearbeiten oder halten Sie eine Karte zum Sortieren. Fertig speichert, Abbrechen verwirft.'],workspace:['Arbeitsbereiche verwalten','Klicken zum Wechseln, gedrückt halten zum Bearbeiten.'],palette:['Personalisieren','Farben, Symbole und Anzeige anpassen.'],search:['Intelligente Suche','Lesezeichen, Bereiche und Webvorschläge suchen.'],backup:['Sichern und importieren','Vorher sichern. Zusammenführen behält Daten, Ersetzen überschreibt.']},
'es':{
 shortcut:['Añadir acceso rápido','Guarda sitios frecuentes para abrirlos rápidamente.'],edit:['Editar marcadores','Edita o mantén pulsada una tarjeta para ordenar. Listo guarda; Cancelar revierte.'],workspace:['Gestionar espacios','Haz clic para cambiar; mantén pulsado para editar.'],palette:['Personalización','Ajusta colores, iconos y opciones de visualización.'],search:['Búsqueda inteligente','Busca marcadores, espacios y sugerencias web.'],backup:['Copia e importación','Haz una copia antes. Combinar conserva; Reemplazar sobrescribe.']},
'pt-BR':{
 shortcut:['Adicionar atalho','Salve sites frequentes para acesso rápido.'],edit:['Editar favoritos','Edite ou pressione um cartão para reorganizar. Concluir salva; Cancelar desfaz.'],workspace:['Gerenciar espaços','Clique para alternar; mantenha pressionado para editar.'],palette:['Personalização','Ajuste cores, ícones e exibição.'],search:['Busca inteligente','Encontre favoritos, espaços e sugestões da web.'],backup:['Backup e importação','Faça backup antes. Mesclar preserva; Substituir sobrescreve.']}
};
let data=structuredClone(state),mode='smart',persist=Promise.resolve(),steps=[],index=0,running=false,originalFocus=null,openedSettings=false,ctxKey=null,contextTarget=null,ready=false;
const root=$('#guideRoot'),bubble=$('#guideBubble'),context=$('#guideContext'),settings=$('#settings');
const copy={
'zh-TW':['完整功能導覽','設定選項','下一步','上一步','完成導覽','跳過導覽','首次使用提示','重新觀看提示','知道了','稍後再說','提示設定已更新'],
'zh-CN':['完整功能导览','设置选项','下一步','上一步','完成导览','跳过导览','首次使用提示','重新观看提示','知道了','稍后再说','提示设置已更新'],
'en':['Full feature tour','Settings','Next','Previous','Finish tour','Skip tour','First-use tip','Replay tip','Got it','Later','Tip settings updated'],
'ja':['全機能ガイド','設定','次へ','戻る','終了','スキップ','初回ヒント','ヒントを再表示','了解','後で','ヒント設定を更新しました'],
'ko':['전체 기능 가이드','설정','다음','이전','완료','건너뛰기','처음 사용 팁','팁 다시 보기','알겠습니다','나중에','팁 설정 업데이트됨'],
'fr':['Visite complète','Paramètres','Suivant','Précédent','Terminer','Ignorer','Conseil initial','Revoir le conseil','Compris','Plus tard','Conseils mis à jour'],
'de':['Vollständige Tour','Einstellungen','Weiter','Zurück','Fertig','Überspringen','Erster Hinweis','Hinweis wiederholen','Verstanden','Später','Hinweise aktualisiert'],
'es':['Guía completa','Ajustes','Siguiente','Anterior','Finalizar','Omitir','Primer consejo','Repetir consejo','Entendido','Más tarde','Consejos actualizados'],
'pt-BR':['Tour completo','Configurações','Próximo','Anterior','Concluir','Pular','Dica inicial','Rever dica','Entendi','Depois','Dicas atualizadas']};
const i18n=()=>copy[window.workspaceI18n?.getLocale?.()]||copy['zh-TW'];
const save=()=>{const s=structuredClone(data);persist=persist.catch(()=>{}).then(()=>chrome.storage.local.set({[ROOT_KEY]:s}));return persist};
function status(){const el=$('#guideStatus');if(el)el.textContent=i18n()[0]+' · '+Object.values(data.contexts).filter(Boolean).length+'/6';}
function visible(el){return !!(el&&el.isConnected&&el.getClientRects().length&&!el.closest('[hidden]'))}
function nameFor(el){if(!el)return '';const label=el.closest('label');const candidate=label?.querySelector('span')?.textContent||label?.textContent||el.getAttribute('aria-label')||el.getAttribute('placeholder')||el.textContent||el.id;return (candidate||'').replace(/\s+/g,' ').trim().slice(0,95)}
function activateTab(key){if(!key)return;const btn=$(`[data-settings-tab="${key}"]`);if(btn&&!btn.classList.contains('active'))btn.click();}
function openSettings(){if(!settings.open){const btn=$('#settingsBtn');if(btn)btn.click();if(!settings.open){try{settings.show()}catch(_){} }openedSettings=true}}
function buildSteps(){return [
 {selector:'header h1',title:'認識工作台',desc:'在這裡快速管理工作、設計與日常使用的網站。'},
 {selector:'#navigation',title:'瀏覽 Chrome 書籤',desc:'左側保留原生 Chrome 書籤分類，可以展開多層資料夾。'},
 {selector:'.shortcutAdd',title:'新增常用捷徑',desc:'使用圓形加號新增常用網站，建立你的快速入口。'},
 {selector:'#workspaceSwitch',title:'切換工作空間',desc:'透過 Dock 快速切換不同的工作空間。'},
 {selector:'#cards .card',title:'管理書籤卡片',desc:'將滑鼠移至卡片可使用編輯操作，直接拖曳卡片可調整順序與資料夾。'},
 {selector:'#googleAppsButton',title:'Google 九宮格',desc:'點擊九宮格可快速開啟 Google 常用服務。'},
 {selector:'#settingsBtn',title:'個人化設定',desc:'從設定調整色彩、字體、版面及工作空間。'}
]}
function targetFor(s){return $(s.selector)}
function measure(el){const r=el.getBoundingClientRect(),x=Math.max(6,r.left),y=Math.max(6,r.top),right=Math.min(innerWidth-6,r.right),bottom=Math.min(innerHeight-6,r.bottom);return {x,y,w:Math.max(2,right-x),h:Math.max(2,bottom-y)}}
function focusTarget(el){if(!el||!visible(el))return;const r=el.getBoundingClientRect();if(r.top<90||r.bottom>innerHeight-90){el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})}}
function position(el){if(!el||!visible(el))return;const b=measure(el),margin=7,L=Math.max(0,b.x-margin),T=Math.max(0,b.y-margin),R=Math.min(innerWidth,b.x+b.w+margin),B=Math.min(innerHeight,b.y+b.h+margin);for(const [k,v] of Object.entries({top:[0,0,innerWidth,T],left:[0,T,L,B-T],right:[R,T,innerWidth-R,B-T],bottom:[0,B,innerWidth,innerHeight-B]})){const sh=$(`[data-guide-shade="${k}"]`);Object.assign(sh.style,{left:v[0]+'px',top:v[1]+'px',width:Math.max(0,v[2])+'px',height:Math.max(0,v[3])+'px'})}Object.assign($('#guideFocus').style,{left:L+'px',top:T+'px',width:R-L+'px',height:B-T+'px'});const h=bubble.offsetHeight||220,w=bubble.offsetWidth||355;const y=B+h+15<innerHeight?B+12:T-h-12>10?T-h-12:Math.max(10,(innerHeight-h)/2);bubble.style.top=Math.max(10,Math.min(innerHeight-h-10,y))+'px';bubble.style.left=Math.max(10,Math.min(innerWidth-w-10,L+Math.min((R-L)/2,110)-w/2))+'px';}
function showStep(){if(!running)return;const s=steps[index];if(!s){finish(true);return}if(s.tab){openSettings();activateTab(s.tab)}else if(settings.open){settings.close();}
const lang=i18n();$('#guideTitle').textContent=s.title;$('#guideDescription').textContent=s.desc;$('#guideStepCount').textContent=(index+1)+' / '+steps.length;$('#guidePrevious').disabled=index===0;$('#guidePrevious').textContent=lang[3];$('#guideNext').textContent=index===steps.length-1?lang[4]:lang[2];$('#guideSkip').textContent=lang[5];$('#guideSkipAll').textContent=({'zh-TW':'跳過全部導覽','zh-CN':'跳过全部导览',en:'Skip all tours',ja:'すべてのガイドをスキップ',ko:'모든 안내 건너뛰기',fr:'Ignorer tous les guides',de:'Alle Führungen überspringen',es:'Omitir todas las guías','pt-BR':'Pular todos os guias'})[window.workspaceI18n?.getLocale?.()||'zh-TW']||'Skip all tours';
const bar=$('#guideProgress');bar.replaceChildren();const count=Math.min(20,steps.length);for(let j=0;j<count;j++){const i=document.createElement('i');if(j/count<=index/steps.length)i.className='active';bar.append(i)};
requestAnimationFrame(()=>{const target=targetFor(s);if(target){focusTarget(target);requestAnimationFrame(()=>{if(visible(target))position(target);else{index++;showStep()}})}else{index++;showStep()}});
}
function start(full=true){if(running)finish(false);hideContext();originalFocus=document.activeElement;steps=buildSteps();index=0;running=true;root.hidden=false;document.body.dataset.guideTour='1';showStep();bubble.focus({preventScroll:true})}
function finish(mark){if(!running)return;running=false;root.hidden=true;document.body.removeAttribute('data-guide-tour');if(openedSettings&&settings.open)settings.close();openedSettings=false;if(mark){data.tourSeen=true;void save()}status();originalFocus?.focus?.({preventScroll:true})}
function hideContext(){context.hidden=true;ctxKey=null;contextTarget=null}
function showContext(key,replay=false){if(window.__settingsTabTour47?.isOpen?.())return;if(running||ctxKey||!contexts[key]||(!replay&&(mode==='off'||(mode==='smart'&&data.contexts[key]))))return;const c=contexts[key],target=$(c.selector);if(!visible(target))return;ctxKey=key;contextTarget=target;context.dataset.replay=String(replay);$('#guideContextMeta').textContent=i18n()[replay?7:6];const localized=contextLanguages[window.workspaceI18n?.getLocale?.()]?.[key];$('#guideContextTitle').textContent=localized?.[0]||c.title;$('#guideContextText').textContent=localized?.[1]||c.text;$('#guideAcknowledge').textContent=i18n()[8];$('#guideLater').textContent=i18n()[9];context.hidden=false;const r=target.getBoundingClientRect(),w=context.offsetWidth||355,h=context.offsetHeight||180;context.style.left=Math.max(10,Math.min(innerWidth-w-10,r.left))+'px';context.style.top=Math.max(10,Math.min(innerHeight-h-10,r.bottom+12))+'px'}
function closeContext(mark){if(ctxKey&&mark&&context.dataset.replay!=='true'){data.contexts[ctxKey]=true;void save()}hideContext();status()}
function updateMode(v){if(!['smart','always','off'].includes(v))return;mode=v;chrome.storage.local.set({[PREF_KEY]:v}).catch(console.warn);if(mode==='off')hideContext();status()}
$('#guideReplay')?.addEventListener('click',start);
$('#guideHintMode')?.addEventListener('change',e=>updateMode(e.target.value));
$('#guideResetContexts')?.addEventListener('click',()=>{data.contexts={...state.contexts};void save();status();window.dispatchEvent(new CustomEvent('workspace-feedback',{detail:{message:i18n()[10],type:'success'}}))});
$('#guideNext').addEventListener('click',()=>{if(index===steps.length-1)finish(true);else{index++;showStep()}});
$('#guidePrevious').addEventListener('click',()=>{if(index>0){index--;showStep()}});
$('#guideSkip').addEventListener('click',()=>finish(true));
$('#guideSkipAll').addEventListener('click',()=>{if(running)finish(true);if(ctxKey)hideContext();data.tourSeen=true;Object.keys(data.contexts).forEach(k=>data.contexts[k]=true);void save();status();window.dispatchEvent(new Event('workspace-guide:skip-all'))});
$('#guideAcknowledge').addEventListener('click',()=>closeContext(true));$('#guideLater').addEventListener('click',()=>closeContext(false));

// First-use contextual tips are initiated when entering a feature, never on every subcontrol.
const trigger=(key)=>requestAnimationFrame(()=>showContext(key));
document.addEventListener('click',e=>{
 if(e.target.closest('.shortcutAdd,#addQuick'))trigger('shortcut');
 if(e.target.closest('#settingsBtn')){
  // Only show the broad personalization overview when the user opens Appearance.
 }
 if(e.target.closest('#importConfigBtn'))trigger('backup');
 if(e.target.closest('#editModeHelp,#editModeBar'))trigger('edit');
},true);
document.addEventListener('focusin',e=>{if(e.target.closest('#webSearch'))trigger('search')});
document.querySelectorAll('[data-settings-tab]').forEach(btn=>btn.addEventListener('click',()=>{
 if(btn.dataset.settingsTab==='appearance')trigger('palette');
}));
window.addEventListener('workspace-guide:action',e=>{const k=e.detail?.type;if(contexts[k]&&!running)requestAnimationFrame(()=>showContext(k))});
window.addEventListener('workspace-locale-change',()=>{status();if(running)showStep();if(ctxKey){const key=ctxKey;hideContext();showContext(key,true)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(running){e.preventDefault();finish(false)}else if(ctxKey){e.preventDefault();closeContext(false)}}},true);
window.addEventListener('resize',()=>{if(running)position(targetFor(steps[index]));});window.addEventListener('scroll',()=>{if(running)position(targetFor(steps[index]));},true);
(async()=>{try{const found=await chrome.storage.local.get([ROOT_KEY,PREF_KEY]);const old=found[ROOT_KEY];if(old&&typeof old==='object')data={tourSeen:!!old.tourSeen,contexts:{...state.contexts,...old.contexts}};mode=['smart','always','off'].includes(found[PREF_KEY])?found[PREF_KEY]:'smart'}catch(e){console.warn('Guide settings unavailable',e)}$('#guideHintMode').value=mode;status();ready=true;
// Show initial tour only for first-time users of this workspace extension, never force on existing completed users.
if(!data.tourSeen){let n=0;const attempt=()=>{if(data.tourSeen)return;if($('#workspaceSwitch')?.children.length){start(false);return}if(n++<20)setTimeout(attempt,250)};setTimeout(attempt,600)}
})();
window.__workspaceGuideDiagnostic={getState:()=>structuredClone(data),isTourOpen:()=>running,isContextOpen:()=>!!ctxKey,showTour:start,showContext:key=>showContext(key,true),getSteps:()=>steps.map(s=>({title:s.title,selector:s.selector,tab:s.tab}))};
})();
