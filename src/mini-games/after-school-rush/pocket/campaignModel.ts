import type { Entry } from '../catalog';
import type { Local, State } from '../originals/model';
export type PocketCampaignStage={title:Local;summary:Local;seed:number;configure?:(base: Entry)=>Entry;hint?:(state:State)=>{text:Local;index?:number}};
export type PocketCampaignPack=Readonly<Record<string,{stages:readonly PocketCampaignStage[]}>>;
export type PocketProgress=Record<string,{bestStage:number;bestScore:number}>;
export const POCKET_PROGRESS_KEY='learning-rogue:after-school-rush:pocket:v1';
type ReadStore=Pick<Storage,'getItem'>;
type WriteStore=Pick<Storage,'setItem'>;
const bounded=(n:unknown,max:number)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
export function readPocketProgress(keys:readonly string[],store?:ReadStore):PocketProgress{
 try{
  const raw=(store??localStorage).getItem(POCKET_PROGRESS_KEY);
  if(!raw||raw.length>16384)return {};
  const parsed=JSON.parse(raw);
  if(parsed?.version!==1||typeof parsed.games!=='object'||!parsed.games||Array.isArray(parsed.games))return {};
  return Object.fromEntries(keys.flatMap(key=>{
   if(!Object.hasOwn(parsed.games,key))return [];
   const v=parsed.games[key];
   if(!v||typeof v!=='object'||Array.isArray(v))return [];
   return [[key,{bestStage:bounded(v.bestStage,99),bestScore:bounded(v.bestScore,99999999)}]];
  }));
 }catch{return {};}
}
export function advancePocketProgress(
 state:PocketProgress,keys:readonly string[],key:string,event:
  {kind:'encounter';mode:string}|{kind:'result';stage:number;score:number},
 store?:WriteStore,
):PocketProgress{
 if(!keys.includes(key)||(event.kind==='encounter'&&event.mode!=='rush'))return state;
 const old=Object.hasOwn(state,key)?state[key]:undefined;
 if(event.kind==='encounter'&&old||event.kind==='result'&&!old)return state;
 const bestStage=event.kind==='result'?Math.max(old!.bestStage,bounded(event.stage,99)):0;
 const bestScore=event.kind==='result'?Math.max(old!.bestScore,bounded(event.score,99999999)):0;
 if(old&&old.bestStage===bestStage&&old.bestScore===bestScore)return state;
 const next={...state,[key]:{bestStage,bestScore}};
 try{(store??localStorage).setItem(POCKET_PROGRESS_KEY,JSON.stringify({version:1,games:next}));}catch{/* Current visit remains unlocked. */}
 return next;
}
