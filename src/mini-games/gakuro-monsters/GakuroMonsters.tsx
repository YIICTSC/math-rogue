import {annexWildId,annexWildRespawn,markAnnexWildCapture} from './annexWild'
import {answerLegend,legendsHere,legendResearch,type LegendId} from './legendaryResearch'
import BatStudy from './BatStudy'
import ResearchDesk from './ResearchDesk'
import TowerRelay from './TowerRelay'
import ConeStudy from './ConeStudy'
import ProgressAtlas from './ProgressAtlas'
import SnowDesk from './SnowDesk'
import SensorStudy from './SensorStudy'
import RedPencil from './RedPencil'
import React,{useRef,useState} from 'react'
import {GameMode,type AnswerMode,type LanguageMode} from '../../types'
import {assetUrl} from '../../utils/assetPaths'
import SilkTrail from './DewBridge'
import {trailOpen} from './silkTrail'
import RiverStudy from './RiverStudy'
import DeckLab,{Affinities,effectText} from './DeckLab'
import {Tower,TowerResult} from './Tower'
import {MeetNagi,NagiResult,nagiTip} from './MikagamiDuel'
import Guide from './FieldGuide'
import {guideRows} from './guide'
import EvolutionGoal,{TechniqueGoal} from './EvolutionGoal'
import {switchPreview} from './switchPreview'
import NextRegion,{nextRegion} from './NextRegion'
import CounterCoach from './CounterCoach'
import {iwamineEvidence} from './iwamineEvidence'
import ChampionNext,{towerLabel} from './ChampionNext'
import SkyTrace from './SkyTrace'
import GlideStudy from './GlideStudy'
import ResearchExpedition from './ResearchExpedition.tsx'
import {planResearchExpedition} from './researchExpedition'
import StrategyDesk from './StrategyDesk'
import {Profile,Reserve} from './ReserveCenter'
import {editProfile,initialReserve,movePartner,type ProfileChange} from './reserve'
import Workshop from './Workshop'
import MotionLab from './MotionLab'
import Yard from './Yard'
import Cellar from './Cellar'
import Studio from './Studio'
import {albumKey,readAlbum} from './album'
import Shore,{ShoreResult} from './Shore'
import Sanctuary,{markings} from './Sanctuary'
import MiniGameProblemChallenge from '../../components/MiniGameProblemChallenge'
import {battleExperience,addBattleQuizBonus,type EarnedExperience} from './postBattleQuiz'
import {fieldMoveSeconds} from './fieldBattleEffects'
import {battleMarks} from './battleMarkData'
import {captureReceipt,useMonstersAudio} from './monstersAudio'
import {useMonstersCreatureAudio} from './monstersCreatureAudio'
import {fieldObservationHint,storyGuidance} from './storyGuidance'
import {LabIntroduction} from './LabIntroduction'
import LostLights,{GroveOpening,GroveResult} from './LostLights'
import {RivalBook,RivalIntro,RivalResult,rivalComment,battleRivalName} from './Rivals'
import {useRecentMiniGameGameplay} from '../../components/recentMiniGameLaunch'
import EchoTrail,{EchoNote} from './EchoTrail'
import {DayPlan,DielVisit,DielEntry,skyText} from './Diel'
import FieldNet from './FieldNet'
import ChalkStory from './ChalkStory'
import Classroom,{ClassResult} from './Classroom'
import {CupLobby,CupIntro,CupResult,Awards,commentary,battleCupName} from './Nationals'
import Relic,{Resonance} from './Relic'
import RuneCircle from './RuneCircle'
import IceCave from './IceCave'
import Thermal from './Thermal'
import MigrationWatch from './MigrationWatch'
import Circuit from './Circuit'
import Mine from './Mine'
import Meadow,{places,regionPoints,wild,type Place} from './Meadow'
import {fieldWilds,fieldSpawn,fieldIsVisible,markFieldCapture,nextFieldRespawn} from './fieldSpawns'
import {followOpenFieldRoute,openFieldRoutes,fieldRouteOpen,type OpenFieldRouteId} from './openFieldRoutes'
import {craterLinks,craterObservations,craterWalkable,type CraterEntranceId,type CraterObservationId} from './craterAnnex'
import {ridgeLinks,ridgeObservations,ridgeWalkable,type AnnexEntranceId} from './forestAnnex'
import MonsterHero3D from './MonsterHero3D'
import {expeditionAnnex,regionExpeditionFamilies,expeditionFamily,expeditionPopulation} from './expansionEcology'
import type {ExpansionId} from './expansionSpecies'
import Stage,{Badge as MonsterBadge} from './MonstersStage3D'
import MonstersOnlineBattle from './MonstersOnlineBattle'
import * as bio from './biology'
import type {Save,Id,Battle,School} from './biology'
import {Observer,WaterSurvey,SurveyCard,observationNote,quest} from './Survey'
import {followRegionalAnnex,regionalAnnexAt,regionalAnnexWalkable,type RegionalAnnexIndex} from './regionalAnnex'
import {actSideEvent,sideEventDone,sideEventNear,sideEventsFor,type SideEventAction} from './sideEvents'
import {SideEventLedger,SideEventPanel} from './SideEventPanel'
import './monsters.css'

type RidgeObservationId=(typeof ridgeObservations)[number]['id']
type Page='snowLoad'|'sensors'|'redPen'|'silkTrail'|'river'|'echo'|'diel'|'watchlife'|'net'|'chalk'|'workshop'|'motion'|'yard'|'cellar'|'studio'|'shore'|'nursery'|'tower'|'grove'|'rivals'|'classroom'|'cup'|'ending'|'title'|'legendResearch'|'expedition'|'expeditionWatch'|'onlineBattle'|'intro'|'journal'|'dex'|'field'|'school'|'shop'|'lab'|'partner'|'evolved'|'battle'|'quiz'|'result'|'settings'|'confirm'|'sideEvent'|'route'|'observe'|'gate'|'deck'|'cave'|'circuit'|'thermal'|'ice'|'runes'|'relic'
type Props={onExit:()=>void;languageMode?:LanguageMode;problemMode?:GameMode;problemModePool?:string[];answerMode?:AnswerMode}
type PendingQuiz={earned:EarnedExperience[];offset:number;saved:Save}
type QuizSummary={base:number;bonus:number}
type Tr=(ja:string,en:string)=>string
const art='sprites/mini-game-titles/gakuro-monsters.webp'
function loaded(){
 try{return {s:bio.read(),error:false}}catch{return {s:null,error:true}}
}
function options(){
 try{return localStorage.getItem('learning_rogue.gakuro-monsters.options')==='2d'}catch{return false}
}
const FIELD_DISPLAY_KEY='learning_rogue.gakuro-monsters.field-display'
function prefers3dField(){
 try{return localStorage.getItem(FIELD_DISPLAY_KEY)!=='2d'}catch{return true}
}
function stat(m:ReturnType<typeof bio.moves>[number]){
 return [m.damage&&'⚔ '+m.damage,m.block&&'◆ '+m.block,m.poison&&'☠ '+m.poison,m.weak&&'↓ '+m.weak,m.heal&&'♥ '+m.heal,m.draw&&'＋'+m.draw,m.element,m.mana&&'✦+1',m.summon&&'✦召喚＋５',m.mirage&&'◇幻影６',m.freeze&&'❄凍結',m.burn&&'🔥'+m.burn,m.recoil&&'反動−'+m.recoil,m.description,m.exhaust&&'1×'].filter(Boolean).join('  ')
}
function Info({id,t,dex}:{id:Id;t:Tr;dex?:Save}){
 const [,el,info,strategy,next]=bio.species[id]
 return <div className="gm-copy"><h2>{bio.name(id)} <small>{el}</small></h2><p>{info}</p>
 <p>{strategy} {next?' → '+(dex&&!dex.seen.includes(next)?'???':bio.name(next)):''}</p>
 {id==='crab'&&<p>{dex&&(!dex.seen.includes('pincer')||!dex.seen.includes('bulwark'))?t('潮石で、攻めと守りの２つの道に分かれるよ。','A tide stone opens two paths: attack or defense.'):t('潮時計の干潟で、潮石を使おう。攻めのツキバサミ、守りのカサダテガニに分かれるよ。','Use a tide stone on the flats for an attacking claw or a defensive shell.')}</p>}
 {id==='oak'&&<p>{t('学ロモンスターズの伝説。学習ローグ本編の「カシの種」と「大樹のカシ」をヒントにした技を使うよ。','This legend is unique to Gakuro Monsters. Its skills draw on Oak Seed and Great Oak from Learning Rogue.')}</p>}
 {bio.isChalk(id)&&<p>{dex&&!dex.seen.includes('golem')?t('小学生編で出会える仲間だよ。','From the elementary campaign.'):t('小学生編の２体。精がゴーレムに進化するのは、学ロモンスターズだけだよ。','Two elementary campaign foes. Only here does the spirit evolve into the golem.')}</p>}</div>
}
const fieldSupports3D=(region:Save['region']|undefined)=>region==='forest'||region==='water'||region==='school'||region==='mine'||region==='city'||region==='volcano'||region==='snow'||region==='stars'||region==='dragon'

export default function GakuroMonsters({onExit,languageMode='JAPANESE',problemMode=GameMode.MIXED,problemModePool,answerMode='CHOICE'}:Props){
 const english=languageMode==='ENGLISH'
 const t:Tr=(ja,en)=>english?en:ja
 const [initial]=useState(loaded)
 const [save,setSave]=useState<Save|null>(initial.s),current=useRef(save)
 const [page,to]=useState<Page>('title'),[selected,select]=useState<Id>('ember')
 useRecentMiniGameGameplay(page==='field'||page==='battle')
 const [chalkFrom,returnTo]=useState<'partner'|'classroom'>('classroom')
 const [filters,changeFilters]=useState(initialReserve)
 const restoreMember=useRef<number|null>(null)
 const [idx,index]=useState(0),[school,choose]=useState<School>('rival')
 const [sideFocus,setSideFocus]=useState<string>()
 const [area,habitat]=useState<bio.Habitat>('forest')
 const [rare,showRare]=useState<Id|null>(null)
 const [peer,showRival]=useState<bio.Rival>('mio')
 const [revealedNative,setRevealedNative]=useState('')
 const [expedition,pickExpedition]=useState<{id:ExpansionId|LegendId;revealed:boolean}|null>(null)
 const [legendInsight,setLegendInsight]=useState<LegendId|null>(null)
 const [legendMiss,setLegendMiss]=useState(false)
 const [wildId,watch]=useState<bio.Wild>('silk')
 const fieldBattle=useRef(false)
 const fieldOrigin=useRef<{id:bio.Wild;site:number}|null>(null)
 const [foundSites,setFoundSites]=useState<Partial<Record<bio.Wild,string>>>({})
 const [fieldClock,tickFieldClock]=useState(0)
 const switchInputUntil=useRef(0),resultBeat=useRef<number|undefined>(undefined)
 const [battle,storeBattle]=useState<Battle|null>(null),battleNow=useRef<Battle|null>(null)
 const setBattle=(b:Battle)=>{battleNow.current=b;storeBattle(b)}
 const [quiz,setQuiz]=useState<PendingQuiz|null>(null),pendingQuiz=useRef<PendingQuiz|null>(null),quizOffset=useRef(0)
 const beforeTraining=useRef<{index:number;known:Map<number,string>}|null>(null)
 const [quizSummary,setQuizSummary]=useState<QuizSummary|null>(null),[quizSaveFailed,setQuizSaveFailed]=useState(false)
 const study=page==='quiz'
 React.useEffect(()=>()=>{pendingQuiz.current=null;window.clearTimeout(resultBeat.current)},[])
 // Only an explicit view choice is saved. Renderer failures are temporary.
 const [preferredField3d,setPreferredField3d]=useState(prefers3dField)
 const [field3dUnavailable,setField3dUnavailable]=useState(false)
 const [low,setLow]=useState(options)
 const natureView=preferredField3d&&!field3dUnavailable
 const readyField3d=useRef(false)
 const onField3dReady=React.useCallback((ready:boolean)=>{readyField3d.current=ready},[])
 React.useEffect(()=>{
  if(page!=='field'||study||!save)return
  const now=Date.now(),next=Math.min(nextFieldRespawn(save,now)??Infinity,annexWildRespawn(save,now)??Infinity)
  if(!Number.isFinite(next))return
  const timer=window.setTimeout(()=>tickFieldClock(v=>v+1),Math.max(1,next-now+8))
  return ()=>window.clearTimeout(timer)
 },[page,study,save,fieldClock])
 const [toast,say]=useState(''),[issue,error]=useState(initial.error?t('記録を読めません。上書きはしません。','Save unreadable. Overwriting disabled.'):'')
 const [origin,back]=useState<Page>('title')
 const feedback=useMonstersAudio({page,region:save?.region,time:save?.diel?.time,study,battle})
 const creatureAudio=useMonstersCreatureAudio(study||!['battle','result','observe','net','dex','partner','evolved','watchlife','journal','ending','lab'].includes(page))
 const playCry=creatureAudio.cry
 const capture=useRef<ReturnType<typeof captureReceipt>>(null)
 const revealNet=React.useCallback(()=>{
  const cue=capture.current?.(battle,save,'net')
  if(cue){feedback(cue);if(battle)playCry(battle.id)}
 },[battle,save,feedback,playCry])
 React.useLayoutEffect(()=>{
  // Aimed swings reveal automatically in FieldNet, before its optional Next.
  if(page==='net'||study)return
  const receipt=capture.current
  capture.current=null
  if(page==='result'){
   const cue=receipt?.(battle,save,'result')
   if(cue){feedback(cue);if(battle)playCry(battle.id)}
  }
 },[page,battle,save,study,feedback,playCry])
 function persist(s:Save){
  current.current=s;setSave(s)
  try{bio.write(s);error('');return true}catch{error(t('保存できません。この画面を閉じる前に空き容量をご確認ください。','Save failed. Please check available storage.'));return false}
 }
 function update(fn:(s:Save)=>void){
  const copy=structuredClone(current.current!)
  fn(copy);persist(copy)
 }
 function trySave(edit:(d:Save)=>boolean){
  const copy=structuredClone(current.current!)
  if(!edit(copy))return false
  // Don't leak an unsuccessful rename or transfer into the next unrelated autosave.
  try{bio.write(copy)}catch{return false}
  current.current=copy;setSave(copy);error('');return true
 }
 function saveProfile(change:ProfileChange){
  return trySave(d=>editProfile(d,idx,change))
 }
 function transfer(destination:'lead'|'reserve'){
  if(!trySave(d=>movePartner(d,idx,destination)))error(t('編成を保存できません。変更前の編成を残しました。','Unable to save. The previous team was kept.'))
 }
 function field(message=''){
  fieldOrigin.current=null
  say(message);to('field')
 }
 function start(id:Id){
  const fresh=bio.start(id)
  fieldOrigin.current=null;setFoundSites({})
  if(current.current){
   // Only the confirmed new-adventure path replaces an existing album.
   try{bio.write(fresh)}catch{error(t('開始できません。空き容量を確認してください。前の記録は残っています。','Free up storage before starting over. Your old save remains.'));return}
   current.current=fresh;setSave(fresh);error('')
   try{localStorage.removeItem(albumKey)}catch{error(t('前のアルバムは端末に残っています。','The prior album remains on this device.'))}
  }else persist(fresh)
  changeFilters(initialReserve);restoreMember.current=null;pickExpedition(null);setRevealedNative('')
  field(t('最初の調査だよ。痕跡に近づいて、イトマユを見つけよう。','Your first survey: approach the trail and look for Silk.'))}
 function finish(b:Battle,aimed=false,showFinalMove=false){
  const live=current.current!,copy=structuredClone(live)
  const index=live.squad[b.active],partner=live.roster[index]
  beforeTraining.current=partner?{index,known:bio.learnedBattleTechniques(partner)}:null
  bio.settle(copy,b)
  if(aimed&&copy.roster.length!==live.roster.length+1)return false
  const site=fieldOrigin.current
  if(b.outcome==='caught'&&copy.roster.length===live.roster.length+1&&site?.id===b.id){
   markFieldCapture(copy,site.id,Date.now(),site.site)
   fieldOrigin.current=null
  }
  if(!b.school&&b.outcome==='caught'&&copy.roster.length===live.roster.length+1)markAnnexWildCapture(copy,b.id,Date.now())
  const saved=persist(copy)
  if(saved&&b.outcome==='caught'&&expedition?.id===b.id)pickExpedition(null)
  capture.current=captureReceipt(live,copy,b,saved)
  setBattle(b)
  setQuizSummary(null)
  // Saving the ordinary result first preserves progress if the quiz is skipped, fails to load, or the tab closes.
  const earned=saved?battleExperience(live,copy):[]
  if(earned.length){
   const pending={earned,offset:quizOffset.current,saved:copy}
   quizOffset.current+=3
   pendingQuiz.current=pending;setQuiz(pending);setQuizSaveFailed(false)
  }
  if(!aimed){
   const nextPage=earned.length?'quiz':'result'
   // Save immediately; keep either battle view audible through the final move.
   if(showFinalMove)resultBeat.current=window.setTimeout(()=>to(nextPage),fieldMoveSeconds*1000)
   else to(nextPage)
  }
  return true
 }
 function finishQuiz(expected:PendingQuiz,correct:number){
  if(pendingQuiz.current!==expected)return
  pendingQuiz.current=null
  const live=current.current
  let bonus=0
  if(correct===3&&live===expected.saved){
   const next=structuredClone(live)
   bonus=addBattleQuizBonus(next,expected.earned,correct)
   if(bonus){
    try{
     if(localStorage.getItem(bio.storageKey)===JSON.stringify(live)){
      bio.write(next);current.current=next;setSave(next);error('')
     }else{
      bonus=0;error(t('別の画面で記録が更新されたため、ボーナスは保存しませんでした。','The save changed elsewhere, so the bonus was not written.'))
     }
    }catch{
     pendingQuiz.current=expected;setQuizSaveFailed(true);return
    }
   }
  }
  setQuizSummary({base:expected.earned.reduce((sum,row)=>sum+row.xp,0),bonus})
  setQuiz(null);to('result')
 }
 function launch(id:Id,school?:School){
  creatureAudio.prepareBattle()
  fieldBattle.current=page==='field'&&readyField3d.current&&natureView&&!low&&fieldSupports3D(current.current?.region)
  update(s=>bio.record(s,id));setBattle(bio.encounter(current.current!,id,school));creatureAudio.cry(id);to('battle')
 }
 function fieldSiteKey(s:Save,k:bio.Wild,site:number){
  return site+':'+(s.fieldCaptures?.[k]?.at??'first')
 }
 function discoverWild(k:bio.Wild){
  const live=current.current
  if(!live||live.forestArea||live.volcanoArea)return
  const spot=fieldSpawn(live,k,Date.now())
  if(!spot)return
  const key=fieldSiteKey(live,k,spot.site)
  setFoundSites(previous=>previous[k]===key?previous:{...previous,[k]:key})
 }
 function walkField(p:{x:number;y:number}){
  const live=current.current
  if(!live)return
  const regional=regionalAnnexAt(live.region,live.regionalAnnex)
  if(regional){if(regionalAnnexWalkable(regional,p)){say('');update(d=>Object.assign(d,p))}return}
  if(live.forestArea||live.volcanoArea){if(live.volcanoArea?craterWalkable(p):ridgeWalkable(p)){say('');update(d=>Object.assign(d,p))}return}
  const at={...live,...p},now=Date.now()
  const sensed=fieldWilds(live.region).flatMap(id=>{
   const spot=fieldIsVisible(at,id,now)?fieldSpawn(at,id,now):undefined
   return spot?[[id,fieldSiteKey(at,id,spot.site)] as const]:[]
  })
  if(sensed.length)setFoundSites(previous=>sensed.every(([id,key])=>previous[id]===key)?
   previous:{...previous,...Object.fromEntries(sensed)})
  say('');update(d=>Object.assign(d,p))
 }
 function followRegional(id:RegionalAnnexIndex){
  const live=current.current
  if(!live||study||page!=='field')return false
  const map=regionalAnnexAt(live.region,id)
  if(!map)return false
  const inside=live.regionalAnnex!==undefined,probe={...live}
  if(!followRegionalAnnex(probe,id))return false
  if(!trySave(d=>followRegionalAnnex(d,id))){
   error(t('場所を保存できません。入口の手前にとどまりました。','Unable to save your location. You stayed at the trail.'))
   return false
  }
  field(inside?t('元のフィールドへ戻った','Back in the main field'):t(map.ja,map.en))
  return true
 }
 function followRoute(id:OpenFieldRouteId){
  const live=current.current
  if(!live||live.regionalAnnex!==undefined||live.forestArea||live.volcanoArea||!natureView||low||study||page!=='field')return false
  const route=openFieldRoutes(live.region).find(link=>link.id===id)
  if(!route||Math.max(Math.abs(route.exit.x-live.x),Math.abs(route.exit.y-live.y))!==1)return false
  // Meadow has accepted the step. Save one transaction at the destination,
  // never a transient position on the crossing tile or a second autosave.
  if(!trySave(d=>{d.x=route.exit.x;d.y=route.exit.y;return followOpenFieldRoute(d,id)}))return false
  field(t(route.ja,route.en))
  return true
 }
 function followRidge(id:AnnexEntranceId){
  const live=current.current
  if(!live||live.regionalAnnex!==undefined||live.region!=='forest'||!bio.forestOpen(live)||study||page!=='field')return false
  const link=ridgeLinks.find(r=>r.id===id)
  if(!link)return false
  const outbound=live.forestArea!=='ridge',exit=outbound?link.mainExit:link.ridgeExit
  if(Math.max(Math.abs(exit.x-live.x),Math.abs(exit.y-live.y))!==1)return false
  if(!trySave(d=>{
   if(outbound)d.forestArea='ridge'
   else delete d.forestArea
   Object.assign(d,outbound?link.ridgeArrival:link.mainArrival)
   return true
  })){error(t('場所を保存できません。入口の手前にとどまりました。空き容量を確認してください。','Unable to save your location. You stayed at the entrance. Check available storage.'));return false}
  field(outbound?t(link.ja,link.en):t('翠緑の森へ戻った','Back in Jade Forest'))
  return true
 }
 function inspectRidge(id:RidgeObservationId){
  const live=current.current,point=ridgeObservations.find(note=>note.id===id)
  if(!live||live.forestArea!=='ridge'||study||page!=='field'||!point||
    Math.hypot(live.x-point.cell.x,live.y-point.cell.y)>1.5)return false
  if(live.ridgeNotes?.includes(id))return true
  if(trySave(d=>{d.ridgeNotes=[...(d.ridgeNotes??[]),id];return true}))return true
  error(t('観察メモを保存できません。空き容量を確認してください。','Unable to save the observation. Check available storage.'))
  return false
 }
 function followCrater(id:CraterEntranceId){
  const live=current.current
  if(!live||live.regionalAnnex!==undefined||live.region!=='volcano'||!bio.volcanoOpen(live)||study||page!=='field')return false
  const link=craterLinks.find(r=>r.id===id)
  if(!link)return false
  const outbound=live.volcanoArea!=='crater',exit=outbound?link.mainExit:link.craterExit
  if(Math.max(Math.abs(exit.x-live.x),Math.abs(exit.y-live.y))!==1)return false
  if(!trySave(d=>{
   if(outbound)d.volcanoArea='crater'
   else delete d.volcanoArea
   Object.assign(d,outbound?link.craterArrival:link.mainArrival)
   return true
  })){error(t('場所を保存できません。入口の手前にとどまりました。空き容量を確認してください。','Unable to save your location. You stayed at the entrance. Check available storage.'));return false}
  field(outbound?t('火口縁の観測路','Crater rim survey trail'):t('紅蓮のマップへ戻った','Back in the Guren field'))
  return true
 }
 function inspectCrater(id:CraterObservationId){
  const live=current.current,point=craterObservations.find(note=>note.id===id)
  if(!live||live.region!=='volcano'||live.volcanoArea!=='crater'||study||page!=='field'||!point||
    Math.hypot(live.x-point.cell.x,live.y-point.cell.y)>1.5)return false
  if(live.craterNotes?.includes(id))return true
  if(trySave(d=>{d.craterNotes=[...(d.craterNotes??[]),id];return true}))return true
  error(t('観察メモを保存できません。空き容量を確認してください。','Unable to save the observation. Check available storage.'))
  return false
 }
 function visit(k:Place|undefined,net:boolean,observe=false,battleOnly=false){
  const s=current.current!
  if(s.regionalAnnex!==undefined||s.forestArea||s.volcanoArea)return
  if(!k){say(battleOnly?t('バトルできる生き物の近くに行こう。','Move closer to a creature to battle.'):net?t('生き物のそばで網を振ろう。','Approach a creature first.'):t('地図の目印をタップして近づこう。','Tap a landmark to walk there.'));return}
  if(bio.dielTarget(k)){
   if(!net&&bio.nearVisitor(s,k)){update(d=>bio.record(d,k));creatureAudio.cry(k);to('watchlife')}
   return
  }
  if(k==='rival'){showRival('mio');to('rivals');return}
  if(k==='groveExit'){update(d=>bio.travel(d,'forest'));field();return}
  if(k==='waterExit'){update(d=>bio.travel(d,'water'));field();return}
  if(k==='mineExit'){update(d=>bio.travel(d,'mine'));field();return}
  if(k==='cityExit'){update(d=>bio.travel(d,'city'));field();return}
  if(k==='volcanoExit'){update(d=>bio.travel(d,'volcano'));field();return}
  if(k==='snowExit'){update(d=>bio.travel(d,'snow'));field();return}
  if(k==='starsExit'){update(d=>bio.travel(d,'stars'));field();return}
  if(k==='relic'){to('relic');return}
  if(k==='runes'){to('runes');return}
  if(k==='ice'){to('ice');return}
  if(k==='thermal'){to('thermal');return}
  if(k==='circuit'){to('circuit');return}
  if(k==='cave'){to('cave');return}
  if(k==='gate'){to('gate');return}
  if(k==='trail'){update(d=>bio.travel(d,'school'));field();return}
  if(wild(k)){
   const spot=fieldSpawn(s,k,Date.now())
   if(!spot||Math.hypot(s.x-spot.x,s.y-spot.y)>1.55){
    say(t('あたりを歩いて、新しい痕跡を探そう。','Walk nearby and look for fresh signs.'))
    if(page==='observe')field()
    return
   }
   discoverWild(k)
   fieldOrigin.current={id:k,site:spot.site}
   if(observe){update(d=>bio.record(d,k));watch(k);creatureAudio.cry(k);to('observe');return}
   if(!net){launch(k);return}
   fieldBattle.current=page==='field'&&readyField3d.current&&natureView&&!low&&fieldSupports3D(s.region)
   const b=bio.encounter(s,k)
   const chance=bio.fieldRate(s,k)
   if(Math.random()*100<chance){b.outcome='caught';finish(b)}
   else{creatureAudio.prepareBattle();b.log=t('網をよけた！ 弱らせて再挑戦しよう。','It dodged! Weaken it first.');update(s=>bio.record(s,k));setBattle(b);creatureAudio.cry(k);to('battle')}
  }else if(k==='herbs'){update(s=>{s.potions+=2;s.herbs=true});say(t('薬草を発見！ 回復薬を2個入手。','Found herbs! +2 potions.'))}
  else if(k==='shop'||k==='lab'){say('');to(k)}
  else {choose(k);to('school')}
 }
 const title=()=>{say('');to('title')}
 const book=(dest:Page,from:Page)=>{select(current.current?.seen[0]||'ember');back(from);to(dest)}
 let fieldScene:React.ReactNode=null
 const frame=(children:React.ReactNode)=> <div className="gm-game" data-gakuro-monsters={page}>
 {issue&&<div role="alert" className="gm-error">{issue}</div>}
 {fieldScene}
 {page==='result'&&quizSummary&&<p className="gm-battle-xp" role="status" data-gm-battle-xp={quizSummary.base+quizSummary.bonus}>
 {t('今回の獲得経験値：','Battle XP: ')}{quizSummary.base+quizSummary.bonus}{quizSummary.bonus>0&&'（'+t('全問正解 ×1.2 · ボーナス +','All correct ×1.2 · Bonus +')+quizSummary.bonus+'）'}</p>}
 {children}</div>
 const heading=(label:string,go:()=>void=()=>field())=><header className="gm-strip"><button onClick={go}>{t('‹ 戻る','‹ Back')}</button><strong>{label}</strong></header>
 const box=(children:React.ReactNode)=>frame(<section className="gm-page">{children}</section>)
 const quizPanel=quiz&&<section className="gm-post-battle-quiz" data-gm-post-battle-quiz aria-label={t('バトル後の問題','Post-battle questions')}>
 {quizSaveFailed?<div className="gm-page" role="alert"><p>{t('ボーナスを保存できません。通常の経験値は保存済みです。','Could not save the bonus. Base XP is already saved.')}</p>
  <button type="button" onClick={()=>finishQuiz(quiz,3)}>{t('ボーナスの保存を再試行','Retry saving the bonus')}</button></div>
 :<div className="gm-post-battle-questions"><MiniGameProblemChallenge
  mode={problemMode} modePool={problemModePool} answerMode={answerMode} languageMode={languageMode}
  rewardHint={t('3問全問正解で経験値1.2倍','Get all 3 right for 1.2× battle XP')}
  problemOffset={quiz.offset} ignoreAssignment onComplete={count=>finishQuiz(quiz,count)}/></div>}
 </section>
 if(page==='title')return frame(<section className="gm-title" style={{backgroundImage:'linear-gradient(0deg,#092f36 4%,#092f36aa 33%,transparent 66%),url("'+assetUrl(art)+'")'}}>
 <div><small>BIOLOGY CLUB · FIELD JOURNAL</small><h1>{t('学ロモンスターズ','GAKURO MONSTERS')}</h1><h2>{t('生物部の大冒険','The Biology Club Expedition')}</h2></div>
 <div className="gm-actions">
 {save&&<button className="gm-cta" onClick={()=>field()}>{t('つづきから','Continue')}</button>}
 <button className={!save?'gm-cta':''} disabled={initial.error} onClick={()=>{select('ember');to(save?'confirm':'intro')}}>{t('はじめから','New game')}</button>
 <button className="gm-online-entry" data-monsters-online-entry="" onClick={()=>to('onlineBattle')}>{t('オンラインバトル','Online battle')}</button>
 {save&&<button onClick={()=>book('dex','title')}>{t('生物図鑑','Field guide')}</button>}
 <button onClick={()=>book('settings','title')}>{t('設定','Settings')}</button>
 <button onClick={onExit}>{t('学習ローグへ戻る','Exit')}</button></div></section>)
 if(page==='onlineBattle')return frame(<MonstersOnlineBattle
  team={(save?.squad??[]).flatMap(i=>{const member=save?.roster[i];return member?[{id:member.id,level:bio.level(member)}]:[]})}
  saveError={!!initial.error} lowPower={low} english={english} t={t} onTitle={title}
  onAdventure={()=>{if(save)field();else if(!initial.error){select('ember');to('intro')}}}/>)
 if(page==='confirm')return box(<>{heading(t('新しい冒険','New adventure'),title)}<p>{t('相棒を決定すると、このミニゲームの記録と記念アルバムの写真が消えます。','Choosing a partner erases this game’s save and local album.')}</p><button onClick={()=>to('intro')}>{t('相棒選びへ','Choose partner')}</button></>)
 if(page==='settings')return box(<>{heading(t('表示設定','Display'),()=>to(origin))}<button aria-pressed={low} onClick={()=>{try{localStorage.setItem('learning_rogue.gakuro-monsters.options',low?'3d':'2d')}catch{say(t('設定は今回のみです。','Setting applies only in this session.'))}setLow(!low)}}>{t('生き物の軽量表示','Lite mode')+' · '+(low?'ON':'OFF')}</button><p>{toast}</p></>)
 if(page==='intro')return box(<>{heading(t('生物室 · はじまりの学園地区','School biology lab'),title)}
 <div className="gm-intro"><div className="gm-mentor"><MonsterHero3D lowPower={low}/></div><p>{t('生物部の先輩「顧問から捕獲網と図鑑、研究ノートに回復薬をもらったよ。まずは若葉学園の研究認定証を目指そう！ 相棒はだれにしようかな？」','Biology Club Senior: Choose a partner and take your net, journal and potions to Wakaba Academy. Earn a certificate for the national championship!')}</p></div>
 <div className="gm-actions">{bio.starters.map(id=><button className={id===selected?'gm-cta':''} key={id} onClick={()=>select(id)}>{bio.name(id)}</button>)}</div>
 <div className="gm-pair"><div className="gm-view"><Stage english={english} mode="partner" monsterId={selected} name={bio.name(selected)} lowPower={low}/></div><Info t={t} id={selected}/></div>
 <button className="gm-cta" onClick={()=>start(selected)}>{t('この子と出発','Set off together')}</button></>)
 const s=save!,lead=s.roster[s.squad[0]],partner=s.roster[idx]??lead
 const sideFeature=regionalAnnexAt(s.region,s.regionalAnnex)?.feature
 const sideEvents=sideEventsFor(s.region)
 const sideNearby=sideEvents.find(event=>sideEventNear(s,event,sideFeature)&&!sideEventDone(s,event))
 const sideSelected=sideEvents.find(event=>event.id===sideFocus&&sideEventNear(s,event,sideFeature))
 const funds=t('研究資金 ','Coins ')+s.coins
 const schoolGoal=!s.seen.includes('silk')?t('イトマユを発見','Find Silk'):!s.wins.includes('member')?t('若葉部員と対戦','Meet the member'):!s.wins.includes('captain')?t('若葉部長に挑戦','Challenge the captain'):t('若葉の研究認定証 ✓','Wakaba certified ✓')
 const story=storyGuidance(s,t)
 const goal=story?.label??quest(s,t)
 const storyPlace:Place|undefined=story?.place??(story?.step==='report'?'lab':story?.step==='member'?'member':story?.step==='captain'?'captain':story?.target)
 const storyTravel=story?.step==='forest'||story?.step==='water'||story?.step==='travel'
 const immersiveField=natureView&&!low&&fieldSupports3D(s.region)
 const outgoing=immersiveField&&(story?.step==='forest'||story?.step==='water'||story?.step==='travel')&&
  openFieldRoutes(s.region).find(link=>link.exit.x===14&&fieldRouteOpen(s,link))
 const regionalTrail=regionalAnnexAt(s.region,s.regionalAnnex)
 const fieldGoal=regionalTrail?t(regionalTrail.ja,regionalTrail.en)+' · '+t('自由探索','Free exploration'):s.volcanoArea?t('火口の尾根と湯けむり谷を見比べよう','Compare the crater rim and the steaming ravine'):
  s.forestArea?t('高い道と沢沿いを見比べよう','Compare the high trail and the streamside'):
  outgoing?t(outgoing.ja+'を歩こう','Walk: '+outgoing.en.toLowerCase()):goal
 const fieldNow=Date.now(),wildSites:Partial<Record<bio.Wild,{x:number;y:number;revealed:boolean}|null>>={}
 for(const id of s.regionalAnnex!==undefined||s.forestArea||s.volcanoArea?[]:fieldWilds(s.region)){
  const spot=fieldSpawn(s,id,fieldNow)
  wildSites[id]=spot?{x:spot.x,y:spot.y,revealed:foundSites[id]===fieldSiteKey(s,id,spot.site)}:null
 }
 const targetSite=story?.target?wildSites[story.target]:undefined
 const targetResting=targetSite===null
 const objectiveHint=fieldObservationHint(story,targetSite,t)
 const enterCup=()=>{if(bio.eligible(s))to(s.cup===8?'ending':'cup')}
 const cupButton=bio.eligible(s)&&<button className="gm-cta" onClick={enterCup}>{s.cup===8?t('優勝の記録','Champion record'):t('全国生物研究選手権','National championship')}</button>
 function round(next:Battle|undefined){
  if(!next)return
  creatureAudio.prepareBattle()
  fieldBattle.current=false
  fieldOrigin.current=null
  update(d=>bio.record(d,next.id));setBattle(next);creatureAudio.cry(next.id);to('battle')
 }
 const visitor=bio.dielVisitor(s)
 if(page==='diel')return box(<>{heading(t('生き物の一日','Wildlife clock'),()=>to(origin))}
  <DayPlan s={s} t={t} save={(time,sky)=>{
   update(d=>{bio.rest(d,time,sky)})
   field()
  }}/></>)
 if(page==='echo')return box(<>{heading(t('森の光を追う','Forest signals'))}
  {bio.echoOpen(s)||s.echo===6?<EchoTrail s={s} t={t} low={low} english={english} update={update} close={()=>field()}
   guide={id=>{select(id);showRare(null);back('echo');to('dex')}}/>:
   <><p>{t('翠緑の森で、手帳「生き物の一日」を夜と霧にしよう。✧の光を観察すると、隠れ道の調査ができるよ。','In Jade Forest choose Night and Fog in Wildlife clock, then observe ✧ to investigate the hidden path.')}</p>
   {s.region==='forest'&&<button onClick={()=>{back('echo');to('diel')}}>{t('生き物の一日','Wildlife clock')}</button>}
   <button onClick={()=>field()}>{t('フィールドへ','Back to field')}</button></>}
 </>)
 if(page==='watchlife'&&visitor)return box(<>{heading(bio.name(visitor)+' · '+skyText(s,t))}
  <DielVisit id={visitor} echo={()=>to('echo')} s={s} t={t} low={low} update={update} close={()=>field()}
   guide={()=>{select(visitor);back('field');to('dex')}}/></>)
 if(page==='workshop')return box(<>{heading(t('きおく装置のなぞ','Memory mystery'),()=>to('journal'))}
  <Workshop s={s} t={t} english={english} low={low} update={update}
   guide={()=>{select('gremlin');back('workshop');to('dex')}} partner={i=>{index(i);back('workshop');to('partner')}}/></>)
 if(page==='motion')return box(<>{heading(t('生物部の動きラボ','Motion lab'),()=>to('journal'))}
  <MotionLab s={s} t={t} english={english} low={low} update={update}
   guide={id=>{select(id);back('motion');to('dex')}} partner={i=>{index(i);back('motion');to('partner')}}/></>)
 if(page==='yard')return box(<>{heading(t('校庭の足あとと羽音','Tracks and wings'),()=>to('journal'))}
  <Yard s={s} t={t} english={english} low={low} update={update}
   guide={id=>{select(id);back('yard');to('dex')}} partner={i=>{index(i);back('yard');to('partner')}}/></>)
 if(page==='cellar')return box(<>{heading(t('校舎のねいき','Breathing below'),()=>to('journal'))}
  <Cellar s={s} t={t} english={english} low={low} update={update} chalk={()=>to('classroom')} fight={()=>round(bio.startCellar(s))}
   guide={()=>{select('schoolwyrm');back('cellar');to('dex')}} partner={i=>{index(i);back('cellar');to('partner')}}/></>)
 if(page==='studio')return frame(<Studio s={s} t={t} low={low} close={()=>to(origin)}/>)
 if(page==='shore'&&bio.towerOpen(s))return box(<>{heading(t('潮時計の干潟','Tidal flats'),()=>to('journal'))}
  <Shore s={s} t={t} low={low} english={english} update={update} fight={()=>round(bio.startCoast(s))}
   meet={i=>{index(i);back('shore');to('partner')}} show={i=>{index(i);back('shore');to('evolved')}}
   guide={()=>{select('crab');back('shore');to('dex')}}/></>)
 if(page==='nursery')return box(<>{heading(t('小さな保護区','Sanctuary'),()=>to('journal'))}
  <Sanctuary s={s} t={t} low={low} english={english} area={area} choose={habitat} update={update}
   meet={i=>{index(i);back('nursery');to('partner')}}
   walk={i=>{update(d=>{bio.chooseWalker(d,i)});field(bio.name(s.roster[i].id)+t('と散歩中',' is following'))}}/></>)
 if(page==='tower'&&bio.towerOpen(s))return box(<>{heading(t('研究塔・第一棟','First Research Tower'),()=>to('journal'))}
  <Tower s={s} t={t} update={update} key={s.tower?.run?.floor??0}
   fight={(door,lead,rev)=>{
    let match:Battle|undefined
    update(d=>{match=bio.startFloor(d,door,lead,rev)})
    if(match){creatureAudio.prepareBattle();setBattle(match);creatureAudio.cry((match as Battle).id);to('battle')}
   }}/></>)
 if(page==='grove')return box(<>{heading(t('消えた森の灯','Lost forest lights'),()=>to('journal'))}
  <LostLights s={s} t={t} low={low} english={english} update={update} start={()=>round(bio.startTrial(s))}
   partner={()=>{index(s.roster.findIndex(p=>p.id==='oak'));back('grove');to('partner')}}
   guide={()=>{select('oak');back('grove');to('dex')}}/></>)
 if(page==='rivals')return box(<>{heading(t('共同研究ノート','Research partners'),()=>to('journal'))}
  <RivalBook s={s} t={t} low={low} id={peer} choose={showRival}
   submit={path=>update(d=>{bio.fileProject(d,peer,path)})} start={()=>round(bio.startRival(s,peer))}
   edit={()=>{index(s.squad[0]);back('rivals');to('deck')}}/></>)
 const chalkStory=(from:'partner'|'classroom')=>{returnTo(from);to('chalk')}
 if(page==='chalk'){
  const leave=()=>to(chalkFrom)
  const i=bio.chalkIndex(s)
  return box(<>{heading(t('夜の黒板 · 進化','Chalk evolution'),leave)}
   <ChalkStory s={s} t={t} low={low} english={english} leave={leave}
    confirm={()=>update(d=>{
     if(d.roster[i]?.id==='chalk'&&bio.chalkIndex(d)===i)bio.evolve(d.roster[i],d)
    })}
    duel={chalkFrom==='classroom'&&s.squad[0]===i&&bio.canPractice(s)?()=>round(bio.practice(s)):undefined}/></>)
 }
 if(page==='classroom')return box(<>{heading(t('夜の黒板','Night classroom'),()=>to('journal'))}
  <Classroom story={()=>chalkStory('classroom')} s={s} t={t} low={low} english={english} update={update} duel={()=>round(bio.practice(s))}
   deck={()=>{index(bio.chalkIndex(s));back('classroom');to('deck')}}
   guide={()=>{select(s.roster[bio.chalkIndex(s)].id);back('classroom');to('dex')}}/></>)
 if(page==='cup')return box(<>{heading(t('全国生物研究選手権','National championship'))}
  <CupLobby s={s} t={t} low={low} english={english} start={()=>round(bio.startCup(s))}
   edit={()=>{index(s.squad[0]);back('cup');to('deck')}} journal={()=>to('journal')}/></>)
 if(page==='ending')return box(<Awards s={s} t={t} leave={()=>field(t('全国王者 · 冒険は続く！','Champion · the journey continues!'))}
  next={<ChampionNext s={s} t={t} onTower={()=>to('tower')} relay={<TowerRelay s={s} t={t} creatureAudio={creatureAudio}/>}/>}/>)
 const forest=s.region==='forest',water=s.region==='water',mine=s.region==='mine',city=s.region==='city',volcano=s.region==='volcano',snow=s.region==='snow',stars=s.region==='stars',dragon=s.region==='dragon'
 const guide=<SurveyCard s={s} t={t} lab={page==='lab'} submit={()=>update(d=>{bio.reportDew(d,'dew')})}/>
 function goNext(dest:bio.Region){
  if(nextRegion(current.current!)!==dest)return
  if(trySave(d=>{bio.travel(d,dest);return d.region===dest}))field()
  else error(t('移動を保存できません。現在地に残りました。','Travel was not saved. You stayed here.'))
 }
 const forward=<NextRegion s={s} t={t} onTravel={goNext}/>
 function goExpedition(destination:bio.Region){
  if(!current.current||!planResearchExpedition(current.current,destination))return
  if(trySave(d=>{
   const trip=planResearchExpedition(d,destination)
   if(!trip)return false
   Object.assign(d,trip.arrival);return true
  }))field(t('調査先に到着しました','Arrived at the research site'))
  else error(t('遠征を保存できません。出発地点に残りました。','Trip was not saved. You stayed at your starting point.'))
 }
 const primaryMapDestination=page==='route'?nextRegion(s):undefined
 const travel=<div className="gm-actions">
 {dragon&&<button className="gm-cta" onClick={()=>{update(d=>bio.travel(d,'stars'));field()}}>{t('星詠みへ戻る','Back to Hoshiyomi')}</button>}
 {stars&&<button className="gm-cta" disabled={!bio.dragonOpen(s)} onClick={()=>{update(d=>bio.travel(d,'dragon'));field(t('竜星総合学園 · 天空の遺跡へ','Ryusei · Sky ruins'))}}>{t('竜星総合学園へ','To Ryusei')}</button>}
 {stars&&<button className="gm-cta"  onClick={()=>{update(d=>bio.travel(d,'snow'));field()}}>{t('白銀学園へ戻る','Back to Shirogane')}</button>}
 {snow&&<button className="gm-cta" disabled={!bio.starsOpen(s)} onClick={()=>{update(d=>bio.travel(d,'stars'));field(t('星詠み魔法学園 · 月あかりの森へ','Hoshiyomi · Moonlit woods'))}}>{t('星詠み魔法学園へ','To Hoshiyomi')}</button>}
 {snow&&<button className="gm-cta"  onClick={()=>{update(d=>bio.travel(d,'volcano'));field()}}>{t('紅蓮学園へ戻る','Back to Guren')}</button>}
 {volcano&&primaryMapDestination!=='snow'&&<button className="gm-cta" disabled={!bio.snowOpen(s)} onClick={()=>{update(d=>bio.travel(d,'snow'));field()}}>{t('白銀学園へ','To Shirogane')}</button>}
 {volcano&&<button className="gm-cta"  onClick={()=>{update(d=>bio.travel(d,'city'));field()}}>{t('雷明科学学園へ戻る','Back to Raimei')}</button>}
 {city&&primaryMapDestination!=='volcano'&&<button className="gm-cta" disabled={!bio.volcanoOpen(s)} onClick={()=>{update(d=>bio.travel(d,'volcano'));field()}}>{t('紅蓮学園へ','To Guren')}</button>}
 {city&&<button className="gm-cta"  onClick={()=>{update(d=>bio.travel(d,'mine'));field()}}>{t('岩峰工科学園へ戻る','Back to Iwamine')}</button>}
 {mine&&primaryMapDestination!=='city'&&<button className="gm-cta" disabled={!bio.cityOpen(s)} onClick={()=>{update(d=>bio.travel(d,'city'));field()}}>{t('雷明科学学園へ','To Raimei')}</button>}
 {mine&&<button className="gm-cta"  onClick={()=>{update(d=>bio.travel(d,'water'));field()}}>{t('水鏡学園へ戻る','Back to Mikagami')}</button>}
 {water&&<button className="gm-cta" disabled={!bio.mineOpen(s)} onClick={()=>{update(d=>bio.travel(d,'mine'));field(t('岩峰工科学園 · しま模様とつめあとを探そう','Iwamine · look for stripes and tracks'))}}>{t('岩峰工科学園へ','To Iwamine')}</button>}
 {forest&&<button className="gm-cta"  disabled={!bio.waterOpen(s)} onClick={()=>{
  update(d=>bio.travel(d,'water'));field(t('水鏡学園 · 川の流れと生き物を調べよう','Mikagami · study currents and wildlife'))
 }}>{t('水鏡学園へ','To Mikagami')}</button>}
 {!dragon&&!stars&&!snow&&!volcano&&!city&&!mine&&<button className="gm-cta" disabled={!forest&&!bio.forestOpen(s)} onClick={()=>{
  update(d=>bio.travel(d,forest?'school':'forest'));field(forest?t('学園地区','Campus'):t('翠緑の森 · 光と落ち葉を調べよう','Jade Forest · watch the lights and leaves'))
 }}>{forest?t('学園地区へ戻る','Back to campus'):water?t('翠緑の森へ戻る','Back to Jade Forest'):t('翠緑の森へ','To Jade Forest')}</button>}
 </div>
 if(page==='relic')return box(<>{heading(t('竜星総合学園 · 星竜の遺跡','Ryusei · Star ruins'))}
  {bio.atGlideStudy(s)&&<GlideStudy s={s} t={t} save={trySave} fight={id=>{const live=current.current;if(id==='glidlet'&&live&&bio.atGlideStudy(live)&&live.seen.includes(id))launch(id)}}/>}
  <Relic s={s} t={t} submit={route=>update(d=>{bio.finishRelic(d,route)})}/></>)
 if(page==='runes')return box(<>{heading(t('星詠み魔法学園 · 古代遺跡','Hoshiyomi · Ruins'))}
  {bio.atSkyTrace(s)&&<SkyTrace s={s} t={t} save={trySave} fight={id=>{const live=current.current;if(id==='starroller'&&live&&bio.atSkyTrace(live)&&live.seen.includes(id))launch(id)}}/>}
  <RuneCircle s={s} t={t} submit={route=>update(d=>{bio.finishRunes(d,route)})}/></>)
 if(page==='snowLoad'&&bio.atSnowDesk(s)&&s.seen.includes('sledbug'))return box(<>{heading(t('白銀 · 雪の上の荷運び','Shirogane · Snow delivery'),()=>to('ice'))}
  <SnowDesk s={s} t={t} low={low} english={english} save={trySave} fight={()=>launch('sledbug')}/></>)
 if(page==='ice')return box(<>{heading(t('白銀学園 · 氷の洞窟','Shirogane · Ice Cave'))}
  {bio.atSnowDesk(s)&&<button data-snow-load="" className="gm-cta" onClick={()=>{
   if(s.seen.includes('sledbug')||trySave(bio.visitSnowDesk))to('snowLoad')
   else error(t('発見を保存できません。空き容量を確認してください。','Discovery not saved. Check available storage.'))
  }}>{t('雪の上の荷運び · 任意調査','Snow delivery · Optional')}{s.snowLoad===2?' ✓':''}</button>}
  <IceCave s={s} t={t} submit={route=>update(d=>{bio.finishSlide(d,route)})}/></>)
 if(page==='thermal')return box(<>{heading(t('紅蓮学園 · 観測所','Guren · Observatory'))}
  {forward}
  {s.thermal&&<MigrationWatch t={t}/>}
  {bio.atConeDesk(s)&&<ConeStudy s={s} t={t} low={low} english={english} save={trySave} fight={()=>launch('conelet')}/>}
  <Thermal s={s} t={t} submit={route=>update(d=>{bio.finishHike(d,route)})}/></>)
 if(page==='sensors'&&bio.atSensors(s)&&bio.sensorKnown(s))return box(<>{heading(t('雷明 · ふたつの感覚器','Raimei · Two senses'),()=>to('circuit'))}
  <SensorStudy s={s} t={t} low={low} english={english} save={trySave} fight={id=>launch(id)}/></>)
 if(page==='circuit')return box(<>{heading(t('雷明科学学園 · 回路室','Raimei · Circuits'))}
  {forward}
  {bio.atSensors(s)&&<button data-sensors="" className="gm-cta" onClick={()=>{
   if(bio.sensorKnown(s)||trySave(bio.visitSensors))to('sensors')
   else error(t('発見を保存できません。空き容量を確認してください。','Discovery not saved. Check available storage.'))
  }}>{t('ふたつの感覚器 · 任意調査','Two senses · Optional')}{s.senses===15?' ✓':''}</button>}
  <Circuit s={s} t={t} submit={turns=>update(d=>{bio.connectCircuit(d,turns)})}/></>)
 if(page==='cave')return box(<>{heading(t('岩峰工科学園 · 洞窟','Iwamine · Cave'))}
  {forward}
  {bio.atBatDesk(s)&&<BatStudy s={s} t={t} low={low} english={english} save={trySave} fight={()=>launch('earbat')}/>}
  <Mine s={s} t={t} submit={path=>update(d=>{bio.crossCave(d,path)})}/></>)
 if(page==='river'&&bio.atRiver(s))return box(<>{heading(t('水門 · 川底','Riverbed'),()=>to('gate'))}
  <RiverStudy t={t} s={s} low={low} english={english} saveTrial={trySave} submit={choice=>trySave(d=>bio.noteRiver(d,choice))} fight={id=>launch(id)}/></>)
 if(page==='gate')return box(<>{heading(t('水鏡学園 · 水門','Mikagami gates'))}
  {bio.atRiver(s)&&<button className="gm-cta" onClick={()=>{
   if(trySave(bio.visitRiver))to('river')
   else error(t('川底の記録を保存できません。空き容量を確認してください。','River study could not be saved. Check available storage.'))
  }}>{t('川底の小さな建築家 · 任意調査','Little river architects · Optional')}{s.river===2?' ✓':''}</button>}
  <WaterSurvey s={s} t={t} submit={(a,b)=>update(d=>{bio.routeWater(d,a,b)})}/></>)
 const visibleLegends=legendsHere(s.region,s.caught)
 const nativeId=annexWildId(s)
 const nativeCooling=annexWildRespawn(s,Date.now())!==undefined
 const nativeCount=nativeId?s.annexWildCaptures?.[nativeId]?.count??0:0
 const nativeKey=nativeId?nativeId+':'+nativeCount:''
 const manualExpedition=expedition&&(legendResearch(expedition.id)?.region??expeditionFamily(expedition.id)?.region)===s.region?expedition:null
 const localManual=manualExpedition&&manualExpedition.id===nativeId
 const activeExpedition=manualExpedition&&!localManual?{...manualExpedition,natural:false}:
  nativeId&&!nativeCooling?{id:nativeId,revealed:revealedNative===nativeKey||!!(localManual&&manualExpedition.revealed),natural:true}:null
 function touchExpedition(action:'reveal'|'observe'|'battle'){
  if(page!=='field'||!activeExpedition)return
  const {id,revealed}=activeExpedition
  if(!revealed){if(activeExpedition.natural)setRevealedNative(nativeKey);else pickExpedition({id,revealed:true});say(t('モンスターを発見！','Monster discovered!'));return}
  if(action==='reveal')return
  if(action==='observe'||legendResearch(id)&&legendInsight!==id){
   if(!legendResearch(id)||legendInsight===id){update(d=>bio.record(d,id));creatureAudio.cry(id)}
   setLegendMiss(false);to('expeditionWatch');return
  }
  launch(id)
 }
 if(page==='legendResearch')return box(<>{heading(t('伝説の調査','Legend expeditions'))}
  <p>{t('この地域には、ふだん見かけないような大きな痕跡がある。目的地へ行き、残された手がかりを確かめよう。','A rare sign has been reported in this region. Visit the marked site and examine its clue.')}</p>
  {visibleLegends.map(id=>{
   const row=legendResearch(id)!,area=regionalAnnexAt(s.region,row.annex)
   return <button key={id} data-legend-expedition={id} onClick={()=>{setLegendInsight(null);setLegendMiss(false);pickExpedition({id,revealed:false});field(t('地図に調査先を記したよ。','The expedition is marked on your map.'))}}>{s.seen.includes(id)?bio.name(id):t('正体不明の痕跡','Unidentified trail')}{area&&<small>{t(area.ja,area.en)}</small>}</button>
  })}
  <button onClick={()=>to('route')}>{t('地図へ戻る','Back to map')}</button></>)
 if(page==='expedition')return box(<>{heading(t('生息地の調査','Habitat research'))}
  <p>{t('調べたい場所を選ぼう。地図に痕跡が表示され、近づくとモンスターが姿を見せるよ。','Choose a habitat. Follow the trail marker on your map to discover a monster.')}</p>
  <div className="gm-grid">{regionExpeditionFamilies(s.region).map(row=>{
   const zone=regionalAnnexAt(s.region,expeditionAnnex(s.region,row.forms[0].id))
   return <button data-expedition-area={zone?.index??'main'} key={row.family} data-expedition-family={row.forms[0].id} onClick={()=>{pickExpedition({id:row.forms[0].id,revealed:false});field(t('地図に痕跡を記したよ。','The trail is marked on your map.'))}}>{english?row.habitat.replaceAll('-',' '):row.habitatLabel}<small>{zone?t(zone.ja,zone.en):t('いまの地域','Main field')}{s.seen.includes(row.forms[0].id)?' · '+bio.name(row.forms[0].id):''}</small></button>})}</div>
  <button onClick={()=>to('route')}>{t('地図へ戻る','Back to map')}</button></>)
 if(page==='expeditionWatch'&&activeExpedition){
  const {id}=activeExpedition
  const legend=legendResearch(id)
  if(legend&&legendInsight!==id)return box(<>{heading(t('伝説の痕跡','Legendary clue'))}
   <div className="gm-view" style={{minHeight:'clamp(96px,30svh,235px)'}}><Stage english={english} monsterId={id} mode="partner" name={t('痕跡','Trace')} lowPower={low} legendHabitat legendClueOnly/></div>
   <p>{t(legend.clue[0],legend.clue[1])}</p>{legend.answers.map((choice,i)=><button key={i} data-legend-answer={i} onClick={()=>{
    if(!answerLegend(id,i)){setLegendMiss(true);return}
    setLegendInsight(id as LegendId);setLegendMiss(false);update(d=>bio.record(d,id));creatureAudio.cry(id)
   }}>{t(choice[0],choice[1])}</button>)}
   {legendMiss&&<p role="status">{t('別の観察方法を試そう。何度でも考え直せるよ。','Try a different way to investigate. You can try again.')}</p>}
   <button onClick={()=>field()}>{t('フィールドへ戻る','Back to field')}</button></>)
  return box(<>{heading(t('観察','Observe')+' · '+bio.name(id))}
   <div className="gm-view"><Stage english={english} monsterId={id} mode="partner" name={bio.name(id)} lowPower={low} legendHabitat={!!legend}/></div>
   {legend&&<p data-legend-discovered={id}>{t(legend.reply[0],legend.reply[1])}</p>}
   <p>{t('図鑑に発見を記録したよ。捕まえるにはバトルして捕獲網を使おう。','Discovery recorded in your guide. Battle and use a capture net to catch it.')}</p>
   <div className="gm-actions"><button onClick={()=>launch(id)}>{t('バトル','Battle')}</button><button onClick={()=>field()}>{t('フィールドへ戻る','Back to field')}</button></div></>)
 }
 if(page==='net'&&bio.netTarget(wildId))return frame(<FieldNet s={s} t={t} low={low} id={wildId} close={()=>to('observe')}
  accept={result=>finish(result,true)} reveal={revealNet} result={()=>to(pendingQuiz.current?'quiz':'result')}/>)
 if(page==='observe')return frame(<Observer s={s} onAim={bio.netTarget(wildId)?()=>to('net'):undefined} t={t} id={wildId} low={low} onClose={()=>field()} onAction={net=>visit(wildId,net)} onWatch={ok=>update(d=>bio.observe(d,wildId,ok))}/>)
 const allow3d=fieldSupports3D(s.region)&&!low
 const swapForest=()=>{
  if(!allow3d)return
  const next=!natureView
  setPreferredField3d(next);setField3dUnavailable(false)
  try{localStorage.setItem(FIELD_DISPLAY_KEY,next?'3d':'2d')}catch{}
  say('')
 }
 const fallback=()=>{setField3dUnavailable(true);say(t('立体表示を使えないため、同じ場所で平面表示に戻ったよ。','3D unavailable. Continuing in 2D at the same spot.'))}
 const seamless=!!(fieldBattle.current&&allow3d&&natureView&&battle&&(page==='battle'||page==='quiz'||page==='result'))
 if(page==='field'||seamless)fieldScene=<div data-gm-live-field="" className="gm-field-screen" data-scene-battle={seamless||undefined} hidden={study} inert={seamless||study}>
 {!seamless&&<>
 <div className="gm-strip gm-story-strip"><strong data-story-field=""><small>{t('次にやること','Next objective')}</small>{targetResting?t('足あとが途切れた。少ししてから周りを探そう。','The trail ends here. Check nearby again in a moment.'):fieldGoal}</strong>
 {allow3d&&<button data-forest-toggle="" aria-keyshortcuts="v" aria-label={natureView?t('フィールドを平面表示','Show 2D field'):t('フィールドを立体表示','Show 3D field')} title={t('フィールドの表示を切り替える（V）','Change field view (V)')} onClick={swapForest}>{natureView?'2D':'3D'}</button>}
 <button className={storyTravel?'gm-cta':undefined} onClick={()=>to('route')}>{t('地図','Map')}</button><button onClick={()=>to('journal')}>{t('手帳','Journal')}</button>
 {sideNearby&&<button type="button" className="gm-side-entry" data-gm-side-entry={sideNearby.id} aria-label={t('寄り道：','Detour: ')+t(...sideNearby.title)} onClick={()=>{setSideFocus(sideNearby.id);to('sideEvent')}}>{t('寄り道','Detour')}</button>}</div>
 </>}
 <Meadow expedition={activeExpedition?{...activeExpedition,variation:activeExpedition.natural?nativeCount:legendResearch(activeExpedition.id)?0:expeditionPopulation(s,activeExpedition.id as ExpansionId)}:undefined} expeditionAction={touchExpedition} on3DReady={onField3dReady} suspended={seamless||study} battleView={seamless&&battle?{foeId:battle.id,allyId:bio.partyFor(s,battle,battle.active).id,action:battle.action,actionKey:battle.serial,move:page==='battle'&&battle.fieldMove?{...battle.fieldMove,marks:battleMarks(battle.actualDeltas,battle.fieldMove.kind)}:undefined}:undefined} s={s} storyTarget={s.regionalAnnex!==undefined||s.forestArea||s.volcanoArea?undefined:storyPlace} wildSites={wildSites} discoverWild={discoverWild} forestView={allow3d&&natureView} toggleForest={allow3d?swapForest:undefined} fallback={fallback} move={walkField} followRegional={followRegional} followRoute={followRoute} followRidge={followRidge} inspectRidge={inspectRidge} followCrater={followCrater} inspectCrater={inspectCrater} visit={visit} english={english} menu={()=>to('journal')} map={()=>to('route')} rotate={()=>update(d=>d.squad.push(d.squad.shift()!))}/>
 {!seamless&&<div role="status" className="gm-foot">{toast||(s.diel&&['school','forest','water'].includes(s.region)?
   skyText(s,t)+' · '+(visitor?'✧ '+bio.name(visitor)+t('を観察',' · Observe'):t('手帳で空を変える','Change sky in Journal')):
   bio.name(lead.id)+' Lv.'+bio.level(lead)+' · '+funds+' · '+(immersiveField?s.region==='water'?t('川は橋で渡る · ドラッグで見回す','Use bridges to cross · Drag to look'):t('地面をタップで移動 · ドラッグで見回す','Tap ground to walk · Drag to look'):t('目印をタップで移動','Tap to walk')))}</div>}</div>
 if(page==='quiz')return frame(quizPanel)
 if(page==='field')return frame(null)
 if(page==='sideEvent')return box(<>{heading(t('寄り道ノート','Detour notebook'))}
  {sideSelected?<SideEventPanel key={sideSelected.id} event={sideSelected} state={s} t={t} onAction={choice=>{
   const attempt:{kind:SideEventAction}={kind:'blocked'}
   const saved=trySave(d=>{
    attempt.kind=actSideEvent(d,sideSelected,choice,sideFeature)
    return attempt.kind==='progress'||attempt.kind==='done'
   })
   return saved||attempt.kind==='wrong'?attempt.kind:'blocked'
  }}/>:<p>{t('フィールドで目印に近づくと寄り道を始められます。','Approach a field landmark to start a detour.')}</p>}
 </>)
 if(page==='redPen')return box(<>{heading(t('先輩の赤ペン','Senior review'),()=>to('journal'))}<RedPencil s={s} t={t} save={trySave} motion={()=>to('motion')}/></>)
 if(page==='silkTrail')return box(<SilkTrail s={s} t={t} save={trySave} leave={()=>field()}/>)
 if(page==='route')return box(<>{heading(dragon?t('竜星総合学園 · 地図','Ryusei'):stars?t('星詠み魔法学園 · 地図','Hoshiyomi'):snow?t('白銀学園 · 地図','Shirogane'):volcano?t('紅蓮学園 · 地図','Guren'):city?t('雷明科学学園 · 地図','Raimei'):mine?t('岩峰工科学園 · 地図','Iwamine'):water?t('水鏡学園 · 地図','Mikagami'):forest?t('翠緑の森 · 地図','Jade Forest'):t('学園地区 · 地図','School district'))}<div className="gm-story-map-note" data-story-map=""><small>{t('次にやること','Next objective')}</small><strong>{goal}</strong>{objectiveHint&&<p>{objectiveHint}</p>}</div>
 {forward}
 {storyTravel&&travel}
 {visibleLegends.length>0&&<button data-legend-hunt="" onClick={()=>to('legendResearch')}>{t('伝説の調査','Legend expeditions')}</button>}
 <button data-expedition-menu="" onClick={()=>to('expedition')}>{t('生息地の調査','Habitat research')}</button>
 {bio.towerOpen(s)&&<ResearchExpedition s={s} t={t} onTravel={goExpedition}/>}
 <div className="gm-grid">{regionPoints(s).flatMap(k=>{
  const spot=wild(k)?wildSites[k]:undefined
  if(spot===null||spot&&!spot.revealed)return []
  const [x,y]=spot?[spot.x,spot.y]:places[k]
  return [<div className="gm-tile" key={k} data-story-tile={storyPlace===k?true:undefined}>{places[k][english?3:2]} · {x+1}, {y+1}</div>]
 })}</div>
 {!storyTravel&&travel}
 <SideEventLedger state={s} t={t} currentFeature={sideFeature} worldExpanded/>
 {allow3d&&<p>{t('校庭・森・水鏡・岩峰・雷明・紅蓮・白銀・星詠み・竜星では V キーか上の 3D・2D ボタンで表示を切り替えられるよ。','At Wakaba, the forest, Mikagami, Iwamine, Raimei, Guren, Shirogane, Hoshiyomi and Ryusei use V or the 3D / 2D button to switch views.')}</p>}
 {forest&&<p>{s.observed.includes('glint')?'✓':'○'} {bio.name('glint')} · {s.observed.includes('spore')?'✓':'○'} {bio.name('spore')}</p>}
 {!forest&&!water&&!mine&&!city&&!volcano&&!snow&&!stars&&!dragon&&<p>{s.dew?'✓':'○'} {t('露糸網','Dew net')} · {s.wins.includes('captain')?'✓':'○'} {t('若葉の研究認定証','Wakaba certificate')}</p>}
 <p>{t('現在地','Here')+' '+(s.x+1)+', '+(s.y+1)}</p><p>{t('フィールドでは目印をタップして移動・調査。WASD または矢印で移動、Shift でダッシュ、E で調べる、F で観察、B でバトル、Space で捕獲網、Q で交代、M で地図、Tab で手帳。','In the field, tap a landmark. WASD or arrows: walk. Shift: sprint. E: inspect. F: observe. B: battle. Space: net. Q: rotate. M: map. Tab: journal.')}</p></>)
 if(page==='journal'||page==='lab'){
 const lab=page==='lab',firstTrip=bio.forestOpen(s),wider=bio.waterOpen(s)
 const localReports=!!(s.redPen||s.lab||s.yard||s.cellar||s.classroom||s.machine||s.rivals||s.incident)
 const showPhotos=firstTrip||readAlbum().slots.some(Boolean)
 const showResearch=firstTrip||wider||localReports||showPhotos||!!(s.diel||s.echo||s.silkTrail||s.nursery)
 const reportNow=lab&&story?.step==='report'
 const mainAction=reportNow?null:story?.step==='nationals'?cupButton:storyTravel?
  <button type="button" className="gm-cta" onClick={()=>to('route')}>{t('地図で行き先を確認','Check the map')}</button>:
  <button type="button" className="gm-cta" onClick={()=>field()}>{t('フィールドへ','Back to field')}</button>
 return box(<>{heading(lab?t('生物室','Biology lab'):t('研究ノート','Journal'))}
 <LabIntroduction t={t} objective={goal} hint={objectiveHint} action={mainAction}
  report={!s.dew&&lab?guide:null}
  essentials={!lab?<div className="gm-actions">
   <button onClick={()=>book('dex',page)}>{t('生物図鑑','Field guide')} {s.seen.length}/{bio.ids.length}</button>
   
  </div>:null}>
  {showResearch&&<div className="gm-actions" data-research-menu="">
   {(firstTrip||s.diel)&&<button onClick={()=>{back(page);to('diel')}}>{t('生き物の一日','Wildlife clock')}</button>}
   {(!lab&&(wider||s.redPen))&&<button data-red-pen="" onClick={()=>to('redPen')}>{t('先輩の赤ペン · ２行の研究発表','Senior review · Two-line report')}</button>}
   {(!lab&&trailOpen(s))&&<button data-silk-trail="" onClick={()=>to('silkTrail')}>{t('露糸の吊り橋','Dew-silk bridges')}{s.silkTrail?.done?' ✓':s.silkTrail?t(' · 続き',' · Resume'):''}</button>}
   {(forest||s.echo!==undefined)&&<button onClick={()=>to('echo')}>{t('森の光を追う','Forest signals')}</button>}
   {showPhotos&&<button onClick={()=>{back(page);to('studio')}}>{t('生物部の撮影室','Biology studio')}</button>}
   {(firstTrip||s.nursery)&&<button onClick={()=>to('nursery')}>{t('小さな保護区','Sanctuary')}</button>}
   {bio.towerOpen(s)&&<button onClick={()=>to('shore')}>{t('潮時計の干潟','Tidal flats')}</button>}
   {(wider||s.incident)&&<button onClick={()=>to('grove')}>{t('消えた森の灯','Lost forest lights')}</button>}
   {(wider||s.rivals)&&<button onClick={()=>to('rivals')}>{t('共同研究ノート','Research partners')}</button>}
   {(wider||s.classroom)&&<button onClick={()=>to('classroom')}>{t('夜の黒板','Night classroom')}</button>}
   {(wider||s.machine)&&<button onClick={()=>to('workshop')}>{t('きおく装置のなぞ','Memory mystery')}</button>}
   {(wider||s.lab)&&<button onClick={()=>to('motion')}>{t('生物部の動きラボ','Motion lab')}</button>}
   {(wider||s.yard)&&<button onClick={()=>to('yard')}>{t('校庭の足あとと羽音','Tracks and wings')}</button>}
   {(wider||s.cellar)&&<button onClick={()=>to('cellar')}>{t('校舎のねいき','Breathing below')}</button>}
   {(wider||s.redPen)&&<ResearchDesk s={s} t={t} onAction={a=>{if(a==='field'){field();return}if((a==='gate'&&!bio.atRiver(s))||(a==='echo'&&!bio.echoOpen(s)))return;if(a==='diel')back(page);to(a)}}/>}
  </div>}
 </LabIntroduction>
 {story?.step!=='nationals'&&cupButton}
 {bio.towerOpen(s)&&<div className="gm-actions">
  <button data-journal-tower="" onClick={()=>to('tower')}>{towerLabel(s,t)}</button>
  <TowerRelay s={s} t={t} creatureAudio={creatureAudio}/>
 </div>}
 {!lab&&<Reserve s={s} t={t} filters={filters} change={changeFilters} restore={restoreMember}
  choose={i=>{index(i);back(page);to('partner')}}/>}
 {lab&&(s.roster.length>1||firstTrip)&&<details className="gm-notebook-tools"><summary>{t('仲間を確認','Check your partners')}</summary>
  <Reserve s={s} t={t} filters={filters} change={changeFilters} restore={restoreMember} choose={i=>{index(i);back(page);to('partner')}}/>
 </details>}
 {!lab&&<details className="gm-notebook-tools"><summary>{t('設定・保存','Settings and save')}</summary>
  <p>{funds} · {t('回復薬','Potions')} {s.potions}</p>
  <div className="gm-actions"><Affinities t={t}/><button onClick={()=>book('settings',page)}>{t('設定','Settings')}</button>
   <button onClick={()=>{persist(s);say(t('保存を実行しました','Save requested'))}}>{t('セーブ','Save')}</button><button onClick={title}>{t('タイトルへ','Title')}</button></div>
 </details>}
 <p role="status">{toast}</p>
 {!lab&&(dragon?<Relic s={s} t={t}/>:stars?<RuneCircle s={s} t={t}/>:snow?<IceCave s={s} t={t}/>:volcano?<Thermal s={s} t={t}/>:city?<Circuit s={s} t={t}/>:mine?<Mine s={s} t={t}/>:water?<WaterSurvey s={s} t={t}/>:s.dew?null:guide)}
 {!lab&&snow&&s.ice&&<p>{t('氷の洞窟で任意調査「雪の上の荷運び」','Optional: Snow delivery at the ice cave')}{s.snowLoad===2?' ✓':''}</p>}
 {!lab&&city&&s.circuit&&<p>{t('回路室で任意調査「ふたつの感覚器」','Optional: Two senses at the circuit lab')}{s.senses===15?' ✓':''}</p>}
 {!lab&&water&&s.gates&&<p>{t('水門で任意調査「川底の小さな建築家」','Optional: Little river architects at the gates')}{s.river===2?' ✓':''}</p>}
 {!lab&&firstTrip&&<ProgressAtlas s={s} t={t} quest={quest}/>}
 </>)
 }
 if(page==='deck')return frame(<DeckLab p={partner} study={s.study} t={t} stat={stat} close={()=>to(origin==='rivals'||origin==='classroom'||origin==='cup'||origin==='school'?origin:'partner')}
  apply={list=>{update(d=>{bio.equip(d.roster[idx],d.study,list)});to(origin==='rivals'||origin==='classroom'||origin==='cup'||origin==='school'?origin:'partner')}}/>)
 if(page==='partner'||page==='evolved'){
  const id=partner.id,team=s.squad.includes(idx),first=s.squad[0]===idx
  return box(<>{heading(page==='evolved'?t('進化成功！','Evolved!'):bio.name(id),()=>{
   if(origin==='journal'||origin==='lab')restoreMember.current=idx
   to(origin)
  })}
  <div className="gm-pair"><div className="gm-view"><Stage english={english} monsterId={id} workshop={id==='gremlin'} habitat={bio.labBackground(id)} yard={bio.yardMate(id)} cellar={id==='schoolwyrm'} coast={bio.isCrab(id)} variant={partner.variant} name={bio.name(id)} mode={page==='evolved'?'evolution':'partner'} action={page==='evolved'?'evolve':'idle'} lowPower={low}/></div><Info id={id} t={t} dex={s}/></div>
  {bio.riverForm(id)&&<p>{bio.species[id][1]==='虫'?t('守りを最大６使って攻撃。反撃を受ける前に、守りが減るよ。','Spend up to 6 guard for attack before any counter.'):t('種は３つまで。こし水で回復、根の絡みで弱体。どちらも種を全部使うよ。','Store up to three seeds. Spend all to heal or extend weakness.')}</p>}
  {partner.variant&&<strong>{'✧ '+markings(id,t)+t(' · 強さは通常と同じ',' · Same stats as normal')}</strong>}
  <p>Lv.{bio.level(partner)} · XP {partner.xp} · ♥ {partner.bond} · HP {bio.life(partner)} · {bio.nature[partner.nature]}</p>
  <EvolutionGoal s={s} index={idx} t={t}/>
  <TechniqueGoal s={s} index={idx} t={t}/>
  <div className="gm-actions">
  <button data-creature-cry={id} onClick={()=>creatureAudio.cry(id)}>{t('鳴き声を聞く','Hear call')}</button>
  <button aria-pressed={s.walk===idx} onClick={()=>{
   if(s.walk===idx)update(d=>{bio.chooseWalker(d,undefined)})
   else {update(d=>{bio.chooseWalker(d,idx)});field(bio.name(id)+t('と散歩中',' is following'))}
  }}>{s.walk===idx?t('散歩を終える','Stop walking'):t('いっしょに歩く','Walk together')}</button>
  {!first&&<button onClick={()=>transfer('lead')}>{team?t('先頭にする','Lead'):s.squad.length===6?t('6番目と交代し先頭へ','Replace #6 and lead'):t('パーティーに加える','Join team')}</button>}
  {team&&s.squad.length>1&&<button onClick={()=>transfer('reserve')}>{t('預ける','Reserve')}</button>}
  <button onClick={()=>update(d=>d.roster[idx].bond++)}>{t('なでる','Pet')}</button>
  {id==='crab'&&<button className="gm-cta" onClick={()=>to('shore')}>{t('干潟で進化','Evolve on the flats')}</button>}
  {id==='golem'&&<button onClick={()=>chalkStory('partner')}>{t('進化をもう一度','Replay evolution')}</button>}
  {bio.nextForm(id)&&<button className="gm-cta" disabled={!bio.canEvolve(partner)} onClick={()=>{if(id==='chalk')return chalkStory('partner');update(d=>bio.evolve(d.roster[idx],d));to('evolved')}}>{t('進化 · Lv.','Evolve · Lv.')}{bio.evolutionRequirements(id)?.level}</button>}</div>
  <div className="gm-actions"><button className="gm-cta" onClick={()=>to('deck')}>{t('デッキ編集','Edit deck')}</button>
  <Affinities t={t} attacker={id}/><StrategyDesk key={idx} s={s} index={idx} t={t}/></div>
  <Profile key={idx} p={partner} index={idx} t={t} apply={saveProfile}/>
  {(id==='fang'||id==='wyrm')&&<p>{t('魔力を使えるのは進化後。魔力蓄積と竜の咆哮で２までためると、対戦中に一度だけ共鳴覚醒。流星の翼が古竜の究極ブレスに変わり、使うまで手札に残るよ。','After evolution, two mana from Charge or Roar awaken the dragon once per battle. Wings becomes Ancient Breath and stays in hand until used.')}</p>}
  {(id==='wisp'||id==='bloom'||id==='veil'||id==='eclipse')&&<p>{t('✦ 精霊は手札の攻撃を先頭へ。なければ山札から攻撃技を１枚探すよ。次の攻撃は威力＋５。◇ 幻影は一度だけ６まで防ぐ。どちらも重ならないよ。','A spirit moves an attack to the front, searching the draw pile if needed. Next attack: +5 power. A mirage absorbs up to 6 once. Neither stacks.')}</p>}
  {bio.species[id][1]==='氷'&&<p>{t('凍結させた相手は次の攻撃の威力が３下がるよ。味方の凍結は最初の攻撃だけ⚡＋１。効果は１ターン。','Frost weakens an opponent’s attack by 3. Your first attack costs one more. Frost expires after one turn.')}</p>}
  {['spring','geyser','cinder','caldera'].includes(id)&&<p>{t('火傷は毎ターンHP−２、最長３ターン。反動は自分の守りを無視してHPを減らすけど、反動だけなら必ず１残るよ。','Burn costs 2 HP for up to three turns. Recoil bypasses guard but leaves at least 1 HP.')}</p>}
  {bio.haulerForm(id)&&<p>{t('運搬は防御３で１組積む。１組につき威力＋４、最大２組。小そり便は最初から１組。余った防御は反撃を防げるよ。','Load one bundle per 3 guard, up to two, for +4 power each. The small sled starts with one. Leftover guard blocks counters.')}</p>}
  {bio.sensorForm(id)&&<p>{t('光は充電１以上、振動は防御１以上か技の振動印。','Light means charge. Vibration means guard or a pulse mark on this card. ')}
   {bio.species[id][1]==='雷'?t('両方がそろえば威力＋４。','Both give +4 power. '):t('片方だけで威力＋４。','Exactly one gives +4 power. ')}
   {t('反応する技は、条件が合わなくても充電を全部使うよ。','Reaction moves spend all charge even without a match.')}</p>}
  {!bio.sensorForm(id)&&bio.species[id][1]==='雷'&&<p>{t('電光の粒は１ターン１枚まで生成。使わないと消えるよ。充電は最大３、放電で１つにつき威力＋２。連鎖はこのターンの先の攻撃１回につき＋２、最大＋４。','One temporary spark per turn. Store 3 charges, then discharge for +2 each. Chain adds +2 per earlier attack this turn, up to +4.')}</p>}
  <p>{t('選択中の技','Chosen techniques')} · {bio.slots(partner).map(n=>bio.catalog(partner)[n].name).join(' / ')}</p>
  <small>{t('なつき度♥2できずな突き、経験値10でひらめきを習得。','Bond ♥2 unlocks Bond Strike. Learn Insight at 10 XP.')}</small></>)
 }
 if(page==='dex')return box(<Guide s={s} lowPower={low} t={t} selected={selected} choose={id=>{select(id);showRare(null)}} exit={()=>to(origin)} stat={stat}>
 <div className="gm-view"><Stage english={english} variant={rare===selected&&bio.hasVariant(s,selected)} monsterId={selected} workshop={selected==='gremlin'} habitat={bio.labBackground(selected)} yard={bio.yardMate(selected)} cellar={selected==='schoolwyrm'} name={bio.name(selected)} mode="dex" lowPower={low}/></div><Info id={selected} t={t} dex={s}/>
 {s.seen.includes(selected)&&<button data-creature-cry={selected} onClick={()=>creatureAudio.cry(selected)}>{t('鳴き声を聞く','Hear call')}</button>}
 {s.roster.some(p=>p.id===selected)&&<TechniqueGoal s={s} index={s.roster.findIndex(p=>p.id===selected)} t={t}/>}
 <EchoNote id={selected} s={s} t={t}/>
 {bio.dielTarget(selected)&&<DielEntry id={selected} s={s} t={t}/>}
 {bio.isCrab(selected)&&bio.shoreComplete(s)&&<strong>{t('干潟の図鑑 3/3 · 称号「潮時計の観察者」','Flats guide 3/3 · Tidewatcher title')}</strong>}
 <p>{t('発見','Seen')} {s.seen.length}/{bio.ids.length} · ★ {t('仲間にした姿','Befriended')} {s.caught.length} · ✓ {t('観察','Observed')} {guideRows(s,'','observed').length}</p>
 {bio.hasVariant(s,selected)&&<button aria-pressed={rare===selected} onClick={()=>showRare(rare===selected?null:selected)}>
  {rare===selected?t('通常の姿に戻す','Show normal'):markings(selected,t)+t('を見る',' · View pattern')}</button>}
 {observationNote(s,selected,t)&&<p>{observationNote(s,selected,t)}</p>}
 </Guide>)
 if(page==='shop')return box(<>{heading(t('購買部','Store'))}<p>{funds}</p><button disabled={s.coins<10} onClick={()=>update(d=>{d.coins-=10;d.potions++})}>{t('回復薬','Potion')} ×{s.potions} · 10</button>
 <button disabled={s.coins<30||s.net>=3} onClick={()=>update(d=>{d.coins-=30;d.net++})}>{t('網を強化','Upgrade net')} Lv.{s.net}/3 · 30</button></>)
 if(page==='school'){
  if(school==='waterCaptain')return frame(<MeetNagi s={s} low={low} t={t} field={()=>field()} start={()=>launch('chime','waterCaptain')} edit={()=>{index(s.squad[0]);back('school');to('deck')}}/>)
  const locked=!bio.canDuel(s,school)
  const evidence=iwamineEvidence(s,school,t)
  const knownRock=evidence?.fallback
  const opponents:Record<School,Id>={
   rival:'aqua',member:'silk',captain:'wing',waterMember:'reed',waterCaptain:'chime',
   mineMember:'mole',mineCaptain:'basalt',cityMember:'spark',cityCaptain:'dynamo',
   volcanoMember:'spring',volcanoCaptain:'caldera',snowMember:'fluff',snowCaptain:'berg',starsMember:'wisp',starsCaptain:'eclipse',dragonMember:'shell',dragonCaptain:'wyrm'
  }
  const target=opponents[school]
  return box(<>{heading(places[school][english?3:2])}<div className="gm-view"><Stage english={english} water={water} mine={mine} city={city} volcano={volcano} snow={snow} stars={stars} dragon={dragon} monsterId={target} name={bio.name(target)} mode="partner" lowPower={low}/></div>
  <p>{locked?(s.region==='school'?schoolGoal:goal):school==='dragonCaptain'?
   t('竜星部長「雷の咆哮で魔力２。共鳴覚醒した次は炎のブレスだよ。雷には岩、炎には水。予告を見て交代、弱体、守りでしのごう！」','Roar is Thunder. When mana reaches 2, prepare for Fire breath. Try Rock against Thunder, then Water against Fire. Guard or weaken me!'):
   school==='dragonMember'?t('大きな甲羅は岩。水や魔法の技で攻めよう。チソウガメも水の技を覚えているよ。','Try Water or Magic against Rock. My giant tortoise also uses Water.'):
   school==='starsCaptain'?
   t('星詠み部長「幻影があると最初の攻撃を６まで防ぐよ。小技で消してから、光の技で攻めてみて！ 召喚の次は強い攻撃が来るよ。」','A mirage blocks up to 6 once. Break it with a small hit, then try Light. Watch for the attack after a call!'):
   school==='starsMember'?t('精霊を呼ぶと、攻撃技が手札の先頭へ。次の攻撃は威力＋５。重ねがけはできないよ。','Call a spirit to bring an attack to the front. The next attack gains 5 power. Calls do not stack.'):
   school==='snowCaptain'?
   t('白銀部長「氷の盾でねばるよ。凍結したら、浄化や交代でしのごう。炎の技が有利だよ。」','Shirogane captain: My shields buy time. Cleanse or switch after frost, and try Fire moves.'):
   school==='snowMember'?t('凍結は次の１ターン、最初の攻撃だけ⚡＋１。守りで待っても消えるよ。','Frost costs one extra energy for the first attack next turn only. You can defend and wait it out.'):
   school==='volcanoCaptain'?
   t('紅蓮部長「カザンショウの噴火は大きな反動つき。予告を見て守りを固め、火傷は浄化しよう。水の技がよく効くよ。」','Guren captain: Eruption hits hard but costs HP. Guard, cleanse burns and try Water moves.'):
   school==='volcanoMember'?t('湯けむりで回復しながら戦うよ。火傷は毎ターンHP−２、最長３ターン。ひらめきで浄化できるよ。','Steam restores HP. Burn costs 2 HP for up to three turns. Insight will cleanse it.'):
   school==='cityCaptain'?
   t('雷明部長「電光の粒を作ったら次の予告に注目！ 連続攻撃で威力を上げ、電光リレーでためた電気を放つよ。岩の仲間なら雷に強いよ。」','Raimei captain: Watch the next intent when a spark appears! Consecutive attacks power a charged relay. Rock resists lightning.'):
   school==='cityMember'?t('０コストの電光の粒で連鎖を始めよう！ 攻撃を重ねてから火花つなぎを使えば、威力が最大４増えるよ。','Start with a free spark! Extra attacks before the chain add up to 4 power.'):
   school==='mineCaptain'?
   t('岩峰部長「ゴウガンは守りを次のターンに16まで残せるよ。反撃なら、先に守るか攻撃を見送るのも手だね。」','Iwamine captain: Basalt carries up to 16 guard into the next turn. Block or wait out a counter.'):
   school==='mineMember'?t('岩の橋ができたね！ 岩には水が有利だよ。手帳のデッキ編集で、属性や守りを重視してみよう。','Nice bridge! Water beats rock. Try a type or defense deck in your journal.'):
   school==='waterMember'?t('水路がつながったね！ アシブエの速さに、きみはついてこられるかな？','The gates are flowing! Can you keep up with Reed?'):
   school==='captain'?t('翅の模様は何のため？ アヤバネと一緒に、毒と糸の連携を見せよう。勝てば若葉の研究認定証だ！','Face my Wing to earn a certificate!'):school==='member'?t('イトマユを見つけたね。次は糸の使い方を観察して！','You found Silk. Watch its threads!'):t('先輩、勝負！ 水の盾で守りながら反撃しますよ。','A friendly match! Watch my counterattacks.')}</p>
  {(mine||city||volcano||snow||stars||dragon)&&<div className="gm-actions"><Affinities t={t} attacker={lead.id} defender={target}/><button onClick={()=>{index(s.squad[0]);back('school');to('deck')}}>{t('先頭のデッキ編集','Edit lead deck')}</button></div>}
  {evidence&&<section className="gm-sheet-note" data-iwamine-evidence="">
   <strong>{t('岩峰の観察メモ','Notes from Iwamine')}</strong>
   <p>{t('岩の技は雷に有利。無属性の技は等倍だよ。','Rock moves are strong against Thunder. Neutral moves do normal damage.')}</p>
   {evidence.picks.length>0&&<ul>{evidence.picks.map(p=><li key={p.index}>
    {p.name}（{p.partyIndex<0?t('保護センター','Reserve'):t('手持ち','Team')}） · {p.card} · {t('与える','Deals')} ×{p.attack} / {t('雷から受ける','Takes from Thunder')} ×{p.incoming}
   </li>)}</ul>}
   {knownRock&&<button onClick={()=>{select(knownRock.id);back('school');to('dex')}}>{knownRock.label}</button>}
  </section>}
  <button className="gm-cta" disabled={locked} onClick={()=>launch(target,school)}>{t('交流戦を始める','Start duel')}</button></>)
 }
 const b=battle!,active=bio.partyFor(s,b,b.active),a=bio.ally(b)
 if(page==='result'&&b.mikagami)return frame(<NagiResult low={low} t={t} b={b} field={()=>field(goal)} retry={()=>{choose('waterCaptain');to('school')}}/>)
 if(page==='result'&&b.cellar)return box(<>
  <h2>{s.cellar===3?t('古龍が目をさました！','The dragon wakes!'):t('いったん休もう','Take a breather')}</h2>
  <p>{s.cellar===3?t('背中の窓がやさしく光った。古龍を迎えに行こう。','The windows are glowing softly. Go say hello.'):t('次は強振の予告が出たら、防御を４以上ためてみよう。','Reach 4 guard when you see Quake coming.')}</p>
  <button className="gm-cta" onClick={()=>to('cellar')}>{t('地下観測室へ','To the cellar')}</button></>)
 if(page==='result'&&b.shore)return box(<ShoreResult s={s} b={b} t={t} low={low} english={english} back={()=>to('shore')}/>)
 if(page==='result'&&b.tower)return box(<TowerResult b={b} t={t} back={()=>to('tower')}/>)
 if(page==='result'&&b.trial)return box(<GroveResult b={b} t={t} back={()=>to('grove')}/>)
 if(page==='result'&&b.rival)return box(<RivalResult b={b} t={t} low={low} back={()=>to('rivals')} field={()=>field()}/>)
 if(page==='result'&&b.lesson)return box(<ClassResult b={b} t={t} back={()=>to('classroom')} field={()=>field()}/>)
 if(page==='result'&&b.cup)return box(<CupResult s={s} t={t} battle={b} go={enterCup} leave={()=>field()} relay={j=>round(bio.relay(s,b,j))}/>)
 if(page==='result'){
  const caught=b.outcome==='caught',win=b.outcome==='victory'
  // settle appends this individual even when the same species was caught before.
  const newest=s.roster.length-1
  const recruit=caught&&s.roster[newest]?.id===b.id?s.roster[newest]:undefined
  const ready=win&&bio.canEvolve(active)?s.squad[b.active]:undefined
  const mastery=beforeTraining.current
  const newlyLearned=(win||caught)&&mastery&&mastery.index===s.squad[b.active]?[...bio.learnedBattleTechniques(active)].filter(([slot])=>!mastery.known.has(slot)):[]
  return box(<>{!seamless&&<div className="gm-view"><Stage english={english} variant={!caught&&active.variant} monsterId={caught?b.id:active.id} name={bio.name(caught?b.id:active.id)} forest={forest} water={water} mine={mine} city={city} volcano={volcano} snow={snow} stars={stars} dragon={dragon} mode={caught?'capture':'partner'} action={caught?'capture':win?'win':'idle'} lowPower={low}/></div>}
  <h2>{caught?bio.name(b.id)+t('が仲間になった！',' joined!'):win?b.school==='dragonCaptain'?t('竜星の研究認定証を獲得！','Ryusei certificate!'):b.school==='starsCaptain'?t('星詠みの研究認定証を獲得！','Hoshiyomi certificate!'):b.school==='snowCaptain'?t('白銀の研究認定証を獲得！','Shirogane certificate!'):b.school==='volcanoCaptain'?t('紅蓮の研究認定証を獲得！','Guren certificate!'):b.school==='cityCaptain'?t('雷明の研究認定証を獲得！','Raimei certificate!'):b.school==='mineCaptain'?t('岩峰の研究認定証を獲得！','Iwamine certificate!'):b.school==='captain'?t('若葉の研究認定証を獲得！','Wakaba certificate!'):t('勝利！','Victory!'):t('ひと休みしよう','Take a break')}</h2>
  {b.school==='dragonCaptain'&&win&&bio.eligible(s)&&<p className="gm-pass">{t('認定証 8/8 · 全国生物研究選手権への出場資格を獲得！','8/8 certificates · Eligible for the national championship!')}</p>}
  {b.school==='dragonCaptain'&&win&&cupButton}
  {win&&(b.school==='mineCaptain'||b.school==='cityCaptain'||b.school==='volcanoCaptain')&&forward}
  {newlyLearned.map(([slot,n])=><p key={slot} className="gm-pass" data-growth-learned="" role="status">{bio.name(active.id)}{t('が「',' learned “')}{n}{t('」を覚えた！','”!')}</p>)}
  {recruit&&<div data-new-partner="">
   <strong>{s.squad.includes(newest)?t('手持ち','Team'):t('保護センター','Reserve')} · {bio.name(recruit.id)} Lv.{bio.level(recruit)} · XP {recruit.xp} · ♥ {recruit.bond}</strong>
   <EvolutionGoal s={s} index={newest} t={t} compact/>
  </div>}
  <p>{recruit?t('経験値を得た仲間：','Earned XP: '):''}{bio.name(active.id)} Lv.{bio.level(active)} · XP {active.xp}{recruit?<br/>:' · '}{funds}</p>
  <div className="gm-actions">
   {recruit&&<button data-meet-new-partner="" onClick={()=>{index(newest);back('field');to('partner')}}>{t('仲間を見る','View new partner')}</button>}
   {ready!==undefined&&<button data-evolution-ready="" onClick={()=>{index(ready);back('field');to('partner')}}>{t('進化できる仲間を見る','View partner ready to evolve')}</button>}
   <button className="gm-cta" onClick={()=>field(goal)}>{t('フィールドへ','Back to field')}</button>
  </div></>)
 }
 const act=(fn:(d:Save,b:Battle)=>void)=>{
  if(battleNow.current!==b||b.outcome||performance.now()<switchInputUntil.current)return
  const next=structuredClone(b),copy=structuredClone(current.current!)
  fn(copy,next)
  if(next.outcome)finish(next,false,!!next.fieldMove&&next.serial!==b.serial)
  else {if(copy.potions!==current.current!.potions)persist(copy);setBattle(next)}
 }
 const intent=bio.intent(b),forecast=bio.enemyPreview(s,b)
 const resource=(m:bio.Move,hit:ReturnType<typeof bio.preview>)=>hit.signal?
  (m.sense==='both'?t('両方','Both'):t('片方','One'))+(m.pulse?t('・印','·Pulse'):'')+' +'+hit.signal.bonus+t(' 消灯',' Off'):
  hit.cargo?t('積載','Load ')+hit.cargo.packed+'＋'+hit.cargo.extra+' ◆−'+hit.guardSpent+t(' 反撃前◆',' Before counter ◆')+hit.cargo.remaining:
  m.spendGuard?'◆−'+hit.guardSpent:
  m.seed!==undefined?t('種＋','Seed +')+hit.seed:m.sprout||m.shelter||m.seedHeal||m.seedWeak?t('種−','Seed −')+hit.fruit+(m.cleanse?t(' 浄化',' Cleanse'):''):
  m.generate&&!hit.generated?t('粒は使用済み','No more sparks'):m.description
 const opponentWatch=b.rival?{id:b.rival.key,label:battleRivalName(b.rival.key,t)}:
  b.cup?{id:'nationals-'+b.cup.round,label:battleCupName(b.cup.round,t)||t('対戦相手','Opponent')}:
  b.school?{id:b.school,label:places[b.school][english?3:2]}:undefined
 const cue=forecast.cancelled?t('行動前に決着','Status KO'):forecast.attack?t('予告 HP−','Hit −')+forecast.loss:t('予告 · 補助','Support')
 const health=(id:Id,u:typeof a)=><div className="gm-unit"><strong>{bio.name(id)}</strong> {u.hp}/{u.max} <small>◆{u.guard} {(id==='oak'||id==='rootlet'||id==='reedveil')&&t('種','Seed')+u.seeds+'/3'} ☠{u.venom} ↓{u.weak}{u.counter>0&&' ↩'+u.counter}{u.charge>0&&' ϟ'+u.charge+'/3'}{u.burn>0&&' 🔥'+u.burn}{u.freeze>0&&(u===a?' ❄+1':' ❄−3')}{u.summon>0&&' ✦+5'}{u.mirage>0&&' ◇6'}{id==='wyrm'&&!u.spent&&(' ✦'+u.mana+'/2')}</small><progress max={u.max} value={u.hp}/></div>
 return frame(<div className="gm-battle" data-seamless-battle={seamless||undefined} data-gm-finishing={b.outcome||undefined} inert={!!b.outcome}><div className="gm-strip">{health(active.id,a)}{health(b.id,b.foe)}<Affinities t={t} attacker={active.id} defender={b.id}/></div>
 <div className="gm-view">{!seamless&&<Stage english={english} monsterId={b.id} name={bio.name(b.id)} allyVariant={active.variant} allyId={active.id} allyName={bio.name(active.id)} opponentWatch={opponentWatch} mode="battle" cellar={b.cellar} coast={!!b.shore} grove={!!b.trial} classroom={!!b.lesson} tower={b.tower?.floor} tournament={!!b.cup} intentLabel={b.cellar||b.cup||b.tower?cue:undefined} awakened={b.foe.awake} allyAwakened={a.awake} forest={forest} water={water} mine={mine} city={city} volcano={volcano} snow={snow} stars={stars} dragon={dragon} cardName={b.cardName} cardEffect={b.cardEffect} actualDeltas={b.actualDeltas} action={b.action} actionKey={b.serial} lowPower={low}/>}
 {b.trial&&<GroveOpening t={t}/>}
 {b.rival&&<RivalIntro b={b} t={t}/>}
 {b.cup&&<CupIntro t={t} b={b}/>}
 {b.actualDeltas?.awakened===1&&<Resonance key={b.serial} t={t} enemy={b.action==='hit'}/>}</div>
 <div className="gm-status"><b>{'T'+b.turn+' ⚡'+b.energy+'/3'}</b><span>{a.freeze?t('凍結 · 初撃⚡＋１','Frost · first hit ⚡+1'):b.mikagami?forecast.cancelled?'':nagiTip(b,t):b.cellar?(intent.quake?(a.guard>=4?t('✓ 揺れを軽減','✓ Quake reduced'):t('防御４で軽減','Guard 4 now')):t('古龍の試練','Dragon trial')):b.shore?(b.shore.round===0?t('勝利で保護','Win to rescue'):b.shore.played?t('✓ 専用技を記録','✓ Skill recorded'):t('使おう：','Play ')+bio.catalog(s.roster[b.shore.lead])[4].name):b.tower?t('研究塔 ','Tower ')+b.tower.floor+t('F · HP持ち越し','F · HP carries'):b.cup?commentary(b,t):rivalComment(b,t)}</span><span>{t('予告','Intent')} · {forecast.cancelled?t('行動前に決着','Status KO'):intent.breath?t('炎ブレス HP−','Fire HP−')+forecast.loss:intent.name}{!b.tower&&b.foe.summon&&intent.damage?t('＋５','+5'):''} {intent.breath||forecast.cancelled?'':b.mikagami?(forecast.attack?'HP−'+forecast.loss+' ':'')+(forecast.block?'◆'+forecast.block+' ':'')+(forecast.heal?'♥'+forecast.heal:''):b.cellar||b.tower?(forecast.attack?'HP−'+forecast.loss+' ':'')+stat({...intent,damage:0,heal:forecast.heal,block:forecast.block,burn:forecast.burn,recoil:forecast.recoil}):bio.riverForm(b.id)||bio.sensorForm(b.id)||bio.haulerForm(b.id)?(forecast.attack?'HP−'+forecast.loss+' ':'')+stat({...intent,damage:0,heal:forecast.heal,block:forecast.block,weak:forecast.weak,description:resource(intent,forecast)}):b.id==='oak'?(forecast.loss?'HP−'+forecast.loss+' ':'')+'◆'+forecast.block+(forecast.seed?t(' 種＋',' Seed +')+forecast.seed:''):stat(intent)}</span></div>
 <CounterCoach s={s} b={b} t={t}/>
 <div className="gm-hand">{a.hand.map((n,i)=>{
  const m=a.cards[n],hit=bio.preview(s,b,i)
  const forecast=hit.attack?(hit.combo?'✦':hit.dodged?'◇':effectText(hit.ratio,t))+' HP−'+hit.loss+(hit.counter?' ↩'+hit.counter:''):''
  return <button data-breath={m.breath||undefined} data-particle={n===bio.particle||undefined} data-loss={hit.loss} key={i+'-'+n} disabled={bio.cost(m,b)>b.energy} onClick={()=>act((d,r)=>{const move=bio.playCard(d,r,i);creatureAudio.resolvedMove(move,active.id,bio.neutral(n))})}><b>{hit.frostCost?'❄':''}{bio.cost(m,b)}</b>{m.name}{hit.attack&&<strong className="gm-predict" data-factor={hit.ratio}>{forecast}</strong>}
  <small>{stat({...m,damage:0,mana:active.id==='wyrm'&&!a.spent&&!a.awake?m.mana:0,block:hit.block,heal:hit.heal,recoil:hit.recoil,burn:hit.burn,weak:hit.weak,description:resource(m,hit)})}</small></button>
 })}</div>
 <div className="gm-actions gm-battle-actions">
 <div className="gm-battle-turn-row">
 <button className="gm-cta" onClick={()=>act((d,r)=>{const neutral=bio.neutral(r.foe.hand[0]),move=bio.endTurn(d,r);creatureAudio.resolvedMove(move,b.id,neutral)})}>{t('ターン終了','End turn')}</button>
 {!b.cellar&&!b.shore&&!b.tower&&!b.cup&&!b.trial&&!b.rival&&!b.lesson&&<button disabled={!!b.school||b.energy<1} onClick={()=>act((d,r)=>{const serial=r.serial;bio.castNet(d,r);if(r.serial!==serial&&!r.outcome)creatureAudio.battleAction('net')})}>{b.school?t('捕獲不可','Duel'):t('捕獲網','Net')+' '+bio.captureRate(s,b)+'% ⚡1'}</button>}
 {!b.tower&&<button disabled={!s.potions||a.hp>=a.max||b.energy<1} onClick={()=>act((d,r)=>{d.potions--;r.energy--;bio.ally(r).hp=Math.min(a.max,a.hp+15);creatureAudio.battleAction('heal')})}>{t('薬','Heal')} ×{s.potions} ⚡1</button>}
 </div>
 <div className="gm-battle-switch-row" role="group" aria-label={t('交代・退く','Swap or leave')}>
 {b.allies.map((_,j)=>{
  if(j===b.active)return null
  const f=switchPreview(s,b,j)
  if(!f)return null
  const partner=bio.partyFor(s,b,j)
  const prediction=f.forecast?.cancelled?t('相手は行動できない','Foe cannot act'):
   f.forecast?.attack?t('交代先 HP−','Incoming ally HP−')+f.forecast.totalLoss+(f.forecast.statusLoss?t('（状態分込み）',' incl. status'):''):
   t('相手は防御・補助','Foe defends or uses support')+(f.forecast?.statusLoss?' · '+t('交代先 HP−','Incoming ally HP−')+f.forecast.statusLoss:'')
  const hint=f.enabled?t('交代するとターン終了','Ends your turn')+' · '+prediction:
   f.reason==='down'?t('戦闘不能','Fainted'):f.reason==='used'?t('今のターンは交代済み','Already switched this turn'):f.reason==='energy'?t('エネルギー不足','Not enough energy'):''
  return <button key={j} data-switch-preview={j} title={hint||undefined} aria-label={t('交代：','Swap: ')+f.name+(hint?' · '+hint:'')} disabled={!f.enabled} onClick={()=>act((d,r)=>{
   const neutral=bio.neutral(r.foe.hand[0])
   let resolved:bio.ResolvedBattleMove|undefined
   if(!bio.swapAndEndTurn(d,r,j,move=>{resolved=move}))return
   // The resolver executes synchronously; reject accidental double taps as it animates.
   switchInputUntil.current=performance.now()+320
   if(resolved)creatureAudio.resolvedMove(resolved,b.id,neutral)
   else if(!r.outcome)creatureAudio.battleAction('swap')
  })}>
   <span className="gm-swap-art" aria-hidden="true"><MonsterBadge id={partner.id} variant={f.variant}/></span>
   <span className="gm-swap-copy"><strong>{f.name}</strong>
    <small>{f.reason==='down'?t('戦闘不能','Fainted'):t('交代','Swap')+' ⚡'+f.cost}</small>
   </span>
   {hint&&<span className="gm-swap-detail" aria-hidden="true">{hint}</span>}
  </button>
 })}
 <button className="gm-battle-leave" onClick={()=>b.cellar?to('cellar'):b.shore?to('shore'):b.tower?(update(d=>{bio.pauseTower(d,b)}),to('tower')):b.trial?to('grove'):b.rival?(update(d=>{bio.withdrawRival(d,b)}),to('rivals')):b.lesson?to('classroom'):b.cup?enterCup():field()}>{b.tower?t('階の初めに戻る','Retry floor'):t('退く','Leave')}</button></div></div></div>)
}
