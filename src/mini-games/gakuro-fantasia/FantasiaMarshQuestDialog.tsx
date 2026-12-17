import {useEffect,useId,useRef} from 'react';
import type {LanguageMode} from '../../types';
import {marshQuestCopy,marshQuestWords,type MarshQuestAction,type MarshQuestState,type MarshQuestSite} from './fantasiaMarshQuest';
import './fantasiaHousingHud.css';

export function FantasiaMarshQuestDialog({lang,site,state,notice,onAction,onClose}:{
  lang:LanguageMode;site:MarshQuestSite;state:MarshQuestState|undefined;notice:string;
  onAction:(action:MarshQuestAction)=>void;onClose:()=>void;
}){
 const dialog=useRef<HTMLDialogElement>(null),close=useRef<HTMLButtonElement>(null),title=useId();
 useEffect(()=>{
  const el=dialog.current;
  if(!el)return;
  if(!el.open)el.showModal();
  close.current?.focus({preventScroll:true});
  return ()=>{if(el.open)el.close();};
 },[]);
 const t=(copy:readonly [string,string,string])=>marshQuestWords(copy,lang);
 const c=marshQuestCopy,phase=state?.phase;
 const mainAction=phase==='started'?'investigate':'finish';
 return <dialog ref={dialog} className="gf-housing-dialog gf-marsh-quest" data-marsh-quest-dialog="" aria-labelledby={title}
   onCancel={e=>{e.preventDefault();onClose();}}>
   <div className="gf-housing-panel">
    <header><div>{t(c.sites[site])}</div><h2 id={title}>{t(c.title)}</h2></header>
    <div className="gf-housing-body">
     <p>{state?t(c.objective[state.route][state.phase]):t(c.offer)}</p>
     {!state&&<div className="gf-marsh-choices">
      {(['bell','light'] as const).map(route=><button key={route} type="button" data-marsh-quest-action={route} onClick={()=>onAction(route)}>
       <strong>{t(c.choices[route])}</strong><small>{t(c.objective[route].started)}</small>
      </button>)}</div>}
     {state?.phase==='done'&&<p className="gf-marsh-finished">{t(c.reward)}</p>}
     <p role="status" className="gf-housing-feedback" data-marsh-quest-notice="">{notice}</p>
    </div>
    <footer><div>
     <button type="button" ref={close} data-marsh-quest-action="close" onClick={onClose}>{t(c.close)}</button>
     {state&&(phase==='started'||phase==='proof')&&<button type="button" data-marsh-quest-action={mainAction}
        onClick={()=>onAction(mainAction)}>{t(c.action[state.route][phase])}</button>}
    </div></footer>
   </div>
 </dialog>;
}
