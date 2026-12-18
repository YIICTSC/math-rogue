import type { Block, Passage, Room } from './world.ts';
import type { FIELD_SPECIES } from './fieldEncounter.ts';

export const SNOWGLASS_ROOMS = ['snowglassPost','rimeRibbon','driftHollow','crystalSwitchback','kiteViaduct','thawMarket','summitRelay'] as const;
export type SnowglassRoomId = typeof SNOWGLASS_ROOMS[number];
export const SNOWGLASS_ROUTES = ['snowPostGate','courierRibbon','shelterDrift','carvenStairs','avalanchLetter','kiteCable','underKiteSpan','thawSpur','sunHeliograph','sightlineWindow'] as const;
export type SnowglassRouteId = typeof SNOWGLASS_ROUTES[number];
type End = SnowglassRoomId|'frostSpire'|'observatory';
type Door = Omit<Passage,'link'|'to'> & {link:SnowglassRouteId;to:End};
type Chamber = Omit<Room,'passages'> & {passages:Door[]};
type Text = readonly [string,string,string];
const p=(x:number,y:number)=>({x,y});
const door=(link:SnowglassRouteId,x:number,y:number,to:End,u:number,v:number,requires?:Door['requires']):Door=>({link,at:p(x,y),to,spawn:p(u,v),...(requires?{requires}:{})});
export const isSnowglassRoom=(id:string):id is SnowglassRoomId=>(SNOWGLASS_ROOMS as readonly string[]).includes(id);
export const SNOWGLASS_GUIDE={
 snowglassPost:{name:['雪硝子の郵便宿','ゆきがらすの ゆうびんやど','Snowglass Post'],hint:['橙の屋根は稜線への速達路。青い風除けの先は吹きだまりの避難路。','だいだいの やねは おねへ。あおい かべの さきは ひなんみち。','Climb the copper roofs for the ridge express. The blue windbreak shelters the lower path.']},
 rimeRibbon:{name:['霜綾の轍道','しもあやの わだちみち','Rime Ribbon'],hint:['ざらめ雪の踊り場で足を止め、段になった硝子の轍を上へたどろう。','ゆきの たいらな ところで とまろう。こおりの だんを のぼるよ。','Follow the silver ruts uphill. The dark grit landings are good places to brake.']},
 driftHollow:{name:['風待ちの雪洞','かぜまちの せつどう','Windward Snow Shelter'],hint:['吹きだまりの底にも足場がある。中央の階段は標石、東は橋の下へ。','したにも あしばが あるよ。まんなかは ひょうせき、ひがしは はしの したへ。','The hollow has a safe bottom. Climb its middle marker or follow the east lip under the bridge.']},
 crystalSwitchback:{name:['折返しの標石','おりかえしの ひょうせき','Switchback Cairn'],hint:['三角の標石に沿って右、左、右。折返しの上で凧橋の綱が見える。','さんかくの しるしに そって、おれまがって のぼろう。うえに はしの つなが ある。','Follow the triangular markers right, left, then right to the kite-bridge cable.']},
 kiteViaduct:{name:['郵便凧の高架橋','ゆうびんだこの こうかきょう','Courier Kite Viaduct'],hint:['上は郵便凧の索道、下は整備橋。渡り損ねても点検路から登れる。','うえは たこの のりば。したは てんけんみち。おちても のぼれるよ。','Ride the mail-kite cradle above or cross the service bridge below. Both lead to the market.']},
 thawMarket:{name:['雪解けの露店街','ゆきどけの ろてんがい','Thaw Market'],hint:['雪解け水を集める日よけが飛び石になる。赤い大屋根の郵便口へ。','みせの やねを わたろう。あかい おおやねに ゆうびんぐちが あるよ。','Hop along the snow-catching awnings to reach the post slot on the red roof.']},
 summitRelay:{name:['山頂の伝光台','さんちょうの でんこうだい','Summit Heliograph'],hint:['反射鏡の段を登って観測所へ合図を返す。下の灯火から何度でも登れる。','かがみの だんを のぼると かんそくじょへ。したの ともしびから やりなおせるよ。','Climb the stepped reflectors to signal the observatory. The beacon below is a safe restart.']},
} satisfies Record<SnowglassRoomId,{name:Text;hint:Text}>;

// Existing world anchors. Both require the existing constellation chart so these new paths cannot bypass its story gate.
export const SNOWGLASS_CONNECTORS={
 frostSpire:door('snowPostGate',1001,155,'snowglassPost',141,516,'chart'),
 observatory:door('sightlineWindow',382,385,'summitRelay',1060,220,'chart'),
} satisfies Record<'frostSpire'|'observatory',Door>;
// Owned by greenhouse/tower modules: append their real gates only once their destinations exist.
export const SNOWGLASS_FUTURE_PORTS={
 greenhouse:{room:'thawMarket',at:p(1620,610),returnSpawn:p(1560,610)},
 lighthouse:{room:'summitRelay',at:p(1440,220),returnSpawn:p(1380,220)},
} as const;

export const SNOWGLASS_GEOMETRY:Record<SnowglassRoomId,Chamber>={
 snowglassPost:{width:1580,height:618,floor:516,save:p(240,516),platforms:[],
   oneWayPlatforms:[[314,470,173,14],[446,424,178,14],[594,380,190,14],[754,336,204,14],[925,296,302,16],
    [1214,344,155,12],[1325,390,148,12],[1392,444,124,12]],
   passages:[door('snowPostGate',78,516,'frostSpire',951,155),door('courierRibbon',1150,296,'rimeRibbon',142,618),door('shelterDrift',1490,516,'driftHollow',145,458)]},
 rimeRibbon:{width:2040,height:700,floor:618,save:p(236,618),platforms:[],
   // Small step rises form an uphill run without introducing unsupported diagonal collision.
   oneWayPlatforms:[[295,582,180,13],[441,546,187,13],[590,511,215,13],[769,475,201,13],[928,438,226,13],
    [1112,404,200,13],[1270,368,209,13],[1437,331,203,13],[1598,294,254,14],[1832,294,170,14],
    [1798,557,138,12],[1852,503,158,12],[1802,450,128,12],[1868,397,124,12],[1810,346,128,12]],
   passages:[door('courierRibbon',76,618,'snowglassPost',1090,296),door('carvenStairs',1920,294,'crystalSwitchback',145,766)]},
 driftHollow:{width:1410,height:720,floor:458,save:p(233,458),floorSegments:[[0,382],[1060,350]],platforms:[[359,632,728,42]],
   oneWayPlatforms:[[363,504,129,13],[436,546,127,13],[523,592,130,13],
    [817,589,134,13],[912,547,125,13],[1000,503,114,13],
    [617,583,149,13],[678,533,158,13],[598,486,148,13],[690,438,167,13],[782,392,174,13]],
   passages:[door('shelterDrift',77,458,'snowglassPost',1427,516),door('avalanchLetter',889,392,'crystalSwitchback',800,578),
    door('underKiteSpan',1317,458,'kiteViaduct',146,586)]},
 crystalSwitchback:{width:1090,height:866,floor:766,save:p(251,766),platforms:[],
   oneWayPlatforms:[[302,719,192,12],[465,672,180,12],[617,625,177,12],[751,578,202,14],
    [608,531,188,12],[455,484,181,12],[305,437,184,12],[170,390,166,14],
    [288,343,179,12],[441,296,180,12],[596,249,181,12],[746,202,269,15]],
   passages:[door('carvenStairs',77,766,'rimeRibbon',1857,294),door('avalanchLetter',889,578,'driftHollow',828,392),
    door('kiteCable',934,202,'kiteViaduct',146,320)]},
 kiteViaduct:{width:1910,height:682,floor:586,save:p(246,586),platforms:[],
   // A separated upper pier at each end and a stationary maintenance road beneath the cable.
   oneWayPlatforms:[[31,320,323,14],[344,320,185,14],[1370,320,230,14],[1568,366,135,12],[1670,413,133,12],[1776,458,107,12],
    [246,535,134,12],[177,482,149,12],[94,429,164,12],[162,374,145,12],
    [1488,536,148,12],[1545,483,132,12],[1452,428,150,12],[1516,373,159,12]],
   movingPlatforms:[{from:p(504,320),to:p(1375,320),width:129,period:548}],
   passages:[door('kiteCable',78,320,'crystalSwitchback',871,202),door('underKiteSpan',78,586,'driftHollow',1256,458),
    door('thawSpur',1810,586,'thawMarket',143,610)]},
 thawMarket:{width:1730,height:695,floor:610,save:p(248,610),platforms:[],
   oneWayPlatforms:[[301,562,182,13],[449,516,208,13],[621,470,177,13],[766,430,193,13],
    [943,430,134,13],[1112,430,138,13],[1280,430,255,13],
    [1200,566,175,12],[1343,520,171,12],[1430,474,136,12]],
   passages:[door('thawSpur',78,610,'kiteViaduct',1750,586),door('sunHeliograph',1465,430,'summitRelay',143,690)]},
 summitRelay:{width:1550,height:777,floor:690,save:p(243,690),platforms:[],
   oneWayPlatforms:[[300,643,150,12],[409,596,163,12],[522,549,168,12],[637,502,168,12],
    [753,455,192,12],[664,408,154,12],[753,361,164,12],[873,314,166,12],[985,267,171,12],
    [1014,220,482,15]],
   passages:[door('sunHeliograph',78,690,'thawMarket',1400,430),door('sightlineWindow',1138,220,'observatory',442,385)]},
};
// Stair treads: polished ruts keep momentum; pale snow/grit surfaces above are left at normal grip.
// In integration, feed snowglassTraction into the existing horizontal acceleration/deceleration branch, not vertical collision.
const ICY:Partial<Record<SnowglassRoomId,readonly Block[]>>={
 rimeRibbon:[...[0,1,3,4,6,7,9].map(i=>SNOWGLASS_GEOMETRY.rimeRibbon.oneWayPlatforms![i]),[740,618,550,8]],
 driftHollow:[[380,632,224,8],[835,632,211,8]],
 crystalSwitchback:[SNOWGLASS_GEOMETRY.crystalSwitchback.oneWayPlatforms![6]],
 kiteViaduct:[[540,586,787,10]],
};
export function snowglassTraction(id:string,feet:{x:number;y:number},boots:boolean,moving:boolean):number|undefined{
 if(!isSnowglassRoom(id)||!ICY[id]?.some(([x,y,w])=>Math.abs(feet.y-y)<.1&&feet.x>=x&&feet.x<x+w))return undefined;
 return boots?(moving?.53:.38):(moving?.27:.16);
}
export const SNOWGLASS_HABITATS={
 snowglassPost:[{id:'post-roof-hare',kind:'foldhare',x:851,y:336}],
 rimeRibbon:[{id:'ribbon-courier',kind:'nibkin',x:1689,y:294}],
 driftHollow:[{id:'drift-echo',kind:'wisp',x:659,y:486}],
 crystalSwitchback:[{id:'cairn-sentinel',kind:'bellback',x:239,y:390}],
 kiteViaduct:[{id:'kite-scout',kind:'wisp',x:980,y:586}],
 thawMarket:[{id:'market-scout',kind:'foldhare',x:1029,y:430}],
 summitRelay:[{id:'relay-watcher',kind:'bellback',x:900,y:455}],
} satisfies Record<SnowglassRoomId,{id:string;kind:keyof typeof FIELD_SPECIES;x:number;y:number}[]>;

