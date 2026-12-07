import {createContext,useContext,useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight,BookOpen,Check,ChevronDown,Coins,Footprints,Leaf,X,Zap} from 'lucide-react';
import './islandFacilityMenu.css';

type Lang=0|1|2;
type MenuRow={id?:string;label:string;icon?:ReactNode;independent?:boolean};
const translate=(lang:Lang,...strings:[string,string,string])=>strings[lang];
export const IslandFacilityNotesTarget=createContext<HTMLDivElement|null>(null);
export function IslandFacilityNotes({children}:{children:ReactNode}){
 const target=useContext(IslandFacilityNotesTarget);
 return target?createPortal(children,target):null;
}
export function IslandFacilityNotebook({open,onClose,onTarget,title,lang,coins,energy}:{
 open:boolean;onClose:()=>void;onTarget:(el:HTMLDivElement|null)=>void;title:string;lang:Lang;coins:number;energy:number
}){
 const dialog=useRef<HTMLDialogElement>(null),id=useId();
 useLayoutEffect(()=>{
  const el=dialog.current;
  if(!el)return;
  if(open&&!el.open)el.showModal();
  if(!open&&el.open)el.close();
 },[open]);
 return <dialog ref={dialog} className="island-facility-notebook" data-island-facility-notebook aria-labelledby={id}
  onCancel={e=>{e.preventDefault();onClose();}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();onClose();}e.stopPropagation();}}
  onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
  <div className="island-notebook-paper">
   <div className="island-notebook-heading">
    <BookOpen size={23} aria-hidden="true"/>
    <div><small>{translate(lang,'施設の手帳','Facility notebook','しせつの てちょう')}</small><h3 id={id}>{title}</h3></div>
    <button type="button" onClick={onClose} aria-label={translate(lang,'手帳を閉じる','Close notebook','てちょうを とじる')}><X size={20}/></button>
   </div>
   <div className="island-notebook-balance">
    <span><Coins size={16}/>{translate(lang,'島コイン','Island coins','しまコイン')} <b>{coins}</b></span>
    <span><Zap size={16}/>{translate(lang,'エネルギー','Energy','エネルギー')} <b>{energy}</b></span>
   </div>
   <div className="island-notebook-entries" ref={onTarget}/>
  </div>
 </dialog>;
}

export function IslandFacilityMenu({lang,rows,nearby,closed,children,preview,initial}:{
 lang:Lang;rows:readonly (string|MenuRow)[];nearby?:number;closed?:boolean;children:(index:number)=>ReactNode;preview?:(index:number)=>ReactNode;initial?:number
}){
 const [picked,setSelection]=useState<number|undefined>(initial),id=useId();
 const selection=picked!==undefined&&picked<rows.length?picked:undefined;
 const row=selection===undefined?undefined:rows[selection];
 return <section className="island-service-menu" data-island-service-menu aria-labelledby={id}>
  <div className="island-service-prompt" id={id}><span><Leaf size={17} aria-hidden="true"/></span>{translate(lang,'何をしますか？','What would you like to do?','なにを する？')}</div>
  <div className="island-service-options">{rows.map((row,i)=>{
   const {id:key,label,icon}=typeof row==='string'?{id:String(i),label:row,icon:undefined}:row;
   const active=selection===i,here=nearby===i&&!closed;
   return <button key={key??i} type="button" data-island-service={key??i} aria-expanded={active} aria-controls={id+'-details'}
    onClick={()=>{setSelection(active?undefined:i);}}>
    <span className="island-service-icon" aria-hidden="true">{icon??(nearby!==undefined?i+1:<Leaf size={15}/>)}</span>
    <span className="island-service-label">{label}{here&&<small><Check size={13}/>{translate(lang,'目の前','Nearby','めのまえ')}</small>}</span>
    {active?<ChevronDown size={17} aria-hidden="true"/>:<ArrowRight size={17} aria-hidden="true"/>}
   </button>;
  })}</div>
  <div className="island-service-details" id={id+'-details'} hidden={selection===undefined}>
   {selection!==undefined&&(nearby!==undefined&&nearby!==selection&&!closed&&!(typeof row==='object'&&row.independent)?
    <>{preview?.(selection)}<p className="island-service-walk"><Footprints size={17}/>{translate(lang,'この売り場や窓口の前まで歩くと、ここで操作できます。','Walk to this display or counter to use it here.','この うりばや まどぐちの まえまで あるくと、ここで そうさ できるよ。')}</p></>:children(selection))}
  </div>
 </section>;
}
