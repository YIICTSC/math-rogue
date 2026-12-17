import {FantasiaMarshQuestDialog} from './FantasiaMarshQuestDialog';
import {actMarshQuest,marshQuestCopy,marshQuestTarget,marshQuestWords,MARSH_QUEST_SITES,
  type MarshQuestAction,type MarshQuestState,type MarshQuestSite} from './fantasiaMarshQuest';
import {reedFordState} from './fantasiaReedFord';
import {saltMarshHeight} from './fantasiaRegions';
import {FantasiaTransitDialog} from './FantasiaTransitDialog';
import {nearTransit,transitQuote,TRANSIT_FARE} from './fantasiaTransit';
import {FantasiaHousingDialog,FantasiaHousingHud} from './FantasiaHousingHud';
import {fantasiaHousingAction,type FantasiaHousing,type FantasiaHousingAction,type FantasiaHousingError} from './fantasiaHousing';
import {HOUSE_DOOR,HOUSE_RETURN,HOUSE_INTERIOR_SPAWN,HOUSE_INTERIOR_EXIT,HOUSE_STORAGE} from './fantasiaHousingGeometry';
import {lazy, Suspense, useEffect, useRef, useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import type {LanguageMode} from '../../types';
import {mountFantasiaScene} from './fantasiaScene';
import {FantasiaCaveHud} from './FantasiaCaveHud';
import {advanceCave, type CaveStage} from './fantasiaCave';
import FantasiaRegionHud from './FantasiaRegionHud';
import {HEARTLAND_GATE,SALT_MARSH_GATE,SALT_MARSH_SPAWN,SALT_MARSH_SITES,MARSH_CAVERN_GATE,TIDE_CAVERN_EXIT,TIDE_CAVERN_SPAWN,type FantasiaRegion} from './fantasiaRegions';
import type {FantasiaRuntime, FantasiaSnapshot, FantasiaPosition} from './fantasiaScene';
import {parseFantasiaSave, readFantasiaSaveSlot, writeOwnedFantasiaSave} from './fantasiaSave';
import type {FantasiaSave} from './fantasiaSave';
import titleArt from './gakurodia-title-world.webp';
import {readFantasiaControls,normalizeFantasiaControls,writeFantasiaControls,type FantasiaControls} from './fantasiaControlSettings';
import FantasiaPauseMenu from './FantasiaPauseMenu';
import {CampaignPanels} from './FantasiaCampaignPanels';
import {newFantasiaCampaign, readFieldRecord, restField, withFieldRecord, type FantasiaCampaign} from './fantasiaCampaign';
import {createFieldCombat, type FieldAction, type FieldCombat} from './fantasiaFieldCombat';
import {actWithCompanion} from './fantasiaCompanion';
import {FantasiaLivingDialog} from './FantasiaLivingDialog';
import {initialLivingWorld,livingAction,residentNames,type ResidentId} from './fantasiaLivingWorld';
import {livingPoses,nearestResident} from './fantasiaLivingRoutes';
import {nearbyLivingChest,performLivingAction,type LivingFieldAction} from './fantasiaLivingActions';
import {roadDistance} from './fantasiaEngine';
import {nearestFieldEncounter, type FieldEncounter} from './fantasiaFieldEncounters';
import {FantasiaFieldHud} from './FantasiaFieldHud';
import {fantasiaClockText,FANTASIA_TIME_CYCLE} from './fantasiaTime';
import {nearMountStable} from './mount';
import {discoverAtlas,ATLAS_MARKERS,atlasTravel,atlasBearing,type AtlasState} from './fantasiaAtlas';
import {FANTASIA_HEROES,normalizeFantasiaHero,type FantasiaHero} from './fantasiaHeroes';
import './gakuroFantasia.css';
import {canOpenRuinEncounter,RUIN_SENTINEL_ID,ruinEncounterWords,type RuinVictoryStatus} from './fantasiaRuinEncounter';
import {FantasiaTrainingEntryDialog} from './FantasiaTrainingEntryDialog';
import {canOpenFieldTraining,fieldTrainingWords} from './fantasiaTrainingEntry';
import {FantasiaInnDialog,type InnStatus} from './FantasiaInnDialog';
import {canUseFantasiaInn,fantasiaInnWords,nextFantasiaMorning} from './fantasiaInn';
import {FantasiaFieldJournal,fieldJournalTitle} from './FantasiaFieldJournal';
import {canUnlockWaterDivider,fantasiaDiscoveryTotal,isFantasiaDiscovery,normalizeFantasiaDiscoveries,type FantasiaDiscovery} from './fantasiaDiscoveryIds';
import {FantasiaVillageRequest} from './FantasiaVillageRequest';
import {discoveryCopy,nearbyDiscovery} from './fantasiaDiscoveryPoints';
import {FantasiaSluiceDialog,type SluiceFeedback} from './FantasiaSluiceDialog';
import {canReadWaterDivider} from './fantasiaWaterDivider';
import {canTrySluice,checkSluiceFlow,SLUICE_COMPLETE,sluiceWords,type SluiceChoice,type SluiceTrial} from './fantasiaSluice';
import {FantasiaRuinInscriptionDialog} from './FantasiaRuinInscriptionDialog';
import {advanceVillageRequest,nearbyRequestTarget,requestWords,villageRequest,type RequestAction,type RequestStage,type RequestTarget} from './fantasiaVillageRequestData';

const Training = lazy(() => import('./FantasiaTraining').catch(() => ({default: ({languageMode,onExit,fromExploration}:{languageMode:LanguageMode;onExit:()=>void;fromExploration?:boolean;onRuinVictory?:()=>RuinVictoryStatus}) => {
  const L=choose(languageMode);
  return <section className="gf-screen gf-title"><p role="status">{L('訓練場を開けませんでした。','Training could not open.','くんれんじょうを ひらけませんでした。')}</p>
    <button type="button" onClick={onExit}>{fromExploration?requestWords(fieldTrainingWords.back,languageMode):L('タイトルへ戻る','Return to title','タイトルへ もどる')}</button></section>;
}})));

const choose = (lang: LanguageMode) => (ja: string, en: string, hi: string) =>
  lang === 'ENGLISH' ? en : lang === 'HIRAGANA' ? hi : ja;

const FIELD_REWARD={briar:8,mist:12,slate:16,ember:24} as const;
const earnedCoins=(combat:FieldCombat,enemy:FieldEncounter)=>Math.min(999999-combat.campaign.inventory.coins,FIELD_REWARD[enemy.id]);
type ExploreTarget=RequestTarget|FantasiaDiscovery|'inn'|'training-entry'|'ruin-entry';
type ExploreDialog=ExploreTarget|'journal'|'sluice'|'expedition'|'living'|'owned'|'home-buy'|'home-storage'|'transit'|'marsh-quest';
type HousingNear='door'|'exit'|'storage';
function nearHome(region:FantasiaRegion,s:FantasiaSnapshot):HousingNear|null {
  if(!s.grounded||s.mounted)return null;
  const near=(p:{x:number;z:number},radius:number)=>Math.hypot(s.position.x-p.x,s.position.z-p.z)<=radius;
  if(region==='heartland')return near(HOUSE_DOOR,2.35)?'door':null;
  if(region!=='windward-home')return null;
  return near(HOUSE_INTERIOR_EXIT,1.35)?'exit':near(HOUSE_STORAGE,2.05)?'storage':null;
}
const residentEnglish={mina:'Mina',sora:'Sora',nagi:'Nagi'} as const;
// North is -Z. Update only the ribbon, not the React field tree, while looking around.
function alignWayfinder(ribbon:HTMLDivElement|null, pose:FantasiaSnapshot|null, stage:RequestStage, atlas?:AtlasState,gate?:{x:number;z:number}) {
  if (!ribbon || !pose) return;
  const {x,z,yaw}=pose.position;
  const degrees=yaw*180/Math.PI;
  const heading=((degrees%360)+360)%360;
  ribbon.style.setProperty('--gf-heading',String(heading));
  const destination=gate??(stage==='accepted'?villageRequest.lantern:villageRequest.resident);
  const dx=destination.x-x,dz=destination.z-z;
  const pin=atlas?atlasBearing(atlas,pose.position):null;
  const offset=pin?pin.angle*180/Math.PI:(Math.atan2(dx,-dz)*180/Math.PI-heading+540)%360-180;
  const marker=ribbon.querySelector<HTMLElement>('.gf-bearing');
  if (!marker) return;
  marker.hidden=!pin&&(!gate&&stage==='completed'||Math.hypot(dx,dz)<=2.45);
  marker.dataset.waypoint=String(Boolean(pin));
  marker.style.left=Math.max(4,Math.min(96,50+offset/1.8))+'%';
  marker.dataset.edge=offset < -82?'west':offset>82?'east':'';
}
const directions=['N','NE','E','SE','S','SW','W','NW'];
const exploreTarget=(stage:RequestStage,snapshot:FantasiaSnapshot|null,allowCourt:boolean,allowDivider:boolean):ExploreTarget|null=>
  nearbyRequestTarget(stage,snapshot)??nearbyDiscovery(snapshot,allowCourt,allowDivider)??(canUseFantasiaInn(snapshot)?'inn':canOpenFieldTraining(snapshot)?'training-entry':canOpenRuinEncounter(snapshot)?'ruin-entry':null);

function Player({languageMode, initial, hero, expectedSlot, onExit}: {
  languageMode: LanguageMode; initial: FantasiaSave | null; hero: FantasiaHero; expectedSlot:string|null|undefined; onExit: () => void;
}) {
  const L = choose(languageMode);
  const [region,setRegion]=useState<FantasiaRegion>(initial?.region??'heartland');
  const [housing,setHousing]=useState<FantasiaHousing|null>(initial?.housing??null);
  const housingRef=useRef(housing);
  const [housingNear,setHousingNear]=useState<HousingNear|null>(null);
  const [housingNotice,setHousingNotice]=useState('');
  const [marshQuest,setMarshQuest]=useState<MarshQuestState|undefined>(initial?.marshQuest);
  const marshQuestRef=useRef(marshQuest);
  const [marshQuestSite,setMarshQuestSite]=useState<MarshQuestSite|null>(null);
  const [marshQuestNotice,setMarshQuestNotice]=useState('');
  const questDialogSite=useRef<MarshQuestSite|null>(null);
  const [marshDiscoveries,setMarshDiscoveries]=useState<readonly string[]>(initial?.marshDiscoveries??[]);
  const marshRef=useRef(marshDiscoveries);
  const transitioning=useRef(false);
  const arrival=useRef<{pose:FantasiaSnapshot['position'];view:FantasiaSnapshot['view'];minute:number}|null>(null);
  const [caveStage,setCaveStage]=useState<CaveStage>(initial?.caveStage??0);
  const caveRef=useRef(caveStage);
  const [caveNear,setCaveNear]=useState(false);
  const [cavePoint,setCavePoint]=useState<{x:number;z:number}|undefined>();
  const [riding,setRiding]=useState(false);
  const [stableNear,setStableNear]=useState(false);
  const [fordState,setFordState]=useState<ReturnType<typeof reedFordState>>(null);
  const [transitNear,setTransitNear]=useState(false);
  const [transitNotice,setTransitNotice]=useState('');
  const [regionNear,setRegionNear]=useState(false);
  const [regionPoint,setRegionPoint]=useState<{x:number;z:number}|undefined>();
  const [regionNotice,setRegionNotice]=useState('');
  const discoveryRetry=useRef(0);
  const ribbon = useRef<HTMLDivElement|null>(null);
  const host = useRef<HTMLDivElement>(null);
  const runtime = useRef<FantasiaRuntime | null>(null);
  const latest = useRef<FantasiaSnapshot | null>(null);
  const playLayer = useRef<HTMLDivElement>(null);
  const [settings,setSettings] = useState(readFantasiaControls);
  const settingsRef = useRef(settings);
  const [settingsSaved,setSettingsSaved] = useState(true);
  const pauseRef = useRef(false);
  const [paused,setPaused] = useState(false);
  const requestStage = useRef<RequestStage>(initial?.villageRequest??'offered');
  const conversation = useRef<ExploreDialog|null>(null);
  const [discoveries,setDiscoveries]=useState<readonly FantasiaDiscovery[]>(initial?.discoveries??[]);
  const discoveryRef=useRef(discoveries);
  const [discoverySaveFailed,setDiscoverySaveFailed]=useState(false);
  const journalButton=useRef<HTMLButtonElement>(null);
  const [nearResident,setNearResident]=useState<ResidentId|null>(null);
  const [nearChest,setNearChest]=useState(false);
  const residentFocus=useRef<ResidentId|null>(null);
  const [livingNotice,setLivingNotice]=useState('');
  const [campaign,setCampaign]=useState<FantasiaCampaign|undefined>(initial?.campaign);
  const campaignRef=useRef(campaign);
  const combatRef=useRef<FieldCombat|null>(null);
  const encounterRef=useRef<FieldEncounter|null>(null);
  const lastSprint=useRef(-Infinity);
  const [fieldEnemy,setFieldEnemy]=useState<FieldEncounter|null>(null);
  const [combat,setCombat]=useState<FieldCombat|null>(null);
  const [combatPaused,setCombatPaused]=useState(false);
  const [combatSaveFailed,setCombatSaveFailed]=useState(false);
  const combatPausedRef=useRef(false);
  const [stage,setStage] = useState<RequestStage>(initial?.villageRequest??'offered');
  const [requestSaveFailed,setRequestSaveFailed] = useState(false);
  const [nearby,setNearby] = useState<ExploreTarget|null>(null);
  const [talk,setTalk] = useState<ExploreDialog|null>(null);
  const fieldTraining=useRef(false);
  const ruinVictory=useRef(initial?.ruinVictory);
  const sluiceCompletion=useRef(initial?.sluiceCompletion);
  const sluiceTrial=useRef<SluiceTrial>('light');
  const [trial,setTrial]=useState<SluiceTrial>('light');
  const [sluiceFeedback,setSluiceFeedback]=useState<SluiceFeedback>(null);
  const [inTraining,setInTraining]=useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [snapshot, setSnapshot] = useState<Pick<FantasiaSnapshot, 'location' | 'view' | 'worldMinute' | 'phase' | 'weather'> | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'failed' | null>(null);
  const [knob, setKnob] = useState({x: 0, y: 0});
  const stick = useRef<number | null>(null);
  const swipe = useRef<{id: number; x: number; y: number} | null>(null);
  const sprint = useRef<number | null>(null);
  const saveOwner=useRef(expectedSlot);
  const lastSave = useRef('');
  const innCheckout=useRef<'open'|'used'>('open');
  const [innStatus,setInnStatus]=useState<InnStatus>('offer');
  const failureBack = useRef<HTMLButtonElement>(null);

  const persist = (s:FantasiaSnapshot,minute:number,progress:RequestStage,findings:readonly FantasiaDiscovery[],force=false,firstVictory=ruinVictory.current, completion=sluiceCompletion.current, place:FantasiaRegion=region, regionFindings=marshRef.current,caveProgress=caveRef.current, nextCampaign=campaignRef.current, nextMarshQuest=marshQuestRef.current) => {
    const data: FantasiaSave = {version: 1,...(housingRef.current?{housing:housingRef.current}:{}),...(caveProgress?{caveStage:caveProgress}:{}), position: s.position, view: s.view, worldMinute: Math.floor(minute), ...(hero === 'traveler' ? {} : {hero}), ...(progress==='offered'?{}:{villageRequest:progress}), ...(findings.length?{discoveries:findings}:{}), ...(firstVictory?{ruinVictory:firstVictory}:{}), ...(completion?{sluiceCompletion:completion}:{}), ...(nextCampaign?{campaign:nextCampaign}:{}), ...(place==='heartland'?{}:{region:place}), ...(regionFindings.length?{marshDiscoveries:regionFindings}:{}), ...(nextMarshQuest?{marshQuest:nextMarshQuest}:{})};
    const key=JSON.stringify(data);
    if(!force&&key===lastSave.current&&readFantasiaSaveSlot()===saveOwner.current)return 'saved';
    const result=writeOwnedFantasiaSave(data,saveOwner.current);
    if(result.status==='saved'){lastSave.current=key;saveOwner.current=result.raw;}
    return result.status;
  };
  const save = (progress:RequestStage=requestStage.current,findings=discoveryRef.current) => {
    if(transitioning.current)return null;
    const s=runtime.current?.getSnapshot()??latest.current;
    return s?persist(s,s.worldMinute,progress,findings)==='saved':null;
  };
  const commitCampaign=(next:FantasiaCampaign,advanceMinutes=0,position?:FantasiaPosition)=>{
    const mounted=runtime.current;
    if(!mounted||conversation.current!=='expedition'||document.hidden)return false;
    const previous=campaignRef.current;
    const pose=mounted.getSnapshot(), minute=(pose.worldMinute+advanceMinutes)%FANTASIA_TIME_CYCLE;
    if(position&&(region!=='heartland'||!ATLAS_MARKERS.some(m=>{const p=atlasTravel(next.atlas,m.id,pose,false);return p?.x===position.x&&p.z===position.z;})))return false;
    campaignRef.current=next;
    if(persist(position?{...pose,position}:pose,minute,requestStage.current,discoveryRef.current,true)!=='saved'){
      campaignRef.current=previous;
      return false;
    }
    if(position)mounted.setPausedPosition(position);
    if(advanceMinutes>0)mounted.setPausedWorldMinute(minute);
    setCampaign(next);
    return true;
  };
  const confirmInn = () => {
    const mounted=runtime.current;
    if(!mounted||conversation.current!=='inn'||document.hidden||innCheckout.current!=='open')return;
    const s=mounted.getSnapshot(),next=nextFantasiaMorning(s.worldMinute);
    if(!canUseFantasiaInn(s)||next===null)return;
    const old=campaignRef.current;
    if(old)campaignRef.current=restField(old);
    const result=persist(s,next,requestStage.current,discoveryRef.current,true);
    if(result==='saved')setCampaign(campaignRef.current);
    else campaignRef.current=old;
    if(result==='saved'){
      innCheckout.current='used';
      mounted.setPausedWorldMinute(next);
      setInnStatus('rested');
    }else{
      if(result==='foreign')innCheckout.current='used';
      setInnStatus(result);
    }
  };
  const release = () => {
    const captures=[['.gf-stick',stick.current],['.gf-look',swipe.current?.id??null],['.gf-actionpad button',sprint.current]] as const;
    stick.current = null; swipe.current = null; sprint.current = null;
    for(const [selector,id] of captures){
      const target=playLayer.current?.querySelector(selector);
      if(id!==null&&target?.hasPointerCapture(id)) target.releasePointerCapture(id);
    }
    runtime.current?.clearControls();
    setKnob({x: 0, y: 0});
  };
  const toggleMount=()=>{
    const mounted=runtime.current;
    if(!mounted||region!=='heartland'||transitioning.current||pauseRef.current||conversation.current||combatRef.current||fieldTraining.current||document.hidden)return;
    const s=mounted.getSnapshot();
    const campaign=campaignRef.current;
    const danger=!!nearestFieldEncounter(s.position.x,s.position.z,campaign?readFieldRecord(campaign).defeated:[],7);
    if(mounted.setMounted(!s.mounted,danger)){
      release();
      host.current?.querySelector('canvas')?.focus({preventScroll:true});
    }
  };
  const beginFieldCombat=()=>{
    if(region!=='heartland'||transitioning.current)return;
    const mounted=runtime.current;
    if(!mounted||pauseRef.current||conversation.current||combatRef.current||document.hidden)return;
    const s=mounted.getSnapshot();
    const record=campaignRef.current&&readFieldRecord(campaignRef.current);
    const enemy=nearestFieldEncounter(s.position.x,s.position.z,record?.defeated??[]);
    if(!enemy||!s.grounded||s.mounted)return;
    const concealment=s.phase!=='day'||s.weather==='mist'||roadDistance(s.position.x,s.position.z)>1.5;
    const sneak=concealment&&!s.sprinting&&performance.now()-lastSprint.current>900;
    const state=createFieldCombat(campaignRef.current??newFantasiaCampaign(),enemy.id,{hp:record?.health,mp:record?.focus,sneak});
    encounterRef.current=enemy;combatRef.current=state;setCombat(state);setCombatSaveFailed(false);
    mounted.setPaused(true);
    release();
    if(document.pointerLockElement===host.current?.querySelector('canvas'))document.exitPointerLock?.();
    mounted.setFieldEnemy({x:enemy.x,z:enemy.z,kind:enemy.id,focus:true});
    requestAnimationFrame(()=>playLayer.current?.querySelector<HTMLButtonElement>('[data-field-action="strike"]')?.focus({preventScroll:true}));
  };
  const toggleCombatPause=(value:boolean)=>{
    if(combatRef.current?.status!=='active')return;
    combatPausedRef.current=value;setCombatPaused(value);
    requestAnimationFrame(()=>playLayer.current?.querySelector<HTMLButtonElement>(value?'[data-field-resume]':'[data-field-action="strike"]')?.focus({preventScroll:true}));
  };
  const performFieldAction=(action:FieldAction)=>{
    const old=combatRef.current,enemy=encounterRef.current;
    if(!old||!enemy||old.status!=='active'||combatPausedRef.current||document.hidden)return;
    const next=actWithCompanion(old,action,languageMode);
    if(next===old)return;
    combatRef.current=next;setCombat(next);
    runtime.current?.setFieldEnemy({x:enemy.x,z:enemy.z,kind:enemy.id,action:
      next.status==='won'?'defeat':action==='spell'?'cast':next.dealt>0?'hit':next.taken>0?'attack':'idle',
      sequence:next.turn,focus:true});
    if(next.status!=='active')requestAnimationFrame(()=>playLayer.current?.querySelector<HTMLButtonElement>('[data-testid="fantasia-field-result"] button')?.focus({preventScroll:true}));
  };
  const finishFieldCombat=(discard=false)=>{
    const mounted=runtime.current,next=combatRef.current,enemy=encounterRef.current;
    if(!mounted||!next||!enemy||next.status==='active'||document.hidden)return;
    const s=mounted.getSnapshot(),old=campaignRef.current;
    const recovery=next.status==='lost'?ATLAS_MARKERS.find(m=>m.id==='start'):undefined;
    const position=recovery?{...s.position,x:recovery.x,z:recovery.z}:undefined;
    if(!discard){
      const reward=next.status==='won'?earnedCoins(next,enemy):0;
      const inventory={...next.campaign.inventory,coins:next.campaign.inventory.coins+reward};
      const resolved=withFieldRecord({...next.campaign,inventory},{health:next.hp,focus:next.mp},next.status==='won'?enemy.id:undefined);
      campaignRef.current=next.status==='lost'?restField(resolved):resolved;
      if(persist(position?{...s,position}:s,s.worldMinute,requestStage.current,discoveryRef.current,true)!=='saved'){
        campaignRef.current=old;setCombatSaveFailed(true);return;
      }
      setCampaign(campaignRef.current);
    }
    if(position)mounted.setPausedPosition(position);
    combatRef.current=null;encounterRef.current=null;setCombat(null);setCombatSaveFailed(false);
    combatPausedRef.current=false;setCombatPaused(false);
    mounted.setFieldEnemy(null);mounted.setPaused(false);
    requestAnimationFrame(()=>host.current?.querySelector('canvas')?.focus({preventScroll:true}));
  };
  const setPause = (value: boolean) => {
    const mounted=runtime.current;
    if (!mounted || conversation.current || pauseRef.current === value) return;
    pauseRef.current=value;
    mounted.setPaused(value);
    release();
    if(value){
      save();
      if (document.pointerLockElement === host.current?.querySelector('canvas')) document.exitPointerLock?.();
    }
    setPaused(value);
  };
  const closeRequest = () => {
    if (!conversation.current) return;
    const restoreJournalFocus=conversation.current==='journal'||conversation.current==='expedition';
    const closingSluice=conversation.current==='sluice';
    if(closingSluice) runtime.current?.setSluiceFlow(sluiceCompletion.current?'both':'dry');
    const restoreCanvasFocus=conversation.current==='living'||conversation.current==='owned'||conversation.current==='home-buy'||conversation.current==='home-storage'||conversation.current==='transit'||conversation.current==='marsh-quest'||closingSluice||(conversation.current==='training-entry'||conversation.current==='ruin-entry')&&!fieldTraining.current;
    conversation.current=null;questDialogSite.current=null;residentFocus.current=null;setTalk(null);setRequestSaveFailed(false);setDiscoverySaveFailed(false);
    release();runtime.current?.setPaused(false);
    if(restoreJournalFocus)requestAnimationFrame(()=>journalButton.current?.focus({preventScroll:true}));
    if(restoreCanvasFocus)requestAnimationFrame(()=>host.current?.querySelector('canvas')?.focus({preventScroll:true}));
  };
  const openExploreDialog = (target:ExploreDialog) => {
    const mounted=runtime.current;
    if (!mounted||pauseRef.current||conversation.current||combatRef.current||document.hidden) return;
    if(mounted.getSnapshot().mounted&&(target!=='journal'||!mounted.setMounted(false)))return;
    release();conversation.current=target;mounted.setPaused(true);setTalk(target);
    if(document.pointerLockElement===host.current?.querySelector('canvas'))document.exitPointerLock?.();
    if(target==='inn'){innCheckout.current='open';setInnStatus('offer');}
    if(isFantasiaDiscovery(target)&&!discoveryRef.current.includes(target)){
      const next=normalizeFantasiaDiscoveries([...discoveryRef.current,target],Boolean(ruinVictory.current));
      if(save(requestStage.current,next)){
        discoveryRef.current=next;setDiscoveries(next);
      }else setDiscoverySaveFailed(true);
    }
  };
  const livingAt=(s:FantasiaSnapshot,world=campaignRef.current?.living??initialLivingWorld())=>
    livingPoses(world,s.worldMinute,{...s.position,moving:s.moving}).map(actor=>actor.id==='mina'&&requestStage.current!=='completed'?
      {...actor,x:villageRequest.resident.x,z:villageRequest.resident.z,moving:false,task:'work' as const}:actor);
  const openLiving=(id?:ResidentId)=>{
    if(region!=='heartland'||transitioning.current)return;
    const s=runtime.current?.getSnapshot();
    if(!s||!s.grounded||document.hidden||pauseRef.current||conversation.current||combatRef.current)return;
    if(!id){
      if(!nearbyLivingChest(s.position))return;
      setLivingNotice('');openExploreDialog('owned');return;
    }
    const pose=livingAt(s).find(p=>p.id===id);
    if(!pose||pose.task==='sleep'||!nearestResident([pose],s.position)||
      (id==='mina'&&requestStage.current!=='completed'))return;
    residentFocus.current=id;setLivingNotice('');openExploreDialog('living');
  };
  const applyLiving=(action:'recruit'|'dismiss'|LivingFieldAction)=>{
    const mounted=runtime.current,s=mounted?.getSnapshot(),dialog=conversation.current;
    if(!s||!mounted||!s.grounded||document.hidden||combatRef.current||!(dialog==='living'||dialog==='owned'))return;
    const old=campaignRef.current,current=old??newFantasiaCampaign();
    const actors=livingAt(s,current.living);
    let next:FantasiaCampaign,advance=0,message='';
    if(action==='recruit'||action==='dismiss'){
      const id=residentFocus.current, actor=actors.find(p=>p.id===id);
      if(dialog!=='living'||!id||!actor||actor.task==='sleep'||!nearestResident([actor],s.position)||
        (id==='mina'&&requestStage.current!=='completed'))return;
      const updated=livingAction(current.living,s.worldMinute,{type:action,id});
      if(!updated.ok){setLivingNotice(L('今は同行できません。','They cannot travel with you right now.','いまは いっしょに いけません。'));return;}
      next={...current,living:updated.state};
      message=action==='recruit'?L('同行を始めました。','Your companion joined you.','いっしょに たびを はじめました。'):L('住人は日課に戻りました。','They returned to their daily routine.','じゅうにんは にっかに もどりました。');
    }else{
      if((action==='pay'||action==='service')?dialog!=='living'||residentFocus.current!=='nagi':dialog!=='owned')return;
      const updated=performLivingAction(current,s.worldMinute,s.position,actors,action);
      if(!updated.ok){setLivingNotice(L('今はその操作ができません。','That action is unavailable here.','いまは できません。'));return;}
      next=updated.campaign;advance=updated.minutes;
      const seen=updated.witnesses.map(id=>L(residentNames[id],residentEnglish[id],residentNames[id])).join(L('、',', ','、'));
      message=action==='take'?(seen?L(seen+'が目撃しました。村の帳簿を返せます。',seen+' saw you take it. You can return the ledger.',seen+'が みていました。ちょうぼを かえせます。'):
        L('村の帳簿を預かっています。いつでも返せます。','You are carrying the village ledger. It can be returned.','むらの ちょうぼを もっています。いつでも かえせます。')):
        action==='return'?L('村の帳簿を返しました。','You returned the village ledger.','むらの ちょうぼを かえしました。'):
        action==='pay'?L('弁償しました。','You paid restitution.','べんしょう しました。'):
        L('村の手伝いを終えました。','You finished your village service.','むらの おてつだいを おえました。');
    }
    const minute=(s.worldMinute+advance)%FANTASIA_TIME_CYCLE;
    campaignRef.current=next;
    if(persist(s,minute,requestStage.current,discoveryRef.current,true)!=='saved'){
      campaignRef.current=old;setLivingNotice(L('保存できません。変更は適用していません。','Could not save. The action was not applied.','ほぞんできません。へんこう していません。'));return;
    }
    setCampaign(next);setLivingNotice(message);
    if(advance>0)mounted.setPausedWorldMinute(minute);
    else mounted.setLivingActors(livingAt(s,next.living),Boolean(next.borrowed));
  };
  const openSluice=()=>{
    if(document.hidden||!canReadWaterDivider(runtime.current?.getSnapshot()??null)||!canTrySluice(discoveryRef.current,Boolean(ruinVictory.current)))return;
    sluiceTrial.current='light';setTrial('light');
    setSluiceFeedback(sluiceCompletion.current?'done':null);
    openExploreDialog('sluice');
  };
  const answerSluice=(choice:SluiceChoice)=>{
    const mounted=runtime.current,s=mounted?.getSnapshot();
    if(!mounted||!s||conversation.current!=='sluice'||document.hidden||sluiceCompletion.current||
      !canReadWaterDivider(s)||!canTrySluice(discoveryRef.current,Boolean(ruinVictory.current)))return;
    const current=sluiceTrial.current;
    if(!checkSluiceFlow(current,choice)){setSluiceFeedback(current==='light'?'lightWrong':'heavyWrong');return;}
    if(current==='light'){
      sluiceTrial.current='heavy';setTrial('heavy');setSluiceFeedback('lightOk');
      mounted.setCaveStage(caveRef.current);
      mounted.setSluiceFlow('deep');
      return;
    }
    const result=persist(s,s.worldMinute,requestStage.current,discoveryRef.current,true,ruinVictory.current,SLUICE_COMPLETE);
    if(result!=='saved'){setSluiceFeedback('saveError');return;}
    sluiceCompletion.current=SLUICE_COMPLETE;setSluiceFeedback('done');
    mounted.setSluiceFlow('both');
  };
  const openRequest = () => {
    if(region!=='heartland'||transitioning.current)return;
    const mounted=runtime.current;
    if(!mounted)return;
    const target=exploreTarget(requestStage.current,mounted.getSnapshot(),Boolean(ruinVictory.current),canUnlockWaterDivider(discoveryRef.current,Boolean(ruinVictory.current)));
    if(target&&!(target==='resident'&&requestStage.current==='completed'))openExploreDialog(target);
  };
  const startFieldTraining = () => {
    const mounted=runtime.current,target=conversation.current;
    if(!mounted||fieldTraining.current||document.hidden||(target!=='training-entry'&&target!=='ruin-entry'))return;
    const s=mounted.getSnapshot();
    if(!(target==='ruin-entry'?canOpenRuinEncounter(s):canOpenFieldTraining(s)))return;
    release();fieldTraining.current=true;setInTraining(true);
  };
  const recordRuinVictory = ():RuinVictoryStatus => {
    const s=runtime.current?.getSnapshot();
    if(!s||!fieldTraining.current||conversation.current!=='ruin-entry'||document.hidden)return 'failed';
    if(ruinVictory.current)return 'previous';
    const result=persist(s,s.worldMinute,requestStage.current,discoveryRef.current,true,RUIN_SENTINEL_ID);
    if(result==='saved')ruinVictory.current=RUIN_SENTINEL_ID;
    return result;
  };
  const leaveFieldTraining = () => {
    if(!fieldTraining.current)return;
    fieldTraining.current=false;setInTraining(false);closeRequest();
  };
  const applyRequest = (action:RequestAction) => {
    if(conversation.current!=='resident'&&conversation.current!=='lantern')return;
    const current=runtime.current?.getSnapshot()??null;
    if (nearbyRequestTarget(requestStage.current,current)!==conversation.current) return;
    const next=advanceVillageRequest(requestStage.current,action,current);
    if(next===requestStage.current)return;
    // A quest step is committed only after the same offline v1 slot is writable.
    if(save(next)!==true){setRequestSaveFailed(true);return;}
    setRequestSaveFailed(false);
    requestStage.current=next;setStage(next);setNearby(nearbyRequestTarget(next,current));
    if(action==='accept')closeRequest();
  };
  const updateControls = (input: FantasiaControls) => {
    const next=normalizeFantasiaControls(input);
    settingsRef.current=next;
    setSettings(next);
    setSettingsSaved(writeFantasiaControls(next));
    runtime.current?.setControls(next);
  };

  const travelRegion=(throughCave=false)=>{
    const mounted=runtime.current, s=mounted?.getSnapshot();
    if(!s||!s.grounded||s.mounted||transitioning.current||pauseRef.current||conversation.current||
       combatRef.current||fieldTraining.current||document.hidden)return;
    if(throughCave?(region!=='salt-marsh'&&region!=='tide-cavern'):(region!=='heartland'&&region!=='salt-marsh'))return;
    const gate=throughCave?(region==='salt-marsh'?MARSH_CAVERN_GATE:TIDE_CAVERN_EXIT):
      region==='heartland'?HEARTLAND_GATE:SALT_MARSH_GATE;
    if(Math.hypot(s.position.x-gate.x,s.position.z-gate.z)>(throughCave?3:4))return;
    const dest:FantasiaRegion=throughCave?(region==='salt-marsh'?'tide-cavern':'salt-marsh'):
      region==='heartland'?'salt-marsh':'heartland';
    const pose=dest==='tide-cavern'?TIDE_CAVERN_SPAWN:dest==='salt-marsh'?(throughCave?{...MARSH_CAVERN_GATE,yaw:Math.PI,pitch:-.1}:SALT_MARSH_SPAWN):
      {...HEARTLAND_GATE,yaw:Math.PI,pitch:-.1};
    const minute=(s.worldMinute+(throughCave?2:12))%FANTASIA_TIME_CYCLE;
    if(persist({...s,position:pose},minute,requestStage.current,discoveryRef.current,true,ruinVictory.current,sluiceCompletion.current,dest)!=='saved'){
      setRegionNotice(L('保存できないため、今いる地方に留まります。','Could not save. You stayed in this region.','ほぞんできないため、いまの ばしょに とどまります。'));return;
    }
    finishTravel(dest,s,pose,minute);
  };

  const finishTravel=(dest:FantasiaRegion,s:FantasiaSnapshot,pose:FantasiaPosition,minute=s.worldMinute)=>{
    transitioning.current=true;
    arrival.current={pose,view:s.view,minute};
    release();runtime.current?.setPaused(true);
    if(document.pointerLockElement===host.current?.querySelector('canvas'))document.exitPointerLock?.();
    setCaveNear(false);setCavePoint(undefined);setRegionNear(false);setNearby(null);setNearResident(null);setNearChest(false);setFieldEnemy(null);
    setHousingNear(null);setHousingNotice('');setFordState(null);setTransitNear(false);setTransitNotice('');setMarshQuestSite(null);
    setRegionPoint(undefined);setRegionNotice('');setSaveStatus(null);setStatus('loading');setRegion(dest);
  };

  const safeTransit=(s:FantasiaSnapshot)=>nearTransit(region,s)&&!transitioning.current&&!pauseRef.current&&
    !combatRef.current&&!fieldTraining.current&&!document.hidden&&
    (region!=='heartland'||!nearestFieldEncounter(s.position.x,s.position.z,
      campaignRef.current?readFieldRecord(campaignRef.current).defeated:[],5));

  const openTransit=()=>{
    const s=runtime.current?.getSnapshot();
    if(!s||!safeTransit(s)||conversation.current)return;
    setTransitNotice('');
    openExploreDialog('transit');
  };

  const boardTransit=()=>{
    const s=runtime.current?.getSnapshot();
    if(!s||conversation.current!=='transit'||!safeTransit(s))return;
    const quote=transitQuote(region,s.worldMinute);
    const current=campaignRef.current??newFantasiaCampaign();
    if(!quote||current.inventory.coins<TRANSIT_FARE)return;
    const next={...current,inventory:{...current.inventory,coins:current.inventory.coins-TRANSIT_FARE}};
    if(persist({...s,position:quote.position},quote.arrival,requestStage.current,discoveryRef.current,true,
       ruinVictory.current,sluiceCompletion.current,quote.destination,marshRef.current,caveRef.current,next)!=='saved'){
      setTransitNotice(L('保存できなかったため、料金は引かれていません。','Could not save. You were not charged.','ほぞんできなかったため、コインは へっていません。'));
      return;
    }
    campaignRef.current=next;setCampaign(next);
    conversation.current=null;setTalk(null);
    finishTravel(quote.destination,s,quote.position,quote.arrival);
  };

  const storySite=(s:FantasiaSnapshot,opened?:MarshQuestSite|null):MarshQuestSite|null=>{
    if(region!=='salt-marsh'||!s.grounded||s.mounted||pauseRef.current||combatRef.current||fieldTraining.current||transitioning.current||document.hidden)return null;
    const done=marshQuestRef.current?.phase==='done';
    const target=marshQuestTarget(marshQuestRef.current);
    const options=opened?[opened]:done?(['tower','pier','ford'] as const):target?[target]:[];
    return options.find(site=>{
      const p=MARSH_QUEST_SITES[site];
      return Math.hypot(s.position.x-p.x,s.position.z-p.z)<=3.1;
    })??null;
  };

  const openMarshQuest=()=>{
    const s=runtime.current?.getSnapshot();
    if(!s||conversation.current)return;
    const site=storySite(s);
    if(!site)return;
    questDialogSite.current=site;setMarshQuestNotice('');
    openExploreDialog('marsh-quest');
  };

  const applyMarshQuest=(action:MarshQuestAction)=>{
    const mounted=runtime.current,s=mounted?.getSnapshot(),site=questDialogSite.current;
    if(!mounted||!s||!site||conversation.current!=='marsh-quest'||!storySite(s,site))return;
    const result=actMarshQuest(marshQuestRef.current,site,action);
    if(!result)return;
    const current=campaignRef.current??newFantasiaCampaign();
    if(current.inventory.coins+result.reward>999999){
      setMarshQuestNotice(L('所持コインが上限です。少し使ってから報酬を受け取ってください。','Your coin pouch is full. Spend some coins before claiming your reward.','コインが いっぱいです。すこし つかってから うけとって ください。'));return;
    }
    const next=result.reward?{...current,inventory:{...current.inventory,coins:current.inventory.coins+result.reward}}:current;
    if(persist(s,s.worldMinute,requestStage.current,discoveryRef.current,true,ruinVictory.current,sluiceCompletion.current,region,
       marshRef.current,caveRef.current,next,result.state)!=='saved'){
      setMarshQuestNotice(marshQuestWords(marshQuestCopy.saveFailed,languageMode));return;
    }
    marshQuestRef.current=result.state;setMarshQuest(result.state);
    campaignRef.current=next;setCampaign(next);
    setMarshQuestNotice('');setMarshQuestSite(storySite(s));
    if(result.state.phase==='done')mounted.setMarshQuestOutcome(result.state.route);
    else closeRequest();
  };

  const useHome=()=>{
    const s=runtime.current?.getSnapshot();
    if(!s||transitioning.current||pauseRef.current||conversation.current||combatRef.current||fieldTraining.current||document.hidden)return false;
    const near=nearHome(region,s);
    if(!near)return false;
    setHousingNotice('');
    if(near==='door'&&!housingRef.current){openExploreDialog('home-buy');return true;}
    if(!housingRef.current)return false;
    if(near==='storage'){openExploreDialog('home-storage');return true;}
    const dest=near==='door'?'windward-home':'heartland';
    const pose=near==='door'?HOUSE_INTERIOR_SPAWN:HOUSE_RETURN;
    if(persist({...s,position:pose},s.worldMinute,requestStage.current,discoveryRef.current,true,ruinVictory.current,sluiceCompletion.current,dest)!=='saved'){
      setHousingNotice(L('保存できないため、移動しませんでした。','Could not save, so you stayed here.','ほぞん できないため、いどう しませんでした。'));return true;
    }
    finishTravel(dest,s,pose);
    return true;
  };

  const applyHome=(action:FantasiaHousingAction)=>{
    const s=runtime.current?.getSnapshot();
    if(!s||transitioning.current||pauseRef.current||combatRef.current||fieldTraining.current||document.hidden)return;
    const buying=action.type==='buy',near=nearHome(region,s);
    if(buying?(conversation.current!=='home-buy'||near!=='door'):(conversation.current!=='home-storage'||near!=='storage'))return;
    const previous=campaignRef.current, oldHome=housingRef.current, current=previous??newFantasiaCampaign();
    const result=fantasiaHousingAction(current.inventory,oldHome,action);
    if(result.ok===false){
      const words:Record<FantasiaHousingError,string>={
        invalid:L('変更できませんでした。','Could not apply the change.','へんこう できませんでした。'),
        owned:L('購入済みです。','You already own this home.','もう かっています。'),
        funds:L('コインが足りません。','Not enough coins.','コインが たりません。'),
        'not-owned':L('先に家を購入してください。','Buy the home first.','さきに いえを かってね。'),
        missing:L('その持ち物はありません。','That item is not available.','その もちものは ありません。'),
        equipped:L('装備中の最後の1個は預けられません。','You cannot store the last equipped copy.','そうびしている さいごの 1こは あずけられません。'),
        'storage-full':L('収納がいっぱいです。','The chest is full.','しゅうのうが いっぱいです。'),
        heavy:L('持ち物が重すぎます。','Your pack is too heavy.','もちものが おもすぎます。'),
      };
      setHousingNotice(words[result.error]);return;
    }
    const next={...current,inventory:result.inventory};
    campaignRef.current=next;housingRef.current=result.housing;
    const saved=persist(s,s.worldMinute,requestStage.current,discoveryRef.current,true);
    if(saved!=='saved'){
      campaignRef.current=previous;housingRef.current=oldHome;
      setHousingNotice(saved==='foreign'?L('別の画面でセーブが更新されました。タイトルから再開してください。','Another tab updated this save. Resume from the title.','べつの がめんで ほぞん されました。タイトルから つづけてね。'):
        L('保存できませんでした。持ち物とコインは変わっていません。','Could not save. Your items and coins did not change.','ほぞん できませんでした。もちものと コインは そのままです。'));
      return;
    }
    setCampaign(next);setHousing(result.housing);
    setHousingNotice(buying?L('風待ちの家を購入しました。','You bought Windward Home.','かぜまちの いえを かいました。'):
      action.type==='deposit'?L('1個預けました。','Stored one item.','1こ あずけました。'):L('1個取り出しました。','Took one item.','1こ とりだしました。'));
    if(buying)closeRequest();
  };

  const doCaveAction=()=>{
    const mounted=runtime.current,s=mounted?.getSnapshot();
    if(region!=='tide-cavern'||!s?.grounded||transitioning.current||pauseRef.current||conversation.current||document.hidden)return;
    const next=advanceCave(caveRef.current,s.position);
    if(next===caveRef.current)return;
    if(persist(s,s.worldMinute,requestStage.current,discoveryRef.current,true,ruinVictory.current,sluiceCompletion.current,region,marshRef.current,next)!=='saved'){
      setRegionNotice(L('仕掛けの進み具合を保存できませんでした。','Could not save puzzle progress.','しかけの すすみぐあいを ほぞんできませんでした。'));return;
    }
    caveRef.current=next;setCaveStage(next);mounted?.setCaveStage(next);setRegionNotice('');
    host.current?.querySelector('canvas')?.focus({preventScroll:true});
  };

  useEffect(() => {
    if (!host.current) return;
    const node = host.current;
    let active = true;
    const onState = (s: FantasiaSnapshot) => {
      if (!active||transitioning.current) return;
      latest.current = s;
      setTransitNear(safeTransit(s));setMarshQuestSite(storySite(s));
      setFordState(region==='salt-marsh'?reedFordState(s.position.x,s.position.z,saltMarshHeight(s.position.x,s.position.z)):null);
      const homeTarget=nearHome(region,s);
      setHousingNear(homeTarget);
      if(!homeTarget)setHousingNotice('');
      setRiding(Boolean(s.mounted));setStableNear(region==='heartland'&&s.grounded&&nearMountStable(s.position.x,s.position.z));
      node.dataset.fantasiaMounted=String(Boolean(s.mounted));
      const gate=region==='heartland'?HEARTLAND_GATE:SALT_MARSH_GATE;
      setRegionNear((region==='heartland'||region==='salt-marsh')&&s.grounded&&Math.hypot(s.position.x-gate.x,s.position.z-gate.z)<=4);
      const caveGate=region==='salt-marsh'?MARSH_CAVERN_GATE:TIDE_CAVERN_EXIT;
      setCaveNear((region==='salt-marsh'||region==='tide-cavern')&&s.grounded&&Math.hypot(s.position.x-caveGate.x,s.position.z-caveGate.z)<=3);
      if(region==='tide-cavern'){
        const p=s.grounded?{x:s.position.x,z:s.position.z}:undefined;
        setCavePoint(old=>old?.x===p?.x&&old?.z===p?.z?old:p);
      }
      const point={x:Math.round(s.position.x),z:Math.round(s.position.z)};
      setRegionPoint(old=>old?.x===point.x&&old.z===point.z?old:point);
      if(region==='salt-marsh'){
        const site=s.grounded&&!pauseRef.current&&!conversation.current&&!document.hidden&&SALT_MARSH_SITES.find(p=>
          !marshRef.current.includes(p.id)&&Math.hypot(s.position.x-p.x,s.position.z-p.z)<=4);
        if(site&&performance.now()>=discoveryRetry.current){
          const next=[...marshRef.current,site.id];
          if(persist(s,s.worldMinute,requestStage.current,discoveryRef.current,true,ruinVictory.current,sluiceCompletion.current,region,next)==='saved'){
            marshRef.current=next;setMarshDiscoveries(next);
            setRegionNotice(L('発見：'+site.nameJa,'Discovered: '+site.nameEn,'はっけん：'+site.nameJa));
          }else{
            discoveryRetry.current=performance.now()+1300;
            setRegionNotice(L('発見を保存できませんでした。','Could not save the discovery.','はっけんを ほぞんできませんでした。'));
          }
        }
      }
      if(s.sprinting||s.mounted)lastSprint.current=performance.now();
      if(region==='heartland'&&campaignRef.current){
        const atlas=discoverAtlas(campaignRef.current.atlas,s.position);
        if(atlas!==campaignRef.current.atlas){campaignRef.current={...campaignRef.current,atlas};setCampaign(campaignRef.current);}
      }
      if(region==='heartland'&&!combatRef.current){
        const record=campaignRef.current&&readFieldRecord(campaignRef.current);
        const enemy=nearestFieldEncounter(s.position.x,s.position.z,record?.defeated??[],18);
        setFieldEnemy(enemy&&s.grounded&&Math.hypot(s.position.x-enemy.x,s.position.z-enemy.z)<=5?enemy:null);
        runtime.current?.setFieldEnemy(enemy?{x:enemy.x,z:enemy.z,kind:enemy.id}:null);
      }
      const actors=region==='heartland'?livingAt(s):[];
      runtime.current?.setLivingActors(actors,Boolean(campaignRef.current?.borrowed));
      const resident=s.grounded?nearestResident(actors.filter(actor=>actor.task!=='sleep'&&(actor.id!=='mina'||requestStage.current==='completed')),s.position):null;
      setNearResident(resident?.id??null);setNearChest(region==='heartland'&&s.grounded&&nearbyLivingChest(s.position));
      alignWayfinder(ribbon.current,s,requestStage.current,region==='heartland'?campaignRef.current?.atlas:undefined,region==='tide-cavern'?TIDE_CAVERN_EXIT:region==='salt-marsh'?gate:region==='windward-home'?HOUSE_INTERIOR_EXIT:undefined);
      const target=region==='heartland'?exploreTarget(requestStage.current,s,Boolean(ruinVictory.current),canUnlockWaterDivider(discoveryRef.current,Boolean(ruinVictory.current))):null;
      setNearby(target==='resident'&&requestStage.current==='completed'?null:target);
      node.dataset.fantasiaX = String(s.position.x);
      node.dataset.fantasiaZ = String(s.position.z);
      node.dataset.fantasiaYaw = String(s.position.yaw);
      node.dataset.fantasiaTime = String(s.worldMinute);
      node.dataset.fantasiaWeather = s.weather;
      node.dataset.fantasiaPhase = s.phase;
      node.dataset.fantasiaPitch = String(s.position.pitch);
      node.dataset.fantasiaGrounded = String(s.grounded);
      node.dataset.fantasiaSprinting = String(s.sprinting);
      const displayMinute=Math.floor(s.worldMinute/5)*5;
      setSnapshot(old => old?.location===s.location&&old.view===s.view&&old.worldMinute===displayMinute&&
        old.phase===s.phase&&old.weather===s.weather ? old :
        {location:s.location,view:s.view,worldMinute:displayMinute,phase:s.phase,weather:s.weather});
    };
    latest.current = null;
    try {
      const mounted = mountFantasiaScene(node, {
        marshQuestOutcome:marshQuestRef.current?.phase==='done'?marshQuestRef.current.route:undefined,
        initial: arrival.current?.pose??initial?.position,
        initialView: arrival.current?.view??initial?.view,
        initialWorldMinute: arrival.current?.minute??initial?.worldMinute,
        region,
        hero,
        controls: settingsRef.current,
        reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        onState,
      });
      runtime.current = mounted;
      const traveled=arrival.current!==null;
      arrival.current=null;transitioning.current=false;
      if(traveled)node.querySelector('canvas')?.focus({preventScroll:true});
      mounted.setSluiceFlow(sluiceCompletion.current?'both':'dry');
      onState(mounted.getSnapshot());
      setStatus('ready');
    } catch {
      runtime.current?.dispose();
      runtime.current = null;
      latest.current = null;
      setStatus('unavailable');
      return () => { active = false; };
    }
    const pause = () => {
      release();
      if(combatRef.current)toggleCombatPause(true);
      else if(!fieldTraining.current)save();
    };
    const visibility = () => { if (document.hidden) pause(); };
    const loseContext = () => {
      release();
      active = false;
      latest.current = null;
      runtime.current?.dispose();
      runtime.current = null;
      pauseRef.current=false;
      conversation.current=null;setTalk(null);setNearby(null);
      fieldTraining.current=false;setInTraining(false);
      combatRef.current=null;encounterRef.current=null;setCombat(null);
      setPaused(false);
      setStatus('unavailable');
    };
    const canvas=node.querySelector('canvas');
    let lockOwned=!!canvas&&document.pointerLockElement===canvas,lockLostAt=-Infinity;
    const keyboardPause = (event: KeyboardEvent) => {
      if(!runtime.current||fieldTraining.current||event.isComposing)return;
      if(combatRef.current){
        if(event.key==='Escape'||(event.code==='KeyP'&&combatPausedRef.current)){event.preventDefault();event.stopPropagation();if(!event.repeat)toggleCombatPause(!combatPausedRef.current);}
        return;
      }
      if(event.code==='KeyG'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&document.activeElement===canvas){
        event.preventDefault();beginFieldCombat();return;
      }
      if(region==='heartland'&&event.code==='KeyM'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&document.activeElement===canvas){
        event.preventDefault();toggleMount();return;
      }
      if(region==='heartland'&&event.code==='KeyT'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&document.activeElement===canvas){
        const s=runtime.current.getSnapshot(),resident=nearestResident(livingAt(s).filter(actor=>actor.task!=='sleep'&&(actor.id!=='mina'||requestStage.current==='completed')),s.position);
        if(resident||nearbyLivingChest(s.position)){event.preventDefault();openLiving(resident?.id);return;}
      }
      if(event.code==='KeyR' &&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&document.activeElement===canvas){
        event.preventDefault();if(!useHome())openRequest();return;
      }
      if(event.key!=='Escape')return;
      if(conversation.current){event.preventDefault();event.stopPropagation();closeRequest();return;}
      event.preventDefault();
      event.stopPropagation();
      // Some browsers forward the Escape event used to release pointer lock.
      // Treat that first key as pause, not as an immediate resume.
      if(!event.repeat&&performance.now()-lockLostAt>200){
        setPause(lockOwned||!pauseRef.current);
      }
    };
    const pointerLockChanged=()=>{
      const owned=!!canvas&&document.pointerLockElement===canvas;
      if(lockOwned&&!owned){
        lockLostAt=performance.now();
        if(!combatRef.current&&!transitioning.current)setPause(true);
      }
      lockOwned=owned;
    };
    document.addEventListener('keydown', keyboardPause, true);
    document.addEventListener('pointerlockchange', pointerLockChanged);
    node.addEventListener('webglcontextlost', loseContext, true);
    window.addEventListener('blur', pause);
    window.addEventListener('pagehide', pause);
    document.addEventListener('visibilitychange', visibility);
    const timer = window.setInterval(() => {if(!fieldTraining.current&&!combatRef.current)save();}, 5_000);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('blur', pause);
      window.removeEventListener('pagehide', pause);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('keydown', keyboardPause, true);
      document.removeEventListener('pointerlockchange', pointerLockChanged);
      node.removeEventListener('webglcontextlost', loseContext, true);
      runtime.current?.dispose();
      runtime.current = null;
    };
  }, [initial,hero,region]);
  useEffect(() => {
    if (status === 'ready' && !paused && !talk) host.current?.querySelector('canvas')?.focus({preventScroll: true});
    else if (status === 'unavailable') failureBack.current?.focus();
  }, [status,paused,talk]);

  useEffect(() => {
    if (saveStatus !== 'saved') return;
    const timer = window.setTimeout(() => setSaveStatus(null), 2600);
    return () => window.clearTimeout(timer);
  }, [saveStatus]);

  const movement = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stick.current !== e.pointerId) return;
    const bounds = e.currentTarget.getBoundingClientRect();
    const r = bounds.width * .36;
    let x = (e.clientX - bounds.x - bounds.width / 2) / r;
    let y = (e.clientY - bounds.y - bounds.height / 2) / r;
    const amount = Math.hypot(x, y);
    if (amount > 1) { x /= amount; y /= amount; }
    setKnob({x:x*r, y:y*r});
    const speed = Math.max(0, (Math.min(1,amount)-.12)/.88);
    runtime.current?.setMove(amount ? x/Math.hypot(x,y)*speed : 0, amount ? -y/Math.hypot(x,y)*speed : 0);
  };
  const endMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stick.current !== e.pointerId) return;
    stick.current = null;
    setKnob({x:0,y:0});
    runtime.current?.setMove(0,0);
  };
  const endSwipe = (e: ReactPointerEvent<HTMLDivElement>) => { if (swipe.current?.id === e.pointerId) swipe.current = null; };
  const endSprint = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (sprint.current !== e.pointerId) return;
    sprint.current = null;
    runtime.current?.setSprint(false);
  };
  const returnToTitle = () => { release(); save(); onExit(); };
  const place = {
    village: L('石畳の村','Stoneway village','いしだたみの むら'), woods: L('こだまの森','Echo woods','こだまの もり'),
    ridge: L('風渡りの稜線','Windpass ridge','かぜわたりの おね'), ruin: L('古い遺跡','Ancient ruins','ふるい いせき'),
    field: L('はじまりの野','Firstlight fields','はじまりの のはら'),
    cavern:L('潮光の洞窟','Tidelight Cavern','しおひかりの どうくつ'),
    home:L('風待ちの家','Windward Home','かぜまちの いえ'),
    marsh: L('潮鳴り湿原','Saltwind Marsh','しおなり しつげん'),
  } satisfies Record<FantasiaSnapshot['location'],string>;
  const phaseNames={
    dawn:L('朝','Dawn','あさ'),day:L('昼','Day','ひる'),dusk:L('夕','Dusk','ゆうがた'),night:L('夜','Night','よる'),
  };
  const weatherNames={
    clear:L('晴れ','Clear','はれ'),cloudy:L('曇り','Cloudy','くもり'),mist:L('薄霧','Mist','うすぎり'),
  };
  const view = snapshot?.view === 'first' ? L('一人称','First person','じぶんの め') : L('三人称','Third person','うしろから');
  const back = L('タイトルへ戻る','Return to title','タイトルへ もどる');
  const controls = L('WASD：移動　マウスをドラッグ：視点　Shift：ダッシュ　Space：ジャンプ　F：視点切替　Esc：一時停止',
    'WASD: Move · Drag: Look · Shift: Sprint · Space: Jump · F: Switch view · Esc: Pause',
    'WASD：いどう　マウスをドラッグ：しせん　Shift：ダッシュ　Space：ジャンプ　F：してんきりかえ　Esc：いちじていし');
  return <section className="gf-screen gf-player" data-fantasia-field="" data-fantasia-region={region} data-fantasia-hero={hero} data-fantasia-paused={String(paused)} data-fantasia-view={snapshot?.view} aria-label={L('Gakurodiaの探索','Gakurodia exploration','Gakurodiaの たんけん')}>
    <div ref={playLayer} className="gf-play-layer" inert={paused||Boolean(talk)}>
    <div ref={host} className="gf-world" inert={Boolean(combat)} />
    {status === 'loading' && <p className="gf-loading" role="status">{L('世界を開いています…','Opening the world…','せかいを ひらいています…')}</p>}
    {status === 'unavailable' && <div className="gf-failure">
      <h2>{L('3D画面を開けませんでした','3D could not start','3Dがめんを ひらけませんでした')}</h2>
      <p>{L('このブラウザでは3D描画を利用できません。ブラウザを開き直すか、別の端末でお試しください。',
        '3D graphics are unavailable in this browser. Reopen the browser or try another device.',
        'このブラウザでは3Dがつかえません。ブラウザをひらきなおすか、べつのたんまつでためしてください。')}</p>
      <button type="button" ref={failureBack} data-fantasia-exit="" onClick={onExit}>{back}</button>
    </div>}
    {status === 'ready' && !combat && <>
      <div className="gf-wayfinder" aria-hidden="true" ref={el=>{ribbon.current=el;alignWayfinder(el,latest.current,stage,region==='heartland'?campaignRef.current?.atlas:undefined,region==='tide-cavern'?TIDE_CAVERN_EXIT:region==='salt-marsh'?SALT_MARSH_GATE:region==='windward-home'?HOUSE_INTERIOR_EXIT:undefined);}}>
        <div className="gf-bearings">{Array.from({length:13},(_,i)=>
          <span key={i} style={{left:((i-2)*25+50)+'%'}}>{directions[(i+6)%8]}</span>)}</div>
        <i className="gf-bearing" hidden />
      </div>
      <header className="gf-hud"><div className="gf-hud-place"><div className="gf-location"><strong>{snapshot ? place[snapshot.location] : ''}</strong><small>{view}</small>
        {snapshot && <div className="gf-world-clock" data-fantasia-clock="" aria-label={L('ゲーム内時刻と天気','In-game time and weather','ゲームの じかんと てんき')}>
          <time dateTime={fantasiaClockText(snapshot.worldMinute)}>{fantasiaClockText(snapshot.worldMinute)}</time>
          <span>{region==='tide-cavern'?L('洞窟内','Underground','どうくつの なか'):region==='windward-home'?L('屋内','Indoors','いえの なか'):<>{phaseNames[snapshot.phase]} · {weatherNames[snapshot.weather]}</>}</span>
        </div>}
        </div>
        <button type="button" ref={journalButton} className="gf-journal-button" data-fantasia-open-journal="" onClick={()=>openExploreDialog('journal')}>
          {requestWords(fieldJournalTitle,languageMode)} {discoveries.length}/{fantasiaDiscoveryTotal(discoveries,Boolean(ruinVictory.current))}
        </button>
        </div>
        <div className="gf-hud-actions"><button type="button" onClick={e => {
          setSaveStatus(save() ? 'saved' : 'failed');
          if (e.detail > 0 && matchMedia('(pointer:fine)').matches) host.current?.querySelector('canvas')?.focus({preventScroll:true});
        }}>{L('保存','Save','ほぞん')}</button>
        <button type="button" onClick={()=>setPause(true)}>{L('一時停止','Pause','いちじていし')}</button>
        <button type="button" data-fantasia-exit="" onClick={returnToTitle}>{back}</button></div>
      </header>
      {saveStatus && <p className="gf-notice" role="status">{saveStatus === 'saved' ?
        L('この端末に保存しました','Saved on this device','このたんまつに ほぞんしました') :
        L('保存できません。この端末の保存設定を確認してください。','Could not save. Check this device’s storage settings.','ほぞんできません。たんまつの ほぞんせっていを たしかめてください。')}</p>}
      <p className="gf-keyboard">{controls}</p>
      {region==='salt-marsh'&&fordState&&<aside className="gf-ford-hint" data-fantasia-ford={fordState}>
        <strong>{L('葦灯の浅瀬','Reedlight Ford','あしあかりの あさせ')}</strong>
        <span>{fordState==='wade'?L('灯りの間を歩く','Stay between the lights','あかりの あいだを あるく'):L('灯りを目印に渡る','Follow the lights across','あかりを めじるしに わたる')}</span>
      </aside>}
      {(riding||stableNear)&&<button type="button" className="gf-mount-control" data-fantasia-mount={riding?'dismount':'mount'} onClick={toggleMount}>
        {riding?fieldEnemy?L('戦うにはまず降りる','Dismount before battle','たたかう まえに おりる'):regionNear?L('門の前で降りる','Dismount at the gate','もんの まえで おりる'):L('風渡り鹿を降りる','Dismount Windstride','かぜわたりじかを おりる'):L('風渡り鹿に乗る','Ride Windstride','かぜわたりじかに のる')} <kbd aria-hidden="true">M</kbd>
      </button>}
      {fieldEnemy&&!riding&&<button type="button" className="gf-field-start" data-testid="fantasia-field-encounter" data-encounter-id={fieldEnemy.id} onClick={beginFieldCombat}>
        {L(fieldEnemy.name,fieldEnemy.en,fieldEnemy.kana)} <small>{L('戦う','Engage','たたかう')}</small> <kbd aria-hidden="true">G</kbd>
      </button>}
      <FantasiaHousingHud lang={languageMode} near={housingNear} owned={Boolean(housing)} notice={housingNotice} onUse={useHome}/>
      <FantasiaRegionHud region={region} japanese={languageMode!=='ENGLISH'} nearby={regionNear&&!riding} discoveries={marshDiscoveries}
        transitNear={transitNear} onTransit={openTransit} marshQuest={marshQuest} questSite={marshQuestSite} onQuest={openMarshQuest} position={regionPoint} notice={regionNotice} onTravel={()=>travelRegion()} caveNear={caveNear} onCaveTravel={()=>travelRegion(true)} caveClaimed={caveStage===4}/>
      {region==='tide-cavern'&&status==='ready'&&<FantasiaCaveHud stage={caveStage} position={cavePoint} japanese={languageMode!=='ENGLISH'} onAction={doCaveAction}/>}
      {region==='heartland'&&!riding&&(!fieldEnemy&&(nearResident||nearChest)||campaign?.living.follower)&&<div className="gf-living-hud">
        {campaign?.living.follower&&<span data-living-follower={campaign.living.follower}>{L(residentNames[campaign.living.follower]+'が同行中',residentEnglish[campaign.living.follower]+' is with you',residentNames[campaign.living.follower]+'が いっしょ')}</span>}
        {!fieldEnemy&&nearResident&&<button type="button" data-living-nearby={nearResident} onClick={()=>openLiving(nearResident)}>{L(residentNames[nearResident]+'と話す','Talk to '+residentEnglish[nearResident],residentNames[nearResident]+'と はなす')}</button>}
        {!fieldEnemy&&nearChest&&<button type="button" data-living-chest="" onClick={()=>openLiving()}>{L('村の帳簿','Village ledger','むらの ちょうぼ')}</button>}
      </div>}
      {region==='heartland'&&!riding&&(nearby||stage!=='offered')&&<div className="gf-request-hud" data-fantasia-request-stage={stage}>
        {stage!=='offered'&&<aside className="gf-request-note" data-fantasia-objective={stage}
          aria-label={L('依頼の目標','Request objective','おねがいの めあて')}>
          <strong>{stage==='completed'?L('依頼完了','Request complete','おねがいを たっせいしたよ'):requestWords(villageRequest.title,languageMode)}</strong>
          <span>{requestWords(villageRequest.notes[stage],languageMode)}</span>
        </aside>}
        {nearby==='waterDivider'&&discoveries.includes('waterDivider')&&
          <button type="button" data-fantasia-open-sluice="" onClick={openSluice}>{requestWords(sluiceWords.enter,languageMode)}</button>}
        {nearby&&<button type="button" data-fantasia-interact={nearby} onClick={openRequest}>
          {isFantasiaDiscovery(nearby)?requestWords(discoveryCopy(nearby).interact,languageMode):nearby==='inn'?requestWords(fantasiaInnWords.interact,languageMode):nearby==='training-entry'?requestWords(fieldTrainingWords.enter,languageMode):nearby==='ruin-entry'?requestWords(ruinEncounterWords.enter,languageMode):nearby==='resident'?L('ミナと話す','Talk to Mina','ミナと はなす'):L('灯りを調べる','Inspect lantern','あかりを しらべる')}<kbd aria-hidden="true">R</kbd>
        </button>}
      </div>}
      <div className="gf-touch">
        <div className="gf-look" aria-hidden="true" onPointerDown={e => {
          if (swipe.current || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          swipe.current = {id:e.pointerId,x:e.clientX,y:e.clientY};
        }} onPointerMove={e => {
          const p = swipe.current;
          if (!p || p.id !== e.pointerId) return;
          runtime.current?.look(e.clientX-p.x,e.clientY-p.y,'touch');
          p.x=e.clientX; p.y=e.clientY;
        }} onPointerUp={endSwipe} onPointerCancel={endSwipe} onLostPointerCapture={endSwipe}>
          <span>{L('ここをスワイプして見回す','Swipe here to look','ここをなぞって みまわす')}</span>
        </div>
        <div className="gf-stick" aria-hidden="true" onPointerDown={e => {
          if (stick.current !== null || e.button !== 0) return;
          stick.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          movement(e);
        }} onPointerMove={movement} onPointerUp={endMove} onPointerCancel={endMove} onLostPointerCapture={endMove}>
          <span className="gf-knob" style={{transform:`translate(${knob.x}px,${knob.y}px)`}} />
        </div>
        <div className="gf-actionpad">
          <button type="button" disabled={riding} onPointerDown={e => {
            if (riding||sprint.current !== null || e.button !== 0) return;
            sprint.current=e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            runtime.current?.setSprint(true);
          }} onPointerUp={endSprint} onPointerCancel={endSprint} onLostPointerCapture={endSprint}>{L('ダッシュ','Sprint','ダッシュ')}</button>
          <button type="button" disabled={riding} onClick={() => runtime.current?.jump()}>{L('ジャンプ','Jump','ジャンプ')}</button>
          <button type="button" onClick={() => runtime.current?.toggleView()}>{L('視点切替','Switch view','してんきりかえ')}</button>
        </div>
      </div>
    </>}
    {status==='ready'&&combat?.status==='active'&&<FantasiaFieldHud state={combat} locale={languageMode} paused={combatPaused} onPause={()=>toggleCombatPause(!combatPausedRef.current)} onAction={performFieldAction}/>}
    {status==='ready'&&combat?.status==='active'&&combatPaused&&<div className="gf-field-result" role="dialog" aria-modal="true" aria-labelledby="gf-field-pause-title">
      <div><h2 id="gf-field-pause-title">{L('戦闘を一時停止','Battle paused','たたかいを いちじていし')}</h2>
      <button type="button" data-field-resume onClick={()=>toggleCombatPause(false)}>{L('戦闘に戻る','Resume battle','たたかいに もどる')}</button></div>
    </div>}
    {status==='ready'&&combat&&combat.status!=='active'&&<div className="gf-field-result" role="dialog" aria-modal="true" aria-labelledby="gf-field-result-title" data-testid="fantasia-field-result" data-result={combat.status}>
      <div>
        <h2 id="gf-field-result-title">{combat.status==='won'?L('野外戦闘に勝利','Encounter cleared','たたかいに かった！'):combat.status==='lost'?L('道標で立て直そう','Recover at the trailhead','みちしるべで やすもう'):L('戦闘から離脱した','Encounter abandoned','たたかいから はなれた')}</h2>
        <p>{combat.status==='won'?L('戦いで使った技能が育ちました。','Skills used in battle improved.','つかった わざが そだちました。'):combat.status==='lost'?L('道標に戻ると体力と魔力が回復します。','Return to the trailhead to recover health and magicka.','みちしるべに もどると かいふくします。'):L('体力と魔力は離脱時の状態を引き継ぎます。','Your remaining health and magicka carry over.','のこりの たいりょくと まりょくを ひきつぎます。')}</p>
        {combat.status==='won'&&encounterRef.current&&<p>{L('報酬','Reward','ごほうび')}：{earnedCoins(combat,encounterRef.current)} {L('コイン','coins','コイン')}</p>}
        {combatSaveFailed&&<p role="alert">{L('保存できませんでした。元の記録は変更されていません。','Could not save. Your earlier save is unchanged.','ほぞんできません。まえの データは そのままです。')}</p>}
        <button type="button" onClick={()=>finishFieldCombat()}>{combatSaveFailed?L('もう一度保存','Retry saving','もういちど ほぞん'):L('探索に戻る','Continue exploring','たんけんに もどる')}</button>
        {combatSaveFailed&&<button type="button" onClick={()=>finishFieldCombat(true)}>{L('今回の結果を保存せずに戻る','Leave without saving this result','こんかいの けっかを ほぞんせず もどる')}</button>}
      </div>
    </div>}
    </div>
    {status === 'ready' && isFantasiaDiscovery(talk) && <FantasiaRuinInscriptionDialog saveFailed={discoverySaveFailed} target={talk} lang={languageMode} onClose={closeRequest} />}
    {status==='ready'&&talk==='sluice'&&<FantasiaSluiceDialog trial={trial} feedback={sluiceFeedback} lang={languageMode} onChoose={answerSluice} onClose={closeRequest}/>}
    {status==='ready'&&(talk==='resident'||talk==='lantern')&&<FantasiaVillageRequest stage={stage} target={talk} lang={languageMode} saveFailed={requestSaveFailed} onAction={applyRequest} onClose={closeRequest} />}
    {status === 'ready' && (talk==='training-entry'||talk==='ruin-entry') && !inTraining &&
      <FantasiaTrainingEntryDialog ruin={talk==='ruin-entry'} lang={languageMode} onConfirm={startFieldTraining} onClose={closeRequest} />}
    {status === 'ready' && inTraining && <div data-fantasia-field-training={talk==='ruin-entry'?undefined:''} data-fantasia-field-encounter={talk==='ruin-entry'?RUIN_SENTINEL_ID:undefined}>
      <Suspense fallback={<section className="gf-screen gf-title">
        <p role="status">{requestWords(fieldTrainingWords.load,languageMode)}</p>
        <button type="button" onClick={leaveFieldTraining}>{requestWords(fieldTrainingWords.back,languageMode)}</button>
      </section>}>
        <Training languageMode={languageMode} onExit={leaveFieldTraining} fromExploration onRuinVictory={talk==='ruin-entry'?recordRuinVictory:undefined} />
      </Suspense>
    </div>}
    {status==='ready'&&talk==='living'&&residentFocus.current&&<FantasiaLivingDialog lang={languageMode} id={residentFocus.current}
      living={campaign?.living??initialLivingWorld()} coins={campaign?.inventory.coins??newFantasiaCampaign().inventory.coins}
      minute={runtime.current?.getSnapshot().worldMinute??600} feedback={livingNotice}
      onAction={applyLiving} onClose={closeRequest}/>}
    {status==='ready'&&talk==='owned'&&<div className="gf-field-result" role="dialog" aria-modal="true" aria-labelledby="gf-owned-title">
      <div data-living-owned=""><h2 id="gf-owned-title">{L('村の帳簿','Village ledger','むらの ちょうぼ')}</h2>
      <p>{L('村の備品です。無断で持ち出すと、目撃者から見回り番に伝わります。','This belongs to the village. Witnesses may report an unauthorized removal.','むらの ものです。かってに もちだすと みまわりばんに つたわります。')}</p>
      {livingNotice&&<p role="status">{livingNotice}</p>}
      {!!campaign?.living.bounty&&<p>{L('弁償額','Restitution','べんしょう')}: {campaign.living.bounty}</p>}
      {campaign?.borrowed?<button type="button" data-living-chest-action="return" onClick={()=>applyLiving('return')}>{L('帳簿を返す','Return ledger','ちょうぼを かえす')}</button>:
        <button type="button" data-living-chest-action="take" onClick={()=>applyLiving('take')}>{L('帳簿を持ち出す','Take ledger','ちょうぼを もちだす')}</button>}
      <button type="button" data-living-chest-action="close" autoFocus onClick={closeRequest}>{L('閉じる','Close','とじる')}</button>
      </div></div>}
    {status==='ready'&&(talk==='home-buy'||talk==='home-storage')&&<FantasiaHousingDialog lang={languageMode}
      mode={talk==='home-buy'?'purchase':'storage'} inventory={(campaign??newFantasiaCampaign()).inventory}
      housing={housing} notice={housingNotice} onAction={applyHome} onClose={closeRequest}/>}
    {status==='ready'&&talk==='marsh-quest'&&questDialogSite.current&&<FantasiaMarshQuestDialog lang={languageMode} site={questDialogSite.current}
      state={marshQuest} notice={marshQuestNotice} onAction={applyMarshQuest} onClose={closeRequest}/>}
    {status==='ready'&&talk==='transit'&&<FantasiaTransitDialog lang={languageMode} region={region}
      minute={runtime.current?.getSnapshot().worldMinute??600} coins={(campaign??newFantasiaCampaign()).inventory.coins}
      notice={transitNotice} onConfirm={boardTransit} onClose={closeRequest}/>}
    {status === 'ready' && talk==='inn' && <FantasiaInnDialog lang={languageMode} status={innStatus} onConfirm={confirmInn} onClose={closeRequest} />}
    {status === 'ready' && talk==='journal' && <FantasiaFieldJournal lang={languageMode} homeOwned={Boolean(housing)} discoveries={discoveries} cavePearl={caveStage===4} allowCourt={Boolean(ruinVictory.current)} onClose={closeRequest}
      onExpedition={()=>{conversation.current='expedition';setTalk('expedition');}} />}
    {status === 'ready' && talk==='expedition' && <CampaignPanels lang={languageMode} state={campaign} minaQuestActive={stage!=='completed'}
      snapshot={region==='heartland'?(runtime.current?.getSnapshot()??latest.current):null} onSave={commitCampaign} onTravel={(state,position)=>{if(commitCampaign(state,25,position))closeRequest();}} onClose={closeRequest} />}
    {status === 'ready' && paused && <FantasiaPauseMenu languageMode={languageMode} settings={settings}
      onChange={updateControls} onResume={()=>setPause(false)} saved={settingsSaved} />}
  </section>;
}

export default function GakuroFantasia({languageMode, onBack}: {languageMode: LanguageMode; onBack: () => void}) {
  const L = choose(languageMode);
  const [previousSlot,setPreviousSlot]=useState(readFantasiaSaveSlot);
  const previous=parseFantasiaSave(previousSlot??null);
  const [session, setSession] = useState<{save: FantasiaSave | null; hero: FantasiaHero; expectedSlot:string|null|undefined} | null>(null);
  const [hero, setHero] = useState<FantasiaHero>('traveler');
  const [confirm, setConfirm] = useState(false);
  const [training, setTraining] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (confirm) cancel.current?.focus();
    else if (!session&&!training) start.current?.focus();
  }, [confirm,session,training]);
  if (training) return <Suspense fallback={<section className="gf-screen gf-title"><p role="status">{L('訓練場を開いています…','Opening training…','くんれんじょうを ひらいています…')}</p><button type="button" onClick={()=>setTraining(false)}>{L('タイトルへ戻る','Return to title','タイトルへ もどる')}</button></section>}>
    <Training languageMode={languageMode} onExit={()=>setTraining(false)} />
  </Suspense>;
  if (session) return <Player languageMode={languageMode} initial={session.save} hero={session.hero} expectedSlot={session.expectedSlot} onExit={() => {
    setPreviousSlot(readFantasiaSaveSlot()); setSession(null);
  }} />;
  const begin = () => { setConfirm(false); setSession({save:null,hero,expectedSlot:previousSlot}); };
  return <section className="gf-screen gf-title" data-fantasia-title="">
    <img className="gf-title-art" data-gakurodia-title-art="" src={titleArt} alt="" aria-hidden="true" decoding="async" fetchPriority="high" onError={e => { e.currentTarget.hidden = true; }} />
    <div className="gf-title-content">
      <span className="gf-kicker">{L('開発中 / 操作テスト','Development / controls preview','かいはつちゅう / そうさテスト')}</span>
      <h1>Gakurodia</h1>
      <p className="gf-title-subtitle">{L('古竜と忘れられた大陸','The Ancient Dragon and the Forgotten Continent','こりゅうと わすれられた たいりく')}</p>
      <p>{L('村を出て、森と稜線の先へ。','Beyond the village, woods and mountains await.','むらをでて、もりと やまの むこうへ。')}</p>
      {confirm ? <div className="gf-title-menu">
        <p role="alert">{L('はじめから遊ぶと、この端末に保存した位置・依頼・探索手帳の記録が上書きされます。',
          'Starting over replaces your saved position, request progress and field journal on this device.','はじめから あそぶと、このたんまつに ほぞんした ばしょと おねがいと たんけんてちょうの きろくが うわがきされます。')}</p>
        <button type="button" ref={cancel} onClick={() => setConfirm(false)}>{L('キャンセル','Cancel','やめる')}</button>
        <button type="button" onClick={begin}>{L('新しく始める','Start over','あたらしく はじめる')}</button>
      </div> : <div className="gf-title-menu">
        <button type="button" ref={start} data-fantasia-start="" onClick={() => previous ? setConfirm(true) : begin()}>{L('はじめから','New game','はじめから')}</button>
        <button type="button" disabled={!previous} data-fantasia-continue="" onClick={() => previous && setSession({save:previous,hero:normalizeFantasiaHero(previous.hero),expectedSlot:previousSlot})}>{L('続きから','Continue','つづきから')}</button>
        <details className="gf-hero-menu">
          <summary>{L('主人公を選ぶ','Choose a hero','しゅじんこうを えらぶ')}</summary>
          <fieldset>
            <legend>{L('新しい冒険の主人公','Hero for a new game','あたらしい ぼうけんの しゅじんこう')}</legend>
            {FANTASIA_HEROES.map(option => <label key={option.id}>
              <input type="radio" name="gakurodia-hero" value={option.id} checked={hero === option.id}
                onChange={() => setHero(option.id)} />{L(option.name[0],option.name[1],option.name[2])}
            </label>)}
          </fieldset>
        </details>
        <button type="button" data-fantasia-open-training="" onClick={()=>setTraining(true)}>{L('訓練','Training','くんれん')}</button>
        <button type="button" onClick={onBack}>{L('戻る','Back','もどる')}</button>
      </div>}
    </div>
  </section>;
}
