/* V2.2.8.47: five-tab settings guide, separate from 7-step homepage tour. */
(()=>{'use strict';
const dialog=document.querySelector('#settings'), launch=document.querySelector('#settingsGuideLaunch');
if(!dialog||!launch)return;
const keys=['appearance','typography','layout','workspace','data'];
const descriptions={
'zh-TW':[['外觀','調整主題色、智慧配色與自訂色彩。'],['字體','設定文字及字體的顯示方式。'],['版面','調整書籤卡片大小、間距及排列。'],['工作空間','管理工作空間與切換方式。'],['資料','管理語言、操作提示及資料備份。']],
'zh-CN':[['外观','调整主题色、智能配色及自定义颜色。'],['字体','设置文字及字体的显示方式。'],['布局','调整书签卡片大小、间距及排列。'],['工作空间','管理工作空间与切换方式。'],['数据','管理语言、提示及数据备份。']],
'en':[['Appearance','Customize your theme, palettes and colors.'],['Typography','Adjust text and font display.'],['Layout','Change bookmark card sizes, spacing and arrangement.'],['Workspaces','Manage workspaces and switching options.'],['Data','Manage language, guidance and backups.']],
'ja':[['外観','テーマカラーと配色を調整します。'],['フォント','文字とフォントの表示を設定します。'],['レイアウト','カードのサイズや間隔・配置を調整します。'],['ワークスペース','ワークスペースと切替方法を管理します。'],['データ','言語、ヒント、バックアップを管理します。']],
'ko':[['모양','테마 색상과 팔레트를 조정합니다.'],['글꼴','텍스트와 글꼴 표시를 설정합니다.'],['레이아웃','카드 크기, 간격 및 배치를 조정합니다.'],['작업 공간','작업 공간 및 전환 옵션을 관리합니다.'],['데이터','언어, 안내 및 백업을 관리합니다.']],
'fr':[['Apparence','Personnalisez les thèmes, couleurs et palettes.'],['Polices','Réglez la présentation des textes.'],['Mise en page','Modifiez la taille et la disposition des cartes.'],['Espaces','Gérez les espaces et leur navigation.'],['Données','Gérez les langues, les aides et les sauvegardes.']],
'de':[['Aussehen','Passen Sie Farben, Designs und Paletten an.'],['Schrift','Stellen Sie Schrift und Textanzeige ein.'],['Layout','Passen Sie Kartengröße und Anordnung an.'],['Arbeitsbereiche','Verwalten Sie Arbeitsbereiche und Wechseloptionen.'],['Daten','Verwalten Sie Sprache, Hinweise und Sicherungen.']],
'es':[['Apariencia','Personaliza temas, colores y paletas.'],['Fuentes','Ajusta fuentes y visualización del texto.'],['Diseño','Configura tamaño, espaciado y distribución.'],['Espacios','Gestiona los espacios y cómo cambiarlos.'],['Datos','Gestiona idioma, ayuda y copias de seguridad.']],
'pt-BR':[['Aparência','Personalize temas, cores e paletas.'],['Fontes','Ajuste a exibição de fontes e textos.'],['Layout','Ajuste tamanho, espaçamento e organização.'],['Espaços','Gerencie os espaços e como alterná-los.'],['Dados','Gerencie idioma, dicas e backups.']]};
const controls={
'zh-TW':['個人化設定導覽','上一步','下一步','完成','跳過'],
'zh-CN':['个性化设置导览','上一步','下一步','完成','跳过'],
'en':['Settings tour','Back','Next','Finish','Skip'],
'ja':['設定ガイド','戻る','次へ','完了','スキップ'],
'ko':['설정 안내','이전','다음','완료','건너뛰기'],
'fr':['Guide des paramètres','Retour','Suivant','Terminer','Ignorer'],
'de':['Einstellungsführung','Zurück','Weiter','Fertig','Überspringen'],
'es':['Guía de ajustes','Anterior','Siguiente','Finalizar','Omitir'],
'pt-BR':['Guia de configurações','Voltar','Próximo','Concluir','Pular']};
let step=0, active=false, previousTab=null;
const box=document.createElement('div');box.id='settingsTabTour47';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','個人化設定分頁導覽');
box.innerHTML='<div class="sttHeader"><span id="sttOverline"></span><button id="sttClose" type="button" aria-label="Close">×</button></div><div class="sttCounter" id="sttCounter"></div><h3 id="sttTitle"></h3><p id="sttBody"></p><div class="sttControls"><button type="button" id="sttBack"></button><button type="button" id="sttNext" class="primary"></button></div>';
dialog.append(box);
const q=s=>box.querySelector(s);
const locale=()=>window.workspaceI18n?.getLocale?.()||'zh-TW';
const allTabs=()=>Array.from(dialog.querySelectorAll('[data-settings-tab]'));
function show(){if(!active)return;const loc=locale();const texts=descriptions[loc]||descriptions.en,c=controls[loc]||controls.en;const tab=dialog.querySelector('[data-settings-tab="'+keys[step]+'"]');if(tab)tab.click();
allTabs().forEach((t,i)=>t.classList.toggle('settingsTourTarget',i===step));
q('#sttOverline').textContent=c[0];q('#sttCounter').textContent=(step+1)+' / 5';q('#sttTitle').textContent=texts[step][0];q('#sttBody').textContent=texts[step][1];q('#sttBack').textContent=c[1];q('#sttBack').disabled=step===0;q('#sttNext').textContent=step===4?c[3]:c[2];q('#sttClose').title=c[4];}
function stop(){active=false;box.hidden=true;allTabs().forEach(t=>t.classList.remove('settingsTourTarget'));if(previousTab&&dialog.open){const tab=dialog.querySelector('[data-settings-tab="'+previousTab+'"]');tab?.click();}launch.focus({preventScroll:true})}
function start(){if(!dialog.open)return;previousTab=dialog.querySelector('[data-settings-tab].active')?.dataset.settingsTab||'appearance';step=0;active=true;box.hidden=false;show();q('#sttNext').focus({preventScroll:true})}
launch.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();start()});
q('#sttClose').addEventListener('click',stop);
q('#sttBack').addEventListener('click',()=>{if(step>0){step--;show()}});
q('#sttNext').addEventListener('click',()=>{if(step===4)stop();else{step++;show()}});
document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();stop()}},true);
dialog.addEventListener('close',()=>{if(active){active=false;box.hidden=true;allTabs().forEach(t=>t.classList.remove('settingsTourTarget'))}});
window.addEventListener('workspace-locale-change',()=>{if(active)show()});
window.addEventListener('workspace-guide:skip-all',()=>{if(active)stop()});
window.__settingsTabTour47={getSteps:()=>keys.slice(),start,isOpen:()=>active};
})();
