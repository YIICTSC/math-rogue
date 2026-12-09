import {decodeIsland,GROUNDS,OBJECTS,paint,type Island,type Point,type Tile} from './islandCreativeStudioData';

export const ROOM_PACKET_LIMIT=60*1024;
export type Brush={layer:'ground';value:Tile['ground']}|{layer:'prop';value:Tile['prop']};
export type Edit={revision:number;point:Point;brush:Brush};
export type Access='viewer'|'editor';
export interface Snapshot {revision:number;island:Island;access:Access}

function map(value:unknown):Record<string,unknown>|undefined{
 return value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:undefined;
}
const safeInt=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const allowed=<T extends string>(items:readonly T[],v:unknown):v is T=>items.includes(v as T);
export function decodeEdit(value:unknown):Edit|undefined{
 const a=map(value),p=map(a?.point),b=map(a?.brush);
 if(!a||!p||!b||!safeInt(a.revision)||!safeInt(p.x)||!safeInt(p.z))return;
 if(b.layer==='ground'&&allowed(GROUNDS,b.value))return {revision:a.revision,point:{x:p.x,z:p.z},brush:{layer:'ground',value:b.value}};
 if(b.layer==='prop'&&allowed(OBJECTS,b.value))return {revision:a.revision,point:{x:p.x,z:p.z},brush:{layer:'prop',value:b.value}};
}
export function decodeSessionSnapshot(value:unknown):Snapshot|undefined{
 const s=map(value);
 if(!s||!safeInt(s.revision)||(s.access!=='viewer'&&s.access!=='editor'))return;
 const island=decodeIsland(s.island);
 if(island?.id!=='workshop-live')return;
 return {revision:s.revision,island,access:s.access};
}
export function readRoomPacket(raw:unknown){
 if(typeof raw!=='string'||raw.length>ROOM_PACKET_LIMIT||new TextEncoder().encode(raw).byteLength>ROOM_PACKET_LIMIT)return;
 try{return map(JSON.parse(raw));}catch{return;}
}
export function newWorkshopInvite(){
 return Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
}
export function normalizeWorkshopInvite(code:string){
 return /^[a-f0-9]{24}$/.test(code.trim().toLowerCase())?code.trim().toLowerCase():undefined;
}
/** Pure authority for one isolated draft. It knows no regular island, economy or account. */
export class WorkshopAuthority {
 private current:Island;
 private number=0;
 private guestAccess:Access='viewer';
 constructor(source:Island){
  const island=decodeIsland(source);if(!island)throw Error('Invalid workshop island');
  this.current={...island,id:'workshop-live'};
 }
 get revision(){return this.number;}
 get access(){return this.guestAccess;}
 snapshot():Snapshot{return {revision:this.number,island:this.current,access:this.guestAccess};}
 grant(access:Access){
  if(this.guestAccess!==access){this.guestAccess=access;this.number++;}
 }
 apply(role:'host'|'guest',raw:unknown){
  if(role==='guest'&&this.guestAccess!=='editor')return 'denied' as const;
  const edit=decodeEdit(raw);
  if(!edit||edit.point.x>=this.current.size||edit.point.z>=this.current.size)return 'invalid' as const;
  if(edit.revision!==this.number)return 'stale' as const;
  const property=edit.brush.layer==='ground'?{ground:edit.brush.value}:{prop:edit.brush.value};
  const next=paint(this.current,edit.point,property);
  if(next===this.current)return 'unchanged' as const;
  this.current=next;this.number++;return 'applied' as const;
 }
}
