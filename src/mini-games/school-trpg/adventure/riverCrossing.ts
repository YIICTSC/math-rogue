import {BIOMES,GOODS,type Biome,type Good,type Text} from './content';
import {SEASONS,seasonAt} from './journeyContent';
import {grid,landscape,worldCell} from './landscape';
import {dailySurface,surfaceEncounterMembers} from './outdoor';
import {freightHere} from './trailFreight';
import {advance,note,type Adventure} from './state';
import {addressKey,dayAt,hourAt,townAt,weatherIndexAt,type Address} from './world';

type Field=ReturnType<typeof landscape>;
export type RiverMethod='ford'|'secure';
export type RiverRecord={place:Address;from:number;to:number;time:number;method:RiverMethod;rewardDay:number;good:Good|null;amount:number};
export type RiverTrail={location:Address;cell:number;event:boolean};
export type RiverAction={type:'river-cross';from:number;to:number;time:number;method:RiverMethod;event:boolean}|{type:'leave-river'};
export const RIVER_NAMES:Record<Biome,Text>={academy:['石段の渡し','School stair ford','いしだんの わたし'],grove:['根渡りの浅瀬','Rootbank ford','ねわたりの あさせ'],coast:['潮風の渡し','Saltwind ford','しおかぜの わたし'],alpine:['雪解けの渡し','Snowmelt ford','ゆきどけの わたし'],ember:['赤岩の渡し','Redrock ford','あかいわの わたし'],sky:['雲川の渡し','Cloudwater ford','くもかわの わたし']};
const goods:Record<Biome,readonly Good[]>={academy:['herb','fish','grain','timber'],grove:['herb','fish','timber','seed'],coast:['fish','fish','fish','fish'],alpine:['ore','fish','ore','ore'],ember:['ore','thread','ore','ore'],sky:['herb','fish','thread','seed']};
type RiverSite={a:number;b:number;water:number[];detour:number};
const siteCache=new Map<string,RiverSite|null>();
export function riverSite(place:Address,field?:Field){
 const key=addressKey(place),cached=siteCache.get(key);if(cached!==undefined)return cached;
 field??=landscape(townAt(place).biome,place.x,place.y);
 const wet=new Set(field.pond),groups:{a:number;b:number;water:number[];detour:number}[]=[];
 for(const a of field.cells){
  const {x,y}=grid(a);if(a<25||!field.available(a)||y===2||Math.abs(y-2)<4)continue;
  const water:number[]=[];let b=worldCell(x+1,y);
  while(wet.has(b)&&water.length<8){water.push(b);b=worldCell(x+water.length+1,y)}
  if(water.length<2||!field.available(b)||b<25)continue;
  const detour=field.path(a,b).length;
  if(detour<water.length+5)continue;
  groups.push({a,b,water,detour});
 }
 const result=groups.sort((a,b)=>(b.detour-b.water.length)-(a.detour-a.water.length)||Math.abs(grid(a.a).y-2)-Math.abs(grid(b.a).y-2)||a.a-b.a)[0]??null;
 if(siteCache.size>=128)siteCache.delete(siteCache.keys().next().value!);siteCache.set(key,result);return result;
}
export function riverQuote(place:Address,time:number,method:RiverMethod){
 const biome=townAt(place).biome,season=SEASONS.indexOf(seasonAt(time)),h=hourAt(time),weather=weatherIndexAt(place,time);
 const daylight=h>=6&&h<18;
 const tide=biome!=='coast'||h<10||h>=17;
 const open=method==='secure'?daylight&&h+2<=19:daylight&&tide&&weather===0&&season!==3&&h+1<=18;
 return {open,hours:method==='secure'?2:1,fatigue:method==='secure'?1:season===0&&biome==='alpine'?4:3,cost:method==='secure'?1:0,good:goods[biome][season],amount:season===2?3:2,weather,season};
}
export const riverRecord=(s:Adventure)=>s.fieldwork.rivers?.[townAt(s.location).biome];
export const riverTrailHere=(s:Adventure)=>s.riverTrail&&addressKey(s.riverTrail.location)===addressKey(s.location)?s.riverTrail:undefined;
export function riverOptions(s:Adventure,site=riverSite(s.location)){
 if(!site)return null;
 const hunt=dailySurface(s),occupied=new Set(hunt?surfaceEncounterMembers(hunt).map(x=>x.cell):[]);
 const blocked=occupied.has(site.a)||occupied.has(site.b),done=(riverRecord(s)?.rewardDay??0)===dayAt(s.time);
 const options=(['ford','secure'] as const).map(method=>{const q=riverQuote(s.location,s.time,method);return {method,...q,ready:q.open&&!blocked&&!freightHere(s)&&s.fatigue+q.fatigue<=9&&s.goods.timber>=q.cost}});
 return {...site,blocked,done,options};
}
export function applyRiver(s:Adventure,a:RiverAction){
 if(a.type==='leave-river'){if(!s.riverTrail)return false;delete s.riverTrail;return true}
 if(s.delve||s.hp<=0||freightHere(s)||a.time!==s.time||typeof a.event!=='boolean'||!['ford','secure'].includes(a.method))return false;
 const site=riverOptions(s),q=site?.options.find(o=>o.method===a.method);
 if(!site||!q?.ready||!((a.from===site.a&&a.to===site.b)||(a.from===site.b&&a.to===site.a)))return false;
 const biome=townAt(s.location).biome,day=dayAt(s.time),time=s.time;
 s.goods.timber-=q.cost; s.fatigue+=q.fatigue; advance(s,q.hours);
 const amount=site.done?0:q.amount,good=amount?q.good:null;
 if(good)s.goods[good]+=amount;
 (s.fieldwork.rivers??={})[biome]={place:{...s.location},from:a.from,to:a.to,time,method:a.method,rewardDay:day,good,amount};
 s.riverTrail={location:{...s.location},cell:a.to,event:a.event};
 note(s,[RIVER_NAMES[biome][0]+(good?' · '+GOODS[good].name[0]+' +'+amount:''),RIVER_NAMES[biome][1]+(good?' · '+GOODS[good].name[1]+' +'+amount:'')],'good');
 return true;
}
export function validRiverRecord(r:RiverRecord,biome:Biome,now:number,validAddress:(a:Address)=>boolean){
 if(!r||!Object.hasOwn(BIOMES,biome)||!validAddress(r.place)||townAt(r.place).biome!==biome||!Number.isSafeInteger(r.time)||r.time<0||!['ford','secure'].includes(r.method))return false;
 const q=riverQuote(r.place,r.time,r.method),site=riverSite(r.place);
 return !!site&&q.open&&r.time+q.hours<=now&&r.rewardDay===dayAt(r.time)&&((r.from===site.a&&r.to===site.b)||(r.from===site.b&&r.to===site.a))&&(r.amount===0&&r.good===null||r.amount===q.amount&&r.good===q.good);
}
