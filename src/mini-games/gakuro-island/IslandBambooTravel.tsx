import type {IslandReward} from './islandActionFeedback';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Leaf,Ship,TreePalm} from 'lucide-react';
import IslandStick from './IslandStick';
import {IslandBambooScene} from './IslandBambooScene';
import {bambooMap} from './islandBambooExpedition';
import type {IslandState} from './engine';
import './islandBambooTravel.css';

type Lang=0|1|2;
type Confirm='return'|'abandon';
type Props={
 reward?:IslandReward;lang:Lang;trip:NonNullable<IslandState['bambooExpedition']['active']>;lowQuality:boolean;
 notice:string;leftBehind:number;onMove:(dx:number,dz:number)=>void;onGather:(id:string)=>void;
 onReturn:(confirm:boolean)=>'done'|'confirm'|'failed';onAbandon:()=>boolean;onSaveAndLeave:()=>void;
};
const direction:Record<string,[number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowDown:[0,1],KeyS:[0,1],ArrowRight:[1,0],KeyD:[1,0]};
export function IslandBambooTravel({lang,trip,lowQuality,notice,leftBehind,onMove,onGather,onReturn,onAbandon,onSaveAndLeave,reward}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [confirm,setConfirm]=useState<Confirm|null>(null);
 const map=useMemo(()=>bambooMap(trip.key),[trip.key]);
 const gathered=useMemo(()=>new Set(trip.picked),[trip.picked]);
 const atDock=trip.position.x===map.dock.x&&trip.position.z===map.dock.z;
 const harvest=map.harvests.find(s=>s.approach.x===trip.position.x&&s.approach.z===trip.position.z&&!gathered.has(s.id));
 const vector=useRef({x:0,z:0}), travel=useRef<HTMLElement>(null), confirmCancel=useRef<HTMLButtonElement>(null);
 const handlers=useRef({onMove,onGather,confirm,harvest});
 handlers.current={onMove,onGather,confirm,harvest};
 useEffect(()=>{travel.current?.focus();},[]);
 useEffect(()=>{if(confirm){vector.current={x:0,z:0};confirmCancel.current?.focus();}},[confirm]);
 useEffect(()=>{
  const keys=(event:KeyboardEvent)=>{
   if(event.altKey||event.ctrlKey||event.metaKey)return;
   const current=handlers.current;
   if(event.key==='Escape'&&current.confirm){event.preventDefault();setConfirm(null);travel.current?.focus();return;}
   if(current.confirm)return;
   const dir=direction[event.code];
   if(dir){event.preventDefault();current.onMove(...dir);}
   if(event.code==='KeyE'&&!event.repeat&&current.harvest){event.preventDefault();current.onGather(current.harvest.id);}
  };
  const clear=()=>{vector.current={x:0,z:0};};
  const handle=window.setInterval(()=>{
   if(document.hidden||handlers.current.confirm)return;
   const {x,z}=vector.current;
   if(Math.max(Math.abs(x),Math.abs(z))<.24)return;
   if(Math.abs(x)>Math.abs(z))handlers.current.onMove(Math.sign(x),0);
   else handlers.current.onMove(0,Math.sign(z));
  },145);
  window.addEventListener('keydown',keys);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{window.clearInterval(handle);window.removeEventListener('keydown',keys);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);};
 },[]);
 const back=()=>{if(onReturn(false)==='confirm')setConfirm('return');};
 const title=L('竹の小島','Bamboo Islet','たけの こじま');
 return <section className="island-bamboo-trip" aria-label={title} tabIndex={-1} ref={travel} data-island-bamboo-trip data-trip-position={trip.position.x+','+trip.position.z} data-trip-picked={gathered.size}>
  <header className="island-bamboo-trip-header"><div><p>ISLAND EXPEDITIONS</p><h2><TreePalm size={22}/>{title}</h2></div>
   <button onClick={onSaveAndLeave} disabled={Boolean(confirm)}>{L('保存してタイトルへ','Save and go to title','ほぞんして タイトルへ')}</button></header>
  <div className="island-bamboo-trip-body"><div className="island-bamboo-trip-map">
   <IslandBambooScene reward={confirm?undefined:reward} map={map} position={trip.position} gathered={gathered} lowQuality={lowQuality} label={title}/>
  </div><div className="island-bamboo-trip-controls">
   <div><strong><Leaf size={17}/>{L('旅の荷物','Trip cargo','たびの にもつ')} {gathered.size}/{map.harvests.length}</strong><p>{L('採った竹は、帰りの船で木材として持ち帰れます。','Return by boat to bring the bamboo home as wood.','たけは かえりの ふねで もくざいとして もちかえれるよ。')}</p></div>
   <div className="island-bamboo-trip-nav" aria-label={L('移動','Movement','いどう')}>
    <IslandStick label={L('移動スティック','Movement stick','いどう スティック')} disabled={Boolean(confirm)} onVector={(x,z)=>{vector.current={x,z};}}/>
    <div className="island-bamboo-trip-dpad">
     {([[0,-1,ArrowUp,L('北へ','Step north','きたへ')],[-1,0,ArrowLeft,L('西へ','Step west','にしへ')],[0,1,ArrowDown,L('南へ','Step south','みなみへ')],[1,0,ArrowRight,L('東へ','Step east','ひがしへ')]] as const).map(([x,z,Icon,label])=><button key={label} aria-label={label} disabled={Boolean(confirm)} onClick={()=>onMove(x,z)}><Icon size={20}/></button>)}
    </div>
   </div>
   <div className="island-bamboo-trip-actions">
    {harvest&&<button className="island-primary" disabled={Boolean(confirm)} onClick={()=>onGather(harvest.id)}><Leaf size={17}/>{L('竹を採る','Gather bamboo','たけを とる')}</button>}
    <button disabled={!atDock||Boolean(confirm)} onClick={back}><Ship size={17}/>{L('船で本島へ帰る','Take the boat home','ふねで しまへ かえる')}</button>
    {!atDock&&<p>{L('帰るときは南の桟橋へ。','Return to the southern pier to sail home.','かえる ときは みなみの さんばしへ。')}</p>}
    <button className="island-bamboo-trip-abandon" disabled={Boolean(confirm)} onClick={()=>setConfirm('abandon')}>{L('荷物を残して帰る','Leave cargo and return','にもつを おいて かえる')}</button>
   </div>
  </div></div>
  {confirm&&<div className="island-bamboo-trip-confirm" role="group" aria-label={L('帰る前に確認','Confirm your return','かえる まえに かくにん')}>
   <p>{confirm==='abandon'?L('採った竹は持ち帰れません。旅を切り上げますか？','This leaves all the gathered bamboo behind. Return now?','たけを おいて さきに かえる？'):L(`持ち物がいっぱいです。竹${leftBehind}本を置いて帰りますか？`,`Your bag is full. Leave ${leftBehind} bamboo behind and return?`,`もちものが いっぱい。たけ${leftBehind}ほんを おいて かえる？`)}</p>
   <button ref={confirmCancel} onClick={()=>{setConfirm(null);travel.current?.focus();}}>{L('やめる','Cancel','やめる')}</button>
   <button onClick={()=>{if(confirm==='abandon'?onAbandon():onReturn(true)==='done')setConfirm(null);}}>{L('帰る','Return home','かえる')}</button>
  </div>}
  {notice&&<p className="island-bamboo-trip-notice" role="status">{notice}</p>}
 </section>;
}
