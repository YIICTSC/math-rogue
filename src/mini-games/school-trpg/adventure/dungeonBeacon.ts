import type {Action,Adventure,DungeonRecord} from './state';
import {note} from './state';
import {ENTRY_CELL, addressKey, floorKey, generateFloor, neighbor, type Address, type Floor} from './world';
import {ruinLayout} from './ruinSystems';

// Static base geometry keeps marks valid even when a circuit or excavation changes the active map.
function eligible(place:Address, depth:number, cell:number, floor:Floor) {
  const layout=ruinLayout(place,depth,floor);
  return cell!==ENTRY_CELL&&floor.open.has(cell)&&!floor.features[cell]&&cell!==layout.device&&cell!==layout.inscription;
}
export function beaconCells(place:Address, depth:number, cell:number,version?:2) {
  const base=generateFloor(place,depth,version);
  return [cell,...[0,1,2,3].map(dir=>neighbor(cell,dir))].filter(i=>eligible(place,depth,i,base));
}
export function beaconHere(s:Adventure) {
  const d=s.delve;
  return d&&!d.surface?s.floors[floorKey(s.location,d.floor)]?.beacon:undefined;
}
export function beaconCoverage(s:Adventure) {
  const cell=beaconHere(s);
  return cell===undefined?[]:beaconCells(s.location,s.delve!.floor,cell,s.floors[floorKey(s.location,s.delve!.floor)]?.layoutVersion);
}
export function beaconDiscount(s:Adventure, target:number) {return Number(beaconCoverage(s).includes(target));}
export function beaconSite(s:Adventure) {
  const d=s.delve;
  if(!d||d.surface||d.encounter||beaconHere(s)!==undefined||s.floors[floorKey(s.location,d.floor)]?.supplyCache?.cell===d.cell||s.floors[floorKey(s.location,d.floor)]?.waymarks?.some(mark=>mark.cell===d.cell))return [];
  const cells=beaconCells(s.location,d.floor,d.cell,s.floors[floorKey(s.location,d.floor)]?.layoutVersion);
  return cells.includes(d.cell)&&cells.length>=2&&s.floors[floorKey(s.location,d.floor)]?.seen.includes(d.cell)?cells:[];
}
export function placeBeacon(s:Adventure,action:Extract<Action,{type:'place-dungeon-beacon'}>) {
  if(action.revision!==s.revision||action.cell!==s.delve?.cell||action.depth!==s.delve?.floor||!beaconSite(s).length||s.goods.lantern<1||s.goods.ore<2)return false;
  const d=s.delve!;
  s.goods.lantern--;s.goods.ore-=2;
  s.floors[floorKey(s.location,d.floor)].beacon=d.cell;
  note(s,['探索灯標を据えた。灯りの節約はこの階の周囲の通路だけに続く。','Placed a route lantern. Its light saves lamp oil on nearby passages of this floor.','たんさく とうひょうを おいた。このかいの まわりの みちで あかりを せつやく。'],'good');
  return true;
}
export function validBeacons(s:Adventure,validAddress:(place:Address)=>boolean) {
  return Object.entries(s.floors).every(([key,record]:[string,DungeonRecord])=>{
    if(!record||record.beacon===undefined)return true;
    const split=key.lastIndexOf('/');
    const town=key.slice(0,split),depth=Number(key.slice(split+1));
    const place=Object.hasOwn(s.knownTowns,town)?s.knownTowns[town]:undefined;
    if(!place||!validAddress(place)||addressKey(place)!==town||!Number.isSafeInteger(depth)||depth<1||
      floorKey(place,depth)!==key||depth>(s.deepest?.[town]??0)+1||!Number.isSafeInteger(record.beacon)||
      !Array.isArray(record.seen)||!record.seen.includes(record.beacon))return false;
    const cells=beaconCells(place,depth,record.beacon,record.layoutVersion);
    return cells.includes(record.beacon)&&cells.length>=2;
  });
}
