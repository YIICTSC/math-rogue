import {EarthCover,type EarthChunk} from './atlasChunk';
import {MISSING_HEIGHT} from './rasterAtlas';

type Column={chunk:EarthChunk;index:number};
type Lookup=(x:number,z:number)=>Column|undefined;
const isRoad=(cover:number)=>cover===EarthCover.road||cover===EarthCover.marking;
const grade=(c:Column)=>c.chunk.deck[c.index];

/** Infer a grade-level crossing only if road surfaces continue on both sides of a rail.
 * Unknown chunks, bridges at different levels and water do not provide evidence. */
export function earthCrossing(column:Column,x:number,z:number,lookup:Lookup){
 const {chunk,index}=column,y=grade(column),track=chunk.track[index];
 if(!track||y===MISSING_HEIGHT||y!==chunk.heights[index]||chunk.water[index]!==MISSING_HEIGHT)return false;
 const dx=track===1?1:0,dz=track===2?1:0;
 function approach(sign:number){
  for(let n=1;n<=4;n++){
   const next=lookup(x+dx*n*sign,z+dz*n*sign);
   if(!next||grade(next)!==y||next.chunk.water[next.index]!==MISSING_HEIGHT||next.chunk.building[next.index])return false;
   if(isRoad(next.chunk.cover[next.index]))return true;
   if(!next.chunk.track[next.index])return false;
  }
  return false;
 }
 return approach(-1)&&approach(1);
}

/** Visual edge rail on mapped elevated roadway only; no phantom edge at an unloaded chunk. */
export function earthGuardrail(column:Column,neighbor:Column|undefined){
 const {chunk,index}=column,y=grade(column);
 if(!neighbor||!isRoad(chunk.cover[index])||chunk.track[index]||chunk.building[index]||y===MISSING_HEIGHT||y-chunk.heights[index]<3)return false;
 const next=grade(neighbor);
 if(neighbor.chunk.building[neighbor.index])return false;
 if(next!==MISSING_HEIGHT&&Math.abs(next-y)<=1)return false;
 return neighbor.chunk.heights[neighbor.index]<=y-2;
}

export function earthFacadeTint(style:number,storey:number,block:string,color:string){
 // Subtle inferred facade bands, not changes to structural material or surveyed colours.
 if(style===2&&block==='whiteconcrete'&&storey%4===3)return '#a4b6bd';
 if(style===3&&block==='brick'&&storey%4===3)return '#937c6c';
 if(style===5&&block==='blueglass'&&storey%4===3)return '#58747e';
 return color;
}

/** Inferred crossing sign on a verge at either end of the road, not in the carriageway.
 * Use the same handed layout on both ends, and never infer a sign across missing data. */
export function earthCrossingPost(column:Column,x:number,z:number,lookup:Lookup){
 const {chunk,index}=column,y=chunk.heights[index];
 if(chunk.building[index]||chunk.water[index]!==MISSING_HEIGHT||chunk.deck[index]!==MISSING_HEIGHT||
   ![EarthCover.grass,EarthCover.pavement].some(v=>v===chunk.cover[index]))return false;
 for(const sign of [-1,1]){
  for(const axis of [1,2]){
   const dx=axis===1?sign:0,dz=axis===2?sign:0;
   const track=lookup(x+dx,z+dz);
   if(!track||track.chunk.track[track.index]!==axis||grade(track)!==y||earthCrossing(track,x+dx,z+dz,lookup))continue;
   const tx=x+dx+dz,tz=z+dz+dx,inside=lookup(tx,tz);
   if(inside&&inside.chunk.track[inside.index]===axis&&grade(inside)===y&&earthCrossing(inside,tx,tz,lookup))return true;
  }
 }
 return false;
}

type CrossingCart={x:number;y:number;z:number;moving:boolean};
/** Warn about a cart occupying a nearby crossing even if stopped, or a moving cart on connected track.
 * Bounded loaded-track search. This is a game warning, not a prediction of actual trains.
 * Ignore disconnected/grade-separated rails, and never claim a clear crossing from missing tiles. */
export function earthCrossingTraffic(x:number,y:number,z:number,lookup:Lookup,carts:readonly CrossingCart[]){
 const ax=Math.floor(x),az=Math.floor(z);
 const near=carts.filter(c=>Math.abs(c.x-ax)<=32&&Math.abs(c.z-az)<=32&&Math.abs(c.y-y)<=8);
 if(!near.length)return false;
 const occupied=new Set(near.map(c=>[c.x,c.y,c.z].join(',')));
 const moving=new Set(near.filter(c=>c.moving).map(c=>[c.x,c.y,c.z].join(',')));
 type Cell={x:number;y:number;z:number;distance:number};
 const queue:Cell[]=[],seen=new Set<string>();
 const add=(cell:Cell)=>{const key=[cell.x,cell.y,cell.z].join(',');if(!seen.has(key)){seen.add(key);queue.push(cell);}};
 for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){
  if(dx*dx+dz*dz>25)continue;
  const c=lookup(ax+dx,az+dz);
  if(c&&Math.abs(grade(c)-y)<=2&&earthCrossing(c,ax+dx,az+dz,lookup)){
   if(occupied.has([ax+dx,grade(c),az+dz].join(',')))return true;
   if(moving.size)add({x:ax+dx,y:grade(c),z:az+dz,distance:0});
  }
 }
 for(let i=0;i<queue.length&&i<1536;i++){
  const cell=queue[i];
  if(moving.has([cell.x,cell.y,cell.z].join(',')))return true;
  if(cell.distance>=24)continue;
  for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const c=lookup(cell.x+dx,cell.z+dz);
   if(!c||!c.chunk.track[c.index]||Math.abs(grade(c)-cell.y)>1)continue;
   add({x:cell.x+dx,y:grade(c),z:cell.z+dz,distance:cell.distance+1});
  }
 }
 return false;
}
