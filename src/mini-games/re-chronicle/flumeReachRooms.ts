import type { MovingPlatform, Passage, Point, Room } from './world.ts';

export const FLUME_REACH_ROOMS = ['rainGaugeDock','countertideLock','spillwayCistern','bellmouthDrain','saltglassBasin'] as const;
export type FlumeRoomId = typeof FLUME_REACH_ROOMS[number];
export const FLUME_REACH_ROUTES = ['tideStaffGate','caissonApproach','floatingSluice','spillwayGarden','cisternOverflow','siltSiphon','saltpanEscape'] as const;
export type FlumeRouteId = typeof FLUME_REACH_ROUTES[number] | 'saltglassFerry';
type FlumePassage = Omit<Passage,'to'|'link'> & {to:FlumeRoomId|'tideMarkFlume'|'oreWeir'|'canopyExchange';link:FlumeRouteId};
type FlumeRoom = Omit<Room,'passages'> & {passages:FlumePassage[]};
type Text = readonly [ja:string,kana:string,en:string];
export const FLUME_REACH_GUIDE:Record<FlumeRoomId,{name:Text;hint:Text}>={
 rainGaugeDock:{name:['雨量秤の船台','うりょうばかりの ふなだい','Pluviometer Dock'],
  hint:['水面の上は検潮用の桟橋。橋の下に潜ると別の排水路を見つけられる。','はしの うえは ふなだい。もぐると したにも みちが ある。','Follow the measuring wharf, or dive under it and look for the siphon.']},
 countertideLock:{name:['逆潮の閘室','さかしおの こうしつ','Countertide Lock'],
  hint:['右の浮き戸は水と一緒に上下する。船台に乗って戸を調べよう。','みぎの うく とびらは みずと いっしょに うごくよ。','Board the caisson on the right. Its gate rises and falls with the water.']},
 spillwayCistern:{name:['越流水の貯槽','えつりゅうすいの ちょそう','Spillway Cistern'],
  hint:['水門を下ると渡し庭へ。水の音のする中段には別の出口がある。','くだると にわへ。まんなかの だんには べつの でぐちが ある。','Drop down the spillway toward the garden. Listen for a side outlet halfway down.']},
 bellmouthDrain:{name:['鐘口の排水塔','かねぐちの はいすいとう','Bellmouth Drain'],
  hint:['水が引くと段々の作業棚が現れる。潮息で深く潜り、船台へも戻れる。','みずが ひくと たなが みえる。もぐれば ふなだいに もどれる。','When the water recedes, maintenance ledges emerge. The lower siphon returns to the dock.']},
 saltglassBasin:{name:['塩硝子の渡し庭','しおがらすの わたしにわ','Saltglass Ferry Garden'],
  hint:['浮き桟橋で葦を渡ろう。干潟に降りれば鉱脈の導水堰にも通じている。','うく はしで あしを わたろう。したの みちは せきに つながるよ。','Ride the ferry through the glass reeds, or descend to the mudflat for a path to the ore weir.']},
};
const at=(x:number,y:number):Point=>({x,y});
const gate=(link:FlumeRouteId,x:number,y:number,to:FlumePassage['to'],sx:number,sy:number,requires?:Passage['requires']):FlumePassage=>
 ({link,at:at(x,y),to,spawn:at(sx,sy),...(requires?{requires}:{})});
export const FLUME_REACH_CONNECTORS={
 tideMarkFlume:gate('tideStaffGate',1125,430,'rainGaugeDock',138,458),
 oreWeir:gate('saltpanEscape',710,550,'saltglassBasin',895,580,'tide'),
};
export const LOCK_CAISSON:MovingPlatform={from:at(690,582),to:at(690,322),width:180,period:480};
/** Same physical clock and dock dwells as movingPlatformAt; water never changes on hidden timers. */
export function flumeWaterSurface(room:string,tick:number):{left:number;right:number;y:number}|undefined{
 const phase=(((tick%480)+480)%480)/480;
 const travel=Math.max(0,Math.min(1,(1-Math.abs(2*phase-1)-.16)/.68));
 if(room==='countertideLock')return {left:408,right:890,y:Math.round(582-260*travel)};
 if(room==='bellmouthDrain')return {left:220,right:620,y:Math.round(883-215*(1-travel))};
 if(room==='rainGaugeDock')return {left:510,right:825,y:484};
 if(room==='spillwayCistern')return {left:968,right:1238,y:484};
 if(room==='saltglassBasin')return {left:507,right:1114,y:521};
}
export function isFlumeWater(room:string,feet:Point,tick:number):boolean{
 const w=flumeWaterSurface(room,tick); return !!w&&feet.x>=w.left&&feet.x<w.right&&feet.y-21>=w.y;
}
/** Keep atlas IDs static; use this for live drawing, discovery and interaction on the caisson. */
export function flumePassagesAt<T extends {link:string;at:Point;spawn:Point}>(room:string,base:T[],tick:number):T[]{
 if(room!=='countertideLock'&&room!=='spillwayCistern')return base;
 const y=flumeWaterSurface('countertideLock',tick)!.y;
 return base.map(p=>p.link!=='floatingSluice'?p:room==='countertideLock'?{...p,at:at(p.at.x,y)}:{...p,spawn:at(p.spawn.x,y)});
}
export const FLUME_REACH_GEOMETRY:Record<FlumeRoomId,FlumeRoom>={
 rainGaugeDock:{width:1440,height:616,floor:458,save:at(250,458),floorSegments:[[0,475],[850,590]],platforms:[[458,560,415,26]],
  oneWayPlatforms:[[403,412,152,12],[543,382,151,12],[684,382,123,12],[806,415,132,12],[457,510,87,12],[780,515,92,12]],
  passages:[gate('tideStaffGate',78,458,'tideMarkFlume',1065,430),gate('caissonApproach',1350,458,'countertideLock',137,582),gate('siltSiphon',641,560,'bellmouthDrain',626,920,'tide')]},
 countertideLock:{width:1140,height:700,floor:582,save:at(261,582),platforms:[],
  oneWayPlatforms:[[320,535,128,12],[423,489,117,12],[510,445,108,12],[392,398,124,12],[491,355,145,12],
   [588,322,104,12],[867,322,212,12],[941,372,144,12],[903,422,133,12],[947,475,140,12],[902,528,126,12]],
  movingPlatforms:[LOCK_CAISSON],
  passages:[gate('caissonApproach',80,582,'rainGaugeDock',1290,458),gate('floatingSluice',772,582,'spillwayCistern',141,272)]},
 spillwayCistern:{width:1500,height:660,floor:520,save:at(1320,520),platforms:[],
  oneWayPlatforms:[[28,272,227,12],[236,312,161,12],[383,350,151,12],[514,386,420,12],[912,430,132,12],
   [1035,474,132,12],[106,472,157,12],[153,422,137,12],[84,372,141,12],[49,323,148,12]],
  passages:[gate('floatingSluice',78,272,'countertideLock',813,582),gate('cisternOverflow',815,386,'bellmouthDrain',155,224),
   gate('spillwayGarden',1432,520,'saltglassBasin',1462,490)]},
 bellmouthDrain:{width:790,height:1030,floor:920,save:at(93,920),platforms:[],
  oneWayPlatforms:[[35,224,209,12],[185,270,159,12],[292,316,153,12],[410,362,146,12],[370,408,131,12],
   [270,454,149,12],[155,501,146,12],[202,549,154,12],[308,596,149,12],[419,640,156,12],[460,688,170,12],
   [389,735,165,12],[275,783,162,12],[203,829,165,12],[108,875,165,12]],
  passages:[gate('cisternOverflow',95,224,'spillwayCistern',752,386),gate('siltSiphon',684,920,'rainGaugeDock',703,560)]},
 saltglassBasin:{width:1620,height:640,floor:490,save:at(354,490),floorSegments:[[0,530],[1090,530]],platforms:[[500,580,631,23]],
  oneWayPlatforms:[[494,535,110,12],[610,511,112,12],[725,468,110,12],[837,426,115,12],[945,458,116,12],[1027,536,110,12]],
  movingPlatforms:[{from:at(426,490),to:at(1105,490),width:126,period:570}],
  passages:[gate('spillwayGarden',1522,490,'spillwayCistern',1390,520),gate('saltpanEscape',960,580,'oreWeir',765,550,'tide'),
   gate('saltglassFerry',78,490,'canopyExchange',1440,490)]},
};
