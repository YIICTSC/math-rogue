import {GARDEN_OP,type GardenResult} from './islandSharedGarden';
import {visitRecord} from './islandVisitWire';

export const SUPPER_LIMIT=256;
export type FishingSpot='river'|'sea';
export type SupperAction='cast-river'|'land-river'|'cast-sea'|'land-sea'|'cook';
export type SupperView=Readonly<{
 rev:number; riverLine:boolean; seaLine:boolean; riverFish:number; seaFish:number; bowls:number;
}>;
export type SupperState=SupperView&Readonly<{ops:readonly string[]}>;
const count=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=SUPPER_LIMIT;
const actions=new Set<unknown>(['cast-river','land-river','cast-sea','land-sea','cook']);

export function readSupperView(value:unknown):SupperView|null{
 const d=visitRecord(value);
 if(!d||!count(d.rev)||!count(d.riverFish)||!count(d.seaFish)||!count(d.bowls)
  ||typeof d.riverLine!=='boolean'||typeof d.seaLine!=='boolean')return null;
 // Each served bowl consumes one fish of each kind; landing each fish takes two turns.
 if(2*(d.riverFish+d.seaFish)+5*d.bowls+Number(d.riverLine)+Number(d.seaLine)!==d.rev)return null;
 return Object.freeze({rev:d.rev,riverLine:d.riverLine,seaLine:d.seaLine,riverFish:d.riverFish,seaFish:d.seaFish,bowls:d.bowls});
}

export function readSupperState(value:unknown):SupperState|null{
 const d=visitRecord(value),view=readSupperView(value);
 if(!view||!d||!Array.isArray(d.ops)||d.ops.length!==view.rev)return null;
 const ops:string[]=[];const seen=new Set<string>();
 for(const op of d.ops){
  if(typeof op!=='string'||!GARDEN_OP.test(op)||seen.has(op))return null;
  ops.push(op);seen.add(op);
 }
 return Object.freeze({...view,ops:Object.freeze(ops)});
}
export const emptySupper=():SupperState=>Object.freeze({
 rev:0,riverLine:false,seaLine:false,riverFish:0,seaFish:0,bowls:0,ops:Object.freeze([]),
});
export const supperView=({rev,riverLine,seaLine,riverFish,seaFish,bowls}:SupperState):SupperView=>({
 rev,riverLine,seaLine,riverFish,seaFish,bowls,
});
export const nextFishingAction=(view:SupperView,spot:FishingSpot):SupperAction=>
 spot==='river'?(view.riverLine?'land-river':'cast-river'):(view.seaLine?'land-sea':'cast-sea');
export const canCookSupper=(view:SupperView)=>view.riverFish>0&&view.seaFish>0;

export function applySupperCommand(s:SupperState,input:unknown):{state:SupperState;result:GardenResult}{
 const d=visitRecord(input);
 if(!d||typeof d.id!=='string'||!GARDEN_OP.test(d.id)||!count(d.rev)||!actions.has(d.action))return {state:s,result:'invalid'};
 if(s.ops.includes(d.id))return {state:s,result:'duplicate'};
 if(d.rev!==s.rev)return {state:s,result:'stale'};
 if(s.rev===SUPPER_LIMIT)return {state:s,result:'limit'};
 const next={...s,rev:s.rev+1,ops:[...s.ops,d.id]};
 switch(d.action){
  case 'cast-river': if(s.riverLine)return {state:s,result:'invalid'};next.riverLine=true;break;
  case 'cast-sea': if(s.seaLine)return {state:s,result:'invalid'};next.seaLine=true;break;
  case 'land-river': if(!s.riverLine)return {state:s,result:'invalid'};next.riverLine=false;next.riverFish++;break;
  case 'land-sea': if(!s.seaLine)return {state:s,result:'invalid'};next.seaLine=false;next.seaFish++;break;
  case 'cook': if(!canCookSupper(s))return {state:s,result:'invalid'};next.riverFish--;next.seaFish--;next.bowls++;break;
 }
 const state=readSupperState(next);
 return state?{state,result:'accepted'}:{state:s,result:'invalid'};
}
