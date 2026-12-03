export const ISLAND_SEASONAL_PICKUP_MAX=6;
export type IslandSeasonalPickupKind='snowflake'|'star-fragment';
export type IslandSeasonalPickup={x:number;z:number;kind:IslandSeasonalPickupKind};
export const islandSeasonalPickupKinds=['snowflake','star-fragment'] as const;
export const islandSeasonalPickupLook={
 snowflake:{file:'island-nature-snowflake-crystal.glb',color:'#b9e6f5',edge:'#367a9e'},
 'star-fragment':{file:'island-nature-star-fragment.glb',color:'#f6c862',edge:'#985725'},
};
export function islandSeasonalPickupVisuals(items:readonly IslandSeasonalPickup[]){
 const unique=new Map<string,IslandSeasonalPickup>();
 for(const p of items){
  if(!Number.isInteger(p.x)||!Number.isInteger(p.z)||!islandSeasonalPickupKinds.includes(p.kind))continue;
  const key=p.x+','+p.z;
  if(!unique.has(key))unique.set(key,p);
  if(unique.size===ISLAND_SEASONAL_PICKUP_MAX)break;
 }
 return [...unique.values()];
}
/** Same silhouettes in WebGL fallback and Canvas 2D, with no textures. */
export function islandSeasonalPickupOutline(kind:IslandSeasonalPickupKind){
 const polar=(a:number,r:number)=>[Math.sin(a)*r,Math.cos(a)*r] as const;
 if(kind==='star-fragment')return Array.from({length:10},(_,i)=>polar(i*Math.PI/5,i%2?.47:1));
 return Array.from({length:6},(_,i)=>{
  const a=i*Math.PI/3;
  return [polar(a-.20,.34),polar(a-.13,.99),polar(a+.13,.99),polar(a+.20,.34)];
 }).flat();
}
export function drawIslandSeasonalPickup2d(ctx:CanvasRenderingContext2D,left:number,top:number,unit:number,kind:IslandSeasonalPickupKind){
 const look=islandSeasonalPickupLook[kind],coords=islandSeasonalPickupOutline(kind);
 const center=unit*.5,r=Math.max(3,unit*.27);
 ctx.save();ctx.beginPath();
 coords.forEach(([x,y],i)=>i===0?ctx.moveTo(left+center+x*r,top+center-y*r):ctx.lineTo(left+center+x*r,top+center-y*r));
 ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=Math.max(1,unit*.042);
 ctx.strokeStyle=look.edge;ctx.fillStyle=look.color;ctx.fill();ctx.stroke();ctx.restore();
}
