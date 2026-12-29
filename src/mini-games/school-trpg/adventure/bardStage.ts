import {type Good,type Text} from './content';
import {advance,awardExperience,awardInspiration,note,spendGoods,type Adventure} from './state';
import {addTrust} from './life';
import {addressKey,dayAt,hourAt,residentRoutine,residentsAt,type Address,type Resident} from './world';

export const STAGE_ACTS={
 rhythm:{name:['木拍子の旅芸','Travel rhythm act','きびょうしの たびげい'],hint:['昼の広場向け。工匠・商人・農夫が好む。','Daytime square act. Smiths, brokers and growers enjoy it.','ひるの ひろば。しょくにん・しょうにん・のうふが すき。'],material:'timber',start:14,end:18,likes:['smith','broker','grower'],reward:8},
 tale:{name:['灯火の旅物語','Lantern travel story','ともしびの たびものがたり'],hint:['夕方の広場向け。宿主・守り手が好む。','Evening square story. Hosts and keepers enjoy it.','ゆうがたの ひろば。やどぬし・まもりてが すき。'],material:'thread',start:18,end:22,likes:['host','keeper'],reward:4},
} satisfies Record<string,{name:Text;hint:Text;material:Good;start:number;end:number;likes:readonly string[];reward:number}>;
export type ActId=keyof typeof STAGE_ACTS;
export const ACT_IDS=Object.keys(STAGE_ACTS) as ActId[];
export type StageReceipt={act:ActId;at:number;place:Address;listener:string;matched:boolean;gold:number;trust:number;inspiration:number};
export type BardStage={learned:Partial<Record<ActId,number>>;shows:number;acclaim:number;last?:StageReceipt};
export type StageAction={type:'bard-rehearse';act:ActId;revision:number}|{type:'bard-show';act:ActId;listener:string;revision:number};
const HOURS=2,MASTERED=3;
const stageTown=(s:Adventure)=>s.character.calling==='bard'&&!s.delve&&!s.surfaceTrip&&!s.regionExpedition&&!s.landmarkTrail&&!s.ecologyTrail&&!s.shelterTrail&&!s.travelerTrail;
const learned=(s:Adventure,act:ActId)=>s.journey.bardStage?.learned[act]!==undefined;
export const stageMastered=(s:Adventure)=>(s.journey.bardStage?.acclaim??0)>=MASTERED;
export const stageLearned=learned;
export const stageLikes=(act:ActId,resident:Resident)=>STAGE_ACTS[act].likes.includes(resident.role);
export const stageGold=(act:ActId,matched:boolean)=>matched?STAGE_ACTS[act].reward:act==='rhythm'?3:2;
// Only listeners on a real square break, not working, eating or asleep.
function squareBreak(person:Resident,time:number){
 const routine=residentRoutine(person,time),hour=hourAt(time);
 return routine.present&&!routine.working&&hour!==12&&!(person.role==='reader'&&hour===19);
}
export function stageAudience(place:Address,time:number,act:ActId){
 if(!Object.hasOwn(STAGE_ACTS,act))return [];
 const spec=STAGE_ACTS[act],hour=hourAt(time);
 if(hour<spec.start||hour+HOURS>spec.end)return [];
 return residentsAt(place).filter(person=>squareBreak(person,time)&&squareBreak(person,time+HOURS-1));
}
export const canRehearse=(s:Adventure,act:ActId)=>Object.hasOwn(STAGE_ACTS,act)&&stageTown(s)&&s.counters.lessons>0&&!learned(s,act)&&s.goods[STAGE_ACTS[act].material]>0;
export function stageShowReady(s:Adventure,act:ActId,listener:string){
 return Object.hasOwn(STAGE_ACTS,act)&&stageTown(s)&&learned(s,act)&&s.focus>=2&&
   (s.journey.bardStage?.last===undefined||dayAt(s.journey.bardStage.last.at)<dayAt(s.time))&&
   stageAudience(s.location,s.time,act).some(person=>person.id===listener);
}
function stage(s:Adventure){return s.journey.bardStage??={learned:{},shows:0,acclaim:0};}
export function applyBardStage(s:Adventure,a:StageAction){
 if(a.revision!==s.revision)return false;
 if(a.type==='bard-rehearse'){
  if(!canRehearse(s,a.act))return false;
  const spec=STAGE_ACTS[a.act];if(!spendGoods(s,{[spec.material]:1}))return false;
  advance(s,HOURS);stage(s).learned[a.act]=s.time;
  note(s,[spec.name[0]+'を練習して覚えた。', 'Rehearsed and learned '+spec.name[1]+'.',spec.name[2]+'を れんしゅうして おぼえた。'],'good');
  return true;
 }
 if(!stageShowReady(s,a.act,a.listener))return false;
 const person=stageAudience(s.location,s.time,a.act).find(r=>r.id===a.listener)!;
 const current=stage(s),matched=stageLikes(a.act,person),mastered=stageMastered(s);
 const at=s.time,beforeTrust=s.friends[person.id]?.trust??0;
 s.focus-=2;advance(s,HOURS);s.fatigue=Math.min(9,s.fatigue+1);
 const gold=stageGold(a.act,matched);s.gold+=gold;
 addTrust(s,person,matched?2+Number(mastered):1);
 const beforeInspiration=s.inspiration;
 if(a.act==='tale'&&matched)awardInspiration(s);
 awardExperience(s,matched?4:2);
 current.shows++;if(matched)current.acclaim=Math.min(MASTERED,current.acclaim+1);
 const trust=(s.friends[person.id]?.trust??0)-beforeTrust,inspiration=s.inspiration-beforeInspiration;
 current.last={act:a.act,at,place:{...s.location},listener:person.id,matched,gold,trust,inspiration};
 note(s,[person.name[0]+'が'+(matched?'拍手した！':'耳を傾けた。')+' '+gold+'G・信頼+'+trust+'・ひらめき+'+inspiration,
 person.name[1]+(matched?' applauded! ':' listened. ')+gold+'G · Trust +'+trust+' · Inspiration +'+inspiration,
 (matched?'はくしゅして くれた！':'きいて くれた。')+' '+gold+'G・しんらい+'+trust+'・ひらめき+'+inspiration],'good');
 if(matched&&!mastered&&stageMastered(s))note(s,['広場の名人になった。これから好評の公演は信頼+1。','Square performer mastered! Future matched shows gain one extra trust.','ひろばの めいじん。これから こうひょうなら しんらい+1。'],'good');
 return true;
}

const obj=(o:unknown):o is Record<string,unknown>=>!!o&&typeof o==='object'&&!Array.isArray(o);
const integer=(n:unknown,min:number,max:number)=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
const exact=(o:Record<string,unknown>,keys:readonly string[])=>Object.keys(o).every(k=>keys.includes(k));
export function validBardStage(value:unknown,time:number,validAddress:(place:Address)=>boolean){
 if(!obj(value)||!exact(value,['learned','shows','acclaim','last'])||!obj(value.learned)||!integer(value.shows,0,dayAt(time))||!integer(value.acclaim,0,Math.min(MASTERED,Number(value.shows))))return false;
 if(!Object.entries(value.learned).every(([id,at])=>Object.hasOwn(STAGE_ACTS,id)&&integer(at,2,time)))return false;
 if(!value.shows)return value.last===undefined;
 const r=value.last;if(!obj(r)||!exact(r,['act','at','place','listener','matched','gold','trust','inspiration'])||!Object.hasOwn(STAGE_ACTS,String(r.act))||!integer(r.at,0,time-HOURS)||!validAddress(r.place as Address)||typeof r.listener!=='string'||typeof r.matched!=='boolean')return false;
 const act=r.act as ActId,person=stageAudience(r.place as Address,Number(r.at),act).find(p=>p.id===r.listener);
 if(!person||value.learned[act]===undefined||Number(value.learned[act])>Number(r.at)||Number(value.shows)>dayAt(Number(r.at))||stageLikes(act,person)!==r.matched||r.gold!==stageGold(act,r.matched)||!integer(r.trust,0,r.matched?3:1)||!integer(r.inspiration,0,act==='tale'&&r.matched?1:0))return false;
 if(r.matched&&Number(value.acclaim)<1)return false;
 return true;
}
