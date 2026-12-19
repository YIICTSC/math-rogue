import {meleeReach} from './chronicleCombat.ts';
import { folioStats } from './chronicleFieldJournal.ts';
import { activeScoreAbility, advanceScore, advanceScoreGlyphs, interactScoreSupply, newScorePlay, type ScoreInput, type ScorePlay } from './chronicleScorePlay.ts';
import { restoreScorePack, scoreSupplyAt } from './chronicleScorePack.ts';
import {applyEchoTrailAction,echoTrailAction,echoTrailDecks,isEchoRoom,isEchoRoute,type EchoTrailAction,type EchoTrailNotice} from './echoTrail.ts';
import {FINAL_ECHO_ROOM,FINAL_ECHO_LEDGES,applyFinalEchoAction,finalEchoAction,type FinalEchoScene,type FinalEchoAction,type FinalEchoNotice} from './finalEcho.ts';
import {finishRoomLesson,newRoomLesson,restoreRoomLesson,roomLessonAfterMove,roomLessonDamage} from './chronicleRoomLesson.ts';
import { restoreTechniqueJournal, recordTechniqueCast, studyTechniqueScore, techniquePlateAt, verifiedCastCue } from './chronicleTechniqueJournal.ts';
import { collectFinisherSeal,finisherLearned,finisherSealAt,type FinisherFxCue } from './chronicleFinisherSeals.ts';
import {rooftopMarketStallAt,isRooftopMarketRoom,type RooftopMarketRoomId} from './rooftopMarketRooms.ts';
import {isDestinationRoute,isDestinationGate} from './finalDistrictRegistry.ts';
import {applyMothLift,MOTH_LEDGE,MOTH_ROOM,mothStationAt,newLanternMoth,tickLanternMoth,toggleLanternMoth,type LanternMoth} from './lanternMoth.ts';
import {MOBILITY_ROOM,MOBILITY_BENCH,newMobility,toggleMobilityKit,mobilityHitbox,mobilitySolids,mobilityPlatforms,mobilitySpeed,applyMobility,finishMobility,type MobilityAction,type MobilityState} from './chronicleMobility.ts';
import {isSpineRoute,isSpineGate} from './backstageSpineRegistry.ts';
import { stepCompanion } from './chronicleCompanions.ts';
import { useSurveyReserve } from './chronicleSurveyKit.ts';
import { GREENHOUSE_WATERWHEEL } from './cloudGreenhouseRooms.ts';
import { snowglassTraction } from './snowglassRooms.ts';
import { isCrownRoute } from './frostCrownRegistry.ts';
import {dungeons2Profile,dungeons2Unlocked,isDungeons2Hero} from './dungeons2Guests.ts';
import type {HeroId} from './save.ts';
import { flumePassagesAt } from './flumeReachRooms.ts';
import { newFieldEncounter, strikeField, tickField, type FieldEncounter } from './fieldEncounter.ts';
import { getEquipmentStats, restoreFieldGear } from './fieldEquipment.ts';
import { CHRONICLE_TECHNIQUES, clearChronicleInput, newChronicleCombat, queueChronicleCombat, selectChronicleCombat,
  takeChronicleCast, tickChronicleCombat, type ChronicleCombat, type TechniqueDirection } from './chronicleCombat.ts';
import { CANTOR_CORE, CANTOR_FORK, CANTOR_LEFT, CANTOR_RIGHT, cantorBand, wakeCantor, tickCantor, strikeCantor, type EchoCantor } from './echoCantor.ts';
import { BELL_CORE, LAST_STAGE, bellColumns, wakeBell, tickLastBell, strikeLastBell, type LastBell } from './lastBell.ts';
import { CLASSROOM_FLOOR } from './classroomMemory.ts';
import { ALL_RELAYS, type ChronicleProgress, type RoomId } from './save.ts';
import { AKARI_MEETING, BASEMENT_GATE, CANOPY_SEED, CHRONICLE_BODY_HEIGHT, CHRONICLE_HALF_BODY as HALF_BODY,
  CITY_LANTERN, CLOCK_SHUTTER, LANTERN_HEIGHT, LANTERN_SHOT, LANTERN_SWEEP, LIBRARY_ARCHIVE, PHASE_GRATE, PHASE_MEMORY,
  BALANCE_DIAL, DIAL_RAY_DURATION, DIAL_RAY_HEIGHT, DIAL_RAY_SPEED, FROST_STEP_MEMORY, GRAVITY_SEAL, PRISM_GATE, ROOMS, STAR_RELAYS, TEMPLE_EEL, TIDE_MEMORY, WALL_KICK_MEMORY,
  canUsePassage, clockShutterAt, frostSurfaces, isChronicleWater, movingPlatformAt, templeCurrent, type Block, type Point } from './world.ts';
import { makePrism, PRISM_X, stepPrism, strikePrism, type Prism, type PrismStrike } from './boss.ts';
import { BELL_X, bellCoreY, makeTidalBell, stepTidalBell, strikeTidalBell, type TidalBell } from './tidalBoss.ts';
import { CANAL_HANDLE, CANAL_VALVE, KILN_GUARD, KILN_HANDLE, KILN_VALVE, forgeHazards, heatState } from './forge.ts';
import { WARDEN_CORE, WARDEN_HAND, WARDEN_REMOTE, WARDEN_STAR, WARDEN_WHEEL, canTurnWardenValve,
  makeFurnaceWarden, stepFurnaceWarden, strikeFurnaceWarden, turnWardenValve, type FurnaceWarden } from './forgeWarden.ts';
import { ORRERY_CONSOLES, STAR_CHART, starTideAt, type StarTide } from './starTide.ts';
import { BOUNDARY_MARK, CASTLE_CONTROLS, CASTLE_SHUTTER, EAST_BRIDGE, WEST_BRIDGE, boundaryLightAt } from './boundaryLight.ts';
import { END_ECHO, GATE_CORE, GATE_SWITCH, makeGateWarden, stepGateWarden, strikeGateWarden, type GateWarden } from './gateWarden.ts';
import { CLASSROOM_DESKS, CLASSROOM_EAST_VEIL, CLASSROOM_NOTEBOOK, CLASSROOM_SWITCHES,
  CLASSROOM_WEST_VEIL, CLASSROOM_WRECKAGE, type ClassroomPhase } from './classroomMemory.ts';
export { ROOMS } from './world.ts';

export const VIEW_WIDTH = 640;
export const VIEW_HEIGHT = 360;
export const PORTRAIT_WIDTH = 336;
export const TICK_RATE = 60;
const RUN_SPEED = 3.25;
const JUMP_SPEED = -8.7;
const GRAVITY = .50;
export const FULL_HEALTH = 5;
export const FULL_AIR = 420;
const WALL_RISE = -10.65;
const WALL_PUSH = 5.8;
export const maxChronicleHealth = (progress: ChronicleProgress) => FULL_HEALTH + Number(progress.canopySeed) + Number(progress.balanceLens) + folioStats(progress).health;

export type Command = 'left' | 'right' | 'jump' | 'dive' | 'attack' | 'dash' | 'interact' | 'swap';
export type Input = {
  direction: -1 | 0 | 1;
  heldJump: boolean;
  dive: boolean;
  jump: boolean;
  attack: boolean;
  dash: boolean;
  interact: boolean;
  swap: boolean;
  commandDirection?: TechniqueDirection | null;
  technique?: boolean;
  mobility?: MobilityAction;
  score?:ScoreInput;
};
export const neutralInput: Input = {
  direction: 0, heldJump: false, dive: false, jump: false, attack: false, dash: false, interact: false, swap: false,
};

type Actor = Point & {
  vx: number; vy: number; gravity: 1|-1; face: -1 | 1; grounded: boolean; hearts: number;
  stride: number; landing: number;
  air: number;
  swimming: boolean;
  coyote: number; jumpBuffer: number; usedLeap: boolean; usedDash: boolean;
  wallSide: -1 | 0 | 1; lastWall: -1 | 0 | 1; wallGrace: number; kickLock: number;
  dash: number; attack: number; swingConnected: boolean; invulnerable: number; hurt: number;
};
type Guardian = Point & {
  kind: 'academy' | 'root' | 'lantern' | 'reef' | 'kiln' | 'dial';
  hp: number; phase: 'watch' | 'charge' | 'lunge' | 'rest'; timer: number; face: -1 | 1; hit: number;
  strike?: 'sweep' | 'beam';
};
export type Notice = EchoTrailNotice | FinalEchoNotice | 'finisherLearned' | 'finisherLocked' | 'techniqueRead' | `${RooftopMarketRoomId}MarketLore` | 'seedWheelOpen' | 'seedWheelClosed' | 'bellwellClosed' | 'leap' | 'memory' | 'locked' | 'saved' | 'defeat' | 'guardian' | 'lessonShieldReady' | 'lessonShieldUsed'
  | 'hatchLocked' | 'sluiceLocked' | 'joined' | 'relay' | 'sluice' | 'rootDefeated'
  | 'prismLocked' | 'rootsLocked' | 'prismBroken' | 'prismDefeated' | 'treeMemory'
  | 'archiveLocked' | 'indexLocked' | 'lanternLocked' | 'phaseLocked' | 'wallKick' | 'archiveMemory'
  | 'canopySeed' | 'lanternDefeated' | 'phaseDash' | 'tideBreath' | 'tideLocked' | 'reefDefeated'
  | 'bellLocked' | 'bellFlood' | 'bellDefeated' | 'canalCooled' | 'kilnCooled' | 'canalLocked' | 'kilnLocked' | 'remoteValve' | 'kilnDefeated'
  | 'wardenCooling' | 'wardenSplit' | 'wardenDefeated' | 'wardenLocked' | 'wardenRemote' | 'frostStep' | 'bootsLocked' | 'chartLocked' | 'starChart' | 'tideSwitched' | 'gravitySeal' | 'lensLocked' | 'balanceLens' | 'castleWestLit' | 'castleEastLit' | 'castleUnlit' | 'boundaryLocked' | 'boundaryMark' | 'gateLocked' | 'gateReflected' | 'gateSplit' | 'gateDefeated' | 'endEcho'
  | 'echoLocked' | 'classroomLocked' | 'notebookRestored' | 'daybreakLocked' | 'cantorAwake' | 'cantorGuard' | 'belfryMemory' | 'belfrySealLocked' | 'resonanceReturnLocked' | 'renJoined';
type Projectile = Point & { vx: number; life: number; age?:number; guestColor?:number };

export type Interaction = EchoTrailAction | FinalEchoAction | 'finisherSeal' | 'studyTechnique' | 'scoreSupply' | 'mobilityBench' | 'readMarketStall' | 'turnSeedValve' | 'seedWheelClosed' | 'bellwellClosed' | 'rest' | 'passage' | 'hatch' | 'shortcut' | 'locked' | 'leap' | 'memory'
  | 'recruit' | 'hatchLocked' | 'sluiceLocked' | 'prismLocked' | 'rootsLocked' | 'treeMemory'
  | 'archiveLocked' | 'indexLocked' | 'lanternLocked' | 'phaseLocked' | 'wallKick' | 'archiveMemory' | 'canopySeed' | 'phaseDash'
  | 'tideBreath' | 'tideLocked' | 'bellLocked' | 'canalValve' | 'canalLocked' | 'kilnLocked' | 'remoteValve'
  | 'wardenWheel' | 'wardenRemote' | 'wardenLocked' | 'frostStep' | 'bootsLocked' | 'chartLocked' | 'starChart' | 'turnOrrery' | 'gravitySeal' | 'flipGravity' | 'lensLocked' | 'turnPrism' | 'boundaryMark' | 'boundaryLocked' | 'gateLocked' | 'gateSwitch' | 'endEcho'
  | 'echoLocked' | 'classroomLocked' | 'turnClassroom' | 'classroomMemory' | 'schoolReturn' | 'ringBell' | 'daybreakLocked' | 'tuneBelfry' | 'belfrySealLocked' | 'resonanceReturnLocked' | 'recruitRen';
type Burst = Point & { kind: 'spark' | 'shatter' | 'hurt' | 'star' | 'swap' | 'guard' | 'kick' | 'phase' | 'bubble' | 'gravity'; age: number };
export type Game = {
  mobility:MobilityState;
  lessonsEnabled:boolean;
  finisherTraining:boolean;
  finisherFx:FinisherFxCue|null;
  finisherReward?:FinisherFxCue['hero'];
  lanternMoth:LanternMoth;
  progress: ChronicleProgress;
  field:FieldEncounter;
  score:ScorePlay;
  player: Actor;
  guardian: Guardian | null;
  prism: Prism | null;
  bell: TidalBell | null;
  warden: FurnaceWarden | null;
  lastBell: LastBell | null;
  cantor: EchoCantor | null;
  combat: ChronicleCombat;
  gateWarden: GateWarden | null;
  classroomPhase: ClassroomPhase;
  starTide: StarTide;
  star: Projectile | null;
  wave: Projectile | null;
  swapQueued: boolean;
  finalEchoScene: FinalEchoScene|undefined;
  tick: number;
  camera: number;
  cameraY: number;
  viewWidth: number;
  hitStop: number;
  burst: Burst | null;
  notice: Notice | null;
  noticeTime: number;
  saveNeeded: boolean;
};

const solids = Object.fromEntries(Object.entries(ROOMS).map(([id, room])=>[
  id, [...(room.floorSegments??[[0,room.width]]).map(([x,width]):Block=>
    [x,room.floor,width,(room.height??VIEW_HEIGHT)-room.floor]), ...room.platforms, ...(room.climbWalls??[])],
])) as Record<RoomId, Block[]>;
const classroomDusk=[...solids.rememberedClassroom,...CLASSROOM_DESKS,CLASSROOM_EAST_VEIL];
const classroomRuin=[...solids.rememberedClassroom,...CLASSROOM_WRECKAGE,CLASSROOM_WEST_VEIL];
const classroomRestored=[...solids.rememberedClassroom,...CLASSROOM_DESKS,...CLASSROOM_WRECKAGE];
const galleryHeight=ROOMS.gravityGallery.height!;
const invertedGallerySolids:Block[]=solids.gravityGallery.map(([x,y,w,h])=>[x,galleryHeight-y-h,w,h]);
const castleDark=[...solids.boundaryCastle,CASTLE_SHUTTER];
const castleWest=[...castleDark,WEST_BRIDGE];
const castleEast=[...solids.boundaryCastle,EAST_BRIDGE];
const castleLatched=[...castleEast,WEST_BRIDGE];
const basementClosed: Block[] = [...solids.basement, BASEMENT_GATE];
const cavernClosed: Block[] = [...solids.cavern, PRISM_GATE];
const towerClosed: Block[] = [...solids.clocktower, CLOCK_SHUTTER];
const towerGrated: Block[] = [...solids.clocktower, PHASE_GRATE];
const towerSealed: Block[] = [...towerClosed, PHASE_GRATE];
export const REN_MEETING = { x: 254, y: 344 } as const;
const root = { x: 777, y: 300, hp: 3 };
function guardianAt(progress: ChronicleProgress): Guardian | null {
  if (progress.room === 'basement' && !progress.rootDefeated) {
    return { ...root, kind: 'root', phase: 'watch', timer: 60, face: -1, hit: 0 };
  }
  if (progress.room === 'court' && !progress.cleared) {
    return { x: 765, y: 300, hp: 4, kind: 'academy', phase: 'watch', timer: 70, face: -1, hit: 0 };
  }
  if (progress.room === 'elcion' && !progress.lanternDefeated) {
    return { ...CITY_LANTERN, hp: 5, kind: 'lantern', phase: 'watch', timer: 28, face: -1, hit: 0 };
  }
  if (progress.room === 'temple' && !progress.reefDefeated) {
    return { ...TEMPLE_EEL, hp: 4, kind: 'reef', phase: 'watch', timer: 35, face: -1, hit: 0 };
  }
  if(progress.room==='kiln'&&!progress.kilnDefeated){
    return {...KILN_GUARD,hp:4,kind:'kiln',phase:'watch',timer:31,face:-1,hit:0};
  }
  if(progress.room==='gravityGallery'&&!progress.balanceLens){
    return {...BALANCE_DIAL,hp:5,kind:'dial',phase:'watch',timer:25,face:-1,hit:0};
  }
  return null;
}
const newActor = (at: Point, hearts: number): Actor => ({
  ...at, stride: 0, landing: 0, vx: 0, vy: 0, gravity:1, face: 1, grounded: true, hearts, air: FULL_AIR, swimming: false, coyote: 7,
  wallSide: 0, lastWall: 0, wallGrace: 0, kickLock: 0, jumpBuffer: 0, usedLeap: false, usedDash: false, dash: 0, attack: 0,
  swingConnected: false, invulnerable: 0, hurt: 0,
});
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const near = (a: Point, b: Point, range: number) => Math.abs(a.x-b.x)<range && Math.abs(a.y-b.y)<42;
const ease = (v: number, final: number, speed: number) => v + clamp(final-v, -speed, speed);

export function createChronicle(progress: ChronicleProgress, viewWidth=VIEW_WIDTH, lessonsEnabled=true, finisherTraining=false): Game {
  const room=ROOMS[progress.room];
  const checkpoint=progress.room==='rememberedClassroom'&&progress.classroomMemory&&!progress.daybreak
    ? CLASSROOM_NOTEBOOK : room.save;
  return {
    progress: {
      ...progress, fieldGear:restoreFieldGear(progress.fieldGear), techniqueJournal:restoreTechniqueJournal(progress.techniqueJournal), ...(progress.scorePack?{scorePack:restoreScorePack(progress.scorePack)}:{}),
      roomLesson:lessonsEnabled?restoreRoomLesson(progress.roomLesson):newRoomLesson(),
      visited: [...new Set([...progress.visited, progress.room])],
      discovered: [...progress.discovered],
    },
    field:newFieldEncounter(progress,room), score:newScorePlay(),
    mobility:newMobility(), lanternMoth:newLanternMoth(), lessonsEnabled,finisherTraining,finisherFx:null,
    player: newActor(checkpoint, maxChronicleHealth(progress)),
    guardian: guardianAt(progress), prism: progress.room === 'cavern' && !progress.prismDefeated ? makePrism() : null,
    bell: progress.room==='tidalVault'&&!progress.bellDefeated?makeTidalBell():null,
    warden: progress.room==='furnaceWarden'&&!progress.forgeWardenDefeated?makeFurnaceWarden():null,
    gateWarden:progress.room==='twinGate'&&!progress.gateWardenDefeated?makeGateWarden():null,
    combat:newChronicleCombat(progress.hero), cantor:null, lastBell:null, classroomPhase:'ruin',starTide:0, star: null, wave: null, swapQueued: false, finalEchoScene:undefined,
    tick: 0, camera: clamp(checkpoint.x-viewWidth*.43,0,room.width-viewWidth),
    cameraY: verticalCamera(progress.room, checkpoint.y), viewWidth,
    hitStop: 0, burst: null, notice: null, noticeTime: 0, saveNeeded: false,
  };
}

function tell(game: Game, notice: Notice) {
  game.notice=notice;
  game.noticeTime=156;
}

export function completeChronicleRoomLesson(game: Game, perfect:boolean) {
  if(!game.lessonsEnabled||!game.progress.roomLesson.pending)return false;
  const previous=game.progress.roomLesson;
  game.progress.roomLesson=finishRoomLesson(previous,perfect);
  if(perfect&&!previous.shield)tell(game,'lessonShieldReady');
  game.saveNeeded=true;
  return true;
}

/** Called only by an actual cross-room arrival, never by restore, respawn, or rehearsal. */
export function chronicleRoomArrival(game:Game,to:RoomId){
  return roomLessonAfterMove(game.progress.roomLesson,game.progress.room,to,game.lessonsEnabled);
}

function currentPassages(game:Game) {
  const room=game.progress.room;
  return flumePassagesAt(room,ROOMS[room].passages,game.tick);
}
function nearbyPassage(game: Game) {
  const {room,classroomMemory}=game.progress;
  return currentPassages(game).find(p=>near(game.player,p.at,34)&&
    (p.link!=='schoolReturn'||room!=='hall'||classroomMemory) &&
    (!(isSpineGate(p.requires)||isDestinationGate(p.requires)||isEchoRoute(p.link))||canUsePassage(game.progress,p)) &&
    // The concealed vault door must not steal an interaction or give away the annex early.
    (!['tideAnnexLoop','seedReturn','starwindSummit'].includes(p.requires??'')||canUsePassage(game.progress,p)));
}

export function interactionAt(game: Game): Interaction | null {
  const { progress, player } = game;
  const room = ROOMS[progress.room];
  if(game.lastBell)return null;
  if (near(player, room.save, 38)) return 'rest';
  if(progress.room===MOBILITY_ROOM&&progress.belfryMemory&&near(player,MOBILITY_BENCH,31))return 'mobilityBench';
  if(mothStationAt(progress.room,progress.belfryMemory,player,player.grounded))return 'mobilityBench';
  const echoAction=finalEchoAction(progress,game.finalEchoScene,player,player.grounded);
  if(echoAction)return echoAction;
  const trailAction=echoTrailAction(progress,player,player.grounded);
  if(trailAction)return trailAction;
  if(progress.room==='cisternCanopy'&&!progress.discovered.includes('sapwheelLatch')&&near(player,GREENHOUSE_WATERWHEEL,38))return 'turnSeedValve';
  const passage = nearbyPassage(game);
  if (passage) {
    if(passage.requires==='sapwheelLatch'&&!canUsePassage(progress,passage))return 'seedWheelClosed';
    if(passage.requires==='starwindCharge'&&!canUsePassage(progress,passage))return 'bellwellClosed';
    if (passage.requires === 'leap') return canUsePassage(progress, passage) ? 'hatch' : 'hatchLocked';
    if (passage.requires === 'sluice') return canUsePassage(progress, passage) ?
      (passage.link === 'sluice' ? 'shortcut' : 'passage') : 'sluiceLocked';
    if (passage.requires === 'prism' && !canUsePassage(progress, passage)) return 'prismLocked';
    if (passage.requires === 'roots' && !canUsePassage(progress, passage)) return 'rootsLocked';
    if (passage.requires === 'archive' && !canUsePassage(progress, passage)) return 'archiveLocked';
    if (passage.requires === 'index' && !canUsePassage(progress, passage)) return 'indexLocked';
    if (passage.requires === 'lantern' && !canUsePassage(progress, passage)) return 'lanternLocked';
    if (passage.requires === 'phase' && !canUsePassage(progress, passage)) return 'phaseLocked';
    if (passage.requires === 'tide' && !canUsePassage(progress, passage)) return 'tideLocked';
    if (passage.requires === 'bell' && !canUsePassage(progress, passage)) return 'bellLocked';
    if(passage.requires==='canal'&&!canUsePassage(progress,passage))return 'canalLocked';
    if(passage.requires==='kiln'&&!canUsePassage(progress,passage))return 'kilnLocked';
    if(passage.requires==='warden'&&!canUsePassage(progress,passage))return 'wardenLocked';
    if(passage.requires==='boots'&&!canUsePassage(progress,passage))return 'bootsLocked';
    if(passage.requires==='chart'&&!canUsePassage(progress,passage))return 'chartLocked';
    if(passage.requires==='lens'&&!canUsePassage(progress,passage))return 'lensLocked';
    if(passage.requires==='boundaryMark'&&!canUsePassage(progress,passage))return 'boundaryLocked';
    if(passage.requires==='gateWarden'&&!canUsePassage(progress,passage))return 'gateLocked';
    if(passage.requires==='belfryMemory'&&!canUsePassage(progress,passage))return 'belfrySealLocked';
    if(passage.requires==='resonanceReturn'&&!canUsePassage(progress,passage))return 'resonanceReturnLocked';
    if(passage.requires==='daybreak'&&!canUsePassage(progress,passage))return 'daybreakLocked';
    if(passage.requires==='endEcho'&&!canUsePassage(progress,passage))return 'echoLocked';
    if(passage.link==='schoolReturn'&&progress.room==='rememberedClassroom'&&progress.classroomMemory&&!progress.daybreak)return 'ringBell';
    if(passage.requires==='classroomMemory')return progress.classroomMemory?'schoolReturn':'classroomLocked';
    return 'passage';
  }
  if(progress.room==='resonanceWalk'&&progress.belfryMemory&&progress.akariJoined&&!progress.renJoined&&near(player,REN_MEETING,35))return 'recruitRen';
  if (progress.room === 'basement' && !progress.akariJoined && near(player, AKARI_MEETING, 35)) return 'recruit';
  if (progress.room === 'library') {
    if (!progress.wallKick && near(player, WALL_KICK_MEMORY, 31)) return 'wallKick';
    if (progress.wallKick && !progress.archiveMemory && near(player, LIBRARY_ARCHIVE, 31)) return 'archiveMemory';
  }
  if (progress.room === 'tree' && progress.wallKick && !progress.canopySeed && near(player, CANOPY_SEED, 25) && player.y <= 67) return 'canopySeed';
  if (progress.room === 'clocktower' && !progress.phaseDash && near(player, PHASE_MEMORY, 31)) return 'phaseDash';
  if (progress.room === 'temple' && !progress.tideBreath && near(player, TIDE_MEMORY, 31)) return 'tideBreath';
  if(progress.room==='furnace'&&!(progress.forgeValves&CANAL_VALVE)&&near(player,CANAL_HANDLE,36))return 'canalValve';
  if(progress.room==='kiln'&&!(progress.forgeValves&KILN_VALVE)&&near(player,KILN_HANDLE,33))return 'remoteValve';
  if(game.warden){
    if(near(player,WARDEN_HAND,37)&&canTurnWardenValve(game.warden,WARDEN_WHEEL))return 'wardenWheel';
    if(near(player,WARDEN_STAR,37)&&canTurnWardenValve(game.warden,WARDEN_REMOTE))return 'wardenRemote';
  }
  if(progress.room==='permafrost'&&!progress.frostStep&&near(player,FROST_STEP_MEMORY,30))return 'frostStep';
  if(progress.room==='observatory'){
    if(!progress.starChart&&near(player,STAR_CHART,29))return 'starChart';
    if(ORRERY_CONSOLES.some(console=>near(player,console,36)))return 'turnOrrery';
  }
  if(progress.room==='gravityGallery'){
    if(!progress.gravitySeal&&near(player,GRAVITY_SEAL,34))return 'gravitySeal';
    if(progress.gravitySeal&&!player.hurt)return 'flipGravity';
  }
  if(progress.room==='boundaryCastle'){
    if(!progress.boundaryMark&&near(player,BOUNDARY_MARK,28)&&boundaryLightAt(progress.boundaryMirrors).receiver==='east')return 'boundaryMark';
    if(CASTLE_CONTROLS.some(control=>near(player,control,33)))return 'turnPrism';
  }
  if(progress.room==='echoBelfry'&&progress.daybreak&&!progress.belfryMemory&&!game.cantor&&near(player,CANTOR_FORK,36))return 'tuneBelfry';
  if(game.gateWarden&&game.gateWarden.mode!=='cleared'&&near(player,GATE_SWITCH,40))return 'gateSwitch';
  if(progress.room==='memoryEnd'&&!progress.endEcho&&near(player,END_ECHO,30))return 'endEcho';
  if(progress.room==='rememberedClassroom'&&!progress.classroomMemory){
    if(CLASSROOM_SWITCHES.some(anchor=>near(player,anchor,30)))return 'turnClassroom';
    if(near(player,CLASSROOM_NOTEBOOK,30))return 'classroomMemory';
  }
  if (room.memory && near(player, room.memory, 31)) {
    if (progress.room === 'hall' && !progress.recovered) return progress.leap ? 'memory' : 'locked';
    if (progress.room === 'court' && !progress.leap) return progress.cleared ? 'leap' : 'locked';
    if (progress.room === 'tree' && !progress.treeMemory) return 'treeMemory';
  }
  if(scoreSupplyAt(progress.room,player))return 'scoreSupply';
  if(!game.finisherTraining&&player.grounded&&finisherSealAt(progress.room,player,progress))return 'finisherSeal';
  if(techniquePlateAt(progress.room,player))return 'studyTechnique';
  if(rooftopMarketStallAt(progress.room,player))return 'readMarketStall';
  return null;
}

function interact(game: Game) {
  const action = interactionAt(game);
  switch (action) {
    case 'scoreSupply':interactScoreSupply(game);break;
    case 'echoTrailTurn':case 'echoTrailStamp':{
      const update=applyEchoTrailAction(game.progress,action,game.player,game.player.grounded);
      if(update){
        game.progress.echoTrail=update.saved;game.saveNeeded=true;
        tell(game,update.notice);game.noticeTime=235;
      }
      break;
    }
    case 'echoMirror':case 'echoWatch':case 'echoRescue':case 'echoWindow':{
      const result=applyFinalEchoAction(game.progress,game.tick,action,game.finalEchoScene);
      if(!result)break;
      game.finalEchoScene=result.scene;
      if(result.saved&&JSON.stringify(result.saved)!==JSON.stringify(game.progress.finalEcho)){
        game.progress.finalEcho=result.saved;game.saveNeeded=true;
      }
      game.burst={x:game.player.x,y:game.player.y-22,kind:'star',age:0};
      tell(game,result.notice);game.noticeTime=result.notice==='echoFlight'||action==='echoWindow'?336:184;
      break;
    }
    case 'finisherSeal': {
      const seal=finisherSealAt(game.progress.room,game.player,game.progress);
      if(seal&&collectFinisherSeal(game.progress,seal[0])){
        game.burst={x:seal[1].x,y:seal[1].y-20,kind:'star',age:0};game.saveNeeded=true;
        game.finisherReward=seal[0];tell(game,'finisherLearned');game.noticeTime=200;
      }
      break;
    }
    case 'studyTechnique':
      if(studyTechniqueScore(game.progress))game.saveNeeded=true;
      tell(game,'techniqueRead');break;
    case 'readMarketStall':if(isRooftopMarketRoom(game.progress.room))tell(game,`${game.progress.room}MarketLore`);break;
    case 'mobilityBench':
      if(game.progress.room===MOTH_ROOM)toggleLanternMoth(game.lanternMoth);
      else toggleMobilityKit(game.mobility,game.tick);
      break;
    case 'seedWheelClosed':case 'bellwellClosed':tell(game,action);break;
    case 'turnSeedValve':
      if(!game.progress.discovered.includes('sapwheelLatch'))game.progress.discovered=[...game.progress.discovered,'sapwheelLatch'];
      game.saveNeeded=true;tell(game,'seedWheelOpen');break;
    case 'recruitRen':
      game.progress.renJoined=true;
      game.saveNeeded=true;
      tell(game,'renJoined');
      break;
    case 'tuneBelfry':
      game.cantor=wakeCantor();
      tell(game,'cantorAwake');
      break;
    case 'ringBell':
      game.lastBell=wakeBell();
      game.player={...newActor({x:1214,y:CLASSROOM_FLOOR},maxChronicleHealth(game.progress)),face:1};
      game.star=null;game.notice=null;game.swapQueued=false;
      clearChronicleInput(game.combat);game.combat.cast=null;
      setChronicleView(game,game.viewWidth);
      break;
    case 'rest':
      game.player.hearts = maxChronicleHealth(game.progress);
      game.score.ailments={};game.score.aim=null;game.score.glyphs=[];
      game.combat.mp=game.combat.maxMp;
      game.combat.cooldown=0;game.combat.regen=0;
      game.saveNeeded = true;
      tell(game, 'saved');
      break;
    case 'passage':
    case 'hatch':
    case 'shortcut':
    case 'schoolReturn': {
      const passage = nearbyPassage(game);
      if (!passage || !canUsePassage(game.progress, passage)) return;
      const next = createChronicle({
        ...game.progress, room: passage.to, roomLesson:chronicleRoomArrival(game,passage.to),
        discovered: [...new Set([...game.progress.discovered, passage.link])],
      }, game.viewWidth,game.lessonsEnabled,game.finisherTraining);
      next.player = { ...newActor(passage.spawn, game.player.hearts), face: game.player.face };
      next.combat.mp=game.combat.mp;
      next.score.ailments=game.score.ailments;
      next.combat.cooldown=game.combat.cooldown;next.combat.regen=game.combat.regen;
      setChronicleView(next, game.viewWidth);
      Object.assign(game, next, { tick: game.tick, saveNeeded: true });
      if(isEchoRoom(passage.to)){tell(game,`${passage.to}Hint`);game.noticeTime=290;}
      break;
    }
    case 'recruit':
      game.progress.akariJoined = true;
      game.saveNeeded = true;
      tell(game, 'joined');
      break;
    case 'leap': game.progress.leap = true; game.saveNeeded = true; tell(game, 'leap'); break;
    case 'memory': game.progress.recovered = true; game.saveNeeded = true; tell(game, 'memory'); break;
    case 'treeMemory': game.progress.treeMemory = true; game.saveNeeded = true; tell(game, 'treeMemory'); break;
    case 'wallKick': game.progress.wallKick = true; game.saveNeeded = true; tell(game, 'wallKick'); break;
    case 'archiveMemory': game.progress.archiveMemory = true; game.saveNeeded = true; tell(game, 'archiveMemory'); break;
    case 'phaseDash': game.progress.phaseDash = true; game.saveNeeded = true; tell(game, 'phaseDash'); break;
    case 'tideBreath':
      game.progress.tideBreath = true;
      game.player.air = FULL_AIR;
      game.burst = { ...TIDE_MEMORY, kind:'bubble', age:0 };
      game.saveNeeded = true;
      tell(game, 'tideBreath');
      break;
    case 'canalValve':
      coolForge(game,CANAL_VALVE,CANAL_HANDLE,'canalCooled');
      break;
    case 'wardenWheel':
      activateWardenValve(game,WARDEN_WHEEL,WARDEN_HAND);
      break;
    case 'frostStep':
      game.progress.frostStep=true;
      game.saveNeeded=true;
      tell(game,'frostStep');
      break;
    case 'turnOrrery':
      game.starTide=game.starTide===1?2:1;
      game.burst={x:game.player.x,y:game.player.y-17,kind:'star',age:0};
      tell(game,'tideSwitched');
      break;
    case 'starChart':
      game.progress.starChart=true;
      game.saveNeeded=true;
      game.burst={x:STAR_CHART.x,y:STAR_CHART.y-19,kind:'star',age:0};
      tell(game,'starChart');
      break;
    case 'gravitySeal':
      game.progress.gravitySeal=true;
      game.saveNeeded=true;
      tell(game,'gravitySeal');
      break;
    case 'flipGravity': {
      const p=game.player;
      // Re-anchor the feet at the other end of the same body rectangle.
      p.y-=p.gravity*CHRONICLE_BODY_HEIGHT;
      p.gravity=p.gravity===1?-1:1;
      p.grounded=false;p.coyote=0;p.jumpBuffer=0;p.dash=0;
      game.burst={x:p.x,y:p.y-p.gravity*15,kind:'gravity',age:0};
      break;
    }
    case 'turnPrism': {
      const control=CASTLE_CONTROLS.find(wheel=>near(game.player,wheel,33));
      if(!control)break;
      game.progress.boundaryMirrors^=control.bit;
      game.saveNeeded=true;
      game.burst={x:control.x,y:control.y-24,kind:'star',age:0};
      const target=boundaryLightAt(game.progress.boundaryMirrors).receiver;
      tell(game,target==='west'?'castleWestLit':target==='east'?'castleEastLit':'castleUnlit');
      break;
    }
    case 'boundaryMark':
      game.progress.boundaryMark=true;
      game.saveNeeded=true;
      game.burst={x:BOUNDARY_MARK.x,y:BOUNDARY_MARK.y-22,kind:'star',age:0};
      tell(game,'boundaryMark');
      break;
    case 'gateSwitch':
      if(game.gateWarden){
        game.gateWarden.mirrors=game.gateWarden.mirrors==='floor'?'catwalk':'floor';
        game.burst={x:GATE_SWITCH.x,y:GATE_SWITCH.y-24,kind:'star',age:0};
      }
      break;
    case 'endEcho':
      game.progress.endEcho=true;
      game.saveNeeded=true;
      game.burst={x:END_ECHO.x,y:END_ECHO.y-17,kind:'star',age:0};
      tell(game,'endEcho');
      break;
    case 'turnClassroom':
      game.classroomPhase=game.classroomPhase==='ruin'?'dusk':'ruin';
      game.burst={x:game.player.x,y:game.player.y-20,kind:'star',age:0};
      break;
    case 'classroomMemory':
      game.progress.classroomMemory=true;
      if(!game.progress.discovered.includes('schoolReturn'))game.progress.discovered.push('schoolReturn');
      game.saveNeeded=true;
      game.burst={...CLASSROOM_NOTEBOOK,y:CLASSROOM_NOTEBOOK.y-21,kind:'star',age:0};
      tell(game,'notebookRestored');
      break;
    case 'canopySeed':
      game.progress.canopySeed = true;
      game.player.hearts++;
      game.saveNeeded = true;
      tell(game, 'canopySeed');
      break;
    case 'archiveLocked':
    case 'indexLocked':
    case 'lanternLocked':
    case 'phaseLocked':
    case 'tideLocked':
    case 'bellLocked':
    case 'canalLocked':
    case 'kilnLocked':
    case 'remoteValve':
    case 'wardenRemote':
    case 'wardenLocked':
    case 'bootsLocked':
    case 'chartLocked':
    case 'lensLocked':
    case 'boundaryLocked':
    case 'gateLocked':
    case 'echoLocked':
    case 'belfrySealLocked':
    case 'resonanceReturnLocked':
    case 'daybreakLocked':
    case 'classroomLocked':
    case 'locked':
    case 'hatchLocked':
    case 'sluiceLocked':
    case 'prismLocked':
    case 'rootsLocked':
      tell(game, action);
      break;
  }
}

function coolForge(game:Game,valve:number,handle:Point,notice:'canalCooled'|'kilnCooled'){
  game.progress.forgeValves|=valve;
  game.burst={...handle,kind:'bubble',age:0};
  game.saveNeeded=true;
  tell(game,notice);
}

function currentBlocks(game: Game, phase = false) {
  const { progress, tick, player }=game;
  if (progress.room === 'basement' && progress.relays !== ALL_RELAYS) return basementClosed;
  if (progress.room === 'cavern' && !progress.prismDefeated) return cavernClosed;
  if(progress.room==='rememberedClassroom'){
    if(progress.classroomMemory)return classroomRestored;
    return game.classroomPhase==='dusk'?classroomDusk:classroomRuin;
  }
  if(progress.room==='boundaryCastle'){
    if(progress.boundaryMark)return castleLatched;
    const receiver=boundaryLightAt(progress.boundaryMirrors).receiver;
    return receiver==='west'?castleWest:receiver==='east'?castleEast:castleDark;
  }
  if (progress.room === 'clocktower') {
    const closed = clockShutterAt(tick,player) === 'closed';
    if (closed) return phase ? towerClosed : towerSealed;
    if (!phase) return towerGrated;
  }
  return progress.room===MOBILITY_ROOM?mobilitySolids(game.mobility,solids[progress.room]):solids[progress.room];
}

function moveActor(game: Game, dashMoving: boolean) {
  const { player:p, progress, tick }=game;
  const room = ROOMS[progress.room];
  const phase = dashMoving && activeScoreAbility(progress,'phaseDash');
  const inverted=p.gravity===-1;
  const size=mobilityHitbox(game.mobility);
  const halfBody=size?.half??HALF_BODY, bodyHeight=size?.height??CHRONICLE_BODY_HEIGHT;
  const blocks=inverted?invertedGallerySolids:currentBlocks(game,phase);
  // Solve both orientations along the local down direction. Everything outside movement uses world Y.
  if(inverted){p.y=galleryHeight-p.y;p.vy=-p.vy;}
  const moving = room.movingPlatforms?.map(platform => ({
    last: movingPlatformAt(platform,tick-1), next: movingPlatformAt(platform,tick),
  })) ?? [];
  const oldY=p.y;
  const supporting=p.grounded ? moving.find(({last:[x,y,w]}) =>
    Math.abs(p.y-y)<.01 && p.x+halfBody>x && p.x-halfBody<x+w) : undefined;
  const carryX=supporting ? supporting.next[0]-supporting.last[0] : 0;
  if (supporting) p.y+=supporting.next[1]-supporting.last[1];
  const beforeX=p.x;
  const horizontal=p.vx+carryX;
  p.x=clamp(p.x+horizontal,halfBody,room.width-halfBody);
  for (const [x,y,w,h] of blocks){
    if (p.y<=y || p.y-bodyHeight>=y+h) continue;
    if (horizontal>0 && beforeX+halfBody<=x && p.x+halfBody>x){p.x=x-halfBody;p.vx=0;p.dash=0;}
    if (horizontal<0 && beforeX-halfBody>=x+w && p.x-halfBody<x+w){p.x=x+w+halfBody;p.vx=0;p.dash=0;}
  }
  if (phase && progress.room === 'clocktower') {
    const [x,y,w,h]=PHASE_GRATE;
    if (p.y > y && p.y-bodyHeight < y+h && p.x+halfBody>x && p.x-halfBody<x+w
      && (p.x-beforeX)*p.face>0) {
      if (beforeX+halfBody<=x || beforeX-halfBody>=x+w) {
        game.burst={x:x+w/2,y:p.y-15,kind:'phase',age:0};
      }
      // Finish crossing the grate if the dash ends with the body still inside it.
      if (!p.dash) p.dash=1;
    }
  }
  const beforeY=oldY;
  p.y+=p.vy;
  if(p.y<bodyHeight+2){p.y=bodyHeight+2;p.vy=0;}
  p.grounded=false;
  for (const [x,y,w,h] of blocks){
    if (p.x+halfBody<=x || p.x-halfBody>=x+w) continue;
    if (p.vy>=0 && beforeY<=y && p.y>=y){p.y=y;p.vy=0;p.grounded=true;}
    else if (p.vy<0 && beforeY-bodyHeight>=y+h && p.y-bodyHeight<=y+h){p.y=y+h+bodyHeight;p.vy=0;}
  }
  const echoLedges=progress.room===FINAL_ECHO_ROOM&&game.finalEchoScene?.active?FINAL_ECHO_LEDGES:[];
  const mothLedges=progress.room===MOTH_ROOM&&progress.belfryMemory?MOTH_LEDGE:[];
  const trailLedges=echoTrailDecks(progress);
  const oneWay=echoLedges.length||mothLedges.length||trailLedges.length
    ?[...room.oneWayPlatforms??[],...echoLedges,...mothLedges,...trailLedges]:room.oneWayPlatforms??[];
  if(p.vy>=0)for(const [x,y,w] of game.mobility.ready?mobilityPlatforms(game.mobility,oneWay,tick):oneWay){
    if(p.x+halfBody>x && p.x-halfBody<x+w && beforeY<=y && p.y>=y){
      p.y=y;p.vy=0;p.grounded=true;
    }
  }
  if(p.vy>=0)for(const { last, next:[x,y,w] } of moving){
    if (p.x+halfBody>x && p.x-halfBody<x+w && oldY<=last[1] && p.y>=y) {
      p.y=y;p.vy=0;p.grounded=true;
    }
  }
  if(inverted){p.y=galleryHeight-p.y;p.vy=-p.vy;}
}

function hitGuardian(game: Game, ranged: boolean, damage=1) {
  const enemy = game.guardian;
  if (!enemy) return;
  if((enemy.kind==='kiln'||enemy.kind==='dial')&&enemy.phase!=='rest'){
    game.burst={x:enemy.x,y:enemy.y-21,kind:'guard',age:0};
    return;
  }
  enemy.hp=Math.max(0,enemy.hp-(damage+getEquipmentStats(game.progress).attack-1));
  if (enemy.kind === 'academy' && !ranged) enemy.x = clamp(enemy.x + game.player.face * 10, 540, 855);
  enemy.hit = 10;
  game.burst = { x: enemy.x, y: enemy.y - (enemy.kind==='dial'?24:30), kind: enemy.hp ? (ranged ? 'star' : 'spark') : enemy.kind==='reef' ? 'bubble' : 'shatter', age: 0 };
  game.hitStop = ranged ? 2 : 4;
  if (enemy.hp) return;
  game.guardian = null;
  if (enemy.kind === 'root') {
    game.progress.rootDefeated = true;
    tell(game, 'rootDefeated');
  } else if (enemy.kind === 'lantern') {
    game.progress.lanternDefeated = true;
    game.wave = null;
    tell(game, 'lanternDefeated');
  } else if (enemy.kind === 'reef') {
    game.progress.reefDefeated = true;
    tell(game, 'reefDefeated');
  } else if(enemy.kind==='kiln'){
    game.progress.kilnDefeated=true;
    tell(game,'kilnDefeated');
  } else if(enemy.kind==='dial'){
    game.progress.balanceLens=true;
    game.wave=null;
    game.player.hearts++;
    tell(game,'balanceLens');
  } else {
    game.progress.cleared = true;
    tell(game, 'guardian');
  }
  game.saveNeeded = true;
}

function hurtPlayer(game: Game, direction: number, strength=1) {
  const p = game.player;
  if(p.invulnerable||strength<=0)return;
  const {defense}=getEquipmentStats(game.progress);
  const {state,damage,used}=roomLessonDamage(game.progress.roomLesson,Math.max(1,strength-defense));
  if(used){game.progress.roomLesson=state;game.saveNeeded=true;tell(game,'lessonShieldUsed');}
  game.burst = { x: p.x, y: p.y - 15*p.gravity, kind: used?'guard':'hurt', age: 0 };
  p.hearts-=damage; p.invulnerable = 62+14*defense+folioStats(game.progress).guardFrames; p.hurt = 16; p.dash = 0; p.attack = 0;
  p.vx = direction * 5.6; p.vy = -3.2*p.gravity; game.hitStop = 5;
}

// Check the swept horizontal interval so fast shots still hit narrow lanterns and solid edges.
function crosses(x: number, next: number, at: number, halfWidth: number) {
  return Math.min(x, next) <= at + halfWidth && Math.max(x, next) >= at - halfWidth;
}

function prismHit(game: Game, strike: PrismStrike) {
  if (strike === 'miss') return false;
  game.burst = { x: PRISM_X, y: 257, kind: strike === 'guarded' ? 'guard' : strike === 'defeated' ? 'shatter' : 'star', age: 0 };
  if (strike !== 'guarded') game.hitStop = strike === 'fractured' ? 8 : 3;
  if (strike === 'fractured') tell(game, 'prismBroken');
  if (strike === 'defeated') {
    game.prism = null;
    game.progress.prismDefeated = true;
    game.saveNeeded = true;
    tell(game, 'prismDefeated');
  }
  return true;
}

function fightPrism(game: Game) {
  const prism = game.prism, p = game.player;
  if (!prism) return;
  if (game.progress.hero === 'ronin' && p.attack >= 10 && p.attack <= 15 && !p.swingConnected &&
    prismHit(game, strikePrism(prism, p.x - p.face * 9, p.x + p.face*meleeReach(game.progress.hero), p.y - 14))) {
    p.swingConnected = true;
    return;
  }
  const hit = stepPrism(prism, p);
  if (hit && !p.invulnerable) hurtPlayer(game, hit);
}

function bellHit(game:Game,strike:PrismStrike){
  const bell=game.bell;
  if(!bell||strike==='miss')return false;
  const kind=strike==='guarded'?'guard':strike==='defeated'||strike==='fractured'?'shatter':'bubble';
  game.burst={x:BELL_X,y:bellCoreY(bell),kind,age:0};
  if(strike!=='guarded')game.hitStop=strike==='fractured'?8:3;
  if(strike==='fractured')tell(game,'bellFlood');
  if(strike==='defeated'){
    game.progress.bellDefeated=true;
    game.saveNeeded=true;
    tell(game,'bellDefeated');
  }
  return true;
}

function fightBell(game:Game){
  const {bell,player:p}=game;
  if(!bell)return;
  if(game.progress.hero==='ronin'&&p.attack>=10&&p.attack<=15&&!p.swingConnected&&
    bellHit(game,strikeTidalBell(bell,p.x-p.face*9,p.x+p.face*meleeReach(game.progress.hero),p.y-14))) {
    p.swingConnected=true;
  }
  const hit=stepTidalBell(bell,p);
  if(hit&&!p.invulnerable)hurtPlayer(game,hit);
  if(bell.mode==='cleared'&&bell.age>=67)game.bell=null;
}

function activateWardenValve(game:Game,valve:number,at:Point){
  if(!game.warden||!turnWardenValve(game.warden,valve))return false;
  game.burst={...at,kind:'bubble',age:0};
  if(game.warden.mode==='venting')tell(game,'wardenCooling');
  return true;
}

function wardenHit(game:Game,strike:PrismStrike){
  if(strike==='miss')return false;
  const kind=strike==='guarded'?'guard':strike==='fractured'||strike==='defeated'?'shatter':'spark';
  game.burst={...WARDEN_CORE,kind,age:0};
  if(strike!=='guarded')game.hitStop=strike==='fractured'?8:3;
  if(strike==='fractured')tell(game,'wardenSplit');
  if(strike==='defeated'){
    game.progress.forgeWardenDefeated=true;
    game.saveNeeded=true;
    tell(game,'wardenDefeated');
  }
  return true;
}

function fightWarden(game:Game){
  const {warden,player:p}=game;
  if(!warden)return;
  if(game.progress.hero==='ronin'&&p.attack>=10&&p.attack<=15&&!p.swingConnected&&
    wardenHit(game,strikeFurnaceWarden(warden,p.x-p.face*9,p.x+p.face*meleeReach(game.progress.hero),p.y-14)))p.swingConnected=true;
  const hit=stepFurnaceWarden(warden,p);
  if(hit&&!p.invulnerable)hurtPlayer(game,hit);
  if(warden.mode==='cleared'&&warden.age>=53)game.warden=null;
}

function gateHit(game:Game,strike:PrismStrike){
  if(strike==='miss')return false;
  const kind=strike==='guarded'?'guard':strike==='fractured'||strike==='defeated'?'shatter':'spark';
  game.burst={...GATE_CORE,kind,age:0};
  if(strike!=='guarded')game.hitStop=strike==='fractured'?7:3;
  if(strike==='fractured')tell(game,'gateSplit');
  if(strike==='defeated'){
    game.progress.gateWardenDefeated=true;
    game.saveNeeded=true;
    tell(game,'gateDefeated');
  }
  return true;
}

function fightGateWarden(game:Game){
  const {gateWarden,player:p}=game;
  if(!gateWarden)return;
  if(game.progress.hero==='ronin'&&p.attack>=10&&p.attack<=15&&!p.swingConnected&&
    gateHit(game,strikeGateWarden(gateWarden,p.x-p.face*9,p.x+p.face*meleeReach(game.progress.hero),p.y-14)))p.swingConnected=true;
  const previousMode=gateWarden.mode, hit=stepGateWarden(gateWarden,p);
  if(previousMode==='ray'&&gateWarden.mode==='reflect')tell(game,'gateReflected');
  if(hit&&!p.invulnerable)hurtPlayer(game,hit);
  if(gateWarden.mode==='cleared'&&gateWarden.age>=58)game.gateWarden=null;
}

function discoverPassages(game: Game) {
  const { progress, player } = game;
  for (const passage of currentPassages(game)) {
    const {link,at,requires}=passage;
    if((isCrownRoute(link)||isSpineRoute(link)||isDestinationRoute(link)||isEchoRoute(link))&&!canUsePassage(progress,passage))continue;
    if((requires==='belfryMemory'||requires==='resonanceReturn'||requires==='tideAnnexLoop')&&!canUsePassage(progress,passage))continue;
    if((link==='boundaryReturn'||link==='twinGate')&&!progress.boundaryMark)continue;
    if(link==='schoolReturn'&&!progress.classroomMemory)continue;
    if(link==='belfryDoor'&&!progress.daybreak)continue;
    if (progress.discovered.includes(link) || Math.abs(player.x-at.x)>118 || Math.abs(player.y-at.y)>95) continue;
    progress.discovered = [...progress.discovered, link];
    game.saveNeeded = true;
  }
}

function advanceStar(game: Game) {
  const star = game.star;
  if (!star) return;
  const next = star.x + star.vx;
  const blocked = currentBlocks(game).some(([x, y, w, h]) =>
    star.y >= y && star.y < y + h && crosses(star.x, next, x + w / 2, w / 2));
  star.age=(star.age??0)+1;
  if (--star.life === 0 || blocked || next < 0 || next > ROOMS[game.progress.room].width) {
    game.star = null;
    return;
  }
  if(star.guestColor!==undefined){
    // A guest projectile cannot actuate Akari's bespoke circuit, bell or valve triggers.
    const target=game.guardian;
    if(target&&Math.abs(star.y-(target.y-24))<23&&crosses(star.x,next,target.x,16)){
      hitGuardian(game,true);game.star=null;return;
    }
    if(strikeField(game,star.x,star.y,next,star.y,1)){game.star=null;return;}
    star.x=next;return;
  }
  if(game.cantor&&Math.abs(star.y-CANTOR_CORE.y)<21&&crosses(star.x,next,CANTOR_CORE.x,17)){
    cantorHit(game,true);
    game.star=null;
    return;
  }
  if(game.lastBell&&Math.abs(star.y-BELL_CORE.y)<21&&crosses(star.x,next,BELL_CORE.x,17)){
    lastBellHit(game,true);
    game.star=null;
    return;
  }
  if (game.prism && prismHit(game, strikePrism(game.prism, star.x, next, star.y))) {
    game.star = null;
    return;
  }
  if(game.bell&&bellHit(game,strikeTidalBell(game.bell,star.x,next,star.y))){
    game.star=null;
    return;
  }
  if(game.warden){
    const valve=Math.abs(star.y-WARDEN_STAR.y)<16&&crosses(star.x,next,WARDEN_STAR.x,12)&&
      activateWardenValve(game,WARDEN_REMOTE,WARDEN_STAR);
    if(valve||wardenHit(game,strikeFurnaceWarden(game.warden,star.x,next,star.y))){
      game.star=null;
      return;
    }
  }
  if(game.gateWarden&&gateHit(game,strikeGateWarden(game.gateWarden,star.x,next,star.y))){
    game.star=null;
    return;
  }
  const enemy = game.guardian;
  if (enemy && Math.abs(star.y - (enemy.y - 24)) < 23 && crosses(star.x, next, enemy.x, 16)) {
    game.star = null;
    hitGuardian(game, true);
    return;
  }
  if (game.progress.room === 'basement') {
    const relay = STAR_RELAYS.find(relay => !(game.progress.relays & relay.bit)
      && Math.abs(star.y - relay.y) < 15 && crosses(star.x, next, relay.x, 10));
    if (relay) {
      game.progress.relays |= relay.bit;
      game.star = null;
      game.burst = { x: relay.x, y: relay.y, kind: 'star', age: 0 };
      game.saveNeeded = true;
      tell(game, game.progress.relays === ALL_RELAYS ? 'sluice' : 'relay');
      return;
    }
  }
  if(game.progress.room==='kiln'&&!(game.progress.forgeValves&KILN_VALVE)&&
    Math.abs(star.y-KILN_HANDLE.y)<17&&crosses(star.x,next,KILN_HANDLE.x,12)){
    game.star=null;
    coolForge(game,KILN_VALVE,KILN_HANDLE,'kilnCooled');
    return;
  }
  if(strikeField(game,star.x,star.y,next,star.y,1)){game.star=null;return;}
  star.x = next;
}

function advanceWave(game: Game) {
  const wave = game.wave;
  if (!wave) return;
  const p = game.player;
  const next = wave.x + wave.vx;
  const city = game.progress.room === 'elcion';
  const ray=city||game.progress.room==='gravityGallery';
  if (ray && currentBlocks(game).some(([x, y, w, h]) =>
    wave.y >= y && wave.y < y+h && crosses(wave.x, next, x+w/2, w/2))) {
    game.wave = null;
  } else if (!p.invulnerable && (ray ? (p.y-wave.y)*p.gravity>=0&&(p.y-wave.y)*p.gravity<=CHRONICLE_BODY_HEIGHT : Math.abs(p.y - wave.y) < 25)
    && crosses(wave.x, next, p.x, 12)) {
    hurtPlayer(game, Math.sign(wave.vx));
    game.wave = null;
  } else if (--wave.life === 0) {
    game.wave = null;
  } else {
    wave.x = next;
  }
}

function fightLantern(game: Game, enemy: Guardian, distance: number) {
  const p = game.player;
  switch (enemy.phase) {
    case 'watch':
      if (enemy.timer > 0 || Math.abs(distance) > 275 || Math.abs(p.y - enemy.y) > 85) return;
      enemy.face = distance < 0 ? -1 : 1;
      enemy.strike = Math.abs(distance) < 94 ? 'sweep' : 'beam';
      enemy.timer = enemy.strike === 'sweep' ? 27 : 40;
      enemy.phase = 'charge';
      break;
    case 'charge':
      if (enemy.timer > 0) return;
      enemy.phase = 'lunge';
      enemy.timer = enemy.strike === 'sweep' ? 9 : 5;
      if (enemy.strike === 'beam') {
        game.wave = {
          x: enemy.x + enemy.face * LANTERN_SHOT.offset, y: enemy.y - LANTERN_HEIGHT,
          vx: enemy.face * LANTERN_SHOT.speed, life: LANTERN_SHOT.ticks,
        };
      }
      break;
    case 'lunge': {
      const front = distance * enemy.face;
      if (enemy.strike === 'sweep' && !p.invulnerable && front >= -9 && front <= LANTERN_SWEEP && p.y > enemy.y - 30) {
        hurtPlayer(game, enemy.face);
      }
      if (enemy.timer > 0) return;
      enemy.phase = 'rest';
      enemy.timer = enemy.strike === 'sweep' ? 36 : 46;
      break;
    }
    case 'rest':
      if (enemy.timer > 0) return;
      enemy.phase = 'watch';
      enemy.timer = 12;
      break;
  }
}

function fightReef(game: Game, enemy: Guardian, distance: number) {
  const p=game.player;
  switch (enemy.phase) {
    case 'watch':
      if (!p.swimming || Math.abs(distance)>198) return;
      enemy.y=ease(enemy.y,clamp(p.y,354,472),.66);
      enemy.face=distance<0?-1:1;
      if (Math.abs(p.y-enemy.y)<=42 && enemy.timer<=0) {
        enemy.phase='charge';enemy.timer=30;
      }
      break;
    case 'charge':
      if (enemy.timer<=0) { enemy.phase='lunge';enemy.timer=21; }
      break;
    case 'lunge':
      enemy.x=clamp(enemy.x+enemy.face*5.3,1123,1485);
      if (!p.invulnerable && Math.abs(p.x-enemy.x)<30 && Math.abs(p.y-enemy.y)<25) hurtPlayer(game,enemy.face);
      if (enemy.timer<=0) { enemy.phase='rest';enemy.timer=44; }
      break;
    case 'rest':
      if (enemy.timer<=0) { enemy.phase='watch';enemy.timer=13; }
      break;
  }
}

function fightKiln(game:Game,enemy:Guardian,distance:number){
  const p=game.player;
  switch(enemy.phase){
    case 'watch':
      if(Math.abs(distance)<168&&Math.abs(p.y-enemy.y)<82){
        enemy.face=distance<0?-1:1;
        if(enemy.timer<=0){enemy.phase='charge';enemy.timer=30;}
      }
      break;
    case 'charge':
      if(enemy.timer<=0){enemy.phase='lunge';enemy.timer=25;}
      break;
    case 'lunge':
      enemy.x=clamp(enemy.x+enemy.face*5.8,872,1066);
      if(!p.invulnerable&&Math.abs(enemy.x-p.x)<30&&Math.abs(p.y-enemy.y)<34)hurtPlayer(game,enemy.face);
      if(enemy.timer<=0){enemy.phase='rest';enemy.timer=79;}
      break;
    case 'rest':
      if(enemy.timer<=0){enemy.phase='watch';enemy.timer=16;}
      break;
  }
}

function fightDial(game:Game, enemy:Guardian, distance:number){
  switch(enemy.phase){
    case 'watch':
      if(enemy.timer<=0&&Math.abs(distance)<198){
        enemy.face=distance<0?-1:1;
        enemy.phase='charge';enemy.timer=42;
      }
      break;
    case 'charge':
      if(enemy.timer<=0){
        enemy.phase='lunge';enemy.timer=21;
        game.wave={x:enemy.x+19*enemy.face,y:enemy.y-DIAL_RAY_HEIGHT,vx:DIAL_RAY_SPEED*enemy.face,life:DIAL_RAY_DURATION};
      }
      break;
    case 'lunge':
      if(enemy.timer<=0){enemy.phase='rest';enemy.timer=110;}
      break;
    case 'rest':
      if(enemy.timer<=0){enemy.phase='watch';enemy.timer=15;}
      break;
  }
}

function fight(game: Game) {
  const enemy = game.guardian;
  if (!enemy) return;
  const p = game.player, distance = p.x - enemy.x;
  const rooted = enemy.kind === 'root';
  const guest=isDungeons2Hero(game.progress.hero)?dungeons2Profile(game.progress.hero):null;
  if (game.progress.hero !== 'akari' && !guest?.design.ranged && p.attack >= 10 && p.attack <= 15 && !p.swingConnected &&
    Math.abs(p.y - enemy.y) < (game.progress.hero==='ren'||guest?.design.style==='spear'?27:40) && distance * p.face <= 12 &&
    Math.abs(distance) < meleeReach(game.progress.hero)) {
    p.swingConnected = true;
    hitGuardian(game, false);
    return;
  }
  if (enemy.hit > 0) { enemy.hit--; return; }
  enemy.timer--;
  if (enemy.kind === 'lantern') { fightLantern(game, enemy, distance); return; }
  if (enemy.kind === 'reef') { fightReef(game, enemy, distance); return; }
  if(enemy.kind==='kiln'){fightKiln(game,enemy,distance);return;}
  if(enemy.kind==='dial'){fightDial(game,enemy,distance);return;}
  switch (enemy.phase) {
    case 'watch':
      if (Math.abs(distance) < (rooted ? 194 : 175)) {
        enemy.face = distance < 0 ? -1 : 1;
        if (enemy.timer <= 0) { enemy.phase = 'charge'; enemy.timer = 34; }
      }
      break;
    case 'charge':
      if (enemy.timer === 16) enemy.face = distance < 0 ? -1 : 1;
      if (enemy.timer <= 0) {
        enemy.phase = 'lunge'; enemy.timer = 23;
        if (rooted) game.wave = { x: enemy.x + enemy.face * 19, y: enemy.y - 7, vx: enemy.face * 5.3, life: 37 };
      }
      break;
    case 'lunge':
      if (!rooted) {
        enemy.x = clamp(enemy.x + enemy.face * 4.8, 522, 875);
        if (!p.invulnerable && Math.abs(enemy.x - p.x) < 28 && Math.abs(p.y - enemy.y) < 39) hurtPlayer(game, enemy.face);
      }
      if (enemy.timer <= 0) { enemy.phase = 'rest'; enemy.timer = 43; }
      break;
    case 'rest':
      if (enemy.timer <= 0) { enemy.phase = 'watch'; enemy.timer = 12; }
      break;
  }
}

function wallContact(p: Actor, room: RoomId, intent: -1|0|1): -1|0|1 {
  if (!intent) return 0;
  for (const [x,y,w,h] of ROOMS[room].climbWalls ?? []) {
    if (p.y <= y+2 || p.y-CHRONICLE_BODY_HEIGHT >= y+h-2) continue;
    const edge = intent===1 ? x : x+w;
    const gap = (edge-p.x)*intent-HALF_BODY;
    if (gap>=-.05 && gap<=3.2) return intent;
  }
  return 0;
}

function advanceJump(game: Game, intent: -1|0|1) {
  const p=game.player;
  if (p.kickLock>0) p.kickLock--;
  if(p.grounded){
    p.coyote=6;p.usedLeap=false;p.lastWall=0;p.wallSide=0;p.wallGrace=0;
    if(!p.dash)p.usedDash=false;
  }else{
    if(p.coyote>0)p.coyote--;
    const contact=activeScoreAbility(game.progress,'wallKick') && !p.hurt && !p.kickLock ? wallContact(p,game.progress.room,intent) : 0;
    if (contact) {p.wallSide=contact;p.wallGrace=6;}
    else if (p.wallGrace>0 && --p.wallGrace===0) p.wallSide=0;
    if (contact && p.vy>2.4 && contact!==p.lastWall) p.vy=2.4;
  }
  if (!p.jumpBuffer || p.hurt) {if (p.jumpBuffer) p.jumpBuffer--;return;}
  const kick=activeScoreAbility(game.progress,'wallKick')&&!!p.wallSide && !!p.wallGrace && p.wallSide!==p.lastWall && !p.coyote;
  if (kick){
    p.lastWall=p.wallSide;
    p.kickLock=11;
    p.vx=-p.wallSide*WALL_PUSH;
    p.face=p.wallSide===1?-1:1;
    p.vy=WALL_RISE*p.gravity;
    p.usedLeap=false;
    game.burst={x:p.x+p.wallSide*HALF_BODY,y:p.y-16,kind:'kick',age:0};
    p.wallSide=0;p.wallGrace=0;
  }else if (p.coyote>0 || activeScoreAbility(game.progress,'leap')&&!p.usedLeap){
    p.usedLeap=!p.coyote;
    p.vy=JUMP_SPEED*p.gravity;
  }else{
    p.jumpBuffer--;
    return;
  }
  p.coyote=0;p.jumpBuffer=0;p.grounded=false;p.dash=0;
}

function advanceSwim(game: Game, input: Input) {
  const p=game.player;
  p.dash=0;p.kickLock=0;p.wallGrace=0;p.wallSide=0;p.jumpBuffer=0;
  if (p.hurt) { p.vx*=.83;p.vy*=.78;return; }
  if (input.direction) p.face=input.direction;
  const vertical=Number(input.dive)-Number(input.heldJump||input.jump);
  p.vx=ease(p.vx,input.direction*(game.score.ailments.bind?1.27:2.65)+templeCurrent(p),.29);
  p.vy=ease(p.vy,vertical*2.65+(vertical===0?.42:0),.33);
}

function cantorHit(game:Game,star:boolean){
  if(!game.cantor)return;
  const result=strikeCantor(game.cantor,star);
  if(result==='guard'){
    game.burst={...CANTOR_CORE,kind:'guard',age:0};
    tell(game,'cantorGuard');
    return;
  }
  game.burst={...CANTOR_CORE,kind:result==='clear'?'shatter':'star',age:0};
  game.hitStop=result==='clear'?9:4;
  if(result==='clear'){
    game.cantor=null;
    game.progress.belfryMemory=true;
    game.saveNeeded=true;
    tell(game,'belfryMemory');
  }
}
function fightCantor(game:Game){
  const b=game.cantor;
  if(!b)return;
  tickCantor(b);
  const p=game.player;
  const dx=(CANTOR_CORE.x-p.x)*p.face;
  if(game.progress.hero==='ronin'&&p.attack>=10&&p.attack<=15&&!p.swingConnected&&
    dx>=-12&&dx<=meleeReach(game.progress.hero)&&Math.abs(p.y-16-CANTOR_CORE.y)<26){
    p.swingConnected=true;
    cantorHit(game,false);
  }
  if(b.mode!=='sweep'||p.invulnerable||p.x+HALF_BODY<CANTOR_LEFT||p.x-HALF_BODY>CANTOR_RIGHT)return;
  const [top,bottom]=cantorBand(b.tone);
  if(p.y>=top&&p.y-CHRONICLE_BODY_HEIGHT<=bottom)hurtPlayer(game,p.x<CANTOR_CORE.x?-1:1);
}

function lastBellHit(game:Game,magic:boolean){
  const b=game.lastBell!;
  const hit=strikeLastBell(b,magic);
  game.burst={...BELL_CORE,kind:hit?b.hp?'star':'shatter':'guard',age:0};
  if(hit)game.hitStop=b.hp?3:8;
}

function fightLastBell(game:Game){
  const b=game.lastBell;
  if(!b)return;
  const p=game.player;
  p.x=clamp(p.x,...LAST_STAGE);
  tickLastBell(b,p.x);
  if(b.mode==='cleared'){
    if(b.time<=0){
      const exit=ROOMS.rememberedClassroom.passages.find(link=>link.link==='schoolReturn')!;
      const next=createChronicle({...game.progress,daybreak:true,room:exit.to,roomLesson:chronicleRoomArrival(game,exit.to),
        discovered:[...new Set([...game.progress.discovered,exit.link])]},game.viewWidth,game.lessonsEnabled,game.finisherTraining);
      next.player={...next.player,...exit.spawn};
      setChronicleView(next,game.viewWidth);
      Object.assign(game,next,{tick:game.tick,saveNeeded:true});
    }
    return;
  }
  const dx=(BELL_CORE.x-p.x)*p.face;
  if(game.progress.hero==='ronin'&&p.attack>=10&&p.attack<=15&&!p.swingConnected&&
    dx>=-12&&dx<=meleeReach(game.progress.hero)&&Math.abs(p.y-16-BELL_CORE.y)<26){
    p.swingConnected=true;
    lastBellHit(game,false);
  }
  if(b.mode==='pulse'&&!p.invulnerable){
    const hit=b.wave==='ground'?p.y>CLASSROOM_FLOOR-19:
      bellColumns(b).some(x=>Math.abs(x-p.x)<17+HALF_BODY);
    if(hit)hurtPlayer(game,p.x<BELL_CORE.x?-1:1);
  }
}

function advanceForgeHeat(game:Game){
  const p=game.player;
  if(p.invulnerable)return;
  const hot=forgeHazards(game.progress.room).find(hazard=>{
    const [x,y,w,h]=hazard.area;
    return p.x+HALF_BODY>x&&p.x-HALF_BODY<x+w&&p.y>y&&p.y-CHRONICLE_BODY_HEIGHT<y+h&&
      heatState(hazard,game.tick,game.progress.forgeValves)==='hot';
  });
  if(hot)hurtPlayer(game,p.x<hot.area[0]+hot.area[2]/2?-1:1);
}

// Sample the swept line in short intervals; stop at the first solid rather than
// allowing an art to hit a guardian through a door or a platform.
function techniqueBlocked(game:Game,x:number,y:number,toX:number,toY:number){
  const blocks=currentBlocks(game);
  const samples=Math.max(1,Math.ceil(Math.hypot(toX-x,toY-y)/4));
  for(let i=0;i<=samples;i++){
    const t=i/samples, px=x+(toX-x)*t, py=y+(toY-y)*t;
    if(blocks.some(([bx,by,w,h])=>px>=bx&&px<bx+w&&py>=by&&py<by+h))return true;
  }
  return false;
}
function advanceChronicleCast(game:Game){
  const b=game.combat, cast=b.cast;
  if(!cast)return;
  const move=CHRONICLE_TECHNIQUES[cast.id], prevX=cast.x, prevY=cast.y;
  if(++cast.age>move.life){b.cast=null;return;}
  if(move.kind==='guard'){
    cast.x=game.player.x;cast.y=game.player.y-19*game.player.gravity;
    return;
  }
  const enemy=game.guardian;
  if(move.kind==='line'||move.kind==='arc'){
    const fraction=cast.age/move.life;
    const nextX=cast.fromX+cast.face*move.range*fraction;
    const nextY=cast.fromY-(move.kind==='arc'?Math.sin(fraction*Math.PI)*37*cast.gravity:0);
    if(nextX<0||nextX>ROOMS[game.progress.room].width||techniqueBlocked(game,prevX,prevY,nextX,nextY)){b.cast=null;return;}
    cast.x=nextX;cast.y=nextY;
    if(!cast.triggered&&strikeField(game,prevX,prevY,nextX,nextY,move.damage,8)){
      cast.triggered=true;b.cast=null;return;
    }
    if(!cast.triggered&&enemy&&Math.abs(cast.y-(enemy.y-21))<(move.kind==='arc'?29:22)&&crosses(prevX,cast.x,enemy.x,13)){
      cast.triggered=true;
      hitGuardian(game,true,move.damage);
      b.cast=null;
    }
    return;
  }
  // The close-range arts use one hit frame and resolve only once.
  if(cast.age!==6||cast.triggered)return;
  const bloom=move.kind==='bloom';
  if(strikeField(game,cast.x,cast.y,bloom?cast.x:cast.x+cast.face*move.range,cast.y,move.damage,bloom?move.range:12,
    (m)=>!techniqueBlocked(game,cast.x,cast.y,m.x,m.y-11))){cast.triggered=true;return;}
  if(!enemy)return;
  const dx=(enemy.x-cast.x)*cast.face,dy=enemy.y-21-cast.y;
  const inRange=move.kind==='bloom'?Math.hypot(dx,dy)<=move.range:dx>=-10&&dx<=move.range&&Math.abs(dy)<30;
  if(inRange&&!techniqueBlocked(game,cast.x,cast.y,enemy.x,enemy.y-21)){
    cast.triggered=true;
    hitGuardian(game,move.kind==='bloom',move.damage);
  }
}

/** The direct roster picker and Q share one bounded selection contract. */
export function selectChronicleHero(game:Game,id:HeroId) {
  const {player:p,progress}=game;
  if(id===progress.hero || (id==='akari'&&!progress.akariJoined) || (id==='ren'&&!progress.renJoined) ||
    (isDungeons2Hero(id)&&!dungeons2Unlocked(progress)))return false;
  if(p.hurt||p.dash||p.attack||game.combat.cast)return false;
  progress.hero=id;
  selectChronicleCombat(game.combat,id);
  game.swapQueued=false;
  game.saveNeeded=true;
  game.burst={x:p.x,y:p.y-19*p.gravity,kind:'swap',age:0};
  return true;
}

export function stepChronicle(game: Game, input: Input) {
  if (input.jump) game.player.jumpBuffer=8;
  if(!game.score.ailments.hush)queueChronicleCombat(game.combat,input.commandDirection??null,!!input.technique,game.player.face);
  else clearChronicleInput(game.combat);
  if(input.score)game.score.pending=input.score;
  if (input.swap && game.progress.akariJoined) game.swapQueued = true;
  if (game.hitStop>0){game.hitStop--;return;}
  game.tick++;
  if(game.finisherFx&&game.tick-game.finisherFx.tick>66)game.finisherFx=null;
  tickChronicleCombat(game.combat);
  if(game.burst && ++game.burst.age>30)game.burst=null;
  if(game.noticeTime>0 && --game.noticeTime===0)game.notice=null;
  const p=game.player;
  if(p.invulnerable>0)p.invulnerable--;
  if(p.hurt>0)p.hurt--;
  if (p.attack > 0) p.attack--;
  if (game.swapQueued)selectChronicleHero(game,game.progress.hero==='ronin'?'akari':
    game.progress.hero==='akari'&&game.progress.renJoined?'ren':'ronin');
  const scoreInput=game.score.pending;game.score.pending=undefined;
  const restingShelf=scoreInput?.kind==='ability'&&p.grounded&&!p.swimming&&interactionAt(game)==='rest';
  advanceScore(game,scoreInput,(x,y,u,v)=>techniqueBlocked(game,x,y,u,v),maxChronicleHealth(game.progress),restingShelf);
  const casting = game.progress.hero === 'akari';
  const guest=isDungeons2Hero(game.progress.hero)?dungeons2Profile(game.progress.hero):null;
  const swimming=isChronicleWater(game.progress.room,p,game.bell?.water,game.tick);
  if (casting && p.attack === 21) {
    game.star = { x: p.x + p.face * 14, y: p.y - 19*p.gravity, vx: p.face * (swimming ? 6 : 8), life: swimming ? 29 : 22 };
  }
  if(guest?.design.ranged&&p.attack===guest.design.recovery-8){
    const [speed,life]=guest.design.ranged;
    game.star={x:p.x+p.face*14,y:p.y-19*p.gravity,vx:p.face*speed*(swimming?.78:1),life,guestColor:guest.color};
  }
  const oldRequest=game.combat.request;
  const cast=takeChronicleCast(game.combat,!p.attack&&!p.hurt&&!p.dash,p.x,p.y-19*p.gravity,p.face,p.gravity,
    game.finisherTraining||finisherLearned(game.progress,game.progress.hero));
  if(!cast&&oldRequest&&!game.combat.request&&game.combat.feedback==='locked')tell(game,'finisherLocked');
  if(cast){
    if(!game.finisherTraining&&recordTechniqueCast(game.progress,cast))game.saveNeeded=true;
    const cue=verifiedCastCue(cast);
    if(cue?.cue==='finisher')game.finisherFx={...cast,hero:cue.hero,tick:game.tick};
    const shielding=CHRONICLE_TECHNIQUES[cast.id].kind==='guard';
    game.burst={x:cast.x,y:cast.y,kind:shielding?'guard':'star',age:0};
    if(shielding)p.invulnerable=Math.max(p.invulnerable,CHRONICLE_TECHNIQUES[cast.id].life);
  }
  if(input.attack && !cast && !p.attack && !p.hurt){p.attack=guest?.design.recovery??(casting?29:21);p.swingConnected=false;}
  if(game.progress.room===MOBILITY_ROOM&&game.mobility.ready){
    applyMobility(game.mobility,p,{action:input.mobility,dir:input.direction,jump:input.jump,attack:input.attack},game.tick,currentBlocks(game));
  }
  tickLanternMoth(game.lanternMoth,game.progress.room,p,input.heldJump);
  let dashMoving=false;
  if(game.mobility.target){
    p.vx=game.mobility.target.x-p.x;p.vy=game.mobility.target.y-p.y;p.dash=0;
  }else if(swimming) advanceSwim(game,input);
  else{
    advanceJump(game,input.direction);
    if(!p.hurt && !p.dash && !p.kickLock && input.direction)p.face=input.direction;
    if(input.dash && !game.mobility.folded && !game.score.ailments.bind && !p.usedDash && !p.dash && !p.hurt && !p.kickLock){p.dash=11;p.usedDash=true;p.invulnerable=Math.max(p.invulnerable,11);}
    dashMoving=p.dash>0;
    if(dashMoving){p.vx=p.face*7.4;p.vy=0;p.dash--;}
    else{
      if(!p.hurt&&!p.kickLock){
        const enabledFrost=activeScoreAbility(game.progress,'frostStep');
        const sliding=!enabledFrost&&p.grounded&&frostSurfaces(game.progress.room).some(([x,y,w])=>p.y===y&&p.x>=x&&p.x<x+w);
        const speed=(sliding?RUN_SPEED*1.13:RUN_SPEED)*mobilitySpeed(game.mobility)*(game.score.ailments.bind?.47:1);
        const friction=(p.grounded?snowglassTraction(game.progress.room,p,enabledFrost,!!input.direction):undefined)??(sliding?input.direction?.27:.16:p.grounded?.74:.43);
        p.vx=ease(p.vx,input.direction*speed,friction);
      }
      let falling=p.vy*p.gravity;
      if(!input.heldJump && game.tick>=game.mobility.holdRiseUntil && falling< -3.5 && !p.hurt && !p.kickLock)falling=-3.5;
      const tide=starTideAt(game.starTide,p);
      p.vy=tide&&!p.hurt?Math.max(tide.top-p.y,ease(p.vy,-5.2,.35)):Math.min(12,falling+GRAVITY)*p.gravity;
      applyMothLift(game.lanternMoth,p);
    }
  }
  // Prevent repeated ground dashes with a single press; landing clears the air use.
  const wasGrounded=p.grounded, fall=p.vy*p.gravity, previousX=p.x;
  moveActor(game,dashMoving);
  tickLanternMoth(game.lanternMoth,game.progress.room,p,input.heldJump);
  if(game.mobility.ready)finishMobility(game.mobility,p,game.tick,()=>hurtPlayer(game,-p.face));
  // Animation follows travel, never the wall clock. A blocked run and hit stop freeze the stride.
  if(p.grounded&&!dashMoving&&!swimming){
    const travel=Math.min(Math.abs(p.vx),Math.abs(p.x-previousX));
    p.stride=(p.stride+travel/54)%1;
  }
  p.landing=!p.grounded||swimming?0:!wasGrounded&&fall>3?8:Math.max(0,p.landing-1);
  if(game.progress.room==='rememberedClassroom'&&p.y>ROOMS.rememberedClassroom.height!){
    const anchor=CLASSROOM_SWITCHES[p.x<548?0:1];
    game.player={...newActor(anchor,p.hearts),face:p.face};
    game.star=null;
    game.burst={...anchor,y:anchor.y-14,kind:'swap',age:0};
    setChronicleView(game,game.viewWidth);
    return;
  }
  p.swimming=isChronicleWater(game.progress.room,p,game.bell?.water,game.tick);
  if (p.swimming && !game.progress.tideBreath) {
    p.air=Math.max(0,p.air-1);
    if (!p.air && !p.invulnerable) hurtPlayer(game,-p.face);
  } else if (p.air<FULL_AIR) {
    p.air=Math.min(FULL_AIR,p.air+12);
  }
  advanceStar(game);
  advanceChronicleCast(game);
  advanceScoreGlyphs(game,(x,y,u,v)=>techniqueBlocked(game,x,y,u,v));
  advanceWave(game);
  advanceForgeHeat(game);
  fight(game);
  if(gotFieldTargets(game)){
    if(game.progress.hero!=='akari' && !guest?.design.ranged && !p.swingConnected && p.attack>=10 && p.attack<=15 &&
      strikeField(game,p.x,p.y-16,p.x+p.face*meleeReach(game.progress.hero),p.y-16,1,10,
        m=>!techniqueBlocked(game,p.x,p.y-16,m.x,m.y-11)))p.swingConnected=true;
    stepCompanion(game,(x,y,u,v)=>techniqueBlocked(game,x,y,u,v));
    tickField(game,hurtPlayer,(x,y,u,v)=>techniqueBlocked(game,x,y,u,v),maxChronicleHealth(game.progress));
  }
  fightPrism(game);
  fightBell(game);
  fightWarden(game);
  fightGateWarden(game);
  fightCantor(game);
  if(game.lastBell){
    fightLastBell(game);
    if(!game.lastBell)return;
  }
  if(p.hearts<=0)useSurveyReserve(game,maxChronicleHealth(game.progress),'lethal');
  if(p.hearts<=0){
    Object.assign(game,createChronicle(game.progress,game.viewWidth,game.lessonsEnabled,game.finisherTraining),{tick:game.tick,saveNeeded:game.saveNeeded});
    tell(game,'defeat');
    return;
  }
  discoverPassages(game);
  if(input.interact)interact(game);
  game.camera+=(cameraPosition(game)-game.camera)*.13;
  game.cameraY+=(verticalCamera(game.progress.room, game.player.y)-game.cameraY)*.16;
}

const gotFieldTargets=(game:Game)=>game.field.mobs.length>0;

function cameraPosition(game: Game) {
  const room=ROOMS[game.progress.room];
  return clamp(game.player.x-game.viewWidth*.43,0,room.width-game.viewWidth);
}

function verticalCamera(roomId: RoomId, y: number) {
  const height=ROOMS[roomId].height??VIEW_HEIGHT;
  return clamp(y-VIEW_HEIGHT*.65,0,height-VIEW_HEIGHT);
}

export function setChronicleView(game: Game, width: number) {
  game.viewWidth=width;
  game.camera=cameraPosition(game);
  game.cameraY=verticalCamera(game.progress.room,game.player.y);
}

