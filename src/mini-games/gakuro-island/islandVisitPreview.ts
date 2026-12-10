/** Terrain-only visitor projection. Never put a normal island save on the wire. */
export const ISLAND_VISIT_TERRAINS=['grass','sand','sea','river','bridge','plaza','path'] as const;
export type IslandVisitTerrain=typeof ISLAND_VISIT_TERRAINS[number];
const allowed:ReadonlySet<unknown>=new Set(ISLAND_VISIT_TERRAINS);
export const ISLAND_VISIT_MAX_EDGE=64;
export type IslandVisitPreview=Readonly<{version:1;access:'view-only';width:number;height:number;terrain:readonly IslandVisitTerrain[]}>;
type Tile=Readonly<{x:number;z:number;terrain:unknown}>;
export type IslandVisitGeometry=Readonly<{width:number;height:number;tiles:readonly Tile[]}>;
const badSize=(n:number)=>!Number.isSafeInteger(n)||n<1||n>ISLAND_VISIT_MAX_EDGE;
export function isIslandVisitTerrain(value:unknown):value is IslandVisitTerrain{return allowed.has(value);}
export function validIslandVisitSize(width:unknown,height:unknown):boolean{
 return typeof width==='number'&&typeof height==='number'&&!badSize(width)&&!badSize(height);
}
export function createIslandVisitPreview({width,height,tiles}:IslandVisitGeometry):IslandVisitPreview|null{
 if(!validIslandVisitSize(width,height)||!Array.isArray(tiles)||tiles.length!==width*height)return null;
 const terrain=Array<IslandVisitTerrain>(width*height);
 const occupied=new Uint8Array(terrain.length);
 for(const cell of tiles){
  if(!cell||!Number.isSafeInteger(cell.x)||!Number.isSafeInteger(cell.z)||cell.x<0||cell.x>=width||cell.z<0||cell.z>=height||!isIslandVisitTerrain(cell.terrain))return null;
  const i=cell.z*width+cell.x;
  if(occupied[i])return null;
  occupied[i]=1;terrain[i]=cell.terrain;
 }
 return Object.freeze({version:1,access:'view-only',width,height,terrain:Object.freeze(terrain)});
}
