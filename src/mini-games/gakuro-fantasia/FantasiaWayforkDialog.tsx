import {useEffect,useRef} from 'react';
import type {LanguageMode} from '../../types';
import {requestWords} from './fantasiaVillageRequestData';
import {wayforkWords,type WayforkAction,type WayforkStage,type WayforkTarget} from './fantasiaWayforkRequest';

export default function FantasiaWayforkDialog({target,stage,lang,failed,onAction,onClose}:{
 target:WayforkTarget;stage:WayforkStage;lang:LanguageMode;failed:boolean;onAction:(action:WayforkAction)=>void;onClose:()=>void;
}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const dialog=ref.current;
  if(dialog&&!dialog.open)dialog.showModal();
  return ()=>{if(dialog?.open)dialog.close();};
 },[]);
 const word=(key:keyof typeof wayforkWords)=>requestWords(wayforkWords[key],lang);
 const landmark=target==='wayfork-landmark';
 const action=landmark?(stage==='accepted'?'observe':null):stage==='offered'?'accept':stage==='observed'?'report':null;
 return <dialog ref={ref} className="gf-request-dialog" aria-labelledby="gf-wayfork-speaker" data-wayfork-dialog={target}
  onCancel={event=>{event.preventDefault();onClose();}}>
  <p className="gf-request-kicker">{word('task')}</p>
  <h2 id="gf-wayfork-speaker">{word(landmark?'landmark':'resident')}</h2>
  <p className="gf-request-title">{word('title')}</p>
  <p className="gf-request-body" aria-live="polite">{word(landmark?'observation':stage)}</p>
  {!landmark&&stage==='completed'&&<p className="gf-request-done" data-wayfork-complete="" role="status">{word('done')}</p>}
  {failed&&<p className="gf-request-save-error" data-wayfork-save-error="" role="alert">{word('failed')}</p>}
  <footer>
   {action&&<button type="button" data-wayfork-action={action} onClick={()=>onAction(action)}>{word(action)}</button>}
   {!landmark&&(stage==='accepted'||stage==='observed')&&<button type="button" data-wayfork-action="abandon" onClick={()=>onAction('abandon')}>{word('abandon')}</button>}
   <button type="button" autoFocus data-wayfork-close="" onClick={onClose}>{word(!landmark&&stage==='offered'?'later':'back')}</button>
  </footer>
 </dialog>;
}
