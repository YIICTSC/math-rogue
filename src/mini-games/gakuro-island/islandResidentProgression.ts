import type {IslandState} from './engine';
import {RESIDENT_IDS,RESIDENT_LIKES,type ResidentId} from './friendshipCatalog';

// Named cohorts, not offsets into the authored catalogue: later additions or
// catalogue reordering must not change which neighbours have moved in.
const STARTERS=['komugi','yuzuha','mameta','shion','shizuku','natsume'] as const;
type Cohort=readonly [number,...ResidentId[]];
const ROADMAP:readonly Cohort[]=[
  [2,'kokage','azuki'],[4,'takumi','mizuame'],[7,'komore','chokora'],[11,'sango','kinari'],
  [16,'suzuna','tsumugi'],[22,'akane','rakka'],[29,'kirari','kohaku'],[37,'tsubame','sumire'],
  [48,'hotaru','ito'],[60,'kanata','wakaba'],[75,'koyomi','tsugumi'],
  [90,'iroha','uzune'],[105,'minamo','ibuki'],[123,'kasane','tsuzura'],[145,'tsunogi','mashiro'],
  [170,'ayame','kaede'],[196,'oribe','miharu'],[224,'nagiha','hirune'],[255,'asabo','tomoru'],
  [283,'chisato','fuuta'],[315,'itsuha','kureha'],[350,'naoru','makina'],[386,'shigure','chidori'],
  [405,'isana','hiyori'],[425,'nobara','susuki'],[445,'tsukushi','hibiki'],[470,'aoba','amane'],
];
const MIGRATED_ROADMAP:readonly Cohort[]=[
  [2,'akane','rakka'],[4,'kirari','kohaku'],[7,'tsubame','sumire'],
  [12,'hotaru','ito'],[18,'kanata','wakaba'],[25,'koyomi','tsugumi'],
  [34,'iroha','uzune'],[44,'minamo','ibuki'],[56,'kasane','tsuzura'],[70,'tsunogi','mashiro'],
  [85,'ayame','kaede'],[102,'oribe','miharu'],[120,'nagiha','hirune'],[142,'asabo','tomoru'],
  [164,'chisato','fuuta'],[187,'itsuha','kureha'],[212,'naoru','makina'],[240,'shigure','chidori'],
  [260,'isana','hiyori'],[280,'nobara','susuki'],[300,'tsukushi','hibiki'],[325,'aoba','amane'],
];
const LEGACY_IDS=[
  ...STARTERS,'kokage','azuki','takumi','mizuame','komore','chokora','sango','kinari','suzuna','tsumugi',
] as const satisfies readonly ResidentId[];
const MAX_PLAYED_DAYS=100_000;
export interface IslandResidentProgression {
  readonly version:1;
  readonly founding:'new'|'legacy';
  readonly playedDays:number;
  readonly lastPlayedDay:number;
  readonly residentIds:readonly ResidentId[];
}
type ResidentState=Pick<IslandState,'residentProgression'|'friendships'|'residentMail'|'residentErrands'>;
const knownResident=(id:unknown):id is ResidentId=>typeof id==='string'&&Object.hasOwn(RESIDENT_LIKES,id);
const validDay=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<=MAX_PLAYED_DAYS;
export const newIslandResidentProgression=():IslandResidentProgression=>
  ({version:1,founding:'new',playedDays:0,lastPlayedDay:0,residentIds:STARTERS});
/** Keep existing pure catalogue/map fixtures established; real new games use newIslandResidentProgression. */
export const establishedIslandResidentProgression=():IslandResidentProgression=>
  ({version:1,founding:'legacy',playedDays:0,lastPlayedDay:0,residentIds:[...RESIDENT_IDS]});
const legacyIslandResidentProgression=():IslandResidentProgression=>
  ({version:1,founding:'legacy',playedDays:0,lastPlayedDay:0,residentIds:LEGACY_IDS});
const plannedResidents=(p:IslandResidentProgression):readonly ResidentId[]=>[
  ...(p.founding==='legacy'?LEGACY_IDS:STARTERS),
  ...(p.founding==='legacy'?MIGRATED_ROADMAP:ROADMAP).flatMap(([played,...ids])=>p.playedDays>=played?[...ids]:[]),
];
function withResidents(p:IslandResidentProgression,state:ResidentState):IslandResidentProgression {
  const active=new Set([...p.residentIds,...plannedResidents(p)]);
  // Existing relationship records are evidence that these residents were already
  // living on this island, even where the optional old roster field was absent.
  const residentIds=RESIDENT_IDS.filter(id=>active.has(id)||Boolean(state.friendships[id]?.points)||
    Boolean(state.residentErrands[id])||Boolean(state.residentMail[id]?.length));
  return {...p,residentIds};
}
export function parseIslandResidentProgression(raw:unknown,state:ResidentState):IslandResidentProgression {
  if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
    const p=raw as Record<string,unknown>;
    if(p.version===1&&(p.founding==='new'||p.founding==='legacy')&&validDay(p.playedDays)&&validDay(p.lastPlayedDay)&&
      p.playedDays<=p.lastPlayedDay&&(p.playedDays===0)===(p.lastPlayedDay===0)&&Array.isArray(p.residentIds)){
      return withResidents({version:1,founding:p.founding,playedDays:p.playedDays,lastPlayedDay:p.lastPlayedDay,
        residentIds:p.residentIds.filter(knownResident)},state);
    }
  }
  return withResidents(legacyIslandResidentProgression(),state);
}
export function getIslandResidentIds(state:ResidentState):readonly ResidentId[] {
  return state.residentProgression?.residentIds??withResidents(legacyIslandResidentProgression(),state).residentIds;
}
export const canMeetIslandResident=(state:ResidentState,id:string):id is ResidentId=>
  knownResident(id)&&getIslandResidentIds(state).includes(id);
export function playIslandResidentDay(state:IslandState,day:number):IslandState {
  const p=state.residentProgression??withResidents(legacyIslandResidentProgression(),state);
  if(!validDay(day)||day<=p.lastPlayedDay||p.playedDays===MAX_PLAYED_DAYS)return state;
  return {...state,residentProgression:withResidents({...p,playedDays:p.playedDays+1,lastPlayedDay:day},state)};
}
