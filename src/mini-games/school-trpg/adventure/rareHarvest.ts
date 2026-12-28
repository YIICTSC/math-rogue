import {BIOMES,GOODS,type Biome,type Good,type Text} from './content';
import {dailyCache} from './cacheTrail';
import {dailyEcology} from './ecology';
import {dailyShelter} from './shelter';
import {dailyTraveler} from './traveler';
import {landmarkCell} from './landmarks';
import {routeSurvey} from './routeSurvey';
import {grid,landscape,neighbors,worldCell} from './landscape';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath,validTrailCell} from './outdoor';
import {advance,awardExperience,note,type Adventure} from './state';
import {addressKey,dayAt,hash,townAt,weatherIndexAt,type Address} from './world';
import {SEASONS} from './journeyContent';

type RarePatch={title:Text;story:Text;good:Good;prop:number;size:number;anchor:number;season:number;weather:number;habitat:'woods'|'bank'|'open'};
export const RARE_PATCHES={
 academy:{title:['春花の種床','Spring flower seeds','はるはなの たねどこ'],story:['晴れた芽吹きの週にだけ、熟した野花の種を拾える。','Ripe wildflower seeds appear only in the clear sprouting week.','はれた めぶきの しゅう、のばなの たねを ひろう。'],good:'seed',prop:66,size:76,anchor:.837,season:0,weather:0,habitat:'open'},
 grove:{title:['雨森の苺茂み','Rainforest berry patch','あめもりの いちご'],story:['雨巡りの週の通り雨で、森の木苺が一斉に熟す。','Showers in the rainy week ripen the woodland berries.','あめめぐりの とおりあめで きいちごが じゅくす。'],good:'berry',prop:19,size:88,anchor:.702,season:1,weather:2,habitat:'woods'},
 coast:{title:['葦浅瀬の回遊魚','Reed shallows shoal','あしの あさせの さかな'],story:['雨巡りの週、曇りの日に浅瀬へ魚の群れが入る。','A shoal visits the shallows on overcast days in the rainy week.','あめめぐりの くもりの ひ、あさせに さかなが くる。'],good:'fish',prop:75,size:88,anchor:.781,season:1,weather:1,habitat:'bank'},
 alpine:{title:['霜晴れの鉱脈片','Frost-clear ore seam','しもばれの こうみゃく'],story:['霜の週の快晴に、凍結で割れた岩から鉱石片が現れる。','Clear frost days expose loose ore fragments in cracked rock.','しもの しゅうの かいせい、われた いしに こうせきが でる。'],good:'ore',prop:71,size:78,anchor:.797,season:3,weather:0,habitat:'open'},
 ember:{title:['峡谷の雨露草','Rain-fed canyon herbs','きょうこくの あめつゆぐさ'],story:['実り市の週の夕立で峡谷の薬草に若葉が茂る。','Sudden rain during harvest week brings a flush of canyon herbs.','みのりいちの ゆうだちで やくそうが そだつ。'],good:'herb',prop:65,size:70,anchor:.797,season:2,weather:1,habitat:'bank'},
 sky:{title:['風切の柳枝','Windborne willow shoots','かぜきりの やなぎえだ'],story:['風の強い芽吹きの週、折れ落ちた柳の若枝を拾える。','Updrafts in sprouting week scatter young fallen willow shoots.','めぶきの しゅうの つよい かぜで やなぎの えだが おちる。'],good:'timber',prop:63,size:103,anchor:.829,season:0,weather:1,habitat:'open'},
} satisfies Record<Biome,RarePatch>;
export type RareChoice='careful'|'full';
export type RareRecord={place:Address;cell:number;day:number;through:number;recovery:number;choice:RareChoice;yield:number;visits:number};
export type RareHarvestAction={type:'rare-harvest';cell:number;day:number;choice:RareChoice};
export const rareRecord=(s:Adventure)=>s.fieldwork.rarePatches?.[townAt(s.location).biome];
const seasonIndex=(time:number)=>Math.floor(time/(7*24))%SEASONS.length;
export function rareWindow(s:Adventure,time=s.time){
 const patch=RARE_PATCHES[townAt(s.location).biome];
 return seasonIndex(time)===patch.season&&weatherIndexAt(s.location,time)===patch.weather;
}
export function nextRareWindow(s:Adventure){
 const day=dayAt(s.time),start=Math.max(day,rareRecord(s)?.recovery??day);
 for(let next=start;next<start+85;next++)if(rareWindow(s,(next-1)*24+9))return next;
 return null;
}
export const rareYield=(choice:RareChoice)=>choice==='careful'?2:4;
export const rareRecovery=(choice:RareChoice)=>choice==='careful'?3:7;
export function rareSite(s:Adventure){
 const location=s.location,day=dayAt(s.time),biome=townAt(location).biome,patch=RARE_PATCHES[biome],last=rareRecord(s);
 if(!rareWindow(s)||(last?.recovery??0)>day)return null;
 const map=landscape(biome,location.x,location.y);
 const base={...s,surfaceClears:undefined,fieldwork:{...s.fieldwork,ecology:undefined,travelers:undefined,shelters:undefined,caches:undefined,routeSurveys:undefined}};
 const hunt=dailySurface(base),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
 // Reserve ordinary sites even after a player has already used one today, so
 // a rare patch cannot "jump" into a just-cleared marker.
 const c=dailyCache(base),survey=routeSurvey(base);
 const activeCache=dailyCache(s),activeSurvey=routeSurvey(s);
 const exclude=new Set([landmarkCell(s),dailyEcology(base)?.cell,dailyShelter(base)?.cell,dailyTraveler(base)?.cell,c?.sign,c?.cache,survey?.station,survey?.destination,activeCache?.cell,activeSurvey?.cell,
  dailyEcology(s)?.cell,dailyShelter(s)?.cell,dailyTraveler(s)?.cell,s.surfaceTrip?.cell,s.ecologyTrail?.cell,s.travelerTrail?.cell,s.shelterTrail?.cell,
  worldCell(2,-10),worldCell(-10,2),worldCell(14,2),worldCell(2,14)]);
 const water=new Set(map.pond),trees=new Set(map.trees),reach=new Set([12]);
 for(const i of reach)for(const n of neighbors(i))if(map.available(n)&&!blocked.has(n))reach.add(n);
 const options=[...reach].flatMap(cell=>{
  const p=grid(cell),dist=Math.abs(p.x-2)+Math.abs(p.y-2),wet=neighbors(cell).some(n=>water.has(n)),woods=neighbors(cell).some(n=>trees.has(n));
  if(cell<25||dist<5||dist>13||exclude.has(cell)||patch.habitat==='bank'&&!wet)return [];
  return [{cell,priority:patch.habitat==='woods'&&!woods||patch.habitat==='open'&&woods?1:0,tie:hash(addressKey(location)+'/rare/'+day+'/'+cell)}];
 }).sort((a,b)=>a.priority-b.priority||a.tie-b.tie);
 const chosen=options[0];if(!chosen)return null;
 if(!surfaceTrailPath(map,12,chosen.cell,blocked).length)return null;
 return {biome,location,day,cell:chosen.cell,patch};
}
export function applyRareHarvest(s:Adventure,a:RareHarvestAction){
 if(s.delve||!['careful','full'].includes(a.choice))return false;
 const site=rareSite(s);if(!site||a.day!==site.day||a.cell!==site.cell)return false;
 const prior=rareRecord(s),quantity=rareYield(a.choice),hours=a.choice==='careful'?1:2;
 advance(s,hours);s.goods[site.patch.good]+=quantity;awardExperience(s,a.choice==='careful'?2:3);
 const through=dayAt(s.time);
 (s.fieldwork.rarePatches??={})[site.biome]={place:{...s.location},cell:site.cell,day:a.day,through,recovery:through+rareRecovery(a.choice),choice:a.choice,yield:quantity,visits:(prior?.visits??0)+1};
 note(s,[site.patch.title[0]+'：'+GOODS[site.patch.good].name[0]+' ×'+quantity+'。',site.patch.title[1]+': '+GOODS[site.patch.good].name[1]+' ×'+quantity+'.'],'good');
 return true;
}
export function validRareRecord(r:RareRecord,biome:Biome,day:number,validAddress:(p:Address)=>boolean){
 if(!r||!validAddress(r.place)||townAt(r.place).biome!==biome||!validTrailCell(r.cell)||r.cell<25||!Number.isSafeInteger(r.day)||r.day<1||r.day>day||!Number.isSafeInteger(r.through)||r.through<r.day||r.through>day||r.through>r.day+1||!['careful','full'].includes(r.choice)||r.recovery!==r.through+rareRecovery(r.choice)||r.yield!==rareYield(r.choice)||!Number.isSafeInteger(r.visits)||r.visits<1||r.visits>1+Math.floor((r.day-1)/3))return false;
 const map=landscape(biome,r.place.x,r.place.y),p=grid(r.cell),dist=Math.abs(p.x-2)+Math.abs(p.y-2);
 return seasonIndex((r.day-1)*24+9)===RARE_PATCHES[biome].season&&weatherIndexAt(r.place,(r.day-1)*24+9)===RARE_PATCHES[biome].weather&&map.available(r.cell)&&dist>=5&&dist<=13&&(RARE_PATCHES[biome].habitat!=='bank'||neighbors(r.cell).some(n=>map.pond.includes(n)));
}
