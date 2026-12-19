import {canOpenWalkwayCircuit} from './finalWalkwayRooms.ts';
import type {Block,Passage,Point,Room} from './world.ts';

export const ECHO_TRAIL_ROOMS=['echoTypeRain','echoGaugeWell','echoWaxRidge'] as const;
export const ECHO_TRAIL_ROUTES=['echoTrailEntry','echoTypeStair','echoGaugeCrest','echoWaxReturn'] as const;
export type EchoRoomId=typeof ECHO_TRAIL_ROOMS[number];
export type EchoRouteId=typeof ECHO_TRAIL_ROUTES[number];
export type EchoTrailGate='echoTrailReady'|'echoTypeFace'|'echoGaugeFace'|'echoWaxSeal';
export type EchoTrailAction='echoTrailTurn'|'echoTrailStamp';
export type EchoTrailNotice='echoTrailFront'|'echoTrailBack'|'echoTrailStamped'|`${EchoRoomId}Hint`;
type Words=readonly [ja:string,kana:string,en:string];
export type EchoTrailSaved={turned:EchoRoomId[];seal?:true};
type State={room:string;visited:readonly string[];discovered:readonly string[];daybreak:boolean;belfryMemory:boolean;echoTrail?:EchoTrailSaved};
export const isEchoRoom=(id:string):id is EchoRoomId=>(ECHO_TRAIL_ROOMS as readonly string[]).includes(id);
export const isEchoRoute=(id:string):id is EchoRouteId=>(ECHO_TRAIL_ROUTES as readonly string[]).includes(id);
export const isEchoTrailGate=(key?:string):key is EchoTrailGate=>!!key&&['echoTrailReady','echoTypeFace','echoGaugeFace','echoWaxSeal'].includes(key);
const place=(x:number,y:number):Point=>({x,y});
type Door=Omit<Passage,'link'|'to'|'requires'>&{link:EchoRouteId;to:EchoRoomId|'bellHomeLanding'|'crossingArchive';requires?:EchoTrailGate};
const gate=(link:EchoRouteId,x:number,y:number,to:Door['to'],a:number,b:number,requires?:EchoTrailGate):Door=>({link,at:place(x,y),to,spawn:place(a,b),...(requires?{requires}:{})});
export const ECHO_TRAIL_WORDS={
 echoTypeRain:['活字の雨棚','かつじの あまだな','Type-Rain Gallery'],
 echoTypeRainHint:['活字の並びが裏で階段になる。鏡を回し、上の出口へ。落ちても床に戻れる。','かがみを まわすと、かつじの かいだんが できるよ。','Turn the mirror so the hanging type becomes stairs. The floor catches missed jumps.'],
 echoGaugeWell:['影紐の水尺','かげひもの すいしゃく','Shadow Gauge'],
 echoGaugeWellHint:['裏写しでは水尺の重りが東へずれる。窪みをたどって天井側の踊り場へ。','うらで おもりが ずれる。うえの たなを めざそう。','The counterweights shift east in reflection. Follow the notches to the high landing.'],
 echoWaxRidge:['封蝋の稜線','ふうろうの りょうせん','Waxseal Ridge'],
 echoWaxRidgeHint:['裏にだけ続く稜線に封蝋の印。押印すると下の書架への帰り口が開く。','うらだけの たなに はんこ。おすと したの もどりみちが あくよ。','Reach the seal along the reflected ridge. It opens the way back to the archive below.'],
 echoTrailTurn:['表と裏を切り替える','おもてと うらを かえる','Turn the mirror'],
 echoTrailStamp:['封蝋に旅の印を押す','ふうろうに しるしを おす','Stamp the wax seal'],
 echoTrailFront:['表に戻した。地上の休息台と来た道はそのまま。','おもてに もどした。したの やすみばは そのまま。','Turned to the front. The rest point and return passage remain.'],
 echoTrailBack:['裏写しになった。金の目盛りが、渡れる足場に変わった。','うらに した。きんの めもりが あしばに なった。','The reflected marks now form solid ledges.'],
 echoTrailStamped:['封蝋を刻んだ。下の扉が帰路の書架につながった。','はんこを おした。したから しょかへ もどれるよ。','The wax seal connects the lower door to the Wayhome Archive.'],
} as const satisfies Record<EchoRoomId|EchoTrailAction|EchoTrailNotice,Words>;
export const ECHO_TRAIL_GATE_WORDS:Record<EchoTrailGate,Words>={
 echoTrailReady:['朝鐘の着地へ高低両経路を巡る','うえと したの みちを めぐる','Complete the First Bell circuit'],
 echoTypeFace:['活字の鏡を裏にする','かつじの かがみを うらにする','Turn the type-rack mirror'],
 echoGaugeFace:['水尺の鏡を裏にする','すいしゃくの かがみを うらにする','Turn the gauge mirror'],
 echoWaxSeal:['稜線の封蝋を刻む','うらの ふうろうに しるしを おす','Stamp the ridge wax seal'],
};
export const ECHO_TRAIL_MIRRORS={echoTypeRain:place(465,560),echoGaugeWell:place(360,850),echoWaxRidge:place(480,605)} as const;
export const ECHO_TRAIL_SEAL=place(1196,285);
export const ECHO_TRAIL_GEOMETRY:Record<EchoRoomId,Omit<Room,'passages'>&{passages:Door[]}>={
 echoTypeRain:{width:1510,height:658,floor:560,save:place(241,560),platforms:[],
  oneWayPlatforms:[[121,513,161,12],[241,467,170,12],[361,421,187,12],[489,374,181,12],[1220,203,244,13]],
  passages:[gate('echoTrailEntry',81,560,'bellHomeLanding',1038,438),gate('echoTypeStair',1396,203,'echoGaugeWell',145,850,'echoTypeFace')]},
 echoGaugeWell:{width:1200,height:948,floor:850,save:place(232,850),platforms:[],
  oneWayPlatforms:[[347,803,175,12],[482,756,174,13],[610,710,175,13],[503,664,182,12],[640,618,191,12],[963,434,197,13]],
  passages:[gate('echoTypeStair',80,850,'echoTypeRain',1330,203),gate('echoGaugeCrest',1100,434,'echoWaxRidge',146,605,'echoGaugeFace')]},
 echoWaxRidge:{width:1780,height:715,floor:605,save:place(236,605),platforms:[],
  oneWayPlatforms:[[351,559,176,13],[479,513,188,13],[617,467,184,13]],
  passages:[gate('echoGaugeCrest',80,605,'echoGaugeWell',1037,434),gate('echoWaxReturn',1686,605,'crossingArchive',1488,471,'echoWaxSeal')]},
};
export const ECHO_TRAIL_CONNECTIONS={
 bellHomeLanding:gate('echoTrailEntry',1090,438,'echoTypeRain',148,560,'echoTrailReady'),
 crossingArchive:gate('echoWaxReturn',1555,471,'echoWaxRidge',1623,605,'echoWaxSeal'),
} as const;
const FRONT={
 echoTypeRain:[[613,426,183,12],[759,474,189,12],[916,518,169,12]],
 echoGaugeWell:[[787,663,171,12],[921,710,177,12]],
 echoWaxRidge:[[775,513,169,12],[918,559,174,12]],
} as const satisfies Record<EchoRoomId,readonly Block[]>;
const REVERSE={
 echoTypeRain:[[637,332,176,12],[779,289,178,12],[923,246,184,13],[1081,203,158,13]],
 echoGaugeWell:[[779,572,169,12],[908,526,173,12],[824,480,185,13]],
 echoWaxRidge:[[756,421,180,13],[896,375,190,13],[1042,329,185,13],[1172,285,245,13]],
} as const satisfies Record<EchoRoomId,readonly Block[]>;
export const echoTrailDecks=(p:Pick<State,'room'|'echoTrail'>):readonly Block[]=>isEchoRoom(p.room)?(p.echoTrail?.turned.includes(p.room)?REVERSE:FRONT)[p.room]:[];
export const canExploreEchoTrail=(p:Pick<State,'daybreak'|'belfryMemory'|'visited'>)=>p.daybreak&&canOpenWalkwayCircuit(p);
const near=(a:Point,b:Point)=>Math.abs(a.x-b.x)<=34&&Math.abs(a.y-b.y)<24;
const mayStamp=(p:Pick<State,'visited'|'discovered'>)=>ECHO_TRAIL_ROOMS.every(id=>p.visited.includes(id))&&ECHO_TRAIL_ROUTES.slice(0,3).every(id=>p.discovered.includes(id));
export function canUseEchoTrailGate(p:State,key:EchoTrailGate){
 if(!canExploreEchoTrail(p))return false;
 if(key==='echoTrailReady')return true;
 if(key==='echoWaxSeal')return p.echoTrail?.seal===true&&mayStamp(p);
 return p.echoTrail?.turned.includes(key==='echoTypeFace'?'echoTypeRain':'echoGaugeWell')===true;
}
export function echoTrailAction(p:State,feet:Point,grounded:boolean):EchoTrailAction|undefined{
 if(!grounded||!isEchoRoom(p.room)||!canExploreEchoTrail(p))return;
 if(near(feet,ECHO_TRAIL_MIRRORS[p.room]))return 'echoTrailTurn';
 if(p.room==='echoWaxRidge'&&p.echoTrail?.turned.includes(p.room)&&!p.echoTrail.seal&&mayStamp(p)&&near(feet,ECHO_TRAIL_SEAL))return 'echoTrailStamp';
}
export function applyEchoTrailAction(p:State,action:EchoTrailAction,feet:Point,grounded:boolean):{notice:EchoTrailNotice;saved:EchoTrailSaved}|undefined{
 if(!isEchoRoom(p.room)||echoTrailAction(p,feet,grounded)!==action)return;
 const trail=p.echoTrail??{turned:[]},reversed=trail.turned.includes(p.room);
 if(action==='echoTrailStamp')return {notice:'echoTrailStamped',saved:{...trail,seal:true}};
 const turned=reversed?trail.turned.filter(id=>id!==p.room):[...trail.turned,p.room];
 return {notice:reversed?'echoTrailFront':'echoTrailBack',saved:{...trail,turned}};
}
export function restoreEchoTrail(raw:unknown,p:Pick<State,'visited'|'daybreak'|'belfryMemory'|'discovered'>):EchoTrailSaved|undefined{
 if(!raw||typeof raw!=='object'||!canExploreEchoTrail(p))return;
 const s=raw as Partial<EchoTrailSaved>,turned=ECHO_TRAIL_ROOMS.filter(id=>Array.isArray(s.turned)&&s.turned.includes(id)&&p.visited.includes(id));
 const seal=s.seal===true&&mayStamp(p);
 return turned.length||seal?{turned,...(seal?{seal:true}:{})}:undefined;
}
export function validEchoTrailSave(version:number,p:State){
 const rooms=ECHO_TRAIL_ROOMS.filter(id=>p.visited.includes(id)),found=ECHO_TRAIL_ROUTES.filter(id=>p.discovered.includes(id));
 if(!rooms.length&&!found.length&&!isEchoRoom(p.room))return true;
 if(version<24||!canExploreEchoTrail(p))return false;
 const has=(r:string)=>p.visited.includes(r),link=(d:string)=>found.includes(d as EchoRouteId);
 if(!has('bellHomeLanding')||!link('echoTrailEntry'))return false;
 if(has('echoGaugeWell')&&(!has('echoTypeRain')||!link('echoTypeStair')))return false;
 if(has('echoWaxRidge')&&(!has('echoGaugeWell')||!link('echoGaugeCrest')))return false;
 if(link('echoTypeStair')&&!has('echoTypeRain')||link('echoGaugeCrest')&&!has('echoGaugeWell'))return false;
 if(link('echoWaxReturn')&&(!has('echoWaxRidge')||!p.echoTrail?.seal||!mayStamp(p)))return false;
 return !isEchoRoom(p.room)||has(p.room);
}
