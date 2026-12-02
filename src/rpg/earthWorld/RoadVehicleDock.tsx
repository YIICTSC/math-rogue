import React from 'react';
import type {LanguageMode} from '../../types';
import type {Adventurer,World} from '../engine';
import {sandboxText} from '../MachineryInspector';
import {canBoardLocalRoadVehicle,canPlaceLocalRoadVehicle,type RoadVehicleCommand} from './roadVehicle';
export default function RoadVehicleDock({world,player,languageMode,disabled,send}:{world:World;player:Adventurer;languageMode?:LanguageMode;disabled?:boolean;send:(command:RoadVehicleCommand)=>boolean}){
 const L=(ja:string,en:string,hi:string)=>sandboxText(languageMode,ja,en,hi);
 const car=world.roadVehicle,riding=car?.riderId===player.id;
 return <div className="rpg-transport-actions" data-testid="earth-road-vehicle" onPointerDown={e=>e.stopPropagation()}>
   {!car?<button disabled={disabled||!canPlaceLocalRoadVehicle(world,player)} onClick={()=>send('place')}>{L('自動車を出す','Place car','じどうしゃをだす')}</button>:riding?<>
     <button disabled={disabled} onClick={()=>send('exit')}>{L('自動車を降りる','Exit car','じどうしゃをおりる')}</button>
     <button disabled={disabled} onClick={()=>send('abort')}>{L('運転を中止','End drive','うんてんをちゅうし')}</button>
     <span className="rpg-road-key-hint">{L('W/S 加速・後退 · A/D 旋回 · Space ブレーキ','W/S drive · A/D steer · Space brake','W/S くるまをうごかす · A/D まがる · Space ブレーキ')}</span>
     <span>🚗 {Math.floor(car.x)}, {Math.floor(car.z)} · {['N','E','S','W'][car.heading]}</span>
   </>:<>
     <button disabled={disabled||!canBoardLocalRoadVehicle(world,player)} onClick={()=>send('board')}>{L('自動車に乗る','Board car','じどうしゃにのる')}</button>
     <button disabled={disabled} onClick={()=>send('stow')}>{L('自動車をしまう','Stow car','じどうしゃをしまう')}</button>
     <span>🚗 {Math.floor(car.x)}, {Math.floor(car.z)}</span>
   </>}
 </div>;
}
