import { GREENHOUSE_ROOMS, GREENHOUSE_ROUTES, GREENHOUSE_GUIDE, GREENHOUSE_GEOMETRY, GREENHOUSE_CONNECTOR } from './cloudGreenhouseRooms.ts';
import { SNOWGLASS_ROOMS, SNOWGLASS_ROUTES, SNOWGLASS_GUIDE, SNOWGLASS_GEOMETRY } from './snowglassRooms.ts';
import { STARWIND_ROOMS, STARWIND_ROUTES, STARWIND_GUIDE, STARWIND_GEOMETRY, STARWIND_CONNECTORS } from './starwindLighthouseRooms.ts';

export const FROST_CROWN_ROOMS=[...SNOWGLASS_ROOMS,...GREENHOUSE_ROOMS,...STARWIND_ROOMS] as const;
export const FROST_CROWN_ROUTES=[...SNOWGLASS_ROUTES,...GREENHOUSE_ROUTES,...STARWIND_ROUTES] as const;
export type CrownRoom=typeof FROST_CROWN_ROOMS[number];
export const isCrownRoom=(id:string):id is CrownRoom=>(FROST_CROWN_ROOMS as readonly string[]).includes(id);
export const isCrownRoute=(id:string)=>(FROST_CROWN_ROUTES as readonly string[]).includes(id);
const G={...SNOWGLASS_GUIDE,...GREENHOUSE_GUIDE,...STARWIND_GUIDE};
type Label=readonly[string,string,string];
export const crownMessages=Object.fromEntries(FROST_CROWN_ROOMS.flatMap(id=>[[id,G[id].name],[id+'Hint',G[id].hint]])) as Record<CrownRoom|`${CrownRoom}Hint`,Label>;
export function crownGoal(id:CrownRoom):`${CrownRoom}Hint`{return `${id}Hint`;}
export const FROST_CROWN_GEOMETRY={
 ...SNOWGLASS_GEOMETRY,...GREENHOUSE_GEOMETRY,...STARWIND_GEOMETRY,
 thawMarket:{...SNOWGLASS_GEOMETRY.thawMarket, passages:[...SNOWGLASS_GEOMETRY.thawMarket.passages,GREENHOUSE_CONNECTOR]},
 summitRelay:{...SNOWGLASS_GEOMETRY.summitRelay, passages:[...SNOWGLASS_GEOMETRY.summitRelay.passages,STARWIND_CONNECTORS.summitRelay]},
 windseedLoft:{...GREENHOUSE_GEOMETRY.windseedLoft,passages:[...GREENHOUSE_GEOMETRY.windseedLoft.passages,STARWIND_CONNECTORS.windseedLoft]},
};
const graph=new Map<string,Set<string>>();
for(const [id,room] of Object.entries(FROST_CROWN_GEOMETRY))for(const p of room.passages){
 const set=graph.get(p.link)??new Set<string>();set.add(id);set.add(p.to);graph.set(p.link,set);
}
export function validFrostCrownSave(version:number,visited:readonly string[],discovered:readonly string[],chart:boolean,belfry:boolean,connectedWorld=false){
 const rooms=visited.filter(isCrownRoom),routes=discovered.filter(isCrownRoute);
 if(!rooms.length&&!routes.length)return true;
 if(version<22||!chart||(!belfry&&(STARWIND_ROOMS.some(id=>visited.includes(id))||STARWIND_ROUTES.some(id=>discovered.includes(id)))))return false;
 if(discovered.includes('seedReturn')&&!visited.includes('windseedLoft'))return false;
 if(discovered.includes('sapwheelLatch')&&!visited.includes('cisternCanopy'))return false;
 if(discovered.includes('batteryBypass')&&!visited.includes('gustBellwell'))return false;
 if(discovered.includes('summitBeaconReturn')&&(!visited.includes('starwindLantern')||!visited.includes('skywatchLedge')))return false;
 if(routes.some(route=>![...graph.get(route)!].some(id=>visited.includes(id))))return false;
 const seen=new Set(visited.filter(id=>!isCrownRoom(id)));
 for(let n=0;n<=rooms.length;n++){
  let added=false;
  for(const route of routes){ const ends=[...graph.get(route)!];if(!ends.some(id=>seen.has(id)))continue;
   for(const id of ends)if(visited.includes(id)&&!seen.has(id)){seen.add(id);added=true;}
  }
  if(!added)break;
 }
 return connectedWorld||rooms.every(id=>seen.has(id));
}
