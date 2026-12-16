import {EarthCover,type EarthChunk} from './atlasChunk';
import {MISSING_HEIGHT} from './rasterAtlas';
import {earthCrossing} from './atlasScenery';

type Lookup=(x:number,z:number)=>{chunk:EarthChunk;index:number}|undefined;
export type RoadCell={x:number;y:number;z:number;crossingAxis:number};
const directions=[[1,0],[-1,0],[0,1],[0,-1]] as const;

/** Inferred road-deck topology only; not a traffic permission or collision check. */
export function earthRoadCell(x:number,z:number,lookup:Lookup,referenceY?:number):RoadCell|undefined{
 if(!Number.isSafeInteger(x)||!Number.isSafeInteger(z))return undefined;
 const col=lookup(x,z);
 if(!col)return undefined;
 const {chunk:c,index:i}=col,y=c.deck[i],track=c.track[i],lower=c.roadBelow?.[i]??MISSING_HEIGHT;
 if((c.status!=='ready'&&c.status!=='imported')||y===MISSING_HEIGHT||c.heights[i]===MISSING_HEIGHT||
    c.water[i]!==MISSING_HEIGHT&&y<=c.water[i])return undefined;
 // Buildings above the roadway may be open at road level. Only admit the
 // actual deck with free altitude; driving additionally checks solid voxels.
 const blocked=(deck:number)=>!!c.building[i]&&deck<c.roof[i]&&deck+2>c.base[i];
 if(lower!==MISSING_HEIGHT&&(c.water[i]===MISSING_HEIGHT||lower>c.water[i])&&referenceY!==undefined&&Math.abs(lower-referenceY)<Math.abs(y-referenceY))
  return blocked(lower)?undefined:{x,y:lower,z,crossingAxis:0};
 if(blocked(y))return undefined;
 if(track){
  if((track!==1&&track!==2)||!earthCrossing(col,x,z,lookup))return undefined;
 }else if(c.cover[i]!==EarthCover.road&&c.cover[i]!==EarthCover.marking)return undefined;
 return {x,y,z,crossingAxis:track};
}

/** Single cardinal road edge, shared by navigation and vehicle motion.
 * A crossing is traversable only across the track, never along it. */
export function earthRoadNeighbor(from:RoadCell,dx:number,dz:number,lookup:Lookup):RoadCell|undefined{
 if(!Number.isSafeInteger(dx)||!Number.isSafeInteger(dz)||Math.abs(dx)+Math.abs(dz)!==1)return undefined;
 const axis=dx?1:2;
 if(from.crossingAxis&&from.crossingAxis!==axis)return undefined;
 const next=earthRoadCell(from.x+dx,from.z+dz,lookup,from.y);
 if(!next||Math.abs(next.y-from.y)>1||next.crossingAxis&&next.crossingAxis!==axis)return undefined;
 return next;
}

/** Cardinal, grade-limited traversal of loaded mapped cells. No diagonal shortcut
 * or turning onto a railway at a crossing. Limit both search radius and work. */
export function earthConnectedRoads(x:number,y:number,z:number,radius:number,lookup:Lookup,maxCells=8192){
 const cells=new Set<string>();
 if(![x,y,z,radius,maxCells].every(Number.isFinite))return {cells,limited:false};
 x=Math.floor(x);z=Math.floor(z);
 radius=Math.max(0,Math.min(128,Math.floor(radius)));
 maxCells=Math.max(1,Math.min(8192,Math.floor(maxCells)));
 const first=earthRoadCell(x,z,lookup,y);
 if(!first||Math.abs(first.y-y)>1)return {cells,limited:false};
 const key=(x:number,z:number)=>x+','+z;
 const queue=[first],visited=new Set([key(x,z)+','+first.y]);
 cells.add(key(x,z));
 let limited=false;
 for(let n=0;n<queue.length;n++){
  const from=queue[n];
  for(const [dx,dz] of directions){
   const nx=from.x+dx,nz=from.z+dz;
   if(Math.abs(nx-x)>radius||Math.abs(nz-z)>radius)continue;
   const id=key(nx,nz);
   const next=earthRoadNeighbor(from,dx,dz,lookup);
   if(!next)continue;
   const deckID=id+','+next.y;
   if(visited.has(deckID))continue;
   if(visited.size>=maxCells){limited=true;continue;}
   visited.add(deckID);cells.add(id);queue.push(next);
  }
 }
 return {cells,limited};
}
