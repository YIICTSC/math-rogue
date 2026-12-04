import React,{useSyncExternalStore} from 'react';
import type {LanguageMode} from '../../types';
import type {Adventurer,World} from '../engine';
import {sandboxText} from '../MachineryInspector';
import {canBoardLocalRoadVehicle,canPlaceLocalRoadVehicle,roadVehicleSpeedDisplay,type RoadVehicleCommand,type RoadVehicleState} from './roadVehicle';
import {ROAD_MAX_FORWARD_SPEED,ROAD_METRES_PER_SECOND_TO_KMH} from './roadVehiclePhysics';
import './earth.css';

function RoadSpeedometer({car,languageMode}:{car:RoadVehicleState;languageMode?:LanguageMode}){
 const source=roadVehicleSpeedDisplay(car);
 const speed=useSyncExternalStore(source.subscribe,source.read,()=>0);
 const L=(ja:string,en:string,hi:string)=>sandboxText(languageMode,ja,en,hi);
 const abs=Math.abs(speed),direction=speed<0?L('後退','Reverse','こうたい'):speed===0?L('停止','Stopped','ていし'):L('前進','Forward','ぜんしん');
 const max=Math.round(ROAD_MAX_FORWARD_SPEED*ROAD_METRES_PER_SECOND_TO_KMH);
 return <div className="earth-road-speed" role="meter" aria-label={L('自動車の速度','Car speed','くるまの はやさ')}
   aria-valuemin={0} aria-valuemax={max} aria-valuenow={abs} aria-valuetext={abs+' km/h · '+direction}
   data-testid="earth-road-speed" data-speed-kmh={speed}>
  <small className="earth-road-speed-direction">{speed<0?'R':speed===0?'–':'D'}</small>
  <strong>{abs}</strong><span>km/h</span>
 </div>;
}
export default function RoadVehicleDock({world,player,languageMode,disabled,send}:{world:World;player:Adventurer;languageMode?:LanguageMode;disabled?:boolean;send:(command:RoadVehicleCommand)=>boolean}){
 const L=(ja:string,en:string,hi:string)=>sandboxText(languageMode,ja,en,hi);
 const car=world.roadVehicle,riding=car?.riderId===player.id;
 return <div className="rpg-transport-actions earth-road-vehicle-actions" data-riding={riding?'true':undefined} data-testid="earth-road-vehicle" onPointerDown={e=>e.stopPropagation()}>
   {!car?<button disabled={disabled||!canPlaceLocalRoadVehicle(world,player)} onClick={()=>send('place')}>{L('自動車を出す','Place car','じどうしゃをだす')}</button>:riding?<>
     <RoadSpeedometer car={car} languageMode={languageMode}/>
     <button disabled={disabled} onClick={()=>send('exit')}>{L('自動車を降りる','Exit car','じどうしゃをおりる')}</button>
     <button disabled={disabled} onClick={()=>send('abort')}>{L('運転を中止','End drive','うんてんをちゅうし')}</button>
     <span className="rpg-road-key-hint">{L('W/S 加速・後退 · A/D 旋回 · Space ブレーキ','W/S drive · A/D steer · Space brake','W/S くるまをうごかす · A/D まがる · Space ブレーキ')}</span>
     <span className="earth-road-riding-position">🚗 {Math.floor(car.x)}, {Math.floor(car.z)} · {['N','E','S','W'][car.heading]}</span>
   </>:<>
     <button disabled={disabled||!canBoardLocalRoadVehicle(world,player)} onClick={()=>send('board')}>{L('自動車に乗る','Board car','じどうしゃにのる')}</button>
     <button disabled={disabled} onClick={()=>send('stow')}>{L('自動車をしまう','Stow car','じどうしゃをしまう')}</button>
     <span>🚗 {Math.floor(car.x)}, {Math.floor(car.z)}</span>
   </>}
 </div>;
}
