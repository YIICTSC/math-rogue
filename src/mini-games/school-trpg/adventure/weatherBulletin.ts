import {BIOMES,type Biome} from './content';
import {weatherStudyQuote,validWeatherStudy,type StudyRecord} from './weatherStudy';
import {advance,awardExperience,note,type Adventure} from './state';
import {changeStanding} from './factions';
import {addressKey,dayAt,residentsAt,residentRoutine,townAt,type Address,type Resident} from './world';

export type BulletinRecord={source:StudyRecord;local:StudyRecord;reader:string;filedAt:number;through:number;gold:number;standing:number};
export type BulletinAction={type:'weather-bulletin';source:Biome;sourceTime:number;localTime:number;time:number;reader:string};
export function bulletinQuote(source:StudyRecord,local:StudyRecord){
 const rough=(record:StudyRecord)=>weatherStudyQuote(record.place,record.time,'exposure',true).allowed;
 const contrast=rough(source)!==rough(local);
 return {gold:contrast?8:5,standing:contrast?2:1,xp:contrast?5:3,contrast,hours:1};
}
const records=(s:Adventure)=>s.fieldwork.weatherBulletins??{};
export const bulletinUsedToday=(s:Adventure)=>Object.values(records(s)).some(r=>r&&r.through>=dayAt(s.time));
export function bulletinOffers(s:Adventure,reader:Resident){
 const localBiome=townAt(s.location).biome,local=s.fieldwork.weatherStudies?.[localBiome];
 if(reader.role!=='reader'||!residentsAt(s.location).some(r=>r.id===reader.id)||!local||addressKey(local.place)!==addressKey(s.location))return [];
 const entries=Object.entries(s.fieldwork.weatherStudies??{}) as [Biome,StudyRecord][];
 const ready=residentRoutine(reader,s.time).present&&!bulletinUsedToday(s)&&!s.delve&&!s.regionExpedition&&s.fallenAt===null&&s.hp>0;
 return entries.flatMap(([biome,source])=>biome!==localBiome&&source&&source.time>(records(s)[biome]?.source.time??-1)?[{biome,source,local,...bulletinQuote(source,local),ready}]:[]);
}
export function applyWeatherBulletin(s:Adventure,a:BulletinAction){
 if(a.time!==s.time||!Object.hasOwn(BIOMES,a.source)||s.delve||s.regionExpedition||s.fallenAt!==null||s.hp<=0)return false;
 const reader=residentsAt(s.location).find(r=>r.id===a.reader&&r.role==='reader');
 if(!reader)return false;
 const offer=bulletinOffers(s,reader).find(o=>o.biome===a.source&&o.source.time===a.sourceTime&&o.local.time===a.localTime&&o.ready);
 if(!offer)return false;
 const filedAt=s.time;
 advance(s,offer.hours);s.gold+=offer.gold;awardExperience(s,offer.xp);changeStanding(s,townAt(s.location).biome,offer.standing);
 (s.fieldwork.weatherBulletins??={})[offer.biome]={source:structuredClone(offer.source),local:structuredClone(offer.local),reader:a.reader,filedAt,through:dayAt(s.time),gold:offer.gold,standing:offer.standing};
 note(s,['地方気象通信を届けた。 +'+offer.gold+' G','Regional weather bulletin delivered. +'+offer.gold+' G','ちほうの きしょう つうしんを とどけた。 +'+offer.gold+' G'],'good');
 return true;
}
export function validWeatherBulletin(r:BulletinRecord,sourceBiome:Biome,s:Adventure,validAddress:(a:Address)=>boolean){
 if(!r||!r.source||!r.local||!validAddress(r.source.place)||!validAddress(r.local.place)||!Object.hasOwn(BIOMES,sourceBiome))return false;
 const localBiome=townAt(r.local.place).biome;
 if(localBiome===sourceBiome||!Number.isSafeInteger(r.filedAt)||r.filedAt<0||r.filedAt+1>s.time||r.through!==dayAt(r.filedAt+1))return false;
 if(!validWeatherStudy(r.source,sourceBiome,r.filedAt,validAddress)||!validWeatherStudy(r.local,localBiome,r.filedAt,validAddress))return false;
 const latestSource=s.fieldwork.weatherStudies?.[sourceBiome],latestLocal=s.fieldwork.weatherStudies?.[localBiome];
 const consistent=(latest:StudyRecord|undefined,record:StudyRecord)=>latest&&(latest.time>record.time||latest.time===record.time&&addressKey(latest.place)===addressKey(record.place)&&latest.method===record.method&&latest.secured===record.secured&&latest.cell===record.cell);
 if(!consistent(latestSource,r.source)||!consistent(latestLocal,r.local))return false;
 const reader=residentsAt(r.local.place).find(p=>p.id===r.reader&&p.role==='reader');
 const q=bulletinQuote(r.source,r.local);
 return Boolean(reader&&residentRoutine(reader,r.filedAt).present&&r.gold===q.gold&&r.standing===q.standing);
}
