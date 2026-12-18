import type {Room,Passage,Point} from './world.ts';
import type {FIELD_SPECIES} from './fieldEncounter.ts';

export const DUSK_ROOMS=['duskBindery','marbledStacks','foreEdgePanorama','bookliftWell','vellumArcade','marginaliaStudy','vesperIndex'] as const;
export const DUSK_ROUTES=['duskFlyleaf','marbledFolio','binderyHoist','edgePainting','colophonCut','clockSignature','folioDumbwaiter','paintedArcade','glossDoor','indexRun','marginalIndex','vesperCastle'] as const;
export type DuskRoomId=typeof DUSK_ROOMS[number];
export type DuskRouteId=typeof DUSK_ROUTES[number];
type External='library'|'clocktower'|'boundaryCastle';
type Gate=Omit<Passage,'link'|'to'|'requires'>&{link:DuskRouteId;to:DuskRoomId|External;requires?:'belfryMemory'|'duskCatch'|'duskCastle'};
type Chamber=Omit<Room,'passages'>&{passages:Gate[]};
type Text=readonly [string,string,string];
const p=(x:number,y:number)=>({x,y});
const d=(link:DuskRouteId,x:number,y:number,to:Gate['to'],u:number,v:number,requires?:Gate['requires']):Gate=>({link,at:p(x,y),to,spawn:p(u,v),...(requires?{requires}:{})});
export const isDuskRoom=(id:string):id is DuskRoomId=>(DUSK_ROOMS as readonly string[]).includes(id);
export const DUSK_GUIDE={
 duskBindery:{name:['夕刷りの製本室','ゆうずりの せいほんしつ','Twilight Bindery'],hint:['製本台の上は小口絵をめぐる道。床の端からは書籍リフトへ。','ほんの つくえの うえは えの みち。ゆかの はしは リフトへ。','Take the presses up to the painted books or the ground aisle to the book lift.']},
 marbledStacks:{name:['墨流しの積層棚','すみながしの せきそうだな','Marbled Stacks'],hint:['金の背表紙は桟敷へ。入口近くの銀の小口は傍注室に留め金がある。','きんの ほんは さじきへ。ぎんの とびらは ぼうちゅうしつから あくよ。','Follow the gilt spines up. The little silver shelf near the entrance is latched from the annotation room.']},
 foreEdgePanorama:{name:['小口絵の展望廊','こぐちえの てんぼうろう','Fore-Edge Panorama'],hint:['上段から絵を横切ると風景がつながる。足を滑らせても下は絵師の通路。','うえの みちを わたると えが つながる。おちても したを あるけるよ。','Walk the high gallery to align the painted edges. A painter’s aisle catches misses below.']},
 bookliftWell:{name:['重版の昇降井','じゅうはんの しょうこうせい','Booklift Well'],hint:['吊りかごか点検階段で上の引き渡し口へ。底には時計塔への搬入口。','かごか かいだんで うえへ。したは とけいとうへ。','Ride the weighted cradle or follow the inspection stairs. The clock tower delivery door is at the bottom.']},
 vellumArcade:{name:['透かし紙の回廊','すかしがみの かいろう','Watermarked Arcade'],hint:['薄い紙の道は傍注室、下の青い通路は総索引へ。落ちても両方へ戻れる。','かみの うえは ぼうちゅうしつ。したは さくいんへ。おちても のぼれるよ。','The high paper walk goes to the annotation room. The blue ground aisle reaches the index.']},
 marginaliaStudy:{name:['欄外の稽古部屋','らんがいの けいこべや','Marginalia Study'],hint:['黒板の間で壁蹴りを試せる。使わなくても左の書見台を登れば同じ上段へ。','くろいたで かべけりの れんしゅう。ひだりの だんでも おなじ たかさへ。','Try wall kicks between the blackboards, or climb the lecterns for the same balcony.']},
 vesperIndex:{name:['暮れ色の総索引','くれいろの そうさくいん','Vesper Index'],hint:['小口絵と書籍リフトを巡ると、栞の窓が境界城へ通じる。東の露台は朝霧に面している。','えの ろうかと リフトを めぐると しろへの まどが あくよ。ひがしは あさもやの てらす。','Visit the painted gallery and book lift to open the castle window. The east balcony faces the morning mist.']},
} satisfies Record<DuskRoomId,{name:Text;hint:Text}>;
export const DUSK_CONNECTORS={
 library:d('duskFlyleaf',566,600,'duskBindery',482,610,'belfryMemory'),
 clocktower:d('clockSignature',569,500,'bookliftWell',335,850,'belfryMemory'),
 boundaryCastle:d('vesperCastle',925,390,'vesperIndex',1023,386,'duskCastle'),
} satisfies Record<External,Gate>;
export const DUSK_PORTS={
 workshop:{room:'duskBindery',at:p(78,610),returnSpawn:p(143,610)}, // craftBookReturn owned by craft module.
 morning:{room:'vesperIndex',at:p(1508,386),returnSpawn:p(1445,386)},
} as const;
export function canUseDuskSecret(progress:{visited:readonly string[];belfryMemory:boolean},requires:'duskCatch'|'duskCastle'){
 return progress.belfryMemory&&(requires==='duskCatch'?progress.visited.includes('marginaliaStudy'):['foreEdgePanorama','bookliftWell','vesperIndex'].every(i=>progress.visited.includes(i)));
}
export const DUSK_GATE_LABELS={
 duskCatch:['銀の留め金は欄外の部屋から開く','ぎんの かぎは らんがいの へやから あく','Find the silver latch in the Marginalia Study'],
 duskCastle:['小口絵・書籍リフト・総索引を巡ると開く','えの ろうかと リフトと さくいんを めぐると あく','Visit the painted gallery, book lift and index'],
} satisfies Record<'duskCatch'|'duskCastle',Text>;
export const DUSK_GEOMETRY:Record<DuskRoomId,Chamber>={
 duskBindery:{width:1710,height:704,floor:610,save:p(244,610),platforms:[],
  oneWayPlatforms:[[327,562,158,13],[452,515,170,13],[582,468,180,13],[727,421,186,13],[881,374,192,13],[1043,327,315,13],
   [1315,375,137,12],[1424,421,141,12],[1507,468,131,12],[1538,517,132,12]],
  passages:[d('duskFlyleaf',420,610,'library',625,600),d('marbledFolio',1265,327,'marbledStacks',142,545),d('binderyHoist',1618,610,'bookliftWell',143,850)]},
 marbledStacks:{width:1550,height:656,floor:545,save:p(242,545),platforms:[],
  oneWayPlatforms:[[381,497,155,14],[505,450,167,14],[628,403,189,14],[777,356,196,14],[926,308,237,14],
   [1144,308,105,14],[1275,308,202,14],[1261,495,155,12],[1347,447,120,12],[1260,399,139,12],[1360,354,127,12]],
  passages:[d('marbledFolio',76,545,'duskBindery',1205,327),d('colophonCut',364,545,'marginaliaStudy',441,665,'duskCatch'),d('edgePainting',1410,308,'foreEdgePanorama',142,347)]},
 foreEdgePanorama:{width:2110,height:721,floor:620,save:p(455,620),platforms:[],
  oneWayPlatforms:[[25,347,331,12],[369,347,141,12],[545,347,153,12],[731,347,130,12],[889,347,179,12],[1095,347,136,12],
   [1263,347,190,12],[1464,387,154,12],[1598,434,153,12],[1722,481,147,12],[1851,527,149,12],[1937,575,138,12],
   [210,574,148,12],[117,527,148,12],[81,480,134,12],[176,434,137,12],[82,389,140,12]],
  passages:[d('edgePainting',76,347,'marbledStacks',1350,308),d('paintedArcade',2013,620,'vellumArcade',146,286)]},
 bookliftWell:{width:975,height:949,floor:850,save:p(473,850),platforms:[],
  movingPlatforms:[{from:p(545,850),to:p(545,303),width:125,period:446}],
  oneWayPlatforms:[[643,303,153,13],[731,261,184,13],
   [150,803,169,12],[275,756,169,12],[148,709,172,12],[269,662,180,12],[139,615,181,12],[266,568,180,12],
   [138,521,181,12],[269,474,178,12],[140,427,181,12],[268,380,177,12],[404,334,176,12],[526,303,157,12],[714,515,207,12]],
  passages:[d('binderyHoist',76,850,'duskBindery',1556,610),d('clockSignature',277,850,'clocktower',623,500),d('folioDumbwaiter',861,261,'vellumArcade',144,600)]},
 vellumArcade:{width:1770,height:708,floor:600,save:p(423,600),platforms:[],
  oneWayPlatforms:[[27,286,291,14],[309,327,179,13],[449,368,180,13],[598,413,175,13],[732,456,171,13],[875,502,173,13],[1018,549,174,13],
   [164,553,150,12],[78,506,161,12],[177,459,150,12],[77,412,163,12],[163,369,153,12],[77,325,160,12],
   [1184,549,151,13],[1295,503,168,13],[1174,455,173,13],[1297,408,180,13],[1445,361,231,13]],
  passages:[d('paintedArcade',77,286,'foreEdgePanorama',1950,620),d('folioDumbwaiter',76,600,'bookliftWell',802,261),
   d('glossDoor',1610,361,'marginaliaStudy',142,665),d('indexRun',1686,600,'vesperIndex',143,654)]},
 marginaliaStudy:{width:1270,height:763,floor:665,save:p(240,665),platforms:[],
  // The two chalk boards form an optional practice shaft; they end WELL above the unbroken ground corridor.
  climbWalls:[[801,293,25,286],[917,293,25,286]],oneWayPlatforms:[[280,618,155,12],[405,571,158,12],[283,524,162,12],[402,477,166,12],
   [277,430,170,12],[405,383,174,12],[550,336,172,12],[680,291,135,12],[786,246,144,12],[909,232,291,13],
   [769,613,149,12],[849,564,67,12],[849,381,60,12]],
  passages:[d('glossDoor',76,665,'vellumArcade',1549,361),d('colophonCut',380,665,'marbledStacks',426,545,'duskCatch'),d('marginalIndex',1126,232,'vesperIndex',142,339)]},
 vesperIndex:{width:1640,height:758,floor:654,save:p(430,654),platforms:[],
  oneWayPlatforms:[[26,339,306,14],[306,383,167,13],[440,429,171,13],[583,475,166,13],[713,522,166,13],[849,568,165,13],[987,609,158,13],
   [189,606,161,12],[91,558,169,12],[181,511,164,12],[92,465,173,12],[172,419,162,12],[87,376,155,12],
   [1119,607,171,13],[1253,560,167,13],[1127,513,168,13],[1253,466,176,13],[1133,423,166,13],[981,386,610,16]],
  passages:[d('indexRun',76,654,'vellumArcade',1625,600),d('marginalIndex',77,339,'marginaliaStudy',1062,232),
   d('vesperCastle',1085,386,'boundaryCastle',864,390,'duskCastle')]},
};
export function duskPaintRegistration(feet:Point){
 // Parallax window visible from the upper gallery; lower route never requires the optical alignment.
 const amount=Math.max(0,1-Math.abs(feet.x-1108)/170)*Math.max(0,1-Math.abs(feet.y-347)/78);
 return Math.round(amount*100)/100;
}
export const DUSK_HABITATS={
 duskBindery:[{id:'press-runner',kind:'nibkin',x:1460,y:421}],
 marbledStacks:[{id:'marbled-fold',kind:'foldhare',x:1380,y:447}],
 foreEdgePanorama:[{id:'edge-brush',kind:'wisp',x:255,y:434}],
 bookliftWell:[{id:'hoist-seal',kind:'bellback',x:837,y:515}],
 vellumArcade:[{id:'watermark-mark',kind:'nibkin',x:797,y:456}],
 marginaliaStudy:[{id:'gloss-chalk',kind:'wisp',x:491,y:383}],
 vesperIndex:[{id:'index-keeper',kind:'kilnrook',x:793,y:522}],
} satisfies Record<DuskRoomId,{id:string;kind:keyof typeof FIELD_SPECIES;x:number;y:number}[]>;

