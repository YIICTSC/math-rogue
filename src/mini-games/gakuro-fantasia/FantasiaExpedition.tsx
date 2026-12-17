import {useEffect,useRef,useState,type ReactNode} from 'react';
import './fantasiaExpedition.css';

export type ExpeditionTab={id:string;label:string;content:ReactNode};
export default function FantasiaExpedition({title,closeLabel,tabs,onClose}:{title:string;closeLabel:string;tabs:ExpeditionTab[];onClose:()=>void}){
  const [selected,setSelected]=useState(tabs[0]?.id);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const node=dialog.current;
    node?.showModal();
    return ()=>node?.close();
  },[]);
  return <dialog ref={dialog} className="gf-expedition" aria-labelledby="gf-expedition-title"
    onCancel={event=>{event.preventDefault();onClose();}}>
    <header><h2 id="gf-expedition-title">{title}</h2><button type="button" onClick={onClose}>{closeLabel}</button></header>
    <nav aria-label={title}>{tabs.map(tab=><button key={tab.id} type="button"
      aria-pressed={tab.id===selected} onClick={()=>setSelected(tab.id)}>{tab.label}</button>)}</nav>
    <div className="gf-expedition-content" data-fantasia-expedition-tab={selected}>
      {tabs.find(tab=>tab.id===selected)?.content}
    </div>
  </dialog>;
}
