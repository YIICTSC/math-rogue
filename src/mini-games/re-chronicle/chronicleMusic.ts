import type { RoomId } from './save.ts';
import type { PixelRpgTrack } from '../pixel-rpg/music.ts';

export type ChronicleTrack = PixelRpgTrack | 'school_psyche' | 'dungeon_science' | 'dungeon_roof' | 'dungeon_music' | 'dungeon_gym' | 'dungeon_library' | 'dungeon_boss';

// Require an explicit cue for every new room. Adjacent rooms sharing a cue
// keep the current playhead.
export const roomMusic = {
  hall:'school_psyche', court:'pixel-rpg-world', basement:'pixel-rpg-underwater',
  cavern:'pixel-rpg-cave', tree:'pixel-rpg-forest', library:'dungeon_library',
  elcion:'pixel-rpg-academy', clocktower:'dungeon_science',
  temple:'pixel-rpg-underwater', tidalVault:'pixel-rpg-underwater',
  furnace:'dungeon_science', kiln:'dungeon_gym', furnaceWarden:'dungeon_gym',
  permafrost:'dungeon_roof', frostSpire:'dungeon_roof',
  observatory:'pixel-rpg-sky', gravityGallery:'pixel-rpg-sky',
  boundaryCastle:'pixel-rpg-castle', twinGate:'pixel-rpg-castle',
  memoryEnd:'pixel-rpg-sorrow', rememberedClassroom:'pixel-rpg-reunion', echoBelfry:'dungeon_music',
  resonanceWalk:'dungeon_music', resonanceShaft:'dungeon_music',
  resonanceCistern:'pixel-rpg-underwater', resonanceGallery:'dungeon_music',
  tideMarkFlume:'pixel-rpg-sea', siltShaft:'pixel-rpg-cave', lanternMine:'pixel-rpg-cave',
  oreWeir:'dungeon_science', rainGaugeDock:'pixel-rpg-sea', countertideLock:'pixel-rpg-sea',
  spillwayCistern:'pixel-rpg-underwater', bellmouthDrain:'pixel-rpg-underwater',
  saltglassBasin:'pixel-rpg-underwater', assayRail:'dungeon_science', bellowsChasm:'dungeon_gym',
  oreBalance:'dungeon_science', graftTerrace:'pixel-rpg-forest', canopyExchange:'pixel-rpg-village',
  snowglassPost:'dungeon_roof', rimeRibbon:'dungeon_roof', driftHollow:'pixel-rpg-cave',
  crystalSwitchback:'pixel-rpg-cave', kiteViaduct:'pixel-rpg-airship', thawMarket:'pixel-rpg-city',
  summitRelay:'pixel-rpg-sky', cloudseedPorch:'pixel-rpg-sky', fogglassFernery:'pixel-rpg-forest',
  trellisChimney:'pixel-rpg-forest', cisternCanopy:'pixel-rpg-forest', blossomGantry:'pixel-rpg-forest',
  sunwheelBed:'pixel-rpg-academy', windseedLoft:'pixel-rpg-airship', starwindApron:'pixel-rpg-sky',
  lensGarden:'pixel-rpg-sky', gustBellwell:'dungeon_music', signalBattery:'dungeon_science',
  starwindLantern:'pixel-rpg-sky', skywatchLedge:'pixel-rpg-sky',
  mirrorFoyer:'dungeon_music', velvetWings:'dungeon_music', trapdoorCellar:'pixel-rpg-cave',
  goboBridge:'dungeon_music', flyLoft:'dungeon_music', whisperBox:'pixel-rpg-sorrow',
  afterimageStage:'pixel-rpg-sorrow', backstageFoundry:'dungeon_science',
  papercutRun:'dungeon_library', weftShaft:'dungeon_science', diePressHall:'dungeon_science',
  enamelArchive:'dungeon_library', shadowKiln:'dungeon_gym', duskBindery:'dungeon_library',
  marbledStacks:'dungeon_library', foreEdgePanorama:'pixel-rpg-world', bookliftWell:'dungeon_library',
  vellumArcade:'dungeon_library', marginaliaStudy:'dungeon_library', vesperIndex:'pixel-rpg-sorrow',
  mistMarketApproach:'pixel-rpg-city', awningCrossing:'pixel-rpg-city', rainCistern:'pixel-rpg-underwater',
  clothSailRoof:'pixel-rpg-airship', teaLanternCourt:'pixel-rpg-village', rooftopMarketExchange:'pixel-rpg-city',
  mooringArrival:'pixel-rpg-sea', compassQuay:'pixel-rpg-sea', halyardSpire:'pixel-rpg-airship',
  ballastHold:'pixel-rpg-underwater', chartCabin:'dungeon_library', severedDrydock:'pixel-rpg-sea',
  starwakeExchange:'pixel-rpg-sky', atriumCrossing:'pixel-rpg-academy', arcMinute:'dungeon_science',
  lampwaterChannel:'pixel-rpg-underwater', canopyPennants:'pixel-rpg-forest', turntableLoft:'dungeon_music',
  crossingArchive:'dungeon_library', bellHomeLanding:'pixel-rpg-reunion',
  // The reflected library uses one uninterrupted cue across the three optional chambers.
  echoTypeRain:'dungeon_library', echoGaugeWell:'dungeon_library', echoWaxRidge:'dungeon_library',
} as const satisfies Record<RoomId, ChronicleTrack>;

export type ChronicleMusicScene = 'credits'|'recruitment'|'reunion'|'notebook'|'lesson'|'echoRescue'|'echoQuiet'|'echoLetter';
export type ChronicleGuardianKind = 'academy'|'root'|'lantern'|'reef'|'kiln'|'dial';
const storyMusic = {
  credits:'pixel-rpg-ending', recruitment:'pixel-rpg-reunion', reunion:'pixel-rpg-reunion',
  notebook:'pixel-rpg-sorrow', lesson:'pixel-rpg-job', echoRescue:'pixel-rpg-opening',
  echoQuiet:'pixel-rpg-sorrow', echoLetter:'pixel-rpg-ending',
} as const satisfies Record<ChronicleMusicScene,ChronicleTrack>;
const guardianMusic = {
  academy:'pixel-rpg-strong', root:'pixel-rpg-strong',
  lantern:'dungeon_boss', reef:'dungeon_boss', kiln:'dungeon_boss', dial:'dungeon_boss',
} as const satisfies Record<ChronicleGuardianKind,ChronicleTrack>;

export function engagedChronicleGuardian(
  guardian: {kind:ChronicleGuardianKind;x:number;y:number;phase:string}|null,
  player: {x:number;y:number},
  previous?:ChronicleGuardianKind,
): ChronicleGuardianKind|undefined {
  if(!guardian)return;
  // Crossing the inner threshold begins the cue; stay in the outer ring
  // until it is safely left so hovering at an edge doesn't restart music.
  const held=previous===guardian.kind;
  const near=Math.abs(player.x-guardian.x)<=(held?215:145)&&Math.abs(player.y-guardian.y)<=(held?155:115);
  return (near||guardian.phase==='charge'||guardian.phase==='lunge'||guardian.phase==='rest')?guardian.kind:undefined;
}

export function sceneMusic(
  room?:RoomId,
  boss?:string,
  mode?:string,
  detail: {scene?:ChronicleMusicScene; guardian?:ChronicleGuardianKind} = {},
): ChronicleTrack {
  if(detail.scene)return storyMusic[detail.scene];
  if(!room)return 'pixel-rpg-title';
  if(boss && mode && mode!=='dormant' && mode!=='cleared'){
    if(boss==='lastBell')return 'pixel-rpg-final';
    if(boss==='cantor'||boss==='gateWarden')return 'pixel-rpg-boss';
    return 'dungeon_boss';
  }
  if(detail.guardian)return guardianMusic[detail.guardian];
  return roomMusic[room];
}

const playback = {mode:'NEW',theme:'elementary'} as const;
type Playback = typeof playback;
type Lease = (()=>void)&{update:(cue:ChronicleTrack,options:Playback)=>void};
/** The mini-game owns one music scope for its entire mount. No child interlude owns
 * a lease that could restore an obsolete map theme after game exit. */
export function createChronicleMusicSession(acquire:(cue:ChronicleTrack,options:Playback,priority:number)=>Lease) {
 let lease: Lease|undefined;
 let cue: ChronicleTrack|undefined;
 return {
  set(next:ChronicleTrack) {
   if(lease&&cue===next)return;
   cue=next;
   if(!lease)lease=acquire(next,playback,25);
   else lease.update(next,playback);
  },
  dispose() {
   const owned=lease;
   lease=undefined;cue=undefined;
   owned?.();
  },
 };
}
