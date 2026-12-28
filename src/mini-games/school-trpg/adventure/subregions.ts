import {GOODS,type Biome} from './content';
import {routeSurvey} from './routeSurvey';
import {grid,landscape,neighbors} from './landscape';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {advance,awardExperience,note,type Adventure} from './state';
import {dayAt,hourAt,townAt,weatherIndexAt,type Address} from './world';

export const SUBREGIONS={
 coast:{name:['潮だまり干潟','Tidal mudflat','しおだまり ひがた'],good:'fish',yield:3,hours:1,fatigue:0,prop:75,anchor:.781,story:['潮が引く6〜10時、18〜22時だけ、岩間に残った魚を採れる。','Only at ebb tide (06–10, 18–22) can you collect fish in the rock pools.','しおが ひく 6〜10じ、18〜22じに さかなを とれる。']},
 alpine:{name:['崩れ岩の斜面','Alpine scree slope','くずれいわの しゃめん'],good:'ore',yield:3,hours:2,fatigue:2,prop:71,anchor:.797,story:['8〜16時、吹雪や雪の日を避けて、足元に注意して鉱石を集める。疲労が2増える。','Collect ore from loose rock in daylight (08–16), avoiding snowy weather. Costs 2 fatigue.','8〜16じ、ゆきの ひを さけて こうせきを とる。つかれが 2 ふえる。']},
} as const;
export type Subregion=keyof typeof SUBREGIONS;
export type SubregionRecord={place:Address;cell:number;time:number;yield:number;visits:number};
export type SubregionAction={type:'subregion-harvest';cell:number;time:number};
export const isSubregion=(biome:Biome):biome is Subregion=>Object.hasOwn(SUBREGIONS,biome);
type Field=ReturnType<typeof landscape>;
export function terrainPatch(field:Field,biome:Biome){
 if(!isSubregion(biome))return [];
 const wet=new Set(field.pond);
 const outer=(cell:number)=>{const {x,y}=grid(cell);return cell>=25&&Math.abs(x-2)+Math.abs(y-2)<=23&&Math.abs(x-2)+Math.abs(y-2)>=14&&field.available(cell)&&x!==2&&y!==2};
 const eligible=field.cells.filter(i=>outer(i)&&(biome==='coast'?neighbors(i).some(n=>wet.has(n)):!neighbors(i).some(n=>wet.has(n))));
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
 return biome==='coast'?(h>=6&&h+1<=10)||(h>=18&&h+1<=22):h>=8&&h+2<=16&&weatherIndexAt(place,time)!==1;
}
export function subregionSite(s:Adventure,field=landscape(townAt(s.location).biome,s.location.x,s.location.y)){
 const biome=townAt(s.location).biome;if(!isSubregion(biome))return null;
 const cells=terrainPatch(field,biome),spec=SUBREGIONS[biome],hunt=dailySurface(s);
 const blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(x=>x.cell):[]);
 // Farther than the ordinary daily cache, rare harvest, delivery and ecology
 // bands; only an unusually distant survey station needs exclusion.
 const survey=routeSurvey(s);
 const exclude=new Set([survey?.cell,s.surfaceTrip?.cell,s.ecologyTrail?.cell,s.travelerTrail?.cell,s.shelterTrail?.cell]);
 const shortest=cells.filter(c=>!blocked.has(c)&&!exclude.has(c)).map(cell=>({cell,distance:surfaceTrailPath(field,12,cell,blocked).length})).filter(c=>c.distance>0).sort((a,b)=>a.distance-b.distance||a.cell-b.cell)[0];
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
