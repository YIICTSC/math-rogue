import type {Text} from './content';
import {awardExperience,note,type Adventure,type DungeonRecord} from './state';
import {ENTRY_CELL,addressKey,floorKey,generateFloor,type Address,type Floor} from './world';
export const SURVEY_MODES=['survey','salvage'] as const;
export type SurveyMode=typeof SURVEY_MODES[number];
export const SURVEY_WALKS=6,SURVEY_INSPECTS=1,SURVEY_SALVAGES=2;
export const SURVEY_NAMES:Record<SurveyMode,Text>={survey:['測量調査','Cartographic survey','そくりょう ちょうさ'],salvage:['資源調査','Resource survey','しげん ちょうさ']};
export type DungeonSurvey={mode:SurveyMode;startedAt:number;seenBefore:number[];inspectedBefore:number[];clearedBefore:number[];walked:number[];reportedAt?:number};
export type DungeonSurveyAction={type:'dungeon-survey';operation:'start';mode:SurveyMode;depth:number;revision:number}
 | {type:'dungeon-survey';operation:'report'|'abandon';depth:number;revision:number};
const salvageCell=(floor:Floor,cell:number)=>floor.features[cell]==='cache'||floor.features[cell]==='vein';
const inspectCell=(floor:Floor,cell:number)=>!!floor.features[cell]&&floor.features[cell]!=='stairs';
function progress(record:DungeonRecord,floor:Floor,survey:DungeonSurvey){
 const walked=survey.walked.length;
 const inspected=record.inspected.filter(cell=>inspectCell(floor,cell)&&!survey.inspectedBefore.includes(cell)).length;
 const salvaged=record.cleared.filter(cell=>salvageCell(floor,cell)&&!survey.clearedBefore.includes(cell)).length;
 return {walked,inspected,salvaged,done:survey.mode==='survey'?walked>=SURVEY_WALKS&&inspected>=SURVEY_INSPECTS:salvaged>=SURVEY_SALVAGES};
}
export const surveyReward=(mode:SurveyMode,depth:number)=>({gold:8+Math.min(depth,10)*2+(mode==='salvage'?2:0),xp:mode==='survey'?6:8,good:mode==='survey'?'lantern' as const:'fieldKit' as const});
export function dungeonSurveyStatus(s:Adventure){
 const d=s.delve;if(!d||d.surface||s.hp<=0||s.fallenAt!==null)return undefined;
 const r=s.floors[floorKey(s.location,d.floor)];if(r?.layoutVersion!==2)return undefined;
 const floor=generateFloor(s.location,d.floor,2),survey=r.survey;
 const canSurvey=!survey&&[...floor.open].filter(cell=>!r.seen.includes(cell)).length>=SURVEY_WALKS&&Object.keys(floor.features).map(Number).some(cell=>inspectCell(floor,cell)&&!r.inspected.includes(cell)&&!r.cleared.includes(cell));
 const canSalvage=!survey&&Object.keys(floor.features).map(Number).filter(cell=>salvageCell(floor,cell)&&!r.cleared.includes(cell)).length>=SURVEY_SALVAGES;
 const atEntrance=d.cell===ENTRY_CELL&&!d.encounter;
 return {survey,atEntrance,canSurvey,canSalvage,progress:survey?progress(r,floor,survey):undefined};
}
/** Only executed by the ordinary physical walking path. A wall opened remotely or a map preview cannot count. */
export function markDungeonSurveyWalk(s:Adventure,cell:number){
 const d=s.delve;if(!d||d.surface||d.encounter)return;
 const r=s.floors[floorKey(s.location,d.floor)],survey=r?.survey;
 if(r?.layoutVersion!==2||survey?.mode!=='survey'||survey.reportedAt!==undefined||survey.walked.length>=SURVEY_WALKS||survey.seenBefore.includes(cell)||survey.walked.includes(cell)||!generateFloor(s.location,d.floor,2).open.has(cell))return;
 survey.walked.push(cell);
}
export function applyDungeonSurvey(s:Adventure,a:DungeonSurveyAction){
 const d=s.delve,status=dungeonSurveyStatus(s);
 if(!d||!status?.atEntrance||a.depth!==d.floor||a.revision!==s.revision)return false;
 const r=s.floors[floorKey(s.location,d.floor)];
 if(a.operation==='start'){
  if(status.survey||!SURVEY_MODES.includes(a.mode)||(a.mode==='survey'?!status.canSurvey:!status.canSalvage))return false;
  r.survey={mode:a.mode,startedAt:s.time,seenBefore:[...r.seen],inspectedBefore:[...r.inspected],clearedBefore:[...r.cleared],walked:[]};
  note(s,['地下の現地調査を引き受けた。入口で報告しよう。','Accepted an underground survey. Return to the entrance to report.','ちかの ちょうさを ひきうけた。いりぐちで ほうこくしよう。'],'story');
  return true;
 }
 if(!status.survey||status.survey.reportedAt!==undefined)return false;
 if(a.operation==='abandon'){
   delete r.survey;
   note(s,['現地調査を取り下げた。報酬は受け取っていない。','Withdrew the local survey. No reward was claimed.','ちょうさを とりさげた。ほうしゅうは なし。']);
   return true;
 }
 if(a.operation!=='report'||!status.progress?.done)return false;
 const reward=surveyReward(status.survey.mode,d.floor);
 if(!Number.isSafeInteger(s.gold+reward.gold)||!Number.isSafeInteger(s.goods[reward.good]+1))return false;
 status.survey.reportedAt=s.time;
 s.gold+=reward.gold;s.goods[reward.good]++;awardExperience(s,reward.xp);
 note(s,['現地調査を入口で報告した！ '+reward.gold+' G・EXP '+reward.xp,'Field survey reported at the entrance! '+reward.gold+' G · EXP '+reward.xp,'ちょうさを ほうこくした！ '+reward.gold+' G・けいけんち '+reward.xp],'good');
 return true;
}
export function validDungeonSurveys(s:Adventure,validAddress:(p:Address)=>boolean){
 return Object.entries(s.floors).every(([key,r])=>{
  if(!r||r.survey===undefined)return true;
  const q=r.survey,split=key.lastIndexOf('/'),town=key.slice(0,split),depth=Number(key.slice(split+1)),place=Object.hasOwn(s.knownTowns,town)?s.knownTowns[town]:undefined;
  if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).some(k=>!['mode','startedAt','seenBefore','inspectedBefore','clearedBefore','walked','reportedAt'].includes(k))||
     r.layoutVersion!==2||!place||!validAddress(place)||addressKey(place)!==town||!Number.isSafeInteger(depth)||depth<1||floorKey(place,depth)!==key||depth>(s.deepest?.[town]??0)+1||
     !SURVEY_MODES.includes(q.mode)||!Number.isSafeInteger(q.startedAt)||q.startedAt<0||q.startedAt>s.time)return false;
  const subset=(a:unknown,b:number[]):a is number[]=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(cell=>Number.isSafeInteger(cell)&&b.includes(cell));
  if(!Array.isArray(r.seen)||!Array.isArray(r.inspected)||!Array.isArray(r.cleared)||!subset(q.seenBefore,r.seen)||!q.seenBefore.includes(ENTRY_CELL)||!subset(q.inspectedBefore,r.inspected)||!subset(q.clearedBefore,r.cleared)||
     !subset(q.inspectedBefore,q.seenBefore)||!subset(q.clearedBefore,q.seenBefore)||!subset(q.walked,r.seen)||q.walked.length>SURVEY_WALKS)return false;
  const floor=generateFloor(place,depth,2);
  if(q.walked.some(cell=>q.seenBefore.includes(cell)||!floor.open.has(cell))||(q.mode==='salvage'&&q.walked.length!==0))return false;
  return q.reportedAt===undefined||Number.isSafeInteger(q.reportedAt)&&q.reportedAt>=q.startedAt&&q.reportedAt<=s.time&&progress(r,floor,q).done;
 });
}
