import { FLUME_REACH_GEOMETRY, FLUME_REACH_GUIDE, FLUME_REACH_ROOMS, FLUME_REACH_ROUTES } from './flumeReachRooms.ts';
import { MINE_GARDEN_GEOMETRY, MINE_GARDEN_GUIDE, MINE_GARDEN_ROOMS, MINE_GARDEN_ROUTES } from './mineGardenRooms.ts';

export const EXTRACTION_REACH_ROOMS = [...FLUME_REACH_ROOMS,...MINE_GARDEN_ROOMS] as const;
// The ferry is a single crossing joining two districts, not a second corridor or room.
export const EXTRACTION_REACH_ROUTES = [...FLUME_REACH_ROUTES,...MINE_GARDEN_ROUTES] as const;
export type ReachRoomId=typeof EXTRACTION_REACH_ROOMS[number];
export const isReachRoom=(room:string):room is ReachRoomId=>(EXTRACTION_REACH_ROOMS as readonly string[]).includes(room);
const guide={...FLUME_REACH_GUIDE,...MINE_GARDEN_GUIDE};
type Text=readonly [string,string,string];
export const reachMessages=Object.fromEntries(EXTRACTION_REACH_ROOMS.flatMap(id=>[[id,guide[id].name],[id+'Hint',guide[id].hint]])) as Record<ReachRoomId|`${ReachRoomId}Hint`,Text>;
export function reachGoal(room:ReachRoomId):`${ReachRoomId}Hint`{return `${room}Hint`;}
const endpoints=new Map<string, Set<string>>();
for(const [room,data] of Object.entries({...FLUME_REACH_GEOMETRY,...MINE_GARDEN_GEOMETRY})){
  for(const p of data.passages){
    const set=endpoints.get(p.link)??new Set<string>();set.add(room);set.add(p.to);endpoints.set(p.link,set);
  }
}
/** Do not infer a discovered passage from capability or disclose other-player routes.
 * A legitimate first sighting can precede actually passing through its doorway. */
export function validExtractionReachSave(version:number,visited:readonly string[],discovered:readonly string[],belfry:boolean,connectedWorld=false){
  const rooms=visited.filter(isReachRoom), routes=discovered.filter(id=>endpoints.has(id));
  if(!rooms.length&&!routes.length)return true;
  if(version<21||!belfry||(!connectedWorld&&(!visited.includes('tideMarkFlume')||!visited.includes('resonanceGallery'))))return false;
  if(routes.some(id=>![...endpoints.get(id)!].some(room=>visited.includes(room))))return false;
  const reachable=new Set(visited.filter(id=>!isReachRoom(id)));
  // A legal autosave has some chain of actually crossed doors back to an older district.
  for(let n=0;n<=rooms.length;n++){
    let advanced=false;
    for(const route of routes){
      const pair=[...endpoints.get(route)!];if(!pair.some(room=>reachable.has(room)))continue;
      for(const room of pair)if(visited.includes(room)&&!reachable.has(room)){reachable.add(room);advanced=true;}
    }
    if(!advanced)break;
  }
  return connectedWorld||rooms.every(id=>reachable.has(id));
}
