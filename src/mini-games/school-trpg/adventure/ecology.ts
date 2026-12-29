import {applyHabitat,isHabitatChoice,type HabitatChoice} from './habitatRecovery';
import { type Biome, type Good, type Text, GOODS } from './content';
import { changeStanding } from './factions';
import { fieldSkill } from './frontierState';
import type { FieldSkill } from './frontierContent';
import { grid, landscape, neighbors, worldCell } from './landscape';
import { landmarkCell } from './landmarks';
import { applyTownAction, canActivity } from './life';
import { dailySurface, surfaceEncounterMembers, validTrailCell } from './outdoor';
import { advance, awardExperience, note, type Adventure } from './state';
import { addressKey, dayAt, hash, townAt, type Address } from './world';

type Resource={name:Text;hint:Text;file:number;anchor:number;size:number;activity:'gather'|'forage'|'fish';good:Good;skill:FieldSkill};
export const ECOLOGY = {
 academy:[
  {name:['鐘の野花','Belfry wildflowers','かねの のばな'],hint:['春先の花から少量の種を集められる。','Collect a few seeds from the early flowers.','はなから すこし たねを とれる。'],file:66,anchor:.837,size:70,activity:'forage',good:'seed',skill:'herbalism'},
  {name:['梅の落果','Fallen plums','うめの おちた み'],hint:['地面に落ちた実を拾い、枝は残そう。','Pick up fallen fruit and leave the branches intact.','おちた みだけ ひろおう。'],file:20,anchor:.832,size:108,activity:'forage',good:'grain',skill:'herbalism'}],
 grove:[
  {name:['鈴葉の木苺','Bellleaf berries','すずはの きいちご'],hint:['実った分だけを採り、若い実は残す。','Take ripe berries and leave the unripe ones.','じゅくした みだけ とろう。'],file:19,anchor:.702,size:77,activity:'forage',good:'herb',skill:'herbalism'},
  {name:['雨後のキノコ','Rain mushrooms','あめあがりの きのこ'],hint:['森の足元に現れる素材。根元は傷めない。','Forest materials appear underfoot. Leave their roots undisturbed.','もりの ねもとを のこそう。'],file:73,anchor:.734,size:63,activity:'forage',good:'herb',skill:'herbalism'}],
 coast:[
  {name:['葦辺の魚だまり','Reed-pool fish','あしべの さかな'],hint:['葦の陰の水辺で魚を狙える。','Fish beside the reeds in the sheltered water.','あしの かげで さかなを つる。'],file:75,anchor:.781,size:84,activity:'fish',good:'fish',skill:'wayfinding'},
  {name:['入り江の流木','Driftwood inlet','いりえの りゅうぼく'],hint:['波が残した木材を岸辺で拾える。','Pick up driftwood left on the bank.','なみが のこした きを ひろう。'],file:62,anchor:.758,size:74,activity:'gather',good:'timber',skill:'wayfinding'}],
 alpine:[
  {name:['雪解けの欠片','Snowmelt fragments','ゆきどけの かけら'],hint:['解けた雪から石の欠片が現れた。','Stone fragments emerge from melting snow.','ゆきどけで いしが でてきた。'],file:71,anchor:.797,size:76,activity:'gather',good:'ore',skill:'appraisal'},
  {name:['トウヒの落ち枝','Spruce windfall','とうひの おちえだ'],hint:['雪を落とした枝を拾う。生木は切らない。','Gather fallen branches without cutting living trees.','おちえだを ひろい、きを きらない。'],file:69,anchor:.861,size:105,activity:'gather',good:'timber',skill:'wayfinding'}],
 ember:[
  {name:['冷えた玄武岩','Cooled basalt','ひえた げんぶがん'],hint:['冷えて固まった小片を拾える。','Collect small fragments of cooled rock.','ひえた いしの かけらを ひろう。'],file:70,anchor:.781,size:95,activity:'gather',good:'ore',skill:'appraisal'},
  {name:['谷間のシダ','Valley ferns','たにまの しだ'],hint:['岩陰の湿り気に小さなシダが育つ。','Small ferns grow in the damp shade of the rocks.','いわかげに しだが そだつ。'],file:65,anchor:.797,size:66,activity:'forage',good:'herb',skill:'herbalism'}],
 sky:[
  {name:['雲風の積み石','Cloudwind cairn','くもかぜの つみいし'],hint:['風が運んだ小片を石標の周りで拾う。','Gather windblown fragments near the marker.','かぜが はこんだ かけらを ひろう。'],file:71,anchor:.797,size:76,activity:'gather',good:'ore',skill:'appraisal'},
  {name:['雲辺の柳','Cloudshore willow','くもべの やなぎ'],hint:['細い落ち枝を持ち帰り、木は残す。','Gather slender fallen twigs while leaving the tree intact.','ほそい おちえだを ひろおう。'],file:63,anchor:.829,size:103,activity:'gather',good:'timber',skill:'wayfinding'}],
} satisfies Record<Biome,[Resource,Resource]>;
export type EcologyRecord={place:Address;cell:number;day:number;through:number;variant:0|1;choice:'harvest'|'record';harvested:number;observed:number;amount:number};
export type EcologyTrail={location:Address;cell:number;event:boolean;day:number};
export type EcologyAction={type:'ecology';cell:number;event:boolean;day:number;choice:EcologyRecord['choice']|HabitatChoice;revision?:number};
export const ecologyTrailHere=(s:Adventure)=>s.ecologyTrail&&addressKey(s.ecologyTrail.location)===addressKey(s.location)?s.ecologyTrail:undefined;
export const ecologyRecord=(s:Adventure)=>s.fieldwork.ecology?.[townAt(s.location).biome];
export const ecologyVariant=(location:Address,day:number)=>((hash(addressKey(location)+'/ecology')+day+Math.floor((day-1)/7))%2) as 0|1;
export function dailyEcology(s:Adventure){
 const location=s.location,day=dayAt(s.time),biome=townAt(location).biome;
 if((ecologyRecord(s)?.through??0)>=day)return null;
 const field=landscape(biome,location.x,location.y),variant=ecologyVariant(location,day),resource=ECOLOGY[biome][variant],seed=hash(addressKey(location)+'/ecology/'+day);
 // Always reserve the day's original encounter cells, even after a victory.
 const hunt=dailySurface({...s,surfaceClears:undefined}),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
 const reach=new Set([12]);for(const i of reach)for(const n of neighbors(i))if(field.available(n)&&!blocked.has(n))reach.add(n);
 const waters=new Set(field.pond), trees=new Set(field.trees);
 const eligible=[...reach].flatMap(cell=>{
  const p=grid(cell),distance=Math.abs(p.x-2)+Math.abs(p.y-2);
  if(cell<25||distance<4||distance>10||cell===landmarkCell(s)||cell===hunt?.cell||[worldCell(2,-10),worldCell(14,2),worldCell(2,14),worldCell(-10,2)].includes(cell))return [];
  const wet=neighbors(cell).some(n=>waters.has(n)),wooded=neighbors(cell).some(n=>trees.has(n));
  // Fishing must take place on the bank; other sites prefer habitat edges.
  if(resource.activity==='fish'&&!wet)return [];
  const priority=biome==='coast'&&wet||resource.activity==='forage'&&wooded?0:1;
  return [{cell,priority,tie:hash(seed+'/'+cell)}];
 }).sort((a,b)=>a.priority-b.priority||a.tie-b.tie);
 if(!eligible.length)return null;
 const season=Math.floor((day-1)/7)%4;
 const bonus=1+Number(season===2||resource.activity==='fish'&&season===1)+Number(fieldSkill(s,resource.skill));
 return {location,biome,day,variant,resource,cell:eligible[0].cell,bonus};
}
export function applyEcology(s:Adventure,a:EcologyAction){
 if(s.delve||typeof a.event!=='boolean'||!['harvest','record'].includes(a.choice)&&!isHabitatChoice(a.choice))return false;
 const site=dailyEcology(s);
 if(!site||site.cell!==a.cell||site.day!==a.day)return false;
 const previous=ecologyRecord(s);let amount=0;
 const habitat=isHabitatChoice(a.choice);
 if(habitat){if(a.revision!==s.revision||!applyHabitat(s,a.choice as HabitatChoice))return false;}
 else if(a.choice==='harvest'){
  if(!canActivity(s,site.resource.activity)||!applyTownAction(s,{type:'life',activity:site.resource.activity}))return false;
  // The ordinary gathering action already rolls, advances time, awards XP,
  // and sets the shared gathering cooldown. The location provides its own bonus.
  amount=site.bonus;s.goods[site.resource.good]+=amount;
  note(s,[site.resource.name[0]+'で'+GOODS[site.resource.good].name[0]+'を'+amount+'個追加で集めた。','Collected '+amount+' extra '+GOODS[site.resource.good].name[1]+' at '+site.resource.name[1]+'.'],'good');
 } else {
  advance(s,1);awardExperience(s,2);changeStanding(s,site.biome,1);
  note(s,[site.resource.name[0]+'を観測し、資源を残した。', 'Recorded '+site.resource.name[1]+' and left the resource intact.'],'good');
 }
 (s.fieldwork.ecology??={})[site.biome]={place:{...site.location},cell:site.cell,day:site.day,through:dayAt(s.time),variant:site.variant,choice:a.choice==='harvest'?'harvest':'record',harvested:(previous?.harvested??0)+Number(a.choice==='harvest'),observed:(previous?.observed??0)+Number(a.choice!=='harvest'),amount};
 s.ecologyTrail={location:{...site.location},cell:site.cell,event:a.event,day:site.day};
 return true;
}
export function validEcologyRecord(r:EcologyRecord,biome:Biome,day:number,validAddress:(p:Address)=>boolean){
 return Boolean(r&&validAddress(r.place)&&townAt(r.place).biome===biome&&validTrailCell(r.cell)&&r.cell>=25&&Number.isSafeInteger(r.day)&&r.day>=1&&r.day<=day&&
 Number.isSafeInteger(r.through)&&r.through>=r.day&&r.through<=day&&r.variant===ecologyVariant(r.place,r.day)&&
 (r.choice==='harvest'||r.choice==='record')&&Number.isSafeInteger(r.harvested)&&r.harvested>=0&&Number.isSafeInteger(r.observed)&&r.observed>=0&&
 r.harvested+r.observed>=1&&r.harvested+r.observed<=r.day&&Number.isSafeInteger(r.amount)&&(r.choice==='harvest'?r.harvested>0&&r.amount>=1&&r.amount<=3:r.observed>0&&r.amount===0)&&
 landscape(biome,r.place.x,r.place.y).available(r.cell));
}
