import type {Garden} from './state';
import {EDGE_DIRECTIONS,propFor,shapeOf,terrainLevel,TERRAIN_STEP,wallAt,yardNeighbor,yardSide} from './plot';
/** Stable asset ID for the four actual yellow street lantern frames. */
export const YARD_LANTERN=10000004;
export const isYardLantern=(piece:number)=>propFor(piece)?.id===YARD_LANTERN;
export type YardLighting={strength:number[];lanterns:number[]};
/** A bounded display-only light field derived from the confirmed layout.
 * Closed edges and legacy full-tile walls stop light; a window transmits a
 * smaller beam. Tall terraces block it, and routes around obstacles remain
 * possible. Lamps never accumulate to overexposure and preview ghosts carry
 * no light until placed. This changes neither travel rules nor save data. */
export function yardLighting(home:Garden):YardLighting{
 const side=yardSide(home.plot),count=side**2,strength=Array<number>(count).fill(0),lanterns:number[]=[];
 const height=Array.from({length:count},(_,i)=>terrainLevel(home.terrain,i)*TERRAIN_STEP+(home.plot?.[i]??[]).reduce((n,p)=>n+([5,42,21,21][shapeOf(p)]??0),0));
 const blocks=Array.from({length:count},(_,i)=>(home.plot?.[i]??[]).some(p=>shapeOf(p)===1));
 for(let i=0;i<count;i++)if(isYardLantern(home.plot?.[i]?.at(-1)??-1)){lanterns.push(i);strength[i]=4;}
 // Max-strength propagation with a fixed 49-cell bound and 4 intensity levels.
 for(let level=4;level>1;level--)for(let at=0;at<count;at++){
  if(strength[at]!==level||blocks[at])continue;
  for(const d of EDGE_DIRECTIONS){
   const to=yardNeighbor(at,d,side);if(to<0||Math.abs(height[at]-height[to])>TERRAIN_STEP||blocks[to])continue;
   const wall=wallAt(home.walls,at,d,side);
   if(wall&&(wall.kind==='wall'||wall.kind==='door'&&!wall.open))continue;
   const next=level-(wall?.kind==='window'?2:1);
   if(next>strength[to])strength[to]=next;
  }
 }
 return {strength,lanterns};
}
