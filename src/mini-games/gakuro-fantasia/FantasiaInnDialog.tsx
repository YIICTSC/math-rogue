import {useEffect,useRef} from 'react';
import type {LanguageMode} from '../../types';
import {fantasiaInnWords as words} from './fantasiaInn';
import {requestWords} from './fantasiaVillageRequestData';

export type InnStatus='offer'|'failed'|'foreign'|'rested';
export function FantasiaInnDialog({lang,status,onConfirm,onClose}:{
 lang:LanguageMode;status:InnStatus;onConfirm:()=>void;onClose:()=>void;
}){
 const ref=useRef<HTMLDialogElement>(null);
 const back=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  const dialog=ref.current;
  if(dialog&&!dialog.open)dialog.showModal();
  return ()=>{if(dialog?.open)dialog.close();};
 },[]);
 useEffect(()=>{if(status==='rested'||status==='foreign')back.current?.focus();},[status]);
 const text=(copy:readonly [string,string,string])=>requestWords(copy,lang);
 return <dialog ref={ref} className="gf-request-dialog" data-fantasia-inn={status}
  aria-labelledby="gf-inn-title" onCancel={event=>{event.preventDefault();onClose();}}>
  <h2 id="gf-inn-title">{text(words.interact)}</h2>
  <p className="gf-request-body">{text(words.offer)}</p>
  {status!=='offer'&&<p className={status==='rested'?'gf-request-done':'gf-request-save-error'} role="status">{text(words[status])}</p>}
  <footer>
   <button ref={back} type="button" data-fantasia-close-inn="" autoFocus onClick={onClose}>
    {text(status==='rested'?words.back:words.cancel)}
   </button>
   {(status==='offer'||status==='failed')&&<button type="button" data-fantasia-rest="" onClick={onConfirm}>{text(words.confirm)}</button>}
  </footer>
 </dialog>;
}
