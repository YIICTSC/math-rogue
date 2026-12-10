import {getConditions,INVENTORY_LIMIT,type IslandState,type Item} from './engine';
import {FLOWER_POTS,GARDEN_GROWTH_DAYS,type GardenSpecies,type GardenShrubId,shrubBloomed,shrubMature} from './flowerGardenData';
import {flowerBloomed} from './flowerGardenActions';
import {ORCHARD_SITES,FRUIT,fruitStage} from './orchardData';
import {FESTIVALS,festivalDate,festivalIsLive,parseFestivalLedger} from './islandFestivalEvents';
import {postOfficeOpen,residentMailbox} from './residentMail';

export function readMailFlag(s:IslandState){
 const mail=residentMailbox(s).flatMap(v=>v.letters);
 return {newReplies:mail.filter(l=>l.status==='unread').length,nextReplyDay:mail.filter(l=>l.status==='pending').reduce<number|null>((min,l)=>min===null?l.replyDay:Math.min(min,l.replyDay),null),postOpen:postOfficeOpen(s)};
}
export function readFestivalDial(s:IslandState){
 const date=festivalDate(s),stamps=parseFestivalLedger(s.festivalJournal)?.stamps??[];
 return {month:date.month,events:FESTIVALS.filter(e=>festivalIsLive(e,date)).map(e=>({event:e,stamped:stamps.includes(e.id)}))};
}
export function readBloomClock(s:IslandState){
 const {day,season}=getConditions(s);
 return {pots:FLOWER_POTS.flatMap<{index:number;shrub?:GardenShrubId;flower?:GardenSpecies;stage:"bloomed"|"water"|"season"|"growing";days:number}>((_,i)=>{
  const shrub=s.flowerGarden?.shrubs?.[i],plant=s.flowerGarden?.plants[i];
  if(shrub)return [{index:i+1,shrub:shrub.species,flower:undefined,stage:shrubBloomed(shrub,day,season)?'bloomed':!shrub.firstWater?'water':shrubMature(shrub,day)?'season':'growing',days:Math.max(0,shrub.firstWater+2-day)}] as const;
  return plant?[{index:i+1,shrub:undefined,flower:plant.species,stage:flowerBloomed(plant,day)?'bloomed':!plant.firstWater?'water':'growing',days:Math.max(0,plant.firstWater+GARDEN_GROWTH_DAYS[plant.species]-day)}] as const:[];
 }),total:FLOWER_POTS.length};
}
export function readFruitGauge(s:IslandState){
 const day=getConditions(s).day;
 return {trees:ORCHARD_SITES.flatMap((_,i)=>{
  const tree=s.orchard?.trees[i];if(!tree)return [];
  const stage=fruitStage(tree,day);
  return [{index:i+1,fruit:tree.fruit,stage,waterToday:stage==='sapling'&&tree.lastWater!==day,days:stage==='growing'?Math.max(0,(tree.harvested?tree.harvested+FRUIT[tree.fruit].wait:tree.lastWater+1)-day):0}];
 }),total:ORCHARD_SITES.length};
}
export function readPocketGauge(s:IslandState,item:Item){
 const count=s.inventory[item];
 return {count,remaining:Math.max(0,INVENTORY_LIMIT-count),limit:INVENTORY_LIMIT};
}
