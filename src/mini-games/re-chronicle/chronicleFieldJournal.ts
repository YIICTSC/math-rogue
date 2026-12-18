import {ECO_FORMS,restoreEco,type RecordedEco} from './fieldEcology.ts';
/** Original field journal. It records encounters, not the identity of unseen enemies or their loot. */
import type {ChronicleProgress} from './save.ts';
export const FIELD_NOTES_KINDS=['nibkin','foldhare','wisp','bellback','skimmer','kilnrook'] as const;
export type FolioKind=typeof FIELD_NOTES_KINDS[number];
export const GOODS=['salve','dewdrop','routeNote'] as const;export type FolioGood=typeof GOODS[number];
export type ChronicleFolio=RecordedEco & {ink:number;rubbings:number;xp:number;seen:FolioKind[];wins:Partial<Record<FolioKind,number>>;salve:number;dewdrop:number;routeNote:boolean};
export const emptyFolio=():ChronicleFolio=>({ink:0,rubbings:0,xp:0,seen:[],wins:{},salve:0,dewdrop:0,routeNote:false});
const bounded=(v:unknown,max:number)=>typeof v==='number'&&Number.isInteger(v)?Math.max(0,Math.min(max,v)):0;
export function restoreFolio(raw:unknown):ChronicleFolio|undefined{
 if(!raw||typeof raw!=='object')return;const r=raw as Partial<ChronicleFolio>,f=emptyFolio();
 f.seen=FIELD_NOTES_KINDS.filter(k=>Array.isArray(r.seen)&&r.seen.includes(k));if(!f.seen.length)return;
 const forms=restoreEco(r.seenForms).filter(k=>f.seen.includes(ECO_FORMS[k].kind));if(forms.length)f.seenForms=forms;
 for(const k of f.seen){const n=bounded(r.wins?.[k],999);if(n)f.wins[k]=n}
 // XP is determined by demonstrated wins only; extra save keys and negative values have no effect.
 f.xp=Math.min(48,Object.values(f.wins).reduce((n,w)=>n+Math.min(8,w!)+2,0));f.ink=bounded(r.ink,999);
 f.rubbings=bounded(r.rubbings,30);f.salve=bounded(r.salve,3);f.dewdrop=bounded(r.dewdrop,3);f.routeNote=r.routeNote===true;return f;
}
export function folioStats(p:Pick<ChronicleProgress,'folio'>){
 const exp=Math.min(48,p.folio?.xp??0);const level=1+Number(exp>=5)+Number(exp>=14)+Number(exp>=28);
 return {level,xp:exp,health:Number(level>=2),fieldPower:Number(level>=3),guardFrames:level>=2?6:0,findChance:level>=4?50:25,next:[5,14,28,48][level-1]};
}
type BookGame={progress:ChronicleProgress;saveNeeded:boolean};
export function observeFolio(g:BookGame,kind:FolioKind){
 const f=g.progress.folio??emptyFolio();if(f.seen.includes(kind))return false;f.seen.push(kind);g.progress.folio=f;g.saveNeeded=true;return true;
}
export function recordFolioWin(g:BookGame,kind:FolioKind){
 observeFolio(g,kind);const f=g.progress.folio!,old=f.wins[kind]??0;if(old>=999)return;
 const count=old+1;f.wins[kind]=count;f.xp=Math.min(48,f.xp+(old===0?3:old<8?1:0));f.ink=Math.min(999,f.ink+2);
 // Predictable bounded yield; looking for specimens is fair over a short repeatable cycle.
 const stride=folioStats(g.progress).findChance===50?2:4;if(old===0||count%stride===0)f.rubbings=Math.min(30,f.rubbings+1);
 g.saveNeeded=true;
}
export const FOLIO_PRICES={salve:4,dewdrop:5,routeNote:3} as const;
export type FolioMusic='furnace'|'observatory'|'afterglow';
export function knownRecords(p:ChronicleProgress):FolioMusic[]{
 const ids:FolioMusic[]=[];if(p.visited.includes('furnace'))ids.push('furnace');if(p.visited.includes('observatory'))ids.push('observatory');if(p.daybreak)ids.push('afterglow');return ids;
}
