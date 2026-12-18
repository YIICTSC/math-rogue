import type { Passage, Point, Room } from './world.ts';
import type { FIELD_SPECIES } from './fieldEncounter.ts';

export const ROOFTOP_MARKET_ROOMS=['mistMarketApproach','awningCrossing','rainCistern','clothSailRoof','teaLanternCourt','rooftopMarketExchange'] as const;
export const ROOFTOP_MARKET_ROUTES=['duskMarketGate','marketCanvas','marketSpout','awningLoft','gutterAlley','cisternParcel','sailTeaRamp','sailFreight','teaDawnGate','marketSkyReturn','marketWalkwayGate'] as const;
export type RooftopMarketRoomId=typeof ROOFTOP_MARKET_ROOMS[number];
export type RooftopMarketRouteId=typeof ROOFTOP_MARKET_ROUTES[number];
type External='vesperIndex'|'observatory'|'canopyPennants';
type MarketPassage=Omit<Passage,'link'|'to'|'requires'>&{
 link:RooftopMarketRouteId;to:RooftopMarketRoomId|External;requires?:'belfryMemory';
};
type MarketRoom=Omit<Room,'passages'>&{passages:MarketPassage[]};
type Words=readonly [ja:string,kana:string,en:string];
const p=(x:number,y:number):Point=>({x,y});
const door=(link:MarketPassage['link'],x:number,y:number,to:MarketPassage['to'],u:number,v:number,requires?:MarketPassage['requires']):MarketPassage=>
 ({link,at:p(x,y),to,spawn:p(u,v),...(requires?{requires}:{})});
export const isRooftopMarketRoom=(id:string):id is RooftopMarketRoomId=>(ROOFTOP_MARKET_ROOMS as readonly string[]).includes(id);
export const ROOFTOP_MARKET_GUIDE:Record<RooftopMarketRoomId,{name:Words;hint:Words}>={
 mistMarketApproach:{name:['朝霧の荷受け坂','あさぎりの にうけざか','Mistbound Loading Steps'],
  hint:['白い荷札は上の天幕へ、青い水樋は下の貯水井へ続いている。','しろい にふだは うえの てんまく。あおい といは したの いど。','Follow the white tags up to the market awnings, or the blue gutter down to the cistern.']},
 awningCrossing:{name:['縫い目の天幕通り','ぬいめの てんまくどおり','Patchwork Canopy Crossing'],
  hint:['張り布を渡ると帆の屋根。地上の青い引き戸は貯水井への近道。','ぬのの うえは ほの やね。したの あおい とびらは いど。','Cross the cloth roofs to reach the sail ferry. A blue service door below leads to the cistern.']},
 rainCistern:{name:['雨壺の集水井','あまつぼの しゅうすいせい','Rainjar Cistern'],
  hint:['大きな雨壺の周りを、一段ずつ登ると茶の中庭へ出る。','おおきな あまつぼの まわりを のぼると、おちゃの なかにわ。','Climb the ledges around the rain jars to the tea courtyard.']},
 clothSailRoof:{name:['帆織りの渡し屋根','ほおりの わたしやね','Sailmakers’ Roof Ferry'],
  hint:['空色の渡し板か上の骨組みで反対岸へ。下に落ちても荷揚げ台から戻れる。','わたしの いたか、うえの ほねぐみを わたろう。したからも もどれる。','Take the sail ferry or cross the upper rafters. The freight deck catches missed jumps.']},
 teaLanternCourt:{name:['湯気灯の中庭','ゆげびの なかにわ','Steam Lantern Court'],
  hint:['湯気の向こうは荷札の広場。丸窓の脇の扉から観測所へ行ける。','ゆげの むこうは にふだの ひろば。まるい まどの よこは かんそくじょ。','The ledger square is beyond the steam. A door beside the round window loops back to the observatory.']},
 rooftopMarketExchange:{name:['朝市の荷札広場','あさいちの にふだひろば','Dawn Market Exchange'],
  hint:['棚を上がると、旗の渡り廊下と星港へ分かれる。二つの扉の間は歩ける。','たなを のぼると、はたの みちと ほしみなと。ふたつの とびらの あいだは あるける。','Climb to the promenade, where the pennant walk and starport share a continuous landing.']},
};

export const ROOFTOP_MARKET_CONNECTIONS={
 vesperIndex:door('duskMarketGate',1508,386,'mistMarketApproach',144,432,'belfryMemory'),
 observatory:door('marketSkyReturn',922,385,'teaLanternCourt',1132,560,'belfryMemory'),
} as const;
export const ROOFTOP_MARKET_PORTS={
 starport:{room:'rooftopMarketExchange',at:p(1702,482),returnSpawn:p(1634,482)},
 walkway:{room:'rooftopMarketExchange',at:p(1510,482),returnSpawn:p(1580,482)},
} as const;
export const ROOFTOP_MARKET_GATES={belfryMemory:['鐘の記憶に触れると開く','かねの きおくに ふれると あく','Recover the belfry memory']} as const;
export const ROOFTOP_MARKET_ATLAS:Record<RooftopMarketRoomId,readonly[number,number]>={
 mistMarketApproach:[9,1],awningCrossing:[10,1],rainCistern:[10,2],clothSailRoof:[11,1],teaLanternCourt:[11,2],rooftopMarketExchange:[12,2],
};

// Inspectable ambience only. Neither trading nor an inventory reward is implied or granted.
export const ROOFTOP_MARKET_STALLS={
 mistMarketApproach:[{id:'white-load-tag',x:543,y:550,label:['白い荷札','しろい にふだ','White cargo tag'],body:['朝の風が来るまで、品物は上段に置いておく。','あさの かぜまで、にもつは うえに。','Keep the parcels upstairs until the morning wind arrives.']}],
 awningCrossing:[{id:'patchwork-tailor',x:971,y:350,label:['仕立屋の天幕','したてやの てんまく','Tailor’s canopy'],body:['雨をしのいだ布は、縫い目を残すと昔の道順がわかる。','ぬいめを みると、むかしの みちが わかるよ。','Leave the old seams in the canvas. They remember where the paths used to be.']}],
 rainCistern:[{id:'jar-keeper',x:780,y:792,label:['壺番の札','つぼばんの ふだ','Jar keeper’s chalkboard'],body:['初めの雨は花へ。澄んだ雨は、市場の湯沸かしへ。','さいしょの あめは はなへ。きれいな あめは おちゃへ。','The first rain waters the flowers. The clear rain goes to the kettles.']}],
 clothSailRoof:[{id:'sail-watcher',x:398,y:370,label:['渡し板の番人','わたしいたの ばんにん','Ferry keeper'],body:['急ぐなら上の梁。風の音を聞きたければ渡し板を待つといい。','いそぐなら うえ。かぜを きくなら いたを まとう。','Take the rafters if you are in a hurry. Wait for the ferry if you want to hear the wind.']}],
 teaLanternCourt:[{id:'morning-brewer',x:737,y:560,label:['湯気灯の茶屋','ゆげびの ちゃや','Steam Lantern Tea Stall'],body:['観測所の鐘が鳴る前だけ、屋根の上までお茶の香りが届く。','かねが なるまえは、おちゃの かおりが やねまで とどく。','Before the observatory bell, the scent of tea reaches all the rooftops.']}],
 rooftopMarketExchange:[{id:'port-ledger',x:1320,y:482,label:['市場の手書き帳','いちばの てがきちょう','Market ledger'],body:['羽根の札は星港行き。三角の旗は朝鐘への渡り廊下。','はねの ふだは ほしみなと。さんかくの はたは わたりろうか。','Feather tags go to the starport. Triangle pennants mark the walk to the first bell.']}],
} satisfies Record<RooftopMarketRoomId,readonly (Point&{id:string;label:Words;body:Words})[]>;
export function rooftopMarketStallAt(room:string,feet:Point){
 return isRooftopMarketRoom(room) ? ROOFTOP_MARKET_STALLS[room].find(s=>Math.abs(s.x-feet.x)<=39&&Math.abs(s.y-feet.y)<=32) : undefined;
}

export const ROOFTOP_MARKET_GEOMETRY:Record<RooftopMarketRoomId,MarketRoom>={
 mistMarketApproach:{width:1500,height:636,floor:550,save:p(253,550),platforms:[],
  oneWayPlatforms:[[20,432,346,14],[119,502,160,13],[243,456,164,13],[330,410,172,13],[471,363,193,13],[622,315,208,13],
   [793,315,181,13],[956,315,197,13],[1130,315,315,14]],
  passages:[door('duskMarketGate',79,432,'vesperIndex',1445,386,'belfryMemory'),door('marketCanvas',1347,315,'awningCrossing',144,372),door('marketSpout',1010,550,'rainCistern',146,792)]},
 awningCrossing:{width:1775,height:688,floor:595,save:p(239,595),platforms:[],
  oneWayPlatforms:[[20,372,401,15],[439,335,249,14],[716,350,358,14],[1105,345,193,15],[1309,350,409,13],
   [174,549,176,12],[79,503,187,12],[184,457,178,12],[86,411,175,12],[1040,549,166,12],[1172,502,177,12],[1065,455,174,12],[1203,407,191,12],[1335,397,177,12]],
  passages:[door('marketCanvas',79,372,'mistMarketApproach',1283,315),door('awningLoft',1640,350,'clothSailRoof',145,370),door('gutterAlley',1285,595,'rainCistern',414,792)]},
 rainCistern:{width:1200,height:887,floor:792,save:p(237,792),platforms:[],
  oneWayPlatforms:[[405,746,182,14],[545,700,177,13],[428,654,183,13],[555,608,181,13],[704,562,190,13],[813,516,172,13],[945,470,189,13],[965,414,180,13],
   [90,714,163,13],[209,668,181,13],[105,622,169,13],[248,577,192,13],[406,577,172,13],[550,562,164,13]],
  passages:[door('marketSpout',80,792,'mistMarketApproach',1074,550),door('gutterAlley',350,792,'awningCrossing',1349,595),door('cisternParcel',1083,414,'teaLanternCourt',145,560)]},
 clothSailRoof:{width:1960,height:789,floor:620,save:p(218,620),floorSegments:[[0,560],[1420,540]],platforms:[[550,712,895,18]],
  oneWayPlatforms:[[20,370,561,14],[1252,370,651,14],[445,327,174,13],[590,284,172,13],[754,241,174,13],
   [921,241,181,13],[1090,241,168,13],[1237,285,175,13],[1374,328,148,13],
   [148,573,165,12],[73,527,181,12],[189,479,181,12],[73,432,178,12],[158,388,159,12],
   [550,665,176,12],[560,620,171,12],[1259,664,149,12],[1309,620,155,12],
   [1358,575,170,12],[1510,532,180,12],[1393,488,188,12],[1515,442,181,12],[1384,397,183,12]],
  movingPlatforms:[{from:p(535,370),to:p(1253,370),width:145,period:475}],
  passages:[door('awningLoft',80,370,'awningCrossing',1576,350),door('sailTeaRamp',1170,712,'teaLanternCourt',405,560),door('sailFreight',1856,370,'rooftopMarketExchange',145,482)]},
 teaLanternCourt:{width:1440,height:650,floor:560,save:p(230,560),platforms:[],
  oneWayPlatforms:[[410,516,175,13],[553,471,174,13],[701,426,294,13],[966,471,158,13],[1102,516,217,13]],
  passages:[door('cisternParcel',79,560,'rainCistern',1019,414),door('sailTeaRamp',340,560,'clothSailRoof',1106,712),
   door('marketSkyReturn',1196,560,'observatory',983,385,'belfryMemory'),door('teaDawnGate',1341,560,'rooftopMarketExchange',143,704)]},
 rooftopMarketExchange:{width:1830,height:800,floor:704,save:p(263,704),platforms:[],
  oneWayPlatforms:[[20,482,381,16],[386,482,258,16],[630,482,484,16],[1090,482,704,16],
   [231,659,171,12],[144,613,178,12],[258,566,167,12],[337,521,179,12],
   [714,658,184,12],[863,611,192,12],[1009,565,182,12],[1148,521,187,12]],
  passages:[door('teaDawnGate',79,704,'teaLanternCourt',1277,560),door('sailFreight',80,482,'clothSailRoof',1792,370),door('marketWalkwayGate',1510,482,'canopyPennants',145,432)]},
};
export const ROOFTOP_MARKET_ENEMIES={
 mistMarketApproach:[{id:'pale-tag-keeper',kind:'nibkin',x:801,y:550}],
 awningCrossing:[{id:'cloth-fold-wing',kind:'foldhare',x:626,y:595}],
 rainCistern:[{id:'jar-glimmer',kind:'wisp',x:290,y:668}],
 clothSailRoof:[{id:'sail-rail-bird',kind:'kilnrook',x:827,y:241}],
 teaLanternCourt:[{id:'tea-spoon-fold',kind:'foldhare',x:933,y:426}],
 rooftopMarketExchange:[{id:'bale-watch-shell',kind:'bellback',x:1028,y:704}],
} satisfies Record<RooftopMarketRoomId,{id:string;kind:keyof typeof FIELD_SPECIES;x:number;y:number}[]>;
