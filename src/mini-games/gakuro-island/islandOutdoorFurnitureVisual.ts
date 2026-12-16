import {MAX_ISLAND_OUTDOOR_FIXTURES} from './islandOutdoorTopology';
import type {IslandOutdoorFixture} from './islandOutdoorTopology';
export type OutdoorFurnitureKind='outdoor-bench'|'outdoor-lantern';
export type OutdoorFurnitureVisual=IslandOutdoorFixture&{fixture:OutdoorFurnitureKind};
export function isOutdoorFurniture(p:IslandOutdoorFixture):p is OutdoorFurnitureVisual{
 return p.fixture==='outdoor-bench'||p.fixture==='outdoor-lantern';
}
export const outdoorFurnitureKinds=['outdoor-bench','outdoor-lantern'] as const;
export const outdoorFurnitureAssets={
 'outdoor-bench':'island-outdoor-cedar-bench.glb',
 'outdoor-lantern':'island-outdoor-round-lantern.glb',
};
export function sanitizeOutdoorFurnitureVisuals<T extends OutdoorFurnitureVisual>(items:readonly T[]){
 const unique=new Map<string,T>();
 for(const p of items){
  if(!Number.isInteger(p.x)||!Number.isInteger(p.z)||!outdoorFurnitureKinds.includes(p.fixture)||![0,1,2,3].includes(p.rotation))continue;
  const key=p.x+','+p.z;
  if(!unique.has(key))unique.set(key,p);
  if(unique.size===MAX_ISLAND_OUTDOOR_FIXTURES)break;
 }
 return [...unique.values()];
}
export function drawOutdoorFurniture2d(ctx:CanvasRenderingContext2D,p:OutdoorFurnitureVisual,left:number,top:number,unit:number){
 ctx.save();ctx.translate(left+(p.x+.5)*unit,top+(p.z+.5)*unit);ctx.scale(unit,unit);ctx.rotate(-p.rotation*Math.PI/2);
 if(p.fixture==='outdoor-bench'){
  ctx.fillStyle='#5e4235';ctx.fillRect(-.40,-.22,.8,.42);
  ctx.fillStyle='#cc9b61';ctx.fillRect(-.33,-.09,.66,.23);
  ctx.fillStyle='#e0b776';ctx.fillRect(-.33,-.17,.66,.045);
 }else{
  ctx.beginPath();ctx.arc(0,0,.214,0,Math.PI*2);ctx.fillStyle='#345e57';ctx.fill();
  ctx.beginPath();ctx.arc(0,0,.104,0,Math.PI*2);ctx.fillStyle=p.lit===true?'#ffd575':'#817567';ctx.fill();
 }
 ctx.restore();
}
