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
