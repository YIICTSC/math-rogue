import {GOODS,type Biome} from './content';
import {routeSurvey} from './routeSurvey';
import {grid,landscape,neighbors} from './landscape';
import {dailySurface,surfaceEncounterMembers} from './outdoor';
import {advance,awardExperience,note,type Adventure} from './state';
import {dayAt,hourAt,townAt,weatherIndexAt,type Address} from './world';

export const SUBREGIONS={
 coast:{name:['潮だまり干潟','Tidal mudflat','しおだまり ひがた'],good:'fish',yield:3,hours:1,fatigue:0,prop:75,anchor:.781,frame:0,goodLabel:['魚','Fish','さかな'],story:['潮が引く6〜10時、18〜22時だけ、岩間に残った魚を採れる。','Only at ebb tide (06–10, 18–22) can you collect fish in the rock pools.','しおが ひく 6〜10じ、18〜22じに さかなを とれる。']},
 alpine:{name:['崩れ岩の斜面','Alpine scree slope','くずれいわの しゃめん'],good:'ore',yield:3,hours:2,fatigue:2,prop:71,anchor:.797,frame:0,goodLabel:['鉱石','Ore','こうせき'],story:['8〜16時、吹雪や雪の日を避けて、足元に注意して鉱石を集める。疲労が2増える。','Collect ore from loose rock in daylight (08–16), avoiding snowy weather. Costs 2 fatigue.','8〜16じ、ゆきの ひを さけて こうせきを とる。つかれが 2 ふえる。']},
 grove:{name:['霧雨の菌床','Mistwood mycelium beds','きりさめの きんしょう'],good:'herb',yield:3,hours:1,fatigue:1,prop:73,anchor:.734,frame:2,goodLabel:['薬草','Herbs','やくそう'],story:['樹木の根元にできた湿った菌床。霧・通り雨の日の5〜11時に薬用の菌を採れる。疲労が1増える。','Medicinal fungi fruit beside roots on misty or shower days (05–11). Costs 1 fatigue.','きの ねもとの しめった きんしょう。きり・あめの 5〜11じに やくそうを とる。つかれが 1 ふえる。']},
 ember:{name:['赤晶の冷却棚','Redcrystal cooling ledges','せきしょうの れいきゃくだな'],good:'thread',yield:3,hours:2,fatigue:2,prop:70,anchor:.781,frame:0,goodLabel:['魔糸','Moonthread','まいと'],story:['熱で割れた赤晶の層から、夕方に冷えた晶糸を取り出す。夕立を避けて17〜22時に採集できる。疲労が2増える。','Extract cooled crystal fibres from fractured red rock between 17 and 22, when it is not raining. Costs 2 fatigue.','あつさで われた あかい いわから、ひえた しょうしを とる。あめのない 17〜22じ。つかれが 2 ふえる。']},
} as const;
export type Subregion=keyof typeof SUBREGIONS;
export type SubregionRecord={place:Address;cell:number;time:number;yield:number;visits:number};
export type SubregionAction={type:'subregion-harvest';cell:number;time:number};
export const isSubregion=(biome:Biome):biome is Subregion=>Object.hasOwn(SUBREGIONS,biome);
type Field=ReturnType<typeof landscape>;
export function terrainPatch(field:Field,biome:Biome){
 if(!isSubregion(biome))return [];
 const wet=new Set(field.pond),wooded=new Set(field.trees);
 const outer=(cell:number)=>{const {x,y}=grid(cell);return cell>=25&&Math.abs(x-2)+Math.abs(y-2)<=23&&Math.abs(x-2)+Math.abs(y-2)>=14&&field.available(cell)&&x!==2&&y!==2};
 const eligible=field.cells.filter(i=>{
  if(!outer(i))return false;
  const adjacent=neighbors(i),bank=adjacent.some(n=>wet.has(n));
  if(biome==='coast')return bank;
  if(bank)return false; // None of the highland, woodland or canyon resource tiles is a river cell.
  if(biome==='grove')return adjacent.some(n=>wooded.has(n));
  if(biome==='ember')return adjacent.filter(field.available).length>=3;
  return true;
 });
 const distance=(i:number,j:number)=>{const a=grid(i),b=grid(j);return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)};
 // Two small connected footprints separated from the original landmark core.
 // Use only existing traversable tiles, never insert a wall/alter a route or map index.
 const remaining=new Set(eligible),output:number[]=[];
 while(remaining.size&&output.length<10){
  const group=[...remaining].map(i=>{const first=neighbors(i).filter(j=>remaining.has(j));const near=[...new Set([i,...first,...first.flatMap(n=>neighbors(n).filter(j=>remaining.has(j)))])];return {i,near}}).sort((a,b)=>b.near.length-a.near.length||a.i-b.i)[0];
  output.push(...group.near.slice(0,10-output.length));
  for(const i of remaining)if(distance(i,group.i)<=4||group.near.includes(i))remaining.delete(i);
 }
 return output;
}
export function subregionRecord(s:Adventure){const b=townAt(s.location).biome;return isSubregion(b)?s.fieldwork.subregions?.[b]:undefined}
function openAt(place:Address,biome:Subregion,time:number){
 const h=hourAt(time);
 const weather=weatherIndexAt(place,time),end=h+SUBREGIONS[biome].hours;
 if(biome==='coast')return h>=6&&end<=10||h>=18&&end<=22;
 if(biome==='alpine')return h>=8&&end<=16&&weather!==1;
 if(biome==='grove')return h>=5&&end<=11&&weather!==0;
 return h>=17&&end<=22&&weather!==1;
}
export function subregionSite(s:Adventure,field=landscape(townAt(s.location).biome,s.location.x,s.location.y)){
 const biome=townAt(s.location).biome;if(!isSubregion(biome))return null;
 const cells=terrainPatch(field,biome),spec=SUBREGIONS[biome],hunt=dailySurface(s);
 const blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(x=>x.cell):[]);
 // Farther than the ordinary daily cache, rare harvest, delivery and ecology
 // bands; only an unusually distant survey station needs exclusion.
 const survey=routeSurvey(s);
 const exclude=new Set([survey?.cell,s.surfaceTrip?.cell,s.ecologyTrail?.cell,s.travelerTrail?.cell,s.shelterTrail?.cell]);
 // The same four-neighbour reachability as surfaceTrailPath, but one
 // breadth-first pass supplies distances for every candidate habitat tile.
 // This avoids ten whole-map searches whenever a marker is refreshed.
 const reachable=new Map([[12,0]]);
 for(const [cell,distance] of reachable)for(const n of neighbors(cell))
  if(field.available(n)&&!blocked.has(n)&&!reachable.has(n))reachable.set(n,distance+1);
 const shortest=cells.filter(c=>!blocked.has(c)&&!exclude.has(c)).map(cell=>({cell,distance:reachable.get(cell)??0})).filter(c=>c.distance>0).sort((a,b)=>a.distance-b.distance||a.cell-b.cell)[0];
 if(!shortest)return null;
 const record=subregionRecord(s),done=!!record&&dayAt(record.time)===dayAt(s.time),open=openAt(s.location,biome,s.time),rested=s.fatigue+spec.fatigue<=9;
 let next=s.time;
 // Display an exact next feasible start, honoring both the daily stock and the
 // local weather forecast. Fatigue is separately recoverable via normal rest.
 while(next<s.time+7*24&&(!openAt(s.location,biome,next)||done&&dayAt(next)===dayAt(s.time)))next++;
 return {biome,spec,cells,...shortest,done,open,rested,next:next<s.time+7*24?next:null};
}
export function applySubregion(s:Adventure,a:SubregionAction){
 if(s.delve||s.hp<=0||a.time!==s.time)return false;
 const site=subregionSite(s);
 if(!site||site.cell!==a.cell||site.done||!site.open||!site.rested)return false;
 const previous=subregionRecord(s);(s.fieldwork.subregions??={})[site.biome]={place:{...s.location},cell:site.cell,time:s.time,yield:site.spec.yield,visits:(previous?.visits??0)+1};
 advance(s,site.spec.hours);s.fatigue=Math.min(9,s.fatigue+site.spec.fatigue);s.goods[site.spec.good]+=site.spec.yield;awardExperience(s,2);
 note(s,[site.spec.name[0]+'：'+GOODS[site.spec.good].name[0]+' ×'+site.spec.yield,site.spec.name[1]+': '+GOODS[site.spec.good].name[1]+' ×'+site.spec.yield],'good');
 return true;
}
export function validSubregionRecord(r:SubregionRecord,biome:Biome,now:number,validAddress:(p:Address)=>boolean){
 return !!r&&isSubregion(biome)&&validAddress(r.place)&&townAt(r.place).biome===biome&&Number.isSafeInteger(r.time)&&r.time>=0&&r.time+SUBREGIONS[biome].hours<=now&&
 openAt(r.place,biome,r.time)&&r.yield===SUBREGIONS[biome].yield&&Number.isSafeInteger(r.visits)&&r.visits>=1&&r.visits<=dayAt(r.time)&&terrainPatch(landscape(biome,r.place.x,r.place.y),biome).includes(r.cell);
}
