import {GOODS,RECIPES,type Good,type Text} from './content';
import {accountNet,accountTotal} from './facilityEconomy';
import {homeVisit,VISIT_KINDS,type VisitKind} from './homeVisits';
import {MOMENTS,momentBit,residentMoment,type Moment} from './residentJournal';
import {residentWish,wishHasGoods,wishReady,residentProject,projectNextTime} from './residentWishes';
import type {Adventure} from './state';
import {addressKey,dayAt,hourAt,residentRoutine,residentsAt,type Address,type Resident} from './world';

export type LifeDestination='home-visits'|'ledger'|'craft'|'market';
export type ResidentDestination='talk'|'wish'|'profile';
export type GuideDestination={type:'resident';id:string;target:ResidentDestination}|{type:'life';target:LifeDestination};
const nextHour=(start:number,test:(time:number)=>boolean):number|undefined=>{
 for(let t=start;t<=start+48;t++)if(test(t))return t;
 return undefined;
};
const clockLabel=(time:number)=>String(hourAt(time)).padStart(2,'0')+':00';
export function daybookWhen(now:number,time:number):Text {
 const delta=dayAt(time)-dayAt(now),clock=clockLabel(time);
 if(time===now)return ['今','Now','いま'];
 if(!delta)return ['今日 '+clock,'Today '+clock,'きょう '+clock];
 if(delta===1)return ['明日 '+clock,'Tomorrow '+clock,'あした '+clock];
 return [dayAt(time)+'日目 '+clock,'Day '+dayAt(time)+' '+clock,dayAt(time)+'にちめ '+clock];
}
const signature=(resident:Resident,time:number)=>{
 const r=residentRoutine(resident,time);
 return JSON.stringify([r.present,r.working,r.activity[0]]);
};
export function actualNextRoutine(resident:Resident,time:number){
 return nextHour(time+1,t=>signature(resident,t)!==signature(resident,time))!;
}
export type DaybookPerson={
 resident:Resident;trust:number;routine:ReturnType<typeof residentRoutine>;follower:boolean;nextPhase:number;
 talkNow:boolean;nextTalk:number|undefined;moments:number;nextMoment?:{moment:Moment;time:number};
 wish:'locked'|'possible'|'pending'|'complete';wishTitle:Text;missing:readonly (readonly [Good,number])[];nextWish?:number;
 project?:{title:Text;stage:number;next?:number;missing:readonly (readonly [Good,number])[]};
 tour?:{kind:VisitKind;ready:boolean;recorded:boolean;next?:number;missing?:Good};
 action:GuideDestination;priority:'deliver'|'tour'|'moment'|'promise'|'talk'|'prepare'|'profile'|'project';
};
function personGuide(s:Adventure,address:Address,resident:Resident):DaybookPerson{
 const current=addressKey(address)===addressKey(s.location),friend=s.friends[resident.id];
 const routine=residentRoutine(resident,s.time),follower=current&&s.followers.includes(resident.id);
 const day=dayAt(s.time),trust=friend?.trust??0,moments=friend?.dailyMoments??0;
 const talkAt=(time:number)=>(follower||residentRoutine(resident,time).present)&&friend?.visitedDay!==dayAt(time);
 const talkNow=talkAt(s.time),nextTalk=nextHour(s.time,talkAt);
 const nextMomentAt=nextHour(s.time,time=>{
  const moment=residentMoment(resident,time);return !!moment&&talkAt(time)&&!(moments&momentBit(moment));
 });
 const nextMoment=nextMomentAt===undefined?undefined:{time:nextMomentAt,moment:residentMoment(resident,nextMomentAt)!};
 const wish=residentWish(address,resident),record=friend?.wish;
 const wishState=record?.completedAt!==undefined?'complete':record?'pending':wishReady(friend)?'possible':'locked';
 const missing=wishState==='pending'?wish.costs.flatMap(([g,n])=>s.goods[g]<n?[[g,n-s.goods[g]] as const]:[]):[];
 const wishAt=(time:number)=>wishState==='pending' ? !!record && time>record.acceptedAt&&residentRoutine(resident,time).working:
  wishState==='possible'&&residentRoutine(resident,time).present;
 const nextWish=wishState==='pending'||wishState==='possible'?nextHour(s.time,wishAt):undefined;
 let project:DaybookPerson['project'];
 if(record?.completedAt!==undefined){
  const spec=residentProject(resident),p=record.project,stage=p?.openedAt!==undefined?3:p?.deliveredAt!==undefined?2:p?1:0;
  project={title:spec.title,stage,next:projectNextTime(friend,resident,s.time),missing:stage===1?spec.costs.flatMap(([g,n])=>s.goods[g]<n?[[g,n-s.goods[g]] as const]:[]):[]};
 }
 const home=s.workshop[addressKey(address)];
 let tour:DaybookPerson['tour'];
 if(home){
  const here=current?s:{...s,location:address};
  const offer=VISIT_KINDS.map(k=>homeVisit(here,home,k)).find(v=>v.visitor.id===resident.id);
  if(offer){
   const g=offer.attraction?.good;
   const available=offer.trust>=2&&!offer.receipt;
   // Comfort is evaluated at the prospective hour, not from today's preview.
   const next=available&&(!g||here.goods[g]>0)?nextHour(s.time,time=>{const r=residentRoutine(resident,time);return r.present&&!r.working&&homeVisit({...here,time},home,offer.kind).ready;}):undefined;
   tour={kind:offer.kind,ready:offer.ready,recorded:!!offer.receipt,next,missing:g&&!here.goods[g]?g:undefined};
  }
 }
 let priority:DaybookPerson['priority']='profile';
 let action:GuideDestination={type:'resident',id:resident.id,target:'profile'};
 if(wishState==='pending'&&nextWish===s.time&&wishHasGoods(s.goods,wish)){priority='deliver';action={type:'resident',id:resident.id,target:'wish'};}
 else if(tour?.ready){priority='tour';action={type:'life',target:'home-visits'};}
 else if(project?.next===s.time&&!project.missing.length){priority='project';action={type:'resident',id:resident.id,target:'wish'};}
 else if(project?.missing.length){priority='prepare';action={type:'life',target:Object.hasOwn(RECIPES,project.missing[0][0])?'craft':'market'};}
 else if(nextMoment?.time===s.time){priority='moment';action={type:'resident',id:resident.id,target:'talk'};}
 else if(wishState==='possible'&&nextWish===s.time){priority='promise';action={type:'resident',id:resident.id,target:'wish'};}
 else if(missing.length){priority='prepare';action={type:'life',target:Object.hasOwn(RECIPES,missing[0][0])?'craft':'market'};}
 else if(talkNow){priority='talk';action={type:'resident',id:resident.id,target:'talk'};}
 else if(wishState==='pending'||wishState==='possible'){action={type:'resident',id:resident.id,target:'wish'};}
 return {resident,trust,routine,follower,nextPhase:actualNextRoutine(resident,s.time),talkNow,nextTalk,moments:MOMENTS.filter(m=>!!(moments&momentBit(m))).length,nextMoment,
  wish:wishState,wishTitle:wish.title,missing,nextWish,project,tour,action,priority};
}
export function townDaybook(s:Adventure,address:Address){
 const residents=residentsAt(address).map(person=>personGuide(s,address,person)),key=addressKey(address);
 const ledger=accountTotal(s.facilityLedger?.[key]);
 const home=s.workshop[key];
 return {residents,local:key===addressKey(s.location),ledger,net:accountNet(ledger),stamps:VISIT_KINDS.filter(k=>!!home?.visits?.[k]).length,
  fulfilled:residents.filter(person=>person.wish==='complete').length};
}
