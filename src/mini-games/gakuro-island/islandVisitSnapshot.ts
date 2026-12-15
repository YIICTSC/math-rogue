import {ISLAND_VISIT_TERRAINS,type IslandVisitPreview} from './islandVisitPreview';

const VERSION=1,MAX_EDGE=13,MAX_HASH_LENGTH=96;
const safeEdge=(n:number)=>Number.isInteger(n)&&n>=1&&n<=MAX_EDGE;
function base64url(bytes:Uint8Array){
 return btoa(String.fromCharCode(...bytes)).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
}

/** Only dimensions and 3-bit terrain IDs. No map origin, account, save, name or timestamp can be encoded. */
export function encodeIslandVisitSnapshot(map:IslandVisitPreview):string|null{
 const {width,height,terrain}=map;
 if(map.version!==1||map.access!=='view-only'||!safeEdge(width)||!safeEdge(height)||!Array.isArray(terrain)||terrain.length!==width*height)return null;
 const bytes=new Uint8Array(3+Math.ceil(terrain.length*3/8));bytes.set([VERSION,width,height]);
 for(let i=0;i<terrain.length;i++){
  const id=ISLAND_VISIT_TERRAINS.indexOf(terrain[i]);
  if(id<0)return null;
  const bit=i*3,index=3+(bit>>3),shift=bit&7;
  bytes[index]|=id<<shift;
  if(shift>5)bytes[index+1]|=id>>(8-shift);
 }
 return '#v1.'+base64url(bytes);
}

export function decodeIslandVisitSnapshot(hash:string):IslandVisitPreview|null{
 if(hash.length>MAX_HASH_LENGTH||!/^#v1\.[A-Za-z0-9_-]+$/.test(hash))return null;
 const code=hash.slice(4);
 let bytes:Uint8Array;
 try{bytes=Uint8Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));}catch{return null;}
 const [version,width,height]=bytes;
 if(version!==VERSION||!safeEdge(width)||!safeEdge(height)||bytes.length!==3+Math.ceil(width*height*3/8)||code!==base64url(bytes))return null;
 const terrain:IslandVisitPreview['terrain'][number][]=[];
 for(let i=0;i<width*height;i++){
  const bit=i*3,index=3+(bit>>3),shift=bit&7;
  const id=((bytes[index]|((bytes[index+1]??0)<<8))>>shift)&7;
  const tag=ISLAND_VISIT_TERRAINS[id];
  if(!tag)return null;
  terrain.push(tag);
 }
 const map=Object.freeze({version:1 as const,access:'view-only' as const,width,height,terrain:Object.freeze(terrain)});
 // Reject changes to unoccupied bits as well as alternative Base64 spellings.
 return encodeIslandVisitSnapshot(map)===hash?map:null;
}

export function createIslandVisitSnapshotLink(map:IslandVisitPreview,applicationUrl:string):string|null{
 const hash=encodeIslandVisitSnapshot(map);
 if(!hash)return null;
 try{
  const base=new URL(applicationUrl);
  if(base.protocol!=='https:'||base.username||base.password)return null;
  const url=new URL('./island-visit.html',base);url.hash=hash;return url.href;
 }catch{return null;}
}
