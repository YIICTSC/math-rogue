import type { ChronicleProgress, RoomId, RouteId } from './save.ts';
import { ROOMS, canUsePassage } from './world.ts';

export type RouteStep={from:RoomId;to:RoomId;link:RouteId;door:'left'|'middle'|'right'};

/** Read-only shortest path through discovered, traversable, directional doors. */
export function traceDiscoveredRoute(progress:ChronicleProgress, destination:RoomId):RouteStep[]|null {
  const origin=progress.room;
  if(origin===destination)return [];
  const discovered=new Set(progress.discovered), visited=new Set(progress.visited);
  const queue:RoomId[]=[origin], seen=new Set<RoomId>([origin]), previous=new Map<RoomId,RouteStep>();
  for(let i=0;i<queue.length;i++){
    const from=queue[i],room=ROOMS[from];
    for(const passage of room.passages){
      if(!discovered.has(passage.link)||seen.has(passage.to)||!canUsePassage(progress,passage))continue;
      if(passage.to!==destination&&!visited.has(passage.to))continue;
      const x=passage.at.x/room.width;
      const step:RouteStep={from,to:passage.to,link:passage.link,door:x<1/3?'left':x>2/3?'right':'middle'};
      seen.add(step.to);previous.set(step.to,step);
      if(step.to===destination){
        const steps=[step];
        for(let at=step.from;at!==origin;){const prior=previous.get(at)!;steps.unshift(prior);at=prior.from;}
        return steps;
      }
      queue.push(step.to);
    }
  }
  return null;
}
