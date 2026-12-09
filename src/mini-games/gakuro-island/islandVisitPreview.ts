import type {IslandWorld,Terrain} from './engine';

const TERRAIN=Object.freeze({
 grass:'grass',sand:'sand',sea:'sea',river:'river',bridge:'bridge',plaza:'plaza',path:'path',
} satisfies Record<Terrain,Terrain>);
const MAX_EDGE=64;
type BaseGeometry=Pick<IslandWorld,'width'|'height'|'tiles'>;

export type IslandVisitPreview=Readonly<{
 version:1;
 access:'view-only';
 width:number;
 height:number;
 /** Row-major public terrain at index z * width + x. No other map state. */
 terrain:readonly Terrain[];
}>;

/**
 * Offline projection of host-selected base map geometry only.
 * Callers must never pass local-save or account data in place of geometry.
 * This is neither an authorization decision nor a network payload decoder.
 */
export function createIslandVisitPreview(source:BaseGeometry):IslandVisitPreview|null{
 const {width,height,tiles}=source;
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)
  ||width<1||height<1||width>MAX_EDGE||height>MAX_EDGE
  ||!Array.isArray(tiles)||tiles.length!==width*height)return null;
 const terrain=Array<Terrain>(width*height);
 const occupied=new Uint8Array(terrain.length);
 for(const cell of tiles){
  if(!cell||!Number.isSafeInteger(cell.x)||!Number.isSafeInteger(cell.z)
   ||cell.x<0||cell.x>=width||cell.z<0||cell.z>=height
   ||typeof cell.terrain!=='string'||!Object.hasOwn(TERRAIN,cell.terrain))return null;
  const index=cell.z*width+cell.x;
  if(occupied[index])return null;
  occupied[index]=1;
  terrain[index]=TERRAIN[cell.terrain];
 }
 return Object.freeze({version:1,access:'view-only',width,height,terrain:Object.freeze(terrain)});
}
