// A meal-time gathering of two real local residents. It uses their existing
// daily conversation slots, so it is an alternative to separate visits.
import {type Text} from './content';
import {residentIdentity} from './residentIdentity';
import {festivalOffer} from './festival';
import {addTrust} from './life';
import {ALL_MOMENTS,momentBit} from './residentJournal';
import {advance,awardInspiration,note,spendGoods,type Adventure} from './state';
import {addressKey,dayAt,hourAt,residentRoutine,residentsAt,type Address,type Resident} from './world';
export type CircleRecord={at:number;members:[string,string];topic:string;count:number};
export type CircleHistory=Record<string,CircleRecord>;
export type CircleAction={type:'dining-circle';members:[string,string];topic:string;revision:number};
const diningPatrons=(address:Address,time:number)=>residentsAt(address).filter(r=>r.role!=='host'&&!(r.role==='broker'&&festivalOffer(address,time).open)&&residentRoutine(r,time).present);
const interest=(r:Resident,a:Address):Text=>residentIdentity(r,a).interest;
export function diningCircleView(s:Adventure){
 const key=addressKey(s.location),day=dayAt(s.time),record=s.circleHistory?.[key];
 const people=residentsAt(s.location),host=people.find(r=>r.role==='host')!;
 const open=day>=2&&hourAt(s.time)===12&&!s.followers.includes(host.id)&&residentRoutine(host,s.time).present;
 const patrons=diningPatrons(s.location,s.time).filter(r=>!s.followers.includes(r.id)).map(r=>({resident:r,topic:interest(r,s.location),ready:s.friends[r.id]?.visitedDay!==day&&(s.friends[r.id]?.trust??0)<8,trust:s.friends[r.id]?.trust??0}));
 const allowed=open&&!s.delve&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&!s.riverTrail&&s.fallenAt===null&&(!record||dayAt(record.at)!==day)&&s.goods.ration>=1;
 return {record,day,open,patrons,allowed};
}
export function applyDiningCircle(s:Adventure,a:CircleAction){
 const v=diningCircleView(s);
 if(a.revision!==s.revision||!v.allowed||!Array.isArray(a.members)||a.members.length!==2||a.members[0]===a.members[1])return false;
 const members=a.members.map(id=>v.patrons.find(p=>p.resident.id===id&&p.ready));
 if(!members[0]||!members[1]||!members.some(p=>p?.topic[1]===a.topic)||!spendGoods(s,{ration:1}))return false;
 const key=addressKey(s.location);
 (s.circleHistory??={})[key]={at:s.time,members:[...a.members],topic:a.topic,count:(v.record?.count??0)+1};
 for(const p of members){
  if(!p)continue;
  addTrust(s,p.resident,p.topic[1]===a.topic?2:1);
  const friend=s.friends[p.resident.id],before=friend.dailyMoments??0;
  friend.visitedDay=v.day;friend.dailyMoments=before|momentBit('meal');
  if(before!==ALL_MOMENTS&&friend.dailyMoments===ALL_MOMENTS)awardInspiration(s);
 }
 const chosen=members.find(p=>p?.topic[1]===a.topic)!.topic;
 note(s,['食堂で'+members[0].resident.name[0]+'、'+members[1].resident.name[0]+'と「'+chosen[0]+'」について話した。','Shared a meal and talked about '+chosen[1]+' with '+members[0].resident.name[1]+' and '+members[1].resident.name[1]+'.','しょくどうで しゅみの はなしを したよ。'],'good');
 advance(s,1);return true;
}
export function validCircleHistory(value:unknown,towns:Record<string,Address>,time:number){
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 for(const [key,data] of Object.entries(value)){
  if(!Object.hasOwn(towns,key)||addressKey(towns[key])!==key||!data||typeof data!=='object'||Array.isArray(data))return false;
  const r=data as CircleRecord;
  if(!Object.keys(r).every(k=>['at','members','topic','count'].includes(k))||!Number.isSafeInteger(r.at)||r.at<36||r.at>=time||hourAt(r.at)!==12||!Number.isSafeInteger(r.count)||r.count<1||r.count>dayAt(r.at)-1||!Array.isArray(r.members)||r.members.length!==2||r.members[0]===r.members[1])return false;
  const people=diningPatrons(towns[key],r.at),members=r.members.map(id=>people.find(p=>p.id===id));
  if(!members[0]||!members[1]||!members.some(p=>p&&interest(p,towns[key])[1]===r.topic))return false;
 }
 return true;
}
