import { THEATRE_ROOMS,THEATRE_ROUTES,THEATRE_GUIDE,THEATRE_GEOMETRY,THEATRE_CONNECTORS,canOpenTheatreCurtain,THEATRE_CURTAIN_HINT } from './mirrorTheatreRooms.ts';
import { CRAFT_ROOMS,CRAFT_ROUTES,CRAFT_GUIDE,CRAFT_GEOMETRY,CRAFT_CONNECTORS,CRAFT_GATE_GUIDE,canOpenCraftShortcut } from './reverseCraftRooms.ts';
import { DUSK_ROOMS,DUSK_ROUTES,DUSK_GUIDE,DUSK_GEOMETRY,DUSK_CONNECTORS,DUSK_GATE_LABELS,canUseDuskSecret } from './duskShelfRooms.ts';
import { buildMilestoneGraph,milestoneReachable } from './postgameSpineSave.ts';
export const SPINE_ROOMS=[...THEATRE_ROOMS,...CRAFT_ROOMS,...DUSK_ROOMS] as const;
export const SPINE_ROUTES=[...THEATRE_ROUTES,...CRAFT_ROUTES,...DUSK_ROUTES] as const;
export type SpineRoom=typeof SPINE_ROOMS[number];
export const isSpineRoom=(id:string):id is SpineRoom=>(SPINE_ROOMS as readonly string[]).includes(id);
export const isSpineRoute=(id:string)=>(SPINE_ROUTES as readonly string[]).includes(id);
const guide={...THEATRE_GUIDE,...CRAFT_GUIDE,...DUSK_GUIDE};
type Label=readonly [string,string,string];
export const spineMessages=Object.fromEntries(SPINE_ROOMS.flatMap(id=>[[id,guide[id].name],[id+'Hint',guide[id].hint]])) as Record<SpineRoom|`${SpineRoom}Hint`,Label>;
export function spineGoal(id:SpineRoom):`${SpineRoom}Hint`{return `${id}Hint`;}
export const SPINE_GATE_LABELS={theatreCurtain:THEATRE_CURTAIN_HINT,...CRAFT_GATE_GUIDE,...DUSK_GATE_LABELS};
export type SpineGate=keyof typeof SPINE_GATE_LABELS;
export const isSpineGate=(id:string|undefined):id is SpineGate=>!!id&&Object.hasOwn(SPINE_GATE_LABELS,id);
export function canOpenSpineGate(progress:{belfryMemory:boolean;visited:readonly string[]},key:SpineGate){
 switch(key){
 case 'theatreCurtain':return canOpenTheatreCurtain(progress);
 case 'craftLibrarySeal':case 'craftClockSeal':return canOpenCraftShortcut(progress,key);
 case 'duskCatch':case 'duskCastle':return canUseDuskSecret(progress,key);
 }
}
export const SPINE_GEOMETRY={
 ...THEATRE_GEOMETRY,...CRAFT_GEOMETRY,...DUSK_GEOMETRY,
 afterimageStage:{...THEATRE_GEOMETRY.afterimageStage,passages:[...THEATRE_GEOMETRY.afterimageStage.passages,CRAFT_CONNECTORS.afterimageStage]},
 duskBindery:{...DUSK_GEOMETRY.duskBindery,passages:[...DUSK_GEOMETRY.duskBindery.passages,CRAFT_CONNECTORS.duskBindery]},
};
export const SPINE_PORTALS={
 library:[THEATRE_CONNECTORS.library,CRAFT_CONNECTORS.library,DUSK_CONNECTORS.library],
 clocktower:[THEATRE_CONNECTORS.clocktower,CRAFT_CONNECTORS.clocktower,DUSK_CONNECTORS.clocktower],
 boundaryCastle:[THEATRE_CONNECTORS.boundaryCastle,DUSK_CONNECTORS.boundaryCastle],
};
const graph=buildMilestoneGraph(SPINE_GEOMETRY,SPINE_PORTALS);
const locks=new Map<string,SpineGate>();
for(const room of Object.values(SPINE_GEOMETRY))for(const door of room.passages)if(isSpineGate(door.requires))locks.set(door.link,door.requires);
for(const outside of Object.values(SPINE_PORTALS))for(const door of outside)if(isSpineGate(door.requires))locks.set(door.link,door.requires);
export function validBackstageSave(version:number,visited:readonly string[],discovered:readonly string[],belfryMemory:boolean,connectedWorld=false){
 if(!visited.some(isSpineRoom)&&!discovered.some(isSpineRoute))return true;
 if(version<23||!belfryMemory)return false;
 for(const id of discovered){const rule=locks.get(id);if(rule&&!canOpenSpineGate({belfryMemory,visited},rule))return false;}
 return connectedWorld||milestoneReachable(graph,SPINE_ROOMS,visited,discovered);
}
