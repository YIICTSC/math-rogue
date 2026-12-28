import {type Biome,type Good,type Text} from './content';
import {fieldSkill} from './frontierState';
import {changeStanding} from './factions';
import {dailyEcology} from './ecology';
import {dailyTraveler} from './traveler';
import {dailyShelter} from './shelter';
import {landmarkCell} from './landmarks';
import {grid,landscape,neighbors,worldCell} from './landscape';
import {dailySurface,surfaceEncounterMembers} from './outdoor';
import {advance,awardExperience,note,type Adventure} from './state';
import {addressKey,dayAt,hash,townAt,weatherIndexAt,type Address} from './world';

export const CACHE_TRAILS={
 academy:{title:['鐘の道標','Bellroad trace','かねの みちしるべ'],good:'seed',prop:3},
 grove:{title:['森の古い道標','Woodland trace','もりの みちしるべ'],good:'timber',prop:71},
 coast:{title:['浜辺の漂着標','Shoreline trace','はまべの みちしるべ'],good:'fish',prop:62},
 alpine:{title:['峠の積み石道','Pass cairn trail','とうげの つみいし'],good:'ore',prop:71},
 ember:{title:['谷間の石標','Valley trace','たにまの せきひょう'],good:'ore',prop:70},
 sky:{title:['風の道標','Windward trace','かぜの みちしるべ'],good:'herb',prop:1},
} satisfies Record<Biome,{title:Text;good:Good;prop:number}>;
export type CacheRecord={place:Address;day:number;through:number;sign:number;cache:number;phase:'clue'|'take'|'record'};
export type CacheAction={type:'cache-trail';day:number;cell:number;choice:'clue'|'take'|'record'};
export const cacheRecord=(s:Adventure)=>s.fieldwork.caches?.[townAt(s.location).biome];
export function dailyCache(s:Adventure){
 const day=dayAt(s.time),location=s.location,biome=townAt(location).biome,previous=cacheRecord(s);
 if(previous?.through===day&&(previous.phase!=='clue'||addressKey(previous.place)!==addressKey(location)))return null;
 if(previous?.day===day&&previous.phase==='clue'&&addressKey(previous.place)===addressKey(location))return {...previous,location,biome,site:CACHE_TRAILS[biome],cell:previous.cache,stage:'cache' as const};
 const base={...s,followers:[],surfaceClears:undefined,fieldwork:{...s.fieldwork,ecology:undefined,travelers:undefined,shelters:undefined}};
 const map=landscape(biome,location.x,location.y),hunt=dailySurface(base),ecology=dailyEcology(base),visitor=dailyTraveler(base),shelter=dailyShelter(base);
 const blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
 const reach=new Set([12]);for(const i of reach)for(const n of neighbors(i))if(map.available(n)&&!blocked.has(n))reach.add(n);
 const exclude=new Set([landmarkCell(s),ecology?.cell,visitor?.cell,shelter?.cell,worldCell(2,-10),worldCell(-10,2),worldCell(14,2),worldCell(2,14)]);
 const choices=[...reach].filter(i=>{const p=grid(i),distance=Math.abs(p.x-2)+Math.abs(p.y-2);return i>=25&&distance>=4&&distance<=10&&!exclude.has(i)}).sort((a,b)=>hash(addressKey(location)+'/cache/'+day+'/'+a)-hash(addressKey(location)+'/cache/'+day+'/'+b));
 const sign=choices[0],p=sign===undefined?null:grid(sign);
 const cache=p&&choices.find(i=>{const q=grid(i),distance=Math.abs(p.x-q.x)+Math.abs(p.y-q.y);return distance>=4&&distance<=8});
 if(sign===undefined||cache===undefined||cache===null)return null;
 return {location,biome,day,sign,cache,cell:sign,site:CACHE_TRAILS[biome],stage:'sign' as const};
}
export function cacheHours(s:Adventure){return 1+Number(s.frontier.rules.weather&&weatherIndexAt(s.location,s.time)===1&&!fieldSkill(s,'wayfinding'))}
export function applyCache(s:Adventure,a:CacheAction){
 const site=dailyCache(s);if(s.delve||!site||a.day!==site.day||a.cell!==site.cell)return false;
 if(site.stage==='sign'&&a.choice!=='clue'||site.stage==='cache'&&!['take','record'].includes(a.choice))return false;
 if(a.choice==='clue'){
  advance(s,cacheHours(s));note(s,['道標を読み、隠された荷物の位置を記した。','You read the trace and locate a hidden bundle.'],'good');
 }else if(a.choice==='take'){
  advance(s,1);s.goods[site.site.good]+=2;note(s,['忘れ物の荷を回収した。','Recovered the forgotten supplies.'],'good');
 }else{
  advance(s,1);changeStanding(s,site.biome,1);awardExperience(s,2);note(s,['荷物を残し、道の記録を提出した。','Left the bundle and filed a trail report.'],'good');
 }
 (s.fieldwork.caches??={})[site.biome]={place:{...s.location},day:site.day,through:dayAt(s.time),sign:site.sign,cache:site.cache,phase:a.choice};
 return true;
}
export function validCache(r:CacheRecord,biome:Biome,day:number,validAddress:(p:Address)=>boolean,state:Adventure){
 if(!r||!validAddress(r.place)||townAt(r.place).biome!==biome||!Number.isSafeInteger(r.day)||r.day<1||r.day>day||!Number.isSafeInteger(r.through)||r.through<r.day||r.through>day||!['clue','take','record'].includes(r.phase)||r.sign===r.cache)return false;
 const origin=dailyCache({...state,location:r.place,time:(r.day-1)*24+9,fieldwork:{...state.fieldwork,caches:undefined}});
 return Boolean(origin&&origin.sign===r.sign&&origin.cache===r.cache);
}
