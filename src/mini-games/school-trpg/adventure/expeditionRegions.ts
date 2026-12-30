import {advance,awardExperience,recover,note,type Adventure} from './state';
import {addressKey,dayAt,hourAt,townAt,weatherIndexAt,residentsAt,residentPresent,type Resident,type Address} from './world';
import {SEASONS,seasonAt} from './journeyContent';
import {freightHere} from './trailFreight';
import {fieldSkill} from './frontierState';
import {activeShopBuyer} from './homeShop';
import type {Text,Good} from './content';

export const REGION_IDS=['desert','cave','wetland','volcano','skyreach','glacier','sporegrove','reef','aqueduct','canopy'] as const;
export type RegionId=typeof REGION_IDS[number];
export type RegionTrip={kind:RegionId;origin:Address;cell:number;visited:number[];startedAt:number;steps:number;light:number;rested:boolean;secured?:number[];warmth?:number;filter?:number;air?:number;followupAt?:number};
export type RegionHistory=Partial<Record<RegionId,number>>;
export type RegionDiscoveries={skyreach?:number[];aqueduct?:number[]};
// One permanent work per expedition type, tied to the exact departure town.
// A marker and a station are alternatives, not successive upgrades.
export type RegionWorkKind='glacier'|'sporegrove';
export type RegionWorkChoice='route'|'station';
export type RegionWorkMethod='expert'|'kit'|'materials';
export type RegionWork={place:Address;cell:number;choice:RegionWorkChoice;method:RegionWorkMethod;installedAt:number;usedAt?:number;certifiedAt?:number;report?:{at:number;residentId:string};followup?:{tripAt:number;surveyAt:number;returnedAt:number;publishedAt?:number}};
export type RegionWorks=Partial<Record<RegionWorkKind,RegionWork>>;
export type RegionWorkAction={type:'region-improve';cell:number;choice:RegionWorkChoice;method:RegionWorkMethod;revision:number}|{type:'region-use-work';cell:number;revision:number}|{type:'region-report';kind:RegionWorkKind;residentId:string;revision:number}|{type:'region-followup-survey';cell:number;revision:number}|{type:'region-followup-publish';kind:RegionWorkKind;residentId:string;revision:number};
export type RegionAction={type:'region-enter';kind:RegionId}|{type:'region-step';from:number;cell:number}|{type:'region-gather'}|{type:'region-rest'}|{type:'region-refill'}|{type:'region-return'}|{type:'region-wait'}|{type:'region-secure';cell:number;method?:'study'|'materials'}|{type:'region-observe'}|{type:'region-camp'}|RegionWorkAction;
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
 reef:{
  name:copy('瑠璃潮の珊瑚礁','Azuretide Reef','るりしおの さんごしょう'),
  guide:copy('息8。深場は息2、満潮の浅瀬は1。干潮の浅瀬・足場で息を回復。採集も息1、帰れる余裕がない道は閉鎖。潮を待って魚を採ろう。','Air 8. Deep water costs 2, high-tide shallows 1; low-tide shallows and platforms refill air. Gathering costs 1. Unsafe routes are blocked; wait for tides and collect fish.','いき8。ふかい みずは2、まんちょうの あさせは1。かんちょうの あさせ・あしばで いきを もどす。さいしゅうも1。もどれない みちは とおれない。さかなを とろう。'),
  terrain:['####g####','#jjdrdjj#','#j##d##j#','#rjdddjr#','#j##d##j#','#jdrrrdj#','#j##d##j#','#jjdjdjj#','####e####'],
  good:'fish' as Good,
  quantity:4,
 },
 aqueduct:{
  name:copy('星脈の大水路','Starvein Aqueduct','せいみゃくの だいすいろ'),
  guide:copy('3地区の石碑を調査。水門は知恵4・集中2か鉱石2で開ける。外縁の階段は2時間。泉と弁当で休み、目標案内を使って遺物を探そう。','Survey three districts. Open sluices with Insight 4 and Focus 2, or two ore. Rim stairs take two hours. Bring meals, drink at springs and follow waypoint routes to relics.','3ちくの せきひを しらべよう。すいもんは ちえ4・しゅうちゅう2、または こうせき2で あける。そとの かいだんは2じかん。いずみと おべんとう、もくひょう あんないを つかおう。'),
  terrain:['#################','#.......g.......#','#..~~~....~~.C..#','#..~~~....~~..r.#','#..~~~..r.~~....#','#...............#','#l~~~~~~k~~~~~~l#','#...............#','#...~~.....~~...#','#.r.~~..B..~~...#','#...~~..r..~~...#','#...............#','#l~~~~~~k~~~~~~l#','#....~~...~~....#','#..A.~~...~~....#','#.......r.......#','########e########'],
  good:'relic' as Good,quantity:2,
 },
 canopy:{
  name:copy('四季風の樹冠原','Seasonwind Canopy','しきかぜの じゅかんげん'),
  guide:copy('季節・時刻・天気で採れるものが変わる。一日一地点を選ぼう。荒天・夜・霜の週は丸木橋が閉じる。外縁階段は常に通れる。泉で潮時を待ち、弁当を持って探索へ。','Season, hour and weather change the harvest. Choose one habitat per day. Rough weather, night and frost close the log crossings; rim stairs are always open. Wait at springs, bring meals and explore.','きせつ・じこく・てんきで とれるものが かわる。1にち1かしょを えらぼう。あれているてんき・よる・しものしゅうは まるきばしが とじる。そとの かいだんは いつも とおれる。いずみで まち、おべんとうを もとう。'),
  terrain:['###############','#.............#','#.##..##..#r..#','#.#.J..#...##.#','#.............#','#.##.#.r.#.K#.#','#.............#','#l~~~z~~~z~~~l#','#..##.........#','#...#..r###.#.#','#.##......#...#','#....H......#.#','#..##..r.###..#','#....#...#....#','#######e#######'],
  good:'herb' as Good,quantity:4,
 },
} as const;
export const CANOPY_HABITATS={
 170:{name:copy('朝露の薬草地','Dewleaf herb bed','あさつゆの やくそうち')},
 49:{name:copy('花実の低木丘','Blossomfruit thicket','はなみの ていぼくおか')},
 86:{name:copy('清流の魚だまり','Clearbrook fish pool','せいりゅうの さかなだまり')},
} as const;
export const CANOPY_TARGETS=[
 {cell:170,name:CANOPY_HABITATS[170].name},{cell:49,name:CANOPY_HABITATS[49].name},{cell:86,name:CANOPY_HABITATS[86].name},
 {cell:187,name:copy('南の泉','South spring','みなみの いずみ')},{cell:142,name:copy('谷の泉','Ravine spring','たにの いずみ')},
 {cell:82,name:copy('北の泉','North spring','きたの いずみ')},{cell:41,name:copy('高台の泉','Upland spring','たかだいの いずみ')},
 {cell:217,name:copy('町への入口','Town entrance','まちへの いりぐち')},
] as const;
export const canopyRainOrWind=(s:Pick<Adventure,'location'>,time:number)=>weatherIndexAt(s.location,time)===(townAt(s.location).biome==='grove'?2:1);
export const canopyBridgeOpen=(s:Pick<Adventure,'location'>,time:number)=>seasonAt(time)!==SEASONS[3]&&!canopyRainOrWind(s,time)&&hourAt(time)>=6&&hourAt(time)<19;
export const canopyPassable=(cell:number,bridgeOpen:boolean)=>!['#','~'].includes(regionCell('canopy',cell))&&(regionCell('canopy',cell)!=='z'||bridgeOpen);
export const canopyStepHours=(cell:number)=>regionCell('canopy',cell)==='l'?2:1;
export function canopyRoute(from:number,to:number,bridgeOpen:boolean):number[]|null{
 if(!canopyPassable(from,true)||!canopyPassable(to,bridgeOpen))return null;
 const cost=new Map([[from,0]]),parent=new Map<number,number>(),pending=new Set([from]);
 while(pending.size){
  let a=-1;for(const n of pending)if(a<0||cost.get(n)!<cost.get(a)!)a=n;
  pending.delete(a);if(a===to){const route:number[]=[];for(let n=to;n!==from;n=parent.get(n)!)route.unshift(n);return route;}
  for(const b of [a-15,a-1,a+1,a+15])if(adjacent(a,b,15)&&canopyPassable(b,bridgeOpen)){
   const next=cost.get(a)!+canopyStepHours(b);if(next<(cost.get(b)??Infinity)){cost.set(b,next);parent.set(b,a);pending.add(b);}
  }
 }
 return null;
}
const CANOPY_DORMANT:Text=copy('今週は休眠中','Dormant this week','こんしゅうは おやすみ');
const CANOPY_HOURS:Text=copy('採集時間外','Outside gathering hours','さいしゅう じかんがい');
const CANOPY_WEATHER:Text=copy('荒天が収まるまで待つ','Wait for calm weather','てんきが よくなるまで まつ');
export function canopyHarvestPlan(s:Pick<Adventure,'location'>,cell:number,time:number):{good:Good;quantity:number;reason?:Text}|null{
 const tile=regionCell('canopy',cell),season=SEASONS.indexOf(seasonAt(time)),hour=hourAt(time),rough=canopyRainOrWind(s,time);
 if(tile==='H')return {good:'herb',quantity:[4,4,2,0][season]+(season!==3&&rough?1:0),reason:season===3?CANOPY_DORMANT:hour<6||hour>=17?CANOPY_HOURS:undefined};
 if(tile==='J')return {good:(['seed','herb','berry','seed'] as const)[season],quantity:[3,3,5,1][season],reason:hour<9||hour>=18?CANOPY_HOURS:rough&&season!==1?CANOPY_WEATHER:undefined};
 if(tile==='K')return {good:'fish',quantity:[3,5,2,2][season],reason:season===3?(hour<12||hour>=15?CANOPY_HOURS:rough?CANOPY_WEATHER:undefined):hour<6||hour>=18?CANOPY_HOURS:undefined};
 return null;
}
export const canopyNextHarvest=(s:Adventure,cell:number):number|null=>{
 const first=Math.max(s.time,((s.regionHistory?.canopy??0))*24);
 for(let time=first;time<=first+28*24;time++){const plan=canopyHarvestPlan(s,cell,time);if(plan&&plan.quantity>0&&!plan.reason)return time;}
 return null;
};
export const regionCanopyCanWait=(s:Adventure)=>s.regionExpedition?.kind==='canopy'&&['r','e'].includes(regionCell('canopy',s.regionExpedition.cell));
export const regionCanopyCanDrink=(s:Adventure)=>s.regionExpedition?.kind==='canopy'&&regionCell('canopy',s.regionExpedition.cell)==='r'&&s.time-s.frontier.hydration>=3;
export const AQUEDUCT_SITES={
 241:{name:copy('下層の貯水碑','Lower reservoir stele','かそうの ちょすいひ'),xp:6},
 161:{name:copy('中層の星水盤','Middle star basin','ちゅうそうの ほしすいばん'),xp:10},
 47:{name:copy('上層の導水碑','Upper channel stele','じょうそうの どうすいひ'),xp:14},
} as const;
const aqueductSite=(cell:number)=>AQUEDUCT_SITES[cell as keyof typeof AQUEDUCT_SITES];
export const AQUEDUCT_TARGETS=[
 {cell:241,name:AQUEDUCT_SITES[241].name},{cell:229,name:copy('下の水門前','Lower sluice approach','したの すいもんまえ')},
 {cell:161,name:AQUEDUCT_SITES[161].name},{cell:127,name:copy('上の水門前','Upper sluice approach','うえの すいもんまえ')},
 {cell:47,name:AQUEDUCT_SITES[47].name},{cell:25,name:copy('遺物採集地','Relic cache','いぶつ さいしゅうち')},
 {cell:263,name:copy('下層の泉','Lower spring','かそうの いずみ')},{cell:178,name:copy('中層の泉','Middle spring','ちゅうそうの いずみ')},
 {cell:76,name:copy('上層の泉','Upper spring','じょうそうの いずみ')},{cell:155,name:copy('西の泉','West spring','にしの いずみ')},
 {cell:65,name:copy('東の泉','East spring','ひがしの いずみ')},{cell:280,name:copy('町への入口','Town entrance','まちへの いりぐち')},
] as const;
export const aqueductPassable=(cell:number,opened:readonly number[])=>!['#','~'].includes(regionCell('aqueduct',cell))&&(regionCell('aqueduct',cell)!=='k'||opened.includes(cell));
export const aqueductStepHours=(cell:number)=>regionCell('aqueduct',cell)==='l'?2:1;
// Lowest time route through real traversable cells. No hidden movement or state mutation.
export function aqueductRoute(from:number,to:number,opened:readonly number[]):number[]|null{
 if(!aqueductPassable(from,opened)||!aqueductPassable(to,opened))return null;
 const cost=new Map([[from,0]]),parent=new Map<number,number>(),pending=new Set([from]);
 while(pending.size){
  let a=-1;for(const n of pending)if(a<0||cost.get(n)!<cost.get(a)!)a=n;
  pending.delete(a);if(a===to){const route:number[]=[];for(let n=to;n!==from;n=parent.get(n)!)route.unshift(n);return route;}
  for(const b of [a-17,a-1,a+1,a+17])if(adjacent(a,b,17)&&aqueductPassable(b,opened)){
   const next=cost.get(a)!+aqueductStepHours(b);
   if(next<(cost.get(b)??Infinity)){cost.set(b,next);parent.set(b,a);pending.add(b);}
  }
 }
 return null;
}
export const regionAqueductCanOpen=(s:Adventure,cell:number,method:'study'|'materials')=>s.regionExpedition?.kind==='aqueduct'&&regionCell('aqueduct',cell)==='k'&&regionAdjacency('aqueduct',s.regionExpedition.cell,cell)&&!s.regionExpedition.secured?.includes(cell)&&(method==='study'?s.character.stats.insight>=4&&s.focus>=2:s.goods.ore>=2);
export const regionAqueductCanDrink=(s:Adventure)=>s.regionExpedition?.kind==='aqueduct'&&regionCell('aqueduct',s.regionExpedition.cell)==='r'&&s.time-s.frontier.hydration>=3;
export const MAX_REEF_AIR=8;
const reefSurface=(tile:string)=>tile==='r'||tile==='e';
// Return air is calculated at worst-case high tide, irrespective of the tide on arrival.
// Each legal submerged move preserves a route to a permanent surface, even if tide turns.
export const reefAirCost=(tile:string,low:boolean)=>tile==='d'||tile==='g'?2:tile==='j'&&!low?1:0;
let reefReturnCosts:number[]|undefined;
export function reefReturnAir(cell:number):number{
 if(reefReturnCosts)return reefReturnCosts[cell]??Infinity;
 const tiles=REGION_DEFS.reef.terrain.join('');
 const cost=Array.from(tiles,t=>reefSurface(t)?0:Infinity),done=new Set<number>();
 while(done.size<tiles.length){
  let best=-1;for(let i=0;i<tiles.length;i++)if(!done.has(i)&&(best<0||cost[i]<cost[best]))best=i;
  if(best<0||!Number.isFinite(cost[best]))break;
  done.add(best);for(let n=0;n<tiles.length;n++)if(tiles[n]!=='#'&&adjacent(best,n,9))cost[n]=Math.min(cost[n],cost[best]+reefAirCost(tiles[best],false));
 }
 reefReturnCosts=cost;return cost[cell]??Infinity;
}
export const regionReefCanWait=(s:Adventure)=>s.regionExpedition?.kind==='reef'&&reefSurface(regionCell('reef',s.regionExpedition.cell));
export const regionReefAirAfter=(s:Adventure,cell:number)=>{
 const tile=regionCell('reef',cell);return reefSurface(tile)||tile==='j'&&regionLowTide(s.time)?MAX_REEF_AIR:s.regionExpedition!.air!-reefAirCost(tile,regionLowTide(s.time));
};
export const MAX_SPORE_FILTER=3;
export const regionSporeFilterReady=(s:Adventure)=>s.regionExpedition?.kind==='sporegrove'&&s.regionExpedition.filter===0&&regionCell('sporegrove',s.regionExpedition.cell)!=='f'&&s.goods.herb>0;
export const MAX_GLACIER_WARMTH=8;
export const regionGlacierWarmReady=(s:Adventure)=>s.regionExpedition?.kind==='glacier'&&regionCell('glacier',s.regionExpedition.cell)==='r'&&s.regionExpedition.warmth!<MAX_GLACIER_WARMTH&&(!s.regionExpedition.rested||s.goods.timber>0);
export const regionSide=(kind:RegionId)=>REGION_DEFS[kind].terrain.length;
export const regionEntry=(kind:RegionId)=>kind==='canopy'?217:kind==='aqueduct'?280:kind==='skyreach'?115:kind==='glacier'||kind==='sporegrove'||kind==='reef'?76:REGION_ENTRY;
// The old adjacent(a,b) call style remains valid for the four original seven-cell regions.
export const regionAdjacency=(kind:RegionId,a:number,b:number)=>adjacent(a,b,regionSide(kind));
export const SKY_SITES={
 34:{name:copy('風見の石標','Wind-carved cairn','かぜみの せきひょう'),xp:6},
 38:{name:copy('遠空観測台','Distant-sky observatory','とおぞら かんそくだい'),xp:10},
 63:{name:copy('雲鳥の見晴らし','Cloudbird lookout','くもどりの みはらし'),xp:14},
} as const;
const skySite=(cell:number)=>SKY_SITES[cell as keyof typeof SKY_SITES];
export const regionObserveReady=(s:Adventure)=>!!s.regionExpedition&&(s.regionExpedition.kind==='skyreach'&&Boolean(skySite(s.regionExpedition.cell))&&!s.regionDiscoveries?.skyreach?.includes(s.regionExpedition.cell)||s.regionExpedition.kind==='aqueduct'&&Boolean(aqueductSite(s.regionExpedition.cell))&&!s.regionDiscoveries?.aqueduct?.includes(s.regionExpedition.cell));
export const regionCampReady=(s:Adventure)=>!!s.regionExpedition&&(s.regionExpedition.kind==='skyreach'&&['r','s'].includes(regionCell('skyreach',s.regionExpedition.cell))||(s.regionExpedition.kind==='aqueduct'||s.regionExpedition.kind==='canopy')&&regionCell(s.regionExpedition.kind,s.regionExpedition.cell)==='r')&&s.goods.ration>0;
export const regionSecureReady=(s:Adventure,cell:number)=>s.regionExpedition?.kind==='skyreach'&&regionCell('skyreach',cell)==='b'&&regionAdjacency('skyreach',s.regionExpedition.cell,cell)&&!s.regionExpedition.secured?.includes(cell)&&s.goods.timber>0;

export const regionCell=(kind:RegionId,cell:number)=>Number.isSafeInteger(cell)&&cell>=0&&cell<regionSide(kind)**2?REGION_DEFS[kind].terrain[Math.floor(cell/regionSide(kind))][cell%regionSide(kind)]:'#';
export const adjacent=(a:number,b:number,size=7)=>Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size))===1;
export const regionVisible=(trip:RegionTrip,cell:number)=>trip.kind!=='cave'||trip.visited.includes(cell)||(trip.light>0&&Math.abs(cell%7-trip.cell%7)+Math.abs(Math.floor(cell/7)-Math.floor(trip.cell/7))<=2);
export const regionLowTide=(time:number)=>time%6<3;
export const regionVentHot=(time:number)=>time%4>=2;
export function regionCanStep(s:Adventure,cell:number){
 const trip=s.regionExpedition;if(!trip||!regionAdjacency(trip.kind,trip.cell,cell))return false;
 const tile=regionCell(trip.kind,cell);
 if(trip.kind==='canopy')return canopyPassable(cell,canopyBridgeOpen(s,s.time));
 if(trip.kind==='aqueduct')return aqueductPassable(cell,trip.secured??[]);
 if(trip.kind==='reef')return tile!=='#'&&regionReefAirAfter(s,cell)>=reefReturnAir(cell);
 return tile!=='#'&&!(trip.kind==='skyreach'&&tile==='b'&&!trip.secured?.includes(cell))&&!(trip.kind==='cave'&&!trip.light&&!trip.visited.includes(cell))&&!(trip.kind==='wetland'&&tile==='w'&&!regionLowTide(s.time));
}
const entryBiomes={
 desert:['coast','ember'],cave:['grove','alpine'],wetland:['grove','coast'],volcano:['ember','alpine'],skyreach:['sky','alpine'],glacier:['alpine','sky'],sporegrove:['grove','academy'],reef:['coast'],aqueduct:['academy','ember'],canopy:['grove','sky'],
} as const;
export const regionAllowedAt=(s:Adventure,kind:RegionId)=>(entryBiomes[kind] as readonly string[]).includes(townAt(s.location).biome);
export function canDepartRegion(s:Adventure,kind:RegionId){
 return !s.delve&&!s.journey.expedition&&!s.regionExpedition&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&!freightHere(s)&&s.fallenAt===null&&
  regionAllowedAt(s,kind)&&(kind!=='cave'||s.goods.lantern>0);
}
export const regionHarvestReady=(s:Adventure)=>{
 const trip=s.regionExpedition;
 if(!trip||(s.regionHistory?.[trip.kind]??0)>=dayAt(s.time))return false;
 if(trip.kind==='canopy'){const plan=canopyHarvestPlan(s,trip.cell,s.time);return !!plan&&plan.quantity>0&&!plan.reason;}
 return regionCell(trip.kind,trip.cell)==='g'&&(trip.kind!=='cave'||trip.light>0)&&(trip.kind!=='reef'||trip.air!>=1+reefReturnAir(trip.cell));
};
export const supportsRegionWork=(kind:RegionId):kind is RegionWorkKind=>kind==='glacier'||kind==='sporegrove';
export const REGION_WORK_TITLE:Text=['探検地を整備','Expedition works','たんけんちを せいび'];
export const REGION_WORK_COPY:Record<RegionWorkKind,Record<RegionWorkChoice,{title:Text;benefit:Text}>>={
 glacier:{
  route:{title:copy('氷の安全標','Marked ice crossing','こおりの あんぜんじるし'),benefit:copy('この氷だけ体温消費3→1。','Only this ice tile costs 1 warmth instead of 3.','この こおりだけ たいおんを3でなく1つかう。')},
  station:{title:copy('蓄熱の風除け','Insulated windbreak','あつさを たもつ かぜよけ'),benefit:copy('この風除けで1日1回、薪なしで体温を満タンに。','At this windbreak, refill warmth once per day without timber.','この かぜよけで1にち1かい、まきなしで たいおんを まんたんに。')},
 },
 sporegrove:{
  route:{title:copy('胞子よけの足場','Spore-safe walkway','ほうしよけの あしば'),benefit:copy('この胞子地だけ集中・疲労・フィルター消費なし。','Only this spore tile costs no focus, fatigue or filter use.','この ほうしの ばしょだけ しゅうちゅうも つかれも ぼうごも へらない。')},
  station:{title:copy('泉の防護工房','Spring filter station','いずみの ぼうごごや'),benefit:copy('この泉で1日1回、薬草なしで防護3回分を作れる。','At this spring, make three protections once daily without herbs.','この いずみで1にち1かい、やくそうなしで ぼうごを3かいぶん つくれる。')},
 }
};
export function localRegionWork(s:Adventure,kind:RegionId){
 if(!supportsRegionWork(kind))return undefined;
 const r=s.regionWorks?.[kind];return r&&addressKey(r.place)===addressKey(s.location)?r:undefined;
}
export function activeRegionWork(s:Adventure){
 const trip=s.regionExpedition;if(!trip)return undefined;
 const r=localRegionWork(s,trip.kind);
 return r&&trip.startedAt>r.installedAt&&dayAt(trip.startedAt)>dayAt(r.installedAt)?r:undefined;
}
// The town adopts a tested installation only after a safe return from a
// subsequent expedition. The resulting supply policy is local, persistent
// and never changes the selling price.
export const regionWorkMarketGood=(choice:RegionWorkChoice):Good=>choice==='route'?'fieldKit':'ration';
export function regionWorkMarketPlans(s:Adventure){
 if(s.regionExpedition||s.delve||s.surfaceTrip||s.journey.expedition||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.riverTrail||s.shelterTrail||s.outpostVisit||s.fallenAt!==null||s.hp<=0)return [];
 return (['glacier','sporegrove'] as const).flatMap(kind=>{
  const r=localRegionWork(s,kind);return r?.certifiedAt!==undefined?[{kind,good:regionWorkMarketGood(r.choice),choice:r.choice}]:[];
 });
}
// The resident report is a single local conversation and permanent record,
 // not a second market policy, trust point, or item reward.
export function regionWorkReportTargets(kind:RegionWorkKind,work:RegionWork):Resident[]{
 const fieldRole=work.choice==='route'?'keeper':'smith';
 return residentsAt(work.place).filter(r=>r.role===fieldRole||r.role==='reader');
}
export function regionWorkReportCanSend(s:Adventure,kind:RegionWorkKind,residentId:string){
 const work=localRegionWork(s,kind);
 if(!work||work.report||!regionWorkMarketPlans(s).some(p=>p.kind===kind)||s.companionTrip||activeShopBuyer(s,s.time)?.buyer.id===residentId)return false;
 const resident=regionWorkReportTargets(kind,work).find(r=>r.id===residentId);
 return !!resident&&residentPresent(resident,s.time);
}
export function regionWorkReportLines(kind:RegionWorkKind,work:RegionWork,resident:Resident):readonly Text[]{
 const first=kind==='glacier'?copy('氷河で実際に試し、安全に帰ったんだね。','You tested it at the glacier and returned safely.','ひょうがで ためし、ぶじに かえったんだね。'):copy('灯胞の地下林で実際に試し、安全に帰ったんだね。','You tested it in the sporegrove and returned safely.','とうほうの ちかりんで ためし、ぶじに かえったんだね。');
 const detail=REGION_WORK_COPY[kind][work.choice].benefit;
 const next=resident.role==='reader'?copy('記録に残しておこう。次の探検では、まだ調べていない地形や資源にも目を向けてみて。','I will record it. On the next expedition, look for terrain and resources you have not surveyed yet.','きろくに のこそう。つぎは まだ しらべていない ちけいや しげんにも めを むけてね。'):
 work.choice==='route'?copy('通る人に目印を伝えるね。次も道標を目安に、危険な区間の帰り道を考えて。','I will tell other travelers about the marker. Next time, plan your return through the hazardous stretch using it.','とおる ひとに めじるしを つたえるね。つぎも みちしるべを めやすに かえりみちを かんがえて。'):
 copy('補給所の使い方を町で伝えるね。次は補給が必要になる場所を見極めてから出発しよう。','I will explain how to use the station in town. Next time, plan where you will need to resupply before leaving.','ほきゅうじょの つかいかたを まちで つたえるよ。つぎは どこで ほきゅうが いるか かんがえて しゅっぱつしよう。');
 return [first,detail,next];
}
function applyRegionReport(s:Adventure,a:Extract<RegionWorkAction,{type:'region-report'}>){
 if(a.revision!==s.revision||!supportsRegionWork(a.kind)||!regionWorkReportCanSend(s,a.kind,a.residentId))return false;
 const work=localRegionWork(s,a.kind)!;
 const resident=regionWorkReportTargets(a.kind,work).find(r=>r.id===a.residentId)!;
 work.report={at:s.time,residentId:resident.id};
 advance(s,1);
 note(s,copy(resident.name[0]+'に探検地の成果を報告した。','Reported the expedition work to '+resident.name[1]+'.', (resident.name[2]??resident.name[0])+'に たんけんちの せいかを ほうこくした。'),'story');
 return true;
}
// The original recipient chooses a follow-through, not an additional item reward.
export function regionFollowupTarget(kind:RegionWorkKind,work:RegionWork){
 const resident=regionWorkReportTargets(kind,work).find(r=>r.id===work.report?.residentId);
 return resident?.role==='reader'?REGION_DEFS[kind].terrain.join('').indexOf('g'):work.cell;
}
export function regionFollowupCopy(kind:RegionWorkKind,work:RegionWork):Text{
 return regionFollowupTarget(kind,work)===work.cell
  ?copy('現場の安全点検・帰路案内','Safety inspection & return guide','げんばの あんぜんてんけん・かえりみち あんない')
  :copy('採集地の実地調査・資源案内','Resource survey & gathering guide','さいしゅうちの ちょうさ・しげん あんない');
}
export function regionFollowupStatus(work:RegionWork){
 return work.followup?.publishedAt!==undefined?'published':work.followup?'returned':'pending';
}
export function regionFollowupCanSurvey(s:Adventure){
 const trip=s.regionExpedition,work=activeRegionWork(s);
 return !!trip&&supportsRegionWork(trip.kind)&&!!work?.report&&!work.followup&&trip.followupAt===undefined&&
  trip.startedAt>work.report.at&&dayAt(trip.startedAt)>dayAt(work.report.at)&&s.hp>0&&s.fallenAt===null&&trip.cell===regionFollowupTarget(trip.kind,work);
}
export function regionFollowupCanPublish(s:Adventure,kind:RegionWorkKind,residentId:string){
 const work=localRegionWork(s,kind),target=work&&regionWorkReportTargets(kind,work).find(r=>r.id===residentId);
 return !!work?.followup&&work.followup.publishedAt===undefined&&work.report?.residentId===residentId&&!!target&&
  regionWorkMarketPlans(s).some(p=>p.kind===kind)&&!s.companionTrip&&activeShopBuyer(s,s.time)?.buyer.id!==residentId&&residentPresent(target,s.time);
}
export function regionFollowupLines(kind:RegionWorkKind,work:RegionWork):readonly Text[]{
 const place=kind==='glacier'?copy('氷河の冷え込みまで確かめて戻ってきたね。','You checked the glacier conditions and came back.','ひょうがの ひえこみまで たしかめて かえったね。'):copy('地下林の胞子の様子まで確かめて戻ってきたね。','You checked the underforest spores and came back.','ちかりんの ほうしの ようすまで たしかめて かえったね。');
 const mission=regionFollowupTarget(kind,work)===work.cell;
 return [place,mission?copy('整備地点への道と帰り道を町の案内に載せよう。','I will add directions to the installation and entrance to the town guide.','せいびちてんと かえりみちを まちの あんないに のせよう。'):copy('採集地への道を調査記録に加えよう。','I will add directions to the gathering site to our records.','さいしゅうちへの みちを きろくに くわえよう。'),
 mission?copy('次から地図に安全を優先した道筋が出るよ。案内を見て自分で歩こう。','Future maps show a lower-hazard route. Follow it on foot.','つぎから ちずに あんぜんを ゆうせんした みちが でるよ。じぶんで あるこう。'):copy('次から採集地への最短の道筋が出るよ。危険な地形には気をつけて。','Future maps show a shortest route to the gathering site. Watch for hazards.','つぎから さいしゅうちへの みじかい みちが でるよ。あぶない ちけいに きをつけて。')];
}
export function regionFollowupGuide(s:Adventure,returning=false):number[]{
 const trip=s.regionExpedition,work=activeRegionWork(s);
 if(!trip||!supportsRegionWork(trip.kind)||!work?.followup||work.followup.publishedAt===undefined)return [];
 const kind=trip.kind,field=regionFollowupTarget(kind,work)===work.cell;
 const goal=returning?regionEntry(kind):regionFollowupTarget(kind,work);
 const distances=new Map<number,number>([[trip.cell,0]]),prev=new Map<number,number>(),pending=new Set<number>([trip.cell]);
 while(pending.size){
  const at=[...pending].sort((a,b)=>distances.get(a)!-distances.get(b)!||a-b)[0];pending.delete(at);
  if(at===goal){const path:number[]=[];for(let i=goal;i!==trip.cell;i=prev.get(i)!)path.unshift(i);return path;}
  for(const next of [at-regionSide(kind),at+1,at+regionSide(kind),at-1]){
   if(!regionAdjacency(kind,at,next)||regionCell(kind,next)==='#')continue;
   const hazard=next!==work.cell||work.choice!=='route'?['i','f'].includes(regionCell(kind,next)):false;
   const cost=distances.get(at)!+1+(field&&hazard?4:0);
   if(cost<(distances.get(next)??Infinity)){distances.set(next,cost);prev.set(next,at);pending.add(next);}
  }
 }
 return [];
}
export function regionWorkMarketSaving(s:Adventure,good:Good,buy:number,sell:number){
 return regionWorkMarketPlans(s).some(plan=>plan.good===good)?Math.max(0,Math.min(1,buy-sell-1,buy-2)):0;
}
export function regionWorkChoiceAt(kind:RegionWorkKind,cell:number):RegionWorkChoice|null{
 const tile=regionCell(kind,cell);
 return tile==='r'?'station':tile===(kind==='glacier'?'i':'f')?'route':null;
}
export function regionWorkExpert(s:Adventure,kind:RegionWorkKind,choice:RegionWorkChoice){
 const has=(role:string)=>s.followers.some(id=>s.friends[id]?.resident.role===role);
 return choice==='route'?(s.character.calling==='scout'||fieldSkill(s,'wayfinding')||has('keeper')||
  kind==='sporegrove'&&(s.character.calling==='naturalist'||fieldSkill(s,'herbalism')||has('grower'))):
  s.character.calling==='artisan'||fieldSkill(s,'salvage')||has('smith');
}
export function regionWorkCost(kind:RegionWorkKind,choice:RegionWorkChoice,method:RegionWorkMethod):Partial<Record<Good,number>>|null{
 if(choice==='route'&&(method==='expert'||method==='kit'))return {thread:1,...(method==='kit'?{fieldKit:1}:{})};
 if(choice==='station'&&(method==='expert'||method==='materials')){
  const amount=method==='expert'?1:2;
  return kind==='glacier'?{timber:2,thread:amount}:{timber:2,herb:amount};
 }
 return null;
}
export function regionWorkCanBuild(s:Adventure,choice:RegionWorkChoice,method:RegionWorkMethod){
 const trip=s.regionExpedition;
 if(!trip||!supportsRegionWork(trip.kind)||s.hp<=0||s.fallenAt!==null||s.regionWorks?.[trip.kind]||regionWorkChoiceAt(trip.kind,trip.cell)!==choice)return false;
 const cost=regionWorkCost(trip.kind,choice,method);
 return !!cost&&(method!=='expert'||regionWorkExpert(s,trip.kind,choice))&&Object.entries(cost).every(([good,n])=>s.goods[good as Good]>=n);
}
export function regionWorkCanUse(s:Adventure){
 const trip=s.regionExpedition,r=activeRegionWork(s);
 return !!trip&&!!r&&r.choice==='station'&&r.cell===trip.cell&&s.hp>0&&s.fallenAt===null&&
  (r.usedAt===undefined||dayAt(s.time)>dayAt(r.usedAt))&&
  (trip.kind==='glacier'?trip.warmth!<MAX_GLACIER_WARMTH:trip.kind==='sporegrove'&&trip.filter===0);
}
function applyRegionWork(s:Adventure,a:Extract<RegionWorkAction,{type:'region-improve'|'region-use-work'}>){
 const trip=s.regionExpedition;
 if(!trip||!supportsRegionWork(trip.kind)||!Object.hasOwn(s.knownTowns,addressKey(s.location))||a.revision!==s.revision||a.cell!==trip.cell)return false;
 if(a.type==='region-improve'){
  if(!regionWorkCanBuild(s,a.choice,a.method))return false;
  const cost=regionWorkCost(trip.kind,a.choice,a.method)!;
  for(const [good,n] of Object.entries(cost))s.goods[good as Good]-=n;
  (s.regionWorks??={})[trip.kind]={place:{...trip.origin},cell:trip.cell,choice:a.choice,method:a.method,installedAt:s.time};
  advance(s,2);note(s,copy('整備を終えた。翌日以降に同じ町から再探検すると使える。','Work completed. Available on a new expedition from the same town on a later day.','せいびを おえた。あすから おなじ まちで しゅっぱつすると つかえる。'),'good');return true;
 }
 if(!regionWorkCanUse(s))return false;
 const r=activeRegionWork(s)!;r.usedAt=s.time;
 if(trip.kind==='glacier')trip.warmth=MAX_GLACIER_WARMTH;else trip.filter=MAX_SPORE_FILTER;
 advance(s,1);note(s,copy('以前の整備が役立った。今日の補給を使った。','Your earlier work helped. Used today’s supply.','まえの せいびが やくだった。きょうの ほきゅうを つかった。'),'good');return true;
}
export function validRegionWorks(s:Adventure){
 const value=s.regionWorks;
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 return Object.entries(value).every(([k,r])=>{
  if(k!=='glacier'&&k!=='sporegrove'||!r||!r.place||typeof r.place.world!=='string'||!Number.isSafeInteger(r.place.x)||!Number.isSafeInteger(r.place.y)||
   !Object.hasOwn(s.knownTowns,addressKey(r.place))||!regionAllowedAt({...s,location:r.place},k)||
   !Object.keys(r).every(key=>['place','cell','choice','method','installedAt','usedAt','certifiedAt','report','followup'].includes(key))||
   (r.choice!=='route'&&r.choice!=='station')||regionWorkChoiceAt(k,r.cell)!==r.choice||!regionWorkCost(k,r.choice,r.method)||
   !Number.isSafeInteger(r.installedAt)||r.installedAt<0||r.installedAt>=s.time)return false;
  if(r.certifiedAt!==undefined&&(!Number.isSafeInteger(r.certifiedAt)||r.certifiedAt>=s.time||dayAt(r.certifiedAt)<=dayAt(r.installedAt)||r.choice==='station'&&r.usedAt===undefined))return false;
  if(r.report!==undefined){
   if(!r.report||typeof r.report!=='object'||Array.isArray(r.report)||!Object.keys(r.report).every(key=>key==='at'||key==='residentId')||r.certifiedAt===undefined||!Number.isSafeInteger(r.report.at)||r.report.at<=r.certifiedAt||r.report.at>=s.time)return false;
   const recipient=regionWorkReportTargets(k,r).find(resident=>resident.id===r.report!.residentId);
   if(!recipient||!residentPresent(recipient,r.report.at))return false;
  }
  if(r.followup!==undefined){
   const f=r.followup;
   if(!r.report||!f||typeof f!=='object'||Array.isArray(f)||!Object.keys(f).every(key=>['tripAt','surveyAt','returnedAt','publishedAt'].includes(key))||
    ![f.tripAt,f.surveyAt,f.returnedAt].every(Number.isSafeInteger)||dayAt(f.tripAt)<=dayAt(r.report.at)||f.tripAt>=f.surveyAt||f.surveyAt>=f.returnedAt||f.returnedAt>=s.time||
    f.publishedAt!==undefined&&(!Number.isSafeInteger(f.publishedAt)||f.publishedAt<=f.returnedAt||f.publishedAt>=s.time||!residentPresent(regionWorkReportTargets(k,r).find(x=>x.id===r.report!.residentId)!,f.publishedAt)))return false;
  }
  return r.usedAt===undefined||r.choice==='station'&&Number.isSafeInteger(r.usedAt)&&r.usedAt<s.time&&dayAt(r.usedAt)>dayAt(r.installedAt);
 });
}
export function applyRegion(s:Adventure,action:RegionAction){
 if(action.type==='region-report')return applyRegionReport(s,action);
 if(action.type==='region-followup-survey'){
  if(action.revision!==s.revision||action.cell!==s.regionExpedition?.cell||!regionFollowupCanSurvey(s))return false;
  s.regionExpedition!.followupAt=s.time;advance(s,1);note(s,copy('実地調査を記録した。町に持ち帰ろう。','Survey recorded. Bring it back to town.','ちょうさを きろくした。まちに もちかえろう。'),'good');return true;
 }
 if(action.type==='region-followup-publish'){
  if(!supportsRegionWork(action.kind)||action.revision!==s.revision||!regionFollowupCanPublish(s,action.kind,action.residentId))return false;
  localRegionWork(s,action.kind)!.followup!.publishedAt=s.time;advance(s,1);note(s,copy('町に調査案内が完成した。次の探検から使える。','The town guide is complete. Use it on later trips.','まちの ちょうさあんないが できた。つぎから つかえる。'),'story');return true;
 }
 if(action.type==='region-improve'||action.type==='region-use-work')return applyRegionWork(s,action);
 if(action.type==='region-enter'){
  if(!REGION_IDS.includes(action.kind)||!canDepartRegion(s,action.kind))return false;
  if(action.kind==='cave')s.goods.lantern--;
  s.regionExpedition={kind:action.kind,origin:{...s.location},cell:regionEntry(action.kind),visited:[regionEntry(action.kind)],startedAt:s.time,steps:0,light:action.kind==='cave'?18:0,rested:false,...(action.kind==='skyreach'||action.kind==='aqueduct'?{secured:[]}: {}),...(action.kind==='glacier'?{warmth:MAX_GLACIER_WARMTH}:{}),...(action.kind==='sporegrove'?{filter:0}:{}),...(action.kind==='reef'?{air:MAX_REEF_AIR}:{})};
  advance(s,1);note(s,copy('特別な探検地へ出発した。','Departed on a regional expedition.','とくべつな たんけんちへ しゅっぱつした。'));return true;
 }
 const trip=s.regionExpedition;if(!trip)return false;
 const tile=regionCell(trip.kind,trip.cell);
 switch(action.type){
 case 'region-step':{
  if(action.from!==trip.cell||!regionCanStep(s,action.cell))return false;
  trip.cell=action.cell;trip.steps++;if(!trip.visited.includes(trip.cell))trip.visited.push(trip.cell);
  if(trip.kind==='cave')trip.light=Math.max(0,trip.light-1);
  const next=regionCell(trip.kind,trip.cell),work=activeRegionWork(s);
  const protectedTile=work?.choice==='route'&&work.cell===trip.cell;
  if(trip.kind==='reef')trip.air=regionReefAirAfter(s,trip.cell);
  if(next==='h'){s.fatigue=Math.min(9,s.fatigue+1);s.frontier.hydration=Math.max(0,s.frontier.hydration-1);}
  if(next==='p')s.focus=Math.max(0,s.focus-1);
  if(next==='m')s.fatigue=Math.min(9,s.fatigue+1);
  if(next==='v'&&regionVentHot(s.time)){
   s.hp=Math.max(0,s.hp-3);s.fatigue=Math.min(9,s.fatigue+1);
   note(s,copy('熱い噴気で体力を3失った。','The hot vent cost 3 HP.','あつい ふんきで HPが 3へった。'),'risk');
  }
  if(trip.kind==='glacier'&&next!=='r'&&next!=='e'){
   trip.warmth=Math.max(0,trip.warmth!-(next==='i'&&!protectedTile?3:1));
   if(trip.warmth===0){s.focus=Math.max(0,s.focus-1);s.fatigue=Math.min(9,s.fatigue+1);note(s,copy('冷え切って集中を1失った。','Freezing cold cost 1 focus.','からだが ひえ、しゅうちゅうを1 うしなった。'),'risk');}
  }
  if(trip.kind==='sporegrove'&&next==='f'&&!protectedTile){
   if(trip.filter!>0){trip.filter!--;note(s,copy('防護フィルターが胞子を遮った。','The filter blocked the spores.','フィルターが ほうしを ふせいだ。'),'good');}
   else{s.focus=Math.max(0,s.focus-2);s.fatigue=Math.min(9,s.fatigue+1);note(s,copy('胞子で集中を2失い、疲労した。','Spores cost 2 focus and caused fatigue.','ほうしで しゅうちゅうを2 うしない、つかれた。'),'risk');}
  }
  if((trip.kind==='aqueduct'||trip.kind==='canopy')&&next==='l')s.fatigue=Math.min(9,s.fatigue+1);
  advance(s,next==='m'||(trip.kind==='aqueduct'||trip.kind==='canopy')&&next==='l'?2:1);return true;
 }
 case 'region-secure':{
  if(trip.kind==='aqueduct'){
   const method=action.method;
   if((method!=='study'&&method!=='materials')||!regionAqueductCanOpen(s,action.cell,method))return false;
   if(method==='study')s.focus-=2;else s.goods.ore-=2;
   trip.secured!.push(action.cell);trip.secured!.sort((a,b)=>a-b);advance(s,method==='study'?1:2);
   note(s,copy(method==='study'?'水門の刻字を読み、導水路を開けた。':'鉱石で歯車を直し、水門を開けた。',method==='study'?'Read the sluice inscription and opened the channel.':'Repaired the sluice gears with ore.',method==='study'?'すいもんの もじを よみ、みちを あけた。':'こうせきで はぐるまを なおし、すいもんを あけた。'),'good');return true;
  }
  if(!regionSecureReady(s,action.cell))return false;
  s.goods.timber--;trip.secured??=[];trip.secured.push(action.cell);trip.secured.sort((a,b)=>a-b);
  advance(s,1);note(s,copy('仮の板橋を架け、今回の近道を開いた。','Laid a temporary footbridge for this expedition.','かりの はしを かけ、ちかみちが ひらいた。'),'good');return true;
 }
 case 'region-observe':{
  if(!regionObserveReady(s))return false;
  const kind=trip.kind==='aqueduct'?'aqueduct':'skyreach';
  const site=kind==='aqueduct'?aqueductSite(trip.cell):skySite(trip.cell);
  s.regionDiscoveries??={};s.regionDiscoveries[kind]??=[];s.regionDiscoveries[kind]!.push(trip.cell);s.regionDiscoveries[kind]!.sort((a,b)=>a-b);
  advance(s,1);awardExperience(s,site.xp);note(s,copy(site.name[0]+'を観測した。', 'Surveyed '+site.name[1]+'.',site.name[2]+'を かんそくした。'),'good');return true;
 }
 case 'region-camp':
  if(!regionCampReady(s))return false;
  s.goods.ration--;s.lastMealAt=s.time;s.frontier.hydration=s.time;advance(s,1);s.fatigue=Math.max(0,s.fatigue-2);recover(s,3,4);
  note(s,copy('持参した弁当で休息した。','Ate a packed meal at camp.','おべんとうで やすんだ。'),'good');return true;
 case 'region-wait':
  if(trip.kind!=='wetland'&&trip.kind!=='volcano'&&!regionReefCanWait(s)&&!regionCanopyCanWait(s))return false;
  advance(s,1);return true;
 case 'region-gather':{
  if(!regionHarvestReady(s))return false;
  const def=trip.kind==='canopy'?canopyHarvestPlan(s,trip.cell,s.time)!:REGION_DEFS[trip.kind];
  if(trip.kind==='reef')trip.air!--;
  s.goods[def.good]+=def.quantity;s.regionHistory??={};s.regionHistory[trip.kind]=dayAt(s.time);
  advance(s,1);note(s,copy('探検地の資源を採集した。','Gathered the expedition resource.','たんけんちの しげんを とった。'),'good');return true;
 }
 case 'region-rest':
  if(trip.kind==='canopy'){
   if(!regionCanopyCanDrink(s))return false;
   advance(s,1);s.frontier.hydration=s.time;note(s,copy('森林の泉で水を補給した。','Drank from the forest spring.','もりの いずみで みずを のんだ。'),'good');return true;
  }
  if(trip.kind==='aqueduct'){
   if(!regionAqueductCanDrink(s))return false;
   advance(s,1);s.frontier.hydration=s.time;note(s,copy('水路の清らかな泉で水を補給した。','Drank from the aqueduct spring.','すいろの いずみで みずを のんだ。'),'good');return true;
  }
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
 case 'region-return': {
  if(trip.cell!==regionEntry(trip.kind))return false;
  const work=activeRegionWork(s);
  if(work&&work.certifiedAt===undefined&&s.hp>0&&s.fallenAt===null&&
    (work.choice==='route'?trip.visited.includes(work.cell):work.usedAt!==undefined&&work.usedAt>trip.startedAt)){
   work.certifiedAt=s.time;
   note(s,work.choice==='route'?
    copy('町の商人が安全な道の確認を喜び、野営道具の仕入れを改善した。','Town merchants welcomed the verified route and improved camp-kit supply.','まちの しょうにんが あんぜんを よろこび、やえいどうぐの しいれを かえた。'):
    copy('町の商人が補給拠点の確認を喜び、旅人の弁当を用意しやすくした。','Town merchants welcomed the verified station and improved meal supply.','まちの しょうにんが ほきゅうを よろこび、べんとうを よういしやすくした。'),'good');
  }

  if(work?.report&&!work.followup&&trip.followupAt!==undefined&&s.hp>0&&s.fallenAt===null){
   work.followup={tripAt:trip.startedAt,surveyAt:trip.followupAt,returnedAt:s.time};
  }
  delete s.regionExpedition;advance(s,1);note(s,copy('探検地から町に戻った。','Returned to town from the expedition.','たんけんちから まちに もどった。'));return true;
 }
 }
}
export function validRegionState(s:Adventure){
 if(!validRegionWorks(s))return false;
 const history=s.regionHistory;
 if(history!==undefined&&(!history||typeof history!=='object'||Array.isArray(history)||Object.entries(history).some(([k,v])=>!REGION_IDS.includes(k as RegionId)||!Number.isSafeInteger(v)||v<1||v>dayAt(s.time))))return false;
 const discoveries=s.regionDiscoveries;
 if(discoveries!==undefined&&(!discoveries||typeof discoveries!=='object'||Array.isArray(discoveries)||Object.keys(discoveries).some(k=>k!=='skyreach'&&k!=='aqueduct')||discoveries.skyreach!==undefined&&(!Array.isArray(discoveries.skyreach)||new Set(discoveries.skyreach).size!==discoveries.skyreach.length||discoveries.skyreach.some(c=>!Number.isSafeInteger(c)||!skySite(c)))||discoveries.aqueduct!==undefined&&(!Array.isArray(discoveries.aqueduct)||new Set(discoveries.aqueduct).size!==discoveries.aqueduct.length||discoveries.aqueduct.some(c=>!Number.isSafeInteger(c)||!aqueductSite(c)))))return false;
 const trip=s.regionExpedition;if(trip===undefined)return true;
 if(!trip||!REGION_IDS.includes(trip.kind)||!trip.origin||!Number.isSafeInteger(trip.origin.x)||!Number.isSafeInteger(trip.origin.y)||typeof trip.origin.world!=='string'||addressKey(trip.origin)!==addressKey(s.location)||!regionAllowedAt(s,trip.kind)||s.delve||s.journey.expedition||s.surfaceTrip||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.shelterTrail||s.fallenAt!==null||
  !Number.isSafeInteger(trip.startedAt)||trip.startedAt<0||trip.startedAt>=s.time||!Number.isSafeInteger(trip.steps)||trip.steps<0||trip.steps>s.time-trip.startedAt-1||
  !Number.isSafeInteger(trip.light)||trip.light<0||trip.light>(trip.kind==='cave'?18:0)||typeof trip.rested!=='boolean'||(trip.kind==='cave'||trip.kind==='wetland')&&trip.rested||
  !Array.isArray(trip.visited)||trip.visited.length>trip.steps+1||new Set(trip.visited).size!==trip.visited.length||trip.visited[0]!==regionEntry(trip.kind)||!trip.visited.includes(trip.cell)||
  trip.visited.some(c=>regionCell(trip.kind,c)==='#'))return false;
 if(trip.kind==='aqueduct'){
  if(!Array.isArray(trip.secured)||new Set(trip.secured).size!==trip.secured.length||trip.secured.some(c=>regionCell('aqueduct',c)!=='k'||!trip.visited.some(v=>regionAdjacency('aqueduct',v,c)))||trip.visited.some(c=>!aqueductPassable(c,trip.secured!))||trip.rested)return false;
 }else if(trip.kind==='skyreach'){
  if(!Array.isArray(trip.secured)||new Set(trip.secured).size!==trip.secured.length||trip.secured.some(c=>regionCell(trip.kind,c)!=='b'||!trip.visited.some(v=>regionAdjacency(trip.kind,v,c)))||trip.visited.some(c=>regionCell(trip.kind,c)==='b'&&!trip.secured!.includes(c)))return false;
 }else if(trip.secured!==undefined)return false;
 if(trip.kind==='glacier'){if(!Number.isSafeInteger(trip.warmth)||trip.warmth!<0||trip.warmth!>MAX_GLACIER_WARMTH||trip.rested&&!trip.visited.some(c=>regionCell(trip.kind,c)==='r'))return false;}else if(trip.warmth!==undefined)return false;
 if(trip.kind==='sporegrove'){if(!Number.isSafeInteger(trip.filter)||trip.filter!<0||trip.filter!>MAX_SPORE_FILTER||trip.rested&&!trip.visited.some(c=>regionCell(trip.kind,c)==='r'))return false;}else if(trip.filter!==undefined)return false;
 if(trip.kind==='canopy'&&(trip.rested||trip.visited.some(c=>!canopyPassable(c,true))))return false;
 if(trip.kind==='reef'){if(!Number.isSafeInteger(trip.air)||trip.air!<reefReturnAir(trip.cell)||trip.air!>MAX_REEF_AIR||trip.rested||reefSurface(regionCell(trip.kind,trip.cell))&&trip.air!==MAX_REEF_AIR)return false;}else if(trip.air!==undefined)return false;
 if(trip.followupAt!==undefined){
  if(!supportsRegionWork(trip.kind))return false;
  const work=activeRegionWork(s);
  if(!work?.report||work.followup||!Number.isSafeInteger(trip.followupAt)||dayAt(trip.startedAt)<=dayAt(work.report.at)||trip.followupAt<=trip.startedAt||trip.followupAt>=s.time||!trip.visited.includes(regionFollowupTarget(trip.kind,work)))return false;
 }
 const reached=new Set<number>([regionEntry(trip.kind)]);for(const a of reached)for(const b of trip.visited)if(regionAdjacency(trip.kind,a,b))reached.add(b);
 return reached.size===trip.visited.length;
}
