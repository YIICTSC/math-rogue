import type { Passage, Room } from './world.ts';

export const STARWIND_ROOMS=['starwindApron','lensGarden','gustBellwell','signalBattery','starwindLantern','skywatchLedge'] as const;
export const STARWIND_ROUTES=['greenhouseBeaconGate','lensCauseway','maintenanceSill','bellwellStair','batteryTrench','lighthouseRise','batteryBypass','skywatchBridge','summitBeaconReturn'] as const;
export type StarwindRoomId=typeof STARWIND_ROOMS[number];
export type StarwindRouteId=typeof STARWIND_ROUTES[number];
type Localized=readonly [ja:string,kana:string,en:string];
type StarwindLock='starwindCharge'|'starwindSummit';
type StarwindDoor=Omit<Passage,'to'|'link'|'requires'>&{to:StarwindRoomId|'summitRelay'|'windseedLoft';link:StarwindRouteId;requires?:StarwindLock|'belfryMemory'};
type StarwindRoom=Omit<Room,'passages'>&{passages:StarwindDoor[]};

export const STARWIND_GUIDE:Record<StarwindRoomId,{name:Localized;hint:Localized}>={
 starwindApron:{name:['灯影の波止場','ひかげの はとば','Starwind Dock'],
  hint:['風見の旗が並ぶ高い道は光庭へ。低い桟橋を進むと信号の蓄光室へ。','かざみの たかい みちは にわへ。ひくい はしは ひかりの へやへ。','Follow the wind vanes up to the lens garden, or stay on the dock for the signal battery.']},
 lensGarden:{name:['風見の光庭','かざみの ひかりにわ','Windglass Garden'],
  hint:['プリズムの棚を上ると風鐘の井。下の整備路なら蓄光室へ渡れる。','ひかりの たなは かぜの いどへ。したは ひかりの へやへ。','Climb the prism terraces for the bellwell, or take the ground path to the battery.']},
 gustBellwell:{name:['風鐘の吹抜井','かぜがねの ふきぬけい','Windbell Shaft'],
  hint:['待避棚の奥に動く鐘かご。かごの上の踊り場から、灯台へ向かおう。','うごく かごで のぼろう。うえの たなから とうだいへ。','Ride the bell cage and leave from the top platform for the lighthouse.']},
 signalBattery:{name:['信号の蓄光室','しんごうの ちっこうしつ','Signal Battery'],
  hint:['風鐘の井を訪ねると、奥の予備信号が灯り、灯台の足元へ近道できる。','かぜの いどへ いくと、しんごうが ついて とうだいに いける。','Exploring the bellwell lights the backup signal and opens the shortcut to the tower base.']},
 starwindLantern:{name:['星風灯台','ほしかぜ とうだい','Starwind Lighthouse'],
  hint:['見上げる先に塔の明かり。中央の昇降台に乗り、明滅する上段の灯りを目印に進もう。','まんなかの だいに のり、うえの あかりを めじるしに。','Ride the centre lift. Follow the high beacon lights to the last landing.']},
 skywatchLedge:{name:['空見の中継棚','そらみの ちゅうけいだな','Skywatch Ledge'],
  hint:['低い避難路は足場を外したときの帰り道。鏡の棚を上ると山頂の中継所へ出る。','したは もどりみち。かがみの たなを のぼると やまへ。','The low path catches missed jumps. The upper mirror ledges reconnect to the summit relay.']},
};
export const STARWIND_GATE_LABELS:Record<StarwindLock,Localized>={
 starwindCharge:['風鐘の井を見つけると開く','かぜの いどを みつけると ひらく','Opens after discovering the Windbell Shaft'],
 starwindSummit:['上の見張り棚を訪ねると開く','うえの みはりだなへ いくと ひらく','Opens after visiting the upper lookout'],
};
export function canOpenStarwind(progress:{belfryMemory:boolean;visited:readonly string[]},lock:StarwindLock){
 if(!progress.belfryMemory)return false;
 return lock==='starwindCharge' ? progress.visited.includes('gustBellwell')
   : progress.visited.includes('starwindLantern')&&progress.visited.includes('skywatchLedge');
}
const door=(link:StarwindRouteId,x:number,y:number,to:StarwindDoor['to'],sx:number,sy:number,requires?:StarwindDoor['requires']):StarwindDoor=>
 ({link,at:{x,y},to,spawn:{x:sx,y:sy},...(requires?{requires}:{})});

/** Separate chronological junctions, each using the portal placement of the region that owns it. */
export const STARWIND_CONNECTORS={
 windseedLoft:door('greenhouseBeaconGate',1470,250,'starwindApron',134,410,'belfryMemory'),
 summitRelay:door('summitBeaconReturn',1440,220,'skywatchLedge',1699,280,'starwindSummit'),
};
export const STARWIND_GEOMETRY:Record<StarwindRoomId,StarwindRoom>={
  starwindApron:{
   width:1800,height:490,floor:410,save:{x:224,y:410},platforms:[],
   oneWayPlatforms:[[362,369,153,12],[495,337,142,12],[621,305,151,12],[749,305,276,12],
    [1002,336,165,12],[1190,372,163,12],[1339,332,153,12],[1476,288,255,12]],
   passages:[
    door('greenhouseBeaconGate',82,410,'windseedLoft',1410,250),
    door('maintenanceSill',1257,410,'signalBattery',141,538),
    door('lensCauseway',1653,288,'lensGarden',138,540),
   ],
  },
  lensGarden:{
   width:2000,height:638,floor:540,save:{x:962,y:540},platforms:[],
   oneWayPlatforms:[[320,496,176,13],[472,455,183,13],[633,413,180,13],[791,370,184,13],[948,328,188,13],
    [1101,328,194,13],[1274,370,157,13],[1411,413,164,13],[1569,371,158,13],[1698,326,121,13],[1775,304,181,13],
    [1528,493,141,13],[1647,449,146,13]],
   passages:[
    door('lensCauseway',78,540,'starwindApron',1588,288),
    door('batteryTrench',1854,540,'signalBattery',1352,538),
    door('bellwellStair',1892,304,'gustBellwell',142,722),
   ],
  },
  gustBellwell:{
   width:900,height:790,floor:722,save:{x:185,y:722},platforms:[],
   oneWayPlatforms:[[100,669,166,12],[484,623,163,12],[626,576,148,12],[495,531,166,12],
    [628,485,156,12],[503,439,167,12],[480,393,168,12],[626,347,168,12],[546,302,194,12],
    [424,263,177,12],[578,239,159,12],[698,216,161,12]],
   movingPlatforms:[{from:{x:313,y:722},to:{x:313,y:263},width:126,period:365}],
   passages:[
    door('bellwellStair',80,722,'lensGarden',1833,304),
    door('lighthouseRise',801,216,'starwindLantern',145,1249),
   ],
  },
  signalBattery:{
   width:1420,height:630,floor:538,save:{x:708,y:538},platforms:[],
   oneWayPlatforms:[[906,493,144,12],[1036,450,151,12],[1149,406,153,12],[1220,360,172,12],
    [174,497,149,12],[305,454,156,12],[443,410,142,12],[565,410,221,12]],
   passages:[
    door('maintenanceSill',80,538,'starwindApron',1191,410),
    door('batteryTrench',1381,538,'lensGarden',1797,540),
    door('batteryBypass',1326,360,'starwindLantern',872,1249,'starwindCharge'),
   ],
  },
  starwindLantern:{
   width:1080,height:1320,floor:1249,save:{x:207,y:1249},platforms:[],
   oneWayPlatforms:[[106,1199,148,13],[532,1151,157,13],[666,1104,152,13],[810,1058,170,13],
    [662,1011,162,13],[528,964,157,13],[658,917,178,13],[811,870,161,13],[663,823,182,13],
    [529,776,163,13],[663,729,173,13],[811,682,161,13],[675,635,173,13],[544,588,153,13],
    [674,541,173,13],[817,494,173,13],[686,447,163,13],[579,400,165,13],[514,353,157,13],
    [447,278,183,13],[601,245,173,13],[753,213,230,13]],
   movingPlatforms:[{from:{x:318,y:1249},to:{x:318,y:278},width:143,period:650}],
   passages:[
    door('lighthouseRise',83,1249,'gustBellwell',744,216),
    door('batteryBypass',946,1249,'signalBattery',1266,360,'starwindCharge'),
    door('skywatchBridge',921,213,'skywatchLedge',136,520),
   ],
  },
  skywatchLedge:{
   width:1840,height:650,floor:520,save:{x:669,y:520},platforms:[],
   oneWayPlatforms:[[281,475,165,12],[427,431,171,12],[572,389,171,12],[711,344,172,12],[843,316,170,12],
    [992,316,153,12],[1115,354,171,12],[1256,393,163,12],[1388,348,147,12],[1515,306,143,12],[1627,280,181,12],
    [1226,474,146,12]],
   passages:[
    door('skywatchBridge',81,520,'starwindLantern',859,213),
    door('summitBeaconReturn',1751,280,'summitRelay',1380,220,'starwindSummit'),
   ],
  },
};
