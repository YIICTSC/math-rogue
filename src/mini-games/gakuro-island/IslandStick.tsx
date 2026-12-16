import React,{useEffect,useLayoutEffect,useRef,useState,type PointerEvent} from 'react';

import {stickMoveVector} from './freeMovement';

type Hold={kind:'pointer'|'touch';id:number;x:number;z:number;radius:number;capture?:HTMLElement};
const buttonSelector='button,a[href],input,select,textarea,label,summary,[role=button],[role=link],[contenteditable]:not([contenteditable=false])';

export default function IslandStick({label,disabled,onVector}:{
 label:string;disabled:boolean;onVector:(x:number,z:number)=>void;
}){
 const anchor=useRef<HTMLSpanElement>(null),base=useRef<HTMLDivElement>(null),knob=useRef<HTMLSpanElement>(null);
 const [host,setHost]=useState<HTMLElement|null>(null);
 const field=host?.matches('.gakuro-island')??false;
 const held=useRef<Hold|null>(null);
 const emit=useRef(onVector);emit.current=onVector;
 const inactive=useRef(disabled);inactive.current=disabled;
 const reset=()=>{
   const input=held.current;held.current=null;
   if(input?.kind==='pointer'&&input.capture?.hasPointerCapture(input.id))input.capture.releasePointerCapture(input.id);
   emit.current(0,0);
   const el=base.current;
   if(el){el.dataset.active='false';el.style.removeProperty('--island-stick-x');el.style.removeProperty('--island-stick-y');}
   if(knob.current)knob.current.style.transform='';
 };
 useLayoutEffect(()=>{
   const el=anchor.current;
   const sheet=el?.closest<HTMLElement>('.island-sheet[role=dialog]');
   setHost(sheet?(sheet.hasAttribute('data-island-interior')?sheet:null):el?.closest<HTMLElement>('.gakuro-island[data-island-phase=field]')??null);
 },[]);
 useEffect(()=>{
   window.addEventListener('island:facility-controls-reset',reset);
   window.addEventListener('blur',reset);
   window.addEventListener('pagehide',reset);
   window.addEventListener('resize',reset);
   document.addEventListener('visibilitychange',reset);
   return()=>{window.removeEventListener('island:facility-controls-reset',reset);window.removeEventListener('blur',reset);window.removeEventListener('pagehide',reset);window.removeEventListener('resize',reset);document.removeEventListener('visibilitychange',reset);reset();};
 },[]);
 useEffect(()=>{if(disabled)reset();},[disabled]);
 const update=(clientX:number,clientY:number)=>{
   const input=held.current;
   if(!input)return;
   const x=(clientX-input.x)/input.radius,z=(clientY-input.z)/input.radius;
   const divisor=Math.max(1,Math.hypot(x,z));
   const move=stickMoveVector(x,z);
   if(knob.current)knob.current.style.transform=`translate3d(${x/divisor*input.radius}px,${z/divisor*input.radius}px,0)`;
   emit.current(move.x,move.z);
 };
 const begin=(kind:Hold['kind'],id:number,x:number,y:number,rect:DOMRect,floating:boolean,capture?:HTMLElement)=>{
   const el=base.current;if(!el)return;
   held.current={kind,id,x:floating?x:rect.left+rect.width/2,z:floating?y:rect.top+rect.height/2,
    radius:Math.max(1,Math.min(rect.width,rect.height)*.31),capture};
   if(capture)try{capture.setPointerCapture(id);}catch{/* document listeners still release outside the pad */}
   if(floating){
    el.style.setProperty('--island-stick-x',x+'px');
    el.style.setProperty('--island-stick-y',y+'px');
   }
   el.dataset.active='true';
   update(x,y);
 };
 useEffect(()=>{
   if(!host)return;
   const enabled=()=>!inactive.current&&!host.closest('[inert],[aria-hidden=true]');
   const clearIfInactive=()=>{if(!enabled()&&held.current)reset();};
   const eligible=(event:Event,x:number,y:number,touch:boolean)=>{
    if(!enabled()||held.current||!(event.target instanceof Element)||
       event.target.closest(buttonSelector)||event.target.closest('[data-island-no-movement]'))return null;
    const rect=base.current?.getBoundingClientRect();
    if(!rect||rect.width<1||rect.height<1)return null;
    // The lower-left zone leaves the top, right, and actual controls free for taps or scrolling.
    const width=touch?Math.min(host.clientWidth*.5,Math.max(rect.width*1.85,154)):rect.width;
    const height=touch?Math.min(host.clientHeight*.5,Math.max(rect.height*1.65,138)):rect.height;
    return x>=rect.left&&x<=rect.left+width&&y>=rect.bottom-height&&y<=rect.bottom?rect:null;
   };
   const touchStart=(event:TouchEvent)=>{
    for(const t of Array.from(event.changedTouches)){
     const rect=eligible(event,t.clientX,t.clientY,true);
     if(!rect||!event.cancelable)continue;
     event.preventDefault(); // Keeping touch-action on buttons/scrolling areas intact is intentional.
     begin('touch',t.identifier,t.clientX,t.clientY,rect,true);
     break;
    }
   };
   const activeTouch=(event:TouchEvent)=>{
    const input=held.current;
    return input?.kind==='touch'?Array.from(event.changedTouches).find(t=>t.identifier===input.id):undefined;
   };
   const touchMove=(event:TouchEvent)=>{
    if(!enabled()){clearIfInactive();return;}
    const t=activeTouch(event);
    if(t){if(event.cancelable)event.preventDefault();update(t.clientX,t.clientY);}
   };
   const touchEnd=(event:TouchEvent)=>{
    const input=held.current;if(input?.kind==='touch'&&
     (activeTouch(event)||!Array.from(event.touches).some(t=>t.identifier===input.id)))reset();
   };
   const pointerStart=(event:globalThis.PointerEvent)=>{
    if(event.pointerType==='touch'||event.button!==0)return;
    const rect=eligible(event,event.clientX,event.clientY,false);
    if(rect){event.preventDefault();begin('pointer',event.pointerId,event.clientX,event.clientY,rect,true,host);}
   };
   const activePointer=(event:globalThis.PointerEvent)=>held.current?.kind==='pointer'&&held.current.id===event.pointerId;
   const pointerMove=(event:globalThis.PointerEvent)=>{
    if(!enabled()){clearIfInactive();return;}
    if(activePointer(event))update(event.clientX,event.clientY);
   };
   const pointerEnd=(event:globalThis.PointerEvent)=>{if(activePointer(event))reset();};
   const inert=new MutationObserver(clearIfInactive);
   inert.observe(host,{attributes:true,attributeFilter:['inert','aria-hidden']});
   host.addEventListener('touchstart',touchStart,{capture:true,passive:false});
   host.addEventListener('pointerdown',pointerStart,true);
   host.addEventListener('lostpointercapture',pointerEnd);
   window.addEventListener('touchmove',touchMove,{passive:false});
   window.addEventListener('touchend',touchEnd);
   window.addEventListener('touchcancel',touchEnd);
   window.addEventListener('pointermove',pointerMove);
   window.addEventListener('pointerup',pointerEnd);
   window.addEventListener('pointercancel',pointerEnd);
   return()=>{
    inert.disconnect();
    host.removeEventListener('touchstart',touchStart,true);
    host.removeEventListener('pointerdown',pointerStart,true);
    host.removeEventListener('lostpointercapture',pointerEnd);
    window.removeEventListener('touchmove',touchMove);
    window.removeEventListener('touchend',touchEnd);
    window.removeEventListener('touchcancel',touchEnd);
    window.removeEventListener('pointermove',pointerMove);
    window.removeEventListener('pointerup',pointerEnd);
    window.removeEventListener('pointercancel',pointerEnd);
    reset();
   };
 },[host]);
 const startPinned=(event:PointerEvent<HTMLDivElement>)=>{
   if(disabled||held.current||event.button!==0)return;
   event.preventDefault();
   begin('pointer',event.pointerId,event.clientX,event.clientY,event.currentTarget.getBoundingClientRect(),false,event.currentTarget);
 };
 const stopPinned=(event:PointerEvent<HTMLDivElement>)=>{if(event.pointerId===held.current?.id)reset();};
 const pad=<div ref={base} className={'island-stick'+(host?' island-stick-floating':'')} role="group" aria-label={label}
   aria-disabled={disabled} data-island-stick data-active="false" data-island-stick-floating={host?'true':undefined}
   onPointerDown={host?undefined:startPinned}
   onPointerMove={host?undefined:event=>{if(event.pointerId===held.current?.id)update(event.clientX,event.clientY);}}
   onPointerUp={host?undefined:stopPinned} onPointerCancel={host?undefined:stopPinned} onLostPointerCapture={host?undefined:stopPinned}
   onContextMenu={event=>event.preventDefault()}>
   <span aria-hidden="true" className="island-stick-ring"/>
   <span aria-hidden="true" ref={knob} className="island-stick-knob"/>
 </div>;
 return <><span hidden={!field} ref={anchor} className={field?'island-stick-slot':undefined} aria-hidden="true"/>{pad}</>;
}
