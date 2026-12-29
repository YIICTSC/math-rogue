import {BIOMES,GOODS,type Biome,type Good,type Text} from './content';
import {landscape,grid,neighbors,worldCell} from './landscape';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath,validTrailCell} from './outdoor';
import {dailyEcology} from './ecology';
import {dailyTraveler} from './traveler';
import {dailyShelter} from './shelter';
import {dailyCache} from './cacheTrail';
import {routeSurvey} from './routeSurvey';
import {rareSite} from './rareHarvest';
import {landmarkCell} from './landmarks';
import {subregionSite} from './subregions';
import {freightOffer,freightHere} from './trailFreight';
import {riverSite} from './riverCrossing';
import {advance,awardExperience,note,type Adventure} from './state';
import {addressKey,dayAt,hash,townAt,weatherIndexAt,type Address} from './world';

export const WEATHER_STUDY_NAMES:Record<StudyMethod,Text>={
 shelter:['木陰の気象観察','Sheltered weather reading','こかげの きしょう かんさつ'],
 exposure:['風通しの気象観察','Exposed weather reading','かぜの きしょう かんさつ']
};
export type StudyMethod='shelter'|'exposure';
export type StudyRecord={place:Address;cell:number;time:number;through:number;method:StudyMethod;secured:boolean;good:Good;amount:number;hours:number;fatigue:number};
export type WeatherStudyAction={type:'weather-study';cell:number;time:number;method:StudyMethod;secured:boolean};
const adverseWeather:Record<Biome,readonly number[]>={academy:[1,2],grove:[1,2],coast:[1],alpine:[1],ember:[0,1],sky:[1,2]};
const rewards:Record<Biome,readonly [Good,Good]>={academy:['herb','seed'],grove:['berry','timber'],coast:['fish','thread'],alpine:['ore','ore'],ember:['herb','ore'],sky:['seed','thread']};
export const weatherRecord=(s:Adventure)=>s.fieldwork.weatherStudies?.[townAt(s.location).biome];
export function weatherStudyQuote(place:Address,time:number,method:StudyMethod,secured:boolean){
 const weather=weatherIndexAt(place,time),biome=townAt(place).biome,rough=adverseWeather[biome].includes(weather);
 const exposure=method==='exposure';
 return {good:rewards[biome][exposure?1:0],amount:exposure?(rough?4:3):2,hours:exposure&&rough?2:1,
  fatigue:exposure?(rough?(secured?1:4):2):1,cost:secured?1:0,allowed:!secured||exposure&&rough,weather};
}
export function weatherStudySites(s:Adventure,field=landscape(townAt(s.location).biome,s.location.x,s.location.y)){
 if((weatherRecord(s)?.through??0)>=dayAt(s.time))return [];
 const hunt=dailySurface(s),danger=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
 const cache=dailyCache(s),survey=routeSurvey(s),freight=freightOffer(s),active=freightHere(s),river=riverSite(s.location,field);
 const exclude=new Set([landmarkCell(s),dailyEcology(s)?.cell,dailyTraveler(s)?.cell,dailyShelter(s)?.cell,cache?.sign,cache?.cache,survey?.station,survey?.destination,rareSite(s)?.cell,subregionSite(s,field)?.cell,freight?.start,freight?.destination,active?.cell,active?.destination,river?.a,river?.b,worldCell(2,-10),worldCell(-10,2),worldCell(14,2),worldCell(2,14)]);
 const trees=new Set(field.trees),reachable=new Set([12]);
 for(const i of reachable)for(const n of neighbors(i))if(field.available(n)&&!danger.has(n))reachable.add(n);
 const place=s.location,day=dayAt(s.time);
 const candidates=[...reachable].filter(cell=>{const p=grid(cell),dist=Math.abs(p.x-2)+Math.abs(p.y-2);return cell>=25&&dist>=4&&dist<=12&&!exclude.has(cell)});
 const result:{method:StudyMethod;cell:number}[]=[];
 for(const method of ['shelter','exposure'] as const){
 const cells=candidates.filter(cell=>!result.some(v=>v.cell===cell)&&neighbors(cell).some(i=>trees.has(i))===(method==='shelter'));
 cells.sort((a,b)=>hash(addressKey(place)+'/weather-study/'+day+'/'+a)-hash(addressKey(place)+'/weather-study/'+day+'/'+b));
 const cell=cells[0];if(cell!==undefined&&surfaceTrailPath(field,12,cell,danger).length)result.push({method,cell});
 }
 return result;
}
export function applyWeatherStudy(s:Adventure,a:WeatherStudyAction){
 if(s.delve||s.regionExpedition||s.hp<=0||freightHere(s)||a.time!==s.time||!['shelter','exposure'].includes(a.method)||typeof a.secured!=='boolean')return false;
 const site=weatherStudySites(s).find(v=>v.method===a.method&&v.cell===a.cell);
 const q=weatherStudyQuote(s.location,s.time,a.method,a.secured);
 if(!site||!q.allowed||s.fatigue+q.fatigue>9||s.goods.thread<q.cost)return false;
 const time=s.time,biome=townAt(s.location).biome;
 s.goods.thread-=q.cost;s.fatigue+=q.fatigue;advance(s,q.hours);s.goods[q.good]+=q.amount;awardExperience(s,a.method==='exposure'?3:1);
 (s.fieldwork.weatherStudies??={})[biome]={place:{...s.location},cell:a.cell,time,through:dayAt(s.time),method:a.method,secured:a.secured,good:q.good,amount:q.amount,hours:q.hours,fatigue:q.fatigue};
 note(s,[WEATHER_STUDY_NAMES[a.method][0]+' · '+GOODS[q.good].name[0]+' +'+q.amount,WEATHER_STUDY_NAMES[a.method][1]+' · '+GOODS[q.good].name[1]+' +'+q.amount],'good');return true;
}
export function validWeatherStudy(r:StudyRecord,biome:Biome,now:number,validAddress:(a:Address)=>boolean){
 if(!r||!Object.hasOwn(BIOMES,biome)||!validAddress(r.place)||townAt(r.place).biome!==biome||!Number.isSafeInteger(r.time)||r.time<0||!validTrailCell(r.cell)||r.cell<25||!['shelter','exposure'].includes(r.method)||typeof r.secured!=='boolean')return false;
 const q=weatherStudyQuote(r.place,r.time,r.method,r.secured),field=landscape(biome,r.place.x,r.place.y),p=grid(r.cell),dist=Math.abs(p.x-2)+Math.abs(p.y-2);
 return q.allowed&&r.time+q.hours<=now&&r.through===dayAt(r.time+q.hours)&&r.good===q.good&&r.amount===q.amount&&r.hours===q.hours&&r.fatigue===q.fatigue&&field.available(r.cell)&&dist>=4&&dist<=12&&neighbors(r.cell).some(i=>field.trees.includes(i))===(r.method==='shelter');
}
