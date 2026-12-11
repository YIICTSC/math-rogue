import {isIslandVisitTerrain,validIslandVisitSize,type IslandVisitPreview,type IslandVisitTerrain} from './islandVisitPreview';

export const VISIT_CODE=/^[A-F0-9]{16}$/;
export const VISIT_SESSION=/^[A-Za-z0-9_-]{43}$/;
export const VISIT_MAX_MS=15*60_000;
export const VISIT_REJOIN_MS=45_000;
export const VISIT_MAX_PLAYERS=4 as const;
export const VISIT_MAX_SEAT_ID=1000;
export const VISIT_PACKET_LIMIT=48*1024;
export type IslandVisitClientOpen=Readonly<{type:'open';confirmed:true;map:IslandVisitPreview}>;
export type IslandVisitClientMessage=IslandVisitClientOpen
 |Readonly<{type:'request';code:string}>
 |Readonly<{type:'resume';code:string;token:string}>
 |Readonly<{type:'approve'|'decline'|'revoke';seat:number}>
 |Readonly<{type:'leave'|'close'}>;
export type IslandVisitSeat=Readonly<{seat:number;approved:boolean;connected:boolean}>;
export type IslandVisitServerMessage=
 |Readonly<{type:'session';role:'host'|'guest';code:string;token:string;expiresAt:number;maxPlayers:typeof VISIT_MAX_PLAYERS}>
 |Readonly<{type:'roster';guests:readonly IslandVisitSeat[]}>
 |Readonly<{type:'view';map:IslandVisitPreview}>
 |Readonly<{type:'waiting'|'paused'|'closed'|'denied'}>;

function record(value:unknown):Record<string,unknown>|null{
 return value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
}
function exact(o:Record<string,unknown>,...keys:string[]){
 return Object.keys(o).length===keys.length&&keys.every(key=>Object.hasOwn(o,key));
}
export function isIslandVisitCode(s:unknown):s is string{return typeof s==='string'&&VISIT_CODE.test(s);}
export function isIslandVisitToken(s:unknown):s is string{return typeof s==='string'&&VISIT_SESSION.test(s);}
function isSeat(n:unknown):n is number{return typeof n==='number'&&Number.isSafeInteger(n)&&n>=1&&n<=VISIT_MAX_SEAT_ID;}
function time(n:unknown):n is number{return typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;}
export function normalizeIslandVisitCode(s:string):string|null{
 const normalized=s.trim().toUpperCase();return isIslandVisitCode(normalized)?normalized:null;
}
export function readIslandVisitWire(value:unknown):IslandVisitPreview|null{
 const v=record(value);
 if(!v||!exact(v,'version','access','width','height','terrain')||v.version!==1||v.access!=='view-only')return null;
 const {width,height,terrain}=v;
 if(typeof width!=='number'||typeof height!=='number'||!validIslandVisitSize(width,height)||!Array.isArray(terrain)||terrain.length!==width*height)return null;
 const copy:IslandVisitTerrain[]=[];
 for(const cell of terrain){if(!isIslandVisitTerrain(cell))return null;copy.push(cell);}
 return Object.freeze({version:1,access:'view-only',width,height,terrain:Object.freeze(copy)});
}
export function decodeIslandVisitClient(input:unknown):IslandVisitClientMessage|null{
 const v=record(input);if(!v)return null;
 switch(v.type){
 case 'open':{
  if(!exact(v,'type','confirmed','map')||v.confirmed!==true)return null;
  const map=readIslandVisitWire(v.map);return map?{type:'open',confirmed:true,map}:null;
 }
 case 'request':return exact(v,'type','code')&&isIslandVisitCode(v.code)?{type:'request',code:v.code}:null;
 case 'resume':return exact(v,'type','code','token')&&isIslandVisitCode(v.code)&&isIslandVisitToken(v.token)?{type:'resume',code:v.code,token:v.token}:null;
 case 'approve':case 'decline':case 'revoke':
  return exact(v,'type','seat')&&isSeat(v.seat)?{type:v.type,seat:v.seat}:null;
 case 'leave':case 'close':return exact(v,'type')?{type:v.type}:null;
 }
 return null;
}
export function decodeIslandVisitServer(input:unknown):IslandVisitServerMessage|null{
 const v=record(input);if(!v)return null;
 switch(v.type){
 case 'session':
  if(exact(v,'type','role','code','token','expiresAt','maxPlayers')&&(v.role==='host'||v.role==='guest')&&isIslandVisitCode(v.code)&&isIslandVisitToken(v.token)&&time(v.expiresAt)&&v.expiresAt>0&&v.maxPlayers===VISIT_MAX_PLAYERS)
   return {type:'session',role:v.role,code:v.code,token:v.token,expiresAt:v.expiresAt,maxPlayers:VISIT_MAX_PLAYERS};
  return null;
 case 'roster':{
  if(!exact(v,'type','guests')||!Array.isArray(v.guests)||v.guests.length>=VISIT_MAX_PLAYERS)return null;
  const guests:IslandVisitSeat[]=[];let prior=0;
  for(const item of v.guests){
   const g=record(item);
   if(!g||!exact(g,'seat','approved','connected')||!isSeat(g.seat)||g.seat<=prior||typeof g.approved!=='boolean'||typeof g.connected!=='boolean')return null;
   guests.push({seat:g.seat,approved:g.approved,connected:g.connected});prior=g.seat;
  }
  return {type:'roster',guests};
 }
 case 'view':{
  if(!exact(v,'type','map'))return null;
  const map=readIslandVisitWire(v.map);return map?{type:'view',map}:null;
 }
 case 'waiting':case 'paused':case 'closed':case 'denied':
  return exact(v,'type')?{type:v.type}:null;
 }
 return null;
}
/** Apply the byte limit before JSON parsing. WS framing and binary rejection are the adapter's job. */
export function readIslandVisitPacket(raw:unknown):unknown{
 if(typeof raw!=='string'||raw.length>VISIT_PACKET_LIMIT||new TextEncoder().encode(raw).byteLength>VISIT_PACKET_LIMIT)return null;
 try{return JSON.parse(raw) as unknown;}catch{return null;}
}
export type IslandVisitClient=IslandVisitClientMessage;
export type IslandVisitServer=IslandVisitServerMessage;
