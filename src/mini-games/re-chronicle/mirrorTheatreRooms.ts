import type {Passage,Room,Point} from './world.ts';
import type {FIELD_SPECIES} from './fieldEncounter.ts';

export const THEATRE_ROOMS=['mirrorFoyer','velvetWings','trapdoorCellar','goboBridge','flyLoft','whisperBox','afterimageStage'] as const;
export const THEATRE_ROUTES=['playbillStair','velvetTicket','cellarTicket','blackClockDoor','goboPrompt','counterweightFly','orchPitLift','catwalkAside','backCurtain','dressRehearsal','curtainCall','castleMatinee'] as const;
export type TheatreRoomId=typeof THEATRE_ROOMS[number];
export type TheatreRouteId=typeof THEATRE_ROUTES[number];
type External='library'|'clocktower'|'boundaryCastle';
type CurtainRule='theatreCurtain';
type Gate=Omit<Passage,'link'|'to'|'requires'>&{link:TheatreRouteId;to:TheatreRoomId|External;requires?:'belfryMemory'|CurtainRule};
type Stage=Omit<Room,'passages'>&{passages:Gate[]};
type Text=readonly [string,string,string];
const at=(x:number,y:number)=>({x,y});
const g=(link:TheatreRouteId,x:number,y:number,to:Gate['to'],u:number,v:number,requires?:Gate['requires']):Gate=>({link,at:at(x,y),to,spawn:at(u,v),...(requires?{requires}:{})});
export const isTheatreRoom=(id:string):id is TheatreRoomId=>(THEATRE_ROOMS as readonly string[]).includes(id);
export const THEATRE_GUIDE={
 mirrorFoyer:{name:['灯映りの玄関','ひうつりの げんかん','Lamplit Looking-Glass Foyer'],hint:['金の半券は袖幕へ。階段を下った青の半券は舞台下へ。','きんの けんは そでまく。あおい けんは ぶたいの したへ。','Take the gold ticket arch to the wings or the blue one below to the understage.']},
 velvetWings:{name:['別珍の袖幕','べっちんの そでまく','Velvet Wings'],hint:['影の回廊は舞台奥の早道。照明の階段は上の手すりへ通じる。','かげのみちは ぶたいの おくへ。ひかりの だんは うえへ。','Follow the dark aisle backstage or climb the lit treads for the lighting bridge.']},
 trapdoorCellar:{name:['せり上がりの奈落','せりあがりの ならく','Trapdoor Cellar'],hint:['時計塔口は地下の西。せり台は橋の裏へ、東の通路は吊り物の底へ。','ちかの にしは とけいとう。うごく ゆかで はしの うらへ。','The clock door is below on the west. Ride the trap up to the bridge, or walk east to the rigging.']},
 goboBridge:{name:['影型の照明橋','かげがたの しょうめいきょう','Gobo Bridge'],hint:['灯りの輪は東の桟敷に重なる。明暗にかかわらず足場は動かない。','ひかりの わが ひがしの さじきに かさなるよ。くらくても あしばは ある。','A spotlight crosses the east balcony. The solid treads remain when the beam moves away.']},
 flyLoft:{name:['吊景の舞台倉','つりけいの ぶたいぐら','Fly-Loft Warehouse'],hint:['二つの吊景の間を折り返して上へ。中段の幕の裏には小さな桟敷がある。','ふたつの えの あいだを のぼろう。まんなかの まくの うらに へやが あるよ。','Climb between the hanging backdrops. A concealed box sits behind the middle curtain.']},
 whisperBox:{name:['ひそひそ桟敷','ひそひそさじき','Whisper Box'],hint:['細いのぞき穴から上の照明橋と下の舞台袖が同時に見える。','のぞきあなから うえの はしと したの まくが みえるよ。','The old prompter’s peephole lines up the lighting bridge and the lower wings.']},
 afterimageStage:{name:['残像の千秋楽','ざんぞうの せんしゅうらく','Afterimage Finale'],hint:['奈落の奥と上段の吊景を抜けると、金の花道から境界城へ戻れる。','ならくと つりけいを たどると、きんの はなみちが しろへ つながるよ。','Visit the understage cellar and the fly loft, then take the gold runway back to the castle.']},
} satisfies Record<TheatreRoomId,{name:Text;hint:Text}>;
export const THEATRE_CONNECTORS={
 library:g('playbillStair',365,600,'mirrorFoyer',143,515,'belfryMemory'),
 clocktower:g('blackClockDoor',771,500,'trapdoorCellar',332,720,'belfryMemory'),
 boundaryCastle:g('castleMatinee',391,390,'afterimageStage',1302,414,'theatreCurtain'),
} satisfies Record<External,Gate>;
export const THEATRE_FUTURE_PORT={room:'afterimageStage',at:at(1620,610),returnSpawn:at(1560,610)} as const;
export const THEATRE_CURTAIN_HINT:Text=['舞台裏と最終舞台を訪ねると開く','ぶたいの うらと さいごの ぶたいへ いくと ひらく','Visit the cellar, fly loft and finale to unbar this exit'];
export function canOpenTheatreCurtain(p:{belfryMemory:boolean;visited:readonly string[]}){
 return p.belfryMemory&&['trapdoorCellar','flyLoft','afterimageStage'].every(id=>p.visited.includes(id));
}
// Every room has a daylight-readable physical route. Lighting/scanning rewards observation but is never mandatory for an exit.
export const THEATRE_GEOMETRY:Record<TheatreRoomId,Stage>={
 mirrorFoyer:{width:1670,height:670,floor:515,save:at(246,515),platforms:[],
  oneWayPlatforms:[[296,469,183,14],[450,423,194,14],[612,377,196,14],[778,331,211,14],[954,285,278,14],
   [1208,328,138,12],[1329,374,124,12],[1414,419,122,12],[1501,463,119,12]],
  passages:[g('playbillStair',76,515,'library',421,600),g('velvetTicket',1145,285,'velvetWings',145,595),g('cellarTicket',1572,515,'trapdoorCellar',145,720)]},
 velvetWings:{width:1940,height:700,floor:595,save:at(246,595),platforms:[],
  oneWayPlatforms:[[273,549,171,13],[412,503,188,13],[564,457,203,13],[733,411,185,13],[871,365,250,13],
   [1112,365,111,13],[1250,365,118,13],[1398,365,203,13],[1615,410,136,12],[1734,456,126,12],
   [1560,547,154,12],[1669,500,147,12]],
  passages:[g('velvetTicket',78,595,'mirrorFoyer',1090,285),g('goboPrompt',1528,365,'goboBridge',145,315),
    g('backCurtain',1858,595,'afterimageStage',145,610)]},
 trapdoorCellar:{width:1500,height:825,floor:720,save:at(518,720),platforms:[],
  movingPlatforms:[{from:at(620,720),to:at(620,355),width:144,period:388}],
  oneWayPlatforms:[[712,355,156,13],[842,310,164,13],[975,266,268,14],
   [1056,674,175,12],[1194,627,154,12],[1079,580,158,12],[1201,533,162,12],[1071,486,165,12],[1193,439,161,12],[1057,392,168,12],[1199,345,162,12],[1102,301,154,12]],
  passages:[g('cellarTicket',77,720,'mirrorFoyer',1510,515),g('blackClockDoor',270,720,'clocktower',830,500),
    g('orchPitLift',1172,266,'goboBridge',421,585),g('counterweightFly',1401,720,'flyLoft',144,838)]},
 goboBridge:{width:1760,height:685,floor:585,save:at(605,585),platforms:[],
  oneWayPlatforms:[[29,315,337,14],[360,315,182,14],[550,315,118,14],[701,315,145,14],[871,315,160,14],[1060,315,154,14],[1241,315,304,14],
   [231,535,138,12],[134,488,168,12],[76,440,145,12],[177,394,148,12],[90,350,153,12],
   [1103,538,161,12],[1229,491,165,12],[1361,444,167,12],[1235,400,163,12],[1343,355,159,12]],
  passages:[g('goboPrompt',78,315,'velvetWings',1466,365),g('orchPitLift',358,585,'trapdoorCellar',1110,266),
   g('catwalkAside',1460,315,'whisperBox',145,327)]},
 flyLoft:{width:1110,height:938,floor:838,save:at(247,838),platforms:[],
  oneWayPlatforms:[[294,792,171,12],[425,746,179,12],[563,700,185,12],[703,654,202,12],[769,608,244,12],
   [636,562,177,12],[505,516,168,12],[373,470,180,12],[228,424,188,12],[120,378,175,12],
   [256,332,177,12],[395,286,185,12],[541,240,187,12],[689,194,284,14]],
  passages:[g('counterweightFly',77,838,'trapdoorCellar',1345,720),g('dressRehearsal',929,608,'whisperBox',1350,558),g('curtainCall',903,194,'afterimageStage',148,274)]},
 whisperBox:{width:1510,height:670,floor:558,save:at(536,558),platforms:[],
  oneWayPlatforms:[[28,327,271,13],[286,370,167,13],[421,414,168,13],[549,458,174,13],[688,504,168,13],
    [212,512,153,13],[127,465,145,13],[71,418,145,13],[172,372,146,13]],
  passages:[g('catwalkAside',77,327,'goboBridge',1399,315),g('dressRehearsal',1428,558,'flyLoft',868,608)]},
 afterimageStage:{width:1760,height:730,floor:610,save:at(414,610),platforms:[],
  oneWayPlatforms:[[32,274,281,14],[283,320,162,13],[419,366,164,13],[555,412,166,13],[689,458,173,13],[832,505,166,13],[961,553,148,13],
   [1146,515,160,13],[1273,467,155,13],[1167,414,258,13],
   [250,562,142,12],[140,515,154,12],[61,468,169,12],[161,421,157,12],[81,374,156,12],[154,324,155,12]],
  passages:[g('backCurtain',79,610,'velvetWings',1796,595),g('curtainCall',79,274,'flyLoft',840,194),
   g('castleMatinee',1362,414,'boundaryCastle',448,390,'theatreCurtain')]},
};
// Stage lighting: deterministic shutter sweeps and tactile landmark shapes with stable reduced-motion poses.
// Optional scanner reveals the adjacent concealed connection, never a room name or a global unexplored map.
export const THEATRE_SEAMS={
 goboBridge:{at:at(1408,315),gate:'catwalkAside',icon:'slotted-disc'},
 flyLoft:{at:at(872,608),gate:'dressRehearsal',icon:'folded-velvet'},
} as const;
export function theatreSeamAt(id:string,feet:Point,scanning=false){
 const seam=THEATRE_SEAMS[id as keyof typeof THEATRE_SEAMS];
 if(!seam||Math.abs(feet.y-seam.at.y)>48||Math.abs(feet.x-seam.at.x)>(scanning?175:34))return null;
 return seam;
}
export function theatreSpotlightAt(id:TheatreRoomId,tick:number,motion=true){
 const r=THEATRE_GEOMETRY[id],seed=THEATRE_ROOMS.indexOf(id),phase=(motion?tick:70)+seed*29;
 const k=.5+.5*Math.sin(phase*Math.PI/170);
 return {x:Math.round(r.width*(.24+.52*k)),y:Math.round(r.floor*(.48+.23*k)),width:56+seed*3};
}
export const THEATRE_HABITATS={
 mirrorFoyer:[{id:'foyer-ticket',kind:'nibkin',x:852,y:331}],
 velvetWings:[{id:'wing-fold',kind:'foldhare',x:1002,y:365}],
 trapdoorCellar:[{id:'cellar-drum',kind:'bellback',x:1275,y:533}],
 goboBridge:[{id:'bridge-lamp',kind:'wisp',x:1427,y:444}],
 flyLoft:[{id:'fly-loft-paper',kind:'nibkin',x:435,y:470}],
 whisperBox:[{id:'whisper-hare',kind:'foldhare',x:772,y:504}],
 afterimageStage:[{id:'finale-mask',kind:'kilnrook',x:758,y:458}],
} satisfies Record<TheatreRoomId,{id:string;kind:keyof typeof FIELD_SPECIES;x:number;y:number}[]>;

