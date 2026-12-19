import { DESTINATION_GEOMETRY,DESTINATION_PORTALS,isDestinationGate,canOpenDestinationGate,type DestinationGate } from './finalDistrictRegistry.ts';
import {ECHO_TRAIL_GEOMETRY,ECHO_TRAIL_CONNECTIONS,canUseEchoTrailGate,isEchoTrailGate,type EchoTrailGate} from './echoTrail.ts';
import { SPINE_GEOMETRY,SPINE_PORTALS,canOpenSpineGate,isSpineGate,type SpineGate } from './backstageSpineRegistry.ts';
import { FROST_CROWN_GEOMETRY } from './frostCrownRegistry.ts';
import { SNOWGLASS_CONNECTORS } from './snowglassRooms.ts';
import { canOpenStarwind } from './starwindLighthouseRooms.ts';
import { ALL_RELAYS, type ChronicleProgress, type RoomId, type RouteId } from './save.ts';
import { CANAL_VALVE, KILN_VALVE } from './forge.ts';
import { CASTLE_FLOOR, CASTLE_WIDTH } from './boundaryLight.ts';
import { CLASSROOM_FLOOR, CLASSROOM_WIDTH } from './classroomMemory.ts';
import { makeResonanceRooms } from './resonanceRooms.ts';
import { FLUME_REACH_GEOMETRY, FLUME_REACH_CONNECTORS, isFlumeWater } from './flumeReachRooms.ts';
import { MINE_GARDEN_GEOMETRY, MINE_GARDEN_CONNECTOR } from './mineGardenRooms.ts';
import { TIDE_ANNEX_GEOMETRY, TIDE_ANNEX_CONNECTORS, canOpenTideAnnexShortcut } from './tideAnnexRooms.ts';

export type Block = readonly [x: number, y: number, w: number, h: number];
export type Point = { x: number; y: number };
export type PassageRequirement = EchoTrailGate | 'leap' | 'sluice' | 'prism' | 'roots' | 'archive' | 'index' | 'lantern' | 'phase' | 'tide'
  | 'bell' | 'canal' | 'kiln' | 'warden' | 'boots' | 'chart' | 'lens' | 'boundaryMark' | 'gateWarden' | 'endEcho' | 'classroomMemory' | 'daybreak' | 'belfryMemory' | 'resonanceReturn' | 'tideAnnexLoop'|'sapwheelLatch'|'seedReturn'|'starwindCharge'|'starwindSummit'|SpineGate|DestinationGate;
export type MovingPlatform = {
  from: Point;
  to: Point;
  width: number;
  period: number;
};
export type Passage = {
  link: RouteId;
  at: Point;
  to: RoomId;
  spawn: Point;
  requires?: PassageRequirement;
};
export type Room = {
  width: number;
  floor: number;
  height?: number;
  climbWalls?: readonly Block[];
  oneWayPlatforms?: readonly Block[];
  movingPlatforms?: readonly MovingPlatform[];
  floorSegments?: readonly (readonly [x: number, width: number])[];
  platforms: Block[];
  save: Point;
  passages: Passage[];
  memory?: Point;
};
export const BASEMENT_GATE: Block = [1076, 115, 25, 185];
export const CHRONICLE_BODY_HEIGHT = 31;
export const CHRONICLE_HALF_BODY = 9;
export const PRISM_GATE: Block = [1338, 0, 28, 300];
export const AKARI_MEETING: Point = { x: 284, y: 300 };
export const WALL_KICK_MEMORY = { x: 414, y: 600 };
export const CANOPY_SEED = { x: 376, y: 54 };
export const LIBRARY_ARCHIVE = { x: 1018, y: 214 };
export const CITY_LANTERN = { x: 1190, y: 300 };
export const LANTERN_SWEEP = 78;
export const LANTERN_HEIGHT = 52;
export const LANTERN_SHOT = { offset: 20, speed: 7, ticks: 39 } as const;
export const PHASE_MEMORY = { x: 1301, y: 272 };
export const CLOCK_SHUTTER: Block = [1159, 144, 24, 138];
export const PHASE_GRATE: Block = [1396, 0, 27, 290];
export const CLOCK_GEAR_PERIOD = 168;
export const TIDE_MEMORY = { x: 918, y: 355 };
export const TEMPLE_EEL = { x: 1264, y: 433 };
export const TEMPLE_WATER: Block = [288, 152, 1236, 348];
export const TEMPLE_POCKETS: readonly Block[] = [[561, 196, 164, 117], [1361, 221, 129, 96]];
export const VAULT_WATER_LEFT=354;
export const VAULT_WATER_RIGHT=1325;
export const VAULT_LOW_WATER=414;
export const VAULT_HIGH_WATER=241;
const FROST_LOW_LEDGE:Block=[563,349,141,10];
const FROST_HIGH_LEDGE:Block=[729,301,178,13];
export const FROST_STEP_MEMORY={x:857,y:301};
export const FROST_ICE:readonly Block[]=[[334,390,182,12],FROST_LOW_LEDGE,FROST_HIGH_LEDGE,[965,390,196,12]];
const SPIRE_ICE: readonly Block[] = [[260,370,103,13],[570,261,123,13],[919,155,141,14],[1120,112,142,13]];
export function frostSurfaces(room: RoomId): readonly Block[] {
  return room==='permafrost'?FROST_ICE:room==='frostSpire'?SPIRE_ICE:[];
}
export const GRAVITY_WIDTH=1504;
export const GRAVITY_CEILING=84;
export const GRAVITY_FLOOR=380;
export const GRAVITY_SEAL={x:333,y:GRAVITY_FLOOR};
export const BALANCE_DIAL={x:1251,y:GRAVITY_FLOOR};
export const DIAL_RAY_HEIGHT=18;
export const DIAL_RAY_SPEED=8;
export const DIAL_RAY_DURATION=19;
export const STAR_RELAYS = [
  { x: 637, y: 207, bit: 1 },
  { x: 968, y: 281, bit: 2 },
] as const;

const resonanceRooms=makeResonanceRooms(CLASSROOM_FLOOR);
resonanceRooms.resonanceGallery.passages.push(TIDE_ANNEX_CONNECTORS.resonanceGallery);

export const ROOMS: Record<RoomId, Room> = {
  hall: {
    width: 1232, floor: 300, save: { x: 132, y: 300 },
    memory: { x: 380, y: 166 },
    passages: [
      { link: 'academy', at: { x: 1168, y: 300 }, to: 'court', spawn: { x: 109, y: 300 } },
      { link: 'hatch', at: { x: 999, y: 221 }, to: 'basement', spawn: { x: 125, y: 300 }, requires: 'leap' },
      { link: 'roots', at: { x: 568, y: 300 }, to: 'tree', spawn: { x: 925, y: 300 }, requires: 'roots' },
      { link: 'index', at: { x: 827, y: 300 }, to: 'library', spawn: { x: 1091, y: 214 }, requires: 'index' },
      { link: 'schoolReturn', at: { x: 443, y: 300 }, to: 'rememberedClassroom', spawn: { x: 1402, y: CLASSROOM_FLOOR }, requires: 'classroomMemory' },
    ],
    platforms: [[232, 254, 64, 11], [339, 166, 112, 12], [738, 252, 82, 12], [923, 221, 120, 12]],
  },
  court: {
    width: 1072, floor: 300, save: { x: 144, y: 300 },
    memory: { x: 930, y: 300 },
    passages: [
      { link: 'academy', at: { x: 68, y: 300 }, to: 'hall', spawn: { x: 1118, y: 300 } },
      { link: 'sluice', at: { x: 1017, y: 300 }, to: 'basement', spawn: { x: 1210, y: 300 }, requires: 'sluice' },
    ],
    platforms: [[228, 239, 101, 15], [393, 208, 76, 14], [877, 252, 123, 13]],
  },
  basement: {
    width: 1336, floor: 300, save: { x: 172, y: 300 },
    passages: [
      { link: 'hatch', at: { x: 75, y: 300 }, to: 'hall', spawn: { x: 950, y: 221 } },
      { link: 'sluice', at: { x: 1265, y: 300 }, to: 'court', spawn: { x: 974, y: 300 }, requires: 'sluice' },
      { link: 'drain', at: { x: 1174, y: 300 }, to: 'cavern', spawn: { x: 157, y: 300 }, requires: 'sluice' },
    ],
    platforms: [[371, 255, 77, 13], [490, 225, 69, 13], [655, 248, 53, 15], [838, 254, 62, 13]],
  },
  cavern: {
    width: 1520, floor: 300, save: { x: 220, y: 300 },
    passages: [
      { link: 'drain', at: { x: 92, y: 300 }, to: 'basement', spawn: { x: 1129, y: 300 }, requires: 'sluice' },
      { link: 'prism', at: { x: 1438, y: 300 }, to: 'tree', spawn: { x: 166, y: 300 }, requires: 'prism' },
    ],
    platforms: [[323, 250, 105, 11], [486, 226, 112, 13], [685, 253, 88, 12],
      [815, 226, 97, 14], [1009, 207, 135, 15], [1214, 226, 92, 14]],
  },
  tree: {
    width: 1072, floor: 300, save: { x: 218, y: 300 }, memory: { x: 683, y: 216 },
    passages: [
      { link: 'prism', at: { x: 100, y: 300 }, to: 'cavern', spawn: { x: 1396, y: 300 }, requires: 'prism' },
      { link: 'roots', at: { x: 980, y: 300 }, to: 'hall', spawn: { x: 622, y: 300 }, requires: 'roots' },
      { link: 'archive', at: { x: 775, y: 300 }, to: 'library', spawn: { x: 142, y: 600 }, requires: 'archive' },
    ],
    platforms: [[350, 254, 116, 14], [490, 252, 89, 14], [630, 216, 116, 16], [802, 254, 75, 12]],
    oneWayPlatforms: [[339, 54, 76, 10]],
    climbWalls: [[294, 45, 26, 151], [427, 56, 25, 150]],
  },
  library: {
    width: 1232, height: 640, floor: 600, save: { x: 210, y: 600 },
    passages: [
      { link: 'archive', at: { x: 82, y: 600 }, to: 'tree', spawn: { x: 730, y: 300 }, requires: 'archive' },
      { link: 'index', at: { x: 1159, y: 214 }, to: 'hall', spawn: { x: 885, y: 300 }, requires: 'index' },
      { link: 'elcionGate', at: { x: 935, y: 214 }, to: 'elcion', spawn: { x: 129, y: 300 }, requires: 'index' },
      { link: 'elcionReturn', at: { x: 1084, y: 214 }, to: 'elcion', spawn: { x: 1618, y: 300 }, requires: 'lantern' },
      ...SPINE_PORTALS.library,
    ],
    platforms: [[258, 551, 108, 13], [487, 550, 127, 14], [667, 479, 54, 14], [858, 214, 374, 18]],
    climbWalls: [[691, 162, 30, 331], [827, 214, 31, 386]],
  },
  elcion: {
    width: 1752, floor: 300, save: { x: 224, y: 300 },
    passages: [
      { link: 'elcionGate', at: { x: 76, y: 300 }, to: 'library', spawn: { x: 978, y: 214 } },
      { link: 'elcionReturn', at: { x: 1669, y: 300 }, to: 'library', spawn: { x: 1047, y: 214 }, requires: 'lantern' },
      { link: 'clockGate', at: { x: 1724, y: 300 }, to: 'clocktower', spawn: { x: 139, y: 500 }, requires: 'lantern' },
      { link: 'clockReturn', at: { x: 1562, y: 300 }, to: 'clocktower', spawn: { x: 1494, y: 272 }, requires: 'phase' },
    ],
    platforms: [[343, 252, 75, 13], [440, 210, 65, 12], [550, 139, 128, 14],
      [777, 205, 135, 12], [992, 240, 83, 12], [1309, 224, 100, 13], [1450, 174, 127, 14]],
    climbWalls: [[515, 137, 35, 163], [726, 164, 26, 100]],
  },
  clocktower: {
    width: 1680, height: 580, floor: 500, save: { x: 209, y: 500 },
    passages: [
      { link: 'clockGate', at: { x: 75, y: 500 }, to: 'elcion', spawn: { x: 1623, y: 300 } },
      { link: 'clockReturn', at: { x: 1555, y: 272 }, to: 'elcion', spawn: { x: 1515, y: 300 }, requires: 'phase' },
      { link: 'tideGate', at: { x: 1648, y: 272 }, to: 'temple', spawn: { x: 146, y: 500 }, requires: 'phase' },
      { link: 'tideReturn', at: { x: 1480, y: 272 }, to: 'temple', spawn: { x: 1518, y: 500 }, requires: 'tide' },
      { link: 'boundaryReturn', at: { x: 1092, y: 272 }, to: 'boundaryCastle', spawn: { x: 1367, y: 230 }, requires: 'boundaryMark' },
      ...SPINE_PORTALS.clocktower,
    ],
    platforms: [[425, 275, 221, 15], [1050, 272, 630, 18]],
    movingPlatforms: [
      { from: { x: 318, y: 468 }, to: { x: 318, y: 273 }, width: 108, period: 360 },
      { from: { x: 640, y: 270 }, to: { x: 944, y: 270 }, width: 110, period: 400 },
    ],
  },
  temple: {
    width: 1648, height: 540, floor: 500, save: { x: 218, y: 500 },
    passages: [
      { link: 'tideGate', at: { x: 77, y: 500 }, to: 'clocktower', spawn: { x: 1600, y: 272 } },
      { link: 'tideReturn', at: { x: 1587, y: 500 }, to: 'clocktower', spawn: { x: 1519, y: 272 }, requires: 'tide' },
      { link: 'vaultGate', at: { x: 1470, y: 445 }, to: 'tidalVault', spawn: { x: 139, y: 480 }, requires: 'tide' },
      { link: 'vaultShortcut', at: { x: 1519, y: 500 }, to: 'tidalVault', spawn: { x: 1279, y: 480 }, requires: 'bell' },
    ],
    platforms: [[510, 319, 61, 181], [1054, 0, 45, 397], [609, 314, 82, 12], [761, 419, 110, 11],
      [906, 386, 113, 11], [1215, 308, 122, 14]],
  },
  tidalVault: {
    width:1440,height:540,floor:480,save:{x:220,y:480},
    passages:[
      {link:'vaultGate',at:{x:74,y:480},to:'temple',spawn:{x:1432,y:448}},
      {link:'vaultShortcut',at:{x:1350,y:480},to:'temple',spawn:{x:1554,y:500},requires:'bell'},
      {link:'forgeEntry',at:{x:1409,y:480},to:'furnace',spawn:{x:133,y:340},requires:'bell'},
      TIDE_ANNEX_CONNECTORS.tidalVault,
    ],
    platforms:[[382,427,111,12],[569,392,105,14],[679,328,97,13],[698,395,86,12],
      [867,301,56,13],[1008,394,111,13],[1112,306,117,13],[1203,414,119,12]],
  },
  furnace:{
    width:1548,height:400,floor:340,save:{x:183,y:340},
    passages:[
      {link:'forgeEntry',at:{x:76,y:340},to:'tidalVault',spawn:{x:1385,y:480}},
      {link:'kilnEntry',at:{x:1480,y:340},to:'kiln',spawn:{x:132,y:360},requires:'canal'},
      {link:'kilnBypass',at:{x:279,y:340},to:'kiln',spawn:{x:1267,y:360},requires:'kiln'},
    ],
    platforms:[[298,291,127,13],[435,252,133,13],[575,257,128,13],[724,271,105,13],
      [849,291,85,12],[1083,266,97,14],[1224,233,81,14],[1348,274,80,12]],
  },
  kiln:{
    width:1450,height:420,floor:360,save:{x:222,y:360},
    passages:[
      {link:'kilnEntry',at:{x:77,y:360},to:'furnace',spawn:{x:1430,y:340},requires:'canal'},
      {link:'kilnBypass',at:{x:1320,y:360},to:'furnace',spawn:{x:329,y:340},requires:'kiln'},
      {link:'wardenEntry',at:{x:1406,y:360},to:'furnaceWarden',spawn:{x:137,y:360},requires:'kiln'},
    ],
    platforms:[[274,303,99,14],[505,295,111,14],[713,284,75,14],[890,275,86,15],[1044,267,89,14],[1238,282,109,13]],
  },
  furnaceWarden:{
    width:1430,height:420,floor:360,save:{x:204,y:360},
    passages:[
      {link:'wardenEntry',at:{x:77,y:360},to:'kiln',spawn:{x:1371,y:360}},
      {link:'frostGate',at:{x:1350,y:360},to:'permafrost',spawn:{x:141,y:390},requires:'warden'},
    ],
    platforms:[[349,314,99,12],[543,290,109,12],[783,298,55,13],[1059,302,121,13],[1217,282,101,14]],
  },
  permafrost:{
    width:1340,height:460,floor:390,save:{x:204,y:390},
    passages:[
      {link:'frostGate',at:{x:81,y:390},to:'furnaceWarden',spawn:{x:1299,y:360}},
      {link:'spireGate',at:{x:1220,y:223},to:'frostSpire',spawn:{x:140,y:421},requires:'boots'},
      {link:'starReturn',at:{x:1303,y:223},to:'observatory',spawn:{x:984,y:151},requires:'chart'},
    ],
    platforms:[FROST_LOW_LEDGE,FROST_HIGH_LEDGE,[1010,279,119,14],[1186,326,94,13],[1151,223,181,15]],
  },
  frostSpire:{
    width:1280,height:490,floor:421,save:{x:189,y:421},
    passages:[
      {link:'spireGate',at:{x:81,y:421},to:'permafrost',spawn:{x:1174,y:223}},
      {link:'starGate',at:{x:1221,y:112},to:'observatory',spawn:{x:137,y:385},requires:'boots'},
      SNOWGLASS_CONNECTORS.frostSpire,
    ],
    platforms:[SPIRE_ICE[0],[416,318,115,13],SPIRE_ICE[1],[745,208,115,13],SPIRE_ICE[2],SPIRE_ICE[3]],
  },
  observatory:{
    width:1324,height:450,floor:385,save:{x:189,y:385},
    passages:[
      {link:'starGate',at:{x:79,y:385},to:'frostSpire',spawn:{x:1162,y:112}},
      {link:'starReturn',at:{x:1045,y:151},to:'permafrost',spawn:{x:1258,y:223},requires:'chart'},
      {link:'gravityGate',at:{x:1262,y:385},to:'gravityGallery',spawn:{x:141,y:GRAVITY_FLOOR},requires:'chart'},
      SNOWGLASS_CONNECTORS.observatory,
    ],
    platforms:[[548,224,111,14],[802,151,288,16],[1119,260,106,12],[1008,303,99,13]],
  },
  gravityGallery:{
    width:GRAVITY_WIDTH,height:446,floor:GRAVITY_FLOOR,save:{x:187,y:GRAVITY_FLOOR},
    passages:[
      {link:'gravityGate',at:{x:83,y:GRAVITY_FLOOR},to:'observatory',spawn:{x:1207,y:385}},
      {link:'gravityReturn',at:{x:1431,y:GRAVITY_FLOOR},to:'observatory',spawn:{x:984,y:151},requires:'lens'},
      {link:'castleGate',at:{x:1322,y:GRAVITY_FLOOR},to:'boundaryCastle',spawn:{x:138,y:CASTLE_FLOOR},requires:'lens'},
    ],
    platforms:[[0,0,GRAVITY_WIDTH,GRAVITY_CEILING],[552,191,35,189],[829,84,35,177],[1038,221,32,159]],
  },
  boundaryCastle:{
    width:CASTLE_WIDTH,height:468,floor:CASTLE_FLOOR,save:{x:190,y:CASTLE_FLOOR},
    passages:[
      {link:'castleGate',at:{x:81,y:CASTLE_FLOOR},to:'gravityGallery',spawn:{x:1364,y:GRAVITY_FLOOR}},
      {link:'boundaryReturn',at:{x:1437,y:230},to:'clocktower',spawn:{x:1117,y:272},requires:'boundaryMark'},
      {link:'twinGate',at:{x:1255,y:230},to:'twinGate',spawn:{x:142,y:380},requires:'boundaryMark'},
      ...SPINE_PORTALS.boundaryCastle,
    ],
    platforms:[[327,335,104,13],[449,279,104,13],[506,230,120,14],
      [748,285,30,105],[833,230,123,15],[1150,254,36,136],[1185,230,305,16]],
  },
  twinGate:{
    width:1456,height:444,floor:380,save:{x:202,y:380},
    passages:[
      {link:'twinGate',at:{x:83,y:380},to:'boundaryCastle',spawn:{x:1202,y:230}},
      {link:'endGate',at:{x:1362,y:380},to:'memoryEnd',spawn:{x:143,y:390},requires:'gateWarden'},
    ],
    platforms:[[544,331,88,13],[649,302,200,14],[925,310,116,13],[1179,295,99,13]],
  },
  memoryEnd:{
    width:1350,height:468,floor:390,save:{x:204,y:390},
    passages:[
      {link:'endGate',at:{x:82,y:390},to:'twinGate',spawn:{x:1309,y:380}},
      {link:'classroomGate',at:{x:1090,y:288},to:'rememberedClassroom',spawn:{x:132,y:CLASSROOM_FLOOR},requires:'endEcho'},
    ],
    platforms:[[318,338,112,12],[486,284,129,13],[672,255,114,13],[807,236,129,15],[1020,288,136,12]],
  },
  rememberedClassroom:{
    width:CLASSROOM_WIDTH,height:468,floor:CLASSROOM_FLOOR,save:{x:153,y:CLASSROOM_FLOOR},
    floorSegments:[[0,305],[548,239],[1095,445]],platforms:[],
    passages:[
      {link:'classroomGate',at:{x:72,y:CLASSROOM_FLOOR},to:'memoryEnd',spawn:{x:1043,y:288}},
      {link:'schoolReturn',at:{x:1460,y:CLASSROOM_FLOOR},to:'hall',spawn:{x:496,y:300},requires:'classroomMemory'},
      {link:'belfryDoor',at:{x:1154,y:CLASSROOM_FLOOR},to:'echoBelfry',spawn:{x:194,y:300},requires:'daybreak'},
      {link:'resonanceReturn',at:{x:1390,y:CLASSROOM_FLOOR},to:'resonanceGallery',spawn:{x:877,y:412},requires:'resonanceReturn'},
    ],
  },
  echoBelfry:{
    width:1280,height:360,floor:300,save:{x:160,y:300},platforms:[],
    passages:[
      {link:'belfryDoor',at:{x:90,y:300},to:'rememberedClassroom',spawn:{x:1200,y:CLASSROOM_FLOOR}},
      {link:'resonanceGate',at:{x:1176,y:300},to:'resonanceWalk',spawn:{x:144,y:344},requires:'belfryMemory'},
    ],
  },
  ...resonanceRooms,
  ...TIDE_ANNEX_GEOMETRY,
  tideMarkFlume:{...TIDE_ANNEX_GEOMETRY.tideMarkFlume,passages:[...TIDE_ANNEX_GEOMETRY.tideMarkFlume.passages,FLUME_REACH_CONNECTORS.tideMarkFlume]},
  oreWeir:{...TIDE_ANNEX_GEOMETRY.oreWeir,passages:[...TIDE_ANNEX_GEOMETRY.oreWeir.passages,FLUME_REACH_CONNECTORS.oreWeir]},
  lanternMine:{...TIDE_ANNEX_GEOMETRY.lanternMine,passages:[...TIDE_ANNEX_GEOMETRY.lanternMine.passages,MINE_GARDEN_CONNECTOR]},
  ...FLUME_REACH_GEOMETRY,
  ...MINE_GARDEN_GEOMETRY,
  ...FROST_CROWN_GEOMETRY,
  ...SPINE_GEOMETRY,
  ...DESTINATION_GEOMETRY,
  ...ECHO_TRAIL_GEOMETRY,
};

// Append after original door order: older saves and overlapping-use priority remain stable.
for(const [room,doors] of Object.entries(DESTINATION_PORTALS)){
  const id=room as RoomId, old=ROOMS[id];ROOMS[id]={...old,passages:[...old.passages,...doors]};
}

for(const [room,door] of Object.entries(ECHO_TRAIL_CONNECTIONS)){
  const id=room as RoomId,old=ROOMS[id];ROOMS[id]={...old,passages:[...old.passages,door]};
}

export function isChronicleWater(room: RoomId, point: Point, vaultWater = VAULT_LOW_WATER, tick=0) {
  if(isFlumeWater(room,point,tick))return true;
  if(room==='tidalVault')return point.x>=VAULT_WATER_LEFT && point.x<VAULT_WATER_RIGHT && point.y-21>=vaultWater;
  if(room!=='temple')return false;
  const headY=point.y-21;
  const inside=([x,y,w,h]:Block)=>point.x>=x && point.x<x+w && headY>=y && headY<y+h;
  return inside(TEMPLE_WATER) && !TEMPLE_POCKETS.some(inside);
}
export function templeCurrent({ x, y }: Point) {
  return x > 1102 && y > 316 ? -.47 : .19;
}

export function movingPlatformAt({ from, to, width, period }: MovingPlatform, tick: number): Block {
  const phase = ((tick % period + period) % period) / period;
  const distance = 1 - Math.abs(2 * phase - 1);
  const t = Math.min(1, Math.max(0, (distance-.16)/.68));
  return [Math.round(from.x+(to.x-from.x)*t), Math.round(from.y+(to.y-from.y)*t), width, 12];
}

export function clockShutterAt(tick: number, player: Point): 'open' | 'warning' | 'closed' {
  const [x, y, w, h] = CLOCK_SHUTTER;
  const inGate = player.x > x-CHRONICLE_HALF_BODY && player.x < x+w+CHRONICLE_HALF_BODY
    && player.y > y && player.y-CHRONICLE_BODY_HEIGHT < y+h;
  const cycle=tick % CLOCK_GEAR_PERIOD;
  if (cycle < 76) return 'open';
  if (cycle < 99 || inGate) return 'warning';
  return 'closed';
}

export function canUsePassage(progress: ChronicleProgress, passage: Passage) {
  if(isEchoTrailGate(passage.requires))return canUseEchoTrailGate(progress,passage.requires);
  if(isDestinationGate(passage.requires))return canOpenDestinationGate(progress,passage.requires);
  if(isSpineGate(passage.requires))return canOpenSpineGate(progress,passage.requires);
  switch (passage.requires) {
    case 'leap': return progress.leap;
    case 'sluice': return progress.relays === ALL_RELAYS;
    case 'prism': return progress.prismDefeated;
    case 'roots':
    case 'archive': return progress.treeMemory;
    case 'index': return progress.archiveMemory;
    case 'lantern': return progress.lanternDefeated;
    case 'phase': return progress.phaseDash;
    case 'tide': return progress.tideBreath;
    case 'bell': return progress.bellDefeated;
    case 'canal': return (progress.forgeValves&CANAL_VALVE)!==0;
    case 'kiln': return (progress.forgeValves&KILN_VALVE)!==0;
    case 'warden': return progress.forgeWardenDefeated;
    case 'boots': return progress.frostStep;
    case 'chart': return progress.starChart;
    case 'lens': return progress.balanceLens;
    case 'boundaryMark': return progress.boundaryMark;
    case 'gateWarden': return progress.gateWardenDefeated;
    case 'endEcho': return progress.endEcho;
    case 'classroomMemory': return progress.classroomMemory;
    case 'daybreak': return progress.daybreak;
    case 'belfryMemory': return progress.belfryMemory;
    case 'sapwheelLatch': return progress.discovered.includes('sapwheelLatch');
    case 'seedReturn': return progress.visited.includes('windseedLoft');
    case 'starwindCharge': case 'starwindSummit': return canOpenStarwind(progress,passage.requires);
    case 'tideAnnexLoop': return canOpenTideAnnexShortcut(progress);
    case 'resonanceReturn': return progress.belfryMemory && progress.visited.includes('resonanceGallery');
    default: return true;
  }
}

export function lanternBeamEnd(x: number, face: -1 | 1) {
  const { offset, speed, ticks } = LANTERN_SHOT;
  const start = x + face * offset;
  const y = CITY_LANTERN.y - LANTERN_HEIGHT;
  let range = speed * ticks;
  for (const [bx, by, w, h] of ROOMS.elcion.platforms) {
    if (y < by || y >= by+h) continue;
    const distance = (face === 1 ? bx - start : start - bx - w);
    if (distance >= 0 && distance < range) range = distance;
  }
  return start + face * range;
}
