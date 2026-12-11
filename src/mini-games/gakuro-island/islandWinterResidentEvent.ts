import {getConditions,getResidents,type IslandMode,type IslandState} from './engine';

import {MAX_MINUTE,MIN_REAL_YEAR,PLAY_DAYS_PER_CYCLE,maxIndex,parseWinterResidentLedger,type WinterResidentLedger} from './islandWinterResidentLedger';
export {parseWinterResidentLedger,type WinterResidentLedger} from './islandWinterResidentLedger';
export type WinterResidentTicket=Readonly<{mode:IslandMode; winter:number; seed:string; createdAt:number}>;
export const WINTER_RESIDENT_ID='komugi';
export const WINTER_RESIDENT_CONVERSATION={
  title:['冬のひと休み','A quiet winter moment','ふゆの ひとやすみ'],
  line:['寒い日は足あとがよく見えるね。きみと歩いた道も、冬の思い出にしておこう。',
    'Footprints stand out on cold days. Let’s remember the paths we walked together this winter.',
    'さむい ひは あしあとが よく みえるね。きみと あるいた みちも、ふゆの おもいでに しておこう。'],
} as const;

function winterIndex(state:IslandState):number|null {
  const minutes=state.clockMinutes;
  if(!Number.isFinite(minutes)||minutes<0||minutes>MAX_MINUTE)return null;
  const conditions=getConditions(state);
  if(conditions.season!=='winter')return null;
  if(state.mode==='play')return Math.floor((conditions.day-1)/PLAY_DAYS_PER_CYCLE);
  // Match getConditions' local civil calendar, using its stored clock, not Date.now().
  const date=new Date(Math.floor(minutes)*60_000);
  return date.getFullYear()-Number(date.getMonth()!==11)-MIN_REAL_YEAR;
}

const has=(ledger:WinterResidentLedger,winter:number)=>
  ((parseInt(ledger.completed.charAt(winter>>2)||'0',16)>>(winter&3))&1)!==0;

type Unavailable='not-winter'|'wrong-resident'|'away'|'too-far'|'already';
export type WinterResidentOffer=Readonly<{code:Unavailable}>|Readonly<{code:'available';ticket:WinterResidentTicket}>;
export function previewWinterResidentEvent(state:IslandState,raw:unknown,residentId:string):WinterResidentOffer {
  if(residentId!==WINTER_RESIDENT_ID)return {code:'wrong-resident'};
  if(state.bambooExpedition.active)return {code:'away'};
  const winter=winterIndex(state);
  if(winter===null||winter<0||winter>maxIndex(state.mode))return {code:'not-winter'};
  const resident=getResidents(state).find(npc=>npc.id===residentId);
  const distance=resident?Math.abs(resident.x-state.position.x)+Math.abs(resident.z-state.position.z):Infinity;
  if(!Number.isFinite(distance)||distance>1)return {code:'too-far'};
  if(has(parseWinterResidentLedger(raw,state.mode),winter))return {code:'already'};
  return {code:'available',ticket:{mode:state.mode,winter,seed:state.seed,createdAt:state.createdAt}};
}

type Completion=Readonly<{code:Unavailable|'stale'|'heard';ledger:WinterResidentLedger}>;
/** Caller must use the CURRENT state and ledger from the same slot, then persist the returned
 * ledger only for "heard". Display the one-shot line after successful persistence.
 * No inventory, energy, friendship, clock, storage, or other Island state is touched here.
 */
export function completeWinterResidentEvent(state:IslandState,raw:unknown,residentId:string,ticket:WinterResidentTicket):Completion{
  const ledger=parseWinterResidentLedger(raw,state.mode);
  if(ticket?.mode!==state.mode||ticket.seed!==state.seed||ticket.createdAt!==state.createdAt||ticket.winter!==winterIndex(state))return {code:'stale',ledger};
  const check=previewWinterResidentEvent(state,ledger,residentId);
  if(check.code!=='available')return {code:check.code,ledger};
  const winter=check.ticket.winter,at=winter>>2,padded=ledger.completed.padEnd(at+1,'0');
  const value=(parseInt(padded[at],16)|(1<<(winter&3))).toString(16);
  return {code:'heard',ledger:{...ledger,completed:padded.slice(0,at)+value+padded.slice(at+1)}};
}
