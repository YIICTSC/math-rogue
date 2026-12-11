import {useEffect,useRef} from 'react';
import type {LanguageMode} from '../../types';
import {requestWords,villageRequest,type RequestAction,type RequestStage,type RequestTarget} from './fantasiaVillageRequestData';
import './fantasiaVillageRequest.css';

export function FantasiaVillageRequest({stage,target,lang,saveFailed,onAction,onClose}:{
 stage:RequestStage;target:RequestTarget;lang:LanguageMode;saveFailed:boolean;
 onAction:(action:RequestAction)=>void;onClose:()=>void;
}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const dialog=ref.current;
  if(dialog&&!dialog.open)dialog.showModal();
  return ()=>{if(dialog?.open)dialog.close();};
 },[]);
 const L=(ja:string,en:string,hi:string)=>requestWords([ja,en,hi],lang);
 const lantern=target==='lantern';
 const actionable=lantern&&stage==='accepted'?'inspect':!lantern&&stage==='offered'?'accept':!lantern&&stage==='inspected'?'report':null;
 const message=lantern?(stage==='accepted'?villageRequest.prompts.nearLantern:villageRequest.prompts.lantern):villageRequest.prompts[stage];
 return <dialog ref={ref} className="gf-request-dialog" aria-labelledby="gf-request-speaker"
  data-fantasia-request-dialog={target} onCancel={e=>{e.preventDefault();onClose();}}>
  <p className="gf-request-kicker">{L('住民の依頼・この端末に保存','Village request · Saved on this device','むらの おねがい・この たんまつに ほぞん')}</p>
  <h2 id="gf-request-speaker">{requestWords(lantern?villageRequest.lantern.name:villageRequest.resident.name,lang)}</h2>
  <p className="gf-request-title">{requestWords(villageRequest.title,lang)}</p>
  <p className="gf-request-body" aria-live="polite">{requestWords(message,lang)}</p>
  {!lantern&&stage==='completed'&&<p className="gf-request-done" role="status">{L('依頼を完了しました','Request complete','おねがいを たっせいしたよ')}</p>}
  {saveFailed&&<p className="gf-request-save-error" role="alert">{L('保存できなかったため、依頼は進んでいません。もう一度お試しください。','Could not save. Your request has not advanced. Try again.','ほぞんできなかったので、おねがいは すすんでいません。もういちど ためしてね。')}</p>}
  <footer>
   {actionable&&<button type="button" data-fantasia-request-action={actionable} onClick={()=>onAction(actionable)}>
    {actionable==='accept'?L('引き受ける','Accept','ひきうける'):actionable==='inspect'?L('灯りを確かめる','Check the lantern','あかりを たしかめる'):L('報告する','Report back','ほうこくする')}
   </button>}
   <button type="button" autoFocus data-fantasia-request-close onClick={onClose}>
    {actionable==='accept'?L('あとで','Later','あとで'):L('戻る','Back','もどる')}
   </button>
  </footer>
 </dialog>;
}
