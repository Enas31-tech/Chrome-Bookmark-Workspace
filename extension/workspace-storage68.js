/* V2.2.8.68: cross-tab storage coordination and quota preflight. */
(function(global){
 'use strict';
 const LOCK='bookmark-workspace-v2-storage';
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
 const forbidden=new Set(['__proto__','constructor','prototype']);
 function equal(a,b){
  if(a===b)return true;
  if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>equal(x,b[i]));
  if(!object(a)||!object(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>has(b,k)&&equal(a[k],b[k]));
 }
 function conflict(path){throw Error('其他分頁已修改「'+(path||'設定')+'」，本次未覆蓋；請重新整理後再操作。')}
 function field(obj,key){return object(obj)&&has(obj,key)?obj[key]:undefined}
 // localBase tracks local intent; storedBase tracks the raw values this tab observed.
 // Untouched properties remain as persisted by other tabs; same-field edits fail closed.
 // Arrays are atomic: avoid inventing merge/reorder semantics for bookmarks/workspaces.
 function merge(localBase,desired,storedBase,latest,path=''){
  if(equal(localBase,desired))return copy(latest);
  if(equal(latest,desired))return copy(latest);
  if(object(localBase)&&object(desired)&&object(latest)){
   const result=copy(latest);
   for(const key of new Set([...Object.keys(localBase),...Object.keys(desired)])){
    if(forbidden.has(key))throw Error('非法設定欄位');
    const merged=merge(field(localBase,key),field(desired,key),field(storedBase,key),field(latest,key),path?path+'.'+key:key);
    if(merged===undefined)delete result[key];else result[key]=merged;
   }
   return result;
  }
  if(equal(storedBase,latest))return copy(desired);
  conflict(path);
 }
 // Intentionally no unsafe fallback: older browsers without shared Web Locks may read/export,
 // but must not write a snapshot uncoordinated.
 function exclusive(fn,locks=global.navigator?.locks){
  if(!locks||typeof locks.request!=='function')return Promise.reject(Error('此瀏覽器不支援安全的跨分頁儲存；請更新 Chrome。'));
  return locks.request(LOCK,{mode:'exclusive'},fn);
 }
 function estimate(updates){
  const enc=new TextEncoder();
  return Object.entries(updates).reduce((n,[k,v])=>n+enc.encode(k).length+enc.encode(JSON.stringify(v)).length,0);
 }
 async function ensureCapacity(area,updates,{reserve=65536,allowReduction=false}={}){
  const used=await area.getBytesInUse(null);
  const keys=Object.keys(updates);
  const replaced=await area.getBytesInUse(keys);
  const limit=area.QUOTA_BYTES||10485760;
  const projected=used-replaced+estimate(updates);
  if(projected>limit-reserve&&!(allowReduction&&projected<used&&projected<=limit))throw Error('本機儲存空間不足（預估 '+Math.ceil(projected/1024)+' KB／上限 '+Math.floor(limit/1024)+' KB），未寫入設定；請先匯出備份並縮小自訂圖片後再試。');
  return {used,projected,limit};
 }
 // The observed raw baseline advances only for *our* changes, not for unrelated
 // changes merged from another tab. This prevents a stale control overwriting a peer's edit later.
 function nextState(localBase,desired,storedBase,latest){
  if(!object(desired))throw Error('無效工作台設定');
  if(latest===undefined){
   if(storedBase!==undefined)throw Error('工作台設定已由其他分頁移除，請重新整理。');
   return {value:copy(desired),observed:copy(desired)};
  }
  if(!object(latest))throw Error('現有工作台設定無效，未覆蓋。');
  const value=merge(localBase,desired,storedBase,latest);
  const observed=merge(localBase,desired,storedBase,storedBase);
  return {value,observed};
 }
 global.WorkspaceStorage68={equal,copy,merge,exclusive,estimate,ensureCapacity,nextState};
})(typeof window!=='undefined'?window:globalThis);
