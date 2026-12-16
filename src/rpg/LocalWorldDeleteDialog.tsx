import React,{useEffect,useId,useRef,useState} from 'react';
import type {LanguageMode} from '../types';
import {copy} from './town/catalog';
import {deleteLocalWorldSave,type SaveSlot} from './worldSave';
import './localWorldRestart.css';

export default function LocalWorldDeleteDialog({languageMode,name,slot,savedAt,onClose,onDeleted,intent}:{
 languageMode:LanguageMode;name:string;slot:SaveSlot;savedAt:number;onClose:()=>void;onDeleted:()=>void;intent?:'restart';
}){
 const L=(ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
 const restarting=intent==='restart';
 const dialog=useRef<HTMLDialogElement>(null),working=useRef(false),title=useId(),details=useId();
 const [busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{const el=dialog.current;if(!el)return;el.showModal();return()=>{if(el.open)el.close();};},[]);
 const remove=async()=>{
  if(working.current)return;
  working.current=true;setBusy(true);setFailed(false);
  try{await deleteLocalWorldSave(slot,savedAt);}catch{setFailed(true);return;}
  finally{working.current=false;setBusy(false);}
  onDeleted();
 };
 return <dialog ref={dialog} className="rpg-local-save-dialog" data-restart={restarting||undefined} aria-labelledby={title} aria-describedby={details}
  onKeyDown={e=>e.stopPropagation()}
  onCancel={e=>{e.preventDefault();if(!working.current)onClose();}}>
  <h2 id={title}>{restarting?L('はじめから遊びますか？','Start over?','はじめから あそびますか？'):L('保存データを削除しますか？','Delete this saved world?','ほぞんデータを けしますか？')}</h2>
  <strong className="rpg-local-save-name">{name}</strong>
  <p id={details}>{L('この端末のこのワールドの建築・持ち物・進み具合を削除します。元には戻せません。他のワールド、共同部屋、地形キャッシュは削除しません。','This permanently deletes this world’s builds, inventory, and progress on this device. Other worlds, shared rooms, and cached terrain are not deleted.','このたんまつの このワールドの けんちく・もちもの・すすみぐあいを けします。もとには もどせません。ほかのワールドや きょうどうのへやは けしません。')}</p>
  {failed&&<p role="alert">{L('削除できませんでした。別の画面で保存が更新された場合は、一覧を開き直してください。','Could not delete. If this save changed in another tab, reopen the saved-world list.','けせませんでした。べつのがめんで ほぞんしたときは、いちらんを ひらきなおしてね。')}</p>}
  <div className="rpg-local-save-actions">
   <button autoFocus disabled={busy} onClick={onClose}>{L('キャンセル','Cancel','キャンセル')}</button>
   <button className="rpg-local-save-danger" disabled={busy} onClick={()=>void remove()}>{restarting?L('削除してはじめる','Delete save and start over','けして はじめる'):L('削除する','Delete','けす')}</button>
  </div>
 </dialog>;
}
