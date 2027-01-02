import {type Text} from './content';
import {advance,note,type Adventure} from './state';
import {ENTRY_CELL,addressKey,floorKey,generateFloor,type Address,type Floor} from './world';
import {ruinLayout} from './ruinSystems';
import {fieldFloor,terrainAt} from './frontierWorld';

export const DUNGEON_SUPPLIES=['tonic','strongTonic','lantern','ration','fieldKit'] as const;
export type DungeonSupplyGood=typeof DUNGEON_SUPPLIES[number];
export const SUPPLY_LIMIT=18, SUPPLY_TIMBER=2, SUPPLY_ORE=1;
export const SUPPLY_NAMES:Record<DungeonSupplyGood,Text>={
 tonic:['回復薬','Tonic','かいふくやく'],strongTonic:['濃い回復薬','Greater tonic','こい かいふくやく'],
 lantern:['灯油','Lamp oil','とうゆ'],ration:['温かな弁当','Hot meal','あたたかな べんとう'],fieldKit:['野営道具','Camp kit','やえいどうぐ'],
};
export type DungeonSupply={cell:number;goods:Record<DungeonSupplyGood,number>};
export type DungeonSupplyAction={type:'dungeon-supply';operation:'build';cell:number;depth:number;revision:number}
 | {type:'dungeon-supply';operation:'store'|'take';cell:number;depth:number;revision:number;good:DungeonSupplyGood;amount:number};
const empty=():DungeonSupply['goods']=>({tonic:0,strongTonic:0,lantern:0,ration:0,fieldKit:0});
export const supplyCount=(cache:DungeonSupply)=>DUNGEON_SUPPLIES.reduce((n,g)=>n+cache.goods[g],0);
function eligible(place:Address,depth:number,cell:number,floor:Floor){
 const layout=ruinLayout(place,depth,floor);
 return Number.isSafeInteger(cell)&&cell!==ENTRY_CELL&&floor.open.has(cell)&&!floor.features[cell]&&cell!==layout.device&&cell!==layout.inscription;
}
export const supplyHere=(s:Adventure)=>s.delve&&!s.delve.surface?s.floors[floorKey(s.location,s.delve.floor)]?.supplyCache:undefined;
export function supplyStatus(s:Adventure){
 const d=s.delve;
 if(!d||d.surface||d.encounter||s.hp<=0||s.fallenAt!==null)return undefined;
 const record=s.floors[floorKey(s.location,d.floor)];
 if(record?.layoutVersion!==2)return undefined;
 const cache=record.supplyCache;
 const floor=generateFloor(s.location,d.floor,2);
 const dry=terrainAt(s,d.cell,d.floor,fieldFloor(s))==='floor';
 const site=eligible(s.location,d.floor,d.cell,floor)&&record.seen.includes(d.cell)&&record.beacon!==d.cell&&!record.waymarks?.some(mark=>mark.cell===d.cell)&&dry;
 return {cache,site,canBuild:!cache&&site&&s.goods.timber>=SUPPLY_TIMBER&&s.goods.ore>=SUPPLY_ORE,atCache:!!cache&&cache.cell===d.cell&&dry};
}
export function applyDungeonSupply(s:Adventure,a:DungeonSupplyAction){
 const d=s.delve,status=supplyStatus(s);
 if(!d||!status||a.revision!==s.revision||d.floor!==a.depth||d.cell!==a.cell)return false;
 if(a.operation==='build'){
   if(!status.canBuild)return false;
   s.goods.timber-=SUPPLY_TIMBER;s.goods.ore-=SUPPLY_ORE;
   s.floors[floorKey(s.location,d.floor)].supplyCache={cell:d.cell,goods:empty()};
   advance(s,1);
   note(s,['補給箱を設置した。ここで携行品を預け、後から回収できる。','A supply cache is installed. Store provisions here and retrieve them on a later visit.','ほきゅうばこを おいた。もちものを あずけ、あとで とりだせる。'],'good');
   return true;
 }
 if((a.operation!=='store'&&a.operation!=='take')||!status.atCache||!status.cache||!DUNGEON_SUPPLIES.includes(a.good)||!Number.isSafeInteger(a.amount)||a.amount<1||a.amount>SUPPLY_LIMIT)return false;
 const cache=status.cache,good=a.good,n=a.amount;
 if(a.operation==='store'){
   if(s.goods[good]<n||supplyCount(cache)+n>SUPPLY_LIMIT)return false;
   s.goods[good]-=n;cache.goods[good]+=n;
 }else{
   if(cache.goods[good]<n||!Number.isSafeInteger(s.goods[good]+n))return false;
   cache.goods[good]-=n;s.goods[good]+=n;
 }
 const names=SUPPLY_NAMES[good],stored=a.operation==='store';
 note(s,[names[0]+' ×'+n+(stored?'を補給箱に預けた。':'を補給箱から回収した。'),(stored?'Stored ':'Retrieved ')+names[1]+' ×'+n+'.',(names[2]??names[0])+' ×'+n+(stored?'を あずけた。':'を とりだした。')],'good');
 return true;
}
export function validDungeonSupplies(s:Adventure,validAddress:(place:Address)=>boolean){
 return Object.entries(s.floors).every(([key,r])=>{
   if(!r||r.supplyCache===undefined)return true;
   const cache=r.supplyCache,split=key.lastIndexOf('/'),town=key.slice(0,split),depth=Number(key.slice(split+1)),place=Object.hasOwn(s.knownTowns,town)?s.knownTowns[town]:undefined;
   if(!cache||typeof cache!=='object'||Array.isArray(cache)||Object.keys(cache).length!==2||r.layoutVersion!==2||
      !place||!validAddress(place)||addressKey(place)!==town||!Number.isSafeInteger(depth)||depth<1||floorKey(place,depth)!==key||depth>(s.deepest?.[town]??0)+1||
      !Array.isArray(r.seen)||!r.seen.includes(cache.cell)||r.beacon===cache.cell||!eligible(place,depth,cache.cell,generateFloor(place,depth,2)))return false;
   const goods=cache.goods;
   return !!goods&&typeof goods==='object'&&!Array.isArray(goods)&&Object.keys(goods).length===DUNGEON_SUPPLIES.length&&
    DUNGEON_SUPPLIES.every(g=>Object.hasOwn(goods,g)&&Number.isSafeInteger(goods[g])&&goods[g]>=0&&goods[g]<=SUPPLY_LIMIT)&&supplyCount(cache)<=SUPPLY_LIMIT;
 });
}
