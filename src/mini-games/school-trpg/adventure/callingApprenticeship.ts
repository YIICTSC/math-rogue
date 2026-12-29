import { CALLINGS, type Calling, type Text } from './content';
import { LIFE_PRACTICE, type PracticeActivity } from './lifePractice';
import { awardExperience, note, type Action, type Adventure } from './state';
import { addressKey, dayAt, townAt, type Address } from './world';

export type ApprenticeshipActivity = PracticeActivity | 'victory' | 'commission';
export const APPRENTICESHIP_PLANS = {
  vanguard:{title:['街道の守護士','Guardian of the roads','かいどうの しゅごし'],steps:['work','craft','victory']},
  scout:{title:['三地方の案内士','Three-region guide','さんちほうの あんないし'],steps:['gather','survey','victory']},
  scholar:{title:['地域研究士','Regional scholar','ちいき けんきゅうし'],steps:['practice','survey','practice']},
  envoy:{title:['地域交流士','Community envoy','ちいき こうりゅうし'],steps:['work','performance','commission']},
  artisan:{title:['巡回工匠','Travelling artisan','じゅんかい こうしょう'],steps:['gather','craft','craft']},
  naturalist:{title:['野辺の調薬士','Field herbalist','のべの ちょうやくし'],steps:['forage','gather','cook']},
  captain:{title:['街道の運送士','Road courier','かいどうの うんそうし'],steps:['fish','work','commission']},
  bard:{title:['巡回演奏士','Travelling musician','じゅんかい えんそうし'],steps:['practice','performance','performance']},
} as const satisfies Record<Calling,{title:Text;steps:readonly[ApprenticeshipActivity,ApprenticeshipActivity,ApprenticeshipActivity]}>;
export const APPRENTICESHIP_STEPS = 3;
export const APPRENTICESHIP_XP = 2;
export const apprenticeshipName=(id:ApprenticeshipActivity):Text=>id==='victory'
 ? ['戦闘で敵を撃退','Win an encounter','せんとうで かつ']
 : id==='commission'?['組合の依頼を達成','Complete a guild commission','くみあいの いらいを はたす']
 : id==='craft'?['工房で自分で製作','Craft personally in the workshop','こうぼうで じぶんで つくる']
 : id==='cook'?['自分で料理する','Prepare a dish yourself','じぶんで りょうりする'] : LIFE_PRACTICE[id].name;
export type ApprenticeshipRecord={activity:ApprenticeshipActivity;town:string;day:number};
export type CallingApprenticeship={calling:Calling;startedDay:number;records:ApprenticeshipRecord[];lastBonusDay?:number};
export const apprenticeshipPlan=(s:Adventure)=>APPRENTICESHIP_PLANS[s.character.calling];
export function canEnrollApprenticeship(s:Adventure){
 return !s.callingApprenticeship&&s.outpostVisit?.room===undefined&&!s.delve&&!s.regionExpedition&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.riverTrail&&!s.shelterTrail
  && (!s.tutorial||s.tutorial.stage==='complete') && s.fallenAt===null && s.hp>0;
}
export function enrollApprenticeship(s:Adventure,revision:number){
 if(revision!==s.revision||!canEnrollApprenticeship(s))return false;
 s.callingApprenticeship={calling:s.character.calling,startedDay:dayAt(s.time),records:[]};
 note(s,['職業の巡回修行を始めた。能力画面の手帳で次の実地課題を確認しよう。','You enrolled in a travelling apprenticeship. See your abilities journal for the next field task.','しょくぎょうの じゅんかい しゅぎょうを はじめた。のうりょくの てちょうで つぎの かだいを みよう。'],'good');
 return true;
}
export function apprenticeshipEligible(s:Adventure,day=dayAt(s.time)){
 const a=s.callingApprenticeship;
 if(!a||a.records.length>=APPRENTICESHIP_STEPS)return false;
 const biome=townAt(s.location).biome;
 return day>=a.startedDay&&a.records.every(r=>r.day<day&&townAt(s.knownTowns[r.town]!).biome!==biome);
}
export function recordApprenticeship(s:Adventure,activity:ApprenticeshipActivity,day:number){
 const a=s.callingApprenticeship,key=addressKey(s.location);
 if(!a||a.calling!==s.character.calling||s.hp<=0||s.fallenAt!==null||!Object.hasOwn(s.knownTowns,key)||day>dayAt(s.time))return;
 const plan=apprenticeshipPlan(s),count=a.records.length;
 if(count===APPRENTICESHIP_STEPS){
  if(activity!==plan.steps[2]||day<=a.records[2]!.day||day<=(a.lastBonusDay??0))return;
  a.lastBonusDay=day;
  awardExperience(s,APPRENTICESHIP_XP);
  note(s,['職業資格：今日の専門実践で経験＋2。','Calling certificate: +2 XP for today’s specialty practice.','しょくぎょう しかく：きょうの せんもん じっせんで けいけん＋2。'],'good');
  return;
 }
 if(activity!==plan.steps[count as 0|1|2]||!apprenticeshipEligible(s,day))return;
 a.records.push({activity,town:key,day});
 const place=townAt(s.location).name;
 note(s,count===2
  ? [plan.title[0]+'の資格取得！ 翌日以降の専門実践で1日1回経験＋2。','Certified as '+plan.title[1]+'! From tomorrow, specialty practice grants +2 XP once daily.',(plan.title[2]??plan.title[0])+'の しかくを とった！ あしたから せんもん じっせんで 1にち1かい けいけん＋2。']
  : [place[0]+'で巡回修行 '+(count+1)+'/3。次は別の地方で。',place[1]+': apprenticeship '+(count+1)+'/3. Continue in another region.',(place[2]??place[0])+'で じゅんかい しゅぎょう '+(count+1)+'/3。つぎは べつの ちほうで。'],'good');
}
/** Counter proofs only after the genuine reducer action finishes; no losses/retreats or unclaimed contracts. */
export function observeApprenticeship(before:Adventure,next:Adventure,action:Action){
 if(!before.callingApprenticeship||before.defeats!==next.defeats||addressKey(before.location)!==addressKey(next.location))return;
 const day=dayAt(before.time);
 if(next.counters.combats>before.counters.combats)recordApprenticeship(next,'victory',day);
 if(action.type==='claim-mission'&&next.counters.contracts>before.counters.contracts)recordApprenticeship(next,'commission',day);
 if(action.type==='landmark'&&action.operation==='answer'){
  const biome=townAt(before.location).biome;
  if(!before.fieldwork.landmarks?.[biome]?.solved&&next.fieldwork.landmarks?.[biome]?.solved)recordApprenticeship(next,'survey',day);
 }
}
export function validApprenticeship(s:Adventure,validAddress:(a:Address)=>boolean):boolean{
 const a=s.callingApprenticeship;
 if(a===undefined)return true;
 if(!a||typeof a!=='object'||Array.isArray(a)||!Object.hasOwn(CALLINGS,a.calling)||a.calling!==s.character.calling||
    !Number.isSafeInteger(a.startedDay)||a.startedDay<1||a.startedDay>dayAt(s.time)||
    !Array.isArray(a.records)||a.records.length>APPRENTICESHIP_STEPS)return false;
 const plan=APPRENTICESHIP_PLANS[a.calling],biomes=new Set<string>();let last=a.startedDay-1;
 for(const [i,r] of a.records.entries()){
  if(!r||typeof r!=='object'||Array.isArray(r)||r.activity!==plan.steps[i as 0|1|2]||typeof r.town!=='string'||!Object.hasOwn(s.knownTowns,r.town)||
    !Number.isSafeInteger(r.day)||r.day<=last||r.day>dayAt(s.time))return false;
  const addr=s.knownTowns[r.town]!;
  if(!validAddress(addr)||addressKey(addr)!==r.town)return false;
  const biome=townAt(addr).biome;if(biomes.has(biome))return false;
  biomes.add(biome);last=r.day;
 }
 return a.lastBonusDay===undefined||(a.records.length===3&&Number.isSafeInteger(a.lastBonusDay)&&a.lastBonusDay>last&&a.lastBonusDay<=dayAt(s.time));
}
