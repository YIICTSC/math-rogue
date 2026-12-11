import type {IslandPoint,IslandState} from './engine';
import {islandBridges,spanFromEndpoints} from './islandBridgeTopology';
import {previewIslandBridge} from './islandBridgePreview';

const directions=[[0,-1],[1,0],[0,1],[-1,0]] as const;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export type TerrainPlanBridge=Readonly<{
 key:string;mode:'bridge-place'|'bridge-remove';start:IslandPoint;end:IslandPoint;water:readonly IslandPoint[];direction:number;
}>;

export function getTerrainPlanBridges(state:IslandState):TerrainPlanBridge[]{
 if(state.bambooExpedition.active)return [];
 const start=state.position,result:TerrainPlanBridge[]=[];
 for(const [direction,[dx,dz]] of directions.entries()){
  for(let n=2;n<=5;n++){
   const end={x:start.x+dx*n,z:start.z+dz*n},p=previewIslandBridge(state,start,end);
   if(p.code!=='preview'&&p.code!=='not-enough')continue;
   const span=spanFromEndpoints(start,end); if(!span)continue;
   result.push({key:'place:'+span.id,mode:'bridge-place',start,end,water:span.water,direction});
   break;
  }
 }
 for(const b of islandBridges(state)){
  if(b.water.some(p=>distance(p,start)===0))continue;
  const [near,far]=distance(b.start,start)<=distance(b.end,start)?[b.start,b.end]:[b.end,b.start];
  if(distance(near,start)>1)continue;
  const direction=directions.findIndex(([dx,dz])=>dx===Math.sign(far.x-near.x)&&dz===Math.sign(far.z-near.z));
  if(direction>=0)result.push({key:'remove:'+b.id,mode:'bridge-remove',start:near,end:far,water:b.water,direction});
 }
 return result;
}
