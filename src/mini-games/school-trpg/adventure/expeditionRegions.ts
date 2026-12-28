import {advance,note,type Adventure} from './state';
import {addressKey,dayAt,townAt,type Address} from './world';
import {freightHere} from './trailFreight';
import type {Text,Good} from './content';

export const REGION_IDS=['desert','cave','wetland','volcano'] as const;
export type RegionId=typeof REGION_IDS[number];
export type RegionTrip={kind:RegionId;origin:Address;cell:number;visited:number[];startedAt:number;steps:number;light:number;rested:boolean};
export type RegionHistory=Partial<Record<RegionId,number>>;
export type RegionAction={type:'region-enter';kind:RegionId}|{type:'region-step';from:number;cell:number}|{type:'region-gather'}|{type:'region-rest'}|{type:'region-refill'}|{type:'region-return'}|{type:'region-wait'};
export const REGION_SIDE=7, REGION_ENTRY=45;
const copy=(ja:string,en:string,kana:string):Text=>[ja,en,kana];
export const REGION_DEFS={
 desert:{
  name:copy('陽炎の砂丘','Mirage Dunes','かげろうの さきゅう'),
  guide:copy('砂丘の熱を避け、泉で水を補給して種を採集しよう。','Avoid hot dunes, drink at the spring and gather seeds.','あつい すなを さけ、いずみで みずを のんで たねを とろう。'),
  terrain:['###.g##','##.h.##','#.h.o.#','#..#..#','#h...h#','#.....#','###e###'],
  good:'seed' as Good,
  quantity:3,
 },
 cave:{
  name:copy('月晶の洞窟','Mooncrystal Cavern','げっしょうの どうくつ'),
  guide:copy('灯油で明かりを保ち、足元の結晶と水たまりに注意して鉱石を採集しよう。','Keep the lamp lit with oil, avoid slippery pools and gather ore.','あかりを たもち、すべる みずたまりに きをつけて こうせきを とろう。'),
  terrain:['###g###','#...###','#.##.##','#.p...#','#.##p.#','#.....#','###e###'],
  good:'ore' as Good,
  quantity:3,
 },
 wetland:{
  name:copy('葦影の潮湿原','Reedshadow Tidal Marsh','あしかげの しおしつげん'),
  guide:copy('潮が低い時だけ浅瀬を渡れる。泥道は2時間かかる。湿原の薬草を採集しよう。','Cross the ford at low tide; mud takes two hours. Gather marsh herbs.','しおが ひくと あさせを わたれる。ぬかるみは 2じかん。やくそうを とろう。'),
  terrain:['##.g###','##.w.##','#..#..#','#m.w.m#','#.##..#','#.....#','###e###'],
  good:'herb' as Good,
  quantity:3,
 },
 volcano:{
  name:copy('燼玻の噴気原','Emberglass Fumaroles','じんはの ふんきげん'),
  guide:copy('噴気孔が赤く光る時は熱傷でHPが減る。噴気が止まるまで待ち、冷岩の陰を通って遺物片を探そう。','Glowing vents cost HP. Wait until dormant, find shelter and seek a relic shard.','あかく ひかる ときは HPが へる。おさまるまで まち、いわかげで やすみ いぶつを さがそう。'),
  terrain:['###g###','#..v..#','#.###.#','#v.c.v#','#.###.#','#..v..#','###e###'],
  good:'relic' as Good,
  quantity:1,
 },
} as const;
export const regionCell=(kind:RegionId,cell:number)=>Number.isSafeInteger(cell)&&cell>=0&&cell<49?REGION_DEFS[kind].terrain[Math.floor(cell/7)][cell%7]:'#';
export const adjacent=(a:number,b:number)=>Math.abs(a%7-b%7)+Math.abs(Math.floor(a/7)-Math.floor(b/7))===1;
export const regionVisible=(trip:RegionTrip,cell:number)=>trip.kind!=='cave'||trip.visited.includes(cell)||(trip.light>0&&Math.abs(cell%7-trip.cell%7)+Math.abs(Math.floor(cell/7)-Math.floor(trip.cell/7))<=2);
export const regionLowTide=(time:number)=>time%6<3;
export const regionVentHot=(time:number)=>time%4>=2;
export function regionCanStep(s:Adventure,cell:number){
 const trip=s.regionExpedition;if(!trip||!adjacent(trip.cell,cell))return false;
 const tile=regionCell(trip.kind,cell);
 return tile!=='#'&&!(trip.kind==='cave'&&!trip.light&&!trip.visited.includes(cell))&&!(trip.kind==='wetland'&&tile==='w'&&!regionLowTide(s.time));
}
const entryBiomes={
 desert:['coast','ember'],cave:['grove','alpine'],wetland:['grove','coast'],volcano:['ember','alpine'],
} as const;
export const regionAllowedAt=(s:Adventure,kind:RegionId)=>(entryBiomes[kind] as readonly string[]).includes(townAt(s.location).biome);
export function canDepartRegion(s:Adventure,kind:RegionId){
 return !s.delve&&!s.journey.expedition&&!s.regionExpedition&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&!freightHere(s)&&s.fallenAt===null&&
  regionAllowedAt(s,kind)&&(kind!=='cave'||s.goods.lantern>0);
}
export const regionHarvestReady=(s:Adventure)=>!!s.regionExpedition&&regionCell(s.regionExpedition.kind,s.regionExpedition.cell)==='g'&&
 (s.regionHistory?.[s.regionExpedition.kind]??0)<dayAt(s.time)&&(s.regionExpedition.kind!=='cave'||s.regionExpedition.light>0);
export function applyRegion(s:Adventure,action:RegionAction){
 if(action.type==='region-enter'){
  if(!REGION_IDS.includes(action.kind)||!canDepartRegion(s,action.kind))return false;
  if(action.kind==='cave')s.goods.lantern--;
  s.regionExpedition={kind:action.kind,origin:{...s.location},cell:REGION_ENTRY,visited:[REGION_ENTRY],startedAt:s.time,steps:0,light:action.kind==='cave'?18:0,rested:false};
  advance(s,1);note(s,copy('特別な探検地へ出発した。','Departed on a regional expedition.','とくべつな たんけんちへ しゅっぱつした。'));return true;
 }
 const trip=s.regionExpedition;if(!trip)return false;
 const tile=regionCell(trip.kind,trip.cell);
 switch(action.type){
 case 'region-step':{
  if(action.from!==trip.cell||!regionCanStep(s,action.cell))return false;
  trip.cell=action.cell;trip.steps++;if(!trip.visited.includes(trip.cell))trip.visited.push(trip.cell);
  if(trip.kind==='cave')trip.light=Math.max(0,trip.light-1);
  const next=regionCell(trip.kind,trip.cell);
  if(next==='h'){s.fatigue=Math.min(9,s.fatigue+1);s.frontier.hydration=Math.max(0,s.frontier.hydration-1);}
  if(next==='p')s.focus=Math.max(0,s.focus-1);
  if(next==='m')s.fatigue=Math.min(9,s.fatigue+1);
  if(next==='v'&&regionVentHot(s.time)){
   s.hp=Math.max(0,s.hp-3);s.fatigue=Math.min(9,s.fatigue+1);
   note(s,copy('熱い噴気で体力を3失った。','The hot vent cost 3 HP.','あつい ふんきで HPが 3へった。'),'risk');
  }
  advance(s,next==='m'?2:1);return true;
 }
 case 'region-wait':
  if(trip.kind!=='wetland'&&trip.kind!=='volcano')return false;
  advance(s,1);return true;
 case 'region-gather':{
  if(!regionHarvestReady(s))return false;
  const def=REGION_DEFS[trip.kind];
  s.goods[def.good]+=def.quantity;s.regionHistory??={};s.regionHistory[trip.kind]=dayAt(s.time);
  advance(s,1);note(s,copy('探検地の資源を採集した。','Gathered the expedition resource.','たんけんちの しげんを とった。'),'good');return true;
 }
 case 'region-rest':
  if(trip.rested||!(trip.kind==='desert'&&tile==='o'||trip.kind==='volcano'&&tile==='c'))return false;
  trip.rested=true;advance(s,1);if(trip.kind==='desert')s.frontier.hydration=s.time;s.fatigue=Math.max(0,s.fatigue-2);return true;
 case 'region-refill':
  if(trip.kind!=='cave'||trip.light>8||s.goods.lantern<1)return false;
  s.goods.lantern--;trip.light=18;advance(s,1);return true;
 case 'region-return':
  if(trip.cell!==REGION_ENTRY)return false;
  delete s.regionExpedition;advance(s,1);note(s,copy('探検地から町に戻った。','Returned to town from the expedition.','たんけんちから まちに もどった。'));return true;
 }
}
export function validRegionState(s:Adventure){
 const history=s.regionHistory;
 if(history!==undefined&&(!history||typeof history!=='object'||Array.isArray(history)||Object.entries(history).some(([k,v])=>!REGION_IDS.includes(k as RegionId)||!Number.isSafeInteger(v)||v<1||v>dayAt(s.time))))return false;
 const trip=s.regionExpedition;if(trip===undefined)return true;
 if(!trip||!REGION_IDS.includes(trip.kind)||!trip.origin||!Number.isSafeInteger(trip.origin.x)||!Number.isSafeInteger(trip.origin.y)||typeof trip.origin.world!=='string'||addressKey(trip.origin)!==addressKey(s.location)||!regionAllowedAt(s,trip.kind)||s.delve||s.journey.expedition||s.surfaceTrip||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.shelterTrail||s.fallenAt!==null||
  !Number.isSafeInteger(trip.startedAt)||trip.startedAt<0||trip.startedAt>=s.time||!Number.isSafeInteger(trip.steps)||trip.steps<0||trip.steps>s.time-trip.startedAt-1||
  !Number.isSafeInteger(trip.light)||trip.light<0||trip.light>(trip.kind==='cave'?18:0)||typeof trip.rested!=='boolean'||(trip.kind==='cave'||trip.kind==='wetland')&&trip.rested||
  !Array.isArray(trip.visited)||trip.visited.length>trip.steps+1||new Set(trip.visited).size!==trip.visited.length||trip.visited[0]!==REGION_ENTRY||!trip.visited.includes(trip.cell)||
  trip.visited.some(c=>regionCell(trip.kind,c)==='#'))return false;
 const reached=new Set<number>([REGION_ENTRY]);for(const a of reached)for(const b of trip.visited)if(adjacent(a,b))reached.add(b);
 return reached.size===trip.visited.length;
}
