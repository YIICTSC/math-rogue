import type {Passage, Room, Point} from './world.ts';

export const FINAL_WALKWAY_ROOMS=['atriumCrossing','arcMinute','lampwaterChannel','canopyPennants','turntableLoft','crossingArchive','bellHomeLanding'] as const;
export const FINAL_WALKWAY_ROUTES=['atriumArc','atriumDrain','atriumPennants','pennantLantern','arcLift','loftArchive','drainArchive','archiveLanding','walkwayHome','walkwayWeirReturn'] as const;
export type WalkwayRoomId=typeof FINAL_WALKWAY_ROOMS[number];
export type WalkwayRouteId=typeof FINAL_WALKWAY_ROUTES[number];
type ExternalRoom='starwakeExchange'|'rooftopMarketExchange'|'hall'|'oreWeir';
type ExternalGate='starportFinalGate'|'marketWalkwayGate';
type FinalPassage=Omit<Passage,'link'|'to'|'requires'>&{link:WalkwayRouteId|ExternalGate,to:WalkwayRoomId|ExternalRoom,
  requires?:'belfryMemory'|'walkwayCircuit'};
type FinalRoom = Omit<Room,'passages'>&{passages:FinalPassage[]};
type Words=readonly [string,string,string];
const at=(x:number,y:number):Point=>({x,y});
const gate=(link:FinalPassage['link'],x:number,y:number,to:FinalPassage['to'],u:number,v:number,requires?:FinalPassage['requires']):FinalPassage=>
  ({link,at:at(x,y),to,spawn:at(u,v),...(requires?{requires}:{})});
export const FINAL_WALKWAY_GUIDE:Record<WalkwayRoomId,{name:Words;hint:Words}>={
  atriumCrossing:{name:['灯影の渡り口','とうえいの わたりぐち','Lamplit Crossway'],
    hint:['東は高い橋、手前は灯水の桟道。両方を巡ると帰り道がひらく。','ひがしは たかい はし。てまえは したの みち。りょうほうを めぐろう。','Take the high bridge and the lower boardwalk to reopen the way home.']},
  arcMinute:{name:['刻を渡す懐中橋','ときを わたす かいちゅうばし','Pocketwatch Bridge'],
    hint:['刻み足場を登るか、止まった渡し板に乗って深い谷を越えよう。','あしばを のぼるか、わたしの いたで たにを わたろう。','Climb the staggered ledges, or board the ferry when it stops at the rim.']},
  lampwaterChannel:{name:['灯水の桟道','とうすいの さんどう','Lamplight Boardwalk'],
    hint:['水面の手前に低い回廊。奥で高い渡り廊下とまた合流する。','みずべの したの みちを すすむと、うえの みちと あう。','The low boardwalk rejoins the upper walkway at the far end.']},
  canopyPennants:{name:['雨風の標旗','あめかぜの しるしばた','Rainwind Pennants'],
    hint:['旗がひるがえる西は屋上市場。東をたどると灯水の桟道。','はたの にしは おくじょういちば。ひがしは みずべの みち。','Flags point west to the rooftop market. Follow them east to Lamplight Boardwalk.']},
  turntableLoft:{name:['昇る転車台','のぼる てんしゃだい','Rising Turntable'],
    hint:['床の中央から台に乗り、上の鐘が見えたら右へ渡る。','ゆかの まんなかから だいに のり、かねが みえたら みぎへ。','Board the lift from the middle. Cross right when you see the bell above.']},
  crossingArchive:{name:['帰路の書架','きろの しょか','Wayhome Archive'],
    hint:['上と下の道の記録がそろったら、次の間から最初の校舎に戻れる。','うえと したを とおって、つぎの へやから はじめの こうしゃへ。','Trace both the high and low paths, then the next chamber will reopen the old school.']},
  bellHomeLanding:{name:['朝鐘の着地','あさがねの ちゃくち','First Bell Landing'],
    hint:['高い転車台と低い桟道を巡ると校舎への扉がひらく。探索は帰った後も続けられる。','たかい だいと したの みちを とおると、こうしゃに かえれる。また たんけん できるよ。','Visit the upper lift and the lower boardwalk to open the school door. Exploration can continue after you return.']},
};
export const FINAL_WALKWAY_RETURN_NOTE:Words=[
  '鐘の向こうに、旅の始まりの校舎が見えた。ここから帰っても、通った道は地図に残る。',
  'かねの むこうに、はじめの こうしゃが みえた。かえっても、ちずは そのまま。',
  'Beyond the bell is the old school where the journey began. Returning does not erase your paths.',
];
export const FINAL_WALKWAY_GATE_LABEL:Words=['上の転車台・下の桟道・朝鐘まで巡る','うえの だいと したの みちを とおり、あさの かねへ','Visit the upper turntable, lower boardwalk and the first bell'];

export const FINAL_WALKWAY_ATLAS:Record<WalkwayRoomId,readonly[number,number]>={
  atriumCrossing:[14,0],arcMinute:[13,0],lampwaterChannel:[14,2],canopyPennants:[15,2],turntableLoft:[12,0],crossingArchive:[12,1],bellHomeLanding:[11,0],
};
export function canOpenWalkwayCircuit(p:{belfryMemory:boolean;visited:readonly string[]}){
  return p.belfryMemory&&['turntableLoft','lampwaterChannel','crossingArchive','bellHomeLanding'].every(id=>p.visited.includes(id));
}
export const FINAL_WALKWAY_CONNECTORS:Readonly<Record<'hall'|'oreWeir',FinalPassage>>={
  hall:gate('walkwayHome',76,300,'bellHomeLanding',1107,438,'walkwayCircuit'),
  oreWeir:gate('walkwayWeirReturn',1156,550,'crossingArchive',1131,471,'walkwayCircuit'),
};
export const FINAL_WALKWAY_GEOMETRY:Record<WalkwayRoomId,FinalRoom>={
  atriumCrossing:{width:1550,height:535,floor:475,save:at(219,475),platforms:[],
    oneWayPlatforms:[[338,431,195,14],[531,388,284,14],[810,351,259,13],[1065,392,172,13]],
    passages:[gate('starportFinalGate',84,475,'starwakeExchange',1598,520),gate('atriumDrain',586,475,'lampwaterChannel',145,527),
      gate('atriumPennants',1025,475,'canopyPennants',820,432),gate('atriumArc',1450,475,'arcMinute',146,558)]},
  arcMinute:{width:1880,height:668,floor:558,save:at(226,558),floorSegments:[[0,565],[1275,605]],platforms:[[560,623,730,16]],
    oneWayPlatforms:[[455,513,136,13],[552,468,150,13],[669,424,154,13],[801,380,179,13],[950,423,154,13],
      [1077,468,160,13],[1213,513,168,13],[557,582,108,12],[1226,581,107,12]],
    movingPlatforms:[{from:at(531,558),to:at(1245,558),width:154,period:510}],
    passages:[gate('atriumArc',82,558,'atriumCrossing',1380,475),gate('arcLift',1775,558,'turntableLoft',135,932)]},
  lampwaterChannel:{width:1455,height:626,floor:527,save:at(241,527),platforms:[],
    oneWayPlatforms:[[361,483,171,13],[499,440,206,13],[699,407,209,13],[904,448,166,13],[1043,490,176,13]],
    passages:[gate('atriumDrain',82,527,'atriumCrossing',524,475),gate('pennantLantern',949,527,'canopyPennants',1610,432),
      gate('drainArchive',1336,527,'crossingArchive',428,471)]},
  canopyPennants:{width:1740,height:548,floor:432,save:at(211,432),platforms:[],
    oneWayPlatforms:[[273,389,238,13],[489,346,171,13],[639,304,204,13],[839,346,197,13],[1022,390,164,13],[1270,377,157,13]],
    passages:[gate('marketWalkwayGate',83,432,'rooftopMarketExchange',1580,482),
      gate('atriumPennants',878,432,'atriumCrossing',1085,475),gate('pennantLantern',1670,432,'lampwaterChannel',1011,527)]},
  turntableLoft:{width:1120,height:1010,floor:932,save:at(216,932),platforms:[],
    oneWayPlatforms:[[310,228,213,13],[481,202,184,13],[643,202,208,13],[801,218,245,13],
      [326,884,151,13],[485,840,170,13],[612,794,155,13],[720,751,172,13],[605,707,175,13],[480,665,163,13],
      [586,621,191,13],[721,578,175,13],[608,534,175,13],[476,490,171,13],[600,447,174,13],
      [732,405,154,13],[615,361,182,13],[490,319,164,13],[372,274,190,13]],
    movingPlatforms:[{from:at(382,932),to:at(382,228),width:140,period:548}],
    passages:[gate('arcLift',81,932,'arcMinute',1711,558),gate('loftArchive',1004,218,'crossingArchive',148,471)]},
  crossingArchive:{width:1900,height:563,floor:471,save:at(230,471),platforms:[],
    oneWayPlatforms:[[501,427,170,13],[644,383,166,13],[794,339,222,13],[1001,379,198,13],[1193,420,249,13],[1435,380,197,13]],
    passages:[gate('loftArchive',82,471,'turntableLoft',943,218),gate('drainArchive',364,471,'lampwaterChannel',1272,527),
      gate('walkwayWeirReturn',1192,471,'oreWeir',1096,550,'walkwayCircuit'),gate('archiveLanding',1803,471,'bellHomeLanding',151,438)]},
  bellHomeLanding:{width:1320,height:534,floor:438,save:at(235,438),platforms:[],
    oneWayPlatforms:[[371,395,171,13],[526,352,167,13],[678,315,207,13],[871,352,157,13],[1003,395,135,13]],
    passages:[gate('archiveLanding',85,438,'crossingArchive',1740,471),gate('walkwayHome',1172,438,'hall',184,300,'walkwayCircuit')]},
};

export const FINAL_WALKWAY_OPEN_HINT:Words=['校舎への扉が開いた。ここから帰っても、探索はいつでも続けられる。','こうしゃへの とびらが ひらいた。かえっても また たんけん できるよ。','The school door has opened. Return now or explore a little longer.'];
export const isFinalWalkwayRoom=(id:string):id is WalkwayRoomId => (FINAL_WALKWAY_ROOMS as readonly string[]).includes(id);
const endpoints = new Map<string, Set<string>>();
for(const [room,data] of Object.entries(FINAL_WALKWAY_GEOMETRY))for(const p of data.passages){
  const pair=endpoints.get(p.link)??new Set<string>();pair.add(room);pair.add(p.to);endpoints.set(p.link,pair);
}
export const isFinalWalkwayRoute=(id:string)=>endpoints.has(id);
export function validFinalWalkwaySave(version:number,visited:readonly string[],discovered:readonly string[],belfryMemory:boolean){
  const rooms=visited.filter(isFinalWalkwayRoom),routes=discovered.filter(isFinalWalkwayRoute);
  if(!rooms.length&&!routes.length)return true;
  if(version<24||!belfryMemory)return false;
  if(routes.some(id=>![...endpoints.get(id)!].some(room=>visited.includes(room))))return false;
  if(routes.some(id=>id==='walkwayHome'||id==='walkwayWeirReturn')&&!canOpenWalkwayCircuit({belfryMemory,visited}))return false;
  const reached=new Set(visited.filter(id=>!isFinalWalkwayRoom(id)));
  // Require some actually recorded trail back to the connected story atlas; walk-up discoveries may precede arrival.
  for(let i=0;i<rooms.length;i++)for(const id of routes){
    const ends=[...endpoints.get(id)!];if(ends.some(room=>reached.has(room)))for(const room of ends)if(visited.includes(room))reached.add(room);
  }
  return rooms.every(id=>reached.has(id));
}
