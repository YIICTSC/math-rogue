import type { RoomId } from './save.ts';
import type { Block, Point } from './world.ts';

export const CANAL_VALVE=1;
export const KILN_VALVE=2;
export const CANAL_HANDLE:Point={x:986,y:340};
export const KILN_HANDLE:Point={x:1152,y:338};
export const KILN_GUARD:Point={x:950,y:360};

type ForgeHazard = {area:Block; type:'channel'|'vent'; valve:number; offset:number};
const hazards:Partial<Record<RoomId,readonly ForgeHazard[]>>={
  furnace:[
    {area:[386,318,159,22],type:'channel',valve:CANAL_VALVE,offset:0},
    {area:[566,318,162,22],type:'channel',valve:CANAL_VALVE,offset:0},
    {area:[748,318,164,22],type:'channel',valve:CANAL_VALVE,offset:0},
  ],
  kiln:[
    {area:[440,188,34,172],type:'vent',valve:KILN_VALVE,offset:0},
    {area:[663,192,38,168],type:'vent',valve:KILN_VALVE,offset:107},
    {area:[814,187,38,173],type:'vent',valve:KILN_VALVE,offset:168},
  ],
};
export const forgeHazards=(room:RoomId)=>hazards[room]??[];

export function heatState(hazard:ForgeHazard,tick:number,valves:number):'cold'|'idle'|'warning'|'hot' {
  if(valves&hazard.valve)return 'cold';
  if(hazard.type==='channel')return 'hot';
  const beat=(tick+hazard.offset)%220;
  if(beat>=76&&beat<108)return 'warning';
  if(beat>=108&&beat<169)return 'hot';
  return 'idle';
}
