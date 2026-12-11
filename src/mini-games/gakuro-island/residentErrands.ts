import {ISLAND_RESIDENT_WAVE_EIGHT} from './islandResidentWaveEight';
import {ISLAND_RESIDENT_WAVE_SEVEN} from './islandResidentWaveSeven';
import {ISLAND_RESIDENT_WAVE_SIX} from './islandResidentWaveSix';
import {ISLAND_RESIDENT_WAVE_FIVE} from './islandResidentWaveFive';
import {ISLAND_RESIDENT_WAVE_FOUR} from './islandResidentWaveFour';
import {canWalk,getConditions,getIslandForState,getResidents,MAX_COINS,type IslandState} from './engine';
import {MAX_FRIENDSHIP,RESIDENT_LIKES,type ResidentId} from './friendshipCatalog';
import {spendIslandEnergy} from './islandEnergy';
import {canMeetIslandResident} from './islandResidentProgression';
import {residentLifeContext} from './residentLifeContext';
import {getResidentActivity,selectResidentActivity,type ResidentActivityId} from './residentErrandRecords';
export type {ResidentErrandRecord} from './residentErrandRecords';

const PERSONAL_ACTIVITIES=new Map<string,(typeof ISLAND_RESIDENT_WAVE_FOUR|typeof ISLAND_RESIDENT_WAVE_FIVE|typeof ISLAND_RESIDENT_WAVE_SIX|typeof ISLAND_RESIDENT_WAVE_SEVEN|typeof ISLAND_RESIDENT_WAVE_EIGHT)[number]['activity']>([...ISLAND_RESIDENT_WAVE_FOUR,...ISLAND_RESIDENT_WAVE_FIVE,...ISLAND_RESIDENT_WAVE_SIX,...ISLAND_RESIDENT_WAVE_SEVEN,...ISLAND_RESIDENT_WAVE_EIGHT].map(npc=>[npc.id,npc.activity]));
const ERRAND_ITEMS={
  komugi:['flower','wood','shell'],
  yuzuha:['wood','flower','stone'],
  mameta:['stone','wood','flower'],
  shion:['shell','stone','flower'],
  shizuku:['wood','shell','stone'],
  natsume:['flower','wood','stone'],
  kokage:['stone','shell','wood'],
  azuki:['flower','shell','wood'],
  takumi:["wood","stone","shell"],
  mizuame:["stone","shell","flower"],
  komore:["flower","wood","stone"],
  chokora:["stone","wood","flower"],
  sango:["shell","wood","stone"],
  kinari:["flower","shell","wood"],
  suzuna:["flower","stone","shell"],
  tsumugi:["stone","shell","wood"],
  akane:["flower","stone","wood"],
  rakka:["stone","wood","flower"],
  kirari:["shell","flower","stone"],
  kohaku:["wood","shell","stone"],
  tsubame:["flower","wood","shell"],
  sumire:["stone","flower","wood"],
  hotaru:ISLAND_RESIDENT_WAVE_FOUR[0].requests,
  ito:ISLAND_RESIDENT_WAVE_FOUR[1].requests,
  kanata:ISLAND_RESIDENT_WAVE_FOUR[2].requests,
  wakaba:ISLAND_RESIDENT_WAVE_FOUR[3].requests,
  koyomi:ISLAND_RESIDENT_WAVE_FOUR[4].requests,
  tsugumi:ISLAND_RESIDENT_WAVE_FOUR[5].requests,

  iroha:ISLAND_RESIDENT_WAVE_FIVE[0].requests,
  uzune:ISLAND_RESIDENT_WAVE_FIVE[1].requests,
  minamo:ISLAND_RESIDENT_WAVE_FIVE[2].requests,
  ibuki:ISLAND_RESIDENT_WAVE_FIVE[3].requests,
  kasane:ISLAND_RESIDENT_WAVE_FIVE[4].requests,
  tsuzura:ISLAND_RESIDENT_WAVE_FIVE[5].requests,
  tsunogi:ISLAND_RESIDENT_WAVE_FIVE[6].requests,
  mashiro:ISLAND_RESIDENT_WAVE_FIVE[7].requests,
  ayame:ISLAND_RESIDENT_WAVE_SIX[0].requests,
  kaede:ISLAND_RESIDENT_WAVE_SIX[1].requests,
  oribe:ISLAND_RESIDENT_WAVE_SIX[2].requests,
  miharu:ISLAND_RESIDENT_WAVE_SIX[3].requests,
  nagiha:ISLAND_RESIDENT_WAVE_SIX[4].requests,
  hirune:ISLAND_RESIDENT_WAVE_SIX[5].requests,
  asabo:ISLAND_RESIDENT_WAVE_SIX[6].requests,
  tomoru:ISLAND_RESIDENT_WAVE_SIX[7].requests,
  chisato:ISLAND_RESIDENT_WAVE_SEVEN[0].requests,
  fuuta:ISLAND_RESIDENT_WAVE_SEVEN[1].requests,
  itsuha:ISLAND_RESIDENT_WAVE_SEVEN[2].requests,
  kureha:ISLAND_RESIDENT_WAVE_SEVEN[3].requests,
  naoru:ISLAND_RESIDENT_WAVE_SEVEN[4].requests,
  makina:ISLAND_RESIDENT_WAVE_SEVEN[5].requests,
  shigure:ISLAND_RESIDENT_WAVE_SEVEN[6].requests,
  chidori:ISLAND_RESIDENT_WAVE_SEVEN[7].requests,
  isana:ISLAND_RESIDENT_WAVE_EIGHT[0].requests,
  hiyori:ISLAND_RESIDENT_WAVE_EIGHT[1].requests,
  nobara:ISLAND_RESIDENT_WAVE_EIGHT[2].requests,
  susuki:ISLAND_RESIDENT_WAVE_EIGHT[3].requests,
  tsukushi:ISLAND_RESIDENT_WAVE_EIGHT[4].requests,
  hibiki:ISLAND_RESIDENT_WAVE_EIGHT[5].requests,
  aoba:ISLAND_RESIDENT_WAVE_EIGHT[6].requests,
  amane:ISLAND_RESIDENT_WAVE_EIGHT[7].requests,
} as const;
export type ErrandItem=(typeof ERRAND_ITEMS)[ResidentId][number];
export interface ResidentErrand {
  residentId:ResidentId; item:ErrandItem; coins:number; friendship:number; day:number;
  quantity:number; activity?:ResidentActivityId;
  status:'offered'|'accepted'|'completed';
}
export type ErrandCode='accepted'|'delivered'|'unknown-resident'|'too-far'|'clock-rollback'|
  'already-accepted'|'already-completed'|'not-accepted'|'no-item'|'need-energy'|'full';
export interface ResidentErrandResult {state:IslandState;code:ErrandCode;errand?:ResidentErrand}
const FRIENDSHIP_REWARD=2;
const known=(id:string):id is ResidentId=>Object.hasOwn(RESIDENT_LIKES,id);
function stableHash(text:string){
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  return (h^(h>>>16))>>>0;
}
export function residentErrand(state:IslandState,id:string):ResidentErrand|null {
  if(!known(id)||!canMeetIslandResident(state,id))return null;
  const conditions=getConditions(state),{day}=conditions,current=state.residentErrands[id];
  // Legacy saves intentionally retain their original seed/day item and reward.
  const activity=current?.day===day?current.activity:selectResidentActivity(
    residentLifeContext(state.seed,id,conditions),stableHash(state.seed+':'+id),PERSONAL_ACTIVITIES.get(id));
  const pool=ERRAND_ITEMS[id],item=pool[(stableHash(state.seed+':'+id)+day-1)%pool.length];
  const coins=item==='shell'?28:item==='flower'?25:item==='wood'?22:19;
  const contextual=activity?getResidentActivity(activity):undefined;
  return {residentId:id,item:contextual?.item??item,coins:contextual?.coins??coins,
    quantity:contextual?.quantity??1,...(activity?{activity}:{}),friendship:FRIENDSHIP_REWARD,day,
    status:current?.day!==day?'offered':current.completed?'completed':'accepted'};
}
function interactCheck(state:IslandState,errand:ResidentErrand):ErrandCode|null {
  const {residentId,day}=errand,p=state.position;
  const npc=getResidents(state).find(npc=>npc.id===residentId);
  if(!npc||!canWalk(getIslandForState(state),p)||Math.abs(p.x-npc.x)+Math.abs(p.z-npc.z)>1)return 'too-far';
  if(day<state.residentErrandDay||day<(state.residentErrands[residentId]?.day??0))return 'clock-rollback';
  return null;
}
export function acceptResidentErrand(state:IslandState,id:string):ResidentErrandResult {
  const errand=residentErrand(state,id);
  if(!errand)return {state,code:'unknown-resident'};
  const issue=interactCheck(state,errand);
  if(issue)return {state,code:issue,errand};
  if(errand.status==='accepted')return {state,code:'already-accepted',errand};
  if(errand.status==='completed')return {state,code:'already-completed',errand};
  return {state:{...state,residentErrandDay:errand.day,residentErrands:{...state.residentErrands,
    [errand.residentId]:{day:errand.day,completed:false,...(errand.activity?{activity:errand.activity}:{})}}},code:'accepted',errand:{...errand,status:'accepted'}};
}
export function deliverResidentErrand(state:IslandState,id:string):ResidentErrandResult {
  const errand=residentErrand(state,id);
  if(!errand)return {state,code:'unknown-resident'};
  const issue=interactCheck(state,errand);
  if(issue)return {state,code:issue,errand};
  if(errand.status==='completed')return {state,code:'already-completed',errand};
  if(errand.status!=='accepted')return {state,code:'not-accepted',errand};
  const {residentId,item,day,coins,quantity,activity}=errand;
  if(!Number.isInteger(state.inventory[item])||state.inventory[item]<quantity)return {state,code:'no-item',errand};
  if(state.coins+coins>MAX_COINS)return {state,code:'full',errand};
  const paid=spendIslandEnergy(state);
  if(!paid)return {state,code:'need-energy',errand};
  const current=state.friendships[residentId]??{points:0,lastTalkDay:0,lastGiftDay:0};
  const points=Math.min(MAX_FRIENDSHIP,current.points+errand.friendship);
  return {state:{...paid,coins:state.coins+coins,inventory:{...state.inventory,[item]:state.inventory[item]-quantity},
    residentErrandDay:day,residentErrands:{...state.residentErrands,[residentId]:{day,completed:true,...(activity?{activity}:{})}},
    friendships:{...state.friendships,[residentId]:{...current,points}}},
    code:'delivered',errand:{...errand,friendship:points-current.points,status:'completed'}};
}
