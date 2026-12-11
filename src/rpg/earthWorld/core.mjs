/** Earth World phase 1: isolated, bounded test-region foundation. No external map data. */
export const CHUNK=16, LIMIT=1024, EARTH_RADIUS=6371008.8, MiB=1048576, CACHE_LIMIT=134217728, EDIT_LIMIT=20000;
const TEST_BLOCKS=["stone","plank","brick","dirt"];
function finite(n){if(typeof n!=='number'||!Number.isFinite(n))throw new Error('Invalid number');return n;}
function integer(n){if(!Number.isSafeInteger(n))throw new Error('Invalid integer');return n;}
function geo(lat,lon){finite(lat);finite(lon);if(Math.abs(lat)>85||lon< -180||lon>180)throw new Error('Unsupported geographic coordinate');return {lat,lon:lon===180?-180:lon};}
export function createRegion(lat,lon,size=512){const a=geo(lat,lon);if(![256,512,1024].includes(size))throw new Error('Invalid region size');return {version:1,source:'test-flat-v1',lat:a.lat,lon:a.lon,size};}
export function regionKey(r){const v=createRegion(r.lat,r.lon,r.size);if(r.version!==v.version||r.source!==v.source)throw new Error('Invalid region version');return JSON.stringify([v.version,v.source,v.lat,v.lon,v.size]);}
export function toLocal(r,lat,lon){regionKey(r);const a=geo(lat,lon),d=((a.lon-r.lon+540)%360)-180,k=Math.PI/180*EARTH_RADIUS;return {x:d*k*Math.cos(r.lat*Math.PI/180),z:-(a.lat-r.lat)*k};}
export function toGeo(r,x,z){regionKey(r);finite(x);finite(z);if(Math.abs(x)>LIMIT||Math.abs(z)>LIMIT)throw new Error('Outside local projection');const k=Math.PI/180*EARTH_RADIUS;return geo(r.lat-z/k,((r.lon+x/(k*Math.cos(r.lat*Math.PI/180))+540)%360)-180);}
export function inRegion(r,x,z){return Number.isSafeInteger(x)&&Number.isSafeInteger(z)&&x>=-r.size/2&&x<r.size/2&&z>=-r.size/2&&z<r.size/2;}
export function chunkAt(x,z){integer(x);integer(z);const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK);return {cx,cz,lx:x-cx*CHUNK,lz:z-cz*CHUNK};}
export function chunkKey(r,cx,cz){integer(cx);integer(cz);if(!inRegion(r,cx*CHUNK,cz*CHUNK))throw new Error('Chunk outside region');return regionKey(r)+':'+cx+','+cz;}
export function nearbyChunks(r,x,z,radius=2){if(!inRegion(r,x,z)||!Number.isInteger(radius)||radius<0||radius>6)throw new Error('Invalid chunk window');const {cx,cz}=chunkAt(x,z),out=[];for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++)if(inRegion(r,(cx+dx)*CHUNK,(cz+dz)*CHUNK))out.push({cx:cx+dx,cz:cz+dz});return out.sort((a,b)=>(a.cx-cx)**2+(a.cz-cz)**2-((b.cx-cx)**2+(b.cz-cz)**2)||a.cz-b.cz||a.cx-b.cx);}
export function makeTestChunk(r,cx,cz){chunkKey(r,cx,cz);return {version:1,cx,cz,heights:new Int16Array(CHUNK*CHUNK),surface:new Uint8Array(CHUNK*CHUNK)};}
export function chunkBytes(c){if(c.version!==1||!Number.isSafeInteger(c.cx)||!Number.isSafeInteger(c.cz)||!(c.heights instanceof Int16Array)||!(c.surface instanceof Uint8Array)||c.heights.length!==CHUNK*CHUNK||c.surface.length!==CHUNK*CHUNK)throw new Error('Invalid chunk');return c.heights.byteLength+c.surface.byteLength;}
export class ChunkCache{
 constructor(maxBytes=CACHE_LIMIT){integer(maxBytes);if(maxBytes<0||maxBytes>1024*MiB)throw new Error('Invalid cache budget');this.maxBytes=maxBytes;this.entries=new Map();this.bytes=0;}
 get(key){const v=this.entries.get(key);if(!v)return undefined;this.entries.delete(key);this.entries.set(key,v);return v.chunk;}
 put(key,chunk){const size=chunkBytes(chunk);if(size>this.maxBytes)return false;const prev=this.entries.get(key);if(prev){this.entries.delete(key);this.bytes-=prev.size;}while(this.bytes+size>this.maxBytes){const oldest=this.entries.keys().next().value;const v=this.entries.get(oldest);this.entries.delete(oldest);this.bytes-=v.size;}this.entries.set(key,{chunk,size});this.bytes+=size;return true;}
 clear(){this.entries.clear();this.bytes=0;}
}
export function editCell(r,x,y,z,block){if(!inRegion(r,x,z)||!Number.isSafeInteger(y)||y< -18||y>352||!(block===null||TEST_BLOCKS.includes(block)))throw new Error('Invalid edit');return {x,y,z,block};}
export function setEdit(r,edits,x,y,z,block){const e=editCell(r,x,y,z,block),key=x+','+y+','+z;if(!edits.has(key)&&edits.size>=EDIT_LIMIT)throw new Error('Edit limit reached');edits.set(key,e);return e;}
export function makeSave(r,edits){regionKey(r);if(!(edits instanceof Map)||edits.size>EDIT_LIMIT)throw new Error('Invalid edits');return {version:1,region:createRegion(r.lat,r.lon,r.size),edits:[...edits.values()].map(e=>editCell(r,e.x,e.y,e.z,e.block))};}
export function readSave(s){if(!s||s.version!==1||!Array.isArray(s.edits)||s.edits.length>EDIT_LIMIT)throw new Error('Invalid save');regionKey(s.region);const region=createRegion(s.region.lat,s.region.lon,s.region.size),edits=new Map();for(const e of s.edits){if(!e||typeof e!=='object')throw new Error('Invalid edit');setEdit(region,edits,e.x,e.y,e.z,e.block);}if(edits.size!==s.edits.length)throw new Error('Duplicate edit');return {region,edits};}
