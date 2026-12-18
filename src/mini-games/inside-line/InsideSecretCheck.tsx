import React, {useEffect, useRef, useState} from 'react';

type Props={topic?:string;role?:string;detail?:string;pinned?:boolean;t:(ja:string,en:string)=>string};

export function InsideSecretCheck({topic,role,detail,pinned=false,t}:Props){
 const [held,setHeld]=useState(false);
 const source=useRef<number|string|null>(null);
 const stop=()=>{source.current=null;setHeld(false);};
 useEffect(()=>{
  if(pinned)return;
  // Global release/blur also covers a touch leaving the button or a shortcut
  // switching tabs while a keyboard key is down.
  const pointerEnd=(e:PointerEvent)=>{if(source.current===e.pointerId)stop();};
  const keyEnd=(e:KeyboardEvent)=>{if(source.current===e.key)stop();};
  const events: [string,EventListener][]=[['pointerup',pointerEnd as EventListener],['pointercancel',pointerEnd as EventListener],['keyup',keyEnd as EventListener],['blur',stop]];
  for(const [name,listener] of events)window.addEventListener(name,listener);
  document.addEventListener('visibilitychange',stop);
  return ()=>{
   for(const [name,listener] of events)window.removeEventListener(name,listener);
   document.removeEventListener('visibilitychange',stop);
  };
 },[pinned]);
 if(pinned)return <div className="inl-secret-check inl-secret-static" data-testid="inside-secret-preview" role="group" aria-label={t('確認','Confirmation')}>
   <span>{t('確認','Confirmation')}</span>
   {topic&&<strong data-testid="inside-topic">{topic}</strong>}
   {role&&<strong data-testid="inside-held-role">{role}</strong>}
 </div>;
 return <button type="button" className="inl-secret-check" data-testid="inside-secret-check"
   aria-label={t('押している間だけ確認内容を表示','Hold to reveal confirmation')} aria-expanded={held}
   onPointerDown={e=>{
    if(e.button!==0||!e.isPrimary||source.current!==null)return;
    source.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);setHeld(true);
   }}
   onPointerUp={stop} onLostPointerCapture={stop} onPointerCancel={stop} onBlur={stop}
   onContextMenu={e=>e.preventDefault()}
   onKeyDown={e=>{
    if(e.key!==' '&&e.key!=='Enter')return;
    e.preventDefault();
    if(source.current!==null||e.repeat)return;
    source.current=e.key;setHeld(true);
   }}
   onKeyUp={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();stop();}}}>
   <span>{t('確認','Confirmation')}</span>
   {held&&topic&&<strong data-testid="inside-topic">{topic}</strong>}
   {held&&role&&<strong data-testid="inside-held-role">{role}</strong>}
   {held&&detail&&<strong data-testid="inside-private-clue">{detail}</strong>}
   <small>{held?t('離すと非表示','Release to hide'):t('表示する（押している間だけ）','Hold to show')}</small>
 </button>;
}
