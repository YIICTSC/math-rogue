import React,{useRef,useSyncExternalStore} from 'react';
import type {LanguageMode} from '../../types';
import type {Adventurer,World} from '../engine';
import {sandboxText} from '../MachineryInspector';
import {canBoardLocalRoadVehicle,canPlaceLocalRoadVehicle,roadVehicleForwardLimit,roadVehicleKind,roadVehicleSpeedDisplay,type RoadVehicleCommand,type RoadVehicleState} from './roadVehicle';
import {ROAD_METRES_PER_SECOND_TO_KMH} from './roadVehiclePhysics';
import './earth.css';

function RoadSpeedometer({world,car,languageMode}:{world:World;car:RoadVehicleState;languageMode?:LanguageMode}){
 const source=roadVehicleSpeedDisplay(car);
 const speed=useSyncExternalStore(source.subscribe,source.read,()=>0);
 const L=(ja:string,en:string,hi:string)=>sandboxText(languageMode,ja,en,hi);
 const abs=Math.abs(speed),direction=speed<0?L('後退','Reverse','こうたい'):speed===0?L('停止','Stopped','ていし'):L('前進','Forward','ぜんしん');
 const buggy=roadVehicleKind(car)==='buggy';
 const max=Math.round(roadVehicleForwardLimit(world,car,roadVehicleKind(car))*ROAD_METRES_PER_SECOND_TO_KMH);
 const road=buggy?L('バギー','Buggy','バギー'):max===120?L('高速道路','Motorway','こうそくどうろ'):L('一般道路','Local road','いっぱんどうろ');
 const compass=['N','E','S','W'][car.heading];
 return <div className="earth-road-speed" role="meter" aria-label={L('自動車の速度','Car speed','くるまの はやさ')}
   aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(abs,max)} aria-valuetext={abs+' km/h · '+direction+' · '+road+' · '+max+' km/h'}
   data-testid="earth-road-speed" data-speed-kmh={speed} data-limit-kmh={max}>
  <div className="earth-road-dial" aria-hidden="true">
   <svg viewBox="0 0 58 45"><path className="earth-road-dial-rail" d="M 8 39 A 24 24 0 1 1 50 39" pathLength="100"/>
    <path className="earth-road-dial-needle" d="M 8 39 A 24 24 0 1 1 50 39" pathLength="100" strokeDasharray={Math.min(100,100*abs/max)+' 100'}/></svg>
   <strong>{abs}</strong><span>km/h</span>
  </div>
  <div className="earth-road-instruments">
   <small className="earth-road-speed-direction">{speed<0?'R':speed===0?'–':'D'}</small>
   <small className="earth-road-limit">{max}</small>
   <small className="earth-road-compass" title={L('進行方向','Heading','すすむ むき')}>{compass}</small>
   <span className="earth-road-class">{road}</span>
  </div>
 </div>;
}
function BuggyBrake({label,disabled,send}:{label:string;disabled?:boolean;send:(command:RoadVehicleCommand)=>boolean}){
 const pointer=useRef<number|null>(null),key=useRef(false);
 const releasePointer=(event:React.PointerEvent<HTMLButtonElement>)=>{
  if(pointer.current!==event.pointerId)return;
  pointer.current=null;
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  if(!key.current)send('brake-release');
 };
 return <button type="button" data-testid="earth-buggy-brake" style={{touchAction:'none',minHeight:44}} disabled={disabled}
   onPointerDown={event=>{
    if(event.button!==0||pointer.current!==null||!send('brake-hold'))return;
    pointer.current=event.pointerId;event.currentTarget.setPointerCapture(event.pointerId);
   }} onPointerUp={releasePointer} onPointerCancel={releasePointer} onLostPointerCapture={releasePointer}
   onKeyDown={event=>{
    if(event.key!==' '&&event.key!=='Enter')return;
    event.preventDefault();event.stopPropagation();
    if(!event.repeat)key.current=send('brake-hold');
   }} onKeyUp={event=>{
    if(event.key!==' '&&event.key!=='Enter')return;
    event.preventDefault();event.stopPropagation();key.current=false;
    if(pointer.current===null)send('brake-release');
   }} onBlur={()=>{key.current=false;if(pointer.current===null)send('brake-release');}}
   onClick={event=>{if(event.detail===0&&send('brake-hold'))send('brake-release');}}>{label}</button>;
}
export default function RoadVehicleDock({world,player,languageMode,disabled,send}:{world:World;player:Adventurer;languageMode?:LanguageMode;disabled?:boolean;send:(command:RoadVehicleCommand)=>boolean}){
 const L=(ja:string,en:string,hi:string)=>sandboxText(languageMode,ja,en,hi);
 const car=world.roadVehicle,riding=car?.riderId===player.id,buggy=car&&roadVehicleKind(car)==='buggy';
 const name=buggy?'buggy':'road';
 const icon=buggy?'🏎':'🚗';
 return <div className="rpg-transport-actions earth-road-vehicle-actions" data-vehicle-kind={car?name:undefined} data-riding={riding?'true':undefined} data-testid="earth-road-vehicle" onPointerDown={e=>e.stopPropagation()}>
   {!car?<><button disabled={disabled||!canPlaceLocalRoadVehicle(world,player)} onClick={()=>send('place')}>{L('自動車を出す','Place car','じどうしゃをだす')}</button>
     <button data-testid="earth-place-buggy" disabled={disabled||!canPlaceLocalRoadVehicle(world,player,'buggy')} onClick={()=>send('place-buggy')}>{L('バギーを出す','Place buggy','バギーをだす')}</button>
   </>:riding?<>
     <RoadSpeedometer world={world} car={car} languageMode={languageMode}/>
     {buggy&&<BuggyBrake label={L('急停止','Quick stop','きゅうていし')} disabled={disabled} send={send}/>}
     <button disabled={disabled} onClick={()=>send('exit')}>{buggy?L('バギーを降りる','Exit buggy','バギーをおりる'):L('自動車を降りる','Exit car','じどうしゃをおりる')}</button>
     <button disabled={disabled} onClick={()=>send('abort')}>{L('運転を中止','End drive','うんてんをちゅうし')}</button>
     <span className="rpg-road-key-hint">{L('W/S 加速・後退 · A/D 旋回 · Space ブレーキ','W/S drive · A/D steer · Space brake','W/S くるまをうごかす · A/D まがる · Space ブレーキ')}</span>
     <span className="earth-road-riding-position">{icon} {Math.floor(car.x)}, {Math.floor(car.z)} · {['N','E','S','W'][car.heading]}</span>
   </>:<>
     <button disabled={disabled||!canBoardLocalRoadVehicle(world,player)} onClick={()=>send('board')}>{buggy?L('バギーに乗る','Board buggy','バギーにのる'):L('自動車に乗る','Board car','じどうしゃにのる')}</button>
     <button disabled={disabled} onClick={()=>send('stow')}>{buggy?L('バギーをしまう','Stow buggy','バギーをしまう'):L('自動車をしまう','Stow car','じどうしゃをしまう')}</button>
     <span>{icon} {Math.floor(car.x)}, {Math.floor(car.z)}</span>
   </>}
 </div>;
}
