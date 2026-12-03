import {MAX_ISLAND_HIGHLANDS} from './islandHighlandTopology';
import type {IslandScenePoint,IslandSceneWorld} from './islandSceneTypes';

export const highlandVisualKey=(x:number,z:number)=>x+','+z;
export type HighlandEdges={north:boolean;east:boolean;south:boolean;west:boolean};
/** The presentation follows explicit saved points. No implicit height from water, bridge or paths. */
export function highlandVisualCells(world:IslandSceneWorld,points:readonly IslandScenePoint[]|undefined){
 const cells=new Map<string,IslandScenePoint>();
 if(!points?.length)return cells;
 for(const p of points){
  if(!Number.isInteger(p.x)||!Number.isInteger(p.z)||p.x<0||p.z<0||p.x>=world.width||p.z>=world.height||
   world.tiles[p.z*world.width+p.x]?.terrain!=='grass')continue;
  let touchesWater=false;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   const x=p.x+dx,z=p.z+dz,t=x>=0&&x<world.width&&z>=0&&z<world.height?world.tiles[z*world.width+x]?.terrain:undefined;
   if(!t||t==='river'||t==='sea'||t==='bridge')touchesWater=true;
  }
  if(touchesWater)continue;
  cells.set(highlandVisualKey(p.x,p.z),p);
  if(cells.size>=MAX_ISLAND_HIGHLANDS)break;
 }
 return cells;
}
export function highlandVisualEdges(cells:ReadonlyMap<string,IslandScenePoint>,x:number,z:number):HighlandEdges{
 return {
  north:cells.has(highlandVisualKey(x,z-1)),east:cells.has(highlandVisualKey(x+1,z)),
  south:cells.has(highlandVisualKey(x,z+1)),west:cells.has(highlandVisualKey(x-1,z)),
 };
}
const EMPTY:HighlandEdges={north:false,east:false,south:false,west:false};
export function drawHighlandMapCell(ctx:CanvasRenderingContext2D,left:number,top:number,unit:number,dark:boolean,edges:HighlandEdges=EMPTY){
 const margin=.06,depth=.15;
 const x1=left+(edges.west?0:margin)*unit,z1=top+(edges.north?0:margin)*unit;
 const x2=left+(edges.east?1:1-margin)*unit,z2=top+(edges.south?1:1-margin)*unit;
 const rounding=(a:boolean,b:boolean)=>a||b?0:unit*.13;
 const corners=[rounding(edges.west,edges.north),rounding(edges.north,edges.east),rounding(edges.east,edges.south),rounding(edges.south,edges.west)];
 const rounded=(bottom:number)=>{
  const [nw,ne,se,sw]=corners;
  ctx.beginPath();ctx.moveTo(x1+nw,z1);ctx.lineTo(x2-ne,z1);
  ctx.quadraticCurveTo(x2,z1,x2,z1+ne);ctx.lineTo(x2,bottom-se);
  ctx.quadraticCurveTo(x2,bottom,x2-se,bottom);ctx.lineTo(x1+sw,bottom);
  ctx.quadraticCurveTo(x1,bottom,x1,bottom-sw);ctx.lineTo(x1,z1+nw);
  ctx.quadraticCurveTo(x1,z1,x1+nw,z1);ctx.closePath();
 };
 ctx.save();
 rounded(z2);ctx.fillStyle=dark?'#745a54':'#9d704c';ctx.fill();
 rounded(z2-(edges.south?0:depth*unit));
 ctx.fillStyle=dark?'#648063':'#a5c778';ctx.fill();
 ctx.fillStyle=dark?'#698969':'#c0d592';
 ctx.fillRect(x1+(edges.west?0:.14*unit),z1+.05*unit,Math.max(unit*.2,x2-x1-(edges.west?0:.14*unit)-(edges.east?0:.14*unit)),.045*unit);
 ctx.restore();
}
