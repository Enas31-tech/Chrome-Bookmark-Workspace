/* Shared feedback presentation, without modifying application persistence */
(()=>{'use strict';const toast=document.querySelector('#toast');if(!toast)return;let savedTimer=0;
function show(message,type='success'){if(!message)return;toast.textContent=message;toast.dataset.type=type;toast.setAttribute('role',type==='error'?'alert':'status');toast.classList.add('show');clearTimeout(savedTimer);savedTimer=setTimeout(()=>{toast.classList.remove('show');toast.removeAttribute('data-type')},type==='error'?6500:3000)}
window.addEventListener('workspace-feedback',e=>show(e.detail?.message,e.detail?.type));
let last='';const observer=new MutationObserver(()=>{const value=toast.textContent.trim();if(!value||value===last||!toast.classList.contains('show'))return;last=value;toast.dataset.type=/失敗|錯誤|無法|不符|error|failed/i.test(value)?'error':/復原|移除|刪除/.test(value)?'undo':'success'});observer.observe(toast,{childList:true,characterData:true,subtree:true});
const settings=document.querySelector('#settings');if(settings){let timer=0;settings.addEventListener('change',e=>{if(!e.target.closest('.settingsPane')||e.target.closest('#guideManagement')||e.target.type==='file')return;clearTimeout(timer);timer=setTimeout(()=>show('設定已更新','success'),450)})}
})();
