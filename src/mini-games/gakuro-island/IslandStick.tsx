import React,{useEffect,useRef,type PointerEvent} from 'react';

import {stickMoveVector} from './freeMovement';

export default function IslandStick({label,disabled,onVector}:{
 label:string;disabled:boolean;onVector:(x:number,z:number)=>void;
}){
 const base=useRef<HTMLDivElement>(null),knob=useRef<HTMLSpanElement>(null);
 const pointer=useRef<number|null>(null);
 const emit=useRef(onVector);emit.current=onVector;
 const reset=()=>{
   const id=pointer.current;pointer.current=null;
   if(id!==null&&base.current?.hasPointerCapture(id))base.current.releasePointerCapture(id);
   emit.current(0,0);
   if(base.current)base.current.dataset.active='false';
   if(knob.current)knob.current.style.transform='';
 };
 useEffect(()=>{
   window.addEventListener('blur',reset);
   window.addEventListener('pagehide',reset);
   document.addEventListener('visibilitychange',reset);
   return()=>{window.removeEventListener('blur',reset);window.removeEventListener('pagehide',reset);document.removeEventListener('visibilitychange',reset);reset();};
 },[]);
 useEffect(()=>{if(disabled)reset();},[disabled]);
 const update=(event:PointerEvent<HTMLDivElement>)=>{
   const {left,top,width,height}=event.currentTarget.getBoundingClientRect();
   const radius=Math.min(width,height)*.31;
   const x=(event.clientX-left-width/2)/radius,z=(event.clientY-top-height/2)/radius;
   const divisor=Math.max(1,Math.hypot(x,z));
   const shown={x:x/divisor,z:z/divisor},move=stickMoveVector(x,z);
   if(knob.current)knob.current.style.transform=`translate3d(${shown.x*radius}px,${shown.z*radius}px,0)`;
   emit.current(move.x,move.z);
 };
 const start=(event:PointerEvent<HTMLDivElement>)=>{
   if(disabled||pointer.current!==null||event.button!==0)return;
   event.preventDefault();
   pointer.current=event.pointerId;
   event.currentTarget.setPointerCapture(event.pointerId);
   event.currentTarget.dataset.active='true';
   update(event);
 };
 const stop=(event:PointerEvent<HTMLDivElement>)=>{if(event.pointerId===pointer.current)reset();};
 return <div ref={base} className="island-stick" role="group" aria-label={label} aria-disabled={disabled}
   data-island-stick data-active="false" onPointerDown={start}
   onPointerMove={event=>{if(event.pointerId===pointer.current)update(event);}}
   onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
   onContextMenu={event=>event.preventDefault()}>
   <span aria-hidden="true" className="island-stick-ring"/>
   <span aria-hidden="true" ref={knob} className="island-stick-knob"/>
 </div>;
}
