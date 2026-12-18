/** A retains the original on-device key. Selection is tab-local; different slots cannot redirect each other's autosaves. */
export const CHRONICLE_SLOTS=['A','B','C'] as const;
export type ChronicleSlot=typeof CHRONICLE_SLOTS[number];
export const CHRONICLE_PRIMARY_KEY='learning-rogue:re-chronicle:v1';
const activeKey='learning-rogue:re-chronicle:active-slot';
const isSlot=(v:unknown):v is ChronicleSlot=>CHRONICLE_SLOTS.includes(v as ChronicleSlot);
let selected:ChronicleSlot|undefined;
export function selectedChronicleSlot():ChronicleSlot{
 if(selected)return selected;
 try{const raw=sessionStorage.getItem(activeKey);if(isSlot(raw))return selected=raw}catch{/* storage may be offline */}
 return 'A';
}
export function selectChronicleSlot(id:ChronicleSlot){
 if(!isSlot(id))return false;
 selected=id;try{sessionStorage.setItem(activeKey,id)}catch{/* memory survives this run */}return true;
}
export const chronicleSlotKey=(s:ChronicleSlot)=>s==='A'?CHRONICLE_PRIMARY_KEY:CHRONICLE_PRIMARY_KEY+':'+s;
const backupKey=(s:ChronicleSlot)=>chronicleSlotKey(s)+':undo';
type ReadRaw=(raw:string|null)=>boolean;
export const slotHasBackup=(s:ChronicleSlot,valid:ReadRaw)=>{try{return valid(localStorage.getItem(backupKey(s)))}catch{return false}};
export type FileAction={kind:'copy';from:ChronicleSlot;to:ChronicleSlot}|{kind:'remove'|'restore';to:ChronicleSlot};
export type FileResult='ok'|'invalid'|'changed'|'storage';
export type FileReview={job:FileAction;from:string|null;to:string|null;backup:string|null};
/** Review snapshots are ephemeral: a changed target or source forces a fresh confirmation. */
export function previewFileAction(job:FileAction,valid:ReadRaw):FileReview|null{
 if(!isSlot(job.to)||(job.kind==='copy'&&(!isSlot(job.from)||job.from===job.to)))return null;
 try{const to=localStorage.getItem(chronicleSlotKey(job.to)),backup=localStorage.getItem(backupKey(job.to)),from=job.kind==='copy'?localStorage.getItem(chronicleSlotKey(job.from)):null;
 if(job.kind==='copy'&&!valid(from)||job.kind==='restore'&&!valid(backup)||job.kind==='remove'&&!valid(to))return null;
 // A future-version or damaged record is preserved, not overwritten by this tool.
 if(to!==null&&!valid(to)||backup!==null&&!valid(backup))return null;
 return {job,from,to,backup};}catch{return null}
}
export function confirmFileAction(review:FileReview,valid:ReadRaw):FileResult{
 const now=previewFileAction(review.job,valid);if(!now||now.from!==review.from||now.to!==review.to||now.backup!==review.backup)return 'changed';
 const {job,to,backup,from}=now,k=chronicleSlotKey(job.to),b=backupKey(job.to);
 try{
  // Write the reversible copy first. If storage quota is exhausted, never delete the original.
  if(to!==null)localStorage.setItem(b,to);
  if(job.kind==='remove')localStorage.removeItem(k);
  else localStorage.setItem(k,job.kind==='copy'?from!:backup!);
  return 'ok';
 }catch{
  // Restore the previous undo view when possible. Keep the primary untouched on a failed write.
  try{if(backup===null)localStorage.removeItem(b);else localStorage.setItem(b,backup)}catch{/** fail closed */}
  return 'storage';
 }
}

/** Reserve the prior contents before starting over. A stale or unreadable slot is never replaced. */
export function backupBeforeNew(slot:ChronicleSlot,readAtPrompt:string|null,valid:ReadRaw):FileResult{
 try{if(slot!==selectedChronicleSlot()||!isSlot(slot))return 'changed';const now=localStorage.getItem(chronicleSlotKey(slot));if(now!==readAtPrompt)return 'changed';
 if(now===null)return 'ok';if(!valid(now))return 'invalid';const prior=localStorage.getItem(backupKey(slot));if(prior!==null&&!valid(prior))return 'invalid';
 localStorage.setItem(backupKey(slot),now);return 'ok';}catch{return 'storage'}
}
