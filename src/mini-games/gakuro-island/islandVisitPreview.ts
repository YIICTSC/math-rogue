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

/** This selection is local-only. Neither the selection nor the island's absolute coordinates travel. */
export type IslandVisitHostScope='near'|'around'|'whole';
export type IslandVisitHostGeometry=IslandVisitGeometry&Readonly<{center?:Readonly<{x:number;z:number}>}>;
const scopeEdges={near:7,around:13} as const;
export function createIslandVisitHostPreview(geometry:IslandVisitHostGeometry,scope:IslandVisitHostScope):IslandVisitPreview|null{
 const source=createIslandVisitPreview(geometry);
 if(!source)return null;
 if(scope==='whole')return source;
 if(scope!=='near'&&scope!=='around')return null;
 const point=geometry.center;
 const {width:fullWidth,height:fullHeight}=source;
 if(!point||!Number.isSafeInteger(point.x)||!Number.isSafeInteger(point.z)||point.x<0||point.z<0||point.x>=fullWidth||point.z>=fullHeight)return null;
 const edge=scopeEdges[scope];
 const width=Math.min(edge,fullWidth),height=Math.min(edge,fullHeight);
 const left=Math.min(fullWidth-width,Math.max(0,point.x-Math.floor(width/2)));
 const top=Math.min(fullHeight-height,Math.max(0,point.z-Math.floor(height/2)));
 const terrain=Array.from({length:height},(_,i)=>source.terrain.slice((top+i)*fullWidth+left,(top+i)*fullWidth+left+width)).flat();
 return Object.freeze({version:1,access:'view-only',width,height,terrain:Object.freeze(terrain)});
}

/** Projection-relative spawn used by the local walk and optional cooperative exercise. */
export function islandVisitWalkStart(map:IslandVisitPreview):Readonly<{x:number;z:number}>|null{
 let first:Readonly<{x:number;z:number}>|null=null,bestRank=Infinity,bestDistance=Infinity;
 map.terrain.forEach((tag,i)=>{
  if(tag==='sea'||tag==='river')return;
  const x=i%map.width,z=Math.floor(i/map.width);
  const rank=tag==='plaza'?0:tag==='path'?1:tag==='bridge'?3:2;
  const distance=Math.abs(x-(map.width-1)/2)+Math.abs(z-(map.height-1)/2);
  if(rank<bestRank||(rank===bestRank&&distance<bestDistance)){
   bestRank=rank;bestDistance=distance;first={x,z};
  }
 });
 return first;
}
