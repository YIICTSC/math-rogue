import React,{useEffect,useRef} from 'react';
import {FLIGHT_VERTICAL_REPEAT_MS} from './flightInput';

/** Repeated small flight steps, with independent pointer capture for multi-touch. */
export default function FlightVerticalButton({label,disabled,className,onStep,children}:{label:string;disabled?:boolean;className?:string;onStep:()=>void;children:React.ReactNode}){
 const held=useRef<number|null>(null),timer=useRef<ReturnType<typeof setInterval>|undefined>(undefined),latest=useRef({disabled,onStep});latest.current={disabled,onStep};
 const stop=()=>{held.current=null;if(timer.current!==undefined)clearInterval(timer.current);timer.current=undefined;};
 const start=(id:number)=>{if(held.current!==null||latest.current.disabled)return;held.current=id;latest.current.onStep();timer.current=setInterval(()=>{if(latest.current.disabled||document.hidden||document.querySelector('[role=dialog]'))stop();else latest.current.onStep();},FLIGHT_VERTICAL_REPEAT_MS);};
 useEffect(()=>{if(disabled)stop();},[disabled]);
 useEffect(()=>{const hidden=()=>{if(document.hidden)stop();};window.addEventListener('blur',stop);document.addEventListener('visibilitychange',hidden);return()=>{stop();window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',hidden);};},[]);
 const release=(e:React.PointerEvent<HTMLButtonElement>)=>{if(held.current===e.pointerId)stop();};
 return <button type="button" className={className} aria-label={label} disabled={disabled} style={{touchAction:'none'}}
 onPointerDown={e=>{if(e.button!==0||disabled||held.current!==null)return;e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);start(e.pointerId);}}
 onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onBlur={stop}
 onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();if(!e.repeat)start(-1);}}}
 onKeyUp={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();if(held.current===-1)stop();}}}
 onClick={e=>{e.stopPropagation();if(e.detail===0&&held.current===null&&!disabled)latest.current.onStep();}}>{children}</button>;
}
