import {advance,awardExperience,recover,note,type Adventure} from './state';
import {addressKey,dayAt,townAt,type Address} from './world';
import {freightHere} from './trailFreight';
import type {Text,Good} from './content';

export const REGION_IDS=['desert','cave','wetland','volcano','skyreach','glacier','sporegrove'] as const;
export type RegionId=typeof REGION_IDS[number];
export type RegionTrip={kind:RegionId;origin:Address;cell:number;visited:number[];startedAt:number;steps:number;light:number;rested:boolean;secured?:number[];warmth?:number;filter?:number};
export type RegionHistory=Partial<Record<RegionId,number>>;
export type RegionDiscoveries={skyreach?:number[]};
export type RegionAction={type:'region-enter';kind:RegionId}|{type:'region-step';from:number;cell:number}|{type:'region-gather'}|{type:'region-rest'}|{type:'region-refill'}|{type:'region-return'}|{type:'region-wait'}|{type:'region-secure';cell:number}|{type:'region-observe'}|{type:'region-camp'};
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
 skyreach:{
  name:copy('風渡りの雲上稜線','Windcross Cloudridge','かぜわたりの うんじょうりょうせん'),
  guide:copy('雲上の道を巡り、3つの観測地へ。橋は木材1個で架けると近道になる。野営地には弁当を持参しよう。','Explore three viewpoints. Secure a shortcut bridge with 1 timber, and bring meals for camps.','くもの みちに ある 3つの かんそくちへ。もくざい 1こで はしを なおそう。おべんとうを もっていこう。'),
  terrain:['#####g#####','###r..b...#','###.###.#.#','#q..#a..#.#','#..##r#.#.#','#..b..#.n.#','#.###.###.#','#s..#.b...#','###.#.#.###','#...r.....#','#####e#####'],
  good:'thread' as Good,
  quantity:3,
 },
 glacier:{
  name:copy('白霧の氷河','Whiteveil Glacier','しらきりの ひょうが'),
  guide:copy('青い氷は体温を3消費、雪道は1。風除けで一度暖を取り、薪1本で再び暖まれる。氷晶を探そう。','Blue ice costs 3 warmth; snow costs 1. Warm once at a windbreak, then use 1 timber to rewarm. Seek frost crystals.','あおい こおりは たいおん3、ゆきみちは1。かぜよけで いちど あたたまり、まき1こで また あたたまる。こおりの けっしょうを さがそう。'),
  terrain:['####g####','#...i...#','#.###.#.#','#.i.i.i.#','#.###.#.#','#r..i..r#','#.##.##.#','#.......#','####e####'],
  good:'ore' as Good,
  quantity:4,
 },
 sporegrove:{
  name:copy('灯胞の地下森','Lanternspore Underforest','とうほうの ちかもり'),
  guide:copy('光る胞子は集中−2と疲労+1。薬草1個で3回分の防護を作れる。外周には安全な迂回路、泉では一度休息。薬草を探そう。','Glowing spores cost 2 focus and 1 fatigue. Craft three protections with one herb. The rim is safe; rest once at a spring. Gather herbs.','ひかる ほうしは しゅうちゅう−2、つかれ+1。やくそう1こで3かい ふせぐ。そとがわは あんぜん。いずみで いちど やすめる。やくそうを さがそう。'),
  terrain:['####g####','#.......#','#.##f##.#','#...f...#','#.##f##.#','#r..f..r#','#.##f##.#','#.......#','####e####'],
  good:'herb' as Good,
  quantity:5,
 },
} as const;
export const MAX_SPORE_FILTER=3;
export const regionSporeFilterReady=(s:Adventure)=>s.regionExpedition?.kind==='sporegrove'&&s.regionExpedition.filter===0&&regionCell('sporegrove',s.regionExpedition.cell)!=='f'&&s.goods.herb>0;
export const MAX_GLACIER_WARMTH=8;
export const regionGlacierWarmReady=(s:Adventure)=>s.regionExpedition?.kind==='glacier'&&regionCell('glacier',s.regionExpedition.cell)==='r'&&s.regionExpedition.warmth!<MAX_GLACIER_WARMTH&&(!s.regionExpedition.rested||s.goods.timber>0);
export const regionSide=(kind:RegionId)=>REGION_DEFS[kind].terrain.length;
export const regionEntry=(kind:RegionId)=>kind==='skyreach'?115:kind==='glacier'||kind==='sporegrove'?76:REGION_ENTRY;
// The old adjacent(a,b) call style remains valid for the four original seven-cell regions.
export const regionAdjacency=(kind:RegionId,a:number,b:number)=>adjacent(a,b,regionSide(kind));
export const SKY_SITES={
 34:{name:copy('風見の石標','Wind-carved cairn','かぜみの せきひょう'),xp:6},
 38:{name:copy('遠空観測台','Distant-sky observatory','とおぞら かんそくだい'),xp:10},
 63:{name:copy('雲鳥の見晴らし','Cloudbird lookout','くもどりの みはらし'),xp:14},
} as const;
const skySite=(cell:number)=>SKY_SITES[cell as keyof typeof SKY_SITES];
export const regionObserveReady=(s:Adventure)=>s.regionExpedition?.kind==='skyreach'&&Boolean(skySite(s.regionExpedition.cell))&&!s.regionDiscoveries?.skyreach?.includes(s.regionExpedition.cell);
export const regionCampReady=(s:Adventure)=>s.regionExpedition?.kind==='skyreach'&&['r','s'].includes(regionCell('skyreach',s.regionExpedition.cell))&&s.goods.ration>0;
export const regionSecureReady=(s:Adventure,cell:number)=>s.regionExpedition?.kind==='skyreach'&&regionCell('skyreach',cell)==='b'&&regionAdjacency('skyreach',s.regionExpedition.cell,cell)&&!s.regionExpedition.secured?.includes(cell)&&s.goods.timber>0;

export const regionCell=(kind:RegionId,cell:number)=>Number.isSafeInteger(cell)&&cell>=0&&cell<regionSide(kind)**2?REGION_DEFS[kind].terrain[Math.floor(cell/regionSide(kind))][cell%regionSide(kind)]:'#';
export const adjacent=(a:number,b:number,size=7)=>Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size))===1;
export const regionVisible=(trip:RegionTrip,cell:number)=>trip.kind!=='cave'||trip.visited.includes(cell)||(trip.light>0&&Math.abs(cell%7-trip.cell%7)+Math.abs(Math.floor(cell/7)-Math.floor(trip.cell/7))<=2);
export const regionLowTide=(time:number)=>time%6<3;
export const regionVentHot=(time:number)=>time%4>=2;
export function regionCanStep(s:Adventure,cell:number){
 const trip=s.regionExpedition;if(!trip||!regionAdjacency(trip.kind,trip.cell,cell))return false;
 const tile=regionCell(trip.kind,cell);
 return tile!=='#'&&!(trip.kind==='skyreach'&&tile==='b'&&!trip.secured?.includes(cell))&&!(trip.kind==='cave'&&!trip.light&&!trip.visited.includes(cell))&&!(trip.kind==='wetland'&&tile==='w'&&!regionLowTide(s.time));
}
const entryBiomes={
 desert:['coast','ember'],cave:['grove','alpine'],wetland:['grove','coast'],volcano:['ember','alpine'],skyreach:['sky','alpine'],glacier:['alpine','sky'],sporegrove:['grove','academy'],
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
  s.regionExpedition={kind:action.kind,origin:{...s.location},cell:regionEntry(action.kind),visited:[regionEntry(action.kind)],startedAt:s.time,steps:0,light:action.kind==='cave'?18:0,rested:false,...(action.kind==='skyreach'?{secured:[]}: {}),...(action.kind==='glacier'?{warmth:MAX_GLACIER_WARMTH}:{}),...(action.kind==='sporegrove'?{filter:0}:{})};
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
  if(trip.kind==='glacier'&&next!=='r'&&next!=='e'){
   trip.warmth=Math.max(0,trip.warmth!-(next==='i'?3:1));
   if(trip.warmth===0){s.focus=Math.max(0,s.focus-1);s.fatigue=Math.min(9,s.fatigue+1);note(s,copy('冷え切って集中を1失った。','Freezing cold cost 1 focus.','からだが ひえ、しゅうちゅうを1 うしなった。'),'risk');}
  }
  if(trip.kind==='sporegrove'&&next==='f'){
   if(trip.filter!>0){trip.filter!--;note(s,copy('防護フィルターが胞子を遮った。','The filter blocked the spores.','フィルターが ほうしを ふせいだ。'),'good');}
   else{s.focus=Math.max(0,s.focus-2);s.fatigue=Math.min(9,s.fatigue+1);note(s,copy('胞子で集中を2失い、疲労した。','Spores cost 2 focus and caused fatigue.','ほうしで しゅうちゅうを2 うしない、つかれた。'),'risk');}
  }
  advance(s,next==='m'?2:1);return true;
 }
 case 'region-secure':{
  if(!regionSecureReady(s,action.cell))return false;
  s.goods.timber--;trip.secured??=[];trip.secured.push(action.cell);trip.secured.sort((a,b)=>a-b);
  advance(s,1);note(s,copy('仮の板橋を架け、今回の近道を開いた。','Laid a temporary footbridge for this expedition.','かりの はしを かけ、ちかみちが ひらいた。'),'good');return true;
 }
 case 'region-observe':{
  if(!regionObserveReady(s))return false;
  const site=skySite(trip.cell);s.regionDiscoveries??={};s.regionDiscoveries.skyreach??=[];s.regionDiscoveries.skyreach.push(trip.cell);s.regionDiscoveries.skyreach.sort((a,b)=>a-b);
  advance(s,1);awardExperience(s,site.xp);note(s,copy(site.name[0]+'を観測した。', 'Surveyed '+site.name[1]+'.',site.name[2]+'を かんそくした。'),'good');return true;
 }
 case 'region-camp':
  if(!regionCampReady(s))return false;
  s.goods.ration--;s.lastMealAt=s.time;s.frontier.hydration=s.time;advance(s,1);s.fatigue=Math.max(0,s.fatigue-2);recover(s,3,4);
  note(s,copy('持参した弁当で休息した。','Ate a packed meal at camp.','おべんとうで やすんだ。'),'good');return true;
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
  if(trip.kind==='sporegrove'){
   if(trip.rested||tile!=='r')return false;
   trip.rested=true;advance(s,1);recover(s,0,2);s.fatigue=Math.max(0,s.fatigue-2);
   note(s,copy('澄み水の泉で休息した。','Rested at the clearwater spring.','すみみずの いずみで やすんだ。'),'good');return true;
  }
  if(trip.kind==='glacier'){
   if(!regionGlacierWarmReady(s))return false;
   if(trip.rested)s.goods.timber--;
   trip.rested=true;trip.warmth=MAX_GLACIER_WARMTH;
   advance(s,1);s.fatigue=Math.max(0,s.fatigue-1);
   note(s,copy('風除けで体を暖めた。','Warmed up at the windbreak.','かぜよけで からだを あたためた。'),'good');
   return true;
  }
  if(trip.rested||!(trip.kind==='desert'&&tile==='o'||trip.kind==='volcano'&&tile==='c'||trip.kind==='skyreach'&&tile==='s'))return false;
  trip.rested=true;advance(s,1);if(trip.kind==='desert'||trip.kind==='skyreach')s.frontier.hydration=s.time;s.fatigue=Math.max(0,s.fatigue-2);return true;
 case 'region-refill':
  if(trip.kind==='sporegrove'){
   if(!regionSporeFilterReady(s))return false;
   s.goods.herb--;trip.filter=MAX_SPORE_FILTER;advance(s,1);
   note(s,copy('薬草1個で防護フィルターを作った。','Made a protective filter with one herb.','やくそう1こで フィルターを つくった。'),'good');return true;
  }
  if(trip.kind!=='cave'||trip.light>8||s.goods.lantern<1)return false;
  s.goods.lantern--;trip.light=18;advance(s,1);return true;
 case 'region-return':
  if(trip.cell!==regionEntry(trip.kind))return false;
  delete s.regionExpedition;advance(s,1);note(s,copy('探検地から町に戻った。','Returned to town from the expedition.','たんけんちから まちに もどった。'));return true;
 }
}
export function validRegionState(s:Adventure){
 const history=s.regionHistory;
 if(history!==undefined&&(!history||typeof history!=='object'||Array.isArray(history)||Object.entries(history).some(([k,v])=>!REGION_IDS.includes(k as RegionId)||!Number.isSafeInteger(v)||v<1||v>dayAt(s.time))))return false;
 const discoveries=s.regionDiscoveries;
 if(discoveries!==undefined&&(!discoveries||typeof discoveries!=='object'||Array.isArray(discoveries)||Object.keys(discoveries).some(k=>k!=='skyreach')||discoveries.skyreach!==undefined&&(!Array.isArray(discoveries.skyreach)||new Set(discoveries.skyreach).size!==discoveries.skyreach.length||discoveries.skyreach.some(c=>!Number.isSafeInteger(c)||!skySite(c)))))return false;
 const trip=s.regionExpedition;if(trip===undefined)return true;
 if(!trip||!REGION_IDS.includes(trip.kind)||!trip.origin||!Number.isSafeInteger(trip.origin.x)||!Number.isSafeInteger(trip.origin.y)||typeof trip.origin.world!=='string'||addressKey(trip.origin)!==addressKey(s.location)||!regionAllowedAt(s,trip.kind)||s.delve||s.journey.expedition||s.surfaceTrip||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.shelterTrail||s.fallenAt!==null||
  !Number.isSafeInteger(trip.startedAt)||trip.startedAt<0||trip.startedAt>=s.time||!Number.isSafeInteger(trip.steps)||trip.steps<0||trip.steps>s.time-trip.startedAt-1||
  !Number.isSafeInteger(trip.light)||trip.light<0||trip.light>(trip.kind==='cave'?18:0)||typeof trip.rested!=='boolean'||(trip.kind==='cave'||trip.kind==='wetland')&&trip.rested||
  !Array.isArray(trip.visited)||trip.visited.length>trip.steps+1||new Set(trip.visited).size!==trip.visited.length||trip.visited[0]!==regionEntry(trip.kind)||!trip.visited.includes(trip.cell)||
  trip.visited.some(c=>regionCell(trip.kind,c)==='#'))return false;
 if(trip.kind==='skyreach'){
  if(!Array.isArray(trip.secured)||new Set(trip.secured).size!==trip.secured.length||trip.secured.some(c=>regionCell(trip.kind,c)!=='b'||!trip.visited.some(v=>regionAdjacency(trip.kind,v,c)))||trip.visited.some(c=>regionCell(trip.kind,c)==='b'&&!trip.secured!.includes(c)))return false;
 }else if(trip.secured!==undefined)return false;
 if(trip.kind==='glacier'){if(!Number.isSafeInteger(trip.warmth)||trip.warmth!<0||trip.warmth!>MAX_GLACIER_WARMTH||trip.rested&&!trip.visited.some(c=>regionCell(trip.kind,c)==='r'))return false;}else if(trip.warmth!==undefined)return false;
 if(trip.kind==='sporegrove'){if(!Number.isSafeInteger(trip.filter)||trip.filter!<0||trip.filter!>MAX_SPORE_FILTER||trip.rested&&!trip.visited.some(c=>regionCell(trip.kind,c)==='r'))return false;}else if(trip.filter!==undefined)return false;
 const reached=new Set<number>([regionEntry(trip.kind)]);for(const a of reached)for(const b of trip.visited)if(regionAdjacency(trip.kind,a,b))reached.add(b);
 return reached.size===trip.visited.length;
}
