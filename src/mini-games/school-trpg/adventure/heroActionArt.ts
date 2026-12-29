import {battleCueDelay,type BattleArt,type BattleCue,type BattlePoint} from './battleFeedback';
import {quarterHitDelay} from './quarterMotion';
import {quarterHeroFacing,quarterHeroScreenFacing,type QuarterHeroFacing} from './quarterHeroFacing';

export const HERO_ACTIONS=['strike','cast','special','guard','evade','hurt','down','move'] as const;
export type HeroAction=typeof HERO_ACTIONS[number];
type Anchor=readonly [number,number];
/** Four rows follow the existing standing hero order N,E,S,W.  Each
 * column is the same animation moment in all rows. Feet are normalized
 * coordinates of the projected ground contact (not bottom of a weapon). */
export type HeroActionAtlas={
 file:string;sha256:string;cell:number;frames:readonly number[];
 feet:readonly (readonly Anchor[])[];standingFeet:readonly Anchor[];
 /** Omit for complete art; explicitly list accepted directions for partially verified art. */
 directions?:readonly QuarterHeroFacing[];
 /** Logical direction -> physical row; omit for identity. Unaccepted rows are still audited. */
 rows?:readonly QuarterHeroFacing[];
};
export type HeroActionCatalog=Readonly<Record<string,Partial<Record<HeroAction,HeroActionAtlas>>>>;
// Projection of the boot contact on the 256px standing cells, NE / SE / SW / NW.
const ground=(x:number,y:number):Anchor=>[x/256,y/256];
const standing:Record<string,Anchor[]>={
 m6:[ground(140,239),ground(114,239),ground(142,239),ground(108,239)],
 m5:[ground(145,234),ground(112,234),ground(140,234),ground(106,234)],
 m4:[ground(139,234),ground(118,233),ground(143,233),ground(117,234)],
 f3:[ground(136,223),ground(135,222),ground(120,222),ground(113,223)],
 m3:[ground(133,221),ground(125,222),ground(131,222),ground(123,221)],
 m2:[ground(131,221),ground(128,220),ground(128,220),ground(125,221)],
 f2:[ground(136,224),ground(135,222),ground(121,222),ground(120,224)],
 f1:[ground(142,216),ground(135,223),ground(124,223),ground(118,216)],
 m1:[ground(140,222),ground(127,222),ground(127,222),ground(116,222)],
};
function motion(id:string,action:HeroAction,sha256:string,frames:number[],offsets:number[][]):HeroActionAtlas{
 return {file:`sprites/frontier-quarter/hero-actions/${id}/${action}.webp`,cell:256,sha256,frames,standingFeet:standing[id],
  feet:offsets.map((row,i)=>row.map((x,j)=>ground(128+(i<2?x:-x),action==='down'&&j>=2?232:222)))};
}
export const HERO_ACTION_ATLASES:HeroActionCatalog={
 f3:{
  down:motion('f3','down','1927fd92a08deafac180cfaf6ac3f21951fd9b61e956c7277fc0546a7809f965',[55,52,60,105],[[4,3,0,0],[4,3,0,0],[4,3,0,0],[4,3,0,0]]),
  hurt:motion('f3','hurt','95556c51362e47e21573acda6c51caa39685641c132f7d3e457e0f02b845adcc',[27,61,49,39],[[3,8,3,3],[3,8,3,3],[3,8,3,3],[3,8,3,3]]),
  evade:motion('f3','evade','dcdfd790c3aba01f2b4085b48c6d2e42cbac24570ac2446a1f69703054cc7ba8',[32,43,62,39],[[6,7,9,6],[6,7,9,6],[6,7,9,6],[6,7,9,6]]),
  special:motion('f3','special','de3bfc170c9616e9ecaf61a8534d587a7ddb5ce527c24a1f255513dc7cc904ba',[40,48,78,44],[[5,5,-9,3],[5,5,-9,3],[5,5,-9,3],[5,5,-2,3]]),
  cast:motion('f3','cast','ce72aeb9467551c37d873da762a094ecc4cd4b135b93545b281601f2fc968ab6',[40,42,57,31],[[6,-1,-13,6],[6,-1,-13,6],[6,-1,-13,6],[6,-1,-13,6]]),
  strike:motion('f3','strike','c220cb2482d4ed2a491e3b6838bd4076c96de32c0eee693b001e3231ca509242',[42,50,72,46],[[5,1,-7,5],[5,1,-7,5],[5,1,-7,5],[5,1,-7,5]]),
 },
 m3:{
  down:motion('m3','down','8b28a0fafd403a580c75ac302cbe15b35847689d070e2a8c8e97e1a21fa97548',[55,52,60,105],[[4,3,0,0],[4,3,0,0],[4,3,0,0],[4,3,0,0]]),
  hurt:motion('m3','hurt','e181a874aaf584ef2cfd46930dce8c36af2d3d32766d64eb5bd15b7933a1243f',[27,61,49,39],[[3,8,3,3],[3,8,3,3],[3,8,3,3],[3,8,3,3]]),
  evade:motion('m3','evade','abbfcfbfb83a82360df85dfbeb1464128a799b0fc7e5637dd61d961ae39e03ae',[32,43,62,39],[[1,5,7,0],[1,5,7,0],[1,5,7,0],[1,5,7,0]]),
  special:motion('m3','special','45e73b293bc4b102b3f55f3d8032c768d2968f8f5c27a663621b822761f7ff30',[40,48,78,44],[[1,6,7,0],[1,6,7,0],[1,6,7,0],[1,6,7,0]]),
  cast:motion('m3','cast','6e7995c745b6db719e16aa8652a3db0c03d396d05f903731ad93b53d70145a66',[40,42,57,31],[[0,-2,-8,0],[0,-2,-8,0],[0,-2,-8,0],[0,-2,-8,0]]),
  strike:motion('m3','strike','d38ad7d82e73f9c933e90bf079f62049d5d4b8ae706b332422e4a5ed8e2af490',[42,50,72,46],[[1,-18,-32,1],[1,-18,-32,1],[1,-18,-32,1],[1,-18,-32,1]]),
 },
 m2:{
  down:motion('m2','down','567dd5d0c8c6e93165965998eab217213a21e43add470429538ce52d64c00b30',[55,52,60,105],[[4,3,0,0],[4,3,0,0],[4,3,0,0],[4,3,0,0]]),
  hurt:motion('m2','hurt','67ceead14af33c3cd7c14e8707545a5fbb959d3a669ac5ceae25cfc1e9aefba2',[27,61,49,39],[[3,8,3,3],[3,8,3,3],[3,8,3,3],[3,8,3,3]]),
  evade:motion('m2','evade','680208ba34e4afb0ccad33cff53e055669c4f6b409a20358eadbd240b201200a',[32,43,62,39],[[1,5,7,0],[1,5,7,0],[1,5,7,0],[1,5,7,0]]),
  special:motion('m2','special','3689719ed457dbabad5db9c52d67a1642a5145d6af3eb6d4cceb41bfaeb6cafd',[40,48,78,44],[[1,6,7,0],[1,6,7,0],[1,6,7,0],[1,6,7,0]]),
  cast:motion('m2','cast','d1e917ef999001d088ed5e61e16cb89fed9898cc4479a46ebcdaa20978c6e422',[40,42,57,31],[[0,-2,-8,0],[0,-2,-8,0],[0,-2,-8,0],[0,-2,-8,0]]),
  strike:motion('m2','strike','a871c8300f44e9264f3548c14154f1b96490b0b51b28b319d104d5806932456d',[46,48,71,45],[[-4,-23,-31,-4],[8,-9,-22,8],[-8,-9,-22,-8],[-4,-23,-31,-4]])},
 f2:{
  down:motion('f2','down','da39859e3170594afd2419644fe9ca5e2b8bb872a877408e6ca8d3a362db4854',[55,52,60,105],[[4,3,0,0],[4,3,0,0],[4,3,0,0],[4,3,0,0]]),
  hurt:motion('f2','hurt','df9644f8a8bf3dca835cd8fc2c74615d6f1a6e5516ecf0954c7a7ed53017140b',[27,61,49,39],[[3,8,3,3],[3,8,3,3],[3,8,3,3],[3,8,3,3]]),
  evade:motion('f2','evade','80872b5adf2618431c51686d7a2f8221b336f12ace9787388799eee76df84cf7',[32,43,62,39],[[6,7,9,6],[6,7,9,6],[6,7,9,6],[6,7,9,6]]),
  special:motion('f2','special','5bb806682fcd2973f494b928a6031482deda1cf825f4495d311be5c666ea02b4',[40,48,78,44],[[5,5,-9,3],[5,5,-9,3],[5,5,-9,3],[5,5,-9,3]]),
  cast:motion('f2','cast','e5b55faaa680fac8edafcbd58188586945fdd8c075d27338171c66649599aac8',[40,42,57,31],[[6,-1,-13,6],[6,-1,-13,6],[6,-1,-13,6],[6,-1,-13,6]]),
  strike:motion('f2','strike','b17f2cebe49b3c83b58aa8ec554eafe58bf04fdaf12f0af37865d951c2ca3e09',[46,48,71,45],[[6,0,-2,6],[5,1,-8,5],[5,1,-8,5],[6,0,-2,6]])},
 f1:{
  strike:motion('f1','strike','ed381f8c9c69ff5617fbf0e2e01d0646cc85e5093304df6134b705ffd25e8441',[45,52,72,41],[[4,3,-11,4],[4,3,-11,4],[4,3,-11,4],[4,3,-11,4]]),
  cast:motion('f1','cast','8b83d10403aa2e65bd1f6c3338cc524372057d2ecdfab05aec3be18bf9584d59',[40,42,57,31],[[5,3,-6,5],[5,3,-6,5],[5,3,-6,5],[5,3,-6,5]]),
  special:motion('f1','special','cd55f71aa0788940c95be36909388189c37fa271b1341d03ed3fac3823af2a24',[40,48,78,44],[[3,1,2,6],[3,1,2,6],[3,1,2,6],[3,1,2,6]]),
  evade:motion('f1','evade','63ea1108a5bdba95f5824e5e8329dbf19b468510c813feae65dc2f0bb10512a9',[32,43,62,39],[[4,6,8,3],[4,6,8,3],[4,6,8,3],[4,6,8,3]]),
  hurt:motion('f1','hurt','43a692f76b1fdbeb0dc86cc36875f23595b94fe66346cc041f966be61dd1a512',[27,61,49,39],[[4,7,6,3],[4,7,6,3],[4,7,6,3],[4,7,6,3]]),
  down:motion('f1','down','2a5cc5f88a735e003b501798fa37960fe1f0aee82c2c6c4f34d727eee8a7ae61',[55,52,60,105],[[4,4,0,0],[4,4,0,0],[4,4,0,0],[4,4,0,0]]),
 },
 m1:{
  strike:motion('m1','strike','fa258b8f8bf613cbe774ffbb1b8d14952633667171d4fa0491ffceee186089f3',[45,52,72,41],[[4,3,-2,4],[4,3,-2,4],[4,3,-2,4],[4,3,-2,4]]),
  cast:motion('m1','cast','f20f9622b97d897066e60cae0a7d3e7672225e4bc2d8436387acefb87a82c50c',[40,42,57,31],[[5,3,-6,5],[5,3,-6,5],[5,3,-6,5],[5,3,-6,5]]),
  special:motion('m1','special','732d27ec25c92b6586e7cba745aae370ad43eb1813bf52a658515d53126c00dc',[40,48,78,44],[[3,1,2,6],[3,1,2,6],[3,1,2,6],[3,1,2,6]]),
  evade:motion('m1','evade','d744214a3b98b5019305e2d35fb3b38186158487f125cbe3a775a4aab5ddeee0',[32,43,62,39],[[4,6,8,3],[4,6,8,3],[4,6,8,3],[4,6,8,3]]),
  hurt:motion('m1','hurt','e3e5b11b93b2c6814c4d5b5e58538c9ebb2273de462acdab546b888b02475f56',[27,61,49,39],[[4,7,6,3],[4,7,6,3],[4,7,6,3],[4,7,6,3]]),
  down:motion('m1','down','593a4ca49b86139dc4fde224111dfeb79c971b6775838464b072408db5840eb0',[55,52,60,105],[[4,4,0,0],[4,4,0,0],[4,4,0,0],[4,4,0,0]]),
 },
 // f4 is intentionally absent: its delivered RIFF was truncated. m4
 // uses independently measured boot-contact centroids from the actual atlas.
 m4:{
  strike:{
   file:'sprites/frontier-quarter/hero-actions/m4/strike.webp',
   sha256:'5e0caf7f275c75bad3ed1fee087c9b571702e446059889ba847775cb3998a2dd',
   cell:256,frames:[46,48,71,45],standingFeet:standing.m4,
   feet:[
    [ground(130,232),ground(114,232),ground(102,232),ground(130,232)],
    [ground(119,232),ground(118,232),ground(94,232),ground(119,232)],
    [ground(137,232),ground(139,232),ground(164,232),ground(137,232)],
    [ground(119,232),ground(133,232),ground(149,232),ground(119,232)],
   ],
  },
  evade:{
   file:'sprites/frontier-quarter/hero-actions/m4/evade.webp',
   sha256:'a2949a4ce294cc2528e7551fc30e00bef89efd18ae6e1f01b44a88ed3c44faf5',
   cell:256,frames:[32,43,62,39],standingFeet:standing.m4,
   feet:[
    [ground(138,232),ground(135,232),ground(128,231),ground(136,231)],
    [ground(121,232),ground(121,232),ground(120,232),ground(117,232)],
    [ground(140,232),ground(146,232),ground(152,231),ground(130,231)],
    [ground(113,231),ground(113,232),ground(133,231),ground(114,232)],
   ],
  },
  hurt:{
   file:'sprites/frontier-quarter/hero-actions/m4/hurt.webp',
   sha256:'5331f29d9c042fd14a271c226a652cab9781bb5b4fca598b6599c0841b93a87e',
   cell:256,frames:[27,61,49,39],standingFeet:standing.m4,
   feet:[
    [ground(139,232),ground(135,232),ground(133,232),ground(141,232)],
    [ground(113,232),ground(105,233),ground(103,233),ground(115,232)],
    [ground(149,232),ground(148,233),ground(147,232),ground(146,232)],
    [ground(114,232),ground(100,233),ground(109,232),ground(110,232)],
   ],
  },
  down:{
   file:'sprites/frontier-quarter/hero-actions/m4/down.webp',
   sha256:'c18e815da1a1914ced9af9d9ada24da28935ea156079547e2549c6de65b0a3a3',
   cell:256,frames:[55,52,60,105],standingFeet:standing.m4,
   feet:[
    [ground(146,233),ground(129,232),ground(156,231),ground(125,232)],
    [ground(106,233),ground(101,232),ground(157,232),ground(128,232)],
    [ground(147,232),ground(150,233),ground(108,231),ground(133,231)],
    [ground(111,232),ground(121,232),ground(126,231),ground(127,232)],
   ],
  },
 },
 m5:{
  strike:{
   file:'sprites/frontier-quarter/hero-actions/m5/strike.webp',
   sha256:'26345370cebe6352fbb067c4e00b0d701dfc0df3dec656544faa9eb0d42c101c',
   cell:256,frames:[46,48,71,45],standingFeet:standing.m5,
   feet:[
    [ground(145,232),ground(142,232),ground(120,232),ground(130,232)],
    [ground(116,232),ground(103,232),ground(147,232),ground(93,232)],
    [ground(139,232),ground(172,232),ground(112,232),ground(159,232)],
    [ground(111,232),ground(103,232),ground(128,233),ground(126,232)],
   ],
  },
  evade:{
   file:'sprites/frontier-quarter/hero-actions/m5/evade.webp',
   // NE row 0 replaced with verified back-right retake; all directions accepted.
   sha256:'121b2375dcc082041c8b28f414099341b3d813b2c5f5f9417aaf21a3ff55e292',
   cell:256,frames:[32,43,62,39],standingFeet:standing.m5,
   feet:[
    [ground(145,231),ground(144,231),ground(144,231),ground(145,231)],
    [ground(131,231),ground(124,232),ground(148,232),ground(136,232)],
    [ground(129,232),ground(126,232),ground(102,232),ground(130,232)],
    [ground(138,232),ground(108,231),ground(101,233),ground(118,232)],
   ],
  },
  cast:{
   file:'sprites/frontier-quarter/hero-actions/m5/cast.webp',
   // Physical rows SE, verified NW retake, SW, NE. All four accepted.
   rows:[3,0,2,1],
   sha256:'766cac85c63b5e0d392c3289bb6f3916c22daeaad0b109302de67f276e93b564',
   cell:256,frames:[42,44,49,45],standingFeet:standing.m5,
   feet:[
    [ground(121,232),ground(102,233),ground(102,233),ground(95,232)],
    [ground(105,231),ground(105,231),ground(105,231),ground(105,231)],
    [ground(128,232),ground(147,233),ground(149,232),ground(156,232)],
    [ground(137,232),ground(130,232),ground(122,232),ground(117,232)],
   ],
  },
  hurt:{
   file:'sprites/frontier-quarter/hero-actions/m5/hurt.webp',
   // Source rows SE, SW, NW, NE. NW has incompatible mid-recoil facing;
   // preserve the supplied original bytes, but use standing fallback for NW.
   rows:[3,0,1,2],directions:[0,1,2],
   sha256:'a34e9bc85493cd799dd4a517c50e68fce05f326859968d4a955db79049836227',
   cell:256,frames:[34,46,52,38],standingFeet:standing.m5,
   feet:[
    [ground(112,237),ground(104,238),ground(102,238),ground(110,238)],
    [ground(142,238),ground(91,238),ground(160,238),ground(144,238)],
    [ground(104,238),ground(92,237),ground(156,238),ground(104,238)],
    [ground(144,238),ground(148,238),ground(152,238),ground(147,238)],
   ],
  },
  down:{
   file:'sprites/frontier-quarter/hero-actions/m5/down.webp',
   // Physical rows SE, mixed SE-to-left, NW, NE. SW lacks a continuous
   // facing, so keep its original bytes but use correct standing fallback.
   rows:[3,0,1,2],directions:[0,1,3],
   sha256:'15f5f21776e398a2956d7b648fcef8f1af3c83dd8adbfabd9d4a8a7d7f44b806',
   cell:256,frames:[38,45,55,75],standingFeet:standing.m5,
   feet:[
    [ground(93,238),ground(93,238),ground(76,238),ground(93,237)],
    [ground(85,238),ground(110,237),ground(179,237),ground(154,237)],
    [ground(96,237),ground(103,238),ground(81,238),ground(127,238)],
    [ground(150,238),ground(90,237),ground(116,237),ground(120,238)],
   ],
  },
 },
 m6:{
  strike:{
   file:'sprites/frontier-quarter/hero-actions/m6/strike.webp',
   // Source physical rows SE, NE, SW, NW. All four are coherent.
   rows:[1,0,2,3],
   sha256:'b01d4d532d0e3f169939660f6f81d29a5a06f90ebe0a1b7bbc408f747d5d4d20',
   cell:256,frames:[46,48,71,45],standingFeet:standing.m6,
   feet:[
    [ground(107,238),ground(100,238),ground(94,238),ground(108,238)],
    [ground(137,238),ground(125,238),ground(117,238),ground(138,238)],
    [ground(148,238),ground(154,238),ground(164,238),ground(150,238)],
    [ground(106,238),ground(117,238),ground(127,238),ground(100,238)],
   ],
  },
  cast:{
   file:'sprites/frontier-quarter/hero-actions/m6/cast.webp',
   // Source physical rows SE, SE, SW, NW. NE lacks back-facing art.
   rows:[1,0,2,3],directions:[1,2,3],
   sha256:'0402ecc9f2e7fc929f442230b264dbc4cc5183338d24f93ed058bd7a4e100c66',
   cell:256,frames:[42,44,49,45],standingFeet:standing.m6,
   feet:[
    [ground(109,238),ground(101,238),ground(96,238),ground(100,238)],
    [ground(117,238),ground(100,238),ground(100,238),ground(102,238)],
    [ground(147,238),ground(155,238),ground(161,238),ground(154,238)],
    [ground(103,238),ground(120,238),ground(122,238),ground(117,238)],
   ],
  },
 },
};
const anchor=(v:unknown):v is Anchor=>Array.isArray(v)&&v.length===2&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1);
const validPortrait=(id:string)=>/^[fm](?:[1-9]|1\d|20)$/.test(id);
export function validHeroActionAtlas(portrait:string,action:HeroAction,a:unknown):a is HeroActionAtlas{
 if(!validPortrait(portrait)||!HERO_ACTIONS.includes(action)||!a||typeof a!=='object')return false;
 const r=a as Partial<HeroActionAtlas>,n=r.frames?.length??0;
 return r.file===`sprites/frontier-quarter/hero-actions/${portrait}/${action}.webp`&&
  (r.directions===undefined||(Array.isArray(r.directions)&&r.directions.length>0&&r.directions.length<=4&&new Set(r.directions).size===r.directions.length&&[...r.directions].every(d=>Number.isInteger(d)&&d>=0&&d<=3)))&&
  (r.rows===undefined||(Array.isArray(r.rows)&&r.rows.length===4&&new Set(r.rows).size===4&&[...r.rows].every(d=>Number.isInteger(d)&&d>=0&&d<=3)))&&
  typeof r.sha256==='string'&&/^[a-f0-9]{64}$/.test(r.sha256)&&
  [256,384,512].includes(r.cell??0)&&Array.isArray(r.frames)&&n>=2&&n<=8&&
  r.frames.every(w=>Number.isInteger(w)&&w>=20&&w<=1000)&&
  Array.isArray(r.standingFeet)&&r.standingFeet.length===4&&r.standingFeet.every(anchor)&&
  Array.isArray(r.feet)&&r.feet.length===4&&r.feet.every(row=>Array.isArray(row)&&row.length===n&&row.every(anchor));
}
export const heroActionDirectionAvailable=(atlas:HeroActionAtlas,direction:QuarterHeroFacing):boolean=>atlas.directions===undefined||atlas.directions.includes(direction);
export const heroActionPhysicalRow=(atlas:HeroActionAtlas,direction:QuarterHeroFacing):QuarterHeroFacing=>atlas.rows?.[direction]??direction;
export function registeredHeroAction(portrait:string,action:HeroAction,catalog:HeroActionCatalog=HERO_ACTION_ATLASES){
 const a=catalog[portrait]?.[action];return validHeroActionAtlas(portrait,action,a)?a:undefined;
}

type XY={x:number;y:number};
export type HeroActionClip={action:HeroAction;facing:QuarterHeroFacing;start:number;end:number;event:number};
const physical=new Set<BattleArt>(['slash','thrust','crush','arrow','riposte','breach','whirlwind','shadowStrike','faultLine','galePike','splitArrow']);
const finishers=new Set<BattleArt>(['whirlwind','shadowStrike','faultLine','galePike','splitArrow','cometfall','prismBolt','stormCircle','kilnBurst','archiveRay']);
const priority:Record<HeroAction,number>={move:0,strike:1,special:1,cast:1,guard:2,evade:3,hurt:4,down:5};
/** Pure presentation: actual cue outcomes only. Never creates events,
 * changes durations, resolves hits or modifies sound/save state. */
export function heroActionPlan(cue:BattleCue,facing:number,point:(p:BattlePoint)=>XY,hp:number):HeroActionClip[]{
 const clips:HeroActionClip[]=[];
 const heroDelta=cue.events.reduce((n,e)=>n+(e.to.side==='hero'?(e.hp??0):0),0);
 let runningHp=cue.ending?.hp??(hp-heroDelta),fallen=false;
 const fallback=quarterHeroFacing(facing);
 for(const [i,e] of cue.events.entries()){
  const fromHero=e.from.side==='hero',toHero=e.to.side==='hero';
  if(!fromHero&&!toHero)continue;
  const a=point(e.from),b=point(e.to),delay=battleCueDelay(cue,i);
  let action:HeroAction|undefined,start=delay,span=180,dir=fallback;
  if(fallen)continue;
  if(toHero&&e.hp)runningHp+=e.hp;
  const toward=(x:XY,y:XY)=>quarterHeroScreenFacing(y.x-x.x,y.y-x.y)??fallback;
  if(toHero&&(e.hp??0)<0){
   action=runningHp<=0?'down':e.outcome==='block'?'guard':'hurt';
   start+=quarterHitDelay(e.art,a,b);span=action==='down'?cue.duration-start:176;dir=toward(b,a);fallen=action==='down';
  }else if(e.outcome==='move'||e.outcome==='push'){
   if(toHero){action='move';dir=toward(a,b);}
  }else if(toHero&&!fromHero&&e.outcome==='miss'){
   action='evade';start+=quarterHitDelay(e.art,a,b);span=176;dir=toward(b,a);
  }else if(toHero&&!fromHero&&e.outcome==='block'){
   action='guard';start+=quarterHitDelay(e.art,a,b);span=176;dir=toward(b,a);
  }else if(fromHero){
   action=e.art==='guard'||e.art==='tideWard'||e.art==='riposte'&&toHero?'guard':finishers.has(e.art)?'special':physical.has(e.art)?'strike':'cast';
   span=physical.has(e.art)?210:170;dir=toward(a,b);
   if(e.sharedStep||clips.some(c=>c.action===action&&c.start<=start&&start<c.end&&cue.events[c.event].art===e.art))continue;
  }
  const end=Math.min(cue.duration,start+span);
  if(action&&Number.isFinite(start)&&end>start)clips.push({action,facing:dir,start,end,event:i});
 }
 return clips;
}
export function activeHeroAction(clips:readonly HeroActionClip[],elapsed:number){
 return clips.filter(c=>c.start<=elapsed&&elapsed<c.end)
  .sort((a,b)=>priority[b.action]-priority[a.action]||b.start-a.start||b.event-a.event)[0];
}
/** Frames follow supplied duration weights, scaled to the existing cue clip
 * window. Outer 256-unit hero carrier stays identical to the standing sprite. */
export function heroActionFrame(atlas:HeroActionAtlas,clip:HeroActionClip,elapsed:number){
 const progress=Math.min(1,Math.max(0,(elapsed-clip.start)/(clip.end-clip.start)));
 const total=atlas.frames.reduce((a,b)=>a+b,0);
 let col=atlas.frames.length-1,step=0;
 for(let i=0;i<atlas.frames.length;i++){step+=atlas.frames[i];if(progress*total<step){col=i;break;}}
 const row=heroActionPhysicalRow(atlas,clip.facing),foot=atlas.feet[row][col],base=atlas.standingFeet[clip.facing];
 return {col,row,x:(base[0]-foot[0])*256,y:(base[1]-foot[1])*256,
  cell:atlas.cell,width:atlas.cell*atlas.frames.length,height:atlas.cell*4};
}
