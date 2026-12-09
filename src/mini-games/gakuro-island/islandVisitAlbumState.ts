import {GARDEN_OP} from './islandSharedGarden';
import type {IslandVisitPreview} from './islandVisitPreview';
import {visitRecord} from './islandVisitWire';

export const ALBUM_CAPACITY=6;
export const ALBUM_TONES=['day','sunset','moon'] as const;
export type AlbumTone=typeof ALBUM_TONES[number];
export type AlbumFrame=Readonly<{x:number;z:number;tone:AlbumTone}>;
export type AlbumPhoto=AlbumFrame&Readonly<{id:number}>;
export type AlbumView=Readonly<{rev:number;photos:readonly AlbumPhoto[]}>;
export type AlbumState=AlbumView&Readonly<{ops:readonly string[]}>;
type Geometry=Pick<IslandVisitPreview,'width'|'height'>;
type AlbumResult='accepted'|'invalid'|'duplicate'|'stale'|'full'|'forbidden';
const MAX_REV=48;
const int=(x:unknown,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=max;
const tone=(x:unknown):x is AlbumTone=>x==='day'||x==='sunset'||x==='moon';

function frame(raw:unknown,map:Geometry):AlbumFrame|null{
 const d=visitRecord(raw);
 return d&&int(d.x,map.width-1)&&int(d.z,map.height-1)&&tone(d.tone)?{x:d.x,z:d.z,tone:d.tone}:null;
}
export function readAlbumView(raw:unknown,map:Geometry):AlbumView|null{
 const d=visitRecord(raw);
 if(!d||!int(d.rev,MAX_REV)||!Array.isArray(d.photos)||d.photos.length>Math.min(ALBUM_CAPACITY,d.rev))return null;
 const photos:AlbumPhoto[]=[];let last=0;
 for(const photo of d.photos){
  const p=frame(photo,map),id=visitRecord(photo)?.id;
  if(!p||!int(id,d.rev)||id<=last)return null;
  photos.push(Object.freeze({...p,id}));last=id;
 }
 return Object.freeze({rev:d.rev,photos:Object.freeze(photos)});
}
export function readAlbumState(raw:unknown,map:Geometry):AlbumState|null{
 const d=visitRecord(raw),album=readAlbumView(raw,map);
 if(!d||!album||!Array.isArray(d.ops)||d.ops.length!==album.rev)return null;
 const ops:string[]=[];
 for(const op of d.ops){if(typeof op!=='string'||!GARDEN_OP.test(op)||ops.includes(op))return null;ops.push(op);}
 return Object.freeze({...album,ops:Object.freeze(ops)});
}
export function emptyAlbum():AlbumState{
 return Object.freeze({rev:0,photos:Object.freeze([]),ops:Object.freeze([])});
}
export function applyAlbumCommand(s:AlbumState,input:unknown,map:Geometry,host:boolean):{state:AlbumState;result:AlbumResult}{
 const d=visitRecord(input);
 if(!d||Object.keys(d).length!==4||typeof d.id!=='string'||!GARDEN_OP.test(d.id)||!int(d.rev,MAX_REV))return {state:s,result:'invalid'};
 if(s.ops.includes(d.id))return {state:s,result:'duplicate'};
 if(s.rev!==d.rev)return {state:s,result:'stale'};
 if(s.rev===MAX_REV)return {state:s,result:'full'};
 let photos=[...s.photos];
 if(d.action==='take'){
  const rawFrame=visitRecord(d.frame),p=frame(rawFrame,map);if(!p||!rawFrame||Object.keys(rawFrame).length!==3)return {state:s,result:'invalid'};
  if(photos.length>=ALBUM_CAPACITY)return {state:s,result:'full'};
  photos.push({...p,id:s.rev+1});
 }else if(d.action==='remove'){
  if(!host)return {state:s,result:'forbidden'};
  if(!int(d.photo,s.rev)||!photos.some(p=>p.id===d.photo))return {state:s,result:'invalid'};
  photos=photos.filter(p=>p.id!==d.photo);
 }else return {state:s,result:'invalid'};
 const state=readAlbumState({rev:s.rev+1,photos,ops:[...s.ops,d.id]},map);
 return state?{state,result:'accepted'}:{state:s,result:'invalid'};
}
