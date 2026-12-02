import React,{useEffect,useRef,type PointerEvent} from 'react';

const DEAD_ZONE=.18;

export default function IslandStick({label,disabled,walk}:{
 label:string;disabled:boolean;walk:(dx:number,dz:number)=>boolean;
}){
 const base=useRef<HTMLDivElement>(null),knob=useRef<HTMLSpanElement>(null);
 const pointer=useRef<number|null>(null),frame=useRef(0),next=useRef(0);
 const axes=useRef({x:0,z:0}),bias=useRef(0);
 const reset=()=>{
   const id=pointer.current;pointer.current=null;
   if(id!==null&&base.current?.hasPointerCapture(id))base.current.releasePointerCapture(id);
   cancelAnimationFrame(frame.current);frame.current=0;next.current=0;bias.current=0;
   axes.current={x:0,z:0};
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
   axes.current={x:x/divisor,z:z/divisor};
   if(knob.current)knob.current.style.transform=`translate3d(${axes.current.x*radius}px,${axes.current.z*radius}px,0)`;
 };
 const tick=(now:number)=>{
   if(pointer.current===null)return;
   const {x,z}=axes.current,tilt=Math.hypot(x,z);
   if(tilt<=DEAD_ZONE){next.current=0;bias.current=0;}
   else if(now>=next.current){
     const ax=Math.abs(x),az=Math.abs(z);
     if(Math.min(ax,az)<Math.max(ax,az)*.42){
       if(ax>=az)walk(Math.sign(x),0);else walk(0,Math.sign(z));
       bias.current=0;
     }else{
       // The world uses cardinal tiles. Alternate weighted steps so a
       // diagonal gesture never jumps across two blocked corners.
       bias.current+=ax/(ax+az);
       if(bias.current>=.5){
         bias.current-=1;
         if(!walk(Math.sign(x),0))walk(0,Math.sign(z));
       }else if(!walk(0,Math.sign(z)))walk(Math.sign(x),0);
     }
     next.current=now+250-(tilt-DEAD_ZONE)/(1-DEAD_ZONE)*105;
   }
   frame.current=requestAnimationFrame(tick);
 };
 const start=(event:PointerEvent<HTMLDivElement>)=>{
   if(disabled||pointer.current!==null||event.button!==0)return;
   event.preventDefault();
   pointer.current=event.pointerId;
   event.currentTarget.setPointerCapture(event.pointerId);
   event.currentTarget.dataset.active='true';
   update(event);
   tick(performance.now());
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
