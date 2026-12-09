import {createContext,useContext,useEffect,useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight,BookOpen,Check,ChevronDown,ChevronUp,Coins,Footprints,Leaf,X,Zap} from 'lucide-react';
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

const movementKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const parkRoomControls=()=>{
 for(const code of movementKeys)window.dispatchEvent(new KeyboardEvent('keyup',{code}));
 window.dispatchEvent(new Event('island:facility-controls-reset'));
};

export function IslandFacilityMenu({lang,rows,nearby,closed,children,preview,initial,status}:{
 lang:Lang;rows:readonly (string|MenuRow)[];nearby?:number;closed?:boolean;children:(index:number)=>ReactNode;preview?:(index:number)=>ReactNode;initial?:number;status?:ReactNode;
}){
 const [picked,setSelection]=useState<number|undefined>(initial),id=useId();
 const selection=picked!==undefined&&picked<rows.length?picked:undefined;
 const row=selection===undefined?undefined:rows[selection];
 const [pages,setPages]=useState({prev:false,next:false});
 const section=useRef<HTMLElement>(null),dialog=useRef<HTMLDialogElement>(null);
 const panel=useRef<HTMLDivElement>(null),returnFocus=useRef<HTMLElement|null>(null);
 const contextButton=useRef<HTMLButtonElement>(null);
 const open=selection!==undefined;
 const nearbyChoice=nearby!==undefined?nearby:rows.length?0:-1;
 const defaultChoice=nearbyChoice>=0?nearbyChoice:0;
 const choiceName=(r:string|MenuRow|undefined)=>typeof r==='string'?r:r?.label??'';
 const only=rows.length===1?rows[0]:undefined;
 const title=choiceName(row),location=translate(lang,'施設でできること','Facility actions','しせつで できること');
 const close=()=>setSelection(undefined);
 const select=(i:number,trigger?:HTMLElement)=>{
   if(!open)returnFocus.current=trigger??(document.activeElement instanceof HTMLElement?document.activeElement:null);
   setSelection(i);
 };
 useLayoutEffect(()=>{
  const el=dialog.current;if(!el)return;
  if(open&&!el.open){
   parkRoomControls();el.showModal();
  }else if(!open&&el.open){
   el.close();parkRoomControls();
   // Both copies of the choice list live in the same room. Restore the equivalent
   // control if its original copy was replaced by the full-screen version.
   const prior=returnFocus.current;
   if(prior?.isConnected)prior.focus({preventScroll:true});
   else {
    const key=prior?.getAttribute('data-island-service');
    const equivalent=key?Array.from(section.current?.querySelectorAll<HTMLButtonElement>('[data-island-service]')??[])
      .find(button=>button.dataset.islandService===key&&!button.closest('dialog')):undefined;
    (equivalent??contextButton.current)?.focus({preventScroll:true});
   }
   returnFocus.current=null;
  }
 },[open]);
 useEffect(()=>{
  if(open||nearbyChoice<0||closed)return;
  const key=(e:KeyboardEvent)=>{
   if(e.code!=='KeyE'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||!section.current
      ||section.current.closest('[inert],[aria-hidden=true]')
      ||document.querySelector('dialog[open]')
      ||e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable=true]'))return;
   const rooms=Array.from(document.querySelectorAll<HTMLElement>('[data-island-service-menu]')).filter(n=>n.getClientRects().length>0);
   if(rooms[0]!==section.current)return;
   e.preventDefault();select(nearbyChoice,contextButton.current??undefined);
  };
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[open,nearbyChoice,closed]);
 useLayoutEffect(()=>{
  const body=panel.current;if(!open||!body)return;
  body.scrollTop=0;
  const update=()=>{
   const prev=body.scrollTop>2,next=body.scrollHeight-body.clientHeight-body.scrollTop>2;
   setPages(old=>old.prev===prev&&old.next===next?old:{prev,next});
  };
  update();
  const ro=typeof ResizeObserver==='function'?new ResizeObserver(update):undefined;
  ro?.observe(body);if(body.firstElementChild)ro?.observe(body.firstElementChild);
  body.addEventListener('scroll',update,{passive:true});
  return()=>{body.removeEventListener('scroll',update);ro?.disconnect();};
 },[open,selection]);
 const page=(direction:number)=>{
  const body=panel.current;if(!body)return;
  body.scrollBy({top:direction*Math.max(80,body.clientHeight-42),behavior:'instant'});
 };
 const choices=(inside:boolean)=><div className="island-service-options" aria-label={location}>{rows.map((option,i)=>{
   const {id:key,label,icon}=typeof option==='string'?{id:String(i),label:option,icon:undefined}:option;
   const active=selection===i,here=nearby===i&&!closed;
   return <button key={key??i} type="button" data-island-service={key??i} aria-expanded={active}
    aria-haspopup={inside?undefined:'dialog'} aria-controls={id+'-details'} onClick={e=>select(i,e.currentTarget)}>
    <span className="island-service-icon" aria-hidden="true">{icon??(nearby!==undefined?i+1:<Leaf size={15}/>)}</span>
    <span className="island-service-label">{label}{here&&<small><Check size={13}/>{translate(lang,'目の前','Nearby','めのまえ')}</small>}</span>
    {active?<Check size={16} aria-hidden="true"/>:<ArrowRight size={16} aria-hidden="true"/>}
   </button>;
  })}</div>;
 return <section ref={section} className="island-service-menu" data-island-service-menu aria-label={location}>
  {!open&&<>
   <button ref={contextButton} type="button" className="island-service-prompt island-service-interact" data-island-service-interact
    disabled={!rows.length} aria-haspopup="dialog"
    data-island-service={only===undefined?undefined:typeof only==='string'?0:only.id??0} aria-expanded={false}
    onClick={e=>select(defaultChoice,e.currentTarget)}>
    <span><Leaf size={17} aria-hidden="true"/></span>
    {only!==undefined?choiceName(only):nearby!==undefined&&nearbyChoice>=0?choiceName(rows[nearbyChoice])+' · '+translate(lang,'調べる','Interact','しらべる'):translate(lang,'何をしますか？','What would you like to do?','なにを する？')}
    {nearbyChoice>=0&&!closed&&<kbd>E</kbd>}
   </button>
   {rows.length>1&&choices(false)}
   {status}
  </>}
  <dialog ref={dialog} className="island-service-dialog" data-island-service-dialog aria-labelledby={id+'-heading'} aria-modal="true" data-gamepad-modal
   onCancel={e=>{e.preventDefault();close();}}
   onKeyDown={e=>{
    e.stopPropagation();
    if(e.key==='Escape'&&!e.defaultPrevented&&!e.currentTarget.querySelector('dialog[open]')){e.preventDefault();close();}
   }}>
   <header className="island-service-header">
    <div><small>{location}</small><h3 id={id+'-heading'}>{title}</h3></div>
    <button type="button" className="island-service-close" data-island-service-close autoFocus onClick={close}>
     <X size={19} aria-hidden="true"/><span>{translate(lang,'施設に戻る','Back to room','しせつに もどる')}</span>
    </button>
   </header>
   <div className="island-service-layout" data-facility-has-tabs={rows.length>1}>
    {open&&rows.length>1&&<nav className="island-service-tabs" aria-label={location}>{choices(true)}</nav>}
    <div className="island-service-scroll" ref={panel} role="region" tabIndex={0} aria-labelledby={id+'-heading'}>
     <div className="island-service-details" id={id+'-details'} hidden={!open}>
      {open&&(nearby!==undefined&&nearby!==selection&&!closed&&!(typeof row==='object'&&row.independent)?
       <>{preview?.(selection)}<p className="island-service-walk"><Footprints size={17}/>{translate(lang,'施設に戻って、売り場や窓口の前まで歩くと操作できます。','Go back to the room and walk up to this display or counter to use it.','しせつに もどって、うりばや まどぐちの まえまで あるこう。')}</p></>:children(selection))}
     </div>
    </div>
   </div>
   {(pages.prev||pages.next||open&&status)&&<footer className="island-service-footer">
    <div className="island-service-status">{open&&status}</div>
    {(pages.prev||pages.next)&&<div className="island-service-paging">
     <button type="button" disabled={!pages.prev} onClick={()=>page(-1)} aria-label={translate(lang,'前の内容','Previous content','まえの ないよう')}><ChevronUp size={17}/></button>
     <button type="button" disabled={!pages.next} onClick={()=>page(1)} aria-label={translate(lang,'次の内容','Next content','つぎの ないよう')}><ChevronDown size={17}/></button>
    </div>}
   </footer>}
  </dialog>
 </section>;
}

/** A single exhibit, tool or counter can use the same full-viewport surface without tabs. */
export function IslandFacilityInspection({lang,title,back,onClose,action,children}:{
 lang:Lang;title:string;back?:string;onClose:()=>void;action?:ReactNode;children:ReactNode;
}){
 const dialog=useRef<HTMLDialogElement>(null),id=useId();
 useLayoutEffect(()=>{
  const el=dialog.current;if(!el)return;
  parkRoomControls();
  if(!el.open)el.showModal();
  return()=>{if(el.open)el.close();parkRoomControls();};
 },[]);
 return <dialog ref={dialog} className="island-service-dialog" data-island-service-dialog data-facility-inspection data-gamepad-modal
  aria-modal="true" aria-labelledby={id}
  onCancel={e=>{e.preventDefault();onClose();}}
  onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();onClose();}}}>
  <header className="island-service-header">
   <div><small>{translate(lang,'施設でできること','Facility actions','しせつで できること')}</small><h3 id={id}>{title}</h3></div>
   <button type="button" className="island-service-close" data-island-service-close autoFocus onClick={onClose}>
    <X size={19} aria-hidden="true"/>{back??translate(lang,'施設に戻る','Back to room','しせつに もどる')}
   </button>
  </header>
  <div className="island-service-layout">
   <div className="island-service-scroll" role="region" tabIndex={0} aria-labelledby={id}>
    <div className="island-service-details">{children}</div>
   </div>
  </div>
  {action&&<footer className="island-service-footer island-inspection-action">{action}</footer>}
 </dialog>;
}
