import {useEffect,useRef} from 'react';
import type {LanguageMode} from '../../types';
import {requestWords} from './fantasiaVillageRequestData';
import {sluiceWords,type SluiceChoice,type SluiceTrial} from './fantasiaSluice';

export type SluiceFeedback='lightWrong'|'heavyWrong'|'lightOk'|'done'|'saveError'|null;

export function FantasiaSluiceDialog({lang,trial,feedback,onChoose,onClose}:{lang:LanguageMode;trial:SluiceTrial;feedback:SluiceFeedback;onChoose:(choice:SluiceChoice)=>void;onClose:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const dialog=ref.current;
  if(dialog&&!dialog.open)dialog.showModal();
  return ()=>{if(dialog?.open)dialog.close();};
 },[]);
 const w=(key:keyof typeof sluiceWords)=>requestWords(sluiceWords[key],lang);
 return <dialog ref={ref} className="gf-request-dialog gf-sluice-dialog" data-fantasia-sluice={feedback==='done'?'done':trial}
   aria-labelledby="gf-sluice-title" onCancel={e=>{e.preventDefault();onClose();}}>
  <div className="gf-sluice-body">
   <h2 id="gf-sluice-title">{w('enter')}</h2>
   {feedback!=='done'&&<p className="gf-request-body">{w(trial)}</p>}
   <div role="status">{feedback&&<p className={feedback==='saveError'?'gf-request-save-error':'gf-request-body'}>{w(feedback)}</p>}</div>
   {feedback!=='done'&&<div className="gf-sluice-choices">{(['deep','both'] as const).map(choice=>
    <button key={choice} type="button" data-fantasia-sluice-choice={choice} onClick={()=>onChoose(choice)}><span aria-hidden="true">{choice==='deep'?'━':'━ ╍'}</span> {w(choice)}</button>
   )}</div>}
  </div>
  <footer><button type="button" autoFocus data-fantasia-sluice-back="" onClick={onClose}>{w('back')}</button></footer>
 </dialog>;
}
