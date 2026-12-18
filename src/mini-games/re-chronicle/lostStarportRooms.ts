import type { Passage, Room } from './world.ts';
import type { FIELD_SPECIES } from './fieldEncounter.ts';

export const STARPORT_ROOMS=['mooringArrival','compassQuay','halyardSpire','ballastHold','chartCabin','severedDrydock','starwakeExchange'] as const;
export const STARPORT_ROUTES=['marketStarportGate','mooringChart','quayRigging','quayDive','mastChart','ballastChart','ballastCrane',
 'chartDrydock','chartWake','drydockWake','tidalAstrolabeReturn','starportFinalGate'] as const;
export type StarportRoomId=typeof STARPORT_ROOMS[number];
export type StarportRouteId=typeof STARPORT_ROUTES[number];
type Text=readonly[ja:string,kana:string,en:string];
type Outer='tidalVault'|'atriumCrossing';
type StarportDoor=Omit<Passage,'to'|'link'|'requires'>&{to:StarportRoomId|Outer;link:StarportRouteId;requires?:'belfryMemory'|'starportTideSeal'};
type StarportRoom=Omit<Room,'passages'>&{passages:StarportDoor[]};

export const STARPORT_GUIDE:Record<StarportRoomId,{name:Text;hint:Text}>={
 mooringArrival:{name:['星綱の入港桟橋','ほしづなの にゅうこうさんばし','Starlash Landing'],
  hint:['係船灯が並ぶ桟橋を東へ。滑車の高い足場から港全体を見渡せる。','ともしびの はしを ひがしへ。たかい たなで みなとが みえる。','Follow the mooring lamps east. The pulley ledges overlook the starport.']},
 compassQuay:{name:['方位盤の船着き場','ほういばんの ふなつきば','Compass Quay'],
  hint:['上の出港棚から索具の高塔へ。下の曳舟で溝を渡れば船底の積荷室へ。','うえの たなは とうへ。したの ふねで みぞを わたり、にもつへ。','Reach the rigging mast from the high berth, or ride the lower tug to the ballast hold.']},
 halyardSpire:{name:['揚げ綱の高塔','あげづなの こうとう','Halyard Mast'],
  hint:['帆運びの昇降台が塔の上まで動く。足を外した時も下の桟道から乗り直せる。','はこぶ だいで うえへ。おちたら したで のりなおそう。','Ride the sail lift up the mast. The lower platform is safe if you miss a landing.']},
 ballastHold:{name:['星錘の船倉','ほしおもりの せんそう','Starballast Hold'],
  hint:['積荷の棚を登ると海図室。船底の広い通路は修繕ドックに続く。','にもつの たなは かいずへ。したの みちは しゅうぜんへ。','Climb the cargo to the chart room, or follow the broad keel path into the drydock.']},
 chartCabin:{name:['星図帆の海図室','せいずほの かいずしつ','Star-Sail Chart Room'],
  hint:['海図を見て岸壁と修繕ドックをつなぐ。高い窓側には東の積替場への扉がある。','かいずを たよりに みちを つなごう。うえの まどから つみかえばへ。','Trace the drydock on the chart, or take the upper window door to the east exchange.']},
 severedDrydock:{name:['欠け帆の修繕ドック','かけほの しゅうぜんどっく','Sundered Drydock'],
  hint:['動く架台か底の修繕棚で溝を渡る。海図室を訪ねると潮鐘の水門に戻れる。','うごく だいか したの たなで わたろう。かいずへ いくと すいもんへ。','Ride the cradle or climb the dry trench. Visiting the chart room opens the old tidal vault route.']},
 starwakeExchange:{name:['星航跡の積替場','ほしこうせきの つみかえば','Starwake Exchange'],
  hint:['奥の灯火を越えると終端の渡り廊下。海図室・修繕ドックへも来た道を戻れる。','ともしびの さきは おわりの ろうか。かいずや しゅうぜんへ もどれる。','Pass the far lantern to reach the last walkway. The chart room and drydock both remain open behind you.']},
};
export const STARPORT_TIDE_GATE_HINT:Text=['海図室と修繕ドックを巡ると開く','かいずしつと しゅうぜんどっくへ いくと ひらく','Opens after visiting the chart room and the drydock'];
export function canOpenStarportTide(progress:{belfryMemory:boolean;visited:readonly string[]}){
 return progress.belfryMemory&&progress.visited.includes('chartCabin')&&progress.visited.includes('severedDrydock');
}
const gate=(link:StarportRouteId,x:number,y:number,to:StarportDoor['to'],sx:number,sy:number,requires?:StarportDoor['requires']):StarportDoor=>
 ({link,at:{x,y},to,spawn:{x:sx,y:sy},...(requires?{requires}:{})});
/** Bind both real doors to the market author's final room and feet coordinates. No reserve room is created. */
export function makeStarportMarketDoors<M extends string>(room:M,marketDoor:{x:number;y:number},marketSpawn:{x:number;y:number}){
 return {
  marketSide:gate('marketStarportGate',marketDoor.x,marketDoor.y,'mooringArrival',145,510,'belfryMemory'),
  harborSide:{link:'marketStarportGate' as const,at:{x:78,y:510},to:room,spawn:marketSpawn},
 };
}
export const STARPORT_CONNECTORS={
 tidalVault:gate('tidalAstrolabeReturn',1082,394,'severedDrydock',1680,444,'starportTideSeal'),
};
/** Optional strong current-runners watch the high cargo bays, never the mandatory ferry or lantern. */
export const STARPORT_HABITATS={
 compassQuay:[{id:'quay-signal-wisp',kind:'wisp',x:1045,y:506}],
 halyardSpire:[{id:'mast-balcony-keeper',kind:'bellback',x:748,y:726}],
 ballastHold:[{id:'keel-cargo-runner',kind:'nibkin',x:665,y:474}],
 severedDrydock:[{id:'drydock-casing-keeper',kind:'kilnrook',x:1473,y:410}],
} as const satisfies Partial<Record<StarportRoomId,readonly {id:string;kind:keyof typeof FIELD_SPECIES;x:number;y:number}[]>>;

export const STARPORT_GEOMETRY:Record<StarportRoomId,StarportRoom>={
 mooringArrival:{
  width:1740,height:590,floor:510,save:{x:244,y:510},platforms:[],
  oneWayPlatforms:[[352,465,160,12],[485,423,168,12],[627,381,176,12],[774,337,194,12],[944,337,202,12],
   [1124,373,166,12],[1269,419,161,12],[1409,465,180,12]],
  passages:[gate('mooringChart',1652,510,'compassQuay',147,550)],
 },
 compassQuay:{
  width:2180,height:675,floor:550,save:{x:254,y:550},
  floorSegments:[[0,610],[1215,965]],platforms:[[598,622,635,21]],
  oneWayPlatforms:[[338,506,168,12],[470,462,178,12],[620,420,175,12],[772,378,175,12],[923,341,195,12],
   [1096,341,167,12],[1237,355,185,12],[1399,394,163,12],[1538,394,170,12],[1669,348,208,12],
   [620,581,149,12],[734,560,144,12],[854,529,143,12],[983,506,149,12],[1109,483,130,12]],
  movingPlatforms:[{from:{x:503,y:550},to:{x:1219,y:550},width:125,period:540}],
  passages:[gate('mooringChart',82,550,'mooringArrival',1589,510),gate('quayRigging',1801,348,'halyardSpire',145,1172),gate('quayDive',2096,550,'ballastHold',144,649)],
 },
 halyardSpire:{
  width:1030,height:1260,floor:1172,save:{x:213,y:1172},platforms:[],
  oneWayPlatforms:[[521,1125,172,12],[667,1079,169,12],[799,1033,177,12],[666,985,174,12],
   [519,939,185,12],[655,893,166,12],[794,847,166,12],[667,802,167,12],[530,756,156,12],[663,726,181,12],
   [802,679,165,12],[666,634,181,12],[527,588,184,12],[660,543,183,12],[795,498,172,12],[663,453,175,12],
   [530,408,174,12],[659,363,176,12],[801,318,177,12],[653,273,174,12],[416,235,232,12],[602,220,179,12],[755,195,240,12]],
  movingPlatforms:[{from:{x:306,y:1172},to:{x:306,y:235},width:128,period:624}],
  passages:[gate('quayRigging',80,1172,'compassQuay',1741,348),gate('mastChart',925,195,'chartCabin',143,219)],
 },
 ballastHold:{
  width:1320,height:735,floor:649,save:{x:225,y:649},platforms:[],
  oneWayPlatforms:[[283,604,161,12],[407,560,170,12],[546,516,167,12],[632,474,180,12],[782,430,168,12],
   [920,430,146,12],[1039,424,233,12]],
  passages:[gate('quayDive',80,649,'compassQuay',2033,550),gate('ballastChart',1191,424,'chartCabin',146,430),
   gate('ballastCrane',1248,649,'severedDrydock',137,610)],
 },
 chartCabin:{
  width:1500,height:500,floor:430,save:{x:695,y:430},platforms:[],
  oneWayPlatforms:[[30,219,233,12],[233,266,148,12],[355,310,162,12],[483,356,177,12],[625,392,167,12],
   [812,388,158,12],[927,344,167,12],[1051,302,162,12],[1160,260,171,12],[1229,219,200,12]],
  passages:[gate('mastChart',79,219,'halyardSpire',864,195),gate('ballastChart',80,430,'ballastHold',1129,424),
   gate('chartDrydock',1423,430,'severedDrydock',368,610),gate('chartWake',1356,219,'starwakeExchange',146,520)],
 },
 severedDrydock:{
  width:2050,height:724,floor:610,save:{x:506,y:610},
  floorSegments:[[0,726],[1308,742]],platforms:[[713,678,614,19]],
  oneWayPlatforms:[[746,648,137,12],[851,623,144,12],[976,598,153,12],[1109,566,147,12],[1241,535,125,12],
   [1335,547,128,12],[1452,500,143,12],[1456,410,146,12],[1573,444,254,12],[1779,496,149,12],[1906,554,127,12]],
  movingPlatforms:[{from:{x:608,y:610},to:{x:1313,y:610},width:133,period:560}],
  passages:[gate('ballastCrane',78,610,'ballastHold',1186,649),gate('chartDrydock',309,610,'chartCabin',1360,430),
   gate('tidalAstrolabeReturn',1742,444,'tidalVault',1028,394,'starportTideSeal'),gate('drydockWake',1975,610,'starwakeExchange',535,520)],
 },
 starwakeExchange:{
  width:1740,height:601,floor:520,save:{x:962,y:520},platforms:[],
  oneWayPlatforms:[[262,478,157,12],[393,432,168,12],[536,390,167,12],[680,344,186,12],[840,344,207,12],
   [1026,384,179,12],[1185,426,173,12],[1338,466,183,12]],
  passages:[gate('chartWake',80,520,'chartCabin',1303,219),gate('drydockWake',473,520,'severedDrydock',1918,610),
   gate('starportFinalGate',1660,520,'atriumCrossing',145,475)],
 },
};
