import {definition,isPlayable} from './catalog';
import {viewFor} from './engine';
import type {ClubState} from './model';
import {validProfile} from './session';

/** A single offline CPU-table checkpoint. Full private rule state never
 * leaves this browser; live peer rooms and NPC story duels are not persisted. */
export const CLUB_PRACTICE_SAVE_KEY='learning-rogue:card-club:practice:v1';
const LIMIT=2_000_000;
export interface PracticeSnapshot {version:1;id:string;savedAt:number;state:ClubState}
export type PracticeRecord={status:'missing'|'invalid'}|{status:'ready';snapshot:PracticeSnapshot};
const integer=(n:unknown):n is number=>Number.isSafeInteger(n);
const nonNegative=(n:unknown):n is number=>integer(n)&&n>=0;
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const profileValid=(x:unknown):boolean=>validProfile(x);
const numbers=(x:unknown)=>Array.isArray(x)&&x.every(integer);
const checksum=(s:string)=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193);}return (h>>>0).toString(16).padStart(8,'0');};
export function validPracticeState(value:unknown):value is ClubState{
 if(!object(value)||value.version!==1||typeof value.game!=='string'||!isPlayable(value.game)||!nonNegative(value.seed)||!nonNegative(value.revision)||!nonNegative(value.round)||!['bid','play','reaction','round'].includes(String(value.phase))||!Array.isArray(value.players)||!definition(value.game).players.includes(value.players.length))return false;
 const n=value.players.length;
 if(!nonNegative(value.turn)||value.turn>=n||!nonNegative(value.dealer)||value.dealer>=n||!object(value.extra)||!Array.isArray(value.log)||!Array.isArray(value.trick)||!Array.isArray(value.lastTrick))return false;
 for(const [i,p] of value.players.entries()){
  if(!object(p)||!profileValid(p)||p.id!==(i===0?'local':'cpu-'+i)||p.cpu!==(i!==0)||!numbers(p.hand)||!numbers(p.taken)||!numbers(p.books)||typeof p.score!=='number'||!Number.isFinite(p.score)||!nonNegative(p.tricks)||typeof p.out!=='boolean'||!nonNegative(p.lives))return false;
 }
 for(const k of ['stock','discard','table','winners','whistHonors','whistWins','whistPoints'])if(!numbers(value[k]))return false;
 for(const pile of [value.trick,value.lastTrick])if(pile.some(t=>!object(t)||!nonNegative(t.player)||t.player>=n||!integer(t.card)))return false;
 if(value.log.some(e=>!object(e)||typeof e.key!=='string'||e.player!==undefined&&(!integer(e.player)||e.player < -1||e.player>=n)||e.card!==undefined&&!integer(e.card)||e.value!==undefined&&(typeof e.value!=='number'||!Number.isFinite(e.value))))return false;
 for(const k of ['trump','activeSuit','direction','claim','capturesBy'])if(!integer(value[k]))return false;
 for(const k of ['total','pool'])if(typeof value[k]!=='number'||!Number.isFinite(value[k]))return false;
 try{
  const s=value as unknown as ClubState;
  // Check the genuine recipient-safe engine projection before opening a room;
  // a damaged per-rule structure must not crash the table on resume.
  for(let i=0;i<n;i++){
   const view=viewFor(s,i);
   if(view.self!==i||view.game!==s.game||!Array.isArray(view.actions)||'recommendedMatch' in view||'recommended' in view.extra)return false;
  }
  return true;
 }catch{return false;}
}
export function encodePractice(snapshot:PracticeSnapshot):string|undefined{
 if(snapshot.version!==1||!/^p-[0-9a-f]{24}$/.test(snapshot.id)||!nonNegative(snapshot.savedAt)||!validPracticeState(snapshot.state))return;
 try{const payload=JSON.stringify(snapshot);if(payload.length>LIMIT)return;return JSON.stringify({version:1,checksum:checksum(payload),payload});}catch{return;}
}
export function decodePractice(raw:string|null):PracticeRecord{
 if(raw===null)return {status:'missing'};
 try{
  if(raw.length>LIMIT*2)return {status:'invalid'};
  const doc=JSON.parse(raw);
  if(!object(doc)||doc.version!==1||typeof doc.payload!=='string'||doc.payload.length>LIMIT||doc.checksum!==checksum(doc.payload))return {status:'invalid'};
  const data=JSON.parse(doc.payload);
  if(!object(data)||data.version!==1||typeof data.id!=='string'||!/^p-[0-9a-f]{24}$/.test(data.id)||!nonNegative(data.savedAt)||!validPracticeState(data.state))return {status:'invalid'};
  return {status:'ready',snapshot:{version:1,id:data.id,savedAt:data.savedAt,state:data.state}};
 }catch{return {status:'invalid'};}
}
export function readPractice(storage?:Pick<Storage,'getItem'>):PracticeRecord{
 try{return decodePractice((storage??localStorage).getItem(CLUB_PRACTICE_SAVE_KEY));}catch{return {status:'invalid'};}
}
export function writePractice(snapshot:PracticeSnapshot,storage?:Pick<Storage,'setItem'>):boolean{
 const encoded=encodePractice(snapshot);if(encoded===undefined)return false;
 try{(storage??localStorage).setItem(CLUB_PRACTICE_SAVE_KEY,encoded);return true;}catch{return false;}
}
export function clearPractice(id:string,storage?:Pick<Storage,'getItem'|'removeItem'>):boolean{
 try{const record=readPractice(storage);if(record.status!=='ready'||record.snapshot.id!==id)return false;(storage??localStorage).removeItem(CLUB_PRACTICE_SAVE_KEY);return true;}catch{return false;}
}
export function practiceId():string{return 'p-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');}
