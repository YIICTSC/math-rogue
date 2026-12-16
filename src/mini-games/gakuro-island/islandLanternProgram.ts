import {getConditions,type IslandPoint,type IslandState} from './engine';
import {applyIslandOutdoorEdit} from './islandOutdoorEdit';
export type LanternBlock='ifNight'|'turnOn';
export type LanternPreview={code:'ready';token:string}|{code:'daylight'|'lit'|'unavailable'|'invalid'};
export function previewIslandLantern(state:IslandState,point:IslandPoint,program:readonly LanternBlock[]):LanternPreview{
 if(program.length!==2||program[0]!=='ifNight'||program[1]!=='turnOn')return {code:'invalid'};
 const {day,hour}=getConditions(state);
 if(hour>=5&&hour<20)return {code:'daylight'};
 const lamp=state.outdoorFixtures?.find(f=>f.x===point.x&&f.z===point.z);
 if(lamp?.fixture!=='outdoor-lantern')return {code:'unavailable'};
 if(lamp.lit)return {code:'lit'};
 if(applyIslandOutdoorEdit(state,{kind:'toggle-light',point}).code!=='lit')return {code:'unavailable'};
 return {code:'ready',token:JSON.stringify([state.mode,state.seed,state.createdAt,day,state.position.x,state.position.z,point.x,point.z,lamp.rotation])};
}
export function confirmIslandLantern(state:IslandState,point:IslandPoint,program:readonly LanternBlock[],token:string):boolean{
 const plan=previewIslandLantern(state,point,program);return plan.code==='ready'&&plan.token===token;
}
