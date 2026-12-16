import {useEffect,useRef} from 'react';
import type {LanguageMode} from '../../types';
import {requestWords} from './fantasiaVillageRequestData';
import {fieldTrainingWords} from './fantasiaTrainingEntry';

import {ruinEncounterWords} from './fantasiaRuinEncounter';

export function FantasiaTrainingEntryDialog({lang,onConfirm,onClose,ruin=false}:{
 lang:LanguageMode;onConfirm:()=>void;onClose:()=>void;ruin?:boolean;
}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const dialog=ref.current;
  if(dialog&&!dialog.open)dialog.showModal();
  return ()=>{if(dialog?.open)dialog.close();};
 },[]);
 const words=ruin?ruinEncounterWords:fieldTrainingWords;
 const text=(copy:readonly [string,string,string])=>requestWords(copy,lang);
 return <dialog ref={ref} className="gf-request-dialog" data-fantasia-training-entry={ruin?undefined:''} data-fantasia-ruin-entry={ruin?'':undefined}
  aria-labelledby="gf-training-entry-title" onCancel={event=>{event.preventDefault();onClose();}}>
  <h2 id="gf-training-entry-title">{text(words.title)}</h2>
  <p className="gf-request-body">{text(words.body)}</p>
  <footer>
   <button type="button" data-fantasia-training-cancel="" autoFocus onClick={onClose}>{text(fieldTrainingWords.cancel)}</button>
   <button type="button" data-fantasia-training-confirm="" onClick={onConfirm}>{text(words.enter)}</button>
  </footer>
 </dialog>;
}
