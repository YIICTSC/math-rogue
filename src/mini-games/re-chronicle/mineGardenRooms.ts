import type { Passage, Room } from './world.ts';
import type { FIELD_SPECIES } from './fieldEncounter.ts';

export const MINE_GARDEN_ROOMS = ['assayRail','bellowsChasm','oreBalance','graftTerrace','canopyExchange'] as const;
// saltglassFerry is jointly used; this is its single registry owner.
export const MINE_GARDEN_ROUTES = ['mineTransferRail','oreTallyRun','ventCage','balanceBeam','rootStockGate','scionWalk','graftDrain','saltglassFerry'] as const;
export type MineGardenRoomId = typeof MINE_GARDEN_ROOMS[number];
export type MineGardenRouteId = typeof MINE_GARDEN_ROUTES[number];
type NewPassage = Omit<Passage, 'link'|'to'> & {link:MineGardenRouteId;to:MineGardenRoomId|'lanternMine'|'saltglassBasin'};
type NewRoom = Omit<Room,'passages'> & {passages:NewPassage[]};
type Words = readonly [ja:string,kana:string,en:string];
export const MINE_GARDEN_GUIDE = {
  assayRail:{ name:['試金の分岐軌道','しきんの ぶんききどう','Assay Rail'],hint:['銅色の見本棚から上の送風坑へ。下の線路は秤場へ続く。','うえの たなは かぜの あなへ。したの レールは はかりばへ。','Sample racks lead into the bellows. The lower rail goes straight to the scales.']},
  bellowsChasm:{name:['ふいごの吹抜坑','ふいごの ふきぬけこう','Bellows Chasm'],hint:['中央の籠で吹き上がるか、東の点検足場をのぼろう。','まんなかの かごに のるか、みぎの あしばを のぼろう。','Ride the centre cage or climb the eastern maintenance stairs to the vent.']},
  oreBalance:{name:['分銅の検量洞','ふんどうの けんりょうどう','Counterweight Hall'],hint:['西の分銅に登ると送風坑へ。東の秤皿からは渡し庭へ行ける。','にしの おもりは かぜの あなへ。ひがしの はかりざらは にわへ。','The west weight leads to the bellows; the east pan leads into the garden.']},
  graftTerrace:{name:['接ぎ木の段々苑','つぎきの だんだんえん','Graft Terrace'],hint:['枝棚を渡れば梢の上へ。根元に沿う道なら渡し場の地面に着く。','えだの たなは こずえへ。ねもとからは わたしばの じめんへ。','The graft trellises lead into the canopy. The root path arrives at its lower berth.']},
  canopyExchange:{name:['梢の積替え場','こずえの つみかえば','Canopy Exchange'],hint:['木箱の列の上に旧桟橋。下では渡し舟が水切り溝を越え、塩硝の庭へ続く。','うえは ふるい さんばし。したの ふねは みぞを こえて しおの にわへ。','The old box gantry spans the channel above the ferry. Rejoin the salt garden to the east.']},
} satisfies Record<MineGardenRoomId,{name:Words;hint:Words}>;
const door=(link:MineGardenRouteId,x:number,y:number,to:NewPassage['to'],sx:number,sy:number):NewPassage=>({link,at:{x,y},to,spawn:{x:sx,y:sy}});

export const MINE_GARDEN_CONNECTOR = door('mineTransferRail',1663,298,'assayRail',144,472); // add to lanternMine; saltglassBasin owns its west end
export const MINE_GARDEN_GEOMETRY = {
  assayRail:{
    width:1760,height:600,floor:472,save:{x:235,y:472},platforms:[],
    oneWayPlatforms:[[288,429,166,13],[405,387,179,13],[545,344,186,13],[697,301,192,13],[847,264,273,13],
      [1104,286,162,13],[1237,328,155,13],[1368,370,158,13],[1503,421,142,13]],
    passages:[door('mineTransferRail',78,472,'lanternMine',1600,298),door('oreTallyRun',1670,472,'oreBalance',144,690),
      door('ventCage',1060,264,'bellowsChasm',150,808)],
  },
  bellowsChasm:{
    width:1040,height:900,floor:808,save:{x:226,y:808},platforms:[],
    oneWayPlatforms:[[650,761,180,12],[801,715,139,12],[677,669,154,12],[538,623,158,12],
      [669,576,156,12],[798,530,143,12],[659,484,158,12],[526,438,170,12],
      [662,392,161,12],[798,346,149,12],[652,303,164,12],[753,262,225,12],
      [331,303,341,12],[185,492,108,12]],
    movingPlatforms:[{from:{x:319,y:808},to:{x:319,y:303},width:128,period:374}],
    passages:[door('ventCage',78,808,'assayRail',990,264),door('balanceBeam',888,262,'oreBalance',523,478)],
  },
  oreBalance:{
    width:1410,height:780,floor:690,save:{x:257,y:690},platforms:[],
    oneWayPlatforms:[[261,648,149,14],[382,604,151,14],[262,562,154,14],[379,522,151,14],[490,478,184,14],
      [695,648,167,14],[830,606,166,14],[973,565,164,14],[1117,523,153,14],[1004,481,146,14],[1128,438,216,14],
      [714,432,172,14]],
    passages:[door('oreTallyRun',78,690,'assayRail',1610,472),door('balanceBeam',603,478,'bellowsChasm',829,262),
      door('rootStockGate',1283,438,'graftTerrace',145,580)],
  },
  graftTerrace:{
    width:1840,height:684,floor:580,save:{x:242,y:580},platforms:[],
    oneWayPlatforms:[[315,537,174,15],[450,491,175,15],[593,444,170,15],[729,397,174,15],[874,350,177,15],
      [1026,350,137,15],[1219,350,142,15],[1377,350,267,15],
      [1155,437,123,15],[1258,485,159,15],[1391,533,177,15],[1511,489,127,15],[1594,444,143,15],[1496,397,146,15]],
    passages:[door('rootStockGate',78,580,'oreBalance',1220,438),door('scionWalk',1581,350,'canopyExchange',169,266),
      door('graftDrain',1751,580,'canopyExchange',146,490)],
  },
  canopyExchange:{
    width:1600,height:620,floor:490,save:{x:244,y:490},
    floorSegments:[[0,604],[1012,588]],platforms:[[593,568,430,14]],
    oneWayPlatforms:[[32,266,239,12],[251,306,157,12],[393,350,155,12],[533,350,180,12],[690,350,174,12],
      [836,350,182,12],[996,350,167,12],[1135,394,153,12],[1262,438,164,12],
      [402,449,148,12],[283,405,153,12],[186,363,137,12],[68,316,148,12],
      [599,532,98,12],[910,530,111,12]],
    movingPlatforms:[{from:{x:540,y:490},to:{x:1018,y:490},width:124,period:382}],
    passages:[door('scionWalk',80,266,'graftTerrace',1519,350),door('graftDrain',78,490,'graftTerrace',1690,580),
      door('saltglassFerry',1510,490,'saltglassBasin',143,490)],
  },
} satisfies Record<MineGardenRoomId,NewRoom>;

// Local wildlife uses the existing game's encounter/drop rules; spots are deliberately off the mandatory route or beyond the rest/drop-in points.
type Habitat = { id:string;kind:keyof typeof FIELD_SPECIES;x:number;y:number };
export const MINE_GARDEN_HABITATS = {
  assayRail:[{id:'assay-sample',kind:'nibkin',x:772,y:301}],
  bellowsChasm:[{id:'bellows-seal',kind:'bellback',x:731,y:576}],
  oreBalance:[{id:'balance-guard',kind:'kilnrook',x:785,y:432}],
  graftTerrace:[{id:'graft-sap',kind:'foldhare',x:1330,y:485},{id:'graft-pollen',kind:'wisp',x:941,y:350}],
  canopyExchange:[{id:'exchange-fin',kind:'skimmer',x:861,y:568}],
} satisfies Record<MineGardenRoomId,Habitat[]>;
export const isMineGardenRoom = (s:string):s is MineGardenRoomId => (MINE_GARDEN_ROOMS as readonly string[]).includes(s);

