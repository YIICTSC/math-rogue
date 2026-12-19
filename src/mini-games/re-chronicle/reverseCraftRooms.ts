import type { Passage, Room } from './world.ts';

export const CRAFT_ROOMS=['backstageFoundry','papercutRun','weftShaft','diePressHall','enamelArchive','shadowKiln'] as const;
export const CRAFT_ROUTES=['workshopEntry','workbenchPass','curtainLoom','offcutTrench','textileGallery','pressSouth','kilnFeed','glazeBend',
 'craftLibraryReturn','craftClockReturn','craftBookReturn'] as const;
export type CraftRoomId=typeof CRAFT_ROOMS[number];
export type CraftRouteId=typeof CRAFT_ROUTES[number];
export type CraftLock='craftLibrarySeal'|'craftClockSeal';
type Words=readonly [ja:string,kana:string,en:string];
type Existing='afterimageStage'|'library'|'clocktower'|'duskBindery';
type CraftPassage=Omit<Passage,'link'|'to'|'requires'>&{link:CraftRouteId;to:CraftRoomId|Existing;requires?:CraftLock|'belfryMemory'};
type CraftRoom=Omit<Room,'passages'>&{passages:CraftPassage[]};
export const CRAFT_GUIDE:Record<CraftRoomId,{name:Words;hint:Words}>={
 backstageFoundry:{name:['幕裏の組立場','まくうらの くみたてば','Backstage Assembly'],
  hint:['吊り下げた型紙と作業台を越えて、切り絵の長廊へ。戻る扉は入口側の幕の裏。','かたがみと つくえを こえて きりえへ。もどる とびらは いりぐち。','Cross the assembly tables into the papercut hall. The theatre door is behind the entrance curtain.']},
 papercutRun:{name:['切り絵の長廊','きりえの ちょうろう','Papercut Run'],
  hint:['上の切り絵棚は織り機の縦穴へ。地面の端材レールを追うと型押し場へ。','うえの たなは おりきへ。したの レールは かたおしばへ。','The upper paper racks reach the loom shaft. Follow the lower offcut rails for the die press.']},
 weftShaft:{name:['緯糸の織機井','よこいとの おりきい','Weft-Loom Shaft'],
  hint:['籠か東の棚で釉薬庫へ。左の灯籠を調べて灯蛾を借り、光の柱でジャンプ長押しでも登れる。','かごか みぎの たなで うえへ。ひだりの あかりで とうがを かりて、ジャンプを おしつづけても のぼれる。','The cage and eastern shelves lead to the glaze archive. Or borrow the lantern moth at the left lamp and hold Jump in the column of light.']},
 diePressHall:{name:['型押しの運搬場','かたおしの うんぱんば','Die-Press Transit'],
  hint:['動く型枠で溝を渡る。乗りそこねても底の棚を登れば戻れる。東の上段にも出口がある。','うごく わくで みぞを わたる。おちたら したの たなから。','Ride the die carriage over the trench; the lower shelves let you recover. An upper door waits beyond the crossing.']},
 enamelArchive:{name:['釉薬の標本庫','うわぐすりの ひょうほんぐら','Glaze Specimen Archive'],
  hint:['型押し場まで巡ると図書迷宮へ戻れる。高い釉薬棚には焼成室につながる扉がある。','かたおしばを みると としょへ。うえの たなは やきものの へや。','Explore the press to open the old library return. The high glaze shelf connects to the kiln.']},
 shadowKiln:{name:['影焼きの窯室','かげやきの かましつ','Shadowfire Kiln'],
  hint:['東端の搬出口は暮れ色の書架へ。織機井も訪ねると、右の高い扉から時計塔に戻れる。','ひがしは しょかへ。おりきいへ いくと、うえの とびらが とうへ。','The east loading door reaches the dusk stacks. Visit the loom to open the raised Clocktower passage.']},
};
export const CRAFT_GATE_GUIDE:Record<CraftLock,Words>={
 craftLibrarySeal:['型押し場と標本庫を巡ると開く','かたおしばと ひょうほんぐらに いくと ひらく','Opens after visiting the die press and specimen archive'],
 craftClockSeal:['織機井と窯室を巡ると開く','おりきいと かましつに いくと ひらく','Opens after visiting the loom shaft and kiln'],
};
export function canOpenCraftShortcut(progress:{belfryMemory:boolean;visited:readonly string[]},lock:CraftLock){
 if(!progress.belfryMemory)return false;
 const pair=lock==='craftLibrarySeal'?['diePressHall','enamelArchive']:['weftShaft','shadowKiln'];
 return pair.every(room=>progress.visited.includes(room));
}
const gate=(link:CraftRouteId,x:number,y:number,to:CraftPassage['to'],sx:number,sy:number,requires?:CraftPassage['requires']):CraftPassage=>
 ({link,at:{x,y},to,spawn:{x:sx,y:sy},...(requires?{requires}:{})});
export const CRAFT_CONNECTORS={
 afterimageStage:gate('workshopEntry',1620,610,'backstageFoundry',142,520,'belfryMemory'),
 library:gate('craftLibraryReturn',1105,600,'enamelArchive',1493,580,'craftLibrarySeal'),
 clocktower:gate('craftClockReturn',1381,500,'shadowKiln',1115,454,'craftClockSeal'),
 duskBindery:gate('craftBookReturn',78,610,'shadowKiln',1408,520),
};
/** Optional craft inscription anchors for a separate survey tool. Never required to traverse and no new save field. */
export const CRAFT_STATIONS={
 backstageFoundry:{x:412,y:520},papercutRun:{x:803,y:335},weftShaft:{x:767,y:223},
 diePressHall:{x:1515,y:510},enamelArchive:{x:973,y:580},shadowKiln:{x:994,y:520},
} as const satisfies Record<CraftRoomId,{x:number;y:number}>;

/** Two viable approaches: low press/rail or high loom. All steps/unlocks are independent of chosen hero. */
export const CRAFT_GEOMETRY:Record<CraftRoomId,CraftRoom>={
 backstageFoundry:{
  width:1620,height:610,floor:520,save:{x:220,y:520},platforms:[],
  oneWayPlatforms:[[444,490,144,12],[568,452,172,12],[718,414,188,12],[877,376,198,12],
   [1055,414,166,12],[1199,453,155,12],[1310,491,173,12]],
  passages:[
   gate('workshopEntry',84,520,'afterimageStage',1560,610),
   gate('workbenchPass',1531,520,'papercutRun',144,478),
  ],
 },
 papercutRun:{
  width:2180,height:590,floor:478,save:{x:259,y:478},platforms:[],
  oneWayPlatforms:[[344,435,170,12],[491,390,170,12],[640,350,180,12],[765,335,198,12],[926,335,198,12],
   [1094,309,203,12],[1267,272,184,12],[1436,272,172,12],[1588,306,191,12],
   [1759,339,138,12],[1862,302,142,12],[1979,265,159,12]],
  passages:[
   gate('workbenchPass',78,478,'backstageFoundry',1470,520),
   gate('offcutTrench',2056,478,'diePressHall',146,510),
   gate('curtainLoom',2057,265,'weftShaft',136,850),
  ],
 },
 weftShaft:{
  width:940,height:930,floor:850,save:{x:203,y:850},platforms:[],
  oneWayPlatforms:[[497,804,183,12],[652,758,182,12],[742,711,168,12],[601,664,176,12],[474,617,158,12],
   [601,569,172,12],[747,523,155,12],[601,477,178,12],[476,430,157,12],[600,384,178,12],
   [739,337,160,12],[611,290,183,12],[421,278,224,12],[602,249,167,12],[726,223,160,12]],
  movingPlatforms:[{from:{x:310,y:850},to:{x:310,y:278},width:133,period:452}],
  passages:[
   gate('curtainLoom',79,850,'papercutRun',2007,265),
   gate('textileGallery',845,223,'enamelArchive',144,294),
  ],
 },
 diePressHall:{
  width:1840,height:620,floor:510,save:{x:213,y:510},
  floorSegments:[[0,540],[1150,690]],platforms:[[529,575,632,20]],
  oneWayPlatforms:[[548,551,138,12],[657,531,136,12],[781,509,150,12],[910,483,147,12],[1031,463,133,12],
   [1231,469,151,12],[1354,426,145,12],[1474,383,161,12],[1599,342,191,12]],
  movingPlatforms:[{from:{x:429,y:510},to:{x:1154,y:510},width:123,period:546}],
  passages:[
   gate('offcutTrench',82,510,'papercutRun',1992,478),
   gate('kilnFeed',1761,510,'shadowKiln',146,520),
   gate('pressSouth',1703,342,'enamelArchive',150,580),
  ],
 },
 enamelArchive:{
  width:1660,height:660,floor:580,save:{x:917,y:580},platforms:[],
  oneWayPlatforms:[[31,294,226,13],[228,340,166,13],[365,386,175,13],[509,434,159,13],[633,481,163,13],[758,528,166,13],
   [1032,533,165,13],[1157,484,170,13],[1294,436,178,13],[1437,383,184,13]],
  passages:[
   gate('textileGallery',80,294,'weftShaft',786,223),
   gate('pressSouth',81,580,'diePressHall',1641,342),
   gate('glazeBend',1530,383,'shadowKiln',807,520),
   gate('craftLibraryReturn',1553,580,'library',1051,600,'craftLibrarySeal'),
  ],
 },
 shadowKiln:{
  width:1560,height:610,floor:520,save:{x:417,y:520},platforms:[],
  oneWayPlatforms:[[489,478,152,12],[627,437,169,12],[769,391,162,12],[904,391,166,12],
   [973,454,257,12],[1199,410,170,12],[1336,369,169,12]],
  passages:[
   gate('kilnFeed',82,520,'diePressHall',1698,510),
   gate('glazeBend',748,520,'enamelArchive',1473,383),
   gate('craftClockReturn',1183,454,'clocktower',1325,500,'craftClockSeal'),
   gate('craftBookReturn',1470,520,'duskBindery',143,610),
  ],
 },
};
