import React,{useEffect,useRef,useState} from 'react';
import {ArrowUp,Octagon} from 'lucide-react';
import {type LanguageMode} from '../../types';
import {sandboxText} from '../MachineryInspector';
import type {RoadPedal} from './roadPedalInput';

type Held=(pedal:RoadPedal,pressed:boolean,cancelled?:boolean)=>void;
function Pedal({label,pedal,disabled,hold}:{label:string;pedal:RoadPedal;disabled:boolean;hold:Held}){
 const owner=useRef<number|'key'|'synthetic'|undefined>(undefined);
 const pulse=useRef<number|undefined>(undefined);
 const [pressed,renderPressed]=useState(false);
 const finish=useRef(hold);finish.current=hold;
 const release=(cancelled=false)=>{
  window.clearTimeout(pulse.current);pulse.current=undefined;
  if(owner.current===undefined)return;
  owner.current=undefined;renderPressed(false);finish.current(pedal,false,cancelled);
 };
 useEffect(()=>{
  const cancel=()=>release(true);
  if(disabled)cancel();
  window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',cancel);
  return ()=>{cancel();window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',cancel);};
 },[disabled,pedal]);
 const press=(id:number|'key'|'synthetic')=>{
  if(owner.current!==undefined||disabled)return false;
  owner.current=id;renderPressed(true);finish.current(pedal,true);return true;
 };
 const glyph=pedal==='accelerator'?<ArrowUp size={19} aria-hidden="true"/>:<Octagon size={19} aria-hidden="true"/>;
 const end=(event:React.PointerEvent<HTMLButtonElement>,cancelled=false)=>{
  if(owner.current!==event.pointerId)return;
  release(cancelled);
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
 };
 return <button type="button" data-testid={'earth-road-pedal-'+pedal} data-pressed={String(pressed)}
   disabled={disabled} className={'earth-road-pedal earth-road-pedal--'+pedal}
   onPointerDown={event=>{if(event.button!==0||!press(event.pointerId))return;event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);}}
   onPointerUp={event=>end(event)} onPointerCancel={event=>end(event,true)} onLostPointerCapture={event=>end(event,true)}
   onKeyDown={event=>{if(event.key!==' '&&event.key!=='Enter')return;event.preventDefault();event.stopPropagation();if(!event.repeat)press('key');}}
   onKeyUp={event=>{if(event.key!==' '&&event.key!=='Enter')return;event.preventDefault();event.stopPropagation();if(owner.current==='key')release();}}
   onBlur={()=>{if(owner.current==='key')release(true);}}
   onClick={event=>{if(event.detail===0&&press('synthetic'))pulse.current=window.setTimeout(()=>release(),180);}}>
   {glyph}<b>{label}</b>
 </button>;
}
export default function RoadPedals({languageMode,disabled,hold}:{languageMode?:LanguageMode;disabled:boolean;hold:Held}){
 const L=(ja:string,en:string,hi:string)=>sandboxText(languageMode,ja,en,hi);
 return <section className="earth-road-pedals" role="group" aria-label={L('運転ペダル','Driving pedals','うんてんペダル')} onPointerDown={event=>event.stopPropagation()}>
   <div className="earth-road-pedal-row">
    <Pedal pedal="brake" disabled={disabled} hold={hold} label={L('ブレーキ','Brake','ブレーキ')}/>
    <Pedal pedal="accelerator" disabled={disabled} hold={hold} label={L('アクセル','Accelerator','アクセル')}/>
   </div>
   <small>{L('停止後、ブレーキを押し直すとバック','After stopping, release and press Brake again to reverse.','とまってから、ブレーキを おしなおすと バック')}</small>
 </section>;
}
