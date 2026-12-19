import {ECHO_TRAIL_WORDS} from './echoTrail.ts';
import { ROOFTOP_MARKET_ROOMS,ROOFTOP_MARKET_ROUTES,ROOFTOP_MARKET_GEOMETRY,ROOFTOP_MARKET_GUIDE,ROOFTOP_MARKET_CONNECTIONS,ROOFTOP_MARKET_ENEMIES,ROOFTOP_MARKET_STALLS,type RooftopMarketRoomId } from './rooftopMarketRooms.ts';
import { STARPORT_ROOMS,STARPORT_ROUTES,STARPORT_GEOMETRY,STARPORT_GUIDE,STARPORT_CONNECTORS,STARPORT_HABITATS,STARPORT_TIDE_GATE_HINT,makeStarportMarketDoors,canOpenStarportTide } from './lostStarportRooms.ts';
import { FINAL_WALKWAY_ROOMS,FINAL_WALKWAY_ROUTES,FINAL_WALKWAY_GEOMETRY,FINAL_WALKWAY_GUIDE,FINAL_WALKWAY_CONNECTORS,FINAL_WALKWAY_GATE_LABEL,canOpenWalkwayCircuit,validFinalWalkwaySave } from './finalWalkwayRooms.ts';
import { TIDE_ANNEX_GEOMETRY,canOpenTideAnnexShortcut } from './tideAnnexRooms.ts';
import { FLUME_REACH_GEOMETRY } from './flumeReachRooms.ts';
import { MINE_GARDEN_GEOMETRY } from './mineGardenRooms.ts';
import { FROST_CROWN_GEOMETRY } from './frostCrownRegistry.ts';
import { SPINE_GEOMETRY,isSpineGate,canOpenSpineGate } from './backstageSpineRegistry.ts';
import { canOpenStarwind } from './starwindLighthouseRooms.ts';
export const DESTINATION_ROOMS=[...ROOFTOP_MARKET_ROOMS,...STARPORT_ROOMS,...FINAL_WALKWAY_ROOMS] as const;
export const DESTINATION_ROUTES=[...ROOFTOP_MARKET_ROUTES,...STARPORT_ROUTES,...FINAL_WALKWAY_ROUTES] as const;
export type DestinationRoom=typeof DESTINATION_ROOMS[number];
export const isDestinationRoom=(id:string):id is DestinationRoom=>(DESTINATION_ROOMS as readonly string[]).includes(id);
export const isDestinationRoute=(id:string)=>(DESTINATION_ROUTES as readonly string[]).includes(id);
const guide={...ROOFTOP_MARKET_GUIDE,...STARPORT_GUIDE,...FINAL_WALKWAY_GUIDE};
type Three=readonly[string,string,string];
const originalDestinationMessages=Object.fromEntries(DESTINATION_ROOMS.flatMap(id=>[[id,guide[id].name],[id+'Hint',guide[id].hint]])) as Record<DestinationRoom|`${DestinationRoom}Hint`,Three>;
export const destinationMessages={...originalDestinationMessages,...ECHO_TRAIL_WORDS};
export const destinationGoal=(id:DestinationRoom):`${DestinationRoom}Hint`=>`${id}Hint`;
export const DESTINATION_GATE_LABELS={starportTideSeal:STARPORT_TIDE_GATE_HINT,walkwayCircuit:FINAL_WALKWAY_GATE_LABEL};
export type DestinationGate=keyof typeof DESTINATION_GATE_LABELS;
export const isDestinationGate=(id?:string):id is DestinationGate=>!!id&&Object.hasOwn(DESTINATION_GATE_LABELS,id);
type Progress={belfryMemory:boolean;visited:readonly string[]};
export function canOpenDestinationGate(progress:Progress,gate:DestinationGate){return gate==='walkwayCircuit'?canOpenWalkwayCircuit(progress):canOpenStarportTide(progress);}
const {marketSide,harborSide}=makeStarportMarketDoors('rooftopMarketExchange',{x:1702,y:482},{x:1634,y:482});
export const DESTINATION_GEOMETRY={...ROOFTOP_MARKET_GEOMETRY,...STARPORT_GEOMETRY,...FINAL_WALKWAY_GEOMETRY,
 rooftopMarketExchange:{...ROOFTOP_MARKET_GEOMETRY.rooftopMarketExchange,passages:[...ROOFTOP_MARKET_GEOMETRY.rooftopMarketExchange.passages,marketSide]},
 mooringArrival:{...STARPORT_GEOMETRY.mooringArrival,passages:[...STARPORT_GEOMETRY.mooringArrival.passages,harborSide]}};
export const DESTINATION_PORTALS={hall:[FINAL_WALKWAY_CONNECTORS.hall],oreWeir:[FINAL_WALKWAY_CONNECTORS.oreWeir],tidalVault:[STARPORT_CONNECTORS.tidalVault],vesperIndex:[ROOFTOP_MARKET_CONNECTIONS.vesperIndex],observatory:[ROOFTOP_MARKET_CONNECTIONS.observatory]};
const homes={...ROOFTOP_MARKET_ENEMIES,...STARPORT_HABITATS};
export function destinationHabitats(id:string){return Object.hasOwn(homes,id)?[...homes[id as keyof typeof homes]]:undefined;}
// V24 permits approaching an EARLIER district from a later region for the first time.
// Validate the actual route rather than inventing old rooms/doors. Gates are evaluated
// against the already reachable set, never used to bootstrap an isolated cycle.
type Edge={from:string;to:string;requires?:string};
const authored={...TIDE_ANNEX_GEOMETRY,...FLUME_REACH_GEOMETRY,...MINE_GARDEN_GEOMETRY,...FROST_CROWN_GEOMETRY,...SPINE_GEOMETRY,...DESTINATION_GEOMETRY};
const keys=new Set(Object.keys(authored)),edges=new Map<string,Edge>();
function remember(room:string,p:{link:string;to:string;requires?:string}){
 const prev=edges.get(p.link);if(!prev)edges.set(p.link,{from:room,to:p.to,requires:p.requires});
 else if(!prev.requires&&p.requires)prev.requires=p.requires;
}
for(const [room,r] of Object.entries(authored))for(const p of r.passages)remember(room,p);
for(const [room,doors] of Object.entries(DESTINATION_PORTALS))for(const p of doors)remember(room,p);
function accessible(requirement:string|undefined,visited:Set<string>){
 const p={visited:[...visited],belfryMemory:true};
 if(isDestinationGate(requirement))return canOpenDestinationGate(p,requirement);
 if(isSpineGate(requirement))return canOpenSpineGate(p,requirement);
 if(requirement==='tideAnnexLoop')return canOpenTideAnnexShortcut(p);
 if(requirement==='starwindCharge'||requirement==='starwindSummit')return canOpenStarwind(p,requirement);
 if(requirement==='sapwheelLatch')return visited.has('cisternCanopy');
 if(requirement==='seedReturn')return visited.has('windseedLoft');
 return true;
}
export function verifyDestinationTrail(version:number,visited:readonly string[],known:readonly string[],belfryMemory:boolean){
 if(version<24||!belfryMemory||!validFinalWalkwaySave(version,visited,known,belfryMemory))return false;
 const all=new Set(visited),reached=new Set(visited.filter(id=>!keys.has(id))),routeList:Edge[]=[];
 for(const id of known){const e=edges.get(id);if(!e)continue;if(!all.has(e.from)&&!all.has(e.to))return false;routeList.push(e);}
 let changed=true;while(changed){
  changed=false;for(const {from,to,requires} of routeList){
   if(!all.has(from)||!all.has(to)||reached.has(from)===reached.has(to)||!accessible(requires,reached))continue;
   reached.add(reached.has(from)?to:from);changed=true;
  }
 }
 return visited.every(id=>reached.has(id))&&routeList.every(e=>accessible(e.requires,reached));
}

export const marketLoreMessages:Record<`${RooftopMarketRoomId}MarketLore`,Three>=Object.create(null);
for(const id of ROOFTOP_MARKET_ROOMS)marketLoreMessages[`${id}MarketLore`]=ROOFTOP_MARKET_STALLS[id][0].body;
