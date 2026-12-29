import {maxFocus,missedMeals,type Adventure,type Garden} from './state';
import type {HouseholdSpot} from './household';
import {EDGE_DIRECTIONS,footprint,roomKey,shapeOf,wallAt,yardNeighbor,yardRooms,yardSide} from './plot';
import {yardLighting} from './yardLighting';
import {isNight} from './world';

export type RoomComfort={quiet:boolean;finished:boolean;daylight:boolean;lamplight:boolean;light:boolean;score:number;cozy:boolean};
export const COMFORT_REST_HOURS=5;
export const ORDINARY_BED_HOURS=6;
export const COMFORT_MEAL_BONUS={hp:2,focus:2,fatigue:1} as const;

// Derived solely from the confirmed yard and actual time, never a preview or
// decoration count. All three conditions must coexist at the usable location.
export function roomComfort(home:Garden,spot:Pick<HouseholdSpot,'room'|'cell'|'furniture'>,time:number):RoomComfort{
 const rooms=yardRooms(home),room=rooms.find(r=>roomKey(r)===spot.room&&r.cells.includes(spot.cell)&&r.roofHeight!==null);
 const none={quiet:false,finished:false,daylight:false,lamplight:false,light:false,score:0,cozy:false};
 if(!room)return none;
 const side=yardSide(home.plot),inside=new Set(room.cells),allIndoors=new Set(rooms.flatMap(r=>r.cells));
 const quiet=room.boundary.some(id=>home.walls?.[id]?.kind==='door')&&room.boundary.every(id=>home.walls?.[id]?.kind!=='door'||!home.walls[id].open);
 const piece=home.plot?.[spot.furniture]?.at(-1);
 const furnished=piece===undefined?[]:footprint(spot.furniture,piece,side);
 const finished=furnished.length>0&&[spot.cell,...furnished].every(cell=>home.plot?.[cell]?.some(n=>shapeOf(n)===0));
 // A window to another enclosed room does not admit daylight. Trace through
 // at most two interior cells; furniture doesn't obstruct sunlight entirely,
 // while any wall or room boundary breaks the route.
 let exteriorWindow=false;
 const reached=new Set([spot.cell]),queue=[{cell:spot.cell,distance:0}];
 for(let i=0;i<queue.length;i++){
  const {cell,distance}=queue[i];
  for(const d of EDGE_DIRECTIONS){
   const to=yardNeighbor(cell,d,side),wall=wallAt(home.walls,cell,d,side);
   if(wall?.kind==='window'&&!allIndoors.has(to))exteriorWindow=true;
   if(distance<2&&!wall&&inside.has(to)&&!reached.has(to)){
    reached.add(to);queue.push({cell:to,distance:distance+1});
   }
  }
 }
 const daylight=!isNight(time)&&exteriorWindow;
 const lamplight=yardLighting(home).strength[spot.cell]>=2;
 const light=daylight||lamplight;
 const score=Number(quiet)+Number(finished)+Number(light);
 return {quiet,finished,daylight,lamplight,light,score,cozy:score===3};
}

export const STUDY_FOCUS=4;
export type StudyBlock='ready'|'door'|'light'|'full'|'hungry'|'away';
export function studyPlan(s:Adventure,home:Garden,spot:HouseholdSpot){
 const comfort=roomComfort(home,spot,s.time);
 const hours=comfort.finished?1:2;
 // At 18:00 a finished study can be used for its remaining hour of
 // daylight; an unfinished two-hour session also needs lamplight at 19:00.
 const lit=Array.from({length:hours},(_,h)=>roomComfort(home,spot,s.time+h).light).every(Boolean);
 const hungry=missedMeals({...s,time:s.time+hours});
 const block:StudyBlock=s.delve||s.surfaceTrip||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.shelterTrail||s.journey.expedition||s.fallenAt!==null||s.hp<=0?'away':
  !comfort.quiet?'door':!lit?'light':s.focus>=maxFocus(s)?'full':hungry>=2?'hungry':'ready';
 const gain=Math.min(maxFocus(s)-s.focus,Math.floor(STUDY_FOCUS*(hungry>=2?0:hungry===1?.35:1)));
 return {comfort,hours,block,gain:Math.max(0,gain)};
}
