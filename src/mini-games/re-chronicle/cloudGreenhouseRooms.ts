import type {Point,Room,Passage} from './world.ts';

export const GREENHOUSE_ROOMS=['cloudseedPorch','fogglassFernery','trellisChimney','cisternCanopy','blossomGantry','sunwheelBed','windseedLoft'] as const;
export const GREENHOUSE_ROUTES=['frostGardenGate','fernLens','trellisClasp','dewPipe','crownPipe','sapwheelLatch','pollenRun','sunwellRamp','seedReturn'] as const;
export type GreenRoom=typeof GREENHOUSE_ROOMS[number];
export const isGreenhouse=(id:string):id is GreenRoom=>(GREENHOUSE_ROOMS as readonly string[]).includes(id);
type Text=readonly [string,string,string];
type Exit=Omit<Passage,'link'|'to'|'requires'>&{link:typeof GREENHOUSE_ROUTES[number];to:GreenRoom|'thawMarket';requires?:'sapwheelLatch'|'seedReturn';};
const exit=(link:Exit['link'],x:number,y:number,to:Exit['to'],sx:number,sy:number,requires?:Exit['requires']):Exit=>({link,at:{x,y},to,spawn:{x:sx,y:sy},...(requires?{requires}:{})});
export const GREENHOUSE_CONNECTOR=exit('frostGardenGate',1620,610,'cloudseedPorch',150,470);
export const GREENHOUSE_WATERWHEEL={x:595,y:665} satisfies Point;
export const GREENHOUSE_GUIDE={
 cloudseedPorch:{name:['雲種の植栽玄関','くもたねの げんかん','Cloudseed Porch'],hint:['上のつる棚から煙突へ。下の硝子戸はシダ室へ続く。','うえの たなは えんとつへ。したの とびらは しだの へやへ。','Take the upper vine trellis into the chimney, or the lower glass door into the fernery.']},
 fogglassFernery:{name:['霧硝子のシダ室','きりがらすの しだしつ','Fogglass Fernery'],hint:['霧の底には苗床が続く。落ちても奥の段から土手に戻れる。','きりの そこに みちが ある。おくの だんで もどろう。','The planting trench is safe. Climb the beds at its far end to return to the bank.']},
 trellisChimney:{name:['吊りつるの通風筒','つりづるの つうふうとう','Trellis Chimney'],hint:['中央の種かごに乗るか、右のつる棚を登って天窓へ。','たねかごか みぎの つるを つかって うえへ。','Ride the seed basket or climb the eastern trellis to the skylight.']},
 cisternCanopy:{name:['樹冠の灌水槽','じゅかんの かんすいそう','Canopy Cistern'],hint:['底の銅の輪を調べ、水を通そう。右下の花運びの門が開く。','そこに ある わを しらべて みずを とおそう。','Turn the bronze wheel on the cistern floor to open the flower carriers’ gate.']},
 blossomGantry:{name:['花籠の渡り桟橋','はなかごの わたりさんばし','Blossom Gantry'],hint:['花運びの渡し籠は左右に往復する。待たずに下の作業道を通ることもできる。','かごは さゆうに うごくよ。したにも みちが ある。','The flower basket crosses the gap. The potters’ walkway below is another way through.']},
 sunwheelBed:{name:['陽輪の採種床','ようりんの さいしゅしょう','Sunwheel Seedbed'],hint:['日輪の受光棚をたどると、東の風種小屋に着く。','ひかりの あたる たなから ひがしの こやへ。','Follow the sun-facing tiers up to the seed loft in the east.']},
 windseedLoft:{name:['風種の屋根裏','かぜたねの やねうら','Windseed Loft'],hint:['足もとの扉は玄関への近道。種を干す高い棚をのぼると灯台へ出る。','したの みちは げんかんへ。うえの たなは とうだいへ。','The lower gate returns to the porch. Climb the seed-drying racks to reach the lighthouse.']},
} satisfies Record<GreenRoom,{name:Text;hint:Text}>;
export const GREENHOUSE_GEOMETRY={
 cloudseedPorch:{width:1420,height:585,floor:470,save:{x:245,y:470},platforms:[],
  oneWayPlatforms:[[315,426,190,12],[456,382,175,12],[578,338,189,12],[704,294,206,12],[857,250,270,12],[1100,295,140,12]],
  passages:[exit('frostGardenGate',86,470,'thawMarket',1560,610),exit('trellisClasp',1054,250,'trellisChimney',146,872),exit('fernLens',1339,470,'fogglassFernery',148,422),exit('seedReturn',690,470,'windseedLoft',270,510,'seedReturn')]},
 fogglassFernery:{width:1830,height:685,floor:422,save:{x:228,y:422},floorSegments:[[0,460],[1240,590]],platforms:[[448,600,824,24]],oneWayPlatforms:[[397,470,153,12],[517,520,168,12],[1003,551,150,12],[1100,506,153,12],[1188,463,162,12],[370,382,164,12],[481,339,160,12],[617,306,166,12],[758,278,143,12],[876,318,165,12],[1017,357,148,12],[1123,391,171,12]],
  passages:[exit('fernLens',79,422,'cloudseedPorch',1270,470),exit('dewPipe',1750,422,'cisternCanopy',148,665)]},
 trellisChimney:{width:920,height:972,floor:872,save:{x:237,y:872},platforms:[],oneWayPlatforms:[[570,828,170,12],[685,780,156,12],[563,733,177,12],[448,686,182,12],[562,639,183,12],[688,592,164,12],[552,545,195,12],[443,498,181,12],[535,451,175,12],[656,406,166,12],[518,360,185,12],[413,316,170,12],[515,273,183,12],[638,228,203,12],[322,268,205,12],[206,521,154,12]],
 movingPlatforms:[{from:{x:330,y:872},to:{x:330,y:268},width:132,period:480}],
 passages:[exit('trellisClasp',78,872,'cloudseedPorch',985,250),exit('crownPipe',785,228,'cisternCanopy',135,270)]},
 cisternCanopy:{width:1520,height:775,floor:665,save:{x:240,y:665},platforms:[],oneWayPlatforms:[[28,270,238,12],[225,319,178,12],[373,368,161,12],[495,417,179,12],[649,466,178,12],[799,515,162,12],[930,564,165,12],[1062,613,159,12]],
 passages:[exit('dewPipe',78,665,'fogglassFernery',1685,422),exit('crownPipe',75,270,'trellisChimney',719,228),exit('sapwheelLatch',1431,665,'blossomGantry',150,432,'sapwheelLatch')]},
 blossomGantry:{width:1740,height:655,floor:432,save:{x:257,y:432},floorSegments:[[0,525],[1045,695]],platforms:[[500,565,580,20]],oneWayPlatforms:[[480,479,137,12],[575,524,140,12],[895,520,155,12],[983,477,139,12],[1165,389,177,12],[1291,345,137,12],[1410,303,153,12]],
 movingPlatforms:[{from:{x:439,y:432},to:{x:1047,y:432},width:128,period:440}],
 passages:[exit('sapwheelLatch',78,432,'cisternCanopy',1366,665,'sapwheelLatch'),exit('pollenRun',1652,432,'sunwheelBed',147,584)]},
 sunwheelBed:{width:1510,height:685,floor:584,save:{x:244,y:584},platforms:[],oneWayPlatforms:[[313,539,162,12],[440,496,193,12],[590,454,171,12],[722,410,183,12],[869,365,189,12],[1014,321,177,12],[1155,278,231,12],[1102,541,147,12],[982,497,144,12],[866,453,149,12]],
 passages:[exit('pollenRun',78,584,'blossomGantry',1583,432),exit('sunwellRamp',1320,278,'windseedLoft',148,510)]},
 windseedLoft:{width:1560,height:625,floor:510,save:{x:395,y:510},platforms:[],oneWayPlatforms:[[527,463,174,12],[661,419,164,12],[791,375,161,12],[914,331,181,12],[1060,289,184,12],[1210,250,330,12]],
 passages:[exit('sunwellRamp',78,510,'sunwheelBed',1252,278),exit('seedReturn',210,510,'cloudseedPorch',622,470,'seedReturn')]},
} satisfies Record<GreenRoom,Omit<Room,'passages'>&{passages:Exit[]}>;
