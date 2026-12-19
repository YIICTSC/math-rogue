import {newRoomLesson,restoreRoomLesson,type RoomLesson} from './chronicleRoomLesson.ts';
import { restoreFolio, type ChronicleFolio } from './chronicleFieldJournal.ts';
import {ECHO_TRAIL_ROOMS,ECHO_TRAIL_ROUTES,isEchoRoom,restoreEchoTrail,validEchoTrailSave,type EchoTrailSaved} from './echoTrail.ts';
import {restoreFinalEcho,type FinalEchoSaved} from './finalEcho.ts';
import { restoreTechniqueJournal, type TechniqueJournal } from './chronicleTechniqueJournal.ts';
import { DESTINATION_ROOMS,DESTINATION_ROUTES,isDestinationRoom,isDestinationRoute,verifyDestinationTrail } from './finalDistrictRegistry.ts';
import { SPINE_ROOMS,SPINE_ROUTES,isSpineRoom,validBackstageSave } from './backstageSpineRegistry.ts';
import { CHRONICLE_PRIMARY_KEY, chronicleSlotKey, selectedChronicleSlot } from './chronicleSaveSlots.ts';
import { restoreMirrorPosts, type MirrorId } from './mirrorRegister.ts';
import { restoreCompanions, type Companions } from './companionRoster.ts';
import { restoreSurveyKit, type SurveyKit } from './chronicleSurveyKit.ts';
import { FROST_CROWN_ROOMS,FROST_CROWN_ROUTES,isCrownRoom,validFrostCrownSave } from './frostCrownRegistry.ts';
import {dungeons2Unlocked,isDungeons2Hero,type Dungeons2HeroId} from './dungeons2Guests.ts';
import { restoreScorePack, type ScorePack } from './chronicleScorePack.ts';
import { emptyFieldGear, restoreFieldGear, type FieldGear } from './fieldEquipment.ts';
import { EXTRACTION_REACH_ROOMS, EXTRACTION_REACH_ROUTES, isReachRoom, validExtractionReachSave } from './phase40Registry.ts';
import { TIDE_ANNEX_ROOMS, TIDE_ANNEX_ROUTES, canOpenTideAnnexShortcut } from './tideAnnexRooms.ts';
import { CANAL_VALVE, KILN_VALVE } from './forge.ts';

export const CHRONICLE_SAVE_KEY = CHRONICLE_PRIMARY_KEY;
const LEGACY_ROOMS = ['hall', 'court', 'basement', 'cavern', 'tree', 'library'] as const;
export const RESONANCE_ROOMS = ['resonanceWalk', 'resonanceShaft', 'resonanceCistern', 'resonanceGallery'] as const;
export const ROOM_IDS = [...LEGACY_ROOMS, 'elcion', 'clocktower', 'temple', 'tidalVault', 'furnace', 'kiln',
  'furnaceWarden', 'permafrost', 'frostSpire', 'observatory', 'gravityGallery', 'boundaryCastle', 'twinGate', 'memoryEnd',
  'rememberedClassroom', 'echoBelfry', ...RESONANCE_ROOMS, ...TIDE_ANNEX_ROOMS, ...EXTRACTION_REACH_ROOMS, ...FROST_CROWN_ROOMS, ...SPINE_ROOMS, ...DESTINATION_ROOMS] as const;
// ROOM_IDS is the canonical one-hundred-room campaign. The reflection trip is optional.
export const ALL_ROOM_IDS=[...ROOM_IDS,...ECHO_TRAIL_ROOMS] as const;
export type RoomId = typeof ALL_ROOM_IDS[number];
export type HeroId = 'ronin' | 'akari' | 'ren' | Dungeons2HeroId;
export const ALL_RELAYS = 0b11;
const LEGACY_ROUTES = ['academy', 'hatch', 'sluice', 'drain', 'prism', 'roots', 'archive', 'index'] as const;
const RESONANCE_ROUTES = ['resonanceGate', 'resonanceRise', 'resonanceDrain', 'resonanceUpper', 'resonanceLower', 'resonanceReturn'] as const;
export const ROUTE_IDS = [...LEGACY_ROUTES, 'elcionGate', 'elcionReturn', 'clockGate', 'clockReturn', 'tideGate', 'tideReturn',
  'vaultGate', 'vaultShortcut', 'forgeEntry', 'kilnEntry', 'kilnBypass', 'wardenEntry', 'frostGate', 'spireGate', 'starGate', 'starReturn', 'gravityGate', 'gravityReturn', 'castleGate', 'boundaryReturn', 'twinGate', 'endGate',
  'classroomGate', 'schoolReturn', 'belfryDoor', ...RESONANCE_ROUTES, ...TIDE_ANNEX_ROUTES, ...EXTRACTION_REACH_ROUTES, ...FROST_CROWN_ROUTES, ...SPINE_ROUTES, ...DESTINATION_ROUTES] as const;
export const ALL_ROUTE_IDS=[...ROUTE_IDS,...ECHO_TRAIL_ROUTES] as const;
export type RouteId = typeof ALL_ROUTE_IDS[number];

export type ChronicleProgress = {
  fieldGear:FieldGear;
  techniqueJournal?:TechniqueJournal;
  echoTrail?:EchoTrailSaved;
  scorePack?:ScorePack;
  room: RoomId;
  cleared: boolean;
  leap: boolean;
  recovered: boolean;
  /** Legacy completion bit retained only for older saves. */
  studied: boolean;
  roomLesson:RoomLesson;
  akariJoined: boolean;
  renJoined: boolean;
  hero: HeroId;
  relays: number;
  rootDefeated: boolean;
  prismDefeated: boolean;
  treeMemory: boolean;
  surveyKit?:SurveyKit;
  companions?:Companions;
  mirrorPosts?:MirrorId[];
  folio?:ChronicleFolio;
  wallKick: boolean;
  archiveMemory: boolean;
  canopySeed: boolean;
  lanternDefeated: boolean;
  phaseDash: boolean;
  tideBreath: boolean;
  reefDefeated: boolean;
  bellDefeated: boolean;
  forgeValves: number;
  kilnDefeated: boolean;
  forgeWardenDefeated: boolean;
  frostStep: boolean;
  starChart: boolean;
  gravitySeal: boolean;
  balanceLens: boolean;
  boundaryMirrors: number;
  boundaryMark: boolean;
  gateWardenDefeated: boolean;
  endEcho: boolean;
  classroomMemory: boolean;
  daybreak: boolean;
  belfryMemory: boolean;
  finalEcho?: FinalEchoSaved;
  visited: RoomId[];
  discovered: RouteId[];
};

export const newChronicleProgress = (): ChronicleProgress => ({
  fieldGear:emptyFieldGear(), room: 'hall', cleared: false, leap: false, recovered: false, studied: false, roomLesson:newRoomLesson(),
  akariJoined: false, renJoined: false, hero: 'ronin', relays: 0, rootDefeated: false,
  prismDefeated: false, treeMemory: false, wallKick: false, archiveMemory: false, canopySeed: false,
  lanternDefeated: false, phaseDash: false, tideBreath: false, reefDefeated: false, bellDefeated: false,
  forgeValves:0, kilnDefeated:false, forgeWardenDefeated:false, frostStep:false, starChart:false, gravitySeal:false, balanceLens:false, boundaryMirrors:0, boundaryMark:false, gateWardenDefeated:false, endEcho:false, classroomMemory:false, daybreak:false, belfryMemory:false, visited: ['hall'], discovered: [],
});

function validMask(value: unknown, count: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < (1 << count);
}

function restoreIds<T extends string>(value: unknown, ids: readonly T[], legacy: readonly string[] | null): T[] | null {
  if (legacy) {
    if (!validMask(value, legacy.length)) return null;
    return ids.filter(id => {
      const index = legacy.indexOf(id);
      return index >= 0 && (value & (1 << index)) !== 0;
    });
  }
  if (!Array.isArray(value) || !value.every(id => ids.includes(id))) return null;
  return [...new Set<T>(value)];
}

export function readChronicleSave(): ChronicleProgress | null {
  try { return decodeChronicleSave(localStorage.getItem(chronicleSlotKey(selectedChronicleSlot()))); } catch { return null; }
}
export function decodeChronicleSave(raw:string|null):ChronicleProgress|null {
  try {
    if (!raw) return null;
    const save = JSON.parse(raw);
    if (!Number.isInteger(save?.version) || save.version<1 || save.version>24 || !ALL_ROOM_IDS.includes(save.room)) return null;
    if (['cleared', 'leap', 'recovered', 'studied'].some(flag => typeof save[flag] !== 'boolean')) return null;
    const { room, cleared, leap, recovered, studied } = save;
    if ((recovered && !leap) || (leap && !cleared) || (room === 'basement' && !leap)) return null;
    if(save.version<24&&(isDestinationRoom(room)||isEchoRoom(room)))return null;
    if(save.version<23&&isSpineRoom(room))return null;
    if(save.version<22&&isCrownRoom(room))return null;
    if(save.version<21&&isReachRoom(room))return null;
    if(save.version<20&&TIDE_ANNEX_ROOMS.some(id=>id===room))return null;
    if(save.version<18&&RESONANCE_ROOMS.some(id=>id===room))return null;
    if(save.version<17&&room==='echoBelfry')return null;
    if(save.version<15&&room==='rememberedClassroom')return null;
    if(save.version<14&&(room==='twinGate'||room==='memoryEnd'))return null;
    if(save.version<13&&room==='boundaryCastle')return null;
    if(save.version<12&&room==='gravityGallery')return null;
    if(save.version<11&&(room==='frostSpire'||room==='observatory'))return null;
    if(save.version<10&&(room==='furnaceWarden'||room==='permafrost'))return null;
    if (save.version<9&&(room==='furnace'||room==='kiln'))return null;
    if (save.version < 8 && room === 'tidalVault') return null;
    if (save.version < 7 && room === 'temple') return null;
    if (save.version < 6 && room === 'clocktower') return null;
    if (save.version < 5 && room === 'elcion') return null;
    if (save.version < 4 && room === 'library') return null;
    if (save.version < 3 && (room === 'cavern' || room === 'tree')) return null;
    const oldSawCourt = cleared || room === 'court' || room === 'basement';
    const base: ChronicleProgress = {
      ...newChronicleProgress(), fieldGear:restoreFieldGear(save.fieldGear), ...(save.techniqueJournal?{techniqueJournal:restoreTechniqueJournal(save.techniqueJournal)}:{}), ...(save.scorePack?{scorePack:restoreScorePack(save.scorePack)}:{}), room, cleared, leap, recovered, studied,
      roomLesson:save.version>=24?restoreRoomLesson(save.roomLesson):newRoomLesson(),
      visited: [...new Set<RoomId>(['hall', room, ...(oldSawCourt ? ['court'] as const : [])])],
      discovered: oldSawCourt ? ['academy'] : [],
    };
    if (save.version === 1) return room === 'basement' ? null : base;

    const { akariJoined, hero, relays, rootDefeated } = save;
    if (typeof akariJoined !== 'boolean' || typeof rootDefeated !== 'boolean') return null;
    const renJoined = save.version >= 18 ? save.renJoined : false;
    if (typeof renJoined !== 'boolean' || (renJoined && !akariJoined)) return null;
    if (hero !== 'ronin' && hero !== 'akari' && !(hero === 'ren' && renJoined) && !(isDungeons2Hero(hero)&&save.version>=21&&akariJoined&&save.belfryMemory===true)) return null;
    if (!validMask(relays, 2)) return null;
    if ((!leap && (akariJoined || rootDefeated)) || (!akariJoined && (hero === 'akari' || relays > 0))) return null;
    const party = { ...base, akariJoined, renJoined, hero, relays, rootDefeated };
    if (save.version === 2) {
      if (room === 'basement' || akariJoined || rootDefeated) {
        if (!party.visited.includes('basement')) party.visited.push('basement');
        party.discovered.push('hatch');
      }
      if (relays === ALL_RELAYS) party.discovered.push('sluice');
      return party;
    }

    const { prismDefeated, treeMemory } = save;
    if (typeof prismDefeated !== 'boolean' || typeof treeMemory !== 'boolean') return null;
    const visited = restoreIds(save.visited, ALL_ROOM_IDS, save.version < 5 ? LEGACY_ROOMS : null);
    const discovered = restoreIds(save.discovered, ALL_ROUTE_IDS, save.version < 5 ? LEGACY_ROUTES : null);
    if (!visited?.includes(room) || !visited.includes('hall') || !discovered) return null;
    const terminalHistory=visited.some(isDestinationRoom)||discovered.some(isDestinationRoute);
    if(terminalHistory&&!verifyDestinationTrail(save.version,visited,discovered,save.belfryMemory===true))return null;
    if(!validBackstageSave(save.version,visited,discovered,save.belfryMemory===true,terminalHistory))return null;
    if(!validFrostCrownSave(save.version,visited,discovered,save.starChart===true,save.belfryMemory===true,terminalHistory))return null;
    if(!validExtractionReachSave(save.version,visited,discovered,save.belfryMemory===true,terminalHistory))return null;
    const visitedTide = TIDE_ANNEX_ROOMS.some(id=>visited.includes(id));
    const hasTideRoute = TIDE_ANNEX_ROUTES.some(id=>discovered.includes(id));
    if ((visitedTide || hasTideRoute) && save.version < 20) return null;
    if(save.version<17&&(visited.includes('echoBelfry')||discovered.includes('belfryDoor')))return null;
    if(save.version<15&&(visited.includes('rememberedClassroom')||discovered.includes('classroomGate')||discovered.includes('schoolReturn')))return null;
    if ((visited.includes('cavern') || prismDefeated) && relays !== ALL_RELAYS) return null;
    if ((visited.includes('tree') || treeMemory) && !prismDefeated) return null;
    const explored = { ...party, prismDefeated, treeMemory, visited, discovered };
    if (save.version === 3) {
      return visited.includes('library') || discovered.includes('archive') || discovered.includes('index') ? null : explored;
    }
    const { wallKick, archiveMemory, canopySeed } = save;
    if ([wallKick, archiveMemory, canopySeed].some(flag => typeof flag !== 'boolean')) return null;
    if ((visited.includes('library') || wallKick) && !treeMemory) return null;
    if ((archiveMemory || canopySeed) && !wallKick) return null;
    const lanternDefeated = save.version >= 5 ? save.lanternDefeated : false;
    if (typeof lanternDefeated !== 'boolean') return null;
    if (visited.includes('elcion') && !archiveMemory) return null;
    if (lanternDefeated && !visited.includes('elcion')) return null;
    const phaseDash = save.version >= 6 ? save.phaseDash : false;
    if (typeof phaseDash !== 'boolean') return null;
    const sawTower = visited.includes('clocktower');
    if (save.version < 6 && (sawTower || discovered.includes('clockGate') || discovered.includes('clockReturn'))) return null;
    if ((phaseDash && !sawTower) || (sawTower && !lanternDefeated)) return null;
    const tideBreath = save.version >= 7 ? save.tideBreath : false;
    const reefDefeated = save.version >= 7 ? save.reefDefeated : false;
    if (typeof tideBreath !== 'boolean' || typeof reefDefeated !== 'boolean') return null;
    const sawTemple = visited.includes('temple');
    if (save.version < 7 && (sawTemple || discovered.includes('tideGate') || discovered.includes('tideReturn'))) return null;
    if ((sawTemple && !phaseDash) || ((tideBreath || reefDefeated) && !sawTemple)) return null;
    const bellDefeated=save.version>=8?save.bellDefeated:false;
    const sawVault=visited.includes('tidalVault');
    if (typeof bellDefeated!=='boolean') return null;
    if (save.version<8 && (sawVault || discovered.includes('vaultGate') || discovered.includes('vaultShortcut'))) return null;
    if ((sawVault&&!tideBreath)||(bellDefeated&&!sawVault)) return null;
    const forgeValves=save.version>=9?save.forgeValves:0;
    const kilnDefeated=save.version>=9?save.kilnDefeated:false;
    if(!validMask(forgeValves,2)||typeof kilnDefeated!=='boolean')return null;
    const sawForge=visited.includes('furnace'), sawKiln=visited.includes('kiln');
    if(save.version<9&&(sawForge||sawKiln||discovered.includes('forgeEntry')||discovered.includes('kilnEntry')||discovered.includes('kilnBypass')))return null;
    if((sawForge&&!bellDefeated)||(sawKiln&&(!sawForge||!(forgeValves&CANAL_VALVE))))return null;
    if((forgeValves&&!sawForge)||((forgeValves&KILN_VALVE||kilnDefeated)&&!sawKiln))return null;
    const forgeWardenDefeated=save.version>=10?save.forgeWardenDefeated:false;
    const frostStep=save.version>=10?save.frostStep:false;
    const sawWarden=visited.includes('furnaceWarden'), sawFrost=visited.includes('permafrost');
    if(typeof forgeWardenDefeated!=='boolean'||typeof frostStep!=='boolean')return null;
    if(save.version<10&&(sawWarden||sawFrost||discovered.includes('wardenEntry')||discovered.includes('frostGate')))return null;
    if((sawWarden&&!(forgeValves&KILN_VALVE))||(forgeWardenDefeated&&!sawWarden)||(sawFrost&&!forgeWardenDefeated)||(frostStep&&!sawFrost))return null;
    const starChart=save.version>=11?save.starChart:false;
    const sawSpire=visited.includes('frostSpire'), sawObservatory=visited.includes('observatory');
    if(typeof starChart!=='boolean')return null;
    if(save.version<11&&(sawSpire||sawObservatory||discovered.includes('spireGate')||discovered.includes('starGate')||discovered.includes('starReturn')))return null;
    if((sawSpire&&!frostStep)||(sawObservatory&&!sawSpire)||(starChart&&!sawObservatory))return null;
    const gravitySeal=save.version>=12?save.gravitySeal:false;
    const balanceLens=save.version>=12?save.balanceLens:false;
    const sawGallery=visited.includes('gravityGallery');
    if(typeof gravitySeal!=='boolean'||typeof balanceLens!=='boolean')return null;
    if(save.version<12&&(sawGallery||discovered.includes('gravityGate')||discovered.includes('gravityReturn')))return null;
    if((sawGallery&&!starChart)||(gravitySeal&&!sawGallery)||(balanceLens&&!gravitySeal))return null;
    const boundaryMirrors=save.version>=13?save.boundaryMirrors:0;
    const boundaryMark=save.version>=13?save.boundaryMark:false;
    const sawCastle=visited.includes('boundaryCastle');
    if(!validMask(boundaryMirrors,2)||typeof boundaryMark!=='boolean')return null;
    if(save.version<13&&(sawCastle||discovered.includes('castleGate')||discovered.includes('boundaryReturn')))return null;
    if((sawCastle&&!balanceLens)||((boundaryMirrors||boundaryMark)&&!sawCastle))return null;
    const gateWardenDefeated=save.version>=14?save.gateWardenDefeated:false;
    const endEcho=save.version>=14?save.endEcho:false;
    const sawGate=visited.includes('twinGate'), sawEnd=visited.includes('memoryEnd');
    if(typeof gateWardenDefeated!=='boolean'||typeof endEcho!=='boolean')return null;
    if(save.version<14&&(sawGate||sawEnd||discovered.includes('twinGate')||discovered.includes('endGate')))return null;
    if((sawGate&&!boundaryMark)||(gateWardenDefeated&&!sawGate)||(sawEnd&&!gateWardenDefeated)||(endEcho&&!sawEnd))return null;
    const classroomMemory=save.version>=15?save.classroomMemory:false;
    const sawClassroom=visited.includes('rememberedClassroom');
    if(typeof classroomMemory!=='boolean'||(sawClassroom&&!endEcho)||(classroomMemory&&!sawClassroom))return null;
    if(discovered.includes('schoolReturn')&&!classroomMemory)return null;
    const daybreak=save.version>=16?save.daybreak:false;
    if(typeof daybreak!=='boolean'||(daybreak&&(!classroomMemory||!discovered.includes('schoolReturn'))))return null;
    const sawBelfry=visited.includes('echoBelfry');
    const belfryMemory=save.version>=17?save.belfryMemory:false;
    if(typeof belfryMemory!=='boolean'||((sawBelfry||discovered.includes('belfryDoor'))&&!daybreak)||(belfryMemory&&!sawBelfry))return null;
    const reachedResonance = RESONANCE_ROOMS.some(id=>visited.includes(id)) || RESONANCE_ROUTES.some(id=>discovered.includes(id));
    if(reachedResonance && (save.version < 18 || !belfryMemory))return null;
    // Up through v23 the only first entrance was the lookout. On a proven v24 trail the new lower boardwalk can be the first entry from the opposite bank.
    if (!terminalHistory && (visitedTide || hasTideRoute) && (!belfryMemory || !visited.includes('resonanceGallery'))) return null;
    if (!terminalHistory && visitedTide && (!visited.includes('tideMarkFlume') || !discovered.includes('tideMarkGate'))) return null;
    if (!terminalHistory && hasTideRoute && !visitedTide && discovered.some(id=>id!=='tideMarkGate' && TIDE_ANNEX_ROUTES.some(route=>route===id))) return null;
    if (discovered.includes('oreWeirReturn') && !canOpenTideAnnexShortcut({belfryMemory,visited})) return null;
    if(isDungeons2Hero(hero)&&!dungeons2Unlocked({belfryMemory}))return null;
    if(renJoined && (!belfryMemory || !visited.includes('resonanceWalk')))return null;
    if(discovered.includes('resonanceReturn') && !visited.includes('resonanceGallery'))return null;
    const companions=restoreCompanions(save.companions,{archiveMemory,forgeWardenDefeated});
    const mirrorPosts=restoreMirrorPosts(save.mirrorPosts,{visited,cleared,archiveMemory,forgeWardenDefeated});
    const folio=restoreFolio(save.folio);
    const echoContext={room,visited,discovered,daybreak,belfryMemory};
    const echoTrail=restoreEchoTrail(save.echoTrail,echoContext);
    if(!validEchoTrailSave(save.version,{...echoContext,echoTrail}))return null;
    const finalEcho=restoreFinalEcho(save.finalEcho,{belfryMemory,daybreak,visited});
    return { ...explored, ...(folio?{folio}:{}), ...(finalEcho?{finalEcho}:{}), ...(echoTrail?{echoTrail}:{}), ...(mirrorPosts?{mirrorPosts}:{}), ...(companions?{companions}:{}), ...(save.surveyKit?.calibrated===true?{surveyKit:restoreSurveyKit(save.surveyKit)}:{}), wallKick, archiveMemory, canopySeed, lanternDefeated, phaseDash, tideBreath,
      reefDefeated, bellDefeated, forgeValves, kilnDefeated, forgeWardenDefeated, frostStep, starChart, gravitySeal, balanceLens, boundaryMirrors, boundaryMark, gateWardenDefeated, endEcho, classroomMemory, daybreak, belfryMemory };
  } catch { return null; }
}

export function writeChronicleSave(progress: ChronicleProgress): boolean {
  try {
    localStorage.setItem(chronicleSlotKey(selectedChronicleSlot()), JSON.stringify({ ...progress, version: 24 }));
    return true;
  } catch { return false; }
}

export function clearChronicleSave() {
  try { localStorage.removeItem(chronicleSlotKey(selectedChronicleSlot())); } catch { /* Storage may be unavailable. */ }
}
