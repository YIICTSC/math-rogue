import type {CreativeScenarioV1} from './creativeScenario';
import type {LocalEarthDraft} from './earthWorld/localWorld';
import {preserveKhufuSavedY} from './earthWorld/atlasHeritage';
import CreatureJournal from './lifestyle/CreatureJournal';
import {createPortal} from 'react-dom';
import {canReceiveLabSubmissions,type CodeLabReport} from './codeLab/authority';
import {codeLabKey} from './codeLab/program';
import {canUseCodeLab} from './codeLab/worldApi';
import {WorldLabChat} from './codeLab/WorldLabChat';
import CourseHud from './codeLab/CourseHud';
import {courseGame,isCourseOpening,openingCourseMarkers} from './codeLab/sharedCourse';
import { useMachineNotes } from './useMachineNotes';
import MenuSelection from './MenuSelection';
import { multiTouchAction } from '../utils/multiTouchAction';
import {useSessionResultExit} from '../services/useSessionResultExit';
import {homeMusic} from './homeTracks';
import {currentVoxelRoom} from './voxelRooms';
import BuildingGoalsPanel from './BuildingGoalsPanel';
import {residentAppearance} from './town/wardrobe';
import {findLandscapeRoute} from './voxel';
import { traveling } from './transport';
import RoadVehicleDock from './earthWorld/RoadVehicleDock';
import RoadPedals from './earthWorld/RoadPedals';
import {RoadPedalInput,type RoadPedal} from './earthWorld/roadPedalInput';
import type { RpgStartIntent } from './creative';
import { cavernSiteReachable, currentCavern } from './subsurface';
import { realmBattleReach, realmName, realmView, resolveWorldSite } from './realms';
import {legacyRegion,landscapeEnvironment,LANDSCAPE_BIOME_NAMES,LANDMARKS} from './worldLandscape';
import InviteJoin from '../mini-games/shared/InviteJoin';
import {initialTransport,shareRoomCode} from '../services/onlineTransport';
import type {OnlineTransport} from '../services/onlineTransport';
import TransportPicker from '../mini-games/shared/TransportPicker';
import VoxelRoomPanel from './VoxelRoomPanel';
import CampaignEnding from './CampaignEnding';
import ResidentScene from './town/ResidentScene';
import {nearbyResidents,residentNear,residentPosition} from './town/worldResidents';
import FarmQuickActions from './farm/QuickActions';
import {useCodeLabMusic,useRpgMusic,type RpgMusicScene} from './music';
import FarmPanel from './farm/Panel';
import { farmTillCost } from './farm/model';
import RpgSettings from './RpgSettings';
import {useRpgPreferences,updateRpgPreferences} from './preferences';
import CityPanel from './city/Panel';
import {residentsOf} from './town/residents';
import {trans} from '../utils/textUtils';
import TownPanel from './town/Panel';
import {calendar,nearbyFlowers,residentActionEnergyCost} from './town/model';
import {copy,SEASONS,RESIDENTS} from './town/catalog';
import {FlowerSprite} from './town/Sprites';
import {assetUrl} from '../utils/assetPaths';
import {makeWorldSave,writeWorldSave,restoreWorldSave,canSaveWorld,createAtlasProjectSave,createEarthWorldSave,readAtlasProjectSource,type RpgWorldSave} from './worldSave';
import type {EarthDraft} from './earthWorld/atlas';
import useConversationVoice from './useConversationVoice';
import { defaultHeroVoice, loadConversationVoice, saveConversationVoice } from './conversationVoice';
import HeroBuilder from './HeroBuilder';
import SocialPanel,{loadMemory} from './SocialPanel';
import {loadHeroDraft,saveHero,type CustomHero} from './customHero';
import {socialLineText,type SocialMemory} from './social';
import './social.css';
import useFishingAudio from './useFishingAudio';
import {FishingFrame} from './FishSprite';
import FishingCatch from './FishingCatch';
import {useFurnitureRankings} from '../mini-games/shared/useMiniGameRankings';
import {recordMiniGameScore} from '../services/miniGameRankingRecords';
import useFishingCollection from './useFishingCollection';
import {energyOf,GATHER_ENERGY_MAX} from './energy';
import GatherMiniModal from './GatherMiniModal';
import LifeSprite from './LifeSprite';
import {nearbyResources} from './nearbyResources';
import {audioService} from '../services/audioService';
import {useCompactRpgLayout} from './mobileLayout';
import TouchPad from './TouchPad';
import FlightVerticalButton from './FlightVerticalButton';
import {ForwardFlightTap,FLIGHT_VERTICAL_REPEAT_MS,rpgMoveKey} from './flightInput';
import {ROAD_VEHICLE_INPUT_MS,roadVehicleSpeedDisplay} from './earthWorld/roadVehicle';
import HomeRoom from './HomeRoom';
import LifePanel from './LifePanel';
import { gatherCost, natureAt, resourceReady } from './life';
import { StoryDialog, StoryJournal } from "./StoryPanel";
import RoamingNpcDialog from './RoamingNpcDialog';
import { biomeAt } from "./biomes";
import '../mini-games/shared/lobby.css';
import HostSpectator, { useSpectatorTarget } from '../mini-games/shared/HostSpectator';
import { findWalkingRoute } from "./walking";
import ActivitiesPanel from "./ActivitiesPanel";
import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Compass,
  Users,
  Map,
  Crown,
  Copy,
  Check,
  Heart,
  Clock,
  BookOpen,
  Sparkles,
  MoreHorizontal,
  Axe,
  Sprout,
  Zap,
  X,
} from "lucide-react";
import type { LanguageMode, Player } from "../types";
import type { GameMode } from "../types";
import TranslatedUiTree from "../components/TranslatedUiTree";
import WaitingHomeDash from "../mini-games/shared/WaitingHomeDash";
import WorldCanvas from "./WorldView";
import {relativeMove} from "./worldViewMath";
import {useGameplayGamepad, PAD} from '../hooks/useGameplayGamepad';
import GameplayGamepadHint from '../components/GameplayGamepadHint';
import {
  distance,
  HEIGHT,
  WIDTH,
  siteUnavailable,
  type Action,
  type World,
  type Adventurer,
  type Site,
  type BonusRankingKind,
} from "./engine";
import { getRpgSiteDisplayName } from "./enemyNames";
import { RpgRoom } from "./network";
import { nativeProfile, type RpgSnapshot } from "./bridge";
import { buildRpgInviteUrl, getRpgRoomCodeFromUrl } from "./invite";
import type { RpgAdventureSetup } from "./setup";
import "./rpg.css";
import "./landscapeViewport.css";
import "./codeLab/entry.css";

const AtlasNavigation=lazy(()=>import('./earthWorld/AtlasNavigation'));
const CodeLabEditor=lazy(()=>import('./codeLab/CodeLab'));

const BONUS_RANKING_LABELS: Record<
  BonusRankingKind,
  { title: string; score: (player: Adventurer) => number }
> = {
  BATTLES: {
    title: "戦闘勝利数ランキング",
    score: (player) => player.completedBattles || 0,
  },
  TREASURES: {
    title: "宝箱開封数ランキング",
    score: (player) => player.claimed?.length || 0,
  },
  STEPS: {
    title: "探索歩数ランキング",
    score: (player) => player.moveCount || 0,
  },
  INTERACTIONS: {
    title: "施設利用回数ランキング",
    score: (player) => player.interactionCount || 0,
  },
};

function rankingRows(
  members: Adventurer[],
  score: (player: Adventurer) => number,
) {
  return members
    .map((player) => ({ player, score: Math.max(0, Math.floor(score(player))) }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.player.name.localeCompare(b.player.name, "ja"),
    )
    .slice(0, 5);
}

export default function RpgOnline({
  player,
  preparationComplete = true,
  onHeroChange,
  active,
  interactionBlocked = false,
  languageMode,
  sceneError,
  adventureSetup,
  autoJoinInvite = false,
  initialIntent = 'solo',initialScenario,resumeSave,onTitle,codeLabAssignment,earthDraft,localEarthDraft,
  onRoom,
  onSnapshot,
  onEnergyRequest,
  onChooseCharacter,
  onChooseProblems,
  onSetup,
  onClose,
}: {
  player: Player;
  preparationComplete?:boolean;
  onHeroChange?:(hero:CustomHero|null)=>void;
  active: boolean;
  interactionBlocked?: boolean;
  languageMode: LanguageMode;
  sceneError?: string;
  adventureSetup?: RpgAdventureSetup;
  autoJoinInvite?: boolean;
  initialIntent?:RpgStartIntent;initialScenario?:CreativeScenarioV1;resumeSave?:RpgWorldSave|null;onTitle?:()=>void;
  codeLabAssignment?:string;
  earthDraft?:EarthDraft;localEarthDraft?:LocalEarthDraft;
  onRoom: (room: RpgRoom) => void;
  onSnapshot: (snapshot: RpgSnapshot) => void;
  onEnergyRequest?:()=>void;
  onChooseCharacter?:()=>void;
  onChooseProblems?:()=>void;
  onSetup: (setup: RpgAdventureSetup) => void;
  onClose: () => void;
}) {
  const prefs=useRpgPreferences(),[settingsOpen,setSettingsOpen]=useState(false);
  const [cityOpen,setCityOpen]=useState(false),[farmOpen,setFarmOpen]=useState(false);
  const [hero,setHero]=useState<CustomHero|null>(()=>resumeSave?.player.customHero||null),[heroOpen,setHeroOpen]=useState(false),[memory,setMemory]=useState(loadMemory),[socialError,setSocialError]=useState('');
  const compact=useCompactRpgLayout();
  const [detail,setDetail]=useState<string|null>(null);
  const [atlasOpen,setAtlasOpen]=useState(false);
  const detailRef=useRef<HTMLElement>(null);
  const [quickReady,setQuickReady]=useState(true);
  const [lifeOpen,setLifeOpen]=useState(false);
  const [lifeInitialTab,setLifeInitialTab]=useState<string>();
  const [lifeTarget,setLifeTarget]=useState<number|null>(null);
  const [storySiteId, setStorySiteId] = useState<string | null>(null);
  const [roamingNpcSiteId, setRoamingNpcSiteId] = useState<string | null>(null);
  const [residentTarget,setResidentTarget]=useState<string|null>(null);
  const [npcChoicePending, setNpcChoicePending] = useState(false);
  const [selectedPeer, setSelectedPeer] = useState<string | null>(null);
  const customOnline=initialIntent==='creative-custom';
  const workshopOnline=initialIntent==='creative-online'||customOnline;
  const atlasOnline=initialIntent==='online'&&!!earthDraft;
  const fixedTransport=workshopOnline||atlasOnline;
  const [transport,setTransport]=useState<OnlineTransport>(()=>earthDraft?.server?'server':fixedTransport?'host':initialTransport());
  const [sharedWorld, setWorld] = useState<World | null>(null);
  const inviteCode = useMemo(
    () =>
      typeof window === "undefined"
        ? ""
        : getRpgRoomCodeFromUrl(window.location.href),
    [],
  );
  const [name, setName] = useState(inviteCode ? "" : trans("冒険者",languageMode)),
    [code, setCode] = useState(inviteCode),
    [inviteCopied, setInviteCopied] = useState(false);
  const [gameMode,setGameMode]=useState<World["gameMode"]>("COOP");
  const creative=initialIntent==='creative';
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(initialIntent==='solo'||creative||fixedTransport?0:30);
  const [intent]=useState<'practice'|'create'|'join'>(autoJoinInvite||initialIntent==='join'?'join':initialIntent==='solo'||creative?'practice':'create');
  const [saveStatus,setSaveStatus]=useState(''),[saving,setSaving]=useState(false);
  const playerLatest=useRef(player);playerLatest.current=player;
  const resumed=useRef(false),saveInProgress=useRef(false);
  const [clockNow, setClockNow] = useState(() => Date.now());
  const previewTheme = adventureSetup?.visualTheme || "elementary";
  const displaySiteName = (site: Site) => getRpgSiteDisplayName(site, previewTheme,languageMode);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [overview, setOverview] = useState(false);
  const room = useRef<RpgRoom | null>(null);
  const soloStarted=useRef(false);
  const [labOpen,setLabOpen]=useState(false);
  const [labChatOpen,setLabChatOpen]=useState(false);
  const openedAssignment=useRef<string>(undefined);
  const labChatRoom=useRef<RpgRoom|null>(null);
  const [labReport,setLabReport]=useState<CodeLabReport>();
  const labStatusRef=useRef<CodeLabReport['status']>(undefined);
  labStatusRef.current=labReport?.status;
  const labEntry=useRef<HTMLButtonElement>(null);
  const world=sharedWorld?realmView(sharedWorld,sharedWorld.players[room.current?.selfId??'']?.realm?.id):null;
  const latest = useRef({ world, active });
  // Enter the 3D view once per photo world. Manual view switches still work.
  useEffect(()=>{
    if(world?.earthProject?.appearance!=='photoreal')return;
    const previous=prefs.mapView;
    if(previous==='2D')updateRpgPreferences({mapView:'3D'});
    return ()=>{if(previous==='2D')updateRpgPreferences({mapView:previous});};
  },[world?.earthProject?.id]);
  const destination = useRef<{ x: number; y: number } | null>(null);
  const walkingRoute = useRef<Array<{x:number;y:number}>>([]);
  const labRoom=room.current;
  useEffect(()=>labRoom?.watchCodeLab(setLabReport),[labRoom]);
  const closeLabChat=()=>{labChatRoom.current=null;setLabChatOpen(false);};
  const openLab=()=>{
    if(latest.current.world?.creativeScenario)return;
    closeLabChat();
    destination.current=null;
    walkingRoute.current=[];
    if(document.pointerLockElement)document.exitPointerLock();
    setLabOpen(true);
  };
  const closeLab=()=>{
    setLabOpen(false);
    requestAnimationFrame(()=>labEntry.current?.focus());
  };
  useEffect(()=>{
    if(!codeLabAssignment||openedAssignment.current===codeLabAssignment||!active||!world?.started||world.ended)return;
    openedAssignment.current=codeLabAssignment;openLab();
  },[codeLabAssignment,active,world?.started,world?.ended]);
  useEffect(()=>{if(settingsOpen||cityOpen||farmOpen){destination.current=null;walkingRoute.current=[];}},[settingsOpen,cityOpen,farmOpen]);
  const fishing=useFishingCollection(world?.players[room.current?.selfId||'']?.life?.fishRecords,world?.players[room.current?.selfId||'']?.life?.lastCatch,world?.players[room.current?.selfId||'']?`${world.seed}:${room.current?.selfId}`:undefined);
  useFishingAudio(world?.players[room.current?.selfId||'']?.life,world?.players[room.current?.selfId||'']?.message||'',active&&!interactionBlocked&&!world?.ended,fishing.result);
  latest.current = { world, active: active && !labOpen && !labChatOpen && !atlasOpen && preparationComplete && !!player.id && !(world?.won&&world.endReason==='clear'&&(world.endingProgress?.[room.current?.selfId||'']||0)<6) && !residentTarget && !farmOpen && !settingsOpen && !cityOpen && !fishing.result && !interactionBlocked && !detail && !heroOpen && !world?.players[room.current?.selfId || ""]?.life?.work && !storySiteId && !roamingNpcSiteId && !lifeOpen && !world?.players[room.current?.selfId || ""]?.life?.indoors && !world?.players[room.current?.selfId || ""]?.spectator };
  useEffect(()=>{if(world?.players[room.current?.selfId||'']?.life?.indoors){destination.current=null;walkingRoute.current=[];setLifeOpen(false);}},[world?.players[room.current?.selfId||'']?.life?.indoors]);
  const selfId = room.current?.selfId || "",
    me = world?.players[selfId];
  const dimension=world?.dimensionId;
  useEffect(()=>{destination.current=null;walkingRoute.current=[];setOverview(false);setLifeOpen(false);setFarmOpen(false);setCityOpen(false);},[dimension]);
  const exterior=!!me?.position3D&&!legacyRegion(me.position3D.x,me.position3D.z);
  const roomCode = shareRoomCode(room.current?.code||"",room.current?.transport||transport);
  const inviteUrl = useMemo(
    () =>
      roomCode && typeof window !== "undefined"
        ? buildRpgInviteUrl(window.location.href, roomCode)
        : "",
    [roomCode],
  );
  const members: Adventurer[] = sharedWorld ? Object.values(sharedWorld.players) : [];
  const spectating = !!me?.spectator;
  useFurnitureRankings(spectating || !active ? undefined : world?.life, selfId);
  const catchSize = fishing.result?.size;
  useEffect(() => {
    if (!spectating && catchSize !== undefined) recordMiniGameScore('rpg_fishing_size', catchSize);
  }, [spectating, catchSize, fishing.result?.at]);
  const candidates = members.filter(p => p.id !== selfId && !p.spectator);
  const spectators = useSpectatorTarget(spectating, candidates.map(p => p.id));
  const watched = spectating ? sharedWorld?.players[spectators.target || ''] : me;
  const viewedWorld=spectating&&sharedWorld&&watched?realmView(sharedWorld,watched.realm?.id):world;
  const course=sharedWorld?.codeLabCourse;
  const courseIntro=isCourseOpening(course,selfId,dimension,clockNow);
  if(courseIntro)latest.current.active=false;
  const coursePreview=useMemo(()=>courseIntro?undefined:courseGame(course,selfId,dimension),[course,sharedWorld?.revision,selfId,dimension,courseIntro]);
  const cinematics=useMemo(()=>courseIntro&&course?{course,viewer:selfId}:undefined,[course,courseIntro,selfId]);
  const introMarkers=useMemo(()=>courseIntro?openingCourseMarkers(course,selfId,dimension,course?.openingAt??Date.now()):undefined,[course,sharedWorld?.revision,selfId,dimension,courseIntro]);
  useEffect(()=>{if(course?.phase==='lobby'&&Object.hasOwn(course.players,selfId))void import('./WorldScene3D').catch(()=>{});},[course?.phase,course?.id,course?.players,selfId]);
  useEffect(()=>{
    if(!courseIntro)return;
    destination.current=null;walkingRoute.current=[];
    closeLabChat();
    if(document.pointerLockElement)document.exitPointerLock();
    if(labOpen)setLabOpen(false);
  },[courseIntro,labOpen]);
  const personalGame=course?.owner===selfId?undefined:labReport?.game;
  const rankedMembers = members.filter(p => !p.spectator);
  const remainingSeconds = world&&world.timeLimitMinutes>0
    ? Math.max(0, Math.ceil((world.deadlineAt - clockNow) / 1000))
    : null;
  const bonusRanking =
    BONUS_RANKING_LABELS[world?.bonusRankingKind || "BATTLES"];
  const rankingDefinitions = [
    {
      title: world?.gameMode === "BATTLE_ROYALE" ? "倒した数ランキング" : "総ダメージ数ランキング",
      score: (member: Adventurer) => world?.gameMode === "BATTLE_ROYALE" ? member.rivalKills || 0 : member.totalDamage || 0,
    },
    {
      title: "総問題正解数ランキング",
      score: (member: Adventurer) => member.correctAnswers || 0,
    },
    bonusRanking,
  ];
  const incomingRequest=world?.social?.requests.find(r=>r.to===selfId);
  const spokenLine = useConversationVoice(world, selfId, active && prefs.speech && !settingsOpen && !interactionBlocked && !world?.ended && !me?.spectator && !me?.nativeScene && !me?.life?.work && !heroOpen && !Object.values(world?.life.games || {}).some(g => g.kind === 'rhythm' && g.phase === 'playing' && g.players.includes(selfId)), languageMode, residentTarget, room.current);
  const currentTalk=world?.social?.talks.filter(t=>t.people.includes(selfId)).at(-1);
  const talkLine=spokenLine || (currentTalk&&clockNow-currentTalk.at>=0&&clockNow-currentTalk.at<currentTalk.lines.length*2600?currentTalk.lines[Math.floor((clockNow-currentTalk.at)/2600)]:undefined);
  const near =
    world && me && !world.creative
      ? world.sites
          .filter((s) => distance(s, me) <= 2 && cavernSiteReachable(world,me,s) && (!s.dimension||realmBattleReach(world,me,s)))
          .sort((a, b) => distance(a, me) - distance(b, me))[0]
      : undefined;
  useEffect(() => () => {
    room.current?.close();
    room.current=null;
    soloStarted.current=false;
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(Date.now()), courseIntro?100:1000);
    return () => window.clearInterval(timer);
  }, [courseIntro]);
  const voiceTheme = hero?.voice.theme ?? previewTheme;
  const voiceHeroId = hero?.voice.heroId ?? (previewTheme === 'magic' ? player.magicProtagonistId || player.id : player.id);
  const voiceKey = `${hero ? 'original-hero:' : ''}${voiceTheme}:${voiceHeroId}`;
  const legacyVoiceKey = hero ? 'original-hero' : undefined;
  useEffect(() => { setMemory(m => ({ ...m, conversationVoice: loadConversationVoice(voiceKey, defaultHeroVoice(voiceTheme, voiceHeroId), legacyVoiceKey) })); }, [voiceKey, voiceTheme, voiceHeroId, legacyVoiceKey]);
  const selectedHeroJson=JSON.stringify(player.customHero||null);
  useEffect(()=>{if(preparationComplete)setHero(player.customHero||null);},[preparationComplete,selectedHeroJson]);
  const heroJson=JSON.stringify(hero),memoryJson=JSON.stringify(memory);
  useEffect(()=>{if(me&&!me.spectator&&!me.nativeScene&&JSON.stringify(me.hero||null)!==heroJson)room.current?.send({type:'hero-set',hero});},[selfId,!!me,!!me?.spectator,!!me?.nativeScene,heroJson]);
  useEffect(()=>{if(me&&!me.spectator&&JSON.stringify(me.memory)!==memoryJson)room.current?.send({type:'social-memory',memory});},[selfId,!!me,!!me?.spectator,memoryJson]);
  useEffect(()=>{audioService.setRpgHeroVoice(hero?.voice||null);return()=>audioService.setRpgHeroVoice(null);},[heroJson]);
  const updateMemory=(m:SocialMemory)=>{try{if(m.conversationVoice)saveConversationVoice(voiceKey,m.conversationVoice);localStorage.setItem('rpg-social-memory-v1',JSON.stringify(m));setMemory(m);room.current?.send({type:'social-memory',memory:m});setSocialError('');}catch{setSocialError('保存できませんでした。端末の空き容量を確認してください。');}};
  const updateHero=(h:CustomHero|null)=>{saveHero(h);setHero(h);onHeroChange?.(h);room.current?.send({type:'hero-set',hero:h});};
  const profileJson = JSON.stringify({...nativeProfile(player),visualTheme:previewTheme});
  useEffect(() => {
    if (
      active &&
      preparationComplete && !!player.id &&
      me &&
      !me.nativeScene &&
      JSON.stringify(me.profile) !== profileJson
    )
      room.current?.send({
        type: "native-profile",
        profile: JSON.parse(profileJson),
      });
  }, [active, preparationComplete, selfId, !!me, !!me?.nativeScene, profileJson]);
  const setupJson=JSON.stringify(adventureSetup);
  useEffect(()=>{const r=room.current;if(r?.host&&world&&!world.started&&setupJson&&JSON.stringify(world.setup)!==setupJson)r.send({type:'rpg-setup',setup:JSON.parse(setupJson)});},[setupJson,!!world,world?.started]);
  const start = async (mode: "practice" | "create" | "invite") => {
    setBusy(true);
    setError("");
    room.current?.close();
    const r = new RpgRoom((w) => {
      if (room.current !== r) return;
      setWorld(w);
      if (w.setup) onSetup(w.setup);
      onSnapshot({ world: w, selfId: r.selfId });
    }, error => {if (room.current === r) setError(error);});
    r.transport=transport;
    room.current = r;
    onRoom(r);
    try {
      if (mode === "practice" && earthDraft) await r.practiceAtlas(name,earthDraft.project,adventureSetup,earthDraft.offline,earthDraft.source?JSON.parse(earthDraft.source):undefined,earthDraft.build);
      else if (mode === "practice" && localEarthDraft) {
        const {prepareLocalEarthSave}=await import('./earthWorld/localWorld');
        const save=prepareLocalEarthSave(localEarthDraft,player,{...nativeProfile(player),visualTheme:previewTheme},name,adventureSetup);
        if(localEarthDraft.build?.length){
          const {installImportedBuild}=await import('./earthWorld/importedBuild');
          installImportedBuild(save,localEarthDraft.build);
        }
        if(room.current!==r)return;
        await createEarthWorldSave(save);
        if(room.current===r)r.resume(restoreWorldSave(save),save.selfId);
      }
      else if (mode === "practice") r.practice(name, adventureSetup, timeLimitMinutes,gameMode,creative,Boolean(codeLabAssignment));
      else if (mode === "create"&&earthDraft?.server) await r.createAtlasOnServer(name,earthDraft.project,adventureSetup);
      else if (mode === "create"&&earthDraft) await r.createAtlas(name,earthDraft.project,adventureSetup,earthDraft.source?JSON.parse(earthDraft.source):undefined,undefined,undefined,earthDraft.build);
      else if (mode === "create"&&customOnline) {
        if(!initialScenario)throw new Error(L("ゲームを選び直してください。","Please choose the saved game again.","ゲームを えらびなおしてください。"));
        await r.createCreativeScenario(initialScenario,name,adventureSetup);
      }
      else if (mode === "create") await r.create(name, adventureSetup, timeLimitMinutes,gameMode,workshopOnline);
      else {
        // Normal admission resolves only after the host has registered this player.
        await r.join(code, name.trim());
      }
      if(room.current===r&&mode==='invite'&&!preparationComplete)onChooseCharacter?.();
    } catch (e) {
      r.close();
      if (room.current !== r) return;
      room.current = null;
      setWorld(null);
      setError(e instanceof Error ? e.message : "接続できませんでした。");
      setBusy(false);
    } finally {
      if (room.current === r) setBusy(false);
    }
  };
  useEffect(()=>{if(intent!=='practice'||resumeSave||!active||!preparationComplete||soloStarted.current)return;soloStarted.current=true;void start('practice');},[intent,!!resumeSave,active,preparationComplete]);
  useEffect(()=>{
    if(!resumeSave||resumed.current)return;
    resumed.current=true;
    let live=true;
    const r=new RpgRoom(w=>{setWorld(w);onSnapshot({world:w,selfId:r.selfId});},setError);
    room.current=r;onRoom(r);
    const load=async()=>{
      try {
        const member=resumeSave.world.players[resumeSave.selfId],project=resumeSave.world.earthProject;
        const source=project&&await readAtlasProjectSource(project.id);
        if(!live)return;
        setHero(resumeSave.player.customHero||member.hero||null);
        setMemory(member.memory||loadMemory());
        const features=source?JSON.parse(source):undefined;
        if(resumeSave.earthOnline&&project)await r.createAtlas(member.name,project,resumeSave.world.setup,features,restoreWorldSave(resumeSave),resumeSave.selfId);
        else if(resumeSave.earthOnline&&resumeSave.world.earthTerrain)await r.createEarth(member.name,resumeSave.world.earthTerrain,resumeSave.world.setup);
        else r.resume(restoreWorldSave(resumeSave),resumeSave.selfId,{offline:resumeSave.earthOffline,features});
        if(live&&!resumeSave.earthOnline)setSaveStatus('保存したワールドを再開しました。');
      } catch {
        if(live){r.close();setError('保存データを読み込めませんでした。');}
      }
    };
    void load();
    return()=>{live=false;r.close();resumed.current=false;};
  },[resumeSave]);
  const persist=async(quiet=false)=>{
    const r=room.current,w=r?.world;
    if(!r||!w||w.creativeScenario||!preparationComplete||!playerLatest.current.id||!r.host||r.code&&(!w.earthProject||r.transport==='server')||saveInProgress.current||codeLabAssignment)return false;
    if(!w.ended&&!canSaveWorld(w,r.selfId,playerLatest.current)){
      if(!quiet)setSaveStatus('戦闘・採取・ミニゲームが終わってから保存してください。');
      return false;
    }
    saveInProgress.current=true;setSaving(true);
    try {
      const save=w.ended?structuredClone({version:1 as const,savedAt:Date.now(),selfId:r.selfId,world:w,player:playerLatest.current}):makeWorldSave(w,r.selfId,playerLatest.current);
      if(w.ended)preserveKhufuSavedY(w,save.world,r.selfId);
      const generation=w.earthProject&&w.earthSaveGeneration===undefined
        ? await createAtlasProjectSave(save,earthDraft?.source)
        : await writeWorldSave(save);
      if(generation!==undefined)w.earthSaveGeneration=generation;
      setSaveStatus('ワールドを保存しました。');
      return true;
    } catch {
      setSaveStatus('保存できませんでした。端末の空き容量を確認してください。');
      return false;
    } finally {saveInProgress.current=false;setSaving(false);}
  };
  const persistLatest=useRef(persist);persistLatest.current=persist;
  useEffect(()=>{if(!world?.started||!selfId||room.current?.code&&(!world.earthProject||room.current.transport==='server')||codeLabAssignment)return;const initial=setTimeout(()=>void persistLatest.current(true),1000),timer=setInterval(()=>void persistLatest.current(true),30000);const hidden=()=>{if(document.hidden)void persistLatest.current(true);};document.addEventListener('visibilitychange',hidden);return()=>{clearTimeout(initial);clearInterval(timer);document.removeEventListener('visibilitychange',hidden);};},[selfId,world?.started,codeLabAssignment]);
  useEffect(()=>{if(!world?.ended||room.current?.code||codeLabAssignment)return;const timer=setTimeout(()=>void persistLatest.current(true),1000);return()=>clearTimeout(timer);},[world?.ended,player.deck.length,codeLabAssignment]);
  const checkpointEarth=async()=>{const r=room.current;if(!r?.host||!r.code||!r.world?.earthTerrain||saving)return;setSaving(true);try{const {saveSharedBuild}=await import('./earthWorld/sharedBuild');await saveSharedBuild(r.world,r.selfId);setSaveStatus(L('共同建築と共有設備を保存しました','Shared construction and devices saved','きょうどうけんちくとそうちをほぞんしました'));}catch{setSaveStatus(L('共同建築を保存できませんでした','Could not save shared build','きょうどうけんちくをほぞんできませんでした'));}finally{setSaving(false);}};
  const travelEarth=async(direction:'N'|'E'|'S'|'W')=>{const r=room.current,t=r?.world?.earthTerrain;if(!r||!t||r.code||!onTitle||saving)return;if(!await persist())return;try{const {requestEarthTravel}=await import('./earthWorld/regionTravel');requestEarthTravel(t.lat,t.lon,direction,t.source);r.close(false);onTitle();}catch{setSaveStatus(L('地域を移動できませんでした','Could not travel to the region','ちいきをいどうできませんでした'));}};
  const saveToTitle=async()=>{if(await persist()) {room.current?.close();onTitle?.();}};
  const copyInviteUrl = useCallback(async () => {
    if (!inviteUrl) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
      } else {
        const input = document.createElement("textarea");
        input.value = inviteUrl;
        input.setAttribute("readonly", "true");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        try {
          if (!document.execCommand("copy")) throw new Error("copy failed");
        } finally {
          input.remove();
        }
      }
      setInviteCopied(true);
      window.setTimeout(() => setInviteCopied(false), 2200);
    } catch {
      setError(
        "招待URLをコピーできませんでした。URLを選択してコピーしてください。",
      );
    }
  }, [inviteUrl]);
  const closeResident=()=>{room.current?.send({type:'town-encounter',target:null});setResidentTarget(null);};
  const openResident=(id:string)=>{const w=latest.current.world,p=w?.players[room.current?.selfId||''];if(!w||!p||!residentNear(w,p,id)||p.nativeScene)return;destination.current=null;walkingRoute.current=[];setDetail(null);setLifeOpen(false);room.current?.send({type:'town-encounter',target:id});setResidentTarget(id);};
  const interact = useCallback(() => {
    const w = latest.current.world,
      p = w?.players[room.current?.selfId || ""];
    if (!w || !p || !latest.current.active || p.nativeScene) return;
    if(!w.dimensionId&&LANDMARKS.some(l=>Math.hypot(l.x-(p.position3D?.x??p.x),l.z-(p.position3D?.z??p.y))<Math.max(l.width,l.depth)/2+6)){room.current?.send({type:'voxel-landmark'});return;}
    const resident=nearbyResidents(w,p)[0];if(resident){destination.current=null;walkingRoute.current=[];room.current?.send({type:'town-encounter',target:resident.id});setResidentTarget(resident.id);setDetail(null);return;}
    const home=w.life?.houses.find(h=>distance(h,p)<=2);
    if(home){destination.current=null;room.current?.send({type:'life-enter',houseId:home.id});setLifeOpen(true);return;}
    const site = w.sites
      .filter((s) => distance(s,p)<=2&&cavernSiteReachable(w,p,s)&&(!s.dimension||realmBattleReach(w,p,s)))
      .sort((a, b) => distance(a, p) - distance(b, p))[0];
    if (site) {
      destination.current = null;
      if (site.kind === "story") { setStorySiteId(site.id); return; }
      if (site.kind === "npc") { setNpcChoicePending(false); setRoamingNpcSiteId(site.id); return; }
      room.current?.send(site.kind === "dungeon" ? { type: "dungeon-join", siteId: site.id } : ["fragment", "secret", "seal"].includes(site.kind) ? { type: "secret-search", siteId: site.id } : { type: "native-enter", siteId: site.id });
    } else if (!w.dimensionId) {destination.current=null;setLifeTarget(null);setLifeOpen(true);}
  }, []);
  useEffect(()=>{
    if(roamingNpcSiteId && world?.players[selfId]?.npcEventResults?.[roamingNpcSiteId])setNpcChoicePending(false);
  },[roamingNpcSiteId,selfId,world?.players]);
  useEffect(()=>{if(prefs.mapView==='2D'&&me?.position3D&&!me.position3D.surface2D)room.current?.send({type:'voxel-snap',preserveHeight:true});},[prefs.mapView,!!me?.position3D]);
  const usingTransport=!!world&&!!me&&(traveling(world,me)||world.roadVehicle?.riderId===me.id);
  useEffect(()=>{if(usingTransport){destination.current=null;walkingRoute.current=[];}},[usingTransport]);
  const roadMounted=!!world&&!!me&&!overview&&world.roadVehicle?.riderId===me.id&&room.current?.isLocalRoadVehicleWorld()===true;
  const driveTouch=useRef(0),pedals=useRef(new RoadPedalInput());
  const setDriveTouch=useCallback((steering:number)=>{driveTouch.current=steering;},[]);
  const holdRoadPedal=useCallback((pedal:RoadPedal,pressed:boolean,cancelled=false)=>{
    const current=room.current,w=latest.current.world,car=w?.roadVehicle;
    if(cancelled||!current||car?.riderId!==current.selfId){pedals.current.reset();return;}
    destination.current=null;walkingRoute.current=[];
    pedals.current.set(pedal,pressed,roadVehicleSpeedDisplay(car).read()===0);
  },[]);
  const [facing,setFacing]=useState(0);
  const [labFacing,setLabFacing]=useState(0);
  const lastDirection=useRef({dx:0,dy:-1});
  const navigation=useRef({facing,threeD:false,nearby:true});navigation.current={facing,threeD:prefs.mapView==='3D'&&!overview,nearby:!overview};
  const turn=(n:number)=>setFacing(((n%4)+4)%4);
  useEffect(() => {
    if (!active || interactionBlocked) destination.current = null;
    const held=new Set<string>(),verticalHeld=new Set<string>(),forwardTap=new ForwardFlightTap(),spaceTap=new ForwardFlightTap();
    const forward=()=>held.has('w')||held.has('arrowup');
    let driveRoom:RpgRoom|undefined,driveThreeD=false,flatPedalMotion=false;
    const syncDriveRoom=()=>{
      const r=room.current;
      const next=navigation.current.nearby&&r&&latest.current.world?.roadVehicle?.riderId===r.selfId?r:undefined;
      if(next!==driveRoom||next&&driveThreeD!==navigation.current.threeD){
        if(driveRoom||!next){driveRoom?.stopRoadVehicleDrive();setDriveTouch(0);pedals.current.reset();}
        held.clear();forwardTap.reset();spaceTap.reset();driveRoom=next;
        driveThreeD=navigation.current.threeD;flatPedalMotion=false;
      }
      return driveRoom;
    };
    const isFlight=()=>!!latest.current.world?.players[room.current?.selfId||'']?.creativeFlight;
    const canDash=()=>navigation.current.threeD||isFlight();
    let lastStep=-Infinity,pendingDash:number|undefined;
    const clearPendingDash=()=>{window.clearTimeout(pendingDash);pendingDash=undefined;};
    const release=(e:KeyboardEvent)=>{held.delete(e.code==='Space'?'space':rpgMoveKey(e));verticalHeld.delete(e.code);forwardTap.update(forward(),e.timeStamp);if(e.code==='Space')spaceTap.update(false,e.timeStamp);};
    const stop=()=>{setDriveTouch(0);pedals.current.reset();flatPedalMotion=false;held.clear();verticalHeld.clear();forwardTap.reset();spaceTap.reset();clearPendingDash();lastStep=-Infinity;driveRoom?.stopRoadVehicleDrive();};
    const verticalStep=()=>{const up=verticalHeld.has('Space'),down=verticalHeld.has('KeyC');if(up!==down)room.current?.send({type:up?'voxel-jump':'voxel-dive'});};
    const sendHorizontal=(dx:number,dy:number,dash=forwardTap.active&&dy<0)=>{
      const flight=isFlight(),speed=dash&&flight?.512:.256;
      const v=relativeMove(dx*speed,dy*speed,navigation.current.facing);
      lastStep=performance.now();
      room.current?.send({type:'voxel-move',...v,...(dash?(flight?{flightDash:true as const}:{groundDash:true as const}):{})});
    };
    const blocked=()=>!latest.current.active||document.hidden||!!document.activeElement?.closest('input,textarea,select,[contenteditable=true],[role=dialog]')||!!document.querySelector('[role=dialog]');
    const key = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented || blocked() || e.isComposing || e.keyCode===229 || e.ctrlKey || e.metaKey || e.altKey ||
        (e.target instanceof HTMLElement && !!e.target.closest("input,textarea,select,[contenteditable=true],[role=dialog]"))
      )
        return;
      const labWorld=latest.current.world,r=room.current;
      const labPlayer=r&&labWorld?.players[r.selfId];
      if(!e.shiftKey&&labWorld?.started&&!labWorld.ended&&labWorld.gameMode==='COOP'&&
        !labWorld.creativeScenario&&labPlayer&&!labPlayer.spectator&&r){
        if(e.code==='KeyC'){
          e.preventDefault();
          if(!e.repeat){stop();openLab();}
          return;
        }
        const focusedControl=e.target instanceof HTMLElement&&e.target.closest('button,a[href],[role=button],[role=link],summary');
        if((e.key==='Enter'||e.code==='Enter'||e.code==='NumpadEnter')&&!focusedControl){
          e.preventDefault();
          if(!e.repeat){
            stop();destination.current=null;walkingRoute.current=[];
            if(document.pointerLockElement)document.exitPointerLock();
            labChatRoom.current=r;setLabChatOpen(true);
          }
          return;
        }
      }
      if(!e.repeat&&!(e.code==='KeyC'&&e.shiftKey)&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&codeLabKey(e.code)&&
        ['armed','running','waiting'].includes(labStatusRef.current??''))room.current?.send({type:'code-lab',command:'key',value:e.code});
      const dirs: Record<string, number[]> = {
        arrowup: [0, -1],
        w: [0, -1],
        arrowdown: [0, 1],
        s: [0, 1],
        arrowleft: [-1, 0],
        a: [-1, 0],
        arrowright: [1, 0],
        d: [1, 0],
      };
      const moveKey=rpgMoveKey(e),driving=syncDriveRoom();
      if(driving&&navigation.current.threeD&&(Object.hasOwn(dirs,moveKey)||e.code==='Space')){
        e.preventDefault();
        destination.current=null;walkingRoute.current=[];clearPendingDash();
        if(!e.repeat)held.add(e.code==='Space'?'space':moveKey);
        return;
      }
      if(navigation.current.threeD&&["q","r"].includes(e.key.toLowerCase())){e.preventDefault();setFacing(n=>(n+(e.key.toLowerCase()==="q"?3:1))%4);return;}
      const flight=latest.current.world?.players[room.current?.selfId||'']?.creativeFlight;
      if(e.code==='Space'&&latest.current.world?.creative&&latest.current.world.started&&!latest.current.world.ended&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
        e.preventDefault();
        if(e.repeat)return;
        // Only a new physical press after release counts; keyboard auto-repeat never toggles flight.
        const toggle=spaceTap.update(true,e.timeStamp);
        destination.current=null;walkingRoute.current=[];
        if(toggle){
          verticalHeld.delete('Space');
          if(!flight)verticalHeld.add('Space'); // wait for authoritative flight activation, then ascend if still held
          room.current?.send({type:'voxel-creative-flight'});
        }else if(flight){verticalHeld.add('Space');verticalStep();}
        else if(navigation.current.threeD)room.current?.send({type:'voxel-jump'});
        return;
      }
      if(flight&&e.code==='KeyC'&&e.shiftKey){
        e.preventDefault();
        if(!e.repeat){verticalHeld.add(e.code);verticalStep();}
        return;
      }
      const dir = Object.hasOwn(dirs,moveKey)?dirs[moveKey]:undefined;
      if (dir) {
        e.preventDefault();
        destination.current = null;
        if(!e.repeat){held.add(moveKey);if(canDash())forwardTap.update(forward(),e.timeStamp);else forwardTap.reset();}
        if(navigation.current.threeD){
          if(!e.repeat){
            const dash=forwardTap.active&&dir[1]<0;
            if(dash&&performance.now()-lastStep<50){
              // A rapid second tap can fall inside the authority's move cooldown.
              // Send one dash step at the next valid time, even if W was released.
              clearPendingDash();
              const startedFlying=isFlight(),targetRoom=room.current;
              pendingDash=window.setTimeout(()=>{
                pendingDash=undefined;
                if(!blocked()&&navigation.current.threeD&&room.current===targetRoom&&isFlight()===startedFlying)sendHorizontal(0,-1,true);
              }, Math.max(0,50-(performance.now()-lastStep)));
            }else if(pendingDash===undefined)sendHorizontal(dir[0],dir[1],dash);
          }
          return;
        }
        const step={dx:dir[0],dy:dir[1]};lastDirection.current=step;
        room.current?.send({type:'move',...step,...(flight&&forwardTap.active&&step.dy<0?{flightDash:true as const}:{})});
      }
      if (e.key.toLowerCase() === "e") {
        e.preventDefault();
        interact();
      }
    };
    window.addEventListener("keydown", key);window.addEventListener("keyup",release);window.addEventListener("blur",stop);
    document.addEventListener('visibilitychange',stop);
    const verticalTimer=window.setInterval(()=>{if(blocked()){stop();return;}if(syncDriveRoom())return;if(!latest.current.world?.creative){verticalHeld.clear();spaceTap.reset();return;}if(!isFlight()){verticalHeld.delete('KeyC');return;}verticalStep();},FLIGHT_VERTICAL_REPEAT_MS);
    const freeTimer=window.setInterval(()=>{if(blocked()){stop();return;}if(syncDriveRoom())return;if(!canDash())forwardTap.reset();if(!navigation.current.threeD){clearPendingDash();return;}if(pendingDash!==undefined||performance.now()-lastStep<50)return;const dx=Number(held.has('d')||held.has('arrowright'))-Number(held.has('a')||held.has('arrowleft')),dy=Number(held.has('s')||held.has('arrowdown'))-Number(forward());const l=Math.hypot(dx,dy);if(l)sendHorizontal(dx/l,dy/l);},80);
    const driveTimer=window.setInterval(()=>{
      if(blocked()){stop();return;}
      const r=syncDriveRoom();
      if(!r)return;
      const throttle=Number(forward())-Number(held.has('s')||held.has('arrowdown'));
      const steer=Number(held.has('d')||held.has('arrowright'))-Number(held.has('a')||held.has('arrowleft'));
      const touch=pedals.current.controls;
      const threeD=navigation.current.threeD;
      if(!threeD){
        if(touch.pressed)flatPedalMotion=true;
        if(!flatPedalMotion)return; // Keep the familiar 2D arrow-key/grid controls.
        const car=latest.current.world?.roadVehicle;
        if(!touch.pressed&&(!car||roadVehicleSpeedDisplay(car).read()===0)){flatPedalMotion=false;return;}
      }
      r.tickRoadVehicleDrive(touch.pressed?touch.throttle:threeD?throttle:0,
        (threeD?steer:0)||driveTouch.current,touch.brake||held.has('space'),Date.now(),!threeD);
    },ROAD_VEHICLE_INPUT_MS);
    const timer = window.setInterval(() => {
      const w = latest.current.world,
        p = w?.players[room.current?.selfId || ""],
        target = destination.current;
      if (!latest.current.active || !w || !p || p.nativeScene || syncDriveRoom() || !target)
        return;
      if(p.position3D&&(p.position3D.surface2D||!legacyRegion(p.position3D.x,p.position3D.z))){const x=Math.floor(p.position3D.x),y=Math.floor(p.position3D.z);while(walkingRoute.current[0]?.x===x&&walkingRoute.current[0]?.y===y)walkingRoute.current.shift();const next=walkingRoute.current[0];if(!next||Math.abs(next.x-x)+Math.abs(next.y-y)!==1){destination.current=null;return;}room.current?.send({type:'move',dx:next.x-x,dy:next.y-y});return;}
      while(walkingRoute.current[0]?.x===p.x && walkingRoute.current[0]?.y===p.y)walkingRoute.current.shift();
      const step=walkingRoute.current[0];
      if(step && distance(p,step)===1){lastDirection.current={dx:step.x-p.x,dy:step.y-p.y};room.current?.send({type:"move",...lastDirection.current});}
      else destination.current=null;
    }, 160);
    return () => {
      window.removeEventListener("keydown", key);window.removeEventListener("keyup",release);window.removeEventListener("blur",stop);document.removeEventListener('visibilitychange',stop);clearInterval(freeTimer);clearInterval(verticalTimer);clearInterval(driveTimer);stop();
      clearInterval(timer);
    };
  }, [active, interactionBlocked, interact,setDriveTouch]);
  useEffect(()=>{
    if(labChatOpen&&(!active||interactionBlocked||labOpen||!world?.started||world.ended||
      world.gameMode!=='COOP'||!me||me.spectator||room.current!==labChatRoom.current))closeLabChat();
  },[labChatOpen,active,interactionBlocked,labOpen,world?.started,world?.ended,world?.gameMode,me?.id,me?.spectator]);
  const hasActivityDialog=!!world&&!!me&&(world.activities.trades.some(t=>t.from===selfId||t.to===selfId)||world.duels.some(d=>d.id===me.duelId&&d.status==='request')||world.activities.dungeons.some(d=>d.id===me.dungeonId&&d.status==='lobby'));
  if(hasActivityDialog)latest.current.active=false;
  const openDetail=(id:string)=>{destination.current=null;walkingRoute.current=[];setDetail(id);};
  useEffect(()=>{if(!compact||!active||lifeOpen||storySiteId||roamingNpcSiteId||hasActivityDialog||me?.life?.indoors)setDetail(null);},[compact,active,lifeOpen,storySiteId,roamingNpcSiteId,hasActivityDialog,me?.life?.indoors]);
  useEffect(()=>{if(!compact||!detail)return;const before=document.activeElement as HTMLElement|null;detailRef.current?.querySelector<HTMLButtonElement>('.rpg-detail-close')?.focus();return()=>{if(before?.isConnected&&before.getClientRects().length)before.focus();};},[compact,!!detail]);
  const detailKeys=[['town','暮らし'],['social','交流'],['player','状態'],['team','仲間'],['event','イベント'],['journal','手帳'],['goal','目標'],['menu','部屋']]
    .filter(([id])=>!world?.creative||['player','journal','menu'].includes(id));
  const detailKeyDown=(e:React.KeyboardEvent)=>{if(!compact||!detail)return;if(e.key==='Escape'){e.stopPropagation();setDetail(null);}if(e.key==='Tab'){const buttons=Array.from(detailRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,select,summary,[tabindex="0"]')||[]).filter(el=>el.getClientRects().length>0);const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}};
  useEffect(()=>{if(!me?.life?.lastAction){setQuickReady(true);return;}setQuickReady(false);const timer=setTimeout(()=>setQuickReady(true),350);return()=>clearTimeout(timer);},[me?.life?.lastAction]);
  const L=(ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
  const materialRuleLabel=world?.creativeScenario?.rules.materials==="starter"
    ? L("初期支給","Starting supplies","はじめに もらう")
    : world?.creativeScenario?.rules.materials==="gather"
      ? L("現地調達","Gather in the world","げんちで あつめる"):L("無限","Unlimited","むげん");
  const creativeMaterialsBadge=world?.creativeScenario
    ? L('素材','Materials','そざい')+': '+materialRuleLabel
    : L('素材 ∞','Materials ∞','そざい ∞');
  const requestEnergy=()=>{if(!active||interactionBlocked||me?.life?.work||me?.spectator||hasActivityDialog||world?.codeLabClassroom||world?.codeLabPractice)return;destination.current=null;walkingRoute.current=[];setDetail(null);setLifeOpen(false);onEnergyRequest?.();};
  const energyButton=world&&me&&(world.creative||world.earthProject||world.earthTerrain)&&!spectating&&!world.codeLabClassroom&&!world.codeLabPractice
    ? <button type="button" className="rpg-build-energy" data-rpg-build-energy={energyOf(me.life)}
        aria-label={L('問題を解いてエネルギー回復','Solve problems to restore energy','もんだいを といて エネルギーかいふく')}
        disabled={!onEnergyRequest||!active||interactionBlocked||!!me.life?.work||hasActivityDialog}
        {...multiTouchAction(requestEnergy)}><Zap size={15} aria-hidden="true"/><b>{energyOf(me.life)}/{GATHER_ENERGY_MAX}</b><span>{L('問題で回復','Solve to refill','もんだいで かいふく')}</span></button>
    : null;
  const sendTownAction=(action:Action)=>{const w=latest.current.world,p=w?.players[room.current?.selfId||''];if(!w||!p)return;if(residentActionEnergyCost(w,p.id,action)>energyOf(p.life)){requestEnergy();return;}room.current?.send(action);};
  const quickGather=(tile:number)=>{if(!latest.current.active||!world||!me||!quickReady)return;const fish=world.tiles[tile]==='water';if(energyOf(me.life)<gatherCost(world,me,fish)){requestEnergy();return;}destination.current=null;walkingRoute.current=[];setDetail(null);setLifeOpen(false);if(fish)void audioService.preloadRpgFishingSounds();room.current?.send({type:fish?'life-cast':'life-work',tile});};
  const continueFishing=()=>{
    fishing.close();
    if(!world||!me||!active||interactionBlocked||world.ended||me.life?.work||me.life?.indoors||hasActivityDialog)return;
    const tile=nearbyResources(world,me).find(tile=>world.tiles[tile]==='water');
    if(tile===undefined)return;
    if(energyOf(me.life)<1){requestEnergy();return;}
    destination.current=null;walkingRoute.current=[];setDetail(null);setLifeOpen(false);
    void audioService.preloadRpgFishingSounds();
    room.current?.send({type:'life-cast',tile});
  };
  const quickTiles=compact&&world&&me&&!dimension&&!exterior&&!spectating&&!me.life?.indoors&&!currentCavern(world,me)?nearbyResources(world,me).filter((tile,index,all)=>world.tiles[tile]!=='water'||all.find(t=>world.tiles[t]==='water')===tile):[];
  useEffect(()=>{if(compact&&me?.life?.work){destination.current=null;walkingRoute.current=[];setDetail(null);setLifeOpen(false);}},[compact,me?.life?.work?.started]);
  const openLife=()=>{destination.current=null;walkingRoute.current=[];setDetail(null);setLifeTarget(null);if(exterior)setLifeInitialTab('craft');setLifeOpen(true);};
  const move=(dx:number,dy:number,flightDash=false)=>{if(!latest.current.active)return;destination.current=null;walkingRoute.current=[];const step=navigation.current.threeD?relativeMove(dx,dy,navigation.current.facing):{dx,dy};if(!navigation.current.threeD)lastDirection.current={dx,dy};const dash=flightDash&&!!latest.current.world?.players[room.current?.selfId||'']?.creativeFlight;const speed=dash?.64:.32;room.current?.send(navigation.current.threeD?{type:'voxel-move',dx:step.dx*speed,dy:step.dy*speed,...(dash?{flightDash:true as const}:{})}:{type:'move',...step,...(dash?{flightDash:true as const}:{})});};
  const hudHp=spectating?watched?.hp||0:player.currentHp,hudMaxHp=spectating?watched?.maxHp||1:player.maxHp;
  const close = () => {
    void persist(true);
    room.current?.close();
    onClose();
  };
  const homeRoom=world&&me?(world.life.houses.find(h=>h.id===me.life?.indoors)?.interior||currentVoxelRoom(world,me)):undefined;
  useSessionResultExit('rpg', close);
  const padMoveAt = useRef(0);
  const controllerExploring = !!world?.started && latest.current.active && !world.ended && !me?.nativeScene && !homeRoom && !hasActivityDialog;
  useGameplayGamepad('rpg', pad => {
    if (!pad.active) { padMoveAt.current = 0; return; }
    const now = performance.now();
    if ((pad.x || pad.y) && now - padMoveAt.current >= (navigation.current.threeD ? 80 : 150)) {
      padMoveAt.current = now;
      if (navigation.current.threeD) move(pad.x * .8, pad.y * .8);
      else move(Math.abs(pad.x) > Math.abs(pad.y) ? Math.sign(pad.x) : 0, Math.abs(pad.y) >= Math.abs(pad.x) ? Math.sign(pad.y) : 0);
    }
    if (pad.pressed[PAD.A]) interact();
    if (pad.pressed[PAD.X] && navigation.current.threeD) room.current?.send({type:'voxel-jump'});
    if (pad.pressed[PAD.Y]) world?.earthProject?setAtlasOpen(true):setOverview(v=>!v);
    if (pad.pressed[PAD.B] || pad.pressed[PAD.MENU]) setDetail('menu');
    if (pad.pressed[PAD.LB]) turn(facing-1);
    if (pad.pressed[PAD.RB]) turn(facing+1);
    if (navigation.current.threeD) {
      window.dispatchEvent(new CustomEvent('learning-rogue:rpg-controller-look',{detail:{x:pad.lookX,y:pad.lookY,dt:pad.dt,reset:pad.pressed[PAD.RS]}}));
      const surface = document.querySelector('.rpg-world-3d');
      if (pad.pressed[PAD.RT]) surface?.dispatchEvent(new CustomEvent('voxel-command',{detail:'voxel-break'}));
      if (pad.pressed[PAD.LT]) surface?.dispatchEvent(new CustomEvent('voxel-command',{detail:'voxel-place'}));
    }
  });
  const musicScene:RpgMusicScene = !world||!world.started?'setup':world.ended?(world.endReason==='clear'?'clear':'ended'):homeRoom?'home':'map';
  const worldTitle=world?.codeLabClassroom?L('Code Lab 授業ワールド','Code Lab Classroom','Code Lab じゅぎょうワールド'):
    world?.earthProject?.name || (world?.earthTerrain?L('地球ワールド（地域版）','Earth World (local)','ちきゅうワールド（ちいきばん）'):
    world?.creative?L('クリエイトモード','Create Mode','クリエイトモード'):trans('木漏れ日のフロンティア',languageMode));
  useMachineNotes(world,selfId,active&&!interactionBlocked&&!me?.nativeScene);
  useRpgMusic(active&&!interactionBlocked&&!me?.nativeScene?musicScene:null,world?.ended?40:10,homeRoom?'home':!world||!world.started?'setup':'map',homeMusic(homeRoom));
  const labVisible=labOpen&&!courseIntro&&active&&!interactionBlocked&&sharedWorld&&world?.started&&!world.ended&&me&&!me.spectator;
  useCodeLabMusic(!!labVisible);
  if(resumeSave?.earthOnline&&!world)return <div className="rpg-solo-loading" role="status">{L('地球ワールドの接続','Earth World connection','ちきゅうワールドのせつぞく')} {error&&trans(error,languageMode)}<button onClick={()=>{room.current?.close();(onTitle??onClose)();}}>{L('戻る','Back','もどる')}</button></div>;
  if(intent==='practice'&&!world)return <div className="rpg-solo-loading" role="status">{trans(error||'保存データを確認中…',languageMode)}{error&&<button onClick={()=>{soloStarted.current=false;void start('practice');}}>{trans('もう一度試す',languageMode)}</button>}</div>;
  if((autoJoinInvite||intent==='join')&&!world)return <InviteJoin title={trans("学習ローグRPG",languageMode)} name={name} onName={setName} code={code} onCode={autoJoinInvite?undefined:setCode} onJoin={()=>start("invite")} onClose={autoJoinInvite?close:()=>{room.current?.close();(onTitle??onClose)();}} busy={busy} error={trans(error,languageMode)} languageMode={languageMode}/>;
  return (
    <TranslatedUiTree mode={languageMode}>

      {labChatOpen&&active&&!interactionBlocked&&room.current===labChatRoom.current&&
        world?.started&&!world.ended&&world.gameMode==='COOP'&&me&&!me.spectator&&createPortal(
        <WorldLabChat airborne={!!me.creativeFlight} ready={!!sharedWorld&&canUseCodeLab(sharedWorld,me,true)&&!sharedWorld.codeLabClass?.paused}
          onClose={closeLabChat} onSend={command=>{
            if(room.current===labChatRoom.current)room.current?.send({type:'code-lab',command:'chat',value:command});
            closeLabChat();
          }} text={{
            title:L('Code Lab チャット','Code Lab chat','Code Lab チャット'),
            intro:L('実ワールドで実行中のプログラムにコマンドを送ります。Enterで送信、Escで閉じます。','Send a command to the program running in this world. Enter sends; Esc closes.','いまの ワールドの プログラムに おくります。Enterで おくる、Escで とじる。'),
            command:L('チャットコマンド','Chat command','チャット コマンド'),
            notReady:L('授業の一時停止中や別の活動中は送信できません。','Commands are unavailable during a paused class or another activity.','じゅぎょうの いちじていしちゅうや、べつの かつどうちゅうは おくれません。'),
            send:L('送信','Send','おくる'),
            cancel:L('閉じる','Close','とじる'),
            invalid:L('半角英字で始まる名前か、数字だけのコマンドを入力してください。','Enter a command starting with a letter A–Z, or use only digits.','はんかくの えいじで はじまる なまえか、すうじだけの コマンドを いれてね。'),
          }}/>,document.body)}
      {settingsOpen&&<RpgSettings languageMode={languageMode} onClose={()=>setSettingsOpen(false)}/>}
      {labVisible&&createPortal(
        <Suspense fallback={<div className="rpg-solo-loading" role="status" onClick={closeLab}>Code Lab…</div>}>
          <CodeLabEditor languageMode={languageMode} selfId={selfId} world={sharedWorld}
            peerRoom={!!room.current?.code&&room.current.transport==='host'} sharedGameRoom={!!room.current?.code}
            roomAcceptsSubmissions={room.current?.transport==='server'||canReceiveLabSubmissions(sharedWorld)}
            report={labReport} send={action=>room.current?.send(action)} onClose={closeLab} initialAssignment={codeLabAssignment}
            renderWorld={(root,game,daylight)=>{
              const view=realmView(root,root.players[selfId]?.realm?.id);
              return <WorldCanvas key={view.dimensionId??'surface'} world={view} selfId={selfId} languageMode={languageMode}
                visualTheme={previewTheme} facing={labFacing} onFacing={setLabFacing} onTile={()=>{}} labGame={game}
                presentation="codeLab" labDaylight={daylight} inputBlocked/>;
            }}/>
        </Suspense>,document.body)}
      {farmOpen&&world&&<FarmPanel world={world} selfId={selfId} send={a=>room.current?.send(a)} languageMode={languageMode} onTrack={(x,y)=>{if(!me)return;const route=findWalkingRoute(world,me.x,me.y,x,y);walkingRoute.current=route;destination.current=route.at(-1)||null;setFarmOpen(false);}} onClose={()=>setFarmOpen(false)}/>}
      {cityOpen&&world?.city&&<CityPanel world={world} selfId={selfId} send={a=>room.current?.send(a)} languageMode={languageMode} onClose={()=>setCityOpen(false)}/>}
      {heroOpen&&<HeroBuilder languageMode={languageMode} initial={hero||loadHeroDraft()} onSave={updateHero} onClose={()=>setHeroOpen(false)}/>}
      <main className={`rpg-root ${!world?.started?'rpg-room-setup ':''}${[prefs.contrast?'rpg-high-contrast':'',prefs.largeText?'rpg-large-text':'',prefs.largeControls?'rpg-large-controls':'',prefs.reducedMotion?'rpg-reduced-motion':'',prefs.hand==='right'?'rpg-hand-right':''].join(' ')} ${!world||!world.started?'rpg-intro-root':''} ${compact&&world?.started&&me?'rpg-root--compact':''}`} data-gamepad-live={controllerExploring?'rpg':undefined} data-gamepad-initial-scope="rpg" data-testid="rpg-native-map" data-resident-scene={!!residentTarget}><MenuSelection/>
        <GameplayGamepadHint mode="rpg"/>
        <header className="rpg-header">
          <div className="rpg-brand">
            <Compass />
            学習ローグ <em className="rpg-dev-badge">開発中</em>
            <b>RPG ONLINE</b>
          </div>
          <span>
            {world?.creative?creativeMaterialsBadge:world?`${Object.keys(world.players).length} / 40`:""}
          </span>
          {world?.earthTerrain&&world.started&&roomCode&&room.current?.host&&<><button className="rpg-subtle" disabled={saving} onClick={()=>void checkpointEarth()}>{L('共同建築を保存','Save shared build','きょうどうけんちくをほぞん')}</button>{saveStatus&&<small role="status">{saveStatus}</small>}</>}
          {world?.earthTerrain&&world.started&&!roomCode&&onTitle&&<div className="rpg-earth-travel" aria-label={L('保存して隣接地域へ','Save and travel to adjacent region','ほぞんしてとなりのちいきへ')}>{(['N','E','S','W'] as const).map((d,i)=><button key={d} disabled={saving} className="rpg-subtle" title={L('保存して隣接地域へ','Save and travel to adjacent region','ほぞんしてとなりのちいきへ')+' '+d} onClick={()=>void travelEarth(d)}>{['↑','→','↓','←'][i]} {d}</button>)}</div>}
          {!compact&&world?.started&&!roomCode&&!codeLabAssignment&&onTitle&&<button className="rpg-subtle" disabled={saving} onClick={()=>void saveToTitle()}>
            保存してRPGタイトルへ
          </button>}
          <button className="rpg-subtle" onClick={close}>
            学習ローグへ
          </button>
        </header>
        {world && room.current?.host && roomCode && <HostSpectator enabled={spectating} canChangeMode={!world.started} onChange={value => { destination.current = null; walkingRoute.current = []; room.current?.setSpectator(value); }} name={spectators.target ? watched?.name : undefined} count={candidates.length} onNext={spectators.next} languageMode={languageMode}>{watched && spectators.target && <><span>HP {watched.hp} / {watched.maxHp}</span><span>{watched.gold} G</span><span>{watched.completedBattles} WIN</span><span>{watched.correctAnswers} CORRECT</span><span>{watched.nativeScene ? resolveWorldSite(sharedWorld??undefined,watched.nativeScene.siteId)?.name || '探索中' : watched.dungeonId ? 'ダンジョン' : '探索中'}</span></>}</HostSpectator>}
        {!world || !me ? (
          <div className="rpg-lobby">
            <div className="rpg-lobby-art">
              <img src={assetUrl('sprites/rpg/title/frontier.webp')} alt=""/>
            </div>
            <section className="rpg-lobby-form rpg-entry-form">
              <div className="rpg-entry-heading"><h1>{copy({ja:'オンラインの部屋を作る',en:'Create an online room',hi:'オンラインのへやをつくる'},languageMode)}</h1></div>
              <label>{copy({ja:'冒険者の名前',en:'Adventurer’s name',hi:'ぼうけんしゃのなまえ'},languageMode)}<input value={name} maxLength={16} autoComplete="nickname" onChange={e=>setName(e.target.value)}/></label>
              {fixedTransport&&<p>{workshopOnline?L('クリエイトモード','Create Mode','クリエイトモード'):earthDraft?.project.name} · {L('協力・制限時間なし','Co-op · No time limit','きょうりょく・じかんせいげんなし')}</p>}
              {!fixedTransport&&<div className="rpg-entry-options">
                <label>ゲームモード<select value={gameMode} onChange={e=>setGameMode(e.target.value as World['gameMode'])}><option value="COOP">協力</option><option value="BATTLE_ROYALE">バトルロイヤル</option></select></label>
                <label>制限時間<select value={timeLimitMinutes} onChange={e=>setTimeLimitMinutes(Number(e.target.value))}><option value={0}>制限時間なし</option>{[5,15,30,60,90,120,180].map(n=><option key={n} value={n}>{n} min</option>)}</select></label>
              </div>}
              {!fixedTransport&&<TransportPicker game="online" value={transport} onChange={setTransport} disabled={busy} languageMode={languageMode}/>}
              <button className="rpg-join-button" disabled={busy||!name.trim()} onClick={()=>start('create')}>{busy?L('接続中…','Connecting…','せつぞくちゅう…'):L('オンラインの部屋を作る','Create an online room','オンラインのへやをつくる')}</button>
              <small>{fixedTransport?(transport==='server'?L('サーバー通信（β）','Server connection (beta)','サーバーつうしん（ベータ）'):L('少人数向けのホスト通信。ホストの画面を開いたまま遊んでください。','Peer hosting for small groups. Keep the host’s game open.','すくないにんずうむけです。ホストは ゲームをひらいたまま あそんでね。')):'ホスト通信は少人数向け。サーバー通信はbeta・大人数非推奨。'}</small>
            </section>
          </div>
        ) : !world.started || !preparationComplete ? (
          <main className="rpg-waiting-lobby">
            <section className="rpg-waiting-panel">{world.creativeScenario&&<p role="status" data-rpg-creative-room-rules>{L("素材","Materials","そざい")}: {materialRuleLabel} · {L("飛行","Flight","ひこう")}: {world.creativeScenario.rules.allowFlight?L("あり","Allowed","あり"):L("なし","Off","なし")} · {world.creativeScenario.rules.allowBuild?L("建築可","Building allowed","つくれる"):L("建築不可","Building off","つくれない")} · {world.creativeScenario.rules.allowBreak?L("破壊可","Breaking allowed","こわせる"):L("破壊不可","Breaking off","こわせない")}</p>}<div className="rpg-room-actions">{room.current?.host&&!world.started&&onChooseProblems&&<button onClick={onChooseProblems}>問題の設定</button>}{onChooseCharacter&&<button className="rpg-primary" onClick={onChooseCharacter}>{player.id ? "編と主人公を選び直す" : "主人公を選ぶ"}</button>}</div>
              <div className="rpg-waiting-heading">
                <div>
                  <h1>{world.earthProject||world.earthTerrain||world.creative?worldTitle:'ROOM'}</h1>
                  <p>ホストが開始すると、全員でワールドへ移動します。</p>
                </div>
                <strong>{members.length} / 40</strong>
              </div>
              <div className="rpg-waiting-roster" aria-label="部屋の参加者">
                <h2>参加者</h2>
                <ul>
                  {members.map((member) => (
                    <li key={member.id}>
                      <span className="rpg-waiting-dot" style={{ background: `hsl(${member.color * 60}, 58%, 63%)` }} />
                      <span className="online-member-name">{member.name}</span>
                      {member.id === (world.hostId??Object.keys(world.players)[0]) && <small>ホスト</small>}
                      {member.id === selfId && <small>あなた</small>}{member.spectator && <small>観戦モード</small>}
                    </li>
                  ))}
                  {members.length < 2 && <li className="rpg-waiting-empty">ひとりで開始して、後から仲間を招待できます。</li>}
                </ul>
              </div>
              {roomCode && (
                <div className="rpg-waiting-invite">
                  <span>ROOM <strong className="rpg-room-code">{roomCode}</strong></span>
                  <button className="rpg-invite-button" onClick={copyInviteUrl}>
                    {inviteCopied ? <Check size={14} /> : <Copy size={14} />}
                    {inviteCopied ? "コピーしました" : "招待URLをコピー"}
                  </button>
                </div>
              )}
              {room.current?.host ? (
                <div className="rpg-waiting-start-area">
                  {!world.started&&!world.earthTerrain&&!world.creativeScenario&&world.gameMode==='COOP'&&<button type="button" aria-pressed={!!world.codeLabClassroom}
                    onClick={()=>room.current?.send({type:'code-lab',command:'classroom-mode',enabled:!world.codeLabClassroom})}>
                    {L('Code Labの授業ワールド','Code Lab classroom world','Code Labの じゅぎょうワールド')}
                  </button>}
                  <button
                    className="rpg-primary rpg-start-adventure"
                    disabled={busy || !preparationComplete}
                    onClick={() => room.current?.send({ type: "rpg-start" })}
                  >
                    {world.codeLabClassroom?L('授業を開始','Start class','じゅぎょうを はじめる'):L('ゲーム開始','Start game','ゲームかいし')}
                  </button>
                  <p>{!preparationComplete ? "主人公・レリック・ご褒美カードを選んで準備を整えよう。" : "ひとりで開始して、後から仲間を招待できます。"}</p>
                </div>
              ) : (
                <p className="rpg-waiting-host-message">{world.codeLabClassroom?L('教員が授業を開始するまでお待ちください。',
                  'Waiting for the teacher to start class.','せんせいが じゅぎょうを はじめるまで まとう。'):'ホストの開始を待っています。'}</p>
              )}
            </section>
            {!world.started && <WaitingHomeDash
              problemMode={(adventureSetup?.mode || "MIXED") as GameMode}
              problemModePool={adventureSetup?.modePool}
              answerMode={adventureSetup?.answerMode}
              assignment={adventureSetup?.assignment}
              languageMode={languageMode}
            />}
          </main>
        ) : (
          <>
            <div className="rpg-game-grid">
              <section className="rpg-exploration" inert={atlasOpen||compact&&!!detail?true:undefined}>
                {compact&&<div className="rpg-compact-hud" aria-label="冒険の重要情報">
                  <button className="rpg-compact-menu" aria-label="部屋と操作の詳細" onClick={()=>openDetail('menu')}><Compass size={19}/><span className="rpg-desktop-title">{worldTitle}</span></button>
                  <button className="rpg-compact-health" aria-label="プレイヤーの状態" onClick={()=>openDetail('player')}><Heart size={15}/><span>HP <b>{hudHp}/{hudMaxHp}</b><i><em style={{width:`${Math.max(0,Math.min(100,hudHp/Math.max(1,hudMaxHp)*100))}%`}}/></i></span></button>
                  {energyButton}
                  {!world.creative&&<><button className="rpg-compact-clock" aria-label="制限時間と冒険の目標" onClick={()=>openDetail('goal')}><Clock size={15}/><b>{world.timeLimitMinutes===0?'∞':`${Math.floor((remainingSeconds||0)/60)}:${String((remainingSeconds||0)%60).padStart(2,'0')}`}</b></button>
                  <button className="rpg-compact-members" aria-label="参加者とチーム" onClick={()=>openDetail('team')}><Users size={16}/><span>{members.length}/40</span></button></>}
                </div>}

                <div className="rpg-map-title">
                  <h1>{worldTitle}</h1>{!compact&&energyButton}<span>{world.creative?creativeMaterialsBadge:world.gameMode === "BATTLE_ROYALE" ? "バトルロイヤル" : "協力"}</span>
                  {!world.creative&&<span>
                    戦闘勝利 {watched?.completedBattles || 0}
                    {remainingSeconds !== null && (
                      <strong className="rpg-time-limit" aria-label="制限時間">
                        {Math.floor(remainingSeconds / 60)}:{String(remainingSeconds % 60).padStart(2, "0")}
                      </strong>
                    )}
                  </span>}
                </div>
                <div className="rpg-map-container" data-earth-driving={roadMounted||undefined}>{!spectating&&!world.creative&&<button className="rpg-season-badge" onClick={()=>setDetail('town')}>{copy(SEASONS[calendar(world).season],languageMode)} {calendar(world).date} · {trans('暮らし',languageMode)}</button>}{incomingRequest&&!me.life?.indoors&&<button className="rpg-social-invite" onClick={()=>openDetail('social')}>{incomingRequest.kind==='cohabit'?'同居のお誘い':'結婚のお申し込み'}</button>}{talkLine&&<div className="rpg-social-bubble" aria-live="polite"><b>{talkLine.speaker==='player'?'あなた':world.players[talkLine.speaker]?.hero?.name||world.players[talkLine.speaker]?.name||(residentsOf(world).find(r=>r.id===talkLine.speaker)?copy(residentsOf(world).find(r=>r.id===talkLine.speaker)!.name,languageMode):world.town?.people[talkLine.speaker]?.name)}</b>{socialLineText(talkLine,languageMode)}</div>}
                  {world.creative&&world.creativeScenario?.rules.allowFlight!==false&&!spectating&&!overview&&!me.life?.indoors&&world.roadVehicle?.riderId!==me.id&&<div className="rpg-season-badge rpg-creative-controls">
                    <button type="button" aria-pressed={!!me.creativeFlight} disabled={!latest.current.active}
                      {...multiTouchAction(()=>{destination.current=null;walkingRoute.current=[];room.current?.send({type:'voxel-creative-flight'});})}>
                      {me.creativeFlight?L('着地','Land','ちゃくち'):L('飛行','Fly','ひこう')}
                    </button>
                    {me.creativeFlight&&prefs.mapView==='2D'&&<>
                      <FlightVerticalButton label={L('上昇','Ascend','じょうしょう')} disabled={!latest.current.active} onStep={()=>room.current?.send({type:'voxel-jump'})}>↑</FlightVerticalButton>
                      <FlightVerticalButton label={L('下降','Descend','かこう')} disabled={!latest.current.active} onStep={()=>room.current?.send({type:'voxel-dive'})}>↓</FlightVerticalButton>
                    </>}
                    {me.creativeFlight&&<span>Y {Math.round(me.position3D?.y??0)}</span>}
                  </div>}
                  {active && !labOpen && (
                    <WorldCanvas key={viewedWorld?.dimensionId??'surface'} inputBlocked={!latest.current.active||hasActivityDialog} onEnergyRequest={requestEnergy} onVoxelAction={spectating?undefined:action=>{if(latest.current.active&&!interactionBlocked)room.current?.send(action);}} paused={!courseIntro&&(!!residentTarget||!!storySiteId||!!roamingNpcSiteId)} courseCinematic={cinematics} facing={facing} onFacing={turn}
                      world={viewedWorld??world}
                      labGame={spectating?undefined:introMarkers??coursePreview??personalGame}
                      selfId={spectating ? spectators.target || selfId : selfId}
                      overview={!courseIntro&&overview}
                      languageMode={languageMode}
                      visualTheme={previewTheme}
                      onPlayer={spectating ? undefined : id=>{setSelectedPeer(id);if(compact)openDetail('team');}}
                      onTile={(x, y) => {
                        if(prefs.mapView==='3D'||usingTransport||me.creativeFlight)return;
                        if (!prefs.tapMove||settingsOpen||cityOpen||farmOpen||!latest.current.active || spectating || lifeOpen || me.life?.indoors || me.life?.work) return;
                        if(me.position3D&&(me.position3D.surface2D||!legacyRegion(me.position3D.x,me.position3D.z))){const route=findLandscapeRoute(world,me,x,y);walkingRoute.current=route;destination.current=route.at(-1)||null;return;}
                        const tile=y*WIDTH+x;
                        if(Math.abs(me.x-x)+Math.abs(me.y-y)<=2 && (world.tiles[tile]==='water'||natureAt(world,tile)&&resourceReady(world,tile))){destination.current=null;if(compact)quickGather(tile);else{setLifeTarget(tile);setLifeOpen(true);}return;}
                        const route=findWalkingRoute(world,me.x,me.y,x,y);
                        walkingRoute.current=route;
                        destination.current=route.at(-1)||null;
                      }}
                    />
                  )}
                  {!spectating&&world.gameMode==='COOP'&&!world.ended&&!me.life?.indoors&&
                    <button ref={labEntry} type="button" className="rpg-code-lab-entry"
                      disabled={!!world.creativeScenario} aria-keyshortcuts="C" title="C" onClick={openLab}>Code Lab</button>}
                  {(!labOpen||courseIntro)&&course&&sharedWorld&&!spectating&&!me.life?.indoors&&
                    <CourseHud world={sharedWorld} course={course} player={me} now={clockNow} t={L} send={action=>room.current?.send(action)}/>}
                  {!labOpen&&!coursePreview&&personalGame&&!spectating&&<div className="rpg-code-lab-game" role="status">
                    ★ {personalGame.score} · {personalGame.outcome==='won'?L('クリア','Complete','できた！'):
                      personalGame.outcome==='lost'?L('終了','Finished','おしまい'):Math.max(0,Math.ceil((personalGame.endsAt-Date.now())/1000))+' s'}
                  </div>}
                  {!spectating && active && !world.ended && !heroOpen && me.life?.indoors && <HomeRoom onEncounter={openResident} musicActive={active&&!interactionBlocked&&!me.nativeScene} onBuilder={()=>setHeroOpen(true)} onMemory={updateMemory} world={world} selfId={selfId} languageMode={languageMode} send={a=>{destination.current=null;room.current?.send(a);}}/>}
                  {!spectating && (lifeOpen||!compact&&!!me.life?.work) && !(compact&&me.life?.work) && !me.life?.indoors && <LifePanel mapView={prefs.mapView} musicActive={active&&!interactionBlocked&&!me.nativeScene} initialTab={lifeInitialTab} world={world} selfId={selfId} target={lifeTarget} languageMode={languageMode} onEnergyRequest={requestEnergy} send={a=>{destination.current=null;room.current?.send(a);}} onCity={()=>{setLifeOpen(false);setCityOpen(true);}} onClose={()=>{setLifeOpen(false);setLifeInitialTab(undefined);}} onTrack={(x,y)=>{const route=findWalkingRoute(world,me.x,me.y,x,y);walkingRoute.current=route;destination.current=route.at(-1)||null;setLifeOpen(false);}}/>}
                  <button className="rpg-settings-map-button" aria-label={trans("RPG設定",languageMode)} onClick={()=>setSettingsOpen(true)}>⚙</button>
                  {compact&&<button className="rpg-compact-message" onClick={()=>openDetail('menu')} aria-label="メッセージの詳細"><span>{watched?.message}</span><MoreHorizontal size={15}/></button>}
                  <button className="rpg-view-switch" aria-label="2D / 3D" onClick={()=>{if(prefs.mapView==='3D')room.current?.send({type:'voxel-snap',preserveHeight:true});updateRpgPreferences({mapView:prefs.mapView==='3D'?'2D':'3D'});}}>{prefs.mapView==='3D'?'3D':'2D'}</button>
                  <div className="rpg-map-tools">
                    {!spectating&&!dimension&&<button onClick={()=>{setDetail(null);setLifeOpen(false);setFarmOpen(true);}}>🌱 {trans("農園・牧場",languageMode)}</button>}
                    {world.city&&!spectating&&<button onClick={()=>setCityOpen(true)}>🏙 {trans('都市運営',languageMode)}</button>}
                    {!spectating&&!dimension && <button onClick={openLife}>🪓 {me.life?.indoors?'家とミニゲーム':'採取・クラフト'}</button>}
                    <button onClick={() => world.earthProject?setAtlasOpen(true):setOverview(!overview)}>
                      <Map size={16} />
                      {world.earthProject?L('地球ワールド地図','Earth World map','ちきゅうワールドのちず'):overview?"自分の近く":"全体マップ"}
                    </button>
                    <span>{viewedWorld?.dimensionId?realmName(viewedWorld.dimensionId,languageMode):trans(watched?.position3D&&!legacyRegion(watched.position3D.x,watched.position3D.z)?LANDSCAPE_BIOME_NAMES[landscapeEnvironment(world.seed,watched.position3D.x,watched.position3D.z).biome]:biomeAt(watched?.x??me.x,watched?.y??me.y).name,languageMode)}</span>
                  </div>
                  {!spectating&&roadMounted&&<RoadPedals key={prefs.mapView} languageMode={languageMode} hold={holdRoadPedal}
                    disabled={!active||interactionBlocked||courseIntro||settingsOpen||cityOpen||farmOpen||lifeOpen||!!detail||!!residentTarget||!!storySiteId||!!roamingNpcSiteId||hasActivityDialog}/>}
                  {!spectating && <div className="rpg-map-bottom">
                    <div className="rpg-movement-controls">{prefs.mapView==='3D'&&!overview&&<div className="rpg-turn-controls"><button aria-label="↶" disabled={!latest.current.active} {...multiTouchAction(()=>turn(facing-1))}>↶</button><span>{["N","E","S","W"][Math.round(facing)%4]}</span><button aria-label="↷" disabled={!latest.current.active} {...multiTouchAction(()=>turn(facing+1))}>↷</button></div>}<span className="rpg-desktop-hint">WASD / 矢印キーで移動 · E 調べる{world.gameMode==='COOP'&&!world.creativeScenario&&L(' · C Code Lab · Enter チャット',' · C Code Lab · Enter chat',' · C Code Lab · Enter チャット')}{me.creativeFlight&&L(' · Shift+C 下降',' · Shift+C Descend',' · Shift+C かこう')}</span><TouchPad driveInput={roadMounted?setDriveTouch:undefined} flight={!!me.creativeFlight} disabled={courseIntro||!!residentTarget||settingsOpen||cityOpen||farmOpen||!active||interactionBlocked||!!fishing.result||!!detail||lifeOpen||!!me.life?.indoors||!!me.life?.work||!!storySiteId||!!roamingNpcSiteId||hasActivityDialog} onMove={move} languageMode={languageMode}/></div>
                    <div className="rpg-map-actions">
                     {!overview&&room.current?.isLocalRoadVehicleWorld()&&<RoadVehicleDock world={world} player={me} languageMode={languageMode} disabled={!latest.current.active||hasActivityDialog} send={command=>{destination.current=null;walkingRoute.current=[];return room.current?.roadVehicleCommand(command)??false;}}/>}
                    {!dimension&&LANDMARKS.some(l=>Math.hypot(l.x-(me.position3D?.x??me.x),l.z-(me.position3D?.z??me.y))<Math.max(l.width,l.depth)/2+6)&&<button className="rpg-landmark-action" {...multiTouchAction(()=>room.current?.send({type:'voxel-landmark'}))}>🧭 {trans('調べる',languageMode)}</button>}

                    {!spectating&&!me.life?.indoors&&(!me.position3D||legacyRegion(me.position3D.x,me.position3D.z))&&nearbyResidents(world,me).length>0&&<div className="rpg-resident-quick" aria-label={trans('近くの住人',languageMode)}>{nearbyResidents(world,me).map(r=><button key={r.id} disabled={!latest.current.active} {...multiTouchAction(()=>openResident(r.id))}><img src={assetUrl(residentAppearance(world,r.id,r.portrait))} alt=""/><span>{copy(r.name,languageMode)}<small>{trans('話しかける',languageMode)}</small></span></button>)}</div>}
                    {!spectating&&!dimension&&<FarmQuickActions world={world} selfId={selfId} languageMode={languageMode} disabled={!latest.current.active} send={a=>{destination.current=null;walkingRoute.current=[];room.current?.send(a);}} onOpen={()=>{setDetail(null);setLifeOpen(false);setFarmOpen(true);}}/>}

                    {!spectating&&!me.life?.indoors&&nearbyFlowers(world,me).length>0&&<div className="rpg-flower-quick" aria-label={trans('近くの花',languageMode)}>{nearbyFlowers(world,me).slice(0,3).map(({tile,flower})=><button key={tile} disabled={!quickReady||!active||interactionBlocked||!!me.life?.work||lifeOpen||!!detail||!!storySiteId||!!roamingNpcSiteId||hasActivityDialog||energyOf(me.life)<1} {...multiTouchAction(()=>room.current?.send({type:'town-flower-pick',tile}))} aria-label={copy(flower.name,languageMode)+' '+trans('花を摘む',languageMode)}><FlowerSprite id={flower.id}/><span>{trans('花を摘む',languageMode)}<small> −1</small></span></button>)}</div>}
                    {!spectating&&!me.life?.indoors&&!detail&&!lifeOpen&&!farmOpen&&!cityOpen&&<VoxelRoomPanel active={active&&!interactionBlocked} world={world} selfId={selfId} facing={prefs.mapView==='3D'?facing:lastDirection.current.dx===1?1:lastDirection.current.dx===-1?3:lastDirection.current.dy===1?2:0} languageMode={languageMode} send={a=>room.current?.send(a)}/>}
                    {!spectating&&!me.life?.indoors&&me.life?.hoe&&<button className="rpg-till-quick" disabled={!active||interactionBlocked||!!detail||lifeOpen||!!me.life?.work} {...multiTouchAction(()=>{if(energyOf(me.life)<farmTillCost(world,me)){requestEnergy();return;}const d=prefs.mapView==='3D'?relativeMove(0,-1,facing):lastDirection.current;const step=Math.abs(d.dx)>Math.abs(d.dy)?{dx:Math.sign(d.dx),dy:0}:{dx:0,dy:Math.sign(d.dy)};room.current?.send({type:'farm-till',...step});})}>🌱 {trans('耕す',languageMode)} −{farmTillCost(world,me)}</button>}
                    {compact&&quickTiles.length>0&&<div className="rpg-quick-resources" role="group" aria-label="近くの採取">{!energyButton&&<button className="rpg-energy-button" disabled={!onEnergyRequest||!active||interactionBlocked||!!me.life?.work||lifeOpen||!!detail||!!storySiteId||!!roamingNpcSiteId||hasActivityDialog} {...multiTouchAction(requestEnergy)}><Zap size={14}/><b>{energyOf(me.life)}/{GATHER_ENERGY_MAX}</b><span>問題で回復</span></button>}<div>{quickTiles.map(tile=>{const fish=world.tiles[tile]==='water',node=natureAt(world,tile),label=fish?'川釣り':node!.name;return <button key={tile} disabled={!quickReady||!active||interactionBlocked||!!me.life?.work||lifeOpen||!!detail||!!storySiteId||!!roamingNpcSiteId||hasActivityDialog} aria-label={label} title={label} {...multiTouchAction(()=>quickGather(tile))}>{fish?<FishingFrame index={0}/>:<LifeSprite index={node!.sprite}/>}<span>{fish?'釣り':node!.rock?'採掘':'採取'}</span><small>−{gatherCost(world,me,fish)}</small></button>;})}</div></div>}
                    {near && (
                      <button className="rpg-interact" {...multiTouchAction(interact)}>
                        <span>
                          <strong>{displaySiteName(near)}</strong>
                          <small>
                            {siteUnavailable(world, me, near) || "E 調べる"}
                          </small>
                        </span>
                      </button>
                    )}
                    </div>
                  </div>}
                </div>
                {compact&&<nav className="rpg-compact-dock" aria-label="冒険メニュー">
                  {!spectating&&!dimension&&<button disabled={!active||interactionBlocked} {...multiTouchAction(openLife)}><Axe size={19}/><span>採取</span></button>}
                  {!spectating&&!dimension&&<button className="rpg-farm-dock" aria-label={trans('農園・牧場・ペット',languageMode)} aria-haspopup="dialog" disabled={!active||interactionBlocked} {...multiTouchAction(()=>{setDetail(null);setLifeOpen(false);setFarmOpen(true);})}><Sprout size={19} aria-hidden="true"/><span>{trans('農園',languageMode)}</span></button>}
                  <button aria-pressed={overview} {...multiTouchAction(()=>world.earthProject?setAtlasOpen(true):setOverview(!overview))}><Map size={19}/><span>{world.earthProject?L('地図','Map','ちず'):overview?'近く':'全体'}</span></button>
                  {!world.creative&&<><button aria-haspopup="dialog" {...multiTouchAction(()=>openDetail('team'))}><Users size={19}/><span>仲間</span></button>
                  <button aria-haspopup="dialog" {...multiTouchAction(()=>openDetail('event'))}><Sparkles size={19}/><span>イベント</span><small>{world.activities.event.progress}/{world.activities.event.target}</small></button></>}
                  {!spectating&&<button aria-haspopup="dialog" {...multiTouchAction(()=>openDetail('journal'))}><BookOpen size={19}/><span>手帳</span></button>}
                  <button aria-haspopup="dialog" {...multiTouchAction(()=>openDetail('menu'))}><MoreHorizontal size={19}/><span>詳細</span></button>
                </nav>}
                <div className="rpg-map-caption">
                  {spectating ? '8秒ごとにランダム切替' : 'WASD / 矢印キーで移動 · E 調べる · マップをタップして移動'}
                </div>
              </section>
              {!spectating && storySiteId && active && world.sites.some(s=>s.id===storySiteId && distance(s,me)<=2) && <StoryDialog languageMode={languageMode} site={world.sites.find(s=>s.id===storySiteId)!} player={me} send={action=>room.current?.send(action)} onClose={()=>setStorySiteId(null)} />}
              {!spectating && roamingNpcSiteId && active && world.sites.some(s=>s.id===roamingNpcSiteId && s.kind==='npc' && distance(s,me)<=2) && <RoamingNpcDialog world={world} languageMode={languageMode} site={world.sites.find(s=>s.id===roamingNpcSiteId)!} player={me} pending={npcChoicePending} blockedReason={siteUnavailable(world,me,world.sites.find(s=>s.id===roamingNpcSiteId)!)} onChoose={choiceId=>{setNpcChoicePending(true);room.current?.send({type:'npc-event-choice',siteId:roamingNpcSiteId,choiceId});}} onClose={()=>{setRoamingNpcSiteId(null);setNpcChoicePending(false);}} />}
              <aside ref={detailRef} className={`rpg-sidebar ${compact?'rpg-detail-sheet':''}`} hidden={compact&&!detail} data-detail={detail||undefined} role={compact&&detail?'dialog':undefined} aria-modal={compact&&detail?true:undefined} aria-label={compact&&detail?'冒険の詳細':undefined} onKeyDown={detailKeyDown}>
            {compact&&detail&&<><header className="rpg-detail-heading"><h2>{detailKeys.find(([id])=>id===detail)?.[1]}</h2><button className="rpg-detail-close" aria-label="マップに戻る" onClick={()=>setDetail(null)}><X size={20}/><span>マップに戻る</span></button></header><nav className="rpg-detail-tabs" aria-label="詳細の切り替え">{detailKeys.filter(([id])=>!spectating||!['journal'].includes(id)).map(([id,label])=><button key={id} aria-pressed={detail===id} onClick={()=>setDetail(id)}>{label}</button>)}</nav></>}
                <div className="rpg-sidebar-content">{!spectating&&(!compact||detail==='town')&&<TownPanel onEncounter={openResident} onTrack={id=>{const pos=residentPosition(world,id);setDetail(null);walkingRoute.current=findWalkingRoute(world,me.x,me.y,pos.x,pos.y);destination.current=walkingRoute.current.at(-1)||null;}} onEnergyRequest={requestEnergy} world={world} selfId={selfId} languageMode={languageMode} send={sendTownAction}/>}{!spectating&&<SocialPanel languageMode={languageMode} world={world} selfId={selfId} send={a=>room.current?.send(a)} onBuilder={()=>setHeroOpen(true)} onMemory={updateMemory}/>}<p role="alert">{socialError}</p>
                {!spectating && <div data-rpg-panel="journal"><StoryJournal world={world} languageMode={languageMode} player={me} onTrack={(x,y)=>{const route=findWalkingRoute(world,me.x,me.y,x,y);walkingRoute.current=route;destination.current=route.at(-1)||null;setStorySiteId(null);if(compact)setDetail(null);}} /><CreatureJournal world={world} player={me} languageMode={languageMode}/></div>}
                {!world.creative&&<><ActivitiesPanel display="cards" languageMode={languageMode} world={world} selfId={selfId} selectedPeer={selectedPeer} send={action => { destination.current = null; room.current?.send(action); }} />
                <section data-rpg-panel="goal" className="rpg-objective">
                  <h2>
                    <Crown />
                    魔王城へ
                  </h2>
                  <p>6地域の試験官を倒し、魔王城へ挑もう。</p>
                  {world.sites
                    .filter((s) => s.kind === "guardian" || s.kind === "boss")
                    .map((s) => (
                      <p key={s.id}>
                        {s.name}：
                        {s.cleared
                          ? "討伐済み"
                          : s.nativeInitialized
                            ? `${s.hp} / ${s.maxHp}`
                            : "未挑戦"}
                      </p>
                    ))}
                </section></>}
                <BuildingGoalsPanel world={world} selfId={selfId} languageMode={languageMode} disabled={spectating||world.ended||!!me.life?.indoors} onSurvey={()=>room.current?.send({type:'voxel-building-survey'})}/>
                {!spectating && <><section data-rpg-panel="player" className="rpg-player-panel">
                  <h2>{me.name}</h2>
                  <p>
                    HP {player.currentHp} / {player.maxHp}
                  </p>
                  <p>
                    コイン {player.gold} · デッキ {player.deck.length}
                  </p>
                  <p>
                    町・休憩所・？イベントは、各場所で戦闘3勝につき1回利用できます。
                  </p>
                  <p>宝箱は各プレイヤーにつき1回です。</p>
                </section>
                <section data-rpg-panel="team" className="rpg-player-panel"><button onClick={()=>openDetail('social')}>主人公と交流</button>
                  <h2>
                    <Users />
                    チーム
                  </h2>
                  <button
                    className={`rpg-team-action ${
                      me.team
                        ? "rpg-team-action--leave"
                        : "rpg-team-action--publish"
                    }`}
                    onClick={() =>
                      room.current?.send({
                        type: "team",
                        target: me.team ? null : selfId,
                      })
                    }
                  >
                    {me.team ? "チームを離れる" : "チームを公開する"}
                  </button>
                  <p>近くのチームメンバー1人につき、戦闘開始時の攻撃力+2。</p>
                  <div className="rpg-team-member-list">
                    {members
                      .filter((p) => p.id !== selfId)
                      .map((p) => (
                        <div className="rpg-team-member-row" key={p.id}>
                          <span>
                            {p.name}
                            {p.nativeScene ? " · 探索中" : ""}
                          </span>
                          {p.team && p.team !== me.team && (
                            <button
                              className="rpg-team-join-button"
                              onClick={() =>
                                room.current?.send({ type: "team", target: p.id })
                              }
                            >
                              参加
                            </button>
                          )}
                        </div>
                      ))}
                  </div>
                </section>
                </>}
                {compact&&spectating&&<section data-rpg-panel="player" className="rpg-player-panel"><h2>{watched?.name||'ホスト観戦'}</h2><p>HP {hudHp} / {hudMaxHp}</p><p>コイン {watched?.gold||0} · 戦闘勝利 {watched?.completedBattles||0}</p></section>}
                {compact&&spectating&&<section data-rpg-panel="team" className="rpg-player-panel"><button onClick={()=>openDetail('social')}>主人公と交流</button><h2>参加者とチーム</h2>{members.map(p=><p key={p.id}>{p.name} · HP {p.hp}/{p.maxHp}</p>)}</section>}
                {compact&&<section data-rpg-panel="menu" className="rpg-player-panel rpg-room-details"><h2>{worldTitle}</h2><p>{world.gameMode==='BATTLE_ROYALE'?'バトルロイヤル':'協力'} · 戦闘勝利 {watched?.completedBattles||0}</p><p>{biomeAt(watched?.x??me.x,watched?.y??me.y).name}</p><h3>採取エネルギー</h3><p>{energyOf(watched?.life)} / {GATHER_ENERGY_MAX}</p>{!spectating&&<><p>採取1回で1消費、1問正解で2回復。時間では回復しません。</p><button className="rpg-outline" disabled={!onEnergyRequest} onClick={requestEnergy}>問題を解いて回復</button></>}<h3>メッセージ</h3><p>{watched?.message}</p><h3>操作</h3><p>マップをタップして移動。矢印ボタンは押し続けて移動できます。</p><p>施設の近くで「調べる」、素材の近くで「採取」を使いましょう。</p>{spectating&&<><p>8秒ごとにランダム切替</p><button className="rpg-outline" onClick={spectators.next}>次のプレイヤー</button></>}{roomCode?<><p>ROOM <strong className="rpg-room-code">{roomCode}</strong></p><button className="rpg-invite-button" onClick={copyInviteUrl}>{inviteCopied?'コピーしました':'招待URLをコピー'}</button></>:<p>ひとり用 · 通信なし</p>}{!roomCode&&!codeLabAssignment&&<div className="rpg-save-controls"><h3>ワールドの保存</h3><p role="status">{saveStatus||'探索中は30秒ごとに自動保存します。'}</p><button className="rpg-outline" disabled={saving} onClick={()=>void persist()}>ワールドを保存する</button>{onTitle&&<button className="rpg-outline" disabled={saving} onClick={()=>void saveToTitle()}>保存してRPGタイトルへ</button>}</div>}<button className="rpg-outline" onClick={close}>学習ローグへ</button></section>}
                </div>
              </aside>
            </div>
            {compact&&!spectating&&active&&me.life?.work&&<GatherMiniModal key={`${me.life.work.target}:${me.life.work.tile}`} world={world} work={me.life.work} languageMode={languageMode} send={a=>room.current?.send(a)}/>}
            {!spectating&&active&&fishing.result&&!me.life?.work&&<FishingCatch catching={fishing.result} languageMode={languageMode} onContinue={continueFishing} onClose={fishing.close} onBook={()=>{fishing.close();setLifeInitialTab('fishbook');setLifeOpen(true);}}/>}
            {compact&&detail&&<div className="rpg-detail-backdrop" aria-hidden="true" onClick={()=>setDetail(null)}/>}
            {!spectating&&<ActivitiesPanel display="dialogs" languageMode={languageMode} world={world} selfId={selfId} selectedPeer={selectedPeer} send={action=>{destination.current=null;room.current?.send(action);}}/>}
            {atlasOpen&&world.earthProject&&<Suspense fallback={null}><AtlasNavigation world={world} player={me} languageMode={languageMode} onClose={()=>setAtlasOpen(false)}
              onWarp={async(x,z)=>await room.current?.goToEarth(x,z)??false} onRetry={()=>room.current?.retryEarthTerrain()}/></Suspense>}
            <footer className="rpg-footer">
              <p role="status">{watched?.message}</p>
              {world.earthProject&&roomCode&&room.current?.host&&room.current.transport==='host'&&<button className="rpg-outline" disabled={saving} onClick={()=>void persist()}>{L('共同ワールドを保存','Save shared world','きょうどうワールドをほぞん')}</button>}
              {roomCode ? (
                <div className="rpg-room-invite">
                  <span>ROOM <strong className="rpg-room-code">{roomCode}</strong></span>
                  <button
                    className="rpg-invite-button"
                    onClick={copyInviteUrl}
                    title="招待URLをコピー"
                  >
                    {inviteCopied ? <Check size={14} /> : <Copy size={14} />}
                    {inviteCopied ? "コピーしました" : "招待URLをコピー"}
                  </button>
                </div>
              ) : (
                <span>ひとり用 · 通信なし</span>
              )}
            </footer>
            {world.won && world.endReason==='clear' && !spectating && !me.nativeScene && (world.endingProgress?.[selfId]||0)<6 && <CampaignEnding world={world} selfId={selfId} languageMode={languageMode} send={a=>room.current?.send(a)}/>}
            {world.ended && !me.nativeScene && (
              <div className="rpg-overlay">
                <section className="rpg-dialog rpg-clear-dialog">
                  <h1>{world.endReason === "timeout" ? "時間切れ！" : "魔王を倒しました！"}</h1>
                  <p>{world.endReason === "timeout" ? "制限時間が終了しました。" : "みんなの冒険は大成功！"}</p>
                  <div className="rpg-ranking-grid">
                    {rankingDefinitions.map((ranking) => (
                      <section className="rpg-ranking-card" key={ranking.title}>
                        <h2>{ranking.title}</h2>
                        <ol>
                          {rankingRows(rankedMembers, ranking.score).map(
                            ({ player: rankedPlayer, score }, index) => (
                              <li key={rankedPlayer.id}>
                                <span className="rpg-ranking-rank">{index + 1}</span>
                                <span className="rpg-ranking-name">
                                  {rankedPlayer.name}
                                </span>
                                <strong>{score}</strong>
                              </li>
                            ),
                          )}
                        </ol>
                      </section>
                    ))}
                  </div>
                  {world.endReason==='clear'&&<button disabled={(world.campaignVersion===2&&(world.endingProgress?.[selfId]||0)<6)||clockNow<(world.rewardAt||0)||!Object.keys(world.rankingAwards).length||!!me.nativeScene} onClick={()=>{room.current?.send({type:'city-continue'});}}>{trans('街づくりを始める',languageMode)}</button>}
                  <button onClick={close}>学習ローグへ</button>
                </section>
              </div>
            )}
          </>
        )}
        {(error || sceneError) && (
          <div className="rpg-connection-error" role="alert">
            {error || sceneError}
            <button onClick={close}>学習ローグへ</button>
          </div>
        )}
      {residentTarget&&world&&active&&!spectating&&<ResidentScene world={world} selfId={selfId} target={residentTarget} languageMode={languageMode} send={sendTownAction} onEnergyRequest={requestEnergy} talkLine={talkLine} onClose={closeResident} onEvent={id=>{closeResident();setNpcChoicePending(false);setRoamingNpcSiteId(id);}}/>}
      </main>
    </TranslatedUiTree>
  );
}
