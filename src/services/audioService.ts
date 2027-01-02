import {isElementaryProtagonist} from '../three/protagonistCatalog';
import type {IslandActionCue} from '../mini-games/gakuro-island/islandActionFeedback';
import { PIXEL_RPG_MUSIC, PIXEL_RPG_MUSIC_FALLBACKS, type PixelRpgTrack } from '../mini-games/pixel-rpg/music';
import { tableMaterialNames, nextMaterialTake, TABLE_MATERIAL_GAIN, materialFallback, type TableMaterial } from './traditionalTableSound';
import academyBroadcastVoices from '../mini-games/academy-sports/broadcastVoices.generated.json';
import {ACADEMY_VOICES} from '../mini-games/academy-sports/voiceCatalog';
import {readPoints} from '../point-exchange/store';
import {getSceneBgm} from '../music-creator/library';
import {isScene} from '../music-creator/project';
import {techniqueVoiceParts,dungeonTechniqueKey,type TechniqueSpeechMode,type VoicePart} from '../components/school-dungeon/techniques/voiceParts';
import {isGameAudioInterrupted, prepareWebAudioSession, registerGameAudio, resumeGameAudio} from './webAudioSession';
import { stopQuestionSpeech } from './questionSpeech';
import {createShortPcmWave} from './shortPcmWave';
import lanternVoiceManifest from '../mini-games/lantern-war/voiceManifest.json';
import {crossGameBattleClips} from '../mini-games/lantern-war/battleVoiceBank';
import {lanternWarAddedVoice} from '../mini-games/lantern-war/enemyGrowthVoices';
import {sportsVoicePath,sportsVoiceDuration,sportsVoiceAvailable} from '../mini-games/shared/sportsVoices';
import {STAR_VOICE_IDS} from '../mini-games/star-tide/voiceIds';
import {chronicleVoicePath} from '../components/school-dungeon/chronicles/voices';
import {paperBridgeVoice} from '../data/paperPlaneBridge';
import { cardClubScoreVoice,cardClubVoice,type CardClubVoiceEvent } from '../data/cardClubVoices';
import { summerEndingVoiceLimitMs } from '../data/summerEndingVoices';
import { kochoSuperVoice } from '../mini-games/kocho/superMoves';
import { kochoEnemyVoice, type KochoEnemyVoiceAction } from '../mini-games/kocho/enemyVoices';
import { kochoVoiceDuration } from '../mini-games/kocho/voices';
import type { KochoHeroId } from '../mini-games/kocho/guests';
import {HOBBY_SOUNDS,RHYTHM_PAD_SOUNDS,type HobbySound} from '../mini-games/gakuro-craft/gameAudio';
import {FISHING_SOUNDS,type FishingSound} from '../rpg/fishingAudio';
import { isRushJingle, renderMiniRushCue, type MiniRushCue } from './miniRushSound';

import type { AttackEffectKey, CharacterAppearanceMode, StatusEffectKey } from '../types';
import type { VisualThemeId } from '../data/visualThemes';
import { getHumanoidEnemyVoiceDurationMs } from '../data/humanoidEnemyVoiceDuration';
import { getHumanoidEnemyVoiceProfile, type HumanoidEnemyVoiceAction, type HumanoidEnemyVoiceProfile, type HumanoidEnemyVoiceTarget } from '../data/humanoidEnemyVoiceLines';
import { assetUrl } from '../utils/assetPaths';
import { WEB_PERFORMANCE_MODE, WEB_PRELOAD_ENABLED } from '../config/runtime';

export type BgmThemeId = VisualThemeId | 'magic-female' | 'magic-male' | 'star-tide';
export type QuizShowCue = 'question' | 'correct' | 'incorrect' | 'buzzer' | 'reveal' | 'deadline' | 'results' | 'countdown';
const QUIZ_SHOW_CUES: Record<QuizShowCue, number> = { question: 2200, correct: 2200, incorrect: 1700, buzzer: 800, reveal: 2400, deadline: 2600, results: 2200, countdown: 2300 };
export type BgmPlaybackOptions = {
  /** Pin a scene's asset set when the global BGM setting allows playback. */
  mode?: 'NEW' | 'OLD' | 'STUDY';
  /** Use a specific themed track without changing the user's active theme. */
  theme?: BgmThemeId;
  /** Optional game-specific song for the global NEW soundtrack setting. */
  newModeAsset?: `bgm-new/${string}.mp3`;
};

declare const __APP_ASSET_VERSION__: string | undefined;

const APP_ASSET_VERSION = typeof __APP_ASSET_VERSION__ === 'string' ? __APP_ASSET_VERSION__ : 'dev';
const versionBgmPath = (path: string) =>
    `${path}${path.includes('?') ? '&' : '?'}v=${encodeURIComponent(APP_ASSET_VERSION)}`;
const IS_IOS_BUILD = String(import.meta.env.VITE_APP_PLATFORM || '').trim().toLowerCase() === 'ios';
const IS_ANDROID_BUNDLED_BUILD = String(import.meta.env.VITE_APP_PLATFORM || '').trim().toLowerCase() === 'android' && import.meta.env.VITE_ANDROID_BUNDLED_ASSETS === 'true';
const IS_STEAM_BUILD = String(import.meta.env.VITE_APP_PLATFORM || '').trim().toLowerCase() === 'steam';
// Only the paths proven to be the same recordings are omitted from the Steam
// ASAR. A retained alternate or a development build uses its previous route.
const STEAM_OMITTED_WEB_AUDIO = (() => {
    try {
        const omitted = JSON.parse(String(import.meta.env.VITE_STEAM_OMITTED_WEB_AUDIO || '[]'));
        return new Set<string>(Array.isArray(omitted) ? omitted.filter(value => typeof value === 'string') : []);
    } catch { return new Set<string>(); }
})();
const steamOmittedWebAudio = (path: string) => IS_STEAM_BUILD && STEAM_OMITTED_WEB_AUDIO.has(path);
const MASTER_PLAYBACK_GAIN = 0.4;
const WEB_OPUS_AUDIO_MIME = 'audio/ogg; codecs="opus"';
const THEMED_BGM_TYPES = new Set([
    'battle', 'mid_boss', 'boss', 'final_boss', 'menu', 'map', 'shop', 'event',
    'rest', 'reward', 'victory', 'game_over', 'math', 'relic_select', 'star_tide_sky',
]);

const FLIGHT_SOUNDS = { start:700, canopy:750, thermal:1550, launch:1600, thrust:850, gate:850, land:500, water:1250, hit:550, pulse:410, end:850 } as const;

type CommonSoundEffect =
  | 'select'
  | 'attack'
  | 'block'
  | 'win'
  | 'lose'
  | 'correct'
  | 'wrong'
  | 'buff'
  | 'debuff'
  | 'damage'
  | 'explosion'
  | 'finisher_slash'
  | 'finisher_explosion'
  | 'jump';

type ShogiGimmickSoundProfile = {
  baseSound: CommonSoundEffect;
  notes: readonly [number, number, number, number, number];
  wave: OscillatorType;
  spacing: number;
  duration: number;
  volume: number;
};

const SHOGI_GIMMICK_SOUND_PROFILES: Readonly<Record<string, ShogiGimmickSoundProfile>> = {
  EXPLOSION: { baseSound: 'explosion', notes: [180, 130, 95, 72, 52], wave: 'sawtooth', spacing: 0.035, duration: 0.24, volume: 0.16 },
  WARP: { baseSound: 'jump', notes: [420, 630, 945, 1260, 1680], wave: 'sine', spacing: 0.045, duration: 0.18, volume: 0.13 },
  LASER: { baseSound: 'attack', notes: [1760, 1480, 1180, 900, 660], wave: 'sawtooth', spacing: 0.025, duration: 0.13, volume: 0.11 },
  CLONE: { baseSound: 'buff', notes: [523, 659, 523, 784, 659], wave: 'triangle', spacing: 0.055, duration: 0.2, volume: 0.11 },
  TIME: { baseSound: 'select', notes: [880, 660, 440, 660, 880], wave: 'square', spacing: 0.07, duration: 0.11, volume: 0.09 },
  GRAVITY: { baseSound: 'debuff', notes: [220, 165, 124, 93, 62], wave: 'sine', spacing: 0.05, duration: 0.28, volume: 0.15 },
  PULL: { baseSound: 'debuff', notes: [720, 560, 420, 300, 210], wave: 'sawtooth', spacing: 0.04, duration: 0.18, volume: 0.11 },
  PUSH: { baseSound: 'attack', notes: [210, 300, 440, 620, 860], wave: 'square', spacing: 0.035, duration: 0.16, volume: 0.1 },
  REFLECT: { baseSound: 'block', notes: [760, 1080, 1520, 1080, 760], wave: 'triangle', spacing: 0.04, duration: 0.16, volume: 0.11 },
  TERRAIN: { baseSound: 'buff', notes: [260, 330, 392, 494, 587], wave: 'triangle', spacing: 0.06, duration: 0.22, volume: 0.1 },
  CHAIN: { baseSound: 'attack', notes: [330, 495, 660, 990, 1320], wave: 'square', spacing: 0.045, duration: 0.15, volume: 0.1 },
  REVIVE: { baseSound: 'correct', notes: [294, 392, 523, 659, 988], wave: 'sine', spacing: 0.065, duration: 0.24, volume: 0.13 },
  FORECAST: { baseSound: 'select', notes: [740, 880, 1047, 1319, 1568], wave: 'triangle', spacing: 0.06, duration: 0.18, volume: 0.1 },
  SWAP: { baseSound: 'jump', notes: [520, 780, 1040, 780, 520], wave: 'square', spacing: 0.035, duration: 0.14, volume: 0.09 },
  SILENCE: { baseSound: 'debuff', notes: [360, 270, 180, 135, 90], wave: 'sine', spacing: 0.075, duration: 0.12, volume: 0.07 },
  PHASE: { baseSound: 'jump', notes: [610, 915, 1220, 1830, 1220], wave: 'sine', spacing: 0.03, duration: 0.2, volume: 0.09 },
  ROTATE: { baseSound: 'jump', notes: [392, 523, 659, 523, 392], wave: 'triangle', spacing: 0.04, duration: 0.15, volume: 0.1 },
  BLACK_HOLE: { baseSound: 'debuff', notes: [147, 110, 82, 62, 41], wave: 'sawtooth', spacing: 0.055, duration: 0.32, volume: 0.14 },
  TELEPORT: { baseSound: 'jump', notes: [660, 880, 1320, 1760, 2349], wave: 'sine', spacing: 0.028, duration: 0.16, volume: 0.1 },
  FREEZE: { baseSound: 'block', notes: [1320, 1760, 1480, 1980, 2350], wave: 'triangle', spacing: 0.035, duration: 0.18, volume: 0.09 },
  BARRIER: { baseSound: 'block', notes: [440, 554, 659, 880, 1109], wave: 'square', spacing: 0.025, duration: 0.24, volume: 0.08 },
  TRANSFORM: { baseSound: 'buff', notes: [330, 440, 587, 784, 1175], wave: 'sawtooth', spacing: 0.055, duration: 0.24, volume: 0.1 },
};

const MINI_RUSH_VOICE = 'mini-rush-voice';
const MAHJONG_DECLARATION_VOICE = 'mahjong-declaration-voice';
// Exact Irodori assets released in reviewed batches; absent pairs use the existing synthesized voice.
const RECORDED_MAHJONG_DECLARATIONS = new Set<string>([
  'high-school-assassin/chi',
  'high-school-assassin/kan',
  'high-school-assassin/pon',
  'high-school-assassin/riichi',
  'high-school-assassin/ron',
  'high-school-assassin/tsumo',
  'high-school-bard/chi',
  'high-school-bard/kan',
  'high-school-bard/pon',
  'high-school-bard/riichi',
  'high-school-bard/ron',
  'high-school-bard/tsumo',
  'high-school-caretaker/chi',
  'high-school-caretaker/kan',
  'high-school-caretaker/pon',
  'high-school-caretaker/riichi',
  'high-school-caretaker/ron',
  'high-school-caretaker/tsumo',
  'high-school-chef/chi',
  'high-school-chef/kan',
  'high-school-chef/pon',
  'high-school-chef/riichi',
  'high-school-chef/ron',
  'high-school-chef/tsumo',
  'high-school-dodgeball/chi',
  'high-school-dodgeball/kan',
  'high-school-dodgeball/pon',
  'high-school-dodgeball/riichi',
  'high-school-dodgeball/ron',
  'high-school-dodgeball/tsumo',
  'high-school-gardener/chi',
  'high-school-gardener/kan',
  'high-school-gardener/pon',
  'high-school-gardener/riichi',
  'high-school-gardener/ron',
  'high-school-gardener/tsumo',
  'high-school-librarian/chi',
  'high-school-librarian/kan',
  'high-school-librarian/pon',
  'high-school-librarian/riichi',
  'high-school-librarian/ron',
  'high-school-librarian/tsumo',
  'high-school-mage/chi',
  'high-school-mage/kan',
  'high-school-mage/pon',
  'high-school-mage/riichi',
  'high-school-mage/ron',
  'high-school-mage/tsumo',
  'high-school-warrior/chi',
  'high-school-warrior/kan',
  'high-school-warrior/pon',
  'high-school-warrior/riichi',
  'high-school-warrior/ron',
  'high-school-warrior/tsumo',
  'magic-akari/chi',
  'magic-akari/kan',
  'magic-akari/pon',
  'magic-akari/riichi',
  'magic-akari/ron',
  'magic-akari/tsumo',
  'magic-elliot/chi',
  'magic-elliot/kan',
  'magic-elliot/pon',
  'magic-elliot/riichi',
  'magic-elliot/ron',
  'magic-elliot/tsumo',
  'magic-hiyori/chi',
  'magic-hiyori/kan',
  'magic-hiyori/pon',
  'magic-hiyori/riichi',
  'magic-hiyori/ron',
  'magic-hiyori/tsumo',
  'magic-koharu/chi',
  'magic-koharu/kan',
  'magic-koharu/pon',
  'magic-koharu/riichi',
  'magic-koharu/ron',
  'magic-koharu/tsumo',
  'magic-leon/chi',
  'magic-leon/kan',
  'magic-leon/pon',
  'magic-leon/riichi',
  'magic-leon/ron',
  'magic-leon/tsumo',
  'magic-madoka/chi',
  'magic-madoka/kan',
  'magic-madoka/pon',
  'magic-madoka/riichi',
  'magic-madoka/ron',
  'magic-madoka/tsumo',
  'magic-minato/chi',
  'magic-minato/kan',
  'magic-minato/pon',
  'magic-minato/riichi',
  'magic-minato/ron',
  'magic-minato/tsumo',
  'magic-mirai/chi',
  'magic-mirai/kan',
  'magic-mirai/pon',
  'magic-mirai/riichi',
  'magic-mirai/ron',
  'magic-mirai/tsumo',
  'magic-rei/chi',
  'magic-rei/kan',
  'magic-rei/pon',
  'magic-rei/riichi',
  'magic-rei/ron',
  'magic-rei/tsumo',
  'magic-ren/chi',
  'magic-ren/kan',
  'magic-ren/pon',
  'magic-ren/riichi',
  'magic-ren/ron',
  'magic-ren/tsumo',
  'magic-riku/chi',
  'magic-riku/kan',
  'magic-riku/pon',
  'magic-riku/riichi',
  'magic-riku/ron',
  'magic-riku/tsumo',
  'magic-sakuya/chi',
  'magic-sakuya/kan',
  'magic-sakuya/pon',
  'magic-sakuya/riichi',
  'magic-sakuya/ron',
  'magic-sakuya/tsumo',
  'magic-sera/chi',
  'magic-sera/kan',
  'magic-sera/pon',
  'magic-sera/riichi',
  'magic-sera/ron',
  'magic-sera/tsumo',
  'magic-shizuku/chi',
  'magic-shizuku/kan',
  'magic-shizuku/pon',
  'magic-shizuku/riichi',
  'magic-shizuku/ron',
  'magic-shizuku/tsumo',
  'magic-soma/chi',
  'magic-soma/kan',
  'magic-soma/pon',
  'magic-soma/riichi',
  'magic-soma/ron',
  'magic-soma/tsumo',
  'magic-tsubasa/chi',
  'magic-tsubasa/kan',
  'magic-tsubasa/pon',
  'magic-tsubasa/riichi',
  'magic-tsubasa/ron',
  'magic-tsubasa/tsumo',
  'magic-yamato/chi',
  'magic-yamato/kan',
  'magic-yamato/pon',
  'magic-yamato/riichi',
  'magic-yamato/ron',
  'magic-yamato/tsumo',
]);
const MINI_RUSH_FOLEY = 'mini-rush-foley';
const MINI_RUSH_JINGLE = 'mini-rush-jingle';

function setMediaElementVolume(audio: HTMLAudioElement, volume: number) {
    try {
        if (Math.abs(audio.volume - volume) > 0.001) audio.volume = volume;
        // Some mobile WebKit versions ignore the setter and keep volume at 1.
        return Math.abs(audio.volume - volume) <= 0.001;
    } catch {
        return false;
    }
}

class AudioService {
  private traditionalSoundGeneration = 0;
  private traditionalSoundTake: Partial<Record<TableMaterial, number>> = {};
  private htmlSfxLevels = new WeakMap<HTMLAudioElement, number>();
  private htmlSfxBakedLevels = new WeakMap<HTMLAudioElement, number>();
  private miniRushGeneration = 0;
  private readonly nativePocketSettingsListeners = new Set<() => void>();
  private rpgHeroVoice: {theme:'high-school'|'magic';heroId:string}|null=null;
  public setRpgHeroVoice(voice:{theme:'high-school'|'magic';heroId:string}|null){this.rpgHeroVoice=voice;}
  public playRpgHeroVoice(action:'attack'|'damage'|'skill'|'finish'|'defeat'='attack'){const voice=this.rpgHeroVoice;if(!voice)return Promise.resolve(false);if(voice.theme==='high-school')return this.playHighSchoolVoiceFile(voice.heroId,`${action==='skill'?'power':action}-${Math.floor(Math.random()*5)+1}`);return this.redirectMagicHeroVoice(voice.heroId,action==='damage'?'damage':action==='skill'?'spell':'attack');}
  private redirectMagicHeroVoice(heroId:string,action:'attack'|'damage'|'spell'){const voice=this.rpgHeroVoice;this.rpgHeroVoice=null;const result=this.playMagicVoice(heroId,action);this.rpgHeroVoice=voice;return result;}

  private ctx: AudioContext | null = null;
  private unregisterAudio?: () => void;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  
  private isMuted: boolean = false;
  private isPlayingBGM: boolean = false;
  private isBgmPaused: boolean = false;
  private hasUnlockedAudio: boolean = false;
  private backgroundPlaybackEnabled: boolean = false;
  private isLooping: boolean = true;
  private currentBgmType: string | null = null;
  private customBgmScene: string | null = null;
  private bgmAdvanceMode: 'random' | 'sorted' = 'random';
  private bgmSequence: string[] = [];
  
  private readonly bgmEnabledListeners = new Set<(enabled: boolean) => void>();
  private bgmMode: 'OSCILLATOR' | 'NEW' | 'OLD' | 'STUDY' = 'NEW';
  private bgmTheme: BgmThemeId = 'elementary';
  private currentBgmModeOverride: 'NEW' | 'OLD' | 'STUDY' | null = null;
  private currentBgmThemeOverride: BgmThemeId | null = null;
  private currentBgmNewModeAsset: BgmPlaybackOptions['newModeAsset'] = undefined;
  private bgmVolume: number = 1;
  private bgmDuckMultiplier: number = 1;
  private bgmSilencers = new Set<symbol>();
  private sfxVolume: number = 0.6;
  private rpgNotesPlaying: number[] = [];
  private voiceVolume: number = 0.8;
  private audioBuffers: Record<string, AudioBuffer> = {};
  private sfxBuffers: Record<string, AudioBuffer> = {};
  private sfxLoadPromises: Record<string, Promise<AudioBuffer | null> | undefined> = {};
  private voiceBuffers: Record<string, AudioBuffer> = {};
  private voiceLoadPromises: Record<string, Promise<AudioBuffer | null> | undefined> = {};
  private activeSfxSources: Map<string, Set<AudioBufferSourceNode>> = new Map();
  private activeSfxSourceGains: Map<string, Set<GainNode>> = new Map();
  private sfxSourceGains: WeakMap<AudioBufferSourceNode, GainNode> = new WeakMap();
  private activeHtmlSfx: Map<string, Set<HTMLAudioElement>> = new Map();
  private htmlSfxStopTimers: WeakMap<HTMLAudioElement, number> = new WeakMap();
  private sfxPlaybackGenerations: Map<string, number> = new Map();
  private travelerBattleEffectGeneration = 0;
  private magicEventVoiceSequenceId = 0;
  private currentSource: AudioBufferSourceNode | null = null;
  private currentHtmlAudio: HTMLAudioElement | null = null;
  private activeBgmHtmlAudios: Set<HTMLAudioElement> = new Set();
  private preparedBgmHtmlAudios: Map<string, HTMLAudioElement> = new Map();
  private readonly maxPreparedBgmAudios = 3;
  private webOpusSupport: boolean | null = null;
  private bgmHtmlOwners = new WeakMap<HTMLAudioElement, number>();
  private bgmMediaSources: Map<HTMLAudioElement, MediaElementAudioSourceNode> = new Map();
  private playbackGeneration: number = 0;
  private pausedForAppBackground: boolean = false;
  private backgroundSuspendPromise: Promise<void> = Promise.resolve();
  private foregroundRecoveryPromise: Promise<void> | null = null;
  private appIsActive: boolean = true;
  private appLifecycleGeneration: number = 0;

  // Sequencer State
  private nextNoteTime: number = 0;
  private current16thNote: number = 0;
  private total16thNotes: number = 0; // Total counter for long-form composition
  private tempo: number = 120;
  private lookahead: number = 25.0; // ms
  private scheduleAheadTime: number = 0.1; // s
  private timerID: number | null = null;
  
  // Jazz Logic
  private swing: number = 0; // 0 = straight, 0.33 = triplet swing, 0.5 = hard swing

  // Cache buffers
  private noiseBuffer: AudioBuffer | null = null;

  // School Chime (Westminster Quarters): E4, C4, D4, G3 ... G3, D4, E4, C4
  private chimeMelody = [329.63, 261.63, 293.66, 196.00, 0, 0, 0, 0, 196.00, 293.66, 329.63, 261.63, 0, 0, 0, 0];

  private bgmList = [
    'school_psyche', 'dungeon_gym', 'dungeon_science', 'dungeon_music', 
    'dungeon_library', 'dungeon_roof', 'battle', 'boss', 'mid_boss', 'final_boss', 'dungeon_boss',
    'kocho_setup', 'kocho_battle', 'kocho_boss', 'poker_shop', 'poker_play', 'survivor_metal',
    'paper_plane_battle', 'paper_plane_setup', 'paper_plane_vacation', 'relic_select',
    'menu', 'map', 'shop', 'event', 'rest', 'reward', 'math', 'victory', 'game_over'
  ];
  private unplayedBgmList: string[] = [...this.bgmList];

  constructor() {}

  private getEffectiveBgmVolume() {
      if (this.bgmMode === 'STUDY' || this.bgmSilencers.size || this.currentBgmScene()?.silent || (this.isBgmPaused && !this.pausedForAppBackground)) return 0;
      return this.bgmVolume * this.bgmDuckMultiplier * (this.flightRadioChannel ? 0.55 : 1);
  }

  /** Independent scopes keep preview/gameplay silent even if another scene resets ducking. */
  public acquireBgmSilence() {
      const token = Symbol('exclusive-music');
      this.bgmSilencers.add(token);
      this.applyBgmVolume();
      return () => { this.bgmSilencers.delete(token); this.applyBgmVolume(); };
  }

  private isPlaybackActive(allowBackground = false) {
      return this.appIsActive && !isGameAudioInterrupted()
          && (allowBackground || typeof document === 'undefined' || !document.hidden);
  }

  private setBusGain(bus: GainNode | null, volume: number, immediate = false) {
      if (!bus || !this.ctx) return;
      const time = this.ctx.currentTime;
      bus.gain.cancelScheduledValues(time);
      if (immediate || volume === 0) bus.gain.value = volume;
      else bus.gain.setTargetAtTime(volume, time, 0.05);
  }

  private applyHtmlBgmVolume(audio: HTMLAudioElement) {
      const effectiveVolume = this.getEffectiveBgmVolume();
      const routed = this.bgmMediaSources.has(audio);
      const volumeSet = setMediaElementVolume(audio, routed ? 1 : effectiveVolume * MASTER_PLAYBACK_GAIN);
      const muted = this.isMuted || effectiveVolume === 0 || !volumeSet || !this.isPlaybackActive(this.backgroundPlaybackEnabled);
      if (audio.muted !== muted) audio.muted = muted;
      return volumeSet;
  }

  private applyBgmVolume(immediate = false) {
      this.setBusGain(this.bgmGain, this.getEffectiveBgmVolume(), immediate);
      for (const audio of this.activeBgmHtmlAudios) this.applyHtmlBgmVolume(audio);
  }

  private restorePlaybackLevels() {
      this.setBusGain(this.masterGain, !this.isMuted && this.isPlaybackActive(this.backgroundPlaybackEnabled) ? MASTER_PLAYBACK_GAIN : 0, true);
      this.applyBgmVolume(true);
      this.applySfxVolume(true);
      this.applyVoiceVolume(true);
      this.notifyNativePocketAudioSettings();
  }

  private parseBgmSequenceEntry(entry: string): { theme?: BgmThemeId; type: string } {
      const separatorIndex = entry.indexOf('::');
      if (separatorIndex === -1) return { type: entry };
      const theme = entry.slice(0, separatorIndex) as BgmThemeId;
      const type = entry.slice(separatorIndex + 2);
      return { theme, type };
  }

  /** One scoped environmental loop; routed through the existing mute/SFX bus. */
  public createRpgAmbience() {
    this.init();
    if(!this.ctx||!this.sfxGain||!this.noiseBuffer)return null;
    const ctx=this.ctx,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    source.buffer=this.noiseBuffer;source.loop=true;filter.type='lowpass';filter.frequency.value=400;gain.gain.value=0;
    source.connect(filter);filter.connect(gain);gain.connect(this.sfxGain);source.start();
    return {update:(height:number,water:boolean,rain:boolean)=>{filter.frequency.setTargetAtTime(water?800:rain?2200:350,ctx.currentTime,.4);gain.gain.setTargetAtTime(water?.055:rain?.035:Math.max(0,height-80)/5000,ctx.currentTime,.5);},dispose:()=>{source.stop();source.disconnect();filter.disconnect();gain.disconnect();}};
  }

  public init() {
    prepareWebAudioSession();
    if (this.ctx?.state === 'closed') {
        this.unregisterAudio?.();
        // Native HTML BGM can outlive a WebKit AudioContext. Release it before
        // clearing references, or the next screen cannot stop the old stream.
        if (this.currentHtmlAudio) this.retireHtmlBgm(this.currentHtmlAudio);
        for (const audio of Array.from(this.activeBgmHtmlAudios)) this.retireHtmlBgm(audio);
        this.ctx = null;
        this.masterGain = null;
        this.bgmGain = null;
        this.sfxGain = null;
        this.currentSource = null;
        this.currentHtmlAudio = null;
        this.voiceBuffers = {};
        this.voiceLoadPromises = {};
        this.activeBgmHtmlAudios.clear();
        this.preparedBgmHtmlAudios.forEach(audio => {
            try {
                audio.pause();
                audio.src = '';
            } catch {}
        });
        this.preparedBgmHtmlAudios.clear();
        this.bgmMediaSources.clear();
    }
    if (this.ctx) {
        if (this.appIsActive && !this.foregroundRecoveryPromise && this.ctx.state !== 'running') void resumeGameAudio(this.ctx, false, () => this.appIsActive);
        return;
    }

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const context: AudioContext = new AudioContextClass();
    this.ctx = context;
    this.unregisterAudio = registerGameAudio(context, () => this.appIsActive && !this.foregroundRecoveryPromise);
    context.addEventListener('statechange', () => {
        if (this.ctx === context && context.state === 'running') this.restorePlaybackLevels();
    });
    
    // Master Chain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = !this.isMuted && this.isPlaybackActive(this.backgroundPlaybackEnabled) ? MASTER_PLAYBACK_GAIN : 0;
    
    // Simple Delay/Reverb Effect (Echo)
    const delay = this.ctx.createDelay();
    delay.delayTime.value = 0.35; // Increased delay for ambient feel
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.4;
    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.frequency.value = 1500; // Lowpass filter on echoes

    this.masterGain.connect(this.ctx.destination);
    
    // Send effect
    this.masterGain.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    feedback.connect(this.masterGain);

    // BGM Bus
    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = this.getEffectiveBgmVolume();
    this.bgmGain.connect(this.masterGain);

    // SFX Bus
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxVolume;
    this.sfxGain.connect(this.masterGain);

    // Create Noise Buffer for Percussion
    const bufferSize = this.ctx.sampleRate * 2; // 2 seconds buffer
    this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }
  }

  private async resumeAudioContext(attempts = 1) {
      const retryCount = Math.max(1, attempts);
      for (let attempt = 0; attempt < retryCount; attempt++) {
          if (!this.isPlaybackActive(this.backgroundPlaybackEnabled)) return false;
          this.init();
          if (!this.ctx) return false;
          if ((this.ctx.state as AudioContextState) === 'running') return true;
          // WKWebView can complete a background suspend after the first foreground
          // resume request. Retrying after the suspend has settled prevents the
          // context from being left permanently silent.
          await resumeGameAudio(this.ctx, false, () => this.appIsActive);
          if ((this.ctx.state as AudioContextState) === 'running') return true;
          if (attempt + 1 < retryCount) {
              await new Promise<void>(resolve => window.setTimeout(resolve, 150 * (attempt + 1)));
          }
      }
      return this.ctx?.state === 'running';
  }

  public setBgmMode(mode: 'OSCILLATOR' | 'MP3' | 'NEW' | 'OLD' | 'STUDY') {
      const normalizedMode = mode === 'MP3' ? 'NEW' : mode;
      if (this.bgmMode === normalizedMode) return;
      const wasEnabled = this.bgmMode !== 'STUDY';
      this.bgmMode = normalizedMode;
      this.notifyNativePocketAudioSettings();
      if (wasEnabled !== (normalizedMode !== 'STUDY')) {
          for (const listener of this.bgmEnabledListeners) listener(normalizedMode !== 'STUDY');
      }

      if (normalizedMode === 'STUDY') {
          // Keep the selected track so switching back to NEW/OLD resumes the
          // title music, but stop every audible source immediately.
          this.applyBgmVolume(true);
          if (this.isPlayingBGM && this.currentBgmType) this.silenceCurrentBgmPreservingSelection();
          return;
      }

      // If currently playing, restart with new mode
      if (this.isPlayingBGM && this.currentBgmType) {
          void this.restartCurrentBGM();
      }
  }

  /** Also controls procedural soundtracks owned by an independent audio context. */
  public subscribeBgmEnabled(listener: (enabled: boolean) => void) {
      this.bgmEnabledListeners.add(listener);
      listener(this.bgmMode !== 'STUDY');
      return () => { this.bgmEnabledListeners.delete(listener); };
  }

  private playbackBgmMode(override?: BgmPlaybackOptions['mode'] | null) {
      // Scene preferences select tracks only while global BGM is enabled.
      return this.bgmMode === 'STUDY' ? 'STUDY' : override ?? this.bgmMode;
  }

  public getBgmMode() {
      return this.bgmMode;
  }

  public async setBgmTheme(theme: BgmThemeId) {
      if (this.bgmTheme === theme) return;
      this.bgmTheme = theme;
      await this.restartCurrentBGM();
  }

  public setBackgroundPlaybackEnabled(enabled: boolean) {
      this.backgroundPlaybackEnabled = enabled;
  }

  public isBackgroundPlaybackEnabled() {
      return this.backgroundPlaybackEnabled;
  }

  public async unlockAudio() {
      if (!this.isPlaybackActive()) return;
      const lifecycleGeneration = this.appLifecycleGeneration;
      this.init();
      if (this.ctx) void resumeGameAudio(this.ctx, true, () => this.appIsActive);
      const contextReady = await this.resumeAudioContext(IS_IOS_BUILD ? 3 : 1);
      // A pointer event can start this asynchronous recovery immediately before
      // iOS backgrounds the app. Never let that stale gesture restart BGM after
      // the background pause has won.
      if (
          !this.isPlaybackActive()
          || lifecycleGeneration !== this.appLifecycleGeneration
      ) return;
      if (!this.ctx) return;
      const needsPlaybackRetry = (
          this.isPlayingBGM
          && this.playbackBgmMode(this.currentBgmModeOverride) !== 'STUDY'
          && !this.isBgmPaused
          && (
              (!this.currentSource && !this.currentHtmlAudio)
              || (IS_IOS_BUILD && Boolean(this.currentHtmlAudio?.paused))
              // iOS BGM is played directly by HTMLAudioElement. CarPlay can keep
              // Web Audio suspended while that element is healthy, so a suspended
              // context must not restart the music on every screen touch.
              || (!IS_IOS_BUILD && !contextReady)
          )
      );
      this.hasUnlockedAudio = true;
      if (needsPlaybackRetry) {
          await this.restartCurrentBGM();
      }
  }

  public handleAppBackground() {
      this.stopReChronicleVoice();
      if (!this.backgroundPlaybackEnabled && this.appIsActive) {
          this.appIsActive = false;
          this.appLifecycleGeneration += 1;
          this.restorePlaybackLevels();
      }
      if(typeof window!=='undefined')window.dispatchEvent(new Event('learning-rogue:sports-voice-muted'));
      this.stopFlightRadio(); this.stopStarTideVoices(); this.stopLanternWarVoices(); this.stopSportsVoices();
      this.stopKochoVoices();
      this.stopCardClubVoices(); this.stopPaperPlaneVoices();
      this.stopMiniRushAudio();
      if (this.backgroundPlaybackEnabled) return;
      this.pausedForAppBackground ||= this.isPlayingBGM && !this.isBgmPaused;
      const previousSuspend = this.backgroundSuspendPromise;
      const currentSuspend = this.pauseBGM();
      // Both Capacitor and document visibility can report the same transition.
      // Preserve every in-flight suspend instead of replacing the first promise
      // with an already-resolved duplicate call.
      this.backgroundSuspendPromise = Promise.all([previousSuspend, currentSuspend]).then(() => undefined);
      this.magicEventVoiceSequenceId += 1;
      for (const name of Array.from(new Set([
          ...this.activeSfxSources.keys(),
          ...this.activeHtmlSfx.keys(),
      ]))) {
          this.stopActiveSfx(name);
      }
  }

  public async handleAppForeground() {
      if (isGameAudioInterrupted() || (typeof document !== 'undefined' && document.hidden)) return;
      const becameActive = !this.appIsActive;
      if (becameActive) {
          this.appIsActive = true;
          this.appLifecycleGeneration += 1;
      }
      const lifecycleGeneration = this.appLifecycleGeneration;
      const stillActive = () => this.isPlaybackActive() && this.appLifecycleGeneration === lifecycleGeneration;
      if (this.foregroundRecoveryPromise) {
          await this.foregroundRecoveryPromise;
          // A second interruption can arrive before the first resume settles.
          if (becameActive && stillActive()) await this.handleAppForeground();
          return;
      }
      const recovery = (async () => {
          const playbackGeneration = this.playbackGeneration;
          // Wait for the background suspend request before asking iOS to resume.
          // Without this ordering, suspend() can win the race and silence both
          // Web Audio SE and MP3 BGM after returning to the app.
          await this.backgroundSuspendPromise.catch(() => undefined);
          if (!stillActive()) return;
          this.restorePlaybackLevels();
          await this.resumeAudioContext(IS_IOS_BUILD ? 4 : 1);
          if (!stillActive() || playbackGeneration !== this.playbackGeneration) return;
          const needsControlledOutput = this.currentHtmlAudio && !this.applyHtmlBgmVolume(this.currentHtmlAudio);
          const shouldRestartBgm = this.pausedForAppBackground || (!this.isBgmPaused && needsControlledOutput);
          this.pausedForAppBackground = false;
          if (shouldRestartBgm) {
              this.isBgmPaused = false;
              await this.restartCurrentBGM();
          }
      })();
      this.foregroundRecoveryPromise = recovery;
      try {
          await recovery;
      } finally {
          if (this.foregroundRecoveryPromise === recovery) {
              this.foregroundRecoveryPromise = null;
          }
      }
  }

  private async restartCurrentBGM() {
      if (!this.currentBgmType || !this.isPlayingBGM || this.playbackBgmMode(this.currentBgmModeOverride) === 'STUDY') return;
      const type = this.customBgmScene ?? this.currentBgmType;
      const loop = this.isLooping;
      const options: BgmPlaybackOptions | undefined = this.currentBgmModeOverride || this.currentBgmThemeOverride || this.currentBgmNewModeAsset
          ? {
              mode: this.currentBgmModeOverride ?? undefined,
              theme: this.currentBgmThemeOverride ?? undefined,
              newModeAsset: this.currentBgmNewModeAsset,
          }
          : undefined;
      this.stopBGM();
      await this.playBGM(type as any, loop, options);
  }

  public setBgmVolume(volume: number) {
      this.bgmVolume = Math.max(0, Math.min(1.5, volume));
      this.applyBgmVolume();
      this.notifyNativePocketAudioSettings();
  }

  public getBgmVolume() {
      return this.bgmVolume;
  }

  /**
   * Temporarily lower only BGM playback without changing the user's saved
   * BGM volume setting. A multiplier of 1 restores the normal level.
   */
  public setBgmDuckMultiplier(multiplier: number) {
      this.bgmDuckMultiplier = Math.max(0, Math.min(1, multiplier));
      this.applyBgmVolume();
  }

  /**
   * Start fetching the next web BGM without changing the current playback.
   * Native builds keep their existing audio path and do not create an extra
   * media element.
   */
  public prepareBGM(type: string, theme: BgmThemeId = this.bgmTheme) {
      if (!WEB_PERFORMANCE_MODE || !WEB_PRELOAD_ENABLED || typeof document === 'undefined') return;
      if (this.bgmMode !== 'NEW' && this.bgmMode !== 'OLD') return;

      const bgmRoot = this.bgmMode === 'NEW' ? 'bgm-new' : 'bgm';
      const resolvedTheme = theme === 'magic-female' && type === 'menu'
          ? 'magic'
          : theme;
      const path = this.getWebBgmPaths(this.getCanonicalWebBgmAssetPath(bgmRoot, resolvedTheme, type))[0];
      const existing = this.preparedBgmHtmlAudios.get(path);
      if (existing) {
          this.preparedBgmHtmlAudios.delete(path);
          this.preparedBgmHtmlAudios.set(path, existing);
          return;
      }

      this.evictPreparedBgmAudioIfNeeded();

      const audio = document.createElement('audio');
      audio.preload = 'auto';
      audio.loop = true;
      this.applyHtmlBgmVolume(audio);
      (audio as HTMLAudioElement & { fetchPriority?: 'high' | 'low' | 'auto' }).fetchPriority = 'high';
      audio.src = path;
      this.preparedBgmHtmlAudios.set(path, audio);
      audio.load();
  }

  private evictPreparedBgmAudioIfNeeded() {
      while (this.preparedBgmHtmlAudios.size >= this.maxPreparedBgmAudios) {
          const entry = Array.from(this.preparedBgmHtmlAudios.entries())
              .find(([, audio]) => audio !== this.currentHtmlAudio);
          if (!entry) return;
          const [path, audio] = entry;
          this.preparedBgmHtmlAudios.delete(path);
          try {
              audio.pause();
              audio.src = '';
          } catch {}
          this.disconnectHtmlBgm(audio);
      }
  }

  public setSfxVolume(volume: number) {
      this.sfxVolume = Math.max(0, Math.min(1.5, volume));
      this.applySfxVolume();
      this.notifyNativePocketAudioSettings();
  }

  private applyHtmlSfxVolume(name: string, audio: HTMLAudioElement) {
      const bakedLevel = this.htmlSfxBakedLevels.get(audio);
      if (bakedLevel !== undefined) {
          const unchanged = bakedLevel === this.sfxVolume && bakedLevel > 0;
          // The clip was encoded at the requested level. If it changes while
          // the short cue is still playing, silence the old clip.
          const muted = !unchanged || this.isMuted || !this.isPlaybackActive();
          if (audio.muted !== muted) audio.muted = muted;
          return unchanged;
      }
      const level = Math.min(1, Math.max(0, this.htmlSfxLevels.get(audio) ?? 1));
      const volume = this.isVoiceSfxName(name)
          ? Math.min(1, this.voiceVolume * level)
          : this.sfxVolume * level * MASTER_PLAYBACK_GAIN;
      const volumeSet = setMediaElementVolume(audio, volume);
      const muted = this.isMuted || volume === 0 || !volumeSet || !this.isPlaybackActive();
      if (audio.muted !== muted) audio.muted = muted;
      return volumeSet;
  }

  private applySfxVolume(immediate = false) {
      this.setBusGain(this.sfxGain, this.sfxVolume, immediate);
      this.activeHtmlSfx.forEach((audios, name) => {
          if (this.isVoiceSfxName(name)) return;
          for (const audio of audios) this.applyHtmlSfxVolume(name, audio);
      });
  }

  public playRpgNote(note: number, instrument: 'bell' | 'wood' | 'reed', gain: number) {
    const context = this.ctx;
    if (!context || context.state !== 'running' || !this.sfxGain || this.isMuted || gain <= 0 || !this.isPlaybackActive()) return;
    const frequency = 261.6256 * 2 ** ((note - 12) / 12);
    const now = context.currentTime;
    this.rpgNotesPlaying=this.rpgNotesPlaying.filter(end=>end>now&&end<=now+.48);
    if (this.rpgNotesPlaying.length>=6) return;
    const duration=instrument==='bell'?.47:instrument==='wood'?.17:.28;
    this.rpgNotesPlaying.push(now+duration);
    if (instrument === 'bell') {
      this.playOsc(frequency, now, duration, 'sine', gain * .16, this.sfxGain);
      this.playOsc(frequency * 2.01, now, .24, 'sine', gain * .055, this.sfxGain);
    } else {
      this.playOsc(frequency, now, duration,
        instrument === 'wood' ? 'triangle' : 'sawtooth', gain * .105, this.sfxGain);
    }
  }

  public getSfxVolume() {
      return this.sfxVolume;
  }

  /** Independent native-game audio is controlled by global levels, not by a shared BGM scene's silence. */
  public subscribeNativePocketAudioSettings(listener: () => void) {
      this.nativePocketSettingsListeners.add(listener);
      return () => { this.nativePocketSettingsListeners.delete(listener); };
  }

  private notifyNativePocketAudioSettings() {
      for (const listener of this.nativePocketSettingsListeners) listener();
  }

  public getRhythmAudioState() {
      return { active: this.isPlaybackActive(),
          volume: this.isMuted ? 0 : Math.min(1, this.bgmVolume),
          sfxVolume: this.isMuted ? 0 : Math.min(1, this.sfxVolume) };
  }

  public playRpgRhythmHit(lane: number, perfect: boolean, volume = 1) {
      void perfect;
      if (!this.getRhythmAudioState().active || this.isMuted || this.sfxVolume <= 0) return;
      this.init();
      const cue=RHYTHM_PAD_SOUNDS[Math.max(0,Math.min(3,Math.trunc(lane)||0))], name=`rpg-games/${cue}`,gain=Math.max(0,Math.min(1,volume));
      this.runSfxWhenReady(() => {
          const buffer=this.sfxBuffers[name];
          if(buffer && this.startSfxSource(name,buffer,HOBBY_SOUNDS[cue],true,gain))return;
          // First presses stay in the SFX bus too: iOS ignores HTML media volume.
          void this.loadSfxBuffer(name);
          this.playRhythmPadFallback(lane,gain);
      }, 200);
  }

  public getHobbySfxBus() {
      this.init();
      return this.ctx && this.sfxGain ? { context: this.ctx, output: this.sfxGain } : null;
  }

  public async preloadHobbySounds(cues: HobbySound[]) {
      await this.preloadSfx([...new Set<HobbySound>(['start','win','lose','relic',...cues])].map(cue=>`rpg-games/${cue}`));
  }

  public playHobbySound(cue: HobbySound) {
      const padLane=RHYTHM_PAD_SOUNDS.indexOf(cue as typeof RHYTHM_PAD_SOUNDS[number]);
      if(padLane>=0 || cue.startsWith('note-')){this.playRpgRhythmHit(padLane>=0?padLane:Number(cue.at(-1)),false);return;}
      if (!this.getRhythmAudioState().active || this.isMuted || this.sfxVolume <= 0) return;
      this.playSfxMp3(`rpg-games/${cue}`,()=>this.playSound(cue==='miss'||cue==='lose'?'wrong':'select'),{maxDurationMs:HOBBY_SOUNDS[cue],overlap:cue==='pool-hit'});
  }

  private playRhythmPadFallback(lane: number, volume = 1) {
      this.init();
      if (!this.ctx || !this.sfxGain) return;
      const ctx=this.ctx,now=ctx.currentTime,pad=Math.max(0,Math.min(3,Math.trunc(lane)||0)),duration=[.24,.2,.5,.28][pad];
      const gain=ctx.createGain();gain.connect(this.sfxGain);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.42*volume,now+.002);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
      const nodes:AudioNode[]=[gain];
      if(pad===0){
          const kick=ctx.createOscillator();kick.frequency.setValueAtTime(155,now);kick.frequency.exponentialRampToValueAtTime(44,now+.12);kick.connect(gain);nodes.push(kick);kick.start(now);kick.stop(now+duration);kick.onended=()=>nodes.forEach(n=>n.disconnect());
      }else{
          if(!this.noiseBuffer){gain.disconnect();return;}
          const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter();noise.buffer=this.noiseBuffer;noise.connect(filter);filter.connect(gain);nodes.push(noise,filter);
          filter.type=pad===3?'bandpass':'highpass';filter.frequency.setValueAtTime(pad===1?1200:pad===2?4500:700,now);
          if(pad===3){filter.Q.value=1.4;for(let i=1;i<=6;i++)filter.frequency.exponentialRampToValueAtTime(i%2?3800:500,now+i*.04);gain.gain.setValueAtTime(.5*volume,now+.002);for(let i=1;i<=6;i++)gain.gain.linearRampToValueAtTime((i%2?.1:.4)*volume,now+i*.04);gain.gain.linearRampToValueAtTime(0,now+duration);}
          noise.start(now);noise.stop(now+duration);noise.onended=()=>nodes.forEach(n=>n.disconnect());
      }
  }

  public stopHobbySounds() {
      for (const cue of Object.keys(HOBBY_SOUNDS)) {
          const name=`rpg-games/${cue}`;
          this.sfxPlaybackGenerations.set(name,(this.sfxPlaybackGenerations.get(name)??0)+1);
          this.stopActiveSfx(name);
      }
  }

  public async preloadQuizShowSounds() { await this.preloadSfx(Object.keys(QUIZ_SHOW_CUES).map(cue => `quiz-show/${cue}`)); }
  public playQuizShowSound(cue: QuizShowCue, source: 'auto' | 'mp3' = 'auto') {
      if (!this.appIsActive || this.isMuted || this.sfxVolume <= 0 || (typeof document !== 'undefined' && document.hidden)) return;
      this.init();
      this.playSfxMp3(`quiz-show/${cue}`, () => this.playSound(cue === 'incorrect' ? 'wrong' : cue === 'correct' || cue === 'results' ? 'correct' : 'select'), { maxDurationMs: QUIZ_SHOW_CUES[cue], overlap: false, source });
  }
  public stopQuizShowSounds() {
      for (const cue of Object.keys(QUIZ_SHOW_CUES)) this.stopQuizShowSound(cue as QuizShowCue);
  }
  public stopQuizShowSound(cue: QuizShowCue) { const name = `quiz-show/${cue}`; this.sfxPlaybackGenerations.set(name, (this.sfxPlaybackGenerations.get(name) ?? 0) + 1); this.stopActiveSfx(name); }

  public canPlayConversationVoice() {
      return this.isPlaybackActive() && this.isVoiceEnabled();
  }

  public isVoiceEnabled() {
      return !this.isMuted && this.voiceVolume > 0;
  }

  public setVoiceVolume(volume: number) {
      this.voiceVolume = Math.max(0, Math.min(1.5, volume));
      if (this.voiceVolume === 0) { stopQuestionSpeech(); this.stopReChronicleVoice(); }
      if (this.voiceVolume === 0) { if(typeof window!=='undefined')window.dispatchEvent(new Event('learning-rogue:sports-voice-muted'));this.stopFlightRadio(); this.stopStarTideVoices(); this.stopLanternWarVoices(); this.stopSportsVoices(); this.stopDungeonChronicleVoices(); this.stopKochoVoices(); this.stopCardClubVoices(); this.stopPaperPlaneVoices(); this.stopMiniRushVoice(); this.stopMahjongDeclarationVoice(); }
      this.applyVoiceVolume();
  }

  private applyVoiceVolume(immediate = false) {
      const voiceGain = this.canPlayConversationVoice() ? Math.min(1, this.voiceVolume) : 0;
      this.activeSfxSourceGains.forEach((gains, name) => {
          if (!this.isVoiceSfxName(name)) return;
          for (const gain of gains) this.setBusGain(gain, voiceGain, immediate);
      });
      this.activeHtmlSfx.forEach((audios, name) => {
          if (!this.isVoiceSfxName(name)) return;
          for (const audio of audios) this.applyHtmlSfxVolume(name, audio);
      });
  }

  public getVoiceVolume() {
      return this.voiceVolume;
  }

  public getBgmTrackList() {
      return [...this.bgmList] as const;
  }

  public getBgmTheme() {
      return this.bgmTheme;
  }

  public setBgmAdvanceMode(mode: 'random' | 'sorted', sequence?: string[]) {
      this.bgmAdvanceMode = mode;
      this.bgmSequence = sequence && sequence.length > 0 ? [...sequence] : [...this.bgmList];
      this.unplayedBgmList = [...this.bgmSequence];
  }

  public getBgmAdvanceMode() {
      return this.bgmAdvanceMode;
  }

  public getCurrentBgmType() {
      return this.currentBgmType;
  }

  public getCurrentBgmPlayback(): { type: string; loop: boolean; options?: BgmPlaybackOptions; paused: boolean } | null {
      if (!this.isPlayingBGM || !this.currentBgmType) return null;
      const options: BgmPlaybackOptions = {
          ...(this.currentBgmModeOverride ? { mode: this.currentBgmModeOverride } : {}),
          ...(this.currentBgmThemeOverride ? { theme: this.currentBgmThemeOverride } : {}),
          ...(this.currentBgmNewModeAsset ? { newModeAsset: this.currentBgmNewModeAsset } : {}),
      };
      return {
          type: this.customBgmScene ?? this.currentBgmType,
          loop: this.isLooping,
          options: Object.keys(options).length ? options : undefined,
          paused: this.isBgmPaused,
      };
  }

  public getIsBgmPaused() {
      return this.isBgmPaused;
  }

  // --- Scheduler & Sequencer ---
  private nextNote() {
      const secondsPerBeat = 60.0 / this.tempo;
      this.nextNoteTime += 0.25 * secondsPerBeat; // Advance by 1/16th note
      this.current16thNote++;
      this.total16thNotes++;
      if (this.current16thNote === 16) {
          this.current16thNote = 0;
      }
  }

  private scheduleNote(beatNumber: number, time: number) {
      if (!this.bgmGain || this.isMuted) return;

      // ランダム再生（ループなし）の場合、一定小節（例：32小節＝512個の16分音符）で次の曲へ
      if (!this.isLooping && this.current16thNote === 0 && this.total16thNotes > 0 && this.total16thNotes % 512 === 0) {
          if (this.bgmAdvanceMode === 'sorted') {
              this.playNextSequentialBGM();
          } else {
              this.playRandomBGM();
          }
          return;
      }

      let actualTime = time;
      if (this.swing > 0 && (beatNumber % 4 === 2)) {
          const secondsPerBeat = 60.0 / this.tempo;
          actualTime += (secondsPerBeat * 0.25) * this.swing; 
      }

      // Use total16thNotes for long-form progression
      const t = this.total16thNotes;

      if (this.currentBgmType === 'battle') {
          // --- BATTLE THEME (Standard) ---
          if (beatNumber % 2 === 0) { 
             const measure = Math.floor(Date.now() / 2000) % 4; 
             const rootMap = [55, 55, 48, 52]; 
             const root = rootMap[measure] || 55;
             this.playOsc(root, actualTime, 0.15, 'sawtooth', 0.5, this.bgmGain);
          }
          if (beatNumber % 4 === 0) this.playNoise(actualTime, 0.08, 0.8, 'kick'); 
          if (beatNumber % 8 === 4) this.playNoise(actualTime, 0.12, 0.6, 'snare');
          if (beatNumber % 2 === 0) this.playNoise(actualTime, 0.04, 0.2, 'hat');

          const arpPattern = [220, 329, 440, 523, 440, 329, 261, 220, 196, 246, 293, 196, 207, 246, 207, 220];
          const note = arpPattern[beatNumber];
          if (note) {
              this.playOsc(note, actualTime, 0.1, 'square', 0.2, this.bgmGain);
              this.playOsc(note * 1.01, actualTime, 0.1, 'square', 0.2, this.bgmGain); 
          }

      } else if (this.currentBgmType === 'mid_boss') {
          // --- MID BOSS / ELITE ---
          if (beatNumber % 2 === 0) {
              this.playOsc(55, actualTime, 0.1, 'sawtooth', 0.6, this.bgmGain);
              this.playOsc(110, actualTime, 0.1, 'square', 0.3, this.bgmGain);
          }
          if (beatNumber % 4 === 0) this.playNoise(actualTime, 0.1, 0.9, 'kick');
          if (beatNumber % 4 === 2) this.playNoise(actualTime, 0.1, 0.7, 'snare');
          const arp = [440, 554, 659, 880, 659, 554, 440, 329];
          const note = arp[beatNumber % 8];
          this.playOsc(note, actualTime, 0.1, 'triangle', 0.3, this.bgmGain);

      } else if (this.currentBgmType === 'boss') {
          // --- BOSS THEME ---
          if (beatNumber === 0) {
              const chords = [[110, 164, 196], [98, 146, 174], [87, 130, 155], [110, 164, 196]];
              const measure = Math.floor(t / 16) % 4;
              this.playChord(chords[measure], actualTime, 0.8, 'sawtooth', 0.4);
          }
          if (beatNumber % 8 === 0) this.playNoise(actualTime, 0.2, 1.0, 'kick');
          if (beatNumber % 16 === 8) this.playNoise(actualTime, 0.3, 0.8, 'snare');
          if (beatNumber % 4 === 0) {
              const melody = [440, 440, 392, 493];
              const note = melody[Math.floor(t / 16) % 4];
              this.playOsc(note, actualTime, 0.4, 'square', 0.3, this.bgmGain);
          }

      } else if (this.currentBgmType === 'final_boss') {
          // --- FINAL BOSS ---
          if (beatNumber % 2 === 0) {
              this.playOsc(55, actualTime, 0.1, 'sawtooth', 0.7, this.bgmGain); 
          }
          if (beatNumber % 4 === 0) this.playNoise(actualTime, 0.1, 1.0, 'kick');
          if (beatNumber % 8 === 4) this.playNoise(actualTime, 0.1, 0.9, 'snare');
          this.playNoise(actualTime, 0.02, 0.3, 'hat');
          const arp = [880, 659, 554, 440, 554, 659, 880, 1108];
          const note = arp[beatNumber % 8];
          this.playOsc(note, actualTime, 0.1, 'sawtooth', 0.2, this.bgmGain);
          this.playOsc(note * 1.5, actualTime, 0.1, 'square', 0.1, this.bgmGain);

      } else if (this.currentBgmType === 'menu') {
          // --- START MENU (Title) ---
          if (beatNumber === 0) {
              const chords = [
                  [220, 261, 329], [174, 220, 261], 
                  [196, 246, 293], [164, 207, 246]
              ];
              const chord = chords[Math.floor(Math.random() * chords.length)];
              this.playChord(chord, actualTime, 2.0, 'triangle', 0.2);
          }
          if (Math.random() < 0.2) {
              const scale = [440, 523, 587, 659, 783, 880, 1046]; 
              const note = scale[Math.floor(Math.random() * scale.length)];
              this.playOsc(note * 2, actualTime, 0.3, 'sine', 0.15, this.bgmGain);
          }

      } else if (this.currentBgmType === 'map') {
          if (beatNumber % 4 === 0) {
              this.playOsc(110, actualTime, 0.1, 'triangle', 0.3, this.bgmGain); 
          }
          if (beatNumber % 16 === 0) {
              const melody = [329, 392, 440, 523];
              const note = melody[Math.floor(t / 64) % 4];
              this.playOsc(note, actualTime, 0.5, 'sine', 0.2, this.bgmGain);
          }

      } else if (this.currentBgmType === 'shop') {
          const measure = Math.floor(beatNumber / 16) % 4;
          if (beatNumber % 4 === 0) {
               const bass = [110, 130, 146, 164]; 
               const note = bass[beatNumber % 4];
               this.playOsc(note, actualTime, 0.3, 'triangle', 0.4, this.bgmGain);
          }
          if (beatNumber % 16 === 0) {
              const chords = [[261, 329, 392], [220, 261, 329], [293, 349, 440], [196, 246, 293]];
              this.playChord(chords[measure], actualTime, 1.0, 'sine', 0.2);
          }
          if (beatNumber % 2 === 0) this.playNoise(actualTime, 0.03, 0.1, 'hat');

      } else if (this.currentBgmType === 'event') {
          if (Math.random() < 0.3 && beatNumber % 4 === 0) {
              const scale = [440, 466, 554, 587, 659]; 
              const note = scale[Math.floor(Math.random() * scale.length)];
              this.playOsc(note, actualTime, 0.5, 'sine', 0.2, this.bgmGain);
          }
          if (beatNumber % 32 === 0) {
               this.playOsc(110, actualTime, 4.0, 'triangle', 0.1, this.bgmGain); 
          }

      } else if (this.currentBgmType === 'rest') {
          const arp = [261, 329, 392, 523, 392, 329]; 
          const note = arp[beatNumber % 6];
          if (note) {
              this.playOsc(note, actualTime, 0.3, 'sine', 0.15, this.bgmGain);
          }
          if (beatNumber % 16 === 0) {
               this.playChord([130, 196, 261], actualTime, 2.0, 'triangle', 0.1);
          }

      } else if (this.currentBgmType === 'reward') {
          if (beatNumber % 4 === 0) {
              const bass = [261, 349, 392, 261];
              const note = bass[Math.floor(t / 16) % 4];
              this.playOsc(note / 2, actualTime, 0.2, 'square', 0.2, this.bgmGain);
          }
          const melody = [523, 523, 587, 659, 587, 523, 493, 392];
          const note = melody[beatNumber % 8];
          if (beatNumber % 2 === 0) {
               this.playOsc(note, actualTime, 0.1, 'triangle', 0.3, this.bgmGain);
          }

      } else if (this.currentBgmType === 'victory') {
          const melody = [523, 523, 523, 659, 783, 783, 659, 783, 880];
          const idx = beatNumber % melody.length;
          this.playOsc(melody[idx], actualTime, 0.3, 'sawtooth', 0.2, this.bgmGain);
          if (beatNumber % 4 === 0) this.playNoise(actualTime, 0.1, 0.5, 'snare');

      } else if (this.currentBgmType === 'game_over') {
          if (beatNumber % 16 === 0) {
              const chord = [220, 261, 311]; 
              this.playChord(chord, actualTime, 3.0, 'sine', 0.2);
          }
          if (beatNumber % 8 === 0) {
              this.playOsc(110, actualTime, 2.0, 'triangle', 0.2, this.bgmGain);
          }

      } else if (this.currentBgmType === 'math') {
          if (beatNumber % 4 === 0) this.playOsc(800, actualTime, 0.05, 'triangle', 0.3, this.bgmGain); 
          else if (beatNumber % 4 === 2) this.playOsc(600, actualTime, 0.05, 'triangle', 0.2, this.bgmGain); 
          if (beatNumber % 8 === 0) {
              const bassNotes = [220, 220, 247, 261];
              const note = bassNotes[Math.floor((Date.now() / 2000) % 4)];
              this.playOsc(note / 2, actualTime, 0.2, 'sine', 0.4, this.bgmGain);
          }
          if (Math.random() < 0.1 && beatNumber % 2 !== 0) {
              this.playOsc(1500, actualTime, 0.05, 'square', 0.05, this.bgmGain);
          }

      } else if (this.currentBgmType === 'poker_shop') {
          const measure = Math.floor(beatNumber / 16) % 4;
          if (beatNumber % 16 === 0) {
              let chord: number[] = [];
              if (measure === 0) chord = [261.63, 329.63, 392.00, 493.88]; 
              else if (measure === 1) chord = [220.00, 261.63, 329.63, 392.00]; 
              else if (measure === 2) chord = [293.66, 349.23, 440.00, 523.25]; 
              else chord = [196.00, 246.94, 293.66, 349.23]; 
              this.playChord(chord, actualTime, 2.5, 'sine', 0.15); 
          }
          if (beatNumber % 4 === 0 && Math.random() > 0.4) {
               const scale = [523.25, 587.33, 659.25, 783.99, 880.00];
               const note = scale[Math.floor(Math.random() * scale.length)];
               this.playOsc(note, actualTime, 0.3, 'triangle', 0.1, this.bgmGain);
          }
          const clave = [0, 3, 6, 10, 12];
          if (clave.includes(beatNumber % 16)) {
              this.playNoise(actualTime, 0.03, 0.1, 'hat');
          }

      } else if (this.currentBgmType === 'poker_play') {
          if (beatNumber % 4 === 0) {
              const walkPattern = [[110, 130, 146, 155], [164, 146, 130, 123], [110, 110, 146, 164], [196, 164, 146, 123]];
              const measure = Math.floor(beatNumber / 16) % 4;
              const beatInBar = (beatNumber % 16) / 4;
              const note = walkPattern[measure][beatInBar];
              this.playOsc(note, actualTime, 0.3, 'triangle', 0.5, this.bgmGain);
          }
          if (beatNumber % 16 === 0 || beatNumber % 16 === 6) {
              const measure = Math.floor(beatNumber / 16) % 4;
              let chord: number[] = [];
              if (measure % 2 === 0) chord = [220, 261, 329, 392]; else chord = [146, 185, 220, 261];
              this.playChord(chord, actualTime, 0.1, 'square', 0.1); 
          }
          if (beatNumber % 4 === 0) { this.playNoise(actualTime, 0.05, 0.2, 'hat'); } else if (beatNumber % 4 === 2) { this.playNoise(actualTime, 0.03, 0.15, 'hat'); }
          if (beatNumber % 16 === 4 || beatNumber % 16 === 12) { this.playNoise(actualTime, 0.1, 0.3, 'snare'); }

      } else if (this.currentBgmType === 'survivor_metal') {
          const measure = Math.floor(beatNumber / 16) % 4;
          if (beatNumber % 4 === 0) this.playNoise(actualTime, 0.05, 0.9, 'kick');
          if (beatNumber % 16 === 4 || beatNumber % 16 === 12) this.playNoise(actualTime, 0.1, 0.7, 'snare');
          if (beatNumber % 2 === 0) this.playNoise(actualTime, 0.02, 0.3, 'hat');
          let root = 82.41;
          if (measure === 1) root = 65.41;
          if (measure === 2) root = 98.00;
          if (measure === 3) root = 73.42;
          if (beatNumber % 2 === 0) {
              this.playOsc(root, actualTime, 0.1, 'sawtooth', 0.6, this.bgmGain);
              this.playOsc(root/2, actualTime, 0.1, 'square', 0.4, this.bgmGain);
          }
          const arp = [
              220, 329, 440, 329, 261, 392, 293, 220, 
              174, 261, 349, 261, 174, 349, 261, 174, 
              196, 293, 392, 293, 196, 392, 293, 196, 
              164, 246, 329, 246, 164, 329, 246, 164  
          ];
          const melodyNote = arp[beatNumber % 32];
          if (melodyNote) {
              this.playOsc(melodyNote, actualTime, 0.12, 'square', 0.15, this.bgmGain);
              this.playOsc(melodyNote * 1.005, actualTime, 0.12, 'sawtooth', 0.1, this.bgmGain); 
          }
      } else if (this.currentBgmType === 'school_psyche') {
          const section = Math.floor((t % 256) / 64);
          if (t % 32 === 0) {
              const droneNote = (section % 2 === 0) ? 98.00 : 87.31; 
              this.playOsc(droneNote, actualTime, 6.0, 'sine', 0.1, this.bgmGain);
              this.playOsc(droneNote * 1.01 + (Math.random()*2), actualTime, 5.0, 'triangle', 0.05, this.bgmGain);
          }
          if (t % 8 === 0) {
              const noteIdx = (t / 8) % this.chimeMelody.length;
              let freq = this.chimeMelody[noteIdx];
              if (freq > 0) {
                  let wave: OscillatorType = 'sine';
                  let detune = 0;
                  if (section >= 1) detune = (Math.random() - 0.5) * 10;
                  if (section === 2) wave = 'triangle';
                  if (section === 3) { wave = 'sawtooth'; freq /= 2; }
                  this.playOsc(freq + detune, actualTime, 2.0, wave, 0.1, this.bgmGain);
                  if (section > 0) this.playOsc((freq + detune) * 2, actualTime + 0.3, 1.0, 'sine', 0.05, this.bgmGain);
              }
          }
          if (section >= 1) {
              if (t % 7 === 0) this.playOsc(1500, actualTime, 0.05, 'square', 0.02, this.bgmGain);
              if (t % 11 === 0 && section >= 2) this.playNoise(actualTime, 0.02, 0.05, 'hat');
              if (t % 13 === 0 && section === 3) this.playOsc(196 * 4, actualTime, 0.1, 'sawtooth', 0.03, this.bgmGain);
          }
          if (Math.random() < 0.02) {
              const freq = 400 + Math.random() * 400;
              this.playOsc(freq, actualTime, 3.0, 'triangle', 0.05, this.bgmGain);
          }
      } else if (this.currentBgmType === 'dungeon_gym') {
          if (beatNumber % 4 === 0) this.playNoise(actualTime, 0.1, 0.5, 'kick');
          if (beatNumber % 4 === 2) this.playNoise(actualTime, 0.1, 0.3, 'snare');
          if (beatNumber % 2 === 0) this.playOsc(110, actualTime, 0.1, 'sawtooth', 0.1, this.bgmGain); 
          if (beatNumber % 8 === 0) {
              this.playOsc(440, actualTime, 0.2, 'square', 0.1, this.bgmGain); 
              this.playOsc(660, actualTime + 0.1, 0.1, 'square', 0.1, this.bgmGain);
          }
      } else if (this.currentBgmType === 'dungeon_science') {
          if (beatNumber % 2 === 0) this.playOsc(150, actualTime, 0.05, 'sine', 0.2, this.bgmGain);
          if (Math.random() < 0.3) {
              const freq = 800 + Math.random() * 1000;
              this.playOsc(freq, actualTime, 0.05, 'square', 0.05, this.bgmGain);
          }
          if (beatNumber % 8 === 0) {
              this.playOsc(220, actualTime, 0.5, 'triangle', 0.1, this.bgmGain);
          }
      } else if (this.currentBgmType === 'dungeon_music') {
          const arp = [261, 329, 392, 523];
          const note = arp[beatNumber % 4];
          if (note) this.playOsc(note, actualTime, 0.3, 'sine', 0.1, this.bgmGain);
          if (beatNumber % 16 === 0) this.playChord([261, 329, 392], actualTime, 1.0, 'triangle', 0.1);
      } else if (this.currentBgmType === 'dungeon_library') {
          if (beatNumber % 16 === 0) this.playNoise(actualTime, 0.05, 0.05, 'hat'); 
          if (Math.random() < 0.1) {
              this.playOsc(300, actualTime, 0.5, 'sine', 0.05, this.bgmGain);
          }
      } else if (this.currentBgmType === 'dungeon_roof') {
          if (beatNumber % 32 === 0) {
              this.playNoise(actualTime, 2.0, 0.05, 'snare'); 
          }
          if (beatNumber % 8 === 0) {
              const melody = [440, 392, 349, 329];
              const note = melody[Math.floor(beatNumber / 8) % 4];
              this.playOsc(note, actualTime, 0.8, 'triangle', 0.1, this.bgmGain);
          }
      } else if (this.currentBgmType === 'dungeon_boss') {
          if (beatNumber % 2 === 0) this.playNoise(actualTime, 0.1, 0.6, 'kick');
          if (beatNumber % 4 === 0) this.playChord([110, 164, 196], actualTime, 0.2, 'sawtooth', 0.3); 
          if (beatNumber % 2 !== 0) this.playOsc(110, actualTime, 0.1, 'square', 0.2, this.bgmGain); 
      } else if (this.currentBgmType === 'kocho_setup') {
          // --- KOCHO SETUP/SHOP THEME ---
          const measure = Math.floor(t / 16) % 4;
          if (beatNumber % 4 === 0) {
              const roots = [110, 123, 130, 146];
              this.playOsc(roots[measure], actualTime, 0.3, 'triangle', 0.4, this.bgmGain);
          }
          if (beatNumber % 16 === 0) {
              const chords = [[261, 329, 392], [293, 349, 440], [261, 311, 392], [246, 311, 370]];
              this.playChord(chords[measure], actualTime, 1.5, 'sine', 0.2);
          }
          if (beatNumber % 8 === 2) this.playNoise(actualTime, 0.02, 0.1, 'hat');

      } else if (this.currentBgmType === 'kocho_battle') {
          // --- KOCHO BATTLE THEME ---
          if (beatNumber % 4 === 0) this.playNoise(actualTime, 0.1, 0.7, 'kick');
          if (beatNumber % 4 === 2) this.playNoise(actualTime, 0.08, 0.5, 'snare');
          if (beatNumber % 2 === 0) {
              const bass = (Math.floor(t / 16) % 2 === 0) ? 82 : 73;
              this.playOsc(bass, actualTime, 0.15, 'sawtooth', 0.5, this.bgmGain);
          }
          const scale = [329, 349, 392, 440, 493, 523];
          if (beatNumber % 4 === 0 && Math.random() > 0.5) {
              const note = scale[Math.floor(Math.random() * scale.length)];
              this.playOsc(note, actualTime, 0.1, 'square', 0.2, this.bgmGain);
          }

      } else if (this.currentBgmType === 'kocho_boss') {
          // --- KOCHO BOSS THEME ---
          if (beatNumber % 2 === 0) this.playNoise(actualTime, 0.1, 0.8, 'kick');
          if (beatNumber % 4 === 2) this.playNoise(actualTime, 0.1, 0.6, 'snare');
          const bass = [55, 55, 61, 65, 55, 55, 61, 48];
          this.playOsc(bass[beatNumber % 8], actualTime, 0.1, 'sawtooth', 0.6, this.bgmGain);
          
          const leadScale = [220, 246, 261, 293, 329, 349, 415];
          if (beatNumber % 2 !== 0) {
              const note = leadScale[Math.floor(Math.random() * leadScale.length)];
              this.playOsc(note, actualTime, 0.1, 'square', 0.3, this.bgmGain);
          }
          if (beatNumber === 0) this.playChord([110, 138, 164], actualTime, 0.5, 'sawtooth', 0.4);

      } else if (this.currentBgmType === 'paper_plane_battle') {
        const scale = [164.81, 196.00, 220.00, 246.94, 293.66]; 
        if (t % 32 === 0) {
            const root = 82.41; 
            this.playOsc(root, actualTime, 4.0, 'sine', 0.15, this.bgmGain);
            this.playOsc(root * 1.5, actualTime, 4.0, 'triangle', 0.03, this.bgmGain); 
        }
        if (beatNumber % 4 === 0) {
            if (Math.random() < 0.4) {
                 const note = scale[Math.floor(Math.random() * scale.length)];
                 this.playOsc(note, actualTime, 0.4, 'sawtooth', 0.08, this.bgmGain);
            }
        }
        if (t % 64 === 16) {
            this.playOsc(659.25, actualTime, 1.0, 'sine', 0.1, this.bgmGain); 
            this.playOsc(587.33, actualTime + 1.0, 0.5, 'sine', 0.1, this.bgmGain); 
            this.playOsc(493.88, actualTime + 1.5, 2.0, 'sine', 0.1, this.bgmGain); 
        }
        if (beatNumber === 0 && Math.random() < 0.3) {
            this.playNoise(actualTime, 2.0, 0.03, 'hat'); 
        }
      } else if (this.currentBgmType === 'paper_plane_setup') {
          if (beatNumber % 8 === 0) {
              this.playOsc(55, actualTime, 1.5, 'square', 0.1, this.bgmGain);
          }
          if (beatNumber % 4 === 0) {
              this.playNoise(actualTime, 0.05, 0.05, 'hat');
          }
          if (t % 16 === 0) {
              const arp = [440, 523, 659, 880];
              const note = arp[Math.floor(t / 16) % 4];
              this.playOsc(note, actualTime, 0.1, 'triangle', 0.05, this.bgmGain);
          }
      } else if (this.currentBgmType === 'paper_plane_vacation') {
          if (beatNumber % 8 === 0) {
              this.playChord([349, 440, 523, 659], actualTime, 2.0, 'sine', 0.15);
          } else if (beatNumber % 8 === 4) {
              this.playChord([392, 493, 587, 698], actualTime, 2.0, 'sine', 0.15);
          }
          const clave = [0, 3, 6, 10, 12]; 
          if (clave.includes(t % 16)) {
              this.playNoise(actualTime, 0.02, 0.05, 'snare');
          }
          if (beatNumber % 4 === 0 && Math.random() < 0.5) {
              const scale = [523, 587, 659, 698, 783];
              const note = scale[Math.floor(Math.random() * scale.length)];
              this.playOsc(note, actualTime, 0.4, 'triangle', 0.1, this.bgmGain);
          }
      } else if (this.currentBgmType === 'relic_select') {
          const measure = Math.floor(t / 16) % 4;
          if (beatNumber % 16 === 0) {
              const roots = [220.00, 174.61, 196.00, 164.81]; 
              const root = roots[measure];
              this.playOsc(root / 2, actualTime, 4.0, 'sine', 0.15, this.bgmGain);
              this.playOsc(root, actualTime, 4.0, 'triangle', 0.05, this.bgmGain);
          }
          if (beatNumber % 2 === 0) {
              const chords = [
                  [440.00, 523.25, 659.25, 783.99, 987.77], 
                  [349.23, 440.00, 523.25, 659.25, 880.00], 
                  [392.00, 493.88, 587.33, 659.25, 783.99], 
                  [329.63, 392.00, 493.88, 587.33, 659.25]  
              ];
              const currentChord = chords[measure];
              const noteIdx = Math.floor(Math.random() * currentChord.length);
              const note = currentChord[noteIdx];
              this.playOsc(note, actualTime, 0.4, 'sine', 0.1, this.bgmGain);
              if (Math.random() < 0.3) {
                  this.playOsc(note * 2, actualTime + 0.1, 0.3, 'sine', 0.05, this.bgmGain); 
              }
          }
          if (beatNumber % 8 === 0) {
              this.playOsc(880, actualTime, 1.5, 'triangle', 0.05, this.bgmGain);
          }
      }
  }

  private playOscillatorBGM(type: string) {
      if (type === 'battle') { this.tempo = 135; }
      else if (type === 'mid_boss') { this.tempo = 150; }
      else if (type === 'boss') { this.tempo = 140; }
      else if (type === 'final_boss') { this.tempo = 170; }
      else if (type === 'menu') { this.tempo = 90; }
      else if (type === 'map') { this.tempo = 100; }
      else if (type === 'shop') { this.tempo = 90; this.swing = 0.3; }
      else if (type === 'event') { this.tempo = 80; }
      else if (type === 'rest') { this.tempo = 70; }
      else if (type === 'reward') { this.tempo = 110; }
      else if (type === 'victory') { this.tempo = 120; }
      else if (type === 'game_over') { this.tempo = 60; }
      else if (type === 'math') { this.tempo = 110; }
      else if (type === 'poker_play') { this.tempo = 120; this.swing = 0.6; }
      else if (type === 'poker_shop') { this.tempo = 90; }
      else if (type === 'survivor_metal') { this.tempo = 170; }
      else if (type === 'school_psyche') { this.tempo = 100; }
      else if (type === 'dungeon_gym') { this.tempo = 110; }
      else if (type === 'dungeon_science') { this.tempo = 125; }
      else if (type === 'dungeon_music') { this.tempo = 90; }
      else if (type === 'dungeon_library') { this.tempo = 60; }
      else if (type === 'dungeon_roof') { this.tempo = 80; }
      else if (type === 'dungeon_boss') { this.tempo = 150; }
      else if (type === 'kocho_setup') { this.tempo = 95; }
      else if (type === 'kocho_battle') { this.tempo = 145; }
      else if (type === 'kocho_boss') { this.tempo = 160; }
      else if (type === 'paper_plane_battle') { this.tempo = 90; }
      else if (type === 'paper_plane_setup') { this.tempo = 80; }
      else if (type === 'paper_plane_vacation') { this.tempo = 110; }
      else if (type === 'relic_select') { this.tempo = 80; }
      else { this.tempo = 90; }

      this.current16thNote = 0;
      this.total16thNotes = 0;
      if (this.ctx) this.nextNoteTime = this.ctx.currentTime + 0.1;
      this.scheduler();
  }

  private scheduler() {
      if (!this.isPlayingBGM || !this.ctx) return;
      while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
          this.scheduleNote(this.current16thNote, this.nextNoteTime);
          this.nextNote();
      }
      this.timerID = window.setTimeout(() => this.scheduler(), this.lookahead);
  }

  // --- Sound Generators ---
  private playOsc(freq: number, time: number, duration: number, type: OscillatorType, vol: number, dest: AudioNode) {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.02); 
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + duration);
  }

  private playChord(freqs: number[], time: number, duration: number, type: OscillatorType, vol: number) {
      if (!this.bgmGain) return;
      freqs.forEach((f, i) => {
          this.playOsc(f, time + (i * 0.02), duration, type, vol / freqs.length, this.bgmGain!);
      });
  }

  private playNoise(time: number, duration: number, vol: number, type: 'kick' | 'snare' | 'hat', destination: AudioNode | null = this.bgmGain) {
      if (!this.ctx || !this.noiseBuffer || !destination) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      if (type === 'kick') {
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(150, time);
          filter.frequency.exponentialRampToValueAtTime(0.01, time + duration);
          gain.gain.setValueAtTime(vol, time);
      } else if (type === 'snare') {
          filter.type = 'highpass';
          filter.frequency.value = 1000;
          gain.gain.setValueAtTime(vol * 0.8, time);
          gain.gain.exponentialRampToValueAtTime(0.01, time + duration);
      } else { 
          filter.type = 'highpass';
          filter.frequency.value = 5000;
          gain.gain.setValueAtTime(vol * 0.3, time);
          gain.gain.exponentialRampToValueAtTime(0.01, time + 0.05);
      }
      src.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      src.start(time);
      src.stop(time + duration);
  }

  // Scene scopes pin assets without modifying the user's saved BGM preferences.
  private bgmScenes = new Map<symbol, {type: Parameters<AudioService['playBGM']>[0]; options: BgmPlaybackOptions; priority: number; silent: boolean}>();
  public acquireBgmScene(type: Parameters<AudioService['playBGM']>[0], options: BgmPlaybackOptions, priority = 10) {
      const token = Symbol('bgm-scene');
      const previous = this.getCurrentBgmPlayback();
      const wasSilent = this.currentBgmScene()?.silent ?? false;
      this.bgmScenes.set(token, {type, options, priority, silent: false});
      void this.playBGM(type, true, options);
      if (wasSilent !== (this.currentBgmScene()?.silent ?? false)) this.applyBgmVolume(true);
      const release = () => {
          const silentBeforeRelease = this.currentBgmScene()?.silent ?? false;
          if (!this.bgmScenes.delete(token)) return;
          const scene = this.currentBgmScene();
          if (scene) {
              void this.playBGM(scene.type, true, scene.options);
              if (silentBeforeRelease !== scene.silent) this.applyBgmVolume(true);
              return;
          }
          if (previous) void this.playBGM(previous.type as Parameters<AudioService['playBGM']>[0], previous.loop, previous.options)
              .then(() => { if (previous.paused && this.getCurrentBgmType() === previous.type) void this.pauseBGM(); });
          else this.stopBGM();
          if (silentBeforeRelease) this.applyBgmVolume(true);
      };
      return Object.assign(release, { setSilent: (silent: boolean) => {
          const entry = this.bgmScenes.get(token);
          if (!entry || entry.silent === silent) return;
          entry.silent = silent;
          if (this.currentBgmScene() === entry) this.applyBgmVolume(true);
      }, update: (nextType: Parameters<AudioService['playBGM']>[0], nextOptions: BgmPlaybackOptions) => {
          const entry = this.bgmScenes.get(token);
          if (!entry) return;
          entry.type = nextType; entry.options = nextOptions;
          if (this.currentBgmScene() === entry) void this.playBGM(nextType, true, nextOptions);
      }});
  }
  private currentBgmScene() {
      return [...this.bgmScenes.values()].sort((a,b) => b.priority-a.priority)[0];
  }

  // --- Public API ---
  public async playBGM(type: 'battle' | 'mid_boss' | 'boss' | 'final_boss' | 'menu' | 'map' | 'shop' | 'event' | 'rest' | 'reward' | 'victory' | 'game_over' | 'math' | 'poker_shop' | 'poker_play' | 'survivor_metal' | 'school_psyche' | 'dungeon_gym' | 'dungeon_science' | 'dungeon_music' | 'dungeon_library' | 'dungeon_roof' | 'dungeon_boss' | 'paper_plane_setup' | 'paper_plane_battle' | 'paper_plane_vacation' | 'star_tide_sky' | 'relic_select' | 'kocho_setup' | 'kocho_battle' | 'kocho_boss' | PixelRpgTrack | 'random', loop: boolean = true, options?: BgmPlaybackOptions) {
      const scene = this.currentBgmScene();
      if (scene) { type = scene.type; loop = true; options = scene.options; }
      const rewards = !scene && type === 'menu' ? readPoints() : undefined;
      const creatorScene = !scene && isScene(type) ? type : null;
      if (type === 'random') {
          await this.playRandomBGM();
          return;
      }

      const modeOverride = options?.mode ?? null;
      const themeOverride = options?.theme ?? null;
      const newModeAsset = options?.newModeAsset;
      // Scene overrides describe the legacy fallback. They never opt a player
      // with the global OLD or STUDY setting into the dedicated soundtrack.
      const dedicatedAsset = this.bgmMode === 'NEW' ? newModeAsset : undefined;
      if (
          this.isPlayingBGM
          && this.isLooping === loop
          && this.currentBgmNewModeAsset === newModeAsset
          && (dedicatedAsset || (
              (this.customBgmScene ?? this.currentBgmType) === type
              && this.currentBgmModeOverride === modeOverride
              && this.currentBgmThemeOverride === themeOverride
          ))
      ) return;
      this.init(); 
      this.stopBGM();
      this.currentBgmType = type;
      this.customBgmScene = creatorScene;
      this.currentBgmModeOverride = modeOverride;
      this.currentBgmThemeOverride = themeOverride;
      this.currentBgmNewModeAsset = newModeAsset;
      this.isPlayingBGM = true;
      this.isBgmPaused = false;
      this.pausedForAppBackground = false;
      this.isLooping = loop;
      const playbackGeneration = this.playbackGeneration;
      this.swing = 0; 
      const playbackMode = this.playbackBgmMode(modeOverride);
      const playbackTheme = themeOverride ?? this.bgmTheme;
      if (playbackMode === 'STUDY') return;
      if (!this.isPlaybackActive(this.backgroundPlaybackEnabled)) {
          this.isBgmPaused = true;
          this.pausedForAppBackground = true;
          return;
      }
      this.applyBgmVolume(true);

      // Studio mixes are device-local. Scoped previews and Study Mode keep their
      // existing behavior, and a missing/invalid mix falls through to stock BGM.
      if (creatorScene) {
          const wav = await getSceneBgm(creatorScene);
          if (!this.isCurrentPlayback(type, playbackGeneration)) return;
          if (wav && await this.playCreatorMix(wav, type, loop, playbackGeneration)) return;
          if (!this.isCurrentPlayback(type, playbackGeneration)) return;
          if (type === 'menu' && rewards?.bgm) {
              type = rewards.bgm as typeof type;
              this.currentBgmType = type;
          }
      }

      if (playbackMode === 'NEW' || playbackMode === 'OLD') {
          await this.playMp3(type, loop, playbackGeneration, playbackMode, playbackTheme, dedicatedAsset);
      } else {
          this.playOscillatorBGM(type);
      }
  }

  private async playCreatorMix(wav: Blob, type: string, loop: boolean, generation: number) {
      const ctx = this.ctx;
      const gain = this.bgmGain;
      if (!ctx || !gain) return false;
      try {
          const buffer = await ctx.decodeAudioData(await wav.arrayBuffer());
          if (!this.isCurrentPlayback(type, generation)) return false;
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = loop;
          source.connect(gain);
          source.onended = () => {
              if (loop || !this.isCurrentPlayback(type, generation)) return;
              if (this.bgmAdvanceMode === 'sorted') void this.playNextSequentialBGM();
              else void this.playRandomBGM();
          };
          source.start();
          this.currentSource = source;
          return true;
      } catch {
          return false;
      }
  }

  public async switchThemeAndPlayBGM(theme: BgmThemeId, type: 'battle' | 'mid_boss' | 'boss' | 'final_boss' | 'menu' | 'map' | 'shop' | 'event' | 'rest' | 'reward' | 'victory' | 'game_over' | 'math' | 'poker_shop' | 'poker_play' | 'survivor_metal' | 'school_psyche' | 'dungeon_gym' | 'dungeon_science' | 'dungeon_music' | 'dungeon_library' | 'dungeon_roof' | 'dungeon_boss' | 'paper_plane_setup' | 'paper_plane_battle' | 'paper_plane_vacation' | 'star_tide_sky' | 'relic_select' | 'kocho_setup' | 'kocho_battle' | 'kocho_boss', loop: boolean = true) {
      this.bgmTheme = theme;
      this.stopBGM();
      await this.playBGM(type, loop);
  }

  public async playRandomBGM() {
      // Refresh the pool if empty
      if (this.unplayedBgmList.length === 0) {
          this.unplayedBgmList = this.bgmSequence.length > 0 ? [...this.bgmSequence] : [...this.bgmList];
      }

      // Filter out current BGM if possible to prevent immediate repeats on pool refresh
      let candidates = this.unplayedBgmList;
      if (candidates.length > 1 && this.currentBgmType) {
          candidates = candidates.filter(entry => {
              const parsed = this.parseBgmSequenceEntry(entry);
              return parsed.type !== this.currentBgmType || (parsed.theme && parsed.theme !== this.bgmTheme);
          });
      }

      const nextIndex = Math.floor(Math.random() * candidates.length);
      const next = candidates[nextIndex];
      const parsed = this.parseBgmSequenceEntry(next);
      
      // Remove from unplayed list
      this.unplayedBgmList = this.unplayedBgmList.filter(t => t !== next);
      if (parsed.theme) this.bgmTheme = parsed.theme;

      // ランダム再生時は自動で次へ行くように loop=false にする
      await this.playBGM(parsed.type as any, false);
  }

  public async playNextSequentialBGM() {
      const sequence = this.bgmSequence.length > 0 ? this.bgmSequence : [...this.bgmList];
      if (sequence.length === 0) return;
      const currentIndex = this.currentBgmType
          ? sequence.findIndex(track => {
              const parsed = this.parseBgmSequenceEntry(track);
              return parsed.type === this.currentBgmType && (!parsed.theme || parsed.theme === this.bgmTheme);
          })
          : -1;
      const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % sequence.length : 0;
      const parsed = this.parseBgmSequenceEntry(sequence[nextIndex]);
      if (parsed.theme) this.bgmTheme = parsed.theme;
      await this.playBGM(parsed.type as any, false);
  }

  private supportsWebOpusAudio(dedicated = false) {
      if ((!WEB_PERFORMANCE_MODE && !dedicated) || typeof document === 'undefined') return false;
      if (this.webOpusSupport !== null) return this.webOpusSupport;
      const audio = document.createElement('audio');
      this.webOpusSupport = audio.canPlayType(WEB_OPUS_AUDIO_MIME) !== '';
      return this.webOpusSupport;
  }

  private getCanonicalWebBgmAssetPath(bgmRoot: string, resolvedTheme: string, type: string): string {
      if (resolvedTheme === 'elementary') {
          return `${bgmRoot}/${type}.mp3`;
      }
      if (resolvedTheme === 'magic') {
          return type === 'menu'
              ? `${bgmRoot}/magic/menu.mp3`
              : `${bgmRoot}/${type}.mp3`;
      }
      if (THEMED_BGM_TYPES.has(type)) {
          return `${bgmRoot}/${resolvedTheme}/${type}.mp3`;
      }
      return `${bgmRoot}/${type}.mp3`;
  }

  private androidOmittedWebAudio = new Set<string>();
  private androidBundleManifestPromise: Promise<void> | null = null;
  private loadAndroidBundleManifest(): Promise<void> {
      if (!IS_ANDROID_BUNDLED_BUILD) return Promise.resolve();
      if (!this.androidBundleManifestPromise) {
          this.androidBundleManifestPromise = fetch(assetUrl('android-bundled-assets.json'))
              .then(response => response.ok ? response.json() : null)
              .then(manifest => {
                  if (manifest?.delivery === 'install-time' && Array.isArray(manifest.omittedWebAudio)) {
                      this.androidOmittedWebAudio = new Set<string>(manifest.omittedWebAudio.filter((value: unknown): value is string =>
                          typeof value === 'string' && /^(?:bgm|bgm-new|sfx)\/.+\.mp3$/i.test(value) && !value.includes('..')));
                  }
              })
              .catch(() => { /* Existing legacy fallback remains available. */ });
      }
      return this.androidBundleManifestPromise;
  }

  private getWebBgmPaths(assetPath: string, dedicated = false): string[] {
      const mp3Path = versionBgmPath(assetUrl(assetPath));
      // iOS release cleanup removes the separate web-audio tree.
      if ((dedicated && IS_IOS_BUILD) || !this.supportsWebOpusAudio(dedicated)) return [mp3Path];
      // Android can omit a proven duplicate encoding, never an unverified alternate.
      if (IS_ANDROID_BUNDLED_BUILD && this.androidOmittedWebAudio.has(assetPath.normalize('NFC'))) return [mp3Path];
      const opusAssetPath = `web-audio/${assetPath.replace(/\.mp3$/i, '.ogg')}`;
      if (steamOmittedWebAudio(opusAssetPath)) return [mp3Path];
      const opusPath = versionBgmPath(assetUrl(opusAssetPath));
      return [opusPath, mp3Path];
  }

  private async playMp3(type: string, loop: boolean, playbackGeneration: number, mode: 'NEW' | 'OLD', theme: BgmThemeId, dedicatedAsset?: BgmPlaybackOptions['newModeAsset']) {
      if (!this.ctx || !this.bgmGain) return;
      if (!this.isCurrentPlayback(type, playbackGeneration)) return;
      const bgmRoot = mode === 'NEW' ? 'bgm-new' : 'bgm';
      const resolvedTheme = theme === 'magic-female' && type === 'menu'
          ? 'magic'
          : theme;
      const themedPaths = resolvedTheme !== 'elementary'
          ? [
              assetUrl(`${bgmRoot}/${resolvedTheme}/${type}.mp3`),
              `/${bgmRoot}/${resolvedTheme}/${type}.mp3`,
              `${bgmRoot}/${resolvedTheme}/${type}.mp3`,
          ]
          : [];
      const sharedMagicPaths = resolvedTheme.startsWith('magic-')
          ? [
              assetUrl(`${bgmRoot}/magic/${type}.mp3`),
              `/${bgmRoot}/magic/${type}.mp3`,
              `${bgmRoot}/magic/${type}.mp3`,
          ]
          : [];
      const paths = [
          ...themedPaths,
          ...sharedMagicPaths,
          assetUrl(`${bgmRoot}/${type}.mp3`),
          `/${bgmRoot}/${type}.mp3`,
          `${bgmRoot}/${type}.mp3`,
          `/${type}.mp3`,
          `${type}.mp3`
      ].map(versionBgmPath);
      // GitHub Pages has one canonical asset base URL. Avoid trying several
      // root-relative variants and waiting for failed requests between them.
      const pixelTrack = type.startsWith('pixel-rpg-') ? type as PixelRpgTrack : undefined;
      const pixelAsset = pixelTrack && PIXEL_RPG_MUSIC[pixelTrack];
      const pixelFallback = pixelTrack && PIXEL_RPG_MUSIC_FALLBACKS[pixelTrack];
      if (IS_ANDROID_BUNDLED_BUILD) {
          await this.loadAndroidBundleManifest();
          if (!this.isCurrentPlayback(type, playbackGeneration)) return;
      }
      const legacyPlaybackPaths = pixelAsset
          ? [...this.getWebBgmPaths(pixelAsset), ...(pixelFallback ? this.getWebBgmPaths(pixelFallback) : [])]
          : WEB_PERFORMANCE_MODE ? this.getWebBgmPaths(this.getCanonicalWebBgmAssetPath(bgmRoot, resolvedTheme, type)) : paths;
      const dedicatedPaths = dedicatedAsset ? this.getWebBgmPaths(dedicatedAsset, true) : [];
      const playbackPaths = [...dedicatedPaths, ...legacyPlaybackPaths];
      // Stream long game-specific songs on desktop and Android as well as on
      // iOS and Pages, so switching many scenes does not fill the decoded cache.
      if (dedicatedAsset || IS_IOS_BUILD || WEB_PERFORMANCE_MODE) {
          const htmlPaths = IS_IOS_BUILD && !pixelAsset ? [...dedicatedPaths, ...paths] : playbackPaths;
          if (await this.playHtmlAudioMp3(htmlPaths, loop, type, playbackGeneration)) return;
      }
      if (!this.isCurrentPlayback(type, playbackGeneration)) return;
      const cacheKey = `${mode}:${theme}:${type}`;
      const dedicatedCacheKey = dedicatedAsset ? `dedicated:${dedicatedAsset}` : cacheKey;
      let buffer = this.audioBuffers[dedicatedCacheKey];
      if (!buffer) {
          for (const path of playbackPaths) {
              if (dedicatedAsset && !this.isCurrentPlayback(type, playbackGeneration)) return;
              try {
                  const response = await fetch(path);
                  if (response.ok) {
                      const arrayBuffer = await response.arrayBuffer();
                      buffer = await this.ctx.decodeAudioData(arrayBuffer);
                      this.audioBuffers[dedicatedPaths.includes(path) ? dedicatedCacheKey : cacheKey] = buffer;
                      break; 
                  }
              } catch (e) {}
          }
      }
      if (!buffer) {
          if (!this.isCurrentPlayback(type, playbackGeneration)) return;
          this.playOscillatorBGM(type);
          return;
      }
      if (!this.isCurrentPlayback(type, playbackGeneration)) return;
      if (mode !== 'NEW' && mode !== 'OLD') return;

      try {
          const source = this.ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = loop;
          source.connect(this.bgmGain);
          source.onended = () => {
              if (this.isCurrentPlayback(type, playbackGeneration) && !loop) {
                  if (this.bgmAdvanceMode === 'sorted') {
                      this.playNextSequentialBGM();
                  } else {
                      this.playRandomBGM();
                  }
              }
          };
          source.start(0);
          this.currentSource = source;
      } catch (e) {
          console.error("Audio playback error:", e);
      }
  }

  private async playHtmlAudioMp3(paths: string[], loop: boolean, type: string, playbackGeneration: number) {
      for (const path of paths) {
          if (!this.isCurrentPlayback(type, playbackGeneration)) return true;
          let audio: HTMLAudioElement | null = WEB_PERFORMANCE_MODE
              ? this.preparedBgmHtmlAudios.get(path) || null
              : null;
          try {
              void this.resumeAudioContext();
              // Web transitions can prepare the exact next BGM before the new
              // scene mounts. Reuse that element so playback does not restart
              // from metadata-only loading on every screen change.
              if (!audio) {
                  audio = document.createElement('audio');
                  audio.preload = 'metadata';
                  audio.src = path;
              } else {
                  audio.preload = 'auto';
                  try {
                      audio.currentTime = 0;
                  } catch {}
              }
              audio.loop = loop;
              (audio as HTMLAudioElement & { fetchPriority?: 'high' | 'low' | 'auto' }).fetchPriority = 'high';
              // Prefer native streaming on iOS for route changes such as CarPlay.
              // If the element ignores software volume, use a controlled Web Audio
              // path (including the decoded fallback) before exposing it to playback.
              if (!IS_IOS_BUILD || !this.applyHtmlBgmVolume(audio)) this.connectHtmlBgmToGain(audio);
              if (!this.applyHtmlBgmVolume(audio)) {
                  this.retireHtmlBgm(audio);
                  return false;
              }
              audio.onvolumechange = () => this.applyHtmlBgmVolume(audio);
              audio.onended = () => {
                  if (this.isCurrentPlayback(type, playbackGeneration) && !loop) {
                      if (this.bgmAdvanceMode === 'sorted') {
                          this.playNextSequentialBGM();
                      } else {
                          this.playRandomBGM();
                      }
                  }
              };
              // Track before play(): iOS may keep its promise pending while already
              // emitting sound. stopBGM must cancel that element immediately.
              this.activeBgmHtmlAudios.add(audio);
              this.bgmHtmlOwners.set(audio, playbackGeneration);
              await audio.play();
              if (!this.isCurrentPlayback(type, playbackGeneration)) {
                  if (this.bgmHtmlOwners.get(audio) === playbackGeneration) this.retireHtmlBgm(audio);
                  return true;
              }
              this.currentHtmlAudio = audio;
              this.activeBgmHtmlAudios.add(audio);
              this.applyBgmVolume();
              return true;
          } catch {
              if (audio && this.bgmHtmlOwners.get(audio) === playbackGeneration) this.retireHtmlBgm(audio);
              if (!this.isCurrentPlayback(type, playbackGeneration)) return true;
              // Try the next URL shape before falling back to synthesized BGM.
          }
      }
      return false;
  }

  private retireHtmlBgm(audio: HTMLAudioElement) {
      this.bgmHtmlOwners.delete(audio);
      audio.onended = null;
      audio.onvolumechange = null;
      audio.muted = true;
      try { audio.pause(); audio.currentTime = 0; } catch {}
      this.disconnectHtmlBgm(audio);
      this.activeBgmHtmlAudios.delete(audio);
      if (!Array.from(this.preparedBgmHtmlAudios.values()).includes(audio)) {
          audio.removeAttribute('src');
          try { audio.load(); } catch {}
      }
  }

  private connectHtmlBgmToGain(audio: HTMLAudioElement) {
      const existing = this.bgmMediaSources.get(audio);
      // An element already associated with a media source must be reconnected,
      // even if the context has not yet finished resuming.
      if (!this.ctx || !this.bgmGain || (!existing && this.ctx.state !== 'running')) return false;
      try {
          const source = existing ?? this.ctx.createMediaElementSource(audio);
          source.connect(this.bgmGain);
          this.bgmMediaSources.set(audio, source);
          return true;
      } catch {
          return false;
      }
  }

  private disconnectHtmlBgm(audio: HTMLAudioElement) {
      const source = this.bgmMediaSources.get(audio);
      if (!source) return;
      try {
          source.disconnect();
      } catch {}
      // A prepared web element can be connected again on the next transition.
      // Non-prepared elements are one-shot and can release their source node.
      if (!Array.from(this.preparedBgmHtmlAudios.values()).includes(audio)) {
          this.bgmMediaSources.delete(audio);
      }
  }

  private isCurrentPlayback(type: string, playbackGeneration: number) {
      return this.bgmMode !== 'STUDY'
          && this.isPlayingBGM
          && this.currentBgmType === type
          && this.playbackGeneration === playbackGeneration
          && this.isPlaybackActive(this.backgroundPlaybackEnabled);
  }

  private silenceCurrentBgmPreservingSelection() {
      this.playbackGeneration += 1;
      if (this.timerID) clearTimeout(this.timerID);
      this.timerID = null;
      if (this.currentSource) {
          try {
              this.currentSource.onended = null;
              this.currentSource.stop();
              this.currentSource.disconnect();
          } catch(e) {}
          this.currentSource = null;
      }
      if (this.currentHtmlAudio) this.retireHtmlBgm(this.currentHtmlAudio);
      this.currentHtmlAudio = null;
      for (const audio of Array.from(this.activeBgmHtmlAudios)) this.retireHtmlBgm(audio);
      this.isBgmPaused = false;
  }

  public stopBGM() {
      this.playbackGeneration += 1;
      if (this.timerID) clearTimeout(this.timerID);
      this.timerID = null;
      if (this.currentSource) {
          try {
              this.currentSource.onended = null;
              this.currentSource.stop();
              this.currentSource.disconnect();
          } catch(e) {}
          this.currentSource = null;
      }
      if (this.currentHtmlAudio) this.retireHtmlBgm(this.currentHtmlAudio);
      this.currentHtmlAudio = null;
      for (const audio of Array.from(this.activeBgmHtmlAudios)) this.retireHtmlBgm(audio);
      this.isPlayingBGM = false;
      this.isBgmPaused = false;
      this.pausedForAppBackground = false;
      this.currentBgmType = null;
      this.customBgmScene = null;
      this.currentBgmModeOverride = null;
      this.currentBgmThemeOverride = null;
      this.currentBgmNewModeAsset = undefined;
  }

  public pauseBGM(): Promise<void> {
      if (!this.isPlayingBGM || this.isBgmPaused) return Promise.resolve();
      this.isBgmPaused = true;
      this.applyBgmVolume(true);
      this.activeBgmHtmlAudios.forEach(audio => {
          try {
              audio.pause();
          } catch {}
      });
      if (!this.ctx) return Promise.resolve();
      return this.ctx.suspend().then(() => undefined).catch(() => undefined);
  }

  public async resumeBGM() {
      if (!this.ctx || !this.isPlayingBGM || !this.isBgmPaused || !this.isPlaybackActive()) return;
      const generation = this.playbackGeneration;
      this.restorePlaybackLevels();
      await this.resumeAudioContext();
      if (generation !== this.playbackGeneration || !this.isPlayingBGM || !this.isBgmPaused || !this.isPlaybackActive()) return;
      this.isBgmPaused = false;
      this.applyBgmVolume(true);
      const audio = this.currentHtmlAudio;
      if (audio) {
          const resumed = this.applyHtmlBgmVolume(audio) && await audio.play().then(() => true).catch(() => false);
          if (generation !== this.playbackGeneration || !this.isPlaybackActive()) return;
          if (!resumed && this.currentBgmType) {
              await this.restartCurrentBGM();
          }
      }
  }

  public stopAllAudio() {
      this.stopReChronicleVoice();
      this.stopBGM();
      this.stopMiniRushAudio();
      const activeSfxNames = new Set([
          ...this.activeSfxSources.keys(),
          ...this.activeHtmlSfx.keys(),
      ]);
      for (const name of activeSfxNames) {
          this.stopActiveSfx(name);
      }
      if (!this.ctx || !this.masterGain) return;
      if (this.sfxGain) {
          try {
              this.sfxGain.disconnect();
          } catch {}
      }
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);
  }

  public toggleMute() {
      this.isMuted = !this.isMuted;
      if (this.isMuted) { stopQuestionSpeech(); this.stopReChronicleVoice(); }
      this.restorePlaybackLevels();
      if (this.isMuted) { if(typeof window!=='undefined')window.dispatchEvent(new Event('learning-rogue:sports-voice-muted'));this.stopFlightRadio(); this.stopStarTideVoices(); this.stopLanternWarVoices(); this.stopSportsVoices(); this.stopRpgFishingSounds(); this.stopHobbySounds(); this.stopKochoVoices(); this.stopCardClubVoices(); this.stopPaperPlaneVoices(); this.stopMiniRushAudio(); this.stopMahjongDeclarationVoice(); }
  }

  private playAttackSynth(t: number) {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.frequency.setValueAtTime(400, t);
      osc.frequency.exponentialRampToValueAtTime(50, t + 0.15);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.6, t);
      g.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.15);
      this.playNoise(t, 0.15, 0.5, 'snare');
  }

  private playExplosionSynth(t: number) {
      if (!this.sfxGain) return;
      this.playOsc(90, t, 0.25, 'sawtooth', 0.45, this.sfxGain);
      this.playOsc(55, t, 0.35, 'triangle', 0.35, this.sfxGain);
      this.playNoise(t, 0.24, 0.9, 'kick');
      this.playNoise(t + 0.03, 0.2, 0.7, 'snare');
  }

  private getSfxPlaybackPaths(name: string): string[] {
      const canonicalMp3Paths = [
          assetUrl(`sfx/${name}.mp3`),
          `/sfx/${name}.mp3`,
          `sfx/${name}.mp3`,
      ];
      const opusAssetPath = `web-audio/sfx/${name}.ogg`;
      if (steamOmittedWebAudio(opusAssetPath) || !WEB_PERFORMANCE_MODE || !this.supportsWebOpusAudio()) return canonicalMp3Paths;
      if (IS_ANDROID_BUNDLED_BUILD && this.androidOmittedWebAudio.has(`sfx/${name}.mp3`.normalize('NFC'))) return canonicalMp3Paths;
      return [
          assetUrl(opusAssetPath),
          canonicalMp3Paths[0],
      ];
  }

  private async loadSfxBuffer(name: string, selectedPaths?: string[]) {
      if (this.sfxBuffers[name]) return this.sfxBuffers[name];
      if (this.sfxLoadPromises[name]) return this.sfxLoadPromises[name];

      const promise = (async () => {
          if (IS_ANDROID_BUNDLED_BUILD && WEB_PERFORMANCE_MODE) await this.loadAndroidBundleManifest();
          const paths = selectedPaths ?? this.getSfxPlaybackPaths(name);
          for (const path of paths) {
              try {
                  const response = await fetch(path);
                  if (!response.ok) continue;
                  const arrayBuffer = await response.arrayBuffer();
                  const buffer = await this.ctx!.decodeAudioData(arrayBuffer);
                  this.sfxBuffers[name] = buffer;
                  return buffer;
              } catch {}
          }
          return null;
      })();

      this.sfxLoadPromises[name] = promise;
      const buffer = await promise;
      delete this.sfxLoadPromises[name];
      return buffer;
  }

  private async loadVoiceBuffer(name: string, paths: string[]) {
      if (this.voiceBuffers[name]) return this.voiceBuffers[name];
      if (this.voiceLoadPromises[name]) return this.voiceLoadPromises[name];

      const context = this.ctx;
      if (!context) return null;

      const promise = (async () => {
          for (const path of paths) {
              try {
                  const response = await fetch(path);
                  if (!response.ok) continue;
                  const arrayBuffer = await response.arrayBuffer();
                  const buffer = await context.decodeAudioData(arrayBuffer);
                  this.voiceBuffers[name] = buffer;
                  return buffer;
              } catch {}
          }
          return null;
      })();

      this.voiceLoadPromises[name] = promise;
      const buffer = await promise;
      if (this.voiceLoadPromises[name] === promise) {
          delete this.voiceLoadPromises[name];
      }
      return buffer;
  }

  public async preloadSfx(names: string[]) {
      this.init();
      if (!this.ctx) return;
      // Decoding does not require the context to be running. On iOS, awaiting
      // resume() outside a user gesture can remain pending indefinitely and used
      // to prevent every bundled SE from being preloaded.
      await Promise.all(names.map(name => this.loadSfxBuffer(name).catch(() => null)));
  }

  public async preloadEssentialSfx() {
      await this.preloadSfx([
          'attack-effects/slash',
          'attack-effects/impact',
          'attack-effects/projectile',
          'attack-effects/explosion',
          'attack-effects/fire',
          'attack-effects/lightning',
          'attack-effects/poison',
          'attack-effects/shockwave',
          'attack-effects/multihit',
          'attack-effects/drain',
          'attack-effects/finisher',
          'attack-effects/laser',
          'attack-effects/soundwave',
          'attack-effects/wind',
          'attack-effects/plant',
          'attack-effects/graduation',
          'attack-effects/critical',
          'attack-effects/flash',
          'status-effects/block',
          'status-effects/buff',
          'status-effects/debuff',
          'status-effects/heal',
          'status-effects/strength',
          'status-effects/weak',
          'status-effects/vulnerable',
          'status-effects/poison',
          'correct',
          'wrong',
          'finisher-slash',
          'finisher-explosion',
          'jump',
      ]);
  }

  private stopActiveSfx(name: string) {
      const sources = this.activeSfxSources.get(name);
      if (sources) {
          for (const source of sources) {
              const sourceGain = this.sfxSourceGains.get(source);
              try {
                  source.onended = null;
                  source.stop();
                  source.disconnect();
              } catch {}
              if (sourceGain) {
                  try {
                      sourceGain.disconnect();
                  } catch {}
                  const gains = this.activeSfxSourceGains.get(name);
                  gains?.delete(sourceGain);
                  if (gains?.size === 0) this.activeSfxSourceGains.delete(name);
                  this.sfxSourceGains.delete(source);
              }
          }
          this.activeSfxSources.delete(name);
      }

      const htmlAudios = this.activeHtmlSfx.get(name);
      if (!htmlAudios) return;
      for (const audio of htmlAudios) this.stopHtmlSfx(audio);
  }

  private stopHtmlSfx(audio: HTMLAudioElement) {
      audio.onvolumechange = null;
      audio.muted = true;
      try { audio.pause(); audio.currentTime = 0; } catch {}
      audio.onended?.call(audio, new Event('ended'));
  }

  private startSfxSource(
      name: string,
      buffer: AudioBuffer,
      maxDurationMs: number,
      overlap: boolean,
      volume = 1,
      directOutput = false,
  ) {
      if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return false;
      if (!overlap) this.stopActiveSfx(name);
      try {
          const source = this.ctx.createBufferSource();
          source.buffer = buffer;
          const gain = volume === 1 && !directOutput ? null : this.ctx.createGain();
          if (gain) {
              gain.gain.value = Math.min(1, Math.max(0, volume));
              source.connect(gain);
              gain.connect(directOutput ? this.ctx.destination : this.sfxGain);
              this.sfxSourceGains.set(source, gain);
              const gains = this.activeSfxSourceGains.get(name) ?? new Set<GainNode>();
              gains.add(gain);
              this.activeSfxSourceGains.set(name, gains);
          } else {
              source.connect(directOutput ? this.ctx.destination : this.sfxGain);
          }
          const sources = this.activeSfxSources.get(name) ?? new Set<AudioBufferSourceNode>();
          sources.add(source);
          this.activeSfxSources.set(name, sources);
          source.onended = () => {
              sources.delete(source);
              if (sources.size === 0) this.activeSfxSources.delete(name);
              if (gain) {
                  try {
                      gain.disconnect();
                  } catch {}
                  const gains = this.activeSfxSourceGains.get(name);
                  gains?.delete(gain);
                  if (gains?.size === 0) this.activeSfxSourceGains.delete(name);
                  this.sfxSourceGains.delete(source);
              }
              try {
                  source.disconnect();
              } catch {}
          };
          source.start(0);
          source.stop(this.ctx.currentTime + Math.min(buffer.duration, maxDurationMs / 1000));
          return true;
      } catch {
          return false;
      }
  }

  private async playHtmlSfx(
      name: string,
      paths: string[],
      maxDurationMs: number,
      overlap: boolean,
      generation: number,
      startDeadline = Infinity,
      level = 1,
      stillActive = () => true,
      startTimeoutMs = 1500,
      bakedLevel?: number,
  ): Promise<boolean> {
      const lifecycle = this.appLifecycleGeneration;
      const canPlay = () => stillActive() && performance.now() < startDeadline && !this.isMuted && this.isPlaybackActive()
          && lifecycle === this.appLifecycleGeneration
          && ((overlap && !this.isVoiceSfxName(name)) || this.sfxPlaybackGenerations.get(name) === generation)
          && this.getHtmlSfxVolume(name) > 0;
      if (!canPlay()) return false;
      void this.resumeAudioContext();
      for (const path of paths) {
          if (!canPlay()) return false;
          let audio: HTMLAudioElement | undefined;
          try {
              const element = new Audio(path);
              audio = element;
              audio.preload = 'auto';
              this.htmlSfxLevels.set(audio, level);
              if (bakedLevel !== undefined) this.htmlSfxBakedLevels.set(audio, bakedLevel);
              if (!this.applyHtmlSfxVolume(name, audio)) {
                  audio.removeAttribute('src');
                  return false;
              }
              if (!overlap) this.stopActiveSfx(name);
              // Media may already be audible before play() settles. Include the
              // pending element in volume changes and interruption cleanup.
              const audios = this.activeHtmlSfx.get(name) ?? new Set<HTMLAudioElement>();
              audios.add(audio);
              this.activeHtmlSfx.set(name, audios);
              audio.onvolumechange = () => this.applyHtmlSfxVolume(name, element);
              const finished = new Promise<boolean>(resolve => {
                  element.onended = () => {
                      window.clearTimeout(this.htmlSfxStopTimers.get(element));
                      this.htmlSfxStopTimers.delete(element);
                      element.onended = null;
                      element.onvolumechange = null;
                      audios.delete(element);
                      if (audios.size === 0) this.activeHtmlSfx.delete(name);
                      resolve(true);
                  };
              });
              const started = audio.play().then(() => true).catch(() => false);
              let startTimer = 0;
              const didStart = await Promise.race([
                  started,
                  finished,
                  new Promise<boolean>(resolve => { startTimer = window.setTimeout(() => resolve(false), startTimeoutMs); }),
              ]);
              window.clearTimeout(startTimer);
              if (!audios.has(audio)) return true;
              if (!canPlay()) { this.stopHtmlSfx(audio); return false; }
              if (!didStart) {
                  this.stopHtmlSfx(audio);
                  continue;
              }
              if (!this.applyHtmlSfxVolume(name, audio)) {
                  this.stopHtmlSfx(audio);
                  return false;
              }
              const timer = window.setTimeout(() => this.stopHtmlSfx(element), maxDurationMs);
              this.htmlSfxStopTimers.set(audio, timer);
              return await finished;
          } catch {
              if (audio) this.stopHtmlSfx(audio);
              // Try the next URL shape before falling back to WebAudio or synth.
          }
      }
      return false;
  }

  private async playVoiceFile(
      name: string,
      paths: string[],
      maxDurationMs: number,
      overlap: boolean,
      generation: number,
      waitForCompletion = false,
      startDeadline = Infinity,
  ) {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return false;

      const lifecycle = this.appLifecycleGeneration;
      const canPlay = () => performance.now() < startDeadline && !this.isMuted && this.isPlaybackActive()
          && lifecycle === this.appLifecycleGeneration
          && this.getHtmlSfxVolume(name) > 0;

      // Keep the pre-2026-09-20 playback behavior as the primary path. Voice
      // clips played through HTMLAudioElement bypass the WebAudio master delay,
      // so they start immediately and stay dry instead of gaining an echo.
      const htmlStarted = await this.playHtmlSfx(name, paths, maxDurationMs, overlap, generation, startDeadline);
      if (htmlStarted) return true;
      if (!canPlay()) return false;

      // Some browsers reject delayed HTMLAudioElement.play() calls. Retain a
      // WebAudio fallback for that case only, but route it directly to the
      // destination so the fallback matches the old dry voice sound as closely
      // as possible instead of entering the global SFX/BGM delay loop.
      const contextReady = await this.resumeAudioContext(IS_IOS_BUILD ? 3 : 1);
      if (canPlay() && contextReady && this.ctx?.state === 'running') {
          const buffer = await this.loadVoiceBuffer(name === MINI_RUSH_VOICE ? paths[0] : name, paths);
          if (this.sfxPlaybackGenerations.get(name) !== generation) return true;
          if (!canPlay()) return false;
          if (buffer && this.startSfxSource(
              name,
              buffer,
              maxDurationMs,
              overlap,
              this.getHtmlSfxVolume(name),
              true,
          )) {
              if (waitForCompletion) {
                  const durationMs = Math.min(maxDurationMs, Math.max(0, buffer.duration * 1000));
                  if (durationMs > 0) {
                      await new Promise<void>(resolve => window.setTimeout(resolve, durationMs));
                  }
              }
              return true;
          }
      }
      return false;
  }

  /** Short, optional Study Monsters cues; these use existing independent buses. */
  public playGakuroMonstersHit(cue: string, stillActive: () => boolean) {
      if (!/^(flame|tide|leaf|wing|light|spore|stone|spark|frost|arcane|plain)-(normal|burst)$/.test(cue)
          || !this.canPlaySfx() || !stillActive()) return;
      this.playSfxMp3(`gakuro-monsters/hit/${cue}`, () => {}, {
          source: 'mp3', maxDurationMs: 650, maxDelayMs: 500, volume: .82, overlap: false, stillActive,
      });
  }

  /** Preload the already-packaged elemental and effect recordings at a battle
   * gesture. Cached buffers/load promises keep repeated gestures cheap. */
  public preloadGakuroMonstersMoveSounds() {
      this.init();
      if (!this.ctx) return;
      const names = ['flame','tide','leaf','wing','light','spore','stone','spark','frost','arcane','plain']
          .flatMap(element => ['normal','burst'].map(kind => `gakuro-monsters/hit/${element}-${kind}`));
      names.push('attack-effects/critical','attack-effects/drain','attack-effects/poison','status-effects/block','status-effects/heal');
      for (const name of names) {
          void this.loadSfxBuffer(name, [assetUrl(`sfx/${name}.mp3`)]);
      }
  }

  /** Preserve the existing distinct move cues. A rejected Blob, slow native
   * start or unavailable context must not silently discard the move: use its
   * already-recorded elemental/effect fallback on the same scoped SFX bus. */
  public playGakuroMonstersSynth(samples:()=>Float32Array<ArrayBuffer>|undefined,sampleRate:number,stillActive:()=>boolean,backup?:string) {
      if (!this.canPlaySfx() || !stillActive() || !Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 48000) return;
      const name = 'gakuro-monsters/move-synth';
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      const lifecycle = this.appLifecycleGeneration;
      const requestedLevel = this.sfxVolume;
      const deadline = performance.now() + 800;
      const canStart = () => stillActive() && this.canPlaySfx()
          && this.appLifecycleGeneration === lifecycle && this.sfxPlaybackGenerations.get(name) === generation
          && this.sfxVolume === requestedLevel
          && performance.now() < deadline;
      const validBackup = backup && (/^gakuro-monsters\/hit\/(flame|tide|leaf|wing|light|spore|stone|spark|frost|arcane|plain)-(normal|burst)$/.test(backup)
          || ['attack-effects/critical','attack-effects/drain','attack-effects/poison','status-effects/block','status-effects/heal'].includes(backup));
      let pcm: Float32Array<ArrayBuffer> | undefined;
      const bufferSource = () => {
          if (!pcm || !this.ctx || !canStart() || this.ctx.state !== 'running') return false;
          try {
              const buffer = this.ctx.createBuffer(1, pcm.length, sampleRate);
              buffer.getChannelData(0).set(pcm);
              return this.startSfxSource(name, buffer, 700, false, .91);
          } catch { return false; }
      };
      const tryWebAudio = () => {
          if (canStart()) this.runSfxWhenReady(bufferSource, Math.max(0, deadline - performance.now()));
      };
      const playBackup = () => {
          if (!canStart()) return;
          if (!validBackup || !backup) { tryWebAudio(); return; }
          const paths = [assetUrl(`sfx/${backup}.mp3`)];
          const loaded = this.ctx ? this.loadSfxBuffer(backup, paths) : Promise.resolve(null);
          // Do not pretend a native play() call was audible: retain a genuine
          // decoded fallback via the controlled bus if native playback fails.
          void this.playHtmlSfx(name, paths, 700, false, generation, deadline, .91,
              canStart, Math.max(1, Math.min(300, deadline - performance.now())))
              .then(async played => {
                  if (played || !canStart()) return;
                  const buffer = await loaded;
                  if (!canStart()) return;
                  this.runSfxWhenReady(() => {
                      if (!canStart()) return;
                      if (!buffer || !this.startSfxSource(name, buffer, 700, false, .91)) bufferSource();
                  }, Math.max(0, deadline - performance.now()));
              }).catch(tryWebAudio);
      };
      try { pcm = samples(); } catch { playBackup(); return; }
      if (!pcm || !pcm.length || pcm.length > sampleRate) { playBackup(); return; }
      const mobileApple = typeof navigator !== 'undefined' && (
          /iPhone|iPad|iPod/i.test(navigator.userAgent)
          || (/Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1)
      );
      if (!IS_IOS_BUILD && !mobileApple && !this.foregroundRecoveryPromise && bufferSource()) return;
      const bakedLevel = requestedLevel;
      let url: string;
      try {
          const wav = createShortPcmWave(pcm, sampleRate, bakedLevel * .91 * MASTER_PLAYBACK_GAIN);
          url = URL.createObjectURL(new Blob([wav], {type:'audio/wav'}));
      } catch { playBackup(); return; }
      // Invoke play() in the actual card tap. If the browser rejects the
      // transient media URL, immediately attempt the existing recorded file.
      // Both routes share generation, foreground, owner and user SFX level.
      void this.playHtmlSfx(name, [url], 700, false, generation, deadline, 1,
          () => stillActive() && bakedLevel === this.sfxVolume, 220, bakedLevel)
          .then(played => { if (!played) playBackup(); })
          .catch(playBackup)
          .finally(() => URL.revokeObjectURL(url));
  }

  public stopGakuroMonstersSynth() {
      const name = 'gakuro-monsters/move-synth';
      this.sfxPlaybackGenerations.set(name, (this.sfxPlaybackGenerations.get(name) ?? 0) + 1);
      this.stopActiveSfx(name);
  }

  public playGakuroMonstersCry(id: string, format: 'mp3' | 'wav' = 'mp3') {
      if (!/^(?:[a-z][a-z0-9]{1,20}|ex-[a-z][a-z0-9]{1,24}-[123]|legend-[a-z]{4,18})$/.test(id) || !this.canPlayConversationVoice()) return;
      const name = 'gakuro-monsters-voice-' + id;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      void this.playVoiceFile(name, [versionBgmPath(assetUrl(`sfx/gakuro-monsters/cry/${id}.${format}`))], 720, false,
          generation, false, performance.now() + 600);
  }

  public stopGakuroMonstersOneShot(kind: 'hit' | 'cry', id: string) {
      if (!/^[a-z][a-z0-9-]{1,31}$/.test(id)) return;
      const name = kind === 'hit' ? 'gakuro-monsters/hit/' + id : 'gakuro-monsters-voice-' + id;
      this.sfxPlaybackGenerations.set(name, (this.sfxPlaybackGenerations.get(name) ?? 0) + 1);
      this.stopActiveSfx(name);
  }

  private isVoiceSfxName(name: string) {
      if (name.startsWith('rechronicle-voice-')) return true;
      return name === MAHJONG_DECLARATION_VOICE || name === MINI_RUSH_VOICE || name.startsWith('flight-radio-voice-') || name.startsWith('gakuro-monsters-voice-') || name.startsWith('lantern-war-voice-') || name.startsWith('sports-voice-') || name.startsWith('star-tide-voice-') || name.startsWith('dungeon-chronicle-voice-') || name.startsWith('paper-plane-voice-') || name.startsWith('card-club-voice-') || name.startsWith('kocho-voice-') || name.startsWith('home-dash-voice-') || name.startsWith('poker-rival-voice-') || name.startsWith('dungeons2-voice-') || name.startsWith('magic-voice-') || name.startsWith('magic-event-voice-') || name.startsWith('high-school-voice-') || name.startsWith('enemy-voice-') || name.startsWith('protagonist-audition-');
  }

  private getHtmlSfxVolume(name: string) {
      return this.isVoiceSfxName(name) ? this.voiceVolume : this.sfxVolume;
  }

  public async preloadRpgFishingSounds() {
      await this.preloadSfx(Object.keys(FISHING_SOUNDS).map(kind => `rpg-fishing/${kind}`));
  }

  public playRpgFishingSound(kind: FishingSound) {
      if (!this.appIsActive || this.isMuted || (typeof document !== 'undefined' && document.hidden)) return;
      this.playSfxMp3(`rpg-fishing/${kind}`, () => this.playSound(kind === 'miss' || kind === 'escape' ? 'wrong' : 'select'), {maxDurationMs:FISHING_SOUNDS[kind],overlap:false});
  }

  public stopRpgFishingSounds() {
      for (const kind of Object.keys(FISHING_SOUNDS)) {
          const name = `rpg-fishing/${kind}`;
          this.sfxPlaybackGenerations.set(name, (this.sfxPlaybackGenerations.get(name) ?? 0) + 1);
          this.stopActiveSfx(name);
      }
  }

  public playAcademySportsSound(sport:'baseball'|'soccer'|'volleyball'|'festival',kind:'hit'|'catch'|'whistle'|'cheer'|'special'|'bounce'|'score'|'hurt') {
      if(this.isMuted || this.sfxVolume <= 0) return;
      this.playSfxMp3(`academy-sports/${sport}/${kind}`,()=>this.playSound(kind==='score'||kind==='cheer'?'correct':'select'),{maxDurationMs:kind==='score'||kind==='cheer'||kind==='special'?1000:400,overlap:kind==='hit'||kind==='bounce'});
  }

  public playVrSound(kind: 'select'|'alert'|'bubble'|'hold'|'reload'|'collect'|'door'|'correct'|'wrong'|'clear'|'fail'|'countdown') {
      if(this.isMuted || this.sfxVolume <= 0) return;
      this.playSfxMp3(`gakuro-vr/${kind}`,()=>this.playSound(kind==='wrong'||kind==='fail'?'wrong':'select'),{maxDurationMs:kind==='clear'?2500:kind==='countdown'?2000:1600,overlap:false});
  }

  public preloadFlightSounds() {
      return this.preloadSfx(Object.keys(FLIGHT_SOUNDS).map(cue => 'flight-school/' + cue));
  }

  public playFlightSound(cue: keyof typeof FLIGHT_SOUNDS) {
      if (!this.canPlaySfx()) return;
      this.playSfxMp3('flight-school/' + cue, () => this.playSound('select'), {maxDurationMs: FLIGHT_SOUNDS[cue]});
  }

  public playGolfSound(kind: 'swing'|'putt'|'land'|'cup'|'birdie'|'water'|'ob'|'start') {
      const durations = {swing:600,putt:300,land:250,cup:700,birdie:1800,water:850,ob:700,start:900};
      this.playSfxMp3(`golf/${kind}`, () => this.playSound(kind === 'ob' ? 'wrong' : 'select'), {maxDurationMs:durations[kind],overlap:false});
  }

  public playRpgLifeSound(kind: 'gather'|'mine'|'cast'|'reel'|'craft') {
      this.playSfxMp3(`rpg-life/${kind}`, () => this.playSound('select'), {maxDurationMs:kind==='reel'?1600:900,overlap:false});
  }

  private playSfxMp3(name: string, fallback: () => void, options?: { source?: 'auto' | 'mp3'; maxDurationMs?: number; overlap?: boolean; volume?: number; maxDelayMs?: number; stillActive?: () => boolean }) {
      this.init();
      if (!this.ctx || !this.sfxGain) {
          fallback();
          return;
      }

      const maxDurationMs = options?.maxDurationMs ?? 1400;
      const volume = options?.volume ?? 1;
      const deadline = options?.maxDelayMs === undefined ? Infinity : performance.now() + options.maxDelayMs;
      const overlap = options?.overlap ?? false;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);

      const lifecycle = this.appLifecycleGeneration;
      const canPlay = () => this.canPlaySfx() && lifecycle === this.appLifecycleGeneration
          && performance.now() < deadline && (options?.stillActive?.() ?? true)
          && (overlap || this.sfxPlaybackGenerations.get(name) === generation);
      const startPlayback = () => {
          if (!canPlay()) return;
          const cached = this.sfxBuffers[name];
          if (cached && !this.foregroundRecoveryPromise && this.ctx?.state === 'running'
              && this.startSfxSource(name, cached, maxDurationMs, overlap, volume)) return;

          // Native media can start while the context recovers if it can apply
          // the requested volume. Otherwise use the controlled SFX bus.
          // Use the same opt-in source for both paths on a cold Web playback.
          const paths = options?.source === 'mp3' && this.supportsWebOpusAudio()
              ? [assetUrl(`sfx/${name}.mp3`)] : this.getSfxPlaybackPaths(name);
          void this.playHtmlSfx(name, paths, maxDurationMs, overlap, generation, deadline, volume, options?.stillActive)
              .then(played => {
                  if (!played && canPlay()) this.runSfxWhenReady(() => {
                      if (!canPlay()) return;
                      const decoded = this.sfxBuffers[name];
                      if (!decoded || !this.startSfxSource(name, decoded, maxDurationMs, overlap, volume)) fallback();
                  });
              });
          void this.loadSfxBuffer(name, paths);
      };
      startPlayback();
  }

  /**
   * iOS WKWebView can keep AudioContext suspended when an answer callback is
   * reached after an async state update. Answer feedback must still be audible
   * in that case, so use the native media path first and retain the oscillator
   * sound as a fallback for browsers/builds where the packaged file is absent.
   */
  private playIosAnswerSfx(effect: 'correct' | 'wrong') {
      if (!this.canPlaySfx()) return;
      const name = `answer-${effect}`;
      const maxDurationMs = effect === 'correct' ? 700 : 400;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      void this.playHtmlSfx(
          name,
          [
              assetUrl(`sfx/${effect}.mp3`),
              `/sfx/${effect}.mp3`,
              `sfx/${effect}.mp3`,
          ],
          maxDurationMs,
          true,
          generation,
      ).then(played => {
          if (played) return;
          void this.resumeAudioContext(IS_IOS_BUILD ? 4 : 1).then(ready => {
              if (ready && this.appIsActive && (typeof document === 'undefined' || !document.hidden)) {
                  this.playSynthSound(effect);
              }
          });
      });
  }

  private playAttackSlashSfx() {
      this.playSfxMp3('attack-effects/slash', () => this.playAttackSynth(this.ctx!.currentTime), {
          maxDurationMs: 320,
          overlap: true,
      });
  }

  public playAttackSlashSequence(hitCount: number, intervalMs: number = 80) {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      const count = Math.max(1, Math.min(100, Math.floor(hitCount)));
      for (let i = 0; i < count; i++) {
          window.setTimeout(() => this.playAttackSlashSfx(), i * intervalMs);
      }
  }

  /** Original, lightweight spell accent; generated at runtime, no extra audio downloads. */
  public playDungeonsAbilitySound(element: string) {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted || !this.appIsActive) return;
      const colors: Record<string, number[]> = {fire:[146.83,220,293.66],ice:[523.25,783.99,1046.5],leaf:[261.63,329.63,392],shadow:[130.81,155.56,196],thunder:[220,311.13,440],water:[293.66,440,587.33],song:[329.63,493.88,659.25],alchemy:[196,293.66,392],slash:[174.61,261.63,349.23],star:[392,587.33,783.99]};
      const accent = () => {
          if (!this.ctx || this.ctx.state !== 'running' || !this.appIsActive || this.isMuted) return;
          const t = this.ctx.currentTime;
          (colors[element] || colors.star).forEach((note,i)=>this.playOsc(note,t+i*.065,.24,'triangle',.045,this.sfxGain));
      };
      this.playAttackEffectSound(element==='fire'?'fire':element==='shadow'?'drain':element==='slash'?'finisher':element==='thunder'?'lightning':element==='leaf'?'plant':element==='song'?'soundwave':'flash');
      this.runSfxWhenReady(accent);
  }

  /**
   * Knowledge Traveler's battle visuals borrow the existing main-campaign
   * recordings. Keep playback on an independent, cancellable SFX lane while
   * reusing the already decoded original buffer and platform-specific paths.
   * Missing or late recordings intentionally remain silent.
   */
  public playTravelerBattleEffect(
      cue: {kind:'attack';effect:AttackEffectKey}|{kind:'status';effect:StatusEffectKey},
      options: {volume:number;maxDurationMs:number;maxDelayMs:number;stillActive:()=>boolean},
  ) {
      if (!this.canPlaySfx() || !options.stillActive()) return;
      this.init();
      if (!this.ctx || !this.sfxGain) return;
      const asset = `${cue.kind==='attack'?'attack-effects':'status-effects'}/${cue.effect}`;
      const lane = `traveler-battle/${asset}`;
      const scope = this.travelerBattleEffectGeneration, lifecycle = this.appLifecycleGeneration;
      const deadline = performance.now() + Math.min(280, Math.max(1, options.maxDelayMs));
      const duration = Math.min(1100, Math.max(80, options.maxDurationMs));
      const volume = Math.min(1, Math.max(0, options.volume));
      const generation = (this.sfxPlaybackGenerations.get(lane) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(lane, generation);
      const active = () => options.stillActive() && this.canPlaySfx()
          && scope === this.travelerBattleEffectGeneration && lifecycle === this.appLifecycleGeneration
          && performance.now() < deadline;
      if (!active()) return;
      const cached = this.sfxBuffers[asset];
      if (cached && this.ctx.state === 'running' && !this.foregroundRecoveryPromise
          && this.startSfxSource(lane, cached, duration, true, volume)) return;
      const paths = this.getSfxPlaybackPaths(asset);
      const loading = this.loadSfxBuffer(asset, paths);
      void this.playHtmlSfx(lane, paths, duration, true, generation, deadline, volume, active, Math.max(1, deadline - performance.now()))
          .then(async played => {
              if (played || !active()) return;
              // An iOS media element can reject volume assignment instantly,
              // before the existing recording finishes decoding. Give that
              // same recording the remainder of its bounded visual window.
              const decoded = await loading;
              if (!decoded || !active()) return;
              this.runSfxWhenReady(() => {
                  if (active()) this.startSfxSource(lane, decoded, duration, true, volume);
              }, Math.max(1, deadline - performance.now()));
          });
  }

  public stopTravelerBattleEffects() {
      ++this.travelerBattleEffectGeneration;
      const names = new Set([...this.activeSfxSources.keys(), ...this.activeHtmlSfx.keys(),
          ...this.sfxPlaybackGenerations.keys()]);
      for (const name of names) if (name.startsWith('traveler-battle/')) {
          this.sfxPlaybackGenerations.set(name, (this.sfxPlaybackGenerations.get(name) ?? 0) + 1);
          this.stopActiveSfx(name);
      }
  }

  public playAttackEffectSound(effect: AttackEffectKey, hitCount: number = 1) {
      const fallbackByEffect: Record<AttackEffectKey, () => void> = {
          slash: () => this.playAttackSynth(this.ctx!.currentTime),
          impact: () => this.playSound('damage'),
          projectile: () => this.playAttackSynth(this.ctx!.currentTime),
          fire: () => this.playSound('explosion'),
          lightning: () => this.playSound('buff'),
          poison: () => this.playSound('debuff'),
          shockwave: () => this.playSound('explosion'),
          multihit: () => this.playAttackSynth(this.ctx!.currentTime),
          drain: () => this.playSound('buff'),
          finisher: () => this.playSound('finisher_slash'),
          laser: () => this.playSound('buff'),
          soundwave: () => this.playSound('explosion'),
          wind: () => this.playSound('buff'),
          plant: () => this.playSound('buff'),
          graduation: () => this.playSound('finisher_explosion'),
          explosion: () => this.playSound('explosion'),
          critical: () => this.playSound('finisher_slash'),
          flash: () => this.playSound('buff'),
      };
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      if (effect === 'multihit') {
          this.playAttackSlashSequence(hitCount, 80);
          return;
      }
      this.playSfxMp3(`attack-effects/${effect}`, fallbackByEffect[effect], { maxDurationMs: 1400 });
  }

  public playStatusEffectSound(effect: StatusEffectKey) {
      const fallbackByEffect: Record<StatusEffectKey, () => void> = {
          block: () => this.playSound('block'),
          heal: () => this.playSound('buff'),
          buff: () => this.playSound('buff'),
          strength: () => this.playSound('buff'),
          debuff: () => this.playSound('debuff'),
          weak: () => this.playSound('debuff'),
          vulnerable: () => this.playSound('debuff'),
          poison: () => this.playSound('debuff'),
      };
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      this.playSfxMp3(`status-effects/${effect}`, fallbackByEffect[effect], { maxDurationMs: 1400 });
  }

  public playMagicVoice(heroId: string | undefined, action: 'attack' | 'damage' | 'spell' = 'attack', variantCount = 3, spellIndex?: number, transformed = false): Promise<boolean> {
      if(this.rpgHeroVoice)return this.playRpgHeroVoice(action==='spell'?'skill':action);
      const safeAction = action.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
      const voiceName = safeAction === 'spell'
          ? `spell-${Math.max(1, Math.min(3, spellIndex ?? 1))}`
          : `${safeAction}-${Math.floor(Math.random() * Math.max(1, variantCount)) + 1}`;
      return this.playMagicVoiceFile(heroId, voiceName, 2200, transformed);
  }

  private flightRadioChannel: string | null = null;
  public stopFlightRadio() {
      const name = this.flightRadioChannel;
      if (!name) return;
      this.flightRadioChannel = null;
      this.applyBgmVolume();
      this.sfxPlaybackGenerations.set(name, (this.sfxPlaybackGenerations.get(name) ?? 0) + 1);
      for (const audio of [...(this.activeHtmlSfx.get(name) ?? [])]) {
          audio.pause();
          audio.onended?.call(audio, new Event('ended'));
      }
      this.stopActiveSfx(name);
  }

  public async playFlightRadio(pilot: string, event: string, index: number) {
      this.stopFlightRadio();
      if (!this.canPlayConversationVoice()) return false;
      const key = pilot.toLowerCase() + '/' + event + '-' + index;
      const name = 'flight-radio-voice-' + key;
      this.flightRadioChannel = name;
      this.applyBgmVolume();
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      try {
          return await this.playVoiceFile(name, [versionBgmPath(assetUrl('sfx/flight-radio/' + key + '.mp3'))], 14000, false, generation, true);
      } finally {
          if (this.flightRadioChannel === name && this.sfxPlaybackGenerations.get(name) === generation) {
              this.flightRadioChannel = null;
              this.applyBgmVolume();
          }
      }
  }

  // Dedicated dry voice lane. Each URL has its own decode cache key; the lane
  // holds only one pending/playing clip across all heroes and split story lines.
  private reChronicleVoice: { name: string; cancel: () => void } | null = null;
  public stopReChronicleVoice() {
      const lane = this.reChronicleVoice;
      if (!lane) return;
      this.reChronicleVoice = null;
      this.sfxPlaybackGenerations.set(lane.name, (this.sfxPlaybackGenerations.get(lane.name) ?? 0) + 1);
      this.stopActiveSfx(lane.name);
      lane.cancel();
  }
  public async playReChronicleVoiceFile(id: string, dialogue: boolean): Promise<boolean> {
      if (!/^(?:ronin|akari|ren|dungeons2-(?:lyria|celis|flora|noctia|aurene|ignis|leon|orion|leif))\/[a-z][a-zA-Z0-9-]{0,45}$/.test(id) || !this.canPlayConversationVoice()) return false;
      this.stopReChronicleVoice();
      const name = 'rechronicle-voice-' + id;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      let cancel!: () => void;
      const canceled = new Promise<boolean>(resolve => { cancel = () => resolve(false); });
      const lane = this.reChronicleVoice = { name, cancel };
      const deadline = performance.now() + (dialogue ? 4000 : 1100);
      // An unavailable network/audio device must never reserve the channel forever.
      const timer = setTimeout(() => { if (this.reChronicleVoice === lane) this.stopReChronicleVoice(); }, dialogue ? 35000 : 10000);
      try {
          return await Promise.race([this.playVoiceFile(name, [versionBgmPath(assetUrl('sfx/rechronicle/' + id + '.ogg'))],
              dialogue ? 30000 : 8000, false, generation, true, deadline), canceled]);
      } catch { return false; }
      finally { clearTimeout(timer); if (this.reChronicleVoice === lane) this.reChronicleVoice = null; }
  }

  public async playKochoStoryVoice(path:string){
      if(!/^sfx\/kocho-story\/(original|rebel|akari|narrator|high-school-(?:caretaker|assassin|mage|dodgeball|bard|librarian|chef|gardener)|magic-(?:shizuku|hiyori|tsubasa|rei|madoka|koharu|mirai|sera|ren|soma|minato|riku|yamato|leon|elliot|sakuya))\/[a-z0-9-]+\.ogg$/.test(path)||!this.canPlayConversationVoice())return false;
      this.stopKochoVoices();this.init();if(!this.ctx||!this.sfxGain||this.isMuted)return false;
      const name='kocho-voice-story-'+path,generation=(this.sfxPlaybackGenerations.get(name)??0)+1;this.sfxPlaybackGenerations.set(name,generation);
      return this.playVoiceFile(name,[versionBgmPath(assetUrl(path))],19000,false,generation,true);
  }
  private theaterVoiceRequest=0;
  public async playTheaterVoiceFile(id:string){
      this.stopLanternWarVoices();const ticket=this.theaterVoiceRequest;
      const {default:catalog}=await import('../point-exchange/voiceCatalog');
      const clip=catalog.find(c=>c.id===id);
      if(ticket!==this.theaterVoiceRequest||!clip||isElementaryProtagonist(clip.actor)||!this.canPlayConversationVoice())return false;
      this.init();if(!this.ctx||!this.sfxGain||this.isMuted)return false;
      const name='lantern-war-voice-'+id,generation=(this.sfxPlaybackGenerations.get(name)??0)+1;
      this.sfxPlaybackGenerations.set(name,generation);
      return this.playVoiceFile(name,[versionBgmPath(assetUrl(clip.path))],clip.duration*1000+350,false,generation,true);
  }

  public async playLanternWarVoiceFile(id:string,overlap=false){
      const clip=crossGameBattleClips.find(c=>c.id===id)||lanternWarAddedVoice(id)||Object.values(lanternVoiceManifest as Record<string,{id:string;path:string;duration:number}>).find(c=>c.id===id);
      if(!/^[a-f0-9]{20}$/.test(id)||!clip||!clip.path.startsWith('sfx/')||clip.path.includes('..')||!this.canPlayConversationVoice())return false;
      if(!overlap)this.stopLanternWarVoices();this.init();if(!this.ctx||!this.sfxGain||this.isMuted)return false;
      // Overlapping calls share the cancellation generation, including repeated clips.
      const name='lantern-war-voice-'+id,generation=(this.sfxPlaybackGenerations.get(name)??0)+(overlap?0:1);this.sfxPlaybackGenerations.set(name,generation);
      return this.playVoiceFile(name,[versionBgmPath(assetUrl(clip.path))],clip.duration*1000+350,overlap,generation,true);
  }
  public stopLanternWarVoices(){
      this.theaterVoiceRequest++;
      const names=new Set([...this.sfxPlaybackGenerations.keys(),...this.activeHtmlSfx.keys(),...this.activeSfxSources.keys()]);
      for(const name of names)if(name.startsWith('lantern-war-voice-')){this.sfxPlaybackGenerations.set(name,(this.sfxPlaybackGenerations.get(name)??0)+1);for(const audio of [...(this.activeHtmlSfx.get(name)||[])]){const ended=audio.onended;audio.onended=null;audio.pause();audio.currentTime=0;ended?.call(audio,new Event('ended'));}this.stopActiveSfx(name);}
      const cached=Object.keys(this.voiceBuffers).filter(name=>name.startsWith('lantern-war-voice-'));
      for(const name of cached.slice(0,Math.max(0,cached.length-16)))delete this.voiceBuffers[name];
  }

  public async playAcademyBroadcastVoiceFile(id:string){
      const clip=(academyBroadcastVoices as Record<string,{path:string;seconds:number}>)[id];
      if(!clip||!this.canPlayConversationVoice())return false;
      this.init();if(!this.ctx||!this.sfxGain||this.isMuted)return false;
      const name=`sports-voice-broadcast-${id}`,generation=(this.sfxPlaybackGenerations.get(name)??0)+1;
      this.sfxPlaybackGenerations.set(name,generation);
      return this.playVoiceFile(name,[versionBgmPath(assetUrl(clip.path))],clip.seconds*1000+350,false,generation,true);
  }

  public async playAcademySportsVoiceFile(id:string){
      if(!Object.hasOwn(ACADEMY_VOICES,id)||!this.canPlayConversationVoice())return false;
      const clip=ACADEMY_VOICES[id];if(isElementaryProtagonist(clip.actor))return false;this.init();if(!this.ctx||!this.sfxGain||this.isMuted)return false;
      const name=`sports-voice-academy-${id}`,generation=(this.sfxPlaybackGenerations.get(name)??0)+1;
      this.sfxPlaybackGenerations.set(name,generation);
      return this.playVoiceFile(name,[versionBgmPath(assetUrl(clip.path))],clip.duration*1000+350,false,generation,true);
  }
  public async playSportsVoiceFile(id:string){
      const path=sportsVoicePath(id);if(!sportsVoiceAvailable(id)||!path||!this.canPlayConversationVoice())return false;
      this.init();if(!this.ctx||!this.sfxGain||this.isMuted)return false;
      const name=`sports-voice-${id}`,generation=(this.sfxPlaybackGenerations.get(name)??0)+1;
      this.sfxPlaybackGenerations.set(name,generation);
      return this.playVoiceFile(name,[versionBgmPath(assetUrl(path))],sportsVoiceDuration(id)+350,false,generation,true);
  }
  public stopSportsVoices(){
      const names=new Set([...this.sfxPlaybackGenerations.keys(),...this.activeHtmlSfx.keys(),...this.activeSfxSources.keys()]);
      for(const name of names)if(name.startsWith('sports-voice-')){
          this.sfxPlaybackGenerations.set(name,(this.sfxPlaybackGenerations.get(name)??0)+1);
          for(const audio of [...(this.activeHtmlSfx.get(name)||[])]){const ended=audio.onended;audio.onended=null;audio.pause();audio.currentTime=0;ended?.call(audio,new Event('ended'));}
          this.stopActiveSfx(name);
      }
  }

  public async playStarTideVoiceFile(id:string){
      if(!STAR_VOICE_IDS.has(id)||!this.canPlayConversationVoice())return false;
      this.init();if(!this.ctx||!this.sfxGain||this.isMuted)return false;
      const name=`star-tide-voice-${id}`,generation=(this.sfxPlaybackGenerations.get(name)??0)+1;
      this.sfxPlaybackGenerations.set(name,generation);
      return this.playVoiceFile(name,[versionBgmPath(assetUrl(`sfx/star-tide/${id}.ogg`))],60000,false,generation,true);
  }
  public stopStarTideVoices(){
      const names=new Set([...this.sfxPlaybackGenerations.keys(),...this.activeHtmlSfx.keys(),...this.activeSfxSources.keys()]);
      for(const name of names)if(name.startsWith('star-tide-voice-')){
          this.sfxPlaybackGenerations.set(name,(this.sfxPlaybackGenerations.get(name)??0)+1);
          for(const audio of [...(this.activeHtmlSfx.get(name)||[])]){const ended=audio.onended;audio.onended=null;audio.pause();audio.currentTime=0;ended?.call(audio,new Event('ended'));}
          this.stopActiveSfx(name);
      }
  }

  /** Dedicated protagonist-specific technique calls, using the normal voice volume and stop lifecycle. */
  private dungeonTechniqueSequence=0;
  public async playDungeons1TechniqueVoice(heroId:string,techniqueId:string,mode:TechniqueSpeechMode='normal'){
      if(isElementaryProtagonist(heroId))return false;
      const parts=techniqueVoiceParts(dungeonTechniqueKey(heroId,techniqueId),mode);
      if(!parts.length||!this.canPlayConversationVoice())return false;
      this.init();if(!this.ctx||!this.sfxGain||this.isMuted)return false;
      this.stopDungeonChronicleVoices(true);
      const sequence=this.dungeonTechniqueSequence;
      let played=false;
      for(const part of parts){
          if(sequence!==this.dungeonTechniqueSequence||!this.canPlayConversationVoice())return false;
          const name=`dungeon-chronicle-voice-part-${part.id}`;
          const generation=(this.sfxPlaybackGenerations.get(name)??0)+1;this.sfxPlaybackGenerations.set(name,generation);
          played=await this.playVoiceFile(name,[versionBgmPath(assetUrl(part.path))],Math.ceil(part.duration*1000)+250,false,generation,true);
          if(!played)return false;
      }
      return played;
  }

  /** Original action and story voices shared by both Dungeons series. */
  public async playDungeonChronicleVoiceFile(actor:string,action:string){
      const path=chronicleVoicePath(actor,action);if(!path||!this.canPlayConversationVoice())return false;
      this.init();if(!this.ctx||!this.sfxGain||this.isMuted)return false;
      const name=`dungeon-chronicle-voice-${actor}-${action}`;
      const generation=(this.sfxPlaybackGenerations.get(name)??0)+1;this.sfxPlaybackGenerations.set(name,generation);
      return this.playVoiceFile(name,[versionBgmPath(assetUrl(path))],4000,false,generation,true);
  }
  public stopDungeonChronicleVoices(includeHeroBanks=false){
      this.dungeonTechniqueSequence++;
      const names=new Set([...this.sfxPlaybackGenerations.keys(),...this.activeHtmlSfx.keys(),...this.activeSfxSources.keys()]);
      for(const name of names)if(name.startsWith('dungeon-chronicle-voice-')||includeHeroBanks&&(name.startsWith('dungeons2-voice-')||name.startsWith('high-school-voice-')||name.startsWith('magic-voice-'))){
          this.sfxPlaybackGenerations.set(name,(this.sfxPlaybackGenerations.get(name)??0)+1);
          // Resolve the HTML playback wait before clearing its stop timer, so an
          // interrupted action cannot leave its speech controller busy forever.
          for(const audio of [...(this.activeHtmlSfx.get(name)||[])]){const ended=audio.onended;audio.onended=null;audio.pause();audio.currentTime=0;ended?.call(audio,new Event('ended'));}
          this.stopActiveSfx(name);
      }
  }

  /** Offline, original Irodori v4.1 voices for the nine Dungeons 2 heroes. */
  public async playDungeons2VoiceFile(heroId: string, voiceName: string) {
      if (!/^(lyria|celis|flora|noctia|aurene|ignis|leon|orion|leif)$/.test(heroId) || !/^(attack|damage|finish|heal|defeat|transform|ultimate-[123]|card)(?:-alt-[12])?$/.test(voiceName)) return false;
      const technique=voiceName.replace(/-alt-[12]$/,'');
      if(/^(ultimate-[123]|card)$/.test(technique))return this.playDungeons1TechniqueVoice(`dungeons2-${heroId}`,technique,technique==='card'||technique==='ultimate-3'?'finisher':'normal');
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return false;
      const name = `dungeons2-voice-${heroId}-${voiceName}`;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      const played = await this.playVoiceFile(name, [versionBgmPath(assetUrl(`sfx/dungeons2-voices/${heroId}/${voiceName}.ogg`))], 3400, false, generation);
      // Keep the action controller busy for the clip's bounded playback window.
      if (played) await new Promise<void>(resolve => window.setTimeout(resolve, 3400));
      return played;
  }

  public playMagicVoiceFile(heroId: string | undefined, voiceName: string | undefined, maxDurationMs = 2200, _transformed = false) {
      if (!heroId || !voiceName) return Promise.resolve(false);
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return Promise.resolve(false);
      const safeHeroId = heroId.replace(/[^A-Z0-9_-]/gi, '').toUpperCase();
      const safeVoiceName = voiceName.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
      if (!safeHeroId || !safeVoiceName) return Promise.resolve(false);
      const voiceNameForPath = safeVoiceName;
      const name = `magic-voice-${safeHeroId}-${safeVoiceName}`;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      return this.playVoiceFile(
          name,
          [
              versionBgmPath(assetUrl(`sfx/magic-voices/${safeHeroId}/${voiceNameForPath}.ogg`)),
              versionBgmPath(assetUrl(`sfx/magic-voices/${safeHeroId}/${voiceNameForPath}.wav`)),
              versionBgmPath(`/sfx/magic-voices/${safeHeroId}/${voiceNameForPath}.ogg`),
              versionBgmPath(`/sfx/magic-voices/${safeHeroId}/${voiceNameForPath}.wav`),
              versionBgmPath(`sfx/magic-voices/${safeHeroId}/${voiceNameForPath}.ogg`),
              versionBgmPath(`sfx/magic-voices/${safeHeroId}/${voiceNameForPath}.wav`),
          ],
          maxDurationMs,
          false,
          generation,
      );
  }

  public playHighSchoolVoice(
      heroId: string | undefined,
      action: 'attack' | 'summon' | 'block' | 'power' | 'damage' | 'item' | 'finish' | 'defeat' = 'attack',
      variantCount = 5,
  ): Promise<boolean> {
      if(this.rpgHeroVoice)return this.playRpgHeroVoice(action==='damage'?'damage':action==='finish'?'finish':action==='defeat'?'defeat':action==='attack'?'attack':'skill');
      const safeAction = action.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
      const voiceName = `${safeAction}-${Math.floor(Math.random() * Math.max(1, variantCount)) + 1}`;
      return this.playHighSchoolVoiceFile(heroId, voiceName, 2600);
  }

  public playHighSchoolVoiceFile(heroId: string | undefined, voiceName: string | undefined, maxDurationMs = 2600) {
      if (!heroId || !voiceName) return Promise.resolve(false);
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return Promise.resolve(false);
      const safeHeroId = heroId.replace(/[^A-Z0-9_-]/gi, '').toUpperCase();
      const safeVoiceName = voiceName.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
      if (!safeHeroId || !safeVoiceName) return Promise.resolve(false);
      const name = `high-school-voice-${safeHeroId}-${safeVoiceName}`;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      return this.playVoiceFile(
          name,
          [
              versionBgmPath(assetUrl(`sfx/high-school-voices/${safeHeroId}/${safeVoiceName}.ogg`)),
              versionBgmPath(assetUrl(`sfx/high-school-voices/${safeHeroId}/${safeVoiceName}.wav`)),
              versionBgmPath(`/sfx/high-school-voices/${safeHeroId}/${safeVoiceName}.ogg`),
              versionBgmPath(`/sfx/high-school-voices/${safeHeroId}/${safeVoiceName}.wav`),
              versionBgmPath(`sfx/high-school-voices/${safeHeroId}/${safeVoiceName}.ogg`),
              versionBgmPath(`sfx/high-school-voices/${safeHeroId}/${safeVoiceName}.wav`),
          ],
          summerEndingVoiceLimitMs('high-school', safeHeroId, safeVoiceName, maxDurationMs),
          false,
          generation,
      );
  }

  public playHumanoidEnemyVoice(
      theme: VisualThemeId | undefined,
      enemyTarget: HumanoidEnemyVoiceTarget | undefined,
      action: HumanoidEnemyVoiceAction,
      maxDurationMs = 2600,
      appearanceMode: CharacterAppearanceMode = 'STANDARD',
  ) {
      const profile = getHumanoidEnemyVoiceProfile(theme, enemyTarget, appearanceMode);
      if (!profile) return Promise.resolve(false);
      return this.playHumanoidEnemyVoiceProfile(profile, action, maxDurationMs);
  }

  /** Play the exact profile selected in the debug audit, without name-based fallback. */
  public playHumanoidEnemyVoiceProfile(
      profile: HumanoidEnemyVoiceProfile,
      action: HumanoidEnemyVoiceAction,
      maxDurationMs = 2600,
  ) {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return Promise.resolve(false);
      const safeAction = action.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
      const voiceRoot = profile.voiceSet === 'vacation' ? 'sfx/enemy-voices-vacation' : 'sfx/enemy-voices';
      const name = `enemy-voice-${profile.voiceSet ?? 'standard'}-${profile.theme}-${profile.id}-${safeAction}`;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      const effectiveMaxDurationMs = getHumanoidEnemyVoiceDurationMs(profile, safeAction, maxDurationMs);
      return this.playVoiceFile(
          name,
          [
              assetUrl(`${voiceRoot}/${profile.theme}/${profile.id}/${safeAction}.ogg`),
              assetUrl(`${voiceRoot}/${profile.theme}/${profile.id}/${safeAction}.wav`),
              `/${voiceRoot}/${profile.theme}/${profile.id}/${safeAction}.ogg`,
              `/${voiceRoot}/${profile.theme}/${profile.id}/${safeAction}.wav`,
              `${voiceRoot}/${profile.theme}/${profile.id}/${safeAction}.ogg`,
              `${voiceRoot}/${profile.theme}/${profile.id}/${safeAction}.wav`,
          ],
          effectiveMaxDurationMs,
          false,
          generation,
      );
  }

  public async playMagicEventVoice(heroId: string | undefined, lineId: string | undefined, delayMs = 0) {
      if (!heroId || !lineId) return false;
      if (delayMs > 0) {
          await new Promise(resolve => window.setTimeout(resolve, delayMs));
      }
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return false;
      const safeHeroId = heroId.replace(/[^A-Z0-9_-]/gi, '').toUpperCase();
      const safeLineId = lineId.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
      if (!safeHeroId || !safeLineId) return false;
      const name = `magic-event-voice-${safeHeroId}-${safeLineId}`;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      return this.playVoiceFile(
          name,
          [
              versionBgmPath(assetUrl(`sfx/magic-event-voices/${safeHeroId}/${safeLineId}.ogg`)),
              versionBgmPath(assetUrl(`sfx/magic-event-voices/${safeHeroId}/${safeLineId}.wav`)),
              versionBgmPath(`/sfx/magic-event-voices/${safeHeroId}/${safeLineId}.ogg`),
              versionBgmPath(`/sfx/magic-event-voices/${safeHeroId}/${safeLineId}.wav`),
              versionBgmPath(`sfx/magic-event-voices/${safeHeroId}/${safeLineId}.ogg`),
              versionBgmPath(`sfx/magic-event-voices/${safeHeroId}/${safeLineId}.wav`),
          ],
          summerEndingVoiceLimitMs('magic', safeHeroId, safeLineId, 12000),
          false,
          generation,
          true,
      );
  }

  public async playMagicEventVoiceSequence(lines: Array<{ heroId?: string; lineId?: string }>, gapMs = 180) {
      this.stopMagicEventVoices();
      const sequenceId = this.magicEventVoiceSequenceId + 1;
      this.magicEventVoiceSequenceId = sequenceId;
      for (const line of lines) {
          if (this.magicEventVoiceSequenceId !== sequenceId) return;
          await this.playMagicEventVoice(line.heroId, line.lineId);
          if (this.magicEventVoiceSequenceId !== sequenceId) return;
          await new Promise(resolve => window.setTimeout(resolve, gapMs));
      }
  }

  private kochoVoicePriority = -1;
  private kochoVoiceSequence = 0;
  private cancelKochoVoiceWait: (() => void) | null = null;
  private pendingKochoReaction: {name: string; action: KochoEnemyVoiceAction; priority: number} | null = null;
  private kochoReactionTimer: number | null = null;

  /** One dry voice at a time; technique calls outrank incidental movement/damage. */
  public playKochoVoice(hero: KochoHeroId, clip: string, priority = 1, mode:TechniqueSpeechMode='normal'): Promise<boolean> {
      this.clearKochoReaction();
      return this.playKochoVoiceClip(hero, clip, kochoVoiceDuration(hero, clip), priority, 'kocho-voices',clip.startsWith('skill-')?techniqueVoiceParts(`kocho/${hero}/${clip}`,mode):undefined);
  }

  public async preloadKochoSuperVoice(hero: KochoHeroId, clip: string): Promise<void> {
      if (!kochoSuperVoice(hero, clip) || !this.canPlayConversationVoice()) return;
      this.init();
      await this.loadVoiceBuffer(`kocho-voice-${hero}-${clip}`, [versionBgmPath(assetUrl(`sfx/kocho-super-voices/${hero}/${clip}.ogg`))]);
  }

  public playKochoSuperVoice(hero: KochoHeroId, clip: string): Promise<boolean> {
      this.clearKochoReaction();
      return this.playKochoVoiceClip(hero, clip, kochoSuperVoice(hero, clip), 3.5, 'kocho-super-voices',techniqueVoiceParts(`kocho/${hero}/${clip}`,'finisher'));
  }

  public playKochoEnemyVoice(name: string, action: KochoEnemyVoiceAction, priority = 2.5): Promise<boolean> {
      const voice = kochoEnemyVoice(name, action);
      if (!voice || !this.canPlayConversationVoice()) return Promise.resolve(false);
      if (priority >= 1) this.clearKochoReaction();
      // Keep only the strongest recent reaction while a hero technique is speaking.
      // A new action, mute or exit clears it; never delay the tactical simulation.
      if (priority < 1 && this.kochoVoicePriority === 3) {
          if (!this.pendingKochoReaction || priority >= this.pendingKochoReaction.priority) this.pendingKochoReaction = {name, action, priority};
          return Promise.resolve(false);
      }
      return this.playKochoVoiceClip(voice.id, action, voice.duration, priority, 'kocho-enemy-voices');
  }

  private async playKochoVoiceClip(hero: string, clip: string, duration: number, priority: number, directory: string, parts?:VoicePart[]): Promise<boolean> {
      if (!duration || !this.canPlayConversationVoice() || (priority < this.kochoVoicePriority || (priority === 1 && this.kochoVoicePriority === 1))) return false;
      this.init();
      if (!this.ctx || !this.sfxGain) return false;
      this.stopKochoVoices();
      const sequence = this.kochoVoiceSequence;
      this.kochoVoicePriority = priority;
      const clips=parts?.length?parts:[{id:`${hero}-${clip}`,path:`sfx/${directory}/${hero}/${clip}.ogg`,duration:duration/1000}];
      const speak=async()=>{let played=false;for(const part of clips){if(sequence!==this.kochoVoiceSequence||!this.canPlayConversationVoice())return false;const name=`kocho-voice-part-${part.id}`,generation=(this.sfxPlaybackGenerations.get(name)??0)+1;this.sfxPlaybackGenerations.set(name,generation);played=await this.playVoiceFile(name,[versionBgmPath(assetUrl(part.path))],Math.ceil(part.duration*1000)+250,false,generation,true);if(!played)return false;}return played;};
      const cancelled = new Promise<boolean>(resolve => { this.cancelKochoVoiceWait = () => resolve(false); });
      // A stalled network/decode must not leave a tactical combo waiting forever.
      const deadline = window.setTimeout(() => {
          if (sequence === this.kochoVoiceSequence) this.stopKochoVoices();
      }, duration + 5000);
      try {
          return await Promise.race([
              speak(),
              cancelled,
          ]);
      } finally {
          window.clearTimeout(deadline);
          if (sequence === this.kochoVoiceSequence) {
              this.kochoVoicePriority = -1;
              this.cancelKochoVoiceWait = null;
              const reaction = this.pendingKochoReaction;
              this.pendingKochoReaction = null;
              if (reaction) this.kochoReactionTimer = window.setTimeout(() => {
                  this.kochoReactionTimer = null;
                  if (sequence === this.kochoVoiceSequence && this.kochoVoicePriority < 0) void this.playKochoEnemyVoice(reaction.name, reaction.action, reaction.priority);
              }, 500);
          }
      }
  }

  private clearKochoReaction() {
      if (this.kochoReactionTimer !== null) window.clearTimeout(this.kochoReactionTimer);
      this.kochoReactionTimer = null;
      this.pendingKochoReaction = null;
  }

  public stopKochoVoices() {
      this.clearKochoReaction();
      this.kochoVoiceSequence++;
      this.kochoVoicePriority = -1;
      this.cancelKochoVoiceWait?.();
      this.cancelKochoVoiceWait = null;
      const names = new Set([...this.sfxPlaybackGenerations.keys(), ...this.activeHtmlSfx.keys(), ...this.activeSfxSources.keys()]);
      for (const name of names) {
          if (!name.startsWith('kocho-voice-')) continue;
          this.sfxPlaybackGenerations.set(name, (this.sfxPlaybackGenerations.get(name) ?? 0) + 1);
          this.stopActiveSfx(name);
      }
  }

  private cancelPaperPlaneVoiceWait: (()=>void)|null=null;

  public playPaperPlaneVoice(id:string,key:string) {
      const clip=paperBridgeVoice(id,key);
      if(!clip||!this.canPlayConversationVoice())return Promise.resolve(false);
      this.stopPaperPlaneVoices();
      const name=`paper-plane-voice-${id}-${key}`;
      const generation=(this.sfxPlaybackGenerations.get(name)??0)+1;
      this.sfxPlaybackGenerations.set(name,generation);
      let cancelWait:()=>void=()=>{};
      const canceled=new Promise<boolean>(resolve=>{cancelWait=()=>resolve(false);this.cancelPaperPlaneVoiceWait=cancelWait;});
      return Promise.race([this.playVoiceFile(name,[versionBgmPath(assetUrl(clip.path))],clip.maxDurationMs,false,generation,true),canceled]).finally(()=>{
          if(this.cancelPaperPlaneVoiceWait===cancelWait)this.cancelPaperPlaneVoiceWait=null;
      });
  }
  public stopPaperPlaneVoices() {
      this.cancelPaperPlaneVoiceWait?.();
      this.cancelPaperPlaneVoiceWait=null;
      const names=new Set([...this.sfxPlaybackGenerations.keys(),...this.activeHtmlSfx.keys(),...this.activeSfxSources.keys()]);
      for(const name of names)if(name.startsWith('paper-plane-voice-')) {
          this.sfxPlaybackGenerations.set(name,(this.sfxPlaybackGenerations.get(name)??0)+1);
          this.stopActiveSfx(name);
      }
  }

  public playCardClubVoice(heroId:string,event:CardClubVoiceEvent) {
      const clip=cardClubVoice(heroId,event);
      if(!clip||!this.canPlayConversationVoice())return Promise.resolve(false);
      this.stopCardClubVoices(); this.stopPaperPlaneVoices();
      const name=`card-club-voice-${heroId}-${event}`;
      const generation=(this.sfxPlaybackGenerations.get(name)??0)+1;
      this.sfxPlaybackGenerations.set(name,generation);
      return this.playVoiceFile(name,[versionBgmPath(assetUrl(clip.path))],clip.maxDurationMs,false,generation,true);
  }

  public playCardClubScoreVoice(heroId:string) {
      const clip=cardClubScoreVoice(heroId);
      if(!clip||!this.canPlayConversationVoice())return Promise.resolve(false);
      this.stopCardClubVoices();
      const name=`card-club-voice-${heroId}-score-${clip.voice}`;
      const generation=(this.sfxPlaybackGenerations.get(name)??0)+1;
      this.sfxPlaybackGenerations.set(name,generation);
      return this.playVoiceFile(name,[versionBgmPath(assetUrl(clip.path))],clip.maxDurationMs,false,generation,true);
  }

  public stopCardClubVoices() {
      const names=new Set([...this.sfxPlaybackGenerations.keys(),...this.activeHtmlSfx.keys(),...this.activeSfxSources.keys()]);
      for(const name of names)if(name.startsWith('card-club-voice-')) {
          this.sfxPlaybackGenerations.set(name,(this.sfxPlaybackGenerations.get(name)??0)+1);
          for(const audio of [...(this.activeHtmlSfx.get(name)||[])]){
              const ended=audio.onended;
              audio.onended=null;
              audio.pause();
              audio.currentTime=0;
              ended?.call(audio,new Event('ended'));
          }
          this.stopActiveSfx(name);
      }
  }

  public playMiniRushCue(cue: MiniRushCue) {
      const generation = this.miniRushGeneration;
      const bus = isRushJingle(cue) ? MINI_RUSH_JINGLE : MINI_RUSH_FOLEY;
      this.runSfxWhenReady(() => {
          if (!this.ctx || generation !== this.miniRushGeneration) return;
          const key = `mini-rush-cue/${cue}`;
          const buffer = this.sfxBuffers[key] ??= renderMiniRushCue(this.ctx, cue);
          this.startSfxSource(bus, buffer, buffer.duration * 1000, false);
      }, 175);
  }

  public prepareMiniRushVoices(paths: readonly string[]) {
      if (!this.canPlayConversationVoice()) return;
      this.init();
      for (const path of paths) {
          const url = versionBgmPath(assetUrl(path));
          void this.loadVoiceBuffer(url, [url]);
      }
  }

  /** Reuse the existing games' Foley on Mini Rush's short-lived playback bus. */
  public prepareMiniRushFoley(paths: readonly string[]) {
      const names = [...new Set(paths.filter(path => /^sfx\/.+\.mp3$/.test(path)).map(path => path.slice(4, -4)))];
      void this.preloadSfx(names).catch(() => undefined);
  }

  public playMiniRushFoley(path: string, duration: number, fallback: MiniRushCue = 'tap') {
      if (!this.canPlaySfx()) return;
      if (!/^sfx\/.+\.mp3$/.test(path)) { this.playMiniRushCue(fallback); return; }
      this.init();
      const name = path.slice(4, -4), scene = this.miniRushGeneration;
      const generation = (this.sfxPlaybackGenerations.get(MINI_RUSH_FOLEY) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(MINI_RUSH_FOLEY, generation);
      const canPlay = () => scene === this.miniRushGeneration && this.canPlaySfx()
          && this.sfxPlaybackGenerations.get(MINI_RUSH_FOLEY) === generation;
      const cached = this.sfxBuffers[name];
      if (cached && this.ctx?.state === 'running' && !this.foregroundRecoveryPromise
          && this.startSfxSource(MINI_RUSH_FOLEY, cached, duration, false)) return;
      // HTMLAudio can still start during an iOS AudioContext interruption. A
      // late download cannot leak into a later round, pause or another game.
      void this.playHtmlSfx(MINI_RUSH_FOLEY, this.getSfxPlaybackPaths(name), duration, false, generation, performance.now() + 220)
          .then(played => { if (!played && canPlay()) this.playMiniRushCue(fallback); })
          .catch(() => { if (canPlay()) this.playMiniRushCue(fallback); });
      void this.loadSfxBuffer(name).catch(() => null);
  }

  public playMahjongDeclarationVoice(hero: string, action: string, signal: AbortSignal): Promise<boolean> | undefined {
      const key = `${hero}/${action}`;
      if (!RECORDED_MAHJONG_DECLARATIONS.has(key) || signal.aborted || !this.canPlayConversationVoice()) return;
      return this.playRecordedMahjongDeclaration(key, signal);
  }

  private async playRecordedMahjongDeclaration(key: string, signal: AbortSignal): Promise<boolean> {
      if (signal.aborted) return false;
      this.stopMahjongDeclarationVoice();
      const generation = this.sfxPlaybackGenerations.get(MAHJONG_DECLARATION_VOICE)!;
      const startMs = 450;
      // The release validator caps OGGs at 1.60s. Allow a short playback margin
      // but don't reopen the declaration through synthesized fallback on cutoff.
      const clipMs = 1660;
      const stopIfCurrent = () => {
          if (this.sfxPlaybackGenerations.get(MAHJONG_DECLARATION_VOICE) === generation) this.stopMahjongDeclarationVoice();
      };
      let watchdog = 0;
      let cancel = () => {};
      const cancelledOrCapped = new Promise<boolean>(resolve => {
          cancel = () => { stopIfCurrent(); resolve(false); };
          signal.addEventListener('abort', cancel, { once: true });
          if (signal.aborted) { cancel(); return; }
          // pause()/src removal does not dispatch a natural ended event. The
          // watchdog releases the await without replaying a possibly audible cue.
          watchdog = window.setTimeout(() => { stopIfCurrent(); resolve(true); }, startMs + clipMs + 100);
      });
      try {
          if (signal.aborted) return false;
          return await Promise.race([cancelledOrCapped, this.playHtmlSfx(MAHJONG_DECLARATION_VOICE,
              [versionBgmPath(assetUrl(`sfx/mahjong/${key}.ogg`))],
              clipMs, false, generation, performance.now() + startMs, 1, () => !signal.aborted, startMs)]);
      } finally {
          window.clearTimeout(watchdog);
          signal.removeEventListener('abort', cancel);
      }
  }

  private stopMahjongDeclarationVoice() {
      const generation = (this.sfxPlaybackGenerations.get(MAHJONG_DECLARATION_VOICE) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(MAHJONG_DECLARATION_VOICE, generation);
      this.stopActiveSfx(MAHJONG_DECLARATION_VOICE);
  }

  public playMiniRushVoice(path: string, duration: number) {
      if (!this.canPlayConversationVoice()) return;
      this.stopMiniRushVoice();
      const generation = this.sfxPlaybackGenerations.get(MINI_RUSH_VOICE)!;
      const url = versionBgmPath(assetUrl(path));
      const buffer = this.voiceBuffers[url];
      if (buffer && this.startSfxSource(MINI_RUSH_VOICE, buffer, duration + 120, false, this.voiceVolume, true)) return;
      void this.playVoiceFile(MINI_RUSH_VOICE, [url], duration + 120, false, generation, false, performance.now() + 220);
  }

  public stopMiniRushVoice() {
      const generation = (this.sfxPlaybackGenerations.get(MINI_RUSH_VOICE) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(MINI_RUSH_VOICE, generation);
      this.stopActiveSfx(MINI_RUSH_VOICE);
  }

  public stopMiniRushAudio() {
      this.miniRushGeneration++;
      this.sfxPlaybackGenerations.set(MINI_RUSH_FOLEY, (this.sfxPlaybackGenerations.get(MINI_RUSH_FOLEY) ?? 0) + 1);
      this.stopMiniRushVoice();
      this.stopActiveSfx(MINI_RUSH_FOLEY);
      this.stopActiveSfx(MINI_RUSH_JINGLE);
  }

  public playHomeDashVoice(heroId: string, event: 'jump' | 'dash' | 'flight' | 'damage' | 'upgrade' | 'defeat') {
      if (!/^(?:high-school|magic)-[a-z]+$/.test(heroId) || !this.canPlayConversationVoice()) return Promise.resolve(false);
      this.init();
      if (!this.ctx || !this.sfxGain) return Promise.resolve(false);
      this.stopHomeDashVoices();
      const name = `home-dash-voice-${heroId}-${event}`;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      return this.playVoiceFile(name, [versionBgmPath(assetUrl(`sfx/go-home-dash/${heroId}/${event}.ogg`))], 8000, false, generation);
  }

  public stopHomeDashVoices() {
      const names = new Set([...this.sfxPlaybackGenerations.keys(), ...this.activeHtmlSfx.keys(), ...this.activeSfxSources.keys()]);
      for (const name of names) {
          if (!name.startsWith('home-dash-voice-')) continue;
          this.sfxPlaybackGenerations.set(name, (this.sfxPlaybackGenerations.get(name) ?? 0) + 1);
          this.stopActiveSfx(name);
      }
  }

  public playPokerRivalVoice(rivalId: string, event: 'spawn' | 'damage' | 'win' | 'defeat') {
      if (!/^(?:endless_)?rival_[a-z0-9_]+$/.test(rivalId)) return Promise.resolve(false);
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return Promise.resolve(false);
      this.stopPokerRivalVoices();
      const name = `poker-rival-voice-${rivalId}-${event}`;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      return this.playVoiceFile(name, [versionBgmPath(assetUrl(`sfx/poker-rivals/${rivalId}/${event}.ogg`))], 8000, false, generation);
  }

  public stopPokerRivalVoices() {
      const names = new Set([...this.sfxPlaybackGenerations.keys(), ...this.activeHtmlSfx.keys(), ...this.activeSfxSources.keys()]);
      for (const name of names) {
          if (!name.startsWith('poker-rival-voice-')) continue;
          this.sfxPlaybackGenerations.set(name, (this.sfxPlaybackGenerations.get(name) ?? 0) + 1);
          this.stopActiveSfx(name);
      }
  }

  // School Clash owns a separate dry voice lane, independent of music and impact sounds.
  private clashVoiceLane: {name:string; priority:number; timer:ReturnType<typeof setTimeout>} | null = null;
  public stopSchoolClashVoice() {
      const lane=this.clashVoiceLane;
      if(!lane)return;
      this.clashVoiceLane=null;
      clearTimeout(lane.timer);
      this.sfxPlaybackGenerations.set(lane.name,(this.sfxPlaybackGenerations.get(lane.name)??0)+1);
      this.stopActiveSfx(lane.name);
  }
  public preloadSchoolClashVoices(paths:readonly string[]) {
      if(!this.canPlayConversationVoice())return;
      this.init();
      for(const path of paths){
          if(!/^(?:sfx\/school-clash-voices\/(?:warrior|assassin|mage|dodgeball|caretaker|bard)\/(?:ready|jump|super|assist|win)|sfx\/high-school-voices\/(?:WARRIOR|ASSASSIN|MAGE|DODGEBALL|CARETAKER|BARD)\/(?:attack|block|damage|defeat)-[1-5]|sfx\/school-clash-pair-stories\/(?:warrior|assassin|mage|dodgeball|caretaker|bard)-(?:warrior|assassin|mage|dodgeball|caretaker|bard)-(?:opening|ending)-[12]|sfx\/school-clash-pair-assists\/(?:warrior|assassin|mage|dodgeball|caretaker|bard)-(?:warrior|assassin|mage|dodgeball|caretaker|bard)-[ab])\.ogg$/.test(path))continue;
          const url=versionBgmPath(assetUrl(path));
          void this.loadVoiceBuffer('high-school-voice-clash-'+path,[url]);
      }
  }
  public async playSchoolClashVoice(path:string,priority:number):Promise<boolean> {
      if(!/^(?:sfx\/school-clash-voices\/(?:warrior|assassin|mage|dodgeball|caretaker|bard)\/(?:ready|jump|super|assist|win)|sfx\/high-school-voices\/(?:WARRIOR|ASSASSIN|MAGE|DODGEBALL|CARETAKER|BARD)\/(?:attack|block|damage|defeat)-[1-5]|sfx\/school-clash-pair-stories\/(?:warrior|assassin|mage|dodgeball|caretaker|bard)-(?:warrior|assassin|mage|dodgeball|caretaker|bard)-(?:opening|ending)-[12]|sfx\/school-clash-pair-assists\/(?:warrior|assassin|mage|dodgeball|caretaker|bard)-(?:warrior|assassin|mage|dodgeball|caretaker|bard)-[ab])\.ogg$/.test(path)||!this.canPlayConversationVoice())return false;
      if(this.clashVoiceLane&&priority<=this.clashVoiceLane.priority)return false;
      this.stopSchoolClashVoice();
      const name='high-school-voice-clash-'+path;
      const generation=(this.sfxPlaybackGenerations.get(name)??0)+1;
      this.sfxPlaybackGenerations.set(name,generation);
      const max=path.includes('school-clash-pair-stories')?12000:path.includes('school-clash-pair-assists')?5200:path.includes('school-clash-voices')?4300:2800;
      const lane={name,priority,timer:setTimeout(()=>{if(this.clashVoiceLane===lane)this.stopSchoolClashVoice();},max+450)};
      this.clashVoiceLane=lane;
      return this.playVoiceFile(name,[versionBgmPath(assetUrl(path))],max,false,generation,true,performance.now()+(priority>=3?1000:480)).then(played=>{
          if(this.clashVoiceLane===lane)this.stopSchoolClashVoice();
          return played;
      }).catch(()=>{if(this.clashVoiceLane===lane)this.stopSchoolClashVoice();return false;});
  }

  /** Stop both playing and still-loading school hero lines when leaving a mini-game. */
  public stopSchoolHeroVoices() {
      const names = new Set([...this.sfxPlaybackGenerations.keys(), ...this.activeHtmlSfx.keys(), ...this.activeSfxSources.keys()]);
      for (const name of names) {
          if (!name.startsWith('high-school-voice-') && !name.startsWith('magic-voice-')) continue;
          this.sfxPlaybackGenerations.set(name, (this.sfxPlaybackGenerations.get(name) ?? 0) + 1);
          this.stopActiveSfx(name);
      }
  }

  public stopMagicBattleVoices() {
      for (const name of Array.from(new Set([
          ...this.activeHtmlSfx.keys(),
          ...this.activeSfxSources.keys(),
      ]))) {
          if (name.startsWith('magic-voice-')) {
              this.stopActiveSfx(name);
          }
      }
  }

  public stopMagicEventVoices() {
      this.magicEventVoiceSequenceId += 1;
      for (const name of Array.from(new Set([
          ...this.activeHtmlSfx.keys(),
          ...this.activeSfxSources.keys(),
      ]))) {
          if (name.startsWith('magic-event-voice-')) {
              this.stopActiveSfx(name);
          }
      }
  }

  public stopHighSchoolVoices() {
      for (const name of Array.from(new Set([
          ...this.activeHtmlSfx.keys(),
          ...this.activeSfxSources.keys(),
      ]))) {
          if (name.startsWith('high-school-voice-')) {
              this.stopActiveSfx(name);
          }
      }
  }

  public playProtagonistVoiceAudition(
      theme: 'high-school' | 'magic',
      heroId: string | undefined,
      candidateFile: string | undefined,
      maxDurationMs = 8000,
  ) {
      if (!heroId || !candidateFile) return Promise.resolve(false);
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return Promise.resolve(false);
      const safeTheme = theme === 'magic' ? 'magic' : 'high-school';
      const safeHeroId = heroId.replace(/[^A-Z0-9_-]/gi, '').toUpperCase();
      const safeCandidateFile = candidateFile.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
      if (!safeHeroId || !safeCandidateFile) return Promise.resolve(false);
      this.stopProtagonistVoiceAuditions();
      const name = `protagonist-audition-${safeTheme}-${safeHeroId}-${safeCandidateFile}`;
      const generation = (this.sfxPlaybackGenerations.get(name) ?? 0) + 1;
      this.sfxPlaybackGenerations.set(name, generation);
      return this.playVoiceFile(
          name,
          [
              versionBgmPath(assetUrl(`sfx/protagonist-voice-audition/${safeTheme}/${safeHeroId}/${safeCandidateFile}.ogg`)),
              versionBgmPath(assetUrl(`sfx/protagonist-voice-audition/${safeTheme}/${safeHeroId}/${safeCandidateFile}.wav`)),
              versionBgmPath(`/sfx/protagonist-voice-audition/${safeTheme}/${safeHeroId}/${safeCandidateFile}.ogg`),
              versionBgmPath(`/sfx/protagonist-voice-audition/${safeTheme}/${safeHeroId}/${safeCandidateFile}.wav`),
              versionBgmPath(`sfx/protagonist-voice-audition/${safeTheme}/${safeHeroId}/${safeCandidateFile}.ogg`),
              versionBgmPath(`sfx/protagonist-voice-audition/${safeTheme}/${safeHeroId}/${safeCandidateFile}.wav`),
          ],
          maxDurationMs,
          false,
          generation,
      );
  }

  public stopProtagonistVoiceAuditions() {
      for (const name of Array.from(new Set([
          ...this.activeHtmlSfx.keys(),
          ...this.activeSfxSources.keys(),
      ]))) {
          if (name.startsWith('protagonist-audition-')) {
              this.stopActiveSfx(name);
          }
      }
  }

  private playSynthSound(effect: CommonSoundEffect, volume = 1) {
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      const t = this.ctx.currentTime;
      switch(effect) {
          case 'select':
              this.playOsc(1100, t, 0.05, 'triangle', 0.2 * volume, this.sfxGain);
              break;
          case 'attack':
          case 'finisher_slash':
              this.playAttackSynth(t);
              break;
          case 'block':
              this.playOsc(600, t, 0.1, 'square', 0.2, this.sfxGain);
              this.playOsc(850, t, 0.08, 'square', 0.2, this.sfxGain);
              break;
          case 'win': {
              const fanfare = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
              fanfare.forEach((freq, index) => {
                  this.playOsc(freq, t + index * 0.08, 0.4, 'square', 0.2, this.sfxGain!);
              });
              break;
          }
          case 'lose': {
              const loseOsc = this.ctx.createOscillator();
              loseOsc.type = 'sawtooth';
              loseOsc.frequency.setValueAtTime(300, t);
              loseOsc.frequency.linearRampToValueAtTime(50, t + 1.0);
              const loseGain = this.ctx.createGain();
              loseGain.gain.setValueAtTime(0.4, t);
              loseGain.gain.linearRampToValueAtTime(0, t + 1.0);
              loseOsc.connect(loseGain);
              loseGain.connect(this.sfxGain);
              loseOsc.start(t);
              loseOsc.stop(t + 1.0);
              break;
          }
          case 'correct':
              this.playOsc(880, t, 0.1, 'sine', 0.3, this.sfxGain);
              this.playOsc(1108, t + 0.05, 0.1, 'sine', 0.3, this.sfxGain);
              this.playOsc(1318, t + 0.1, 0.4, 'sine', 0.3, this.sfxGain);
              break;
          case 'wrong': {
              const wrongOsc = this.ctx.createOscillator();
              wrongOsc.type = 'sawtooth';
              wrongOsc.frequency.setValueAtTime(150, t);
              wrongOsc.frequency.linearRampToValueAtTime(100, t + 0.3);
              const wrongGain = this.ctx.createGain();
              wrongGain.gain.setValueAtTime(0.5, t);
              wrongGain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
              wrongOsc.connect(wrongGain);
              wrongGain.connect(this.sfxGain);
              wrongOsc.start(t);
              wrongOsc.stop(t + 0.3);
              break;
          }
          case 'buff':
              this.playOsc(400, t, 0.1, 'sine', 0.3 * volume, this.sfxGain);
              this.playOsc(600, t + 0.1, 0.1, 'sine', 0.3 * volume, this.sfxGain);
              this.playOsc(1000, t + 0.2, 0.3, 'sine', 0.2 * volume, this.sfxGain);
              break;
          case 'debuff':
              this.playOsc(500, t, 0.1, 'sawtooth', 0.3, this.sfxGain);
              this.playOsc(400, t + 0.1, 0.1, 'sawtooth', 0.3, this.sfxGain);
              this.playOsc(300, t + 0.2, 0.3, 'sawtooth', 0.2, this.sfxGain);
              break;
          case 'damage':
              this.playOsc(150, t, 0.1, 'square', 0.3, this.sfxGain);
              this.playOsc(100, t, 0.15, 'sawtooth', 0.3, this.sfxGain);
              this.playNoise(t, 0.1, 0.5, 'kick');
              break;
          case 'explosion':
          case 'finisher_explosion':
              this.playExplosionSynth(t);
              break;
          case 'jump':
              this.playOsc(360, t, 0.08, 'triangle', 0.22, this.sfxGain);
              this.playOsc(640, t + 0.04, 0.12, 'sine', 0.18, this.sfxGain);
              break;
      }
  }

  private canPlaySfx() {
      return !this.isMuted && this.sfxVolume > 0 && this.isPlaybackActive();
  }

  /** All synthesized mini-game cues share the same foreground recovery barrier. */
  private runSfxWhenReady(play: () => void, maxDelayMs = 1000) {
      if (!this.canPlaySfx()) return;
      const requestedAt = performance.now(), lifecycle = this.appLifecycleGeneration;
      const canPlay = () => this.canPlaySfx() && lifecycle === this.appLifecycleGeneration
          && performance.now() - requestedAt < maxDelayMs;
      const start = () => {
          if (!canPlay()) return;
          this.init();
          if (this.ctx?.state === 'running') { play(); return; }
          void this.resumeAudioContext().then(ready => { if (ready && canPlay()) play(); });
      };
      if (this.foregroundRecoveryPromise) void this.foregroundRecoveryPromise.then(start);
      else start();
  }

  public preloadTraditionalSounds() {
      return this.preloadSfx(tableMaterialNames());
  }

  public playTraditionalSound(kind: TableMaterial, strength = 1) {
      if (!this.canPlaySfx() || !Number.isFinite(strength) || strength <= 0) return;
      const take = nextMaterialTake(this.traditionalSoundTake[kind]);
      this.traditionalSoundTake[kind] = take;
      const name = `traditional-table/${kind}-${take}`;
      const scene = this.traditionalSoundGeneration;
      const volume = TABLE_MATERIAL_GAIN[kind] * (.35 + .65 * Math.min(1, strength));
      this.playSfxMp3(name, () => {
          const ctx = this.ctx;
          if (ctx) this.startSfxSource(name, materialFallback(ctx, kind), 350, true, volume);
      }, {maxDurationMs: 420, overlap: true, volume, maxDelayMs: 220,
          stillActive: () => scene === this.traditionalSoundGeneration});
  }

  public stopTraditionalSounds() {
      this.traditionalSoundGeneration++;
      const names = new Set([...this.activeSfxSources.keys(), ...this.activeHtmlSfx.keys()]);
      for (const name of names) if (name.startsWith('traditional-table/')) this.stopActiveSfx(name);
  }

  /** Short original Island Foley, using the normal SFX volume and mute. */
  public playIslandAction(cue: IslandActionCue) {
      this.runSfxWhenReady(() => {
          const ctx=this.ctx,bus=this.sfxGain;
          if(!ctx||!bus)return;
          const t=ctx.currentTime;
          const tone=(hz:number,offset:number,length:number,shape:OscillatorType='sine',gain=.13)=>
              this.playOsc(hz,t+offset,length,shape,gain,bus);
          const foley=(offset:number,length:number,gain:number,shape:'kick'|'snare'|'hat'= 'hat')=>
              this.playNoise(t+offset,length,gain,shape,bus);
          switch(cue){
              case 'wood': tone(152,0,.09,'triangle');tone(220,.046,.07,'triangle',.08);break;
              case 'stone': tone(480,0,.12,'triangle');tone(1010,.025,.065,'sine',.07);break;
              case 'pick': foley(0,.055,.065);tone(540,.04,.075);tone(725,.095,.10,'sine',.09);break;
              case 'dig': foley(0,.105,.12,'snare');tone(170,0,.095,'triangle',.09);tone(660,.10,.11);break;
              case 'net': foley(0,.082,.105);tone(590,.065,.085);tone(835,.123,.10);break;
              case 'cast': foley(0,.095,.08);tone(340,.07,.105);tone(210,.13,.095,'sine',.08);break;
              case 'bite': tone(510,0,.07);tone(295,.048,.095);break;
              case 'fish': foley(0,.095,.10);tone(465,.025,.10);tone(622,.095,.11);tone(784,.16,.12);break;
              case 'dive': foley(0,.105,.09,'snare');tone(290,.02,.12);tone(190,.084,.13);break;
              case 'sea': tone(315,0,.11);tone(530,.064,.105);tone(710,.14,.12,'sine',.10);break;
              case 'sow': foley(0,.04,.07);tone(305,.025,.08,'triangle',.10);break;
              case 'water': foley(0,.135,.09);tone(540,.028,.058,'sine',.07);tone(408,.092,.08,'sine',.08);break;
              case 'harvest': foley(0,.075,.075);tone(523,.03,.095);tone(659,.085,.095);tone(784,.15,.14);break;
          }
      }, cue==='bite'?220:450);
  }

  /** Original paper foley for the card anthology, on the common SFX/mute bus. */
  public playCardClubSound(kind: 'shuffle' | 'deal' | 'play' | 'flip' | 'draw' | 'collect' | 'select') {
      if (this.isMuted || this.sfxVolume <= 0 || !this.appIsActive || document.hidden) return;
      this.init();
      this.runSfxWhenReady(() => {
          const ctx=this.ctx,bus=this.sfxGain,noise=this.noiseBuffer;
          if (!ctx || !bus || !noise) return;
          const bursts=kind==='shuffle'?7:kind==='collect'?3:kind==='deal'?3:1;
          const start=ctx.currentTime+(kind==='collect'?.08:0);
          for(let i=0;i<bursts;i++){
              const at=start+i*(kind==='shuffle'?.045:.035);
              const duration=kind==='flip'?.12:kind==='select'?.035:.075;
              const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
              source.buffer=noise;source.playbackRate.value=.85+(i%3)*.12;
              filter.type='bandpass';filter.Q.value=.7;filter.frequency.setValueAtTime(kind==='play'?850:kind==='collect'?1100:kind==='select'?2200:2600,at);
              filter.frequency.exponentialRampToValueAtTime(kind==='flip'?650:1400,at+duration);
              gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(kind==='select'?.07:kind==='shuffle'?.17:.24,at+.004);gain.gain.exponentialRampToValueAtTime(.001,at+duration);
              source.connect(filter);filter.connect(gain);gain.connect(bus);
              source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
              source.start(at);source.stop(at+duration+.01);
          }
          if(kind==='play'||kind==='collect')this.playOsc(kind==='play'?145:210,start,.065,'sine',.09,bus);
      });
  }

  public playSound(effect: CommonSoundEffect) {
      this.init();
      if (!this.canPlaySfx()) return;
      if (IS_IOS_BUILD && (effect === 'correct' || effect === 'wrong')) {
          const recovery = this.foregroundRecoveryPromise;
          if (recovery) {
              void recovery.then(() => this.playIosAnswerSfx(effect));
          } else {
              this.playIosAnswerSfx(effect);
          }
          return;
      }
      this.runSfxWhenReady(() => this.playSynthSound(effect));
  }

  public playDungeonFullnessRecovery(cue: 'buff' | 'select' = 'buff') {
      this.init();
      if (!this.canPlaySfx()) return;
      this.runSfxWhenReady(() => this.playSynthSound(cue, 0.65));
  }

  public playShogiGimmickSound(family: string, tier: number = 1) {
      this.init();
      if (this.isMuted) return;

      const normalizedFamily = String(family || '').trim().toUpperCase();
      const profile = SHOGI_GIMMICK_SOUND_PROFILES[normalizedFamily];
      if (!profile) {
          this.playSound('select');
          return;
      }

      const rawTier = Number.isFinite(tier) ? Math.floor(tier) : 1;
      const resolvedTier = Math.max(1, Math.min(4, rawTier));
      if (!this.ctx || !this.sfxGain) return;

      this.runSfxWhenReady(() => {
          const t = this.ctx!.currentTime;
          const noteCount = resolvedTier + 1;
          this.playSound(profile.baseSound);
          profile.notes.slice(0, noteCount).forEach((freq, index) => {
              this.playOsc(
                  freq,
                  t + index * profile.spacing,
                  profile.duration,
                  profile.wave,
                  profile.volume,
                  this.sfxGain!,
              );
          });

          if (resolvedTier >= 2) {
              this.playOsc(
                  Math.max(48, profile.notes[0] / 2),
                  t,
                  profile.duration + 0.12,
                  'triangle',
                  0.11,
                  this.sfxGain,
              );
          }
          if (resolvedTier >= 3) {
              this.playOsc(
                  Math.min(3200, profile.notes[2] * 2),
                  t + profile.spacing * 1.5,
                  profile.duration + 0.06,
                  'sine',
                  0.08,
                  this.sfxGain,
              );
          }
          if (resolvedTier >= 4) {
              const motifEnd = t + profile.spacing * 4;
              this.playOsc(
                  Math.max(36, profile.notes[0] / 4),
                  t,
                  profile.duration + 0.24,
                  'sawtooth',
                  0.08,
                  this.sfxGain,
              );
              this.playOsc(
                  Math.min(3600, profile.notes[4] * 1.5),
                  motifEnd,
                  profile.duration + 0.08,
                  'sine',
                  0.065,
                  this.sfxGain,
              );
          }
      });
  }

  public playBattleSound(effect: CommonSoundEffect) {
      this.init();
      if (!this.ctx || !this.sfxGain || this.isMuted) return;
      const fileByEffect: Record<CommonSoundEffect, { name: string; maxDurationMs: number; overlap?: boolean }> = {
          select: { name: 'attack-effects/flash', maxDurationMs: 420 },
          attack: { name: 'attack-effects/impact', maxDurationMs: 720, overlap: true },
          block: { name: 'status-effects/block', maxDurationMs: 900 },
          win: { name: 'attack-effects/graduation', maxDurationMs: 1500 },
          lose: { name: 'status-effects/weak', maxDurationMs: 1300 },
          correct: { name: 'status-effects/buff', maxDurationMs: 1100 },
          wrong: { name: 'status-effects/debuff', maxDurationMs: 1100 },
          buff: { name: 'status-effects/buff', maxDurationMs: 1100 },
          debuff: { name: 'status-effects/debuff', maxDurationMs: 1100 },
          damage: { name: 'attack-effects/impact', maxDurationMs: 800, overlap: true },
          explosion: { name: 'attack-effects/explosion', maxDurationMs: 1500, overlap: true },
          finisher_slash: { name: 'finisher-slash', maxDurationMs: 900, overlap: true },
          finisher_explosion: { name: 'finisher-explosion', maxDurationMs: 1500, overlap: true },
          jump: { name: 'jump', maxDurationMs: 900, overlap: true },
      };
      const file = fileByEffect[effect];
      this.playSfxMp3(file.name, () => this.playSynthSound(effect), {
          maxDurationMs: file.maxDurationMs,
          overlap: file.overlap,
      });
  }
}

export const audioService = new AudioService();
