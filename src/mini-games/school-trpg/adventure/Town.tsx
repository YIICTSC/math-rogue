import {homesteadHere} from './homestead';
import {marketCashflow} from './marketJournal';
import {FRONTIER_FURNITURE_GAMES} from './frontierRecreationCatalog';
import type {LessonSelection} from '../../gakuro-kart/questions';
import {MATERIAL_NAMES,MATERIAL_GRADE,materialGatherReady,heldMaterial} from './regionalMaterials';
import {regionalStory,storyLocal} from './regionalStories';
import { OutpostMarker,RoadsideOutpostRoom } from './RoadsideOutpostRoom';
import { OUTPOSTS,outpostStatus,outpostVisitHere } from './roadsideOutposts';
import {CompanionTravelPanel,CompanionTravelScene} from './CompanionTravelPanel';
import {companionTravelAtSite,companionTravelGoal,TRAVEL_MEMORY_HP} from './companionTravel';
import {wildlifeSite,wildlifeRecord,wildlifeQuote,WILDLIFE_NAME} from './wildlifeWatch';
import {WildlifeWatchPanel} from './WildlifeWatchPanel';
import {WeatherBulletinPanel} from './WeatherBulletinPanel';
import {weatherStudySites,weatherStudyQuote,weatherRecord,WEATHER_STUDY_NAMES} from './weatherStudy';
import {CityPropertyPanel} from './CityPropertyPanel';
import {quarterHeroFacing,quarterHeroFrame,quarterHeroScreenFacing,type QuarterHeroFacing} from './quarterHeroFacing';
import {FieldPad} from './FieldPad';
import {Continent} from './Continent';
import {CityField} from './CityField';
import {cityEntryGate,cityUtilityNear,CITY_UTILITIES,type CityUtility} from './cityLayout';
import {CityInterior} from './CityInterior';
import {cityVenueState,cityFacilityService,cityPeople,cityPlaceTitle,type CityVenue} from './cityVenueModel';
import {riverSite,riverOptions,riverTrailHere,RIVER_NAMES} from './riverCrossing';
import {WarehouseDesk,WarehouseMarket} from './TownWarehousePanel';
import {BardStagePanel} from './BardStagePanel';
import {TourismDesk,TourismMarket,TourismWelcome} from './TownTourismPanel';
import {tourismView} from './townTourism';
import { creatureCareReady } from './life';
import { companionParameters } from './party';
import PublicWorksPanel from './PublicWorksPanel';
import CivicReliefPanel from './CivicReliefPanel';
import {civicRoadActive} from './civicRoad';
import {DiningCirclePanel} from './DiningCirclePanel';
import {ResidentIdentityView} from './ResidentIdentityView';
import {CivicRoadPanel} from './CivicRoadPanel';
import CivicServicePanel from './CivicServicePanel';
import {currentCivicRelief} from './publicWorks';
import {marketPublicSaving,marketReliefSaving,marketRegionSaving} from './life';
import {regionFollowupCopy,regionFollowupCanPublish,regionFollowupLines,regionFollowupStatus} from './expeditionRegions';
import {regionWorkMarketPlans,regionWorkReportTargets,regionWorkReportCanSend,regionWorkReportLines,localRegionWork,REGION_WORK_COPY,REGION_DEFS} from './expeditionRegions';
import {frontierResidentVoice} from './residentVoice';
import CommunityCoopPanel from './CommunityCoopPanel';
import {RegionDeparture,RegionDepartureButton} from './RegionExpedition';
import {trailScenery} from './trailScenery';
import {WorkshopCatalog} from './WorkshopCatalog';
import {FacilityAccounts} from './StallEconomy';
import {TownDaybook} from './TownDaybookView';
import {TownDistrictView,townDistricts} from './TownDistrictView';
import type {GuideDestination,LifeDestination,ResidentDestination} from './townDaybook';
import {HomeVisitPanel} from './HomeVisitPanel';
import {HomeShopPanel} from './HomeShopPanel';
import {HomeLodgingPanel} from './HomeLodgingPanel';
import {residentWish,wishReady,wishHasGoods} from './residentWishes';
import ResidentCorrespondencePanel from './ResidentCorrespondencePanel';
import {ResidentProjectPanel} from './ResidentProjectPanel';
import { ALL_MOMENTS, MOMENTS, MOMENT_NAMES, momentBit, residentDialogue, residentMoment } from './residentJournal';
import {useResidentConversation} from './ResidentConversation';
import {TrailLandscape} from './TrailLandscape';
import {subregionSite} from './subregions';
import {TrailNavigator,TrailRouteLine} from './TrailNavigator';
import {QuarterCreatureSvg,QuarterResidentSvg,creatureProfile,quarterSvgPlacement} from './quarterActors';
import {RESIDENT_FULL_BODY} from './residentFullBody';
import {FestivalPanel} from './FestivalPanel';
import {festivalOffer} from './festival';
import {BundleOrder,CourierOrders} from './CourierOrders';
import {shorePath,routePreview,footpath} from './trails';
import {fieldCamera,fieldPoint,grid,neighbors,landscape,worldCell} from './landscape';
import {useTrailSafeCamera} from './useTrailSafeCamera';
import {PlotBuilder} from './PlotBuilder';
import {QuarterConstructedPiece,QuarterGroundTile,QuarterMaterialDefs} from './QuarterMaterials';
import {dailyCache,cacheHours,cacheRecord} from './cacheTrail';
import {routeRecord,routeSurvey,routeAnswers,ROUTE_SURVEYS} from './routeSurvey';
import {rareRecord,rareSite,nextRareWindow,rareYield,rareRecovery,RARE_PATCHES} from './rareHarvest';
import {freightRecord,freightHere,freightOffer,freightPay,freightStepHours,FREIGHT_REGIONS} from './trailFreight';
import {dailyShelter,SHELTERS,shelterRecord,shelterTrailHere,shelterPlan,shelterDiscount,preparedShelterRoute} from './shelter';
import {dailyTraveler,TRAVELER_TALES,travelerRecord,travelerTrailHere} from './traveler';
import {dailyEcology,ECOLOGY,ecologyRecord,ecologyTrailHere} from './ecology';
import {HabitatPanel} from './HabitatPanel';
import {habitatView} from './habitatRecovery';
import {landmarkHere,landmarkCell,landmarkTrailHere} from './landmarks';
import {dailySurface,surfaceDanger,surfaceEncounterMembers,surfaceTrailPath,surfaceTripHere} from './outdoor';
import { assetUrl } from '../../../utils/assetPaths';
import React, { useEffect, useRef, useState } from 'react';
import ScreenDialog from './ScreenDialog';
import PanelNavigation from './PanelNavigation';
import { HYDRATION_MENU, SURVIVAL_GUIDE, SurvivalGuide, TownHydration, TownLiquidShop } from './FrontierSurvival';
import { CompanionStats } from './CharacterParameters';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Compass,
  DoorOpen,
  Droplets,
  Hammer,
  Home,
  Leaf,
  MapPin,
  Moon,
  MoveUpRight,
  Sparkles,
  Sun,
  Utensils,
} from 'lucide-react';
import {
  BIOMES,
  FOES,
  creatureArt,
  COMPANION_ROLES,
  GOODS,
  GOOD_IDS,
  RESIDENT_ROLES,
  STATS,
  type Goods,
  type Good,
  type Text,
} from './content';
import {
  ACTIVITIES,
  INN_MEAL_PRICE,INN_REST_PRICE,innMealPrice,innRestPrice,
  activityHours,
  canActivity,
  canEat,
  canClaimMission,
  commissionPayout,
  homePrice,
  supplyOrder,
  marketPrice,
  missionProgress,
  nextHarvest,
  ownDwelling,
  knowsMeal, mealPortions, tastingAvailable,
  residentStory,
  travelHours,
} from './life';
import { BUILDINGS, HOUSE_MATERIALS, IMPROVEMENTS, MAX_HOME_LEVEL, hasImprovement } from './building';
import { FACTIONS, favorAvailable, residentFaction, standing, standingName } from './factions';
import { FactionMediationView } from './FactionMediationView';
import { FrontierPanel, type FieldView } from './FrontierPanel';
import { FOLLOWER_ORDERS, ESCORT_HINT, type FollowerOrder } from './frontierContent';
import { ROUTE_BY_ID, seasonAt, SEASONS } from './journeyContent';
import { MEAL_IDS, mealRecipe, mealArt } from './provisions';
import { gearName } from './inventory';
import { MAX_PARTY_SIZE, affordable, freshWorldCode, hungerPenalty, worldCode, type Adventure, type LifeActivity } from './state';
import {
  DIRECTIONS,
  addressKey,
  atOffset,
  dayAt,
  hourAt,
  weatherIndexAt,
  isNight,
  missionsAt,
  realmName,
  residentRoutine,
  residentsAt,
  roadBetween,
  sameAddress,
  townArt,
  townAt,
  weatherAt,
  type Address,
  type Mission,
} from './world';
import { BOONS, TALES } from './tales';
import { art, atlasUrl, FormationChoice, ResidentPortrait, type Local, type Send } from './ui';

type PanelProps = { state: Adventure; send: Send; t: Local };
const directionIcons = [ArrowUp, ArrowRight, ArrowDown, ArrowLeft];

function missionSummary(mission: Mission, t: Local) {
  const name = t(townAt(mission.target).name);
  switch (mission.kind) {
    case 'supply':
    case 'craft':
      return (
        t([name + 'に品物を届ける', 'Bring supplies to ' + name]) +
        ' · ' +
        t(GOODS[mission.good!].name) +
        ' ×' +
        mission.goal
      );
    case 'delivery':
      return t([name + 'へ向かう', 'Travel to ' + name]);
    case 'service':
      return (
        t(['この町で仕事・手伝いをする', 'Work or assist a resident here']) + ' ×' + mission.goal
      );
    case 'survey':
      return (
        t(['地下1階の見取り図を作る', 'Map the first floor']) +
        ' · ' +
        mission.goal +
        ' ' +
        t(['マス', 'tiles'])
      );
    case 'guardian':
      return (
        t(['守護者を越えて通行の証を得る', 'Earn passage beyond the guardian']) +
        ' · ' +
        t(['地下', 'Floor ']) +
        mission.depth +
        t(['階', ''])
      );
  }
}

export function Commission({ state: s, send, t }: PanelProps) {
  const active = s.mission;
  const orders = missionsAt(s.location, s.time).filter(
    (mission) => !s.fulfilled.includes(mission.id),
  );
  return (
    <section className="sa-panel sa-commission">
      <div className="sa-section-row">
        <h2>
          <BookOpen size={18} />
          {t(['依頼掲示板', 'Commissions', 'いらいけいじばん'])}
        </h2>
      </div>
      {active ? (
        <div className="sa-order sa-order-active">
          <strong>{t(active.title)}</strong>
          <p>{missionSummary(active, t)}</p>
          <div className="sa-section-row">
            <b className="sa-gold">
              {Math.min(missionProgress(s, active), active.goal)} / {active.goal}
            </b>
            <span data-commission-payout={commissionPayout(s, active)}>{commissionPayout(s, active)} G</span>
          </div>
          <div className="sa-inline">
            <button
              className="sa-primary"
              type="button"
              disabled={!canClaimMission(s, active)}
              onClick={() => send({ type: 'claim-mission' })}
            >
              {t(['報酬を受け取る', 'Collect reward'])}
            </button>
            <button type="button" onClick={() => send({ type: 'cancel-mission' })}>
              {t(['依頼を返す', 'Drop commission'])}
            </button>
          </div>
        </div>
      ) : (
        <div className="sa-orders">
          {orders.map((mission) => (
            <article className="sa-order" key={mission.id}>
              <div>
                <strong>{t(mission.title)}</strong>
                <p>{missionSummary(mission, t)}</p>
              </div>
              <button
                type="button"
                aria-label={t(['引き受ける', 'Accept']) + ' · ' + t(mission.title)}
                onClick={() => send({ type: 'mission', id: mission.id })}
              >
                {commissionPayout(s, mission)} G <MoveUpRight size={14} />
              </button>
            </article>
          ))}
          {!orders.length && (
            <p className="sa-hint">
              {t(['今日の依頼は完了しました。', 'Today’s commissions are complete.'])}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

// The furniture arcade is a separate, optional Vite chunk. Keep its WebGL
// art/audio out of the town-only browser bundles until the court is opened.
type FurnitureGameCourt=typeof import('./FrontierFurnitureGames').default;
const FrontierFurnitureGames=React.lazy(()=>import.meta.glob<{default:FurnitureGameCourt}>('./FrontierFurnitureGames.tsx')['./FrontierFurnitureGames.tsx']());

export function TownOverview({
  state: s,
  send,
  t,
  showMap,
  showRoutes,
  showField,
  showResidents,
  entryDirection=0,
  lesson,
  furnitureLesson,
  cityDestination,
}: PanelProps & {
  showMap: () => void;
  showRoutes: () => void;
  showField: (view: FieldView) => void;
  showResidents?:()=>void;
  entryDirection?:number;
  lesson?:()=>void;
  furnitureLesson?:LessonSelection;
  cityDestination?:string;
}) {
  const town = townAt(s.location),
    biome = BIOMES[town.biome];
  const deep = s.deepest[addressKey(s.location)] ?? 0;
  const key = addressKey(s.location);
  const seenLandmark = s.exploredLandmarks[key];
  const tale = TALES[town.biome];
  const taleRecord = s.townTales[key];
  const season = seasonAt(s.time);
  const expedition = s.journey.expedition;
  const [panel, setPanel] = useState<'landmark' | 'commissions' | 'water' | 'guide' | 'sites' | null>(null);
  const [city,setCity]=useState(true);
  const [requestedCity,setRequestedCity]=useState(cityDestination??'');
  const [hobby,setHobby]=useState(false),hobbyHost=useRef<HTMLElement|null>(null);
  const openHobby=()=>{hobbyHost.current=document.querySelector('.sa-app[data-adventure-screen]')??document.querySelector('.sa-app');setHobby(true)};
  const hobbyView=hobby&&<React.Suspense fallback={<p role="status">{t(['遊び場を準備中…','Preparing game court…','あそびばを じゅんびちゅう…'])}</p>}><FrontierFurnitureGames biome={town.biome} name={s.character.name} selection={furnitureLesson} t={t} host={hobbyHost.current} close={()=>setHobby(false)}/></React.Suspense>;
  const [entryPos,rememberPos]=useState(()=>cityEntryGate(entryDirection));
  const [entryFace,rememberFace]=useState<QuarterHeroFacing>(()=>quarterHeroFacing(entryDirection));
  if(city)return <><Plaza key={key} state={s} t={t} send={send} direct arrival entryPos={entryPos} entryFace={entryFace} onPosition={rememberPos} onFacing={rememberFace} townMenu road={showMap} routes={showRoutes} initialDestination={requestedCity} lesson={lesson} hobby={openHobby} leave={()=>setCity(false)}/>{hobbyView}</>;
  const ruinTitle = t(biome.ruin);
  return (
    <div className="sa-town-hub">
      <section className="sa-town-banner" data-night={isNight(s.time) || undefined}>
        <img src={art(townArt(s.location))} alt="" decoding="async" />
        <nav className="sa-town-utility" aria-label={t(['町での備え', 'Town provisions', 'まちでの そなえ'])}>
          <button type="button" onClick={() => {setRequestedCity('well');setCity(true);}}><Droplets size={16} />{t(HYDRATION_MENU)}</button>
          <button type="button" onClick={() => setPanel('guide')} aria-label={t(SURVIVAL_GUIDE)}>
            <BookOpen size={16} />{t(['生き方', 'Life guide', 'いきかた'])}
          </button>
        </nav>
        <div>
          <span>
            {t(realmName(s.location.world))} · {t(biome.name)}
          </span>
          <h1>{t(town.name)}</h1>
          <span className="sa-town-season">
            <Leaf size={14} />
            {t(season.name)}
          </span>
        </div>
      </section>
      <section
        className="sa-town-hub-actions" style={{alignContent:"safe center"}}
        aria-label={t(['町からできること', 'Town activities', 'まちで できること'])}
      >
        <button
          className="sa-primary"
          type="button"
          onClick={() => send({ type: 'enter',layoutVersion:2 })}
          title={ruinTitle}
        >
          <DoorOpen size={19} />
          {t(['遺跡へ入る', 'Enter the ruins', 'いせきへ はいる'])}
        </button>
        <button type="button" onClick={showMap}>
          <Compass size={19} />
          {t(['街道を行く', 'Take the road', 'かいどうを いく'])}
        </button>
        <button type="button" data-town-site-guide onClick={()=>setPanel('sites')}><MapPin size={19}/>{t(['現地への案内','Site guide','ばしょの あんない'])}</button>
        <button type="button" data-enter-city="" onClick={()=>setCity(true)}><MapPin size={19}/>{t(['市街を歩く','Walk the city','まちを あるく'])}</button>
        {Math.abs(entryPos.x)+Math.abs(entryPos.y)<=1&&<button type="button" data-town-furniture onClick={openHobby}>🎲 {t(FRONTIER_FURNITURE_GAMES[town.biome].name)}</button>}
        {deep > 0 && (
          <button type="button" onClick={() => send({ type: 'enter', floor: deep + 1,layoutVersion:2 })}>
            <DoorOpen size={19} />
            {t(['開通済みの階段', 'Cleared stairwell', 'かいつうずみの かいだん'])} B{deep + 1}
          </button>
        )}
        <button
          type="button"
          className="sa-town-expedition"
          onClick={showRoutes}
          title={expedition ? t(ROUTE_BY_ID[expedition.id].name) : undefined}
        >
          <Compass size={19} />
          {t(['遠征掲示板', 'Expedition board', 'えんせい けいじばん'])}
          {expedition && (
            <span
              className="sa-active-dot"
              aria-label={t(['進行中', 'In progress', 'しんこうちゅう'])}
            />
          )}
        </button>
        <button type="button" className="sa-town-field" onClick={() => showField('sites')}>
          <BookOpen size={19} />
          {t(['史跡へ行く', 'Explore historic sites', 'しせきへ いく'])}
        </button>
        <button type="button" onClick={() => setPanel('commissions')}>
          <BookOpen size={19} />
          {t(['依頼掲示板', 'Commissions', 'いらいけいじばん'])}
          {s.mission && (
            <span
              className="sa-active-dot"
              aria-label={t(['進行中', 'In progress', 'しんこうちゅう'])}
            />
          )}
        </button>
        <button type="button" onClick={() => setPanel('landmark')}>
          <MapPin size={19} />
          {t(['町の名所と物語', 'Town sights and story', 'まちの めいしょと ものがたり'])}
        </button>
        {showResidents&&<button type="button" data-town-visit onClick={showResidents}>
          <MapPin size={19}/>{t(['町を訪ねる','Visit the town','まちを たずねる'])}
        </button>}
        <RegionDepartureButton s={s} t={t} send={send}/>
      </section>
      {hobbyView}
      {panel && (
        <ScreenDialog
          title={
            panel === 'water' ? t(HYDRATION_MENU) : panel === 'guide' ? t(SURVIVAL_GUIDE) : panel === 'sites' ? t(['現地への案内','Site guide','ばしょの あんない']) : panel === 'commissions'
              ? t(['依頼掲示板', 'Commissions', 'いらいけいじばん'])
              : t(town.name)
          }
          t={t}
          close={() => setPanel(null)}
        >
          {panel === 'water' ? <TownHydration s={s} t={t} send={send} showGuide={() => setPanel('guide')} /> : panel === 'guide' ? <SurvivalGuide t={t} /> : panel === 'sites' ? (
            <div className="sa-stack">
              <p className="sa-hint">{t(['現地を歩いて利用できます。旧メニューは町内ショートカットです。','Walk to the actual site, or use the legacy town-wide shortcuts.','まちを あるくか、まえの メニューも つかえるよ。'])}</p>
              <div className="sa-action-list">{(['well','ruins','landmark'] as CityUtility[]).map(id=><button key={id} type="button" data-town-route={id} onClick={()=>{setPanel(null);setRequestedCity(id);setCity(true)}}>{t(CITY_UTILITIES[id].title)} · {t(['案内','Guide','あんない'])}</button>)}</div>
            </div>
          ) : panel === 'commissions' ? (
            <Commission state={s} send={send} t={t} />
          ) : (
            <div className="sa-stack">
              <p>{t(town.lead)}</p>
              <p className="sa-hint">
                {t(season.name)} · {t(season.hint)}
              </p>
              <section className="sa-panel sa-landmark">
                <div>
                  <span className="sa-hint">{t(['町の名所', 'Local landmark'])}</span>
                  <h2>{t(town.landmark)}</h2>
                </div>
                <button
                  type="button"
                  disabled={seenLandmark}
                  onClick={() => send({ type: 'life', activity: 'survey' })}
                >
                  <MapPin size={16} />
                  {seenLandmark ? t(['発見済み', 'Discovered']) : t(['調べる', 'Survey'])}
                </button>
              </section>
              <section className="sa-panel sa-tale">
                <h2>{t(tale.name)}</h2>
                {taleRecord?.boon ? (
                  <>
                    <p>
                      {t(
                        tale.options.find((option) => option.boon === taleRecord.boon)!.resolution,
                      )}
                    </p>
                    <p className="sa-gold">
                      {t(BOONS[taleRecord.boon].name)} · {t(BOONS[taleRecord.boon].benefit)}
                    </p>
                  </>
                ) : (
                  <>
                    <p>{t(tale.opening)}</p>
                    <div className="sa-action-list">
                      {tale.options.map((option, index) => (
                        <button
                          type="button"
                          key={option.boon}
                          disabled={taleRecord?.day === dayAt(s.time)}
                          onClick={() => send({ type: 'tale', option: index })}
                        >
                          <span>{t(option.choice)}</span>
                          <small>{t(BOONS[option.boon].name)}</small>
                        </button>
                      ))}
                    </div>
                    {taleRecord?.day === dayAt(s.time) && (
                      <p className="sa-hint">
                        {t(['明日、また取り組めます。', 'You can try again tomorrow.'])}
                      </p>
                    )}
                  </>
                )}
              </section>
            </div>
          )}
        </ScreenDialog>
      )}
    </div>
  );
}

const townFrame = {academy:0, grove:1, coast:2, alpine:3, ember:4, sky:5};
function MarketNotebook({state:s,t,send}:PanelProps){
 const [good,choose]=React.useState<Good>('grain'),town=addressKey(s.location),journal=s.marketJournal;
 const totals=marketCashflow(journal?.receipts??[]),buy=marketPrice(s,good,false),sell=marketPrice(s,good,true);
 const name=(k:string)=>t(townAt(s.knownTowns[k]??s.location).name);
 const adjacent=(k:string)=>[0,1,2,3].find(d=>addressKey(atOffset(s.location,d))===k);
 return <details className="sa-public-project" data-market-notebook>
 <summary>{t(['商人の相場手帳','Merchant price notebook','しょうにんの そうばてちょう'])}</summary>
 <p>{t(['訪れた町の相場を記録し、次の仕入れ先・販売先を比較できます。古い相場は参考値で、移動中に変わります。','Record local prices at visited towns to compare your next supplier and market. Old quotes are estimates, not guaranteed prices.','おとずれた まちの ねだんを きろく。ふるい ねだんは めやすだよ。'])}</p>
 <button type="button" data-market-observe onClick={()=>send({type:'market-journal',town,revision:s.revision})}>{t(['この町の相場を記録','Record this town’s prices','このまちの ねだんを きろく'])}</button>
 {journal&&<>
 <label style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:6,marginBlock:6}}>{t(['比較する品','Compare item','くらべる しな'])}<select data-market-notebook-good value={good} onChange={e=>choose(e.target.value as Good)} style={{maxWidth:'100%',color:'#162b2c',background:'#fff'}}>{GOOD_IDS.map(g=><option key={g} value={g}>{t(GOODS[g].name)}</option>)}</select></label>
 <p data-market-notebook-local>{t(['今の町：買値／売値','Current town: buy / sell','いまのまち：かう／うる'])} {buy} / {sell} G</p>
 {journal.quotes.map(q=><div key={q.town} data-market-quote={q.town} className="sa-civic-ledger"><strong>{name(q.town)} · {dayAt(q.at)}d {hourAt(q.at)}:00</strong><small>{t(['記録買値／売値','Recorded buy / sell','きろく かう／うる'])} {q.prices[good].buy} / {q.prices[good].sell} G</small>{q.town!==town&&<small data-market-margin={q.prices[good].sell-buy}>{t(['ここで仕入れ→記録先で売る差額（移動費・時間別）','Buy here → sell at recorded price (before travel costs)','ここで かう→きろくさきで うる さがく'])} {q.prices[good].sell-buy} G</small>}{q.town!==town&&<small>{t(['記録先で仕入れ→今の町で売る差額','Buy at recorded price → sell here','きろくさきで かう→ここで うる'])} {sell-q.prices[good].buy} G</small>}{adjacent(q.town)!==undefined&&<small>{t(['現在出発の街道見込み','Road time if departing now','いま しゅっぱつの みちじかん'])} {travelHours(s,atOffset(s.location,adjacent(q.town)!))}h</small>}</div>)}
 <h4>{t(['直近24件の市場現金収支','Last 24 market transactions','さいきん24けんの おかね'])}</h4>
 <p data-market-cashflow>{t(['支出／収入／差額（利益ではない）','Spent / received / difference (not profit)','ししゅつ／しゅうにゅう／さがく'])} {totals.spent} / {totals.received} / {totals.received-totals.spent} G</p>
 {journal.receipts.slice(0,6).map((r,i)=><small key={i} data-market-receipt style={{display:'block'}}>{name(r.town)} · {dayAt(r.at)}d · {t(GOODS[r.good].name)} · {r.sell?'+':'−'}{r.price} G</small>)}
 </>}
 </details>;
}
function TradeList({state:s,t,send}:PanelProps){
 const expeditionPlans=regionWorkMarketPlans(s);
 return (<><MarketNotebook state={s} t={t} send={send}/><FestivalPanel s={s} t={t} send={send}/><TourismMarket s={s} t={t} send={send} quote={marketPrice}/><WarehouseMarket s={s} t={t} send={send} quote={marketPrice}/>{expeditionPlans.map(plan=><p key={plan.kind} data-region-market-plan={plan.kind} style={{fontSize:12,margin:"4px 0"}}>{t(plan.choice==='route'?['安全路の物流改善：野営道具が最大1G安くなる。','Safe route: camp kits cost up to 1G less.','あんぜんろで やえいどうぐが さいだい1Gやすい。']:['補給拠点の物流改善：弁当が最大1G安くなる。','Supply station: hot meals cost up to 1G less.','ほきゅうきょてんで べんとうが さいだい1Gやすい。'])}</p>)}<div className="sa-market">
              {GOOD_IDS.map((good) => {
                const buy = marketPrice(s, good, false),
                  sell = marketPrice(s, good, true),saving=marketPublicSaving(s,good),relief=marketReliefSaving(s,good),expedition=marketRegionSaving(s,good);
                return (
                  <div key={good} data-good={good}>
                    <span>
                      {t(GOODS[good].name)} <b>×{s.goods[good]}</b>{saving>0&&<small className="sa-public-discount" data-public-saving={saving}> · {t(['公共事業','Public works','こうきょうじぎょう'])} −{saving} G</small>}{relief>0&&<small className="sa-public-discount" data-relief-saving={relief}> · {t(['地域互助便','Civic relief','ちいき ごじょびん'])} −{relief} G</small>}{expedition>0&&<small className="sa-public-discount" data-region-saving={expedition}> · {t(['探検地整備','Expedition works','たんけんち せいび'])} −{expedition} G</small>}
                    </span>
                    <button
                      type="button"
                      disabled={s.gold < buy}
                      onClick={() => send({ type: 'trade', good, sell: false })}
                    >
                      {t(['買う', 'Buy'])} {buy} G
                    </button>
                    <button
                      type="button"
                      disabled={!s.goods[good]}
                      onClick={() => send({ type: 'trade', good, sell: true })}
                    >
                      {t(['売る', 'Sell'])} {sell} G
                    </button>
                  </div>
                );
              })}
            </div></>);
}

function roomPath(start:number,end:number,blocked:Set<number>){
 const queue=[[start]],seen=new Set([start]);
 for(const path of queue){
  const i=path[path.length-1];
  if(i===end)return path.slice(1);
  for(const j of [i-5,i+5,i-1,i+1]){
   if(j<0||j>=25||Math.abs(i%5-j%5)>1||blocked.has(j)||seen.has(j))continue;
   seen.add(j);queue.push([...path,j]);
  }
 }
 return [];
}

function FacilityRoom({t,inn,portrait,activate,label,night}:{t:Local;night:boolean;inn:boolean;portrait:string;activate:()=>void;label:string}){
 const root='sprites/frontier-quarter/codex/webp/';
 const cells=Array.from({length:25},(_,i)=>i).sort((a,b)=>a%5+Math.floor(a/5)-b%5-Math.floor(b/5));
 const at=(i:number)=>'translate('+(214+40*(i%5-Math.floor(i/5)))+' '+(90+20*(i%5+Math.floor(i/5)))+')';
 const furniture:Record<number,[number,number,number]>=inn
   ?{0:[49,92,1],2:[46,134,0],10:[45,125,0],19:[66,60,1],20:[54,74,1]}
   :{0:[51,98,0],2:[40,81,1],4:[49,94,1],10:[45,120,0],15:[42,99,0],19:[65,68,0]};
 const [position,stand]=useState(17);
 const [steps,follow]=useState<number[]>([]);
 const [face,turn]=useState<QuarterHeroFacing>(0);
 const blocked=new Set([...Object.keys(furniture).map(Number),...(inn?[7,11]:[11,16])]);
 function walk(i:number){
  const path=roomPath(position,i,blocked);
  if(!path.length){follow([]);return}
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){const delta=i-(path.at(-2)??position);turn(quarterHeroFacing(delta===1?1:delta===5?2:delta===-1?3:0));follow([]);stand(i)}
  else follow(path);
 }
 React.useEffect(()=>{
  if(!steps.length)return;
  const delta=steps[0]-position;
  turn(quarterHeroFacing(delta===1?1:delta===5?2:delta===-1?3:0));
  const timer=window.setTimeout(()=>{stand(steps[0]);follow(steps.slice(1))},125);
  return ()=>window.clearTimeout(timer);
 },[steps,position]);
 return <svg data-position={position} data-room={inn?'inn':'market'} viewBox="0 0 428 286" style={{width:'100%',maxHeight:'36dvh',display:'block'}}>
  <QuarterMaterialDefs prefix="facility-quarter"/>
  {cells.map(i=><g key={i} transform={at(i)}>
    <QuarterGroundTile prefix="facility-quarter" material={inn?'timber':'stone'} variation={i}/>
    {i<5&&<g transform="translate(40 -20)">
      <QuarterConstructedPiece prefix="facility-quarter" material={inn?'timber':'stone'} shape={1} joinStart={i>0} joinEnd={i<4}/>
    </g>}
    {i%5===0&&<g transform="translate(-40 -20)">
      <QuarterConstructedPiece prefix="facility-quarter" material={inn?'timber':'stone'} shape={1} flip joinStart={i>0} joinEnd={i<20}/>
    </g>}
  </g>)}
  {cells.filter(i=>!blocked.has(i)).map(i=><polygon key={i} data-floor={i}
    transform={at(i)} points="0,-20 40,0 0,20 -40,0" fill={steps.includes(i)?'#ffeeb85c':'transparent'}
    stroke={steps.includes(i)?'#fff4bc':'transparent'} tabIndex={0} role="button"
    aria-label={t(['移動','Move','いどう'])+' '+(i%5+1)+','+(Math.floor(i/5)+1)}
    onClick={()=>walk(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();walk(i)}}}/>)}
  {cells.map(i=>{
   if(i===position)return <svg key="guest" pointerEvents="none" x={169+40*(i%5-Math.floor(i/5))} y={15+20*(i%5+Math.floor(i/5))} width={90} height={90} viewBox={quarterHeroFrame(face)} data-facility-hero-face={face} overflow="hidden">
     <image width={2} height={2} href={assetUrl('sprites/frontier-quarter/'+portrait+'.webp')}/>
   </svg>;
   if(!furniture[i])return null;
   const [n,size,d]=furniture[i];
   const action=i===(inn?2:10);
   return <g key={i} transform={at(i)} pointerEvents={action?'auto':'none'} role={action?'button':undefined} tabIndex={action?0:undefined}
     aria-label={action?label:undefined} style={{cursor:action?'pointer':undefined}} onClick={action?activate:undefined}
     onKeyDown={e=>{if(action&&(e.key==='Enter'||e.key===' ')){e.preventDefault();activate()}}}>
    <svg x={-size/2} y={-size*.78} width={size} height={size} viewBox={d+' 0 1 1'} overflow="hidden">
      <image width={2} height={2} href={assetUrl(root+'wataame/wt-'+String(n).padStart(6,'0')+'.webp')}/>
    </svg>
   </g>
  })}
 {night&&<g pointerEvents="none">
   <defs><radialGradient id="innNight" gradientUnits="userSpaceOnUse" cx="174" cy="150" r="180">
    <stop stopColor="#ffc052" stopOpacity=".36"/><stop offset=".35" stopColor="#ef9137" stopOpacity=".14"/>
    <stop offset="1" stopColor="#101435" stopOpacity=".5"/>
   </radialGradient></defs>
   <path d="M214 70 414 170 214 270 14 170Z" fill="url(#innNight)"/>
 </g>}
 </svg>;
}

type PlazaDestination='inn'|'market'|'tourism'|{resident:string;x:number};
const plazaPositions=[{x:114,y:208},{x:156,y:222},{x:198,y:247},{x:282,y:247},{x:324,y:222},{x:366,y:208}];
function Plaza({state:s,t,send,leave,direct=false,arrival=false,entryPos,entryFace,onPosition,onFacing,townMenu=false,road,routes,lesson,hobby,initialDestination}:PanelProps & {leave:()=>void;direct?:boolean;arrival?:boolean;entryPos?:{x:number;y:number};entryFace?:QuarterHeroFacing;onPosition?:(p:{x:number;y:number})=>void;onFacing?:(d:QuarterHeroFacing)=>void;townMenu?:boolean;road?:()=>void;routes?:()=>void;lesson?:()=>void;hobby?:()=>void;initialDestination?:string}){
 const [walking,setWalking]=useState(direct);
 const [pos,stand]=useState(entryPos??{x:0,y:0});
 const [cityFace,faceCity]=useState<QuarterHeroFacing>(entryFace??1);
 const setPos=(p:{x:number;y:number})=>{stand(p);onPosition?.(p)};
 const turnCity=(d:QuarterHeroFacing)=>{faceCity(d);onFacing?.(d)};
 const [shop,open]=useState<'inn'|'market'|null>(null);
 const [venue,setVenue]=useState<CityVenue|null>(null);
 const [cityGuide,setCityGuide]=useState(initialDestination??'');
 const [utility,setUtility]=useState<CityUtility|'performance'|null>(null);
 const [provisionsGuide,setProvisionsGuide]=useState(false);
 const [tourism,showTourism]=useState(false);
 const [estate,openEstate]=useState(false);
 const tour=tourismView(s);
 const [residentId,selectResident]=useState<string|null>(null);
 const [districts,viewDistricts]=useState(false);
 const [party,viewParty]=useState(false);
 const [x,step]=useState(240);
 const groups=townDistricts(s),people=residentsAt(s.location);
 const square=groups.find(g=>g.id==='square')!.people.map(p=>({resident:p.resident,follower:false,remote:false,...plazaPositions[people.findIndex(r=>r.id===p.resident.id)]}));
 // Party members travel with the player, even if their home town is elsewhere.
 // Remote companions have party/order controls; local-only social actions remain local.
 const companions=s.followers.flatMap((id,i)=>{
   const local=people.find(r=>r.id===id),resident=local??s.friends[id]?.resident;
   if(!resident)return [];
   const px=Math.max(160,Math.min(320,x))+[-38,38,-76,76,0][i%5];
   return [{resident,follower:true,remote:!local,x:px,y:241-Math.abs(px-240)/2-(i<2?10:i<4?23:38)}];
 });
 const visitors=[...square,...companions].sort((a,b)=>a.y-b.y);
 const elsewhere=groups.filter(g=>g.id!=='square'&&g.id!=='party');
 const finish=(to:PlazaDestination)=>{
   if(to==='tourism'){if(tour.here)showTourism(true);}
   else if(typeof to==='string')open(to);
   else if(visitors.some(p=>p.resident.id===to.resident))selectResident(to.resident);
 };
 const destinationX=(to:PlazaDestination)=>typeof to==='object'?to.x:to==='market'?195:to==='tourism'?258:285;
 const [target,seek]=useState<PlazaDestination|null>(null);
 const [stride,frame]=useState(0);
 const [walkReady,loaded]=useState(false);
 const [facing,face]=useState<QuarterHeroFacing>(1);
 const plazaY=(px:number)=>151-Math.abs(px-240)/2;
 function walkFacing(from:number,to:number){const dir=quarterHeroScreenFacing(to-from,plazaY(to)-plazaY(from));if(dir!==undefined)face(dir);}
 function approach(to:PlazaDestination){
   const end=destinationX(to);
   if(x===end||window.matchMedia('(prefers-reduced-motion: reduce)').matches){
     seek(null);if(end!==x){const last=end-Math.sign(end-x)*Math.min(1,Math.abs(end-x));walkFacing(last,end);}step(end);finish(to);
   }else seek(to);
 }
 React.useEffect(()=>{
   if(!target)return;
   const end=destinationX(target);
   const timer=window.setInterval(()=>{
     const delta=Math.sign(end-x);
     if(!delta){seek(null);finish(target);return}
     const next=x+delta*Math.min(9,Math.abs(end-x));walkFacing(x,next);
     frame(n=>(n+1)%4);
     step(next);
   },55);
   return ()=>window.clearInterval(timer);
 },[target,x]);
 const services=React.useRef<HTMLDivElement>(null);
 const [slept,rested]=useState(false);
 const inn=t(['月灯りの宿','Moonlit Inn','つきあかりの やど']);
 const trade=t(['交易所','Trading post','こうえきじょ']);
 const town=t(['町の広場','Town square','まちの ひろば']);
 const fair=festivalOffer(s.location,s.time);
 const fairArt=assetUrl('sprites/frontier-quarter/codex/webp/codex/cx-000009.webp');
 const sheet=(n:number)=>assetUrl('sprites/frontier-quarter/codex/webp/wataame/wt-'+String(n).padStart(6,'0')+'.webp');
 const prop=(n:number,x:number,y:number,size:number,frame=0)=><svg x={x-size/2} y={y-size} width={size} height={size} viewBox={`${frame%2} ${Math.floor(frame/2)} 1 1`} overflow="hidden" pointerEvents="none">
   <image width={2} height={2} href={sheet(n)}/>
 </svg>;
 const visitResident=(p:typeof visitors[number])=>{
   if(p.follower){seek(null);if(p.remote)viewParty(true);else selectResident(p.resident.id);}
   else approach({resident:p.resident.id,x:p.x+(p.x<240?15:-15)});
 };
 const drawResident=(p:typeof visitors[number])=><g key={p.resident.id} data-plaza-resident={p.resident.role} data-plaza-resident-id={p.resident.id}
  data-plaza-party={p.follower} data-plaza-remote={p.remote} role="button" tabIndex={0} aria-label={t(p.resident.name)}
  transform={`translate(${p.x} ${p.y})`} style={{cursor:'pointer'}}
  onClick={()=>visitResident(p)}
  onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();visitResident(p)}}}>
  <title>{t(p.resident.name)}</title><ellipse rx={17} ry={6} fill="#0a272388" stroke={p.follower?'#a4e3e9':'#ead9aa'} strokeWidth={p.follower?2:.7}/>
  {s.friends[p.resident.id]?.creature!==undefined?<QuarterCreatureSvg template={FOES[s.friends[p.resident.id].creature!]} carrier={71}/>:<QuarterResidentSvg role={p.resident.role} residentId={p.resident.id} direction={p.x<240?0:1} carrier={71}/>}
  <rect x={-19} y={-67} width={38} height={71} fill="transparent"/>
  {p.follower&&<circle cy={-55} r={3.5} fill="#a4e3e9" stroke="#183e3a"/>}
 </g>;
 const startWalk=(d:number)=>{
   seek(null);turnCity(quarterHeroFacing(d));setPos({x:[0,1,0,-1][d],y:[-1,0,1,0][d]});setWalking(true);
 };
 const meetOutside=(id:string)=>{
  const person=cityPeople(s).find(p=>p.resident.id===id);
  if(!person)return;
  setCityGuide(person.place==='home-shop'?'player-home':person.place==='party'?'square':person.place);
  setVenue(null);
 };
 const utilityDialog=utility&&<ScreenDialog title={utility==='performance'?t(['広場の演奏','Square performance','ひろばの えんそう']):t(utility==='landmark'?townAt(s.location).landmark:CITY_UTILITIES[utility].title)} t={t} close={()=>{setUtility(null);setProvisionsGuide(false)}}>
  {utility==='well'&&cityUtilityNear(pos,'well')?<TownHydration s={s} t={t} send={send} showGuide={()=>setProvisionsGuide(true)}/>:
   utility==='ruins'&&cityUtilityNear(pos,'ruins')?<div className="sa-action-list"><button data-city-ruins-entry onClick={()=>send({type:'enter',layoutVersion:2})}>{t(['遺跡へ入る','Enter the ruins','いせきへ はいる'])}</button>{(s.deepest[addressKey(s.location)]??0)>0&&<button data-city-ruins-stairs onClick={()=>send({type:'enter',floor:s.deepest[addressKey(s.location)]+1,layoutVersion:2})}>{t(['開通済みの階段','Cleared stairwell','かいつうずみの かいだん'])} B{s.deepest[addressKey(s.location)]+1}</button>}</div>:
   utility==='landmark'&&cityUtilityNear(pos,'landmark')?<div className="sa-stack"><p>{t(['名所の案内碑で郷土の歴史を調べます。','Read the local landmark marker to study the region’s history.','めいしょの あんないひで きょうどの れきしを しらべるよ。'])}</p><p>{t(townAt(s.location).lead)}</p><button data-city-landmark-survey disabled={!canActivity(s,'survey')} onClick={()=>send({type:'life',activity:'survey'})}>{t(['名所を調べる','Survey a landmark','めいしょを しらべる'])}</button><strong>{t(TALES[townAt(s.location).biome].name)}</strong><p>{t(TALES[townAt(s.location).biome].opening)}</p>{TALES[townAt(s.location).biome].options.map((o,index)=><button key={o.boon} data-city-landmark-story={index} disabled={Boolean(s.townTales[addressKey(s.location)]?.boon)||s.townTales[addressKey(s.location)]?.day===dayAt(s.time)} onClick={()=>send({type:'tale',option:index})}>{t(o.choice)} · {t(BOONS[o.boon].name)}</button>)}</div>:
   utility==='bench'&&cityUtilityNear(pos,'bench')?<div className="sa-action-list"><button data-city-bench-rest onClick={()=>send({type:'rest',rest:'bench'})}>{t(['ベンチで休む','Rest on a bench','ベンチで やすむ'])} · 2h</button><button data-city-bench-wait onClick={()=>send({type:'rest',rest:'bench',hours:8})}>{t(['8時間、時間を進める','Wait eight hours','8じかん まつ'])}</button><button data-town-wait-hour onClick={()=>send({type:'town-wait-hour',revision:s.revision})}>{t(['1時間待つ（回復なし）','Wait one hour (no recovery)','1じかん まつ'])}</button></div>:
   (utility==='garden'&&cityUtilityNear(pos,'garden')||utility==='fishing'&&cityUtilityNear(pos,'fishing')||utility==='performance'&&Math.abs(pos.x)+Math.abs(pos.y)<=1)?<div className="sa-stack">{(utility==='garden'?['gather','forage']:utility==='fishing'?['fish']:['performance']).map(id=><button key={id} data-city-civic-action={id} disabled={!canActivity(s,id as LifeActivity)} onClick={()=>send({type:'life',activity:id as LifeActivity})}>{t(ACTIVITIES[id as LifeActivity].name)} · {activityHours(s,ACTIVITIES[id as LifeActivity].hours)}h</button>)}{utility==='performance'&&<BardStagePanel s={s} t={t} send={send}/>}</div>:null}
  {provisionsGuide&&<SurvivalGuide t={t}/>}
 </ScreenDialog>;
 if(venue){
  const service=cityFacilityService(s,venue);
  const activity=(id:LifeActivity)=><button type="button" data-city-activity={id} disabled={!canActivity(s,id)} onClick={()=>send({type:'life',activity:id})}>{t(ACTIVITIES[id].name)} · {activityHours(s,ACTIVITIES[id].hours)}h</button>;
  const mealService=<button type="button" data-inn-meal-price={innMealPrice(s)} disabled={s.gold<innMealPrice(s)||!canEat(s)} onClick={()=>send({type:'inn-meal',quote:innMealPrice(s)})}>{t(['温かい食事','Hot meal','あたたかい しょくじ'])} · {innMealPrice(s)} G · 1h</button>;
  const innServices=<><p>HP {s.hp} · {t(['疲労','Fatigue','つかれ'])} {s.fatigue}</p>
    <button type="button" data-sleep="" data-inn-rest-price={innRestPrice(s)} disabled={s.gold<innRestPrice(s)} onClick={()=>{if(send({type:'rest',rest:'inn',quote:innRestPrice(s)}))rested(true)}}>{t(['泊まる','Stay overnight','とまる'])} · {innRestPrice(s)} G · 8h {innRestPrice(s)<INN_REST_PRICE&&<small data-civic-inn-saving>{t(['共同運営','Civic rate','きょうどう うんえい'])} −{INN_REST_PRICE-innRestPrice(s)} G</small>}</button>
   {mealService}
   <p role="status">{slept?t(['ゆっくり休んだ。','You feel rested.','ゆっくり やすんだ']):null}</p></>;
  return <section data-plaza={venue} className="sa-panel sa-plaza sa-city-interior-panel" style={{minHeight:0,height:'100%',flex:'1 1 auto',overflow:'hidden',padding:6}}>
   <CityInterior key={venue} s={s} t={t} send={send} id={venue} direct={false} exit={()=>setVenue(null)}
    services={service&&<section data-city-service={service} className="sa-stack">
     {service==='market'?<><TradeList state={s} send={send} t={t}/><TownLiquidShop s={s} send={send} t={t}/><FacilityAccounts s={s} t={t}/></>:
      service==='inn'?innServices:
      service==='dining'?<><DiningCirclePanel s={s} t={t} send={send}/>{mealService}<RegionalKitchen state={s} send={send} t={t}/></>:
      service==='smith'?<><WorkshopCatalog state={s} send={send} t={t}/><details><summary>{t(['専門の工房設備','Specialist workshop','せんもんの こうぼう'])}</summary><FrontierPanel s={s} t={t} send={send} view='workshop' changeView={()=>{}} compact/></details></>:
      service==='reader'?<>{activity('practice')}<details><summary>{t(['専門の研究・技能','Specialist study and skills','せんもんの けんきゅう'])}</summary><FrontierPanel s={s} t={t} send={send} view='training' changeView={()=>{}} compact/></details><details><summary>{t(['史跡・書物の記録','Historic records and books','しせき・ほんの きろく'])}</summary><FrontierPanel s={s} t={t} send={send} view='sites' changeView={()=>{}} compact/></details>{lesson&&<button type="button" data-city-lesson disabled={s.inspirationLessonDay===dayAt(s.time)} onClick={lesson}>{t(['学園の復習','Review a lesson','がくえんの ふくしゅう'])}</button>}</>:
      service==='keeper'?<><Commission state={s} send={send} t={t}/><RegionDepartureButton s={s} t={t} send={send}/>{routes&&<button data-city-expedition-board onClick={routes}>{t(['遠征掲示板','Expedition board','えんせい けいじばん'])}</button>}<button type="button" data-city-guide-well onClick={()=>{setVenue(null);setCityGuide('well')}}>{t(['町の井戸への案内','Guide to the town well','まちの いどへの あんない'])}</button></>:
      <>{activity('work')}<p className="sa-hint">{t(['種と薬草の世話を手伝い、仕事の報酬を受け取ります。','Help tend seeds and herbs to earn the regular wage.','たねと やくそうの せわを して おきゅうりょうを もらうよ。'])}</p></>}
     {provisionsGuide&&service==='keeper'&&<ScreenDialog title={t(SURVIVAL_GUIDE)} t={t} close={()=>setProvisionsGuide(false)}><SurvivalGuide t={t}/></ScreenDialog>}
    </section>}
    profile={(person,meet)=><PeoplePanel key={person} state={s} send={send} t={t} initialResidentId={person} interiorResident={person} meetResident={meet}/>} meetOutside={meetOutside}/>
  </section>
 }
 if(estate)return <section data-plaza="estate" className="sa-panel sa-plaza" style={{display:'flex',flexDirection:'column',height:'100%',minHeight:0,overflow:'hidden',padding:6}}><CityPropertyPanel s={s} t={t} send={send} close={()=>openEstate(false)}/></section>;
 if(tourism&&tour.here)return <section data-plaza="tourism" className="sa-panel sa-plaza" style={{overflow:'auto',maxHeight:'100%'}}><TourismWelcome s={s} t={t} send={send} close={()=>showTourism(false)}/></section>;
 if(residentId||districts||party)return <section data-plaza={residentId?'resident':party?'party':'districts'} className="sa-panel sa-plaza" style={{overflow:'auto',maxHeight:'100%'}}>
  <div className="sa-section-row"><strong>{town}</strong><button type="button" data-plaza-back="" onClick={()=>{selectResident(null);viewDistricts(false);viewParty(false)}}>{town}</button></div>
  <PeoplePanel key={residentId??(party?'party':'districts')} state={s} send={send} t={t} startDistricts={districts} startParty={party} initialResidentId={residentId??undefined}/>
 </section>;
 return <section data-plaza={shop??'square'} data-plaza-walk={shop?undefined:walking?'city':'square'} className="sa-panel sa-plaza" style={{overflow:'auto',maxHeight:'100%'}}>
 {(!walking||shop)&&<div className="sa-section-row">
 <strong>{shop==='inn'?inn:shop==='market'?trade:town}</strong>
 <span>{s.gold} G · {dayAt(s.time)}d {hourAt(s.time)}:00</span>
 <button type="button" data-plaza-back="" onClick={()=>shop?open(null):leave()}>{shop?town:townMenu?t(['町の案内','Town activities','まちの あんない']):direct?t(['戻る','Back','もどる']):t(['探索に戻る','Back to trail','たんけんに もどる'])}</button>
 </div>}
 {!shop&&walking&&<CityField s={s} t={t} groups={groups} pos={pos} setPos={setPos} face={cityFace} turn={turnCity} arrival={arrival} road={road} homestead={homesteadHere(s)?()=>send({type:'homestead',operation:'enter',revision:s.revision}):undefined} hobby={hobby} utility={id=>{if(cityUtilityNear(pos,id)){setUtility(id);setProvisionsGuide(false)}}} performance={()=>{if(Math.abs(pos.x)+Math.abs(pos.y)<=1)setUtility('performance')}} back={leave} initialDestination={cityGuide} backLabel={townMenu?t(['町の案内','Town activities','まちの あんない']):direct?t(['戻る','Back','もどる']):t(['探索に戻る','Back to trail','たんけんに もどる'])} visit={selectResident}
   shop={id=>{if(cityVenueState(s,id).open){rested(false);setProvisionsGuide(false);setCityGuide('');setVenue(id);}}} home={()=>openEstate(true)} exit={()=>{setWalking(false);setPos({x:0,y:0})}}/>}
 {utilityDialog}
 {!shop&&!walking&&<div className="sa-plaza-content">
 <svg className="sa-plaza-map" viewBox="0 0 480 290" style={{touchAction:'manipulation'}}>
 <defs><clipPath id="fr-court"><path d="M240 46L478 165 240 284 2 165Z"/></clipPath></defs>
 <g clipPath="url(#fr-court)">
 <image href={assetUrl('sprites/frontier-quarter/codex/webp/codex/cx-000001.webp')} x={-4} y={-213} width={984} height={504} preserveAspectRatio="none"/>
 </g>
 {prop(64,237,113,110)}
 <svg x={52} y={40} width={150} height={150} viewBox="0 0 1 1" overflow="hidden" pointerEvents="none">
 <image width={2} height={2} href={sheet(10)}/>
 </svg>
 <rect data-market-stall="" role="button" tabIndex={0} aria-label={trade} x={58} y={48} width={138} height={136} fill="transparent" style={{cursor:'pointer'}}
 onClick={()=>approach('market')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();approach('market')}}}/>
 <image data-inn="" role="button" tabIndex={0} aria-label={inn} style={{cursor:'pointer'}} onClick={()=>{rested(false);approach('inn')}} onKeyDown={e=>{if(e.key==='Enter'){rested(false);approach('inn')}}}
 x={271} y={5} width={175} height={175} href={assetUrl('sprites/frontier-quarter/codex/webp/codex/cx-000003.webp')}/>
 {prop(54,154,208,69)}{prop(53,303,201,85)}{prop(66,101,210,49)}{prop(65,363,209,54)}
 {fair.open&&<g data-festival-arch="" pointerEvents="none">
  <svg x={181-56} y={234-100} width={112} height={112} viewBox="0 0 1 1" overflow="hidden">
   <image href={fairArt} width={2} height={2}/>
  </svg>
 </g>}

 {tour.record&&<svg data-tourism-plaza-desk x={198} y={91} width={64} height={64} viewBox="0 0 1 1" overflow="hidden" pointerEvents="none">
  <title>{t(['観光案内所','Visitor desk','かんこう あんないじょ'])}</title><image width={2} height={2} href={assetUrl('sprites/frontier-quarter/codex/webp/catalog/codex/cx-000071.webp')}/>
 </svg>}
 {tour.here&&<g data-tourism-plaza-group role="button" tabIndex={0} aria-label={t(['見学客','Visiting group','けんがくきゃく'])+' · '+t(tour.party.name)} style={{cursor:'pointer'}} transform="translate(246 170)" onClick={()=>approach('tourism')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();approach('tourism')}}}>
  <title>{t(tour.party.name)} · {tour.party.count}</title>
  {Array.from({length:tour.party.count},(_,i)=><g key={i} transform={'translate('+((i-(tour.party.count-1)/2)*25)+' '+(i%2*5)+')'}><ellipse rx={13} ry={4} fill="#17322d" stroke="#ecc76a"/><QuarterResidentSvg role={(['reader','grower','smith'] as const)[i]} direction={1} carrier={52}/></g>)}
  <rect x={-40} y={-52} width={80} height={60} fill="transparent"/>
  <g pointerEvents="none"><rect x={-28} y={-64} width={56} height={14} rx={4} fill="#1c3731" stroke="#f0d282"/><text x={0} y={-54} textAnchor="middle" fill="#fce3a4" fontSize={9}>{tour.party.count} {t(['人','guests','にん'])}</text></g>
 </g>}
 {visitors.filter(p=>p.y<=241-Math.abs(x-240)/2).map(drawResident)}
 <svg pointerEvents="none" data-walker={x} data-plaza-hero-face={facing} x={x-45} y={151-Math.abs(x-240)/2} width={90} height={90} overflow="hidden" viewBox={`${facing%2} ${Math.floor(facing/2)} 1 1`}>
 <image opacity={target&&walkReady?0:1} width={2} height={2} href={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'.webp')}/>
 <image onLoad={()=>loaded(true)} onError={()=>loaded(false)} opacity={target&&walkReady?1:0} x={facing%2-stride} y={Math.floor(facing/2)-facing}
 width={4} height={4} href={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'_walk.webp')}/>
 </svg>
 {visitors.filter(p=>p.y>241-Math.abs(x-240)/2).map(drawResident)}
 </svg>
 <FieldPad tag="plaza-step" t={t} move={startWalk}/>
 <div className="sa-plaza-services">
 <button type="button" data-city-walk="" onClick={()=>{seek(null);setWalking(true)}}>{t(['市街を歩く','Walk the city','まちを あるく'])}</button>
 {tour.here&&<div className="sa-section-row" style={{background:'#334139',border:'1px solid #b8a26d',borderRadius:7,padding:'6px 9px',gap:6,flexWrap:'wrap'}}><strong>{t(tour.party.name)} · {tour.party.count} {t(['人','guests','にん'])}</strong><button data-tourism-plaza-open type="button" onClick={()=>approach('tourism')}>{t(['見学客へ','Meet the visitors','けんがくきゃくへ'])}</button></div>}
 {fair.open&&<div className="sa-section-row" style={{background:'#334139',border:'1px solid #b8a26d',borderRadius:7,padding:'6px 9px',gap:6,flexWrap:'wrap'}}><strong>{t(fair.name)}</strong><button type="button" data-festival-plaza="" onClick={()=>approach('market')}>{t(['祭りへ行く','Visit the fair','まつりへ いく'])}</button></div>}
 <div className="sa-inline" style={{flexWrap:'wrap'}}><button type="button" onClick={()=>approach('market')}>{trade}</button>
 <button type="button" onClick={()=>{rested(false);approach('inn')}}>{inn}</button>
 <button type="button" data-plaza-districts onClick={()=>{seek(null);viewDistricts(true)}}>{t(['町の地区','Town districts','まちの ちく'])} · {elsewhere.reduce((n,g)=>n+g.people.length,0)}</button></div>
 <p className="sa-hint" data-plaza-schedule>{visitors.length?t(['広場の住民へ歩いて話しかけます。同行中の仲間は直接選べます。','Choose someone in the square to walk over and talk. Nearby companions can be approached directly.','ひろばの ひとへ あるいて はなしかけます。なかまは すぐ えらべます。']):t(['今は広場に住民がいません。','No residents in the square now.','いまは ひろばに だれも いません。'])}</p>
 <div className="sa-inline" style={{flexWrap:'wrap'}}>{visitors.map(p=><button type="button" key={p.resident.id} data-plaza-name={p.resident.role} onClick={()=>visitResident(p)}>{t(p.resident.name)}{p.follower?' · '+t(['同行中','Companion','どうこうちゅう']):''}</button>)}</div>
 </div></div>}
 {shop&&<FacilityRoom t={t} night={hourAt(s.time)>=18||hourAt(s.time)<6} inn={shop==='inn'} portrait={s.character.portrait}
   label={shop==='inn'?t(['宿泊料金を見る','See room rate','りょうきんを みる']):t(['商品を見る','Browse goods','しょうひんを みる'])}
   activate={()=>services.current?.scrollIntoView({block:'nearest'})}/>}
 <div ref={services}>
 {shop==='market'&&<TradeList state={s} send={send} t={t}/>}
 {shop==='inn'&&<>
 <p>HP {s.hp} · {t(['疲労','Fatigue','つかれ'])} {s.fatigue}</p>
 <button type="button" data-sleep="" data-inn-rest-price={innRestPrice(s)} disabled={s.gold<innRestPrice(s)} onClick={()=>{if(send({type:'rest',rest:'inn',quote:innRestPrice(s)}))rested(true)}}>{t(['泊まる','Stay overnight','とまる'])} · {innRestPrice(s)} G · 8h {innRestPrice(s)<INN_REST_PRICE&&<small data-civic-inn-saving>{t(['共同運営','Civic rate','きょうどう うんえい'])} −{INN_REST_PRICE-innRestPrice(s)} G</small>}</button>
 <p role="status">{slept?t(['ゆっくり休んだ。','You feel rested.','ゆっくり やすんだ']):s.gold<innRestPrice(s)?t(['所持金不足','Not enough gold','おかねが たりない']):null}</p>
 </>}
 </div>
 </section>
}

function useFieldPinch(zoom:React.Dispatch<React.SetStateAction<number>>){
 const points=React.useRef(new Map<number,[number,number]>());
 const distance=React.useRef(0);
 const pinched=React.useRef(false);
 function track(e:React.PointerEvent<SVGSVGElement>){
  if(e.pointerType!=='touch')return;
  const p=points.current;
  if(e.type==='pointerdown'){
    if(!p.size)pinched.current=false;
  }else if(!p.has(e.pointerId))return;
  p.set(e.pointerId,[e.clientX,e.clientY]);
  if(p.size!==2)return;
  pinched.current=true;
  const [[x,y],[u,v]]=[...p.values()];
  const d=Math.hypot(x-u,y-v);
  if(distance.current&&Math.abs(d-distance.current)<35)return;
  const delta=Math.sign(distance.current-d);
  if(distance.current)zoom(n=>Math.max(0,Math.min(3,n+delta)));
  distance.current=d;
 }
 function end(e:React.PointerEvent<SVGSVGElement>){
  if(points.current.delete(e.pointerId))distance.current=0;
 }
 return {onPointerDown:track,onPointerMove:track,onPointerUp:end,onPointerCancel:end,
  onClickCapture(e:React.MouseEvent<SVGSVGElement>){
   if(pinched.current&&e.detail){e.preventDefault();e.stopPropagation()}
  }};
}

// Keep the hit targets mounted across steps, including all 625 in overview.
const TrailStep=React.memo(function TrailStep({i,enabled,near,onPath,label}:{
 i:number;enabled:boolean;near:boolean;onPath:boolean;label:string;
}){
 const {x,y}=fieldPoint(i),at=grid(i);
 return <polygon data-step={i} style={{outline:'none'}} onFocus={e=>{if(e.currentTarget.matches(':focus-visible')){e.currentTarget.style.strokeWidth='3';e.currentTarget.style.stroke='#fff5ae'}}} onBlur={e=>{e.currentTarget.style.strokeWidth='';e.currentTarget.style.stroke=''}} points={`${x-46},${y} ${x},${y-23} ${x+46},${y} ${x},${y+23}`}
 fill={onPath?'#ffcb6080':enabled&&near?'#fff8bf33':'transparent'} stroke={enabled&&(near||onPath)?'#fff5ae':'transparent'}
 role="button" aria-disabled={!enabled} tabIndex={enabled&&near?0:-1} aria-label={label+' '+(at.x-2)+','+(at.y-2)}/>;
});

// A normal walking step changes camera/hero and a handful of occlusion flags,
// not the identity, atlas frame or coordinates of surrounding scenery. Keep those
// stable subtrees out of React's per-step reconciliation.
const TrailTerrainProp=React.memo(function TrailTerrainProp({x,y,decor,opacity}:{
 x:number;y:number;decor:ReturnType<typeof trailScenery>;opacity:number;
}){
 const {id,file,frame,size,anchorX,anchorY}=decor;
 return <g data-trail-actor-depth={y} data-trail-actor="terrain" style={{transform:'translate('+x+'px,'+y+'px)',transition:'none'}}>
  <svg data-trail-scenery={id} x={-size*anchorX} y={-size*anchorY} width={size} height={size} overflow="hidden" pointerEvents="none" opacity={opacity} viewBox={`${frame%2} ${Math.floor(frame/2)} 1 1`}>
   <image opacity={1} width={2} height={2} href={assetUrl('sprites/frontier-quarter/codex/webp/'+file+'.webp')}/>
  </svg>
 </g>;
});

// A field UI visit is intentionally transient, not a new save field. Opening
// Gear or Journal pauses the route but keeps the last physically reached tile.
export type TrailSession={address:string;event:boolean;cell:number;facing:QuarterHeroFacing;scale:number;target:number|null};
function Trail({state:s,send,t,leave,event,cross,resume,remember,lesson}:PanelProps & {leave:()=>void;event:boolean;cross:(dir:number)=>void;lesson?:()=>void;resume?:TrailSession|null;remember?:(session:TrailSession)=>void}){
 const biome=townAt(s.location).biome,field=React.useMemo(()=>landscape(biome,s.location.x,s.location.y),[biome,s.location.x,s.location.y]);
 const travelingFriend=s.companionTrip&&s.followers.includes(s.companionTrip.id)?s.friends[s.companionTrip.id]:undefined;
 const address=addressKey(s.location),savedTrip=outpostVisitHere(s)?.cell??freightHere(s)?.cell??surfaceTripHere(s)?.cell??landmarkTrailHere(s)?.cell??ecologyTrailHere(s)?.cell??travelerTrailHere(s)?.cell??shelterTrailHere(s)?.cell??riverTrailHere(s)?.cell;
 const resumed=React.useMemo(()=>{
  if(resume?.address!==address||resume.event!==event||!field.available(resume.cell))return undefined;
  const hazard=dailySurface(s),watch=wildlifeSite(s);
  if(hazard&&surfaceEncounterMembers(hazard).some(foe=>foe.cell===resume.cell)||watch?.stage==='watch'&&watch.creature===resume.cell)return undefined;
  return resume;
 },[resume,address,event,field,dayAt(s.time)]);
 const [cell,move]=useState(()=>savedTrip??resumed?.cell??(event?2:12));
 const outpost=outpostStatus(s);
 const localStory=regionalStory(s),storyEvidence=!!localStory&&storyLocal(s,localStory)&&localStory.choice===undefined;
 const [prior,report]=useState<Goods|null>(null);
 const [trailDetails,showTrailDetails]=useState(false);
 const loot=prior?GOOD_IDS.flatMap(id=>{
   const amount=s.goods[id]-prior[id];
   return amount>0?[t(GOODS[id].name)+' +'+amount]:[];
 }).join(' · '):'';
 const ready=(s.lastGather?.time??s.time)+4;
 const timeLabel=(time:number)=>t(['第'+dayAt(time)+'日','Day '+dayAt(time),dayAt(time)+'にちめ'])+' '+hourAt(time)+':00';
 const ground=biome==='alpine'?6:biome==='coast'?1:biome==='ember'?3:biome==='grove'?7:0;
 const riverGeometry=React.useMemo(()=>riverSite(s.location,field),[field]);
 const river=React.useMemo(()=>riverOptions(s,riverGeometry),[s,riverGeometry]);
 const riverBank=river&&(cell===river.a||cell===river.b);
 const [scale,zoom]=useState(()=>resumed?.scale??1);
 const pinch=useFieldPinch(zoom);
 const point=fieldPoint;
 const width=[480,740,1210,2400][scale],height=width*.61;
 const {mapRef,offset}=useTrailSafeCamera(width,height,scale===3);
 const focus=scale===3?point(12):offset?{x:point(cell).x-offset.x,y:point(cell).y-offset.y}:fieldCamera(cell,width,height);
 const inView=(i:number)=>Math.abs(point(i).x-focus.x)<width/2+90&&Math.abs(point(i).y-focus.y)<height/2+115;
 const cells=scale===3?field.cells:field.cells.filter(inView);
 const {trees,pond}=field;
 const scenery=React.useMemo(()=>new Map(trees.map(i=>[i,trailScenery(biome,s.location.x,s.location.y,i)])),[trees,biome,s.location.x,s.location.y]);
 const scenicRoad=React.useMemo(()=>field.paths+' '+footpath(shorePath(biome,s.location.x,s.location.y)),[field,biome,s.location.x,s.location.y]);
 const hunt=React.useMemo(()=>dailySurface(s),[field,dayAt(s.time),s.surfaceClears?.[addressKey(s.location)]]);
 const huntMembers=React.useMemo(()=>hunt?surfaceEncounterMembers(hunt):[],[hunt]);
 const wildlife=React.useMemo(()=>wildlifeSite(s),[s]);
 const wildlifeLast=wildlifeRecord(s);
 const huntTiles=React.useMemo(()=>new Set([...huntMembers.map(member=>member.cell),...(wildlife?.stage==='watch'?[wildlife.creature]:[])]),[huntMembers,wildlife]);

 // Large props may visually cover a nearby creature even though their hit
 // cells differ. Fade only the overlapping prop's art; its marker stays solid.
 const propOpacity=(tile:number,x:number,y:number,w:number,h:number)=>{
   const origin=point(tile),left=origin.x+x,top=origin.y+y;
   return huntMembers.some(member=>{const at=point(member.cell),p=quarterSvgPlacement(creatureProfile(creatureArt(FOES[member.template]))),ax=at.x+p.x,ay=at.y+p.y;
     const overlap=Math.max(0,Math.min(left+w,ax+p.size)-Math.max(left,ax))*Math.max(0,Math.min(top+h,ay+p.size)-Math.max(top,ay));
     return overlap>p.size*p.size*.3;
   })?.48:1;
 };

 const around=neighbors(cell),adjacent=(i:number)=>around.includes(i);
 const [kitchen,visit]=useState(false);
 const [plaza,go]=useState(false);
 const [showLandmark,setShowLandmark]=useState(Boolean(landmarkTrailHere(s)));
 const [showEcology,setShowEcology]=useState(Boolean(ecologyTrailHere(s)));
 const [showTraveler,setShowTraveler]=useState(Boolean(travelerTrailHere(s)));
 const [showShelter,setShowShelter]=useState(Boolean(shelterTrailHere(s)));
 const [shelterDirection,setShelterDirection]=useState(0);
 const shelterLast=shelterRecord(s),shelterReturn=shelterTrailHere(s);
 const freshShelter=React.useMemo(()=>dailyShelter(s),[field,dayAt(s.time),shelterLast?.through]);
 const shelterDone=shelterReturn&&shelterLast&&shelterLast.cell===shelterReturn.cell&&shelterLast.through>=dayAt(s.time)?shelterLast:undefined;
 const priorTile=ecologyTrailHere(s)?.cell??travelerTrailHere(s)?.cell;
 const shelter=shelterDone||priorTile===freshShelter?.cell?null:freshShelter;
 const shelterSpot=shelterDone?{...shelterDone,site:SHELTERS[biome]}:shelter;
 const shelterOptions=shelterPlan(s);
 const cacheLast=cacheRecord(s),cache=React.useMemo(()=>dailyCache(s),[field,dayAt(s.time),cacheLast]);
 const [showCache,setShowCache]=useState(false);
 const freightLast=freightRecord(s),freight=freightHere(s),freightSpec=FREIGHT_REGIONS[biome];
 const freightStart=React.useMemo(()=>freightOffer(s),[field,dayAt(s.time),freightLast,s.fieldwork.ecology,s.fieldwork.travelers,s.fieldwork.shelters,cacheLast,s.fieldwork.routeSurveys,s.fieldwork.rarePatches,s.surfaceClears,s.followers,s.surfaceTrip,s.ecologyTrail,s.travelerTrail,s.shelterTrail]);
 const freightTarget=freight?.destination??freightStart?.start;
 const [showFreight,setShowFreight]=useState(false);
 const openFreight=()=>{if(freightTarget===undefined)return;if(cell!==freightTarget||route.length){walkTo(freightTarget);return;}setShowRare(false);setShowRouteSurvey(false);setShowLandmark(false);setShowEcology(false);setShowTraveler(false);setShowShelter(false);setShowCache(false);setShowFreight(true);};

 const rareLast=rareRecord(s),rarePatch=RARE_PATCHES[biome];
 const rare=React.useMemo(()=>rareSite(s),[field,dayAt(s.time),rareLast,s.frontier.rules.weather,s.fieldwork.ecology,s.fieldwork.travelers,s.fieldwork.shelters,cacheLast,s.fieldwork.routeSurveys,s.followers,s.surfaceClears,s.ecologyTrail,s.travelerTrail,s.shelterTrail,s.surfaceTrip]);
 const nextRare=nextRareWindow(s);
 const subregion=React.useMemo(()=>subregionSite(s,field),[field,s]);
 const weatherSites=React.useMemo(()=>weatherStudySites(s,field),[field,s]);
 const weatherHere=weatherSites.find(v=>v.cell===cell);
 const weatherLast=weatherRecord(s);

 const [showRare,setShowRare]=useState(false);
 const openRare=()=>{if(!rare)return;if(cell!==rare.cell||route.length){walkTo(rare.cell);return;}setShowFreight(false);setShowRouteSurvey(false);setShowLandmark(false);setShowEcology(false);setShowTraveler(false);setShowShelter(false);setShowCache(false);setShowRare(true);};

 const surveyLast=routeRecord(s);
 const survey=React.useMemo(()=>routeSurvey(s),[field,dayAt(s.time),surveyLast,cacheLast,s.fieldwork.ecology,s.fieldwork.travelers,s.fieldwork.shelters,s.followers,s.surfaceClears]);
 const [showRouteSurvey,setShowRouteSurvey]=useState(false);
 const openRouteSurvey=()=>{if(!survey)return;if(cell!==survey.cell||route.length){walkTo(survey.cell);return;}setShowFreight(false);setShowRare(false);setShowLandmark(false);setShowEcology(false);setShowTraveler(false);setShowShelter(false);setShowCache(false);setShowRouteSurvey(true);};

 const openCache=()=>{if(!cache)return;if(cell!==cache.cell||route.length){walkTo(cache.cell);return;}setShowFreight(false);setShowRare(false);setShowRouteSurvey(false);setShowLandmark(false);setShowEcology(false);setShowTraveler(false);setShowShelter(false);setShowCache(true);};

 const openShelter=()=>{if(!shelterSpot)return;if(cell!==shelterSpot.cell||route.length){walkTo(shelterSpot.cell);return;}setShowFreight(false);setShowRare(false);setShowRouteSurvey(false);setShowLandmark(false);setShowEcology(false);setShowTraveler(false);setShowShelter(true);};

 const travelerLast=travelerRecord(s),travelerReturn=travelerTrailHere(s);
 const freshTraveler=React.useMemo(()=>dailyTraveler(s),[field,dayAt(s.time),travelerLast?.through,s.followers]);
 const travelerDone=travelerReturn&&travelerLast&&travelerLast.cell===travelerReturn.cell&&travelerLast.through>=dayAt(s.time)?travelerLast:undefined;
 // A completed ecology marker from yesterday may remain on the saved return tile.
 // Do not draw today's visitor over it; walking away clears the old visual.
 const priorEcology=ecologyTrailHere(s);
 const traveler=travelerDone||priorEcology?.cell===freshTraveler?.cell?null:freshTraveler;
 const travelerSpot=travelerDone?{...travelerDone,tale:TRAVELER_TALES[biome][travelerDone.variant],resident:residentsAt(travelerDone.origin).find(r=>r.role===travelerDone.role)!}:traveler;
 const openTraveler=()=>{if(!travelerSpot)return;if(cell!==travelerSpot.cell||route.length){walkTo(travelerSpot.cell);return;}setShowFreight(false);setShowRare(false);setShowRouteSurvey(false);setShowLandmark(false);setShowEcology(false);setShowShelter(false);setShowTraveler(true);};

 const ecologyLast=ecologyRecord(s);
 const freshEcology=React.useMemo(()=>dailyEcology(s),[field,dayAt(s.time),ecologyLast?.through,s.frontier.skills]);
 const ecologyReturn=ecologyTrailHere(s);
 const ecologyDone=ecologyReturn&&ecologyLast&&ecologyLast.cell===ecologyReturn.cell?ecologyLast:undefined;
 const ecology=ecologyDone?null:freshEcology;
 const habitat=habitatView(s);
 const ecologySpot=ecologyDone?{...ecologyDone,resource:ECOLOGY[biome][ecologyDone.variant]}:ecology;
 const openEcology=()=>{if(!ecologySpot)return;if(cell!==ecologySpot.cell||route.length){walkTo(ecologySpot.cell);return;}setShowFreight(false);setShowRare(false);setShowRouteSurvey(false);setShowLandmark(false);setShowTraveler(false);setShowShelter(false);setShowEcology(true);};

 const [walkSheet,setWalkSheet]=useState(false);
 const [route,plan]=useState<number[]>([]);
 const [guideTarget,setGuideTarget]=useState<number|null>(()=>resumed?.target??null);
 const [face,turn]=useState<QuarterHeroFacing>(()=>resumed?.facing??1);
 React.useLayoutEffect(()=>{remember?.({address,event,cell,facing:face,scale,target:guideTarget});},[address,event,cell,face,scale,guideTarget,remember]);
 const stride=route.length%4;
 const walkTo=(i:number,guided=false)=>{
  setGuideTarget(i);
  report(null);
  const steps=surfaceTrailPath(field,cell,i,huntTiles);
  if(steps.length&&outpostVisitHere(s))send({type:'road-outpost',operation:'leave',revision:s.revision});
  if(steps.length&&surfaceTripHere(s))send({type:'leave-surface'});
  if(steps.length&&landmarkTrailHere(s))send({type:'leave-landmark'});
  if(steps.length&&ecologyTrailHere(s))send({type:'leave-ecology'});
  if(steps.length&&travelerTrailHere(s))send({type:'leave-traveler'});
  if(steps.length&&shelterTrailHere(s))send({type:'leave-shelter'});
  if(steps.length&&riverTrailHere(s))send({type:'leave-river'});
  if(steps.length){showTrailDetails(false);setShowLandmark(false);setShowEcology(false);setShowTraveler(false);setShowShelter(false);setShowCache(false);setShowRouteSurvey(false);setShowRare(false);setShowFreight(false)}
  if(!guided&&!freight&&window.matchMedia('(prefers-reduced-motion: reduce)').matches&&steps.length){
   const d=neighbors(steps.at(-2)??cell).indexOf(i);if(d>=0)turn(quarterHeroFacing(d));move(i);plan([]);
  }else plan(previous=>previous.length===1&&previous[0]===i?previous:steps);
 };
 React.useEffect(()=>{
  if(plaza||kitchen){if(route.length)plan([]);return}
  if(!route.length)return;
  if(huntTiles.has(route[0])){plan(surfaceTrailPath(field,cell,route.at(-1)!,huntTiles));return}
  const direction=neighbors(cell).indexOf(route[0]);if(direction>=0)turn(quarterHeroFacing(direction));
  const timer=window.setTimeout(()=>{
   if(freight&&!send({type:'trail-freight-step',from:cell,cell:route[0]})){plan([]);return;}
   move(route[0]);plan(route.slice(1));
  },window.matchMedia('(prefers-reduced-motion: reduce)').matches?(freight?12:70):110);
  return ()=>window.clearTimeout(timer);
 },[cell,route,plaza,kitchen,hunt,freight]);
 const canTrailStep=(d:number)=>around[d]>=0&&field.available(around[d])&&!huntTiles.has(around[d]);
 const trailStep=(d:number)=>{if(canTrailStep(d))walkTo(around[d],true);};
 React.useEffect(()=>{
  const stop=(e:KeyboardEvent)=>{if(e.key==='Escape'){setShowLandmark(false);setShowEcology(false);setShowTraveler(false);setShowShelter(false);setShowCache(false);setShowRouteSurvey(false);setShowRare(false);setShowFreight(false);showTrailDetails(false);plan([])}};
  window.addEventListener('keydown',stop);
  return ()=>window.removeEventListener('keydown',stop);
 },[]);
 const actionPane=React.useRef<HTMLDivElement>(null),detailsToggle=React.useRef<HTMLButtonElement>(null),restoreToggleFocus=React.useRef(false);
 // The entry and Close live in different rows. Keep keyboard activation on
 // the corresponding control, without scrolling the newly opened sheet.
 React.useLayoutEffect(()=>{if(restoreToggleFocus.current){detailsToggle.current?.focus({preventScroll:true});restoreToggleFocus.current=false;}},[trailDetails]);
 React.useEffect(()=>{
  const pane=actionPane.current;
  if(!pane||plaza||kitchen||route.length)return;
  if(!trailDetails){
    if(showLandmark||showEcology||showTraveler||showFreight||showRare||showRouteSurvey||showCache||showShelter){showTrailDetails(true);return;}
    pane.scrollTop=0;
    return;
  }
  // In the expanded sheet, opening a context panel or reaching a marked destination must expose
  // its action, without scrolling the map/route/step controls out of view.
  const detail=pane.querySelector<HTMLElement>('[data-landmark-panel],[data-ecology-panel],[data-traveler-panel],[data-freight-panel],[data-subregion-panel],[data-rare-panel],[data-route-survey-panel],[data-cache-panel],[data-shelter-panel],[data-river-panel],[data-weather-study-panel],[data-wildlife-panel]');
  const marker=guideTarget===cell?pane.querySelector<HTMLElement>(['outpost-route','surface-hunt','landmark-route','ecology-route','traveler-route','shelter-route','cache-route','freight-route','rare-route','route-survey'].map(name=>'[data-'+name+'="'+cell+'"]').join(','))??(cell===worldCell(2,-10)||cell===worldCell(14,2)||cell===worldCell(2,14)||cell===worldCell(-10,2)?pane.querySelector<HTMLElement>('[data-exit-road]'):null):null;
  const target=detail??marker;
  const body=pane.querySelector<HTMLElement>('.sa-trail-sheet-body');
  // The fixed Close header is outside the scrolling viewport. A context
  // panel is aligned to that viewport, never underneath another command.
  if(target&&body)body.scrollTop+=target.getBoundingClientRect().top-body.getBoundingClientRect().top-4;
 },[cell,guideTarget,route.length,showLandmark,showEcology,showTraveler,showFreight,showRare,showRouteSurvey,showCache,showShelter,plaza,kitchen,trailDetails]);
 if(outpostVisitHere(s)?.room!==undefined)return <RoadsideOutpostRoom s={s} t={t} send={send}/>;
 if(plaza)return <Plaza state={s} send={send} t={t} lesson={lesson} leave={()=>go(false)}/>;
 const meal=s.journey.meal;
 const openKitchen=()=>{report(null);visit(true)};
 if(kitchen)return <section className="sa-panel" data-trail-kitchen="" style={{overflow:'auto',maxHeight:'100%'}}>
 <div className="sa-section-row"><h2>{t(['町の台所','Town kitchen','まちの だいどころ'])}</h2>
 <button type="button" data-back-trail="" onClick={()=>visit(false)}>{t(['探索に戻る','Back to trail','たんけんに もどる'])}</button></div>
 <p>{GOOD_IDS.filter(id=>MEAL_IDS.some(m=>id in mealRecipe(m).cost)).map(id=>t(GOODS[id].name)+' ×'+s.goods[id]).join(' · ')}</p>
 <RegionalKitchen state={s} send={send} t={t}/>
 </section>;
 const activity=pond.some(adjacent)?'fish':trees.some(adjacent)?'forage':'gather';
 const task=ACTIVITIES[activity];
 const localGood=BIOMES[biome].local;
 const exits=neighbors(cell).map((n,i)=>n<0||cell===[2,14,22,10][i]);
 const landmark=landmarkHere(s);
 const site={name:t(landmark.name),tile:landmarkCell(s)};
 const record=s.fieldwork.landmarks?.[biome];
 const landmarkAction=(operation:'observe'|'answer'|'guild'|'supplies',answer?:number)=>send({type:'landmark',cell,event,operation,answer});
 const openLandmark=()=>{if(cell!==site.tile||route.length){walkTo(site.tile);return;}setShowFreight(false);setShowRare(false);setShowEcology(false);setShowTraveler(false);setShowShelter(false);setShowRouteSurvey(false);setShowLandmark(true);};
 const order=supplyOrder(s);
 const postFrame={academy:-1,grove:0,coast:1,alpine:2,ember:3,sky:-1}[biome];
 const postFile=postFrame>=0?'cx-000005':biome==='sky'?'cx-000006':'cx-000004';
 const pathCells=new Set(route);
 const moveLabel=t(['移動','Move','いどう']);
 const activateStep=(e:React.MouseEvent<SVGGElement>|React.KeyboardEvent<SVGGElement>)=>{
   if('key' in e&&e.key!=='Enter'&&e.key!==' ')return;
   const tile=e.target as SVGElement;
   const id=tile.getAttribute('data-step');
   if(id===null)return;
   if('key' in e)e.preventDefault();
   if(tile.getAttribute('aria-disabled')==='true')return;
   walkTo(Number(id));
 };
 const openOutpost=()=>{if(outpost.site===undefined)return;if(cell!==outpost.site||route.length){walkTo(outpost.site,true);return;}if(outpost.open&&!freight&&send({type:'road-outpost',operation:'enter',revision:s.revision,cell,event})){showTrailDetails(false);plan([])}else showTrailDetails(true)};
 const destinations=[{cell:12,name:t(['町の入口','Town gate','まちの いりぐち'])},{cell:site.tile,name:site.name},
  ...[worldCell(2,-10),worldCell(14,2),worldCell(2,14),worldCell(-10,2)].map((cell,i)=>({cell,name:t(DIRECTIONS[i])+' · '+t(townAt(atOffset(s.location,i)).name)})),
  ...(river?[{cell:river.a,name:t(RIVER_NAMES[biome])+' · A'},{cell:river.b,name:t(RIVER_NAMES[biome])+' · B'}]:[]),
  ...(outpost.site!==undefined?[{cell:outpost.site,name:t(outpost.spec.title)}]:[]),
  ...weatherSites.map(v=>({cell:v.cell,name:t(WEATHER_STUDY_NAMES[v.method])})),
  ...(wildlife?[{cell:wildlife.cell,name:t(WILDLIFE_NAME)}]:[]),
  ...[hunt&&{cell:hunt.cell,name:t(['魔物の場所','Creature clearing','まものの ばしょ'])},ecologySpot&&{cell:ecologySpot.cell,name:t(ecologySpot.resource.name)},travelerSpot&&{cell:travelerSpot.cell,name:t(travelerSpot.tale.title)},shelterSpot&&{cell:shelterSpot.cell,name:t(shelterSpot.site.title)},cache&&{cell:cache.cell,name:t(cache.site.title)},freightTarget!==undefined&&{cell:freightTarget,name:t(freightSpec.title)},rare&&{cell:rare.cell,name:t(rarePatch.title)},subregion&&{cell:subregion.cell,name:t(subregion.spec.name)},survey&&{cell:survey.cell,name:t(ROUTE_SURVEYS[biome])}].flatMap(value=>value?[value]:[])].filter((value,i,all)=>all.findIndex(d=>d.cell===value.cell)===i);
 const guidePreview=guideTarget===null||route.length?[]:surfaceTrailPath(field,cell,guideTarget,huntTiles);
 const distanceToSite=route.at(-1)===site.tile?route.length:surfaceTrailPath(field,cell,site.tile,huntTiles).length;
 const confront=()=>{if(hunt){if(cell===hunt.cell&&!route.length)send({type:'surface-encounter',cell,event});else walkTo(hunt.cell)}};
 const collect=(kind:'gather'|'forage'|'fish'|'survey',separate=false)=>{
   if(route.length||!canActivity(s,kind))return;
   const snapshot={...s.goods};
   if(send({type:'life',activity:kind,...(separate?{separate:true as const,revision:s.revision}:{})}))report(snapshot);
 };
 return <section className="sa-panel sa-trail-workspace" data-trail-workspace="">
 <div className="sa-section-row sa-trail-heading"><h2>{t(townAt(s.location).name)} · {event?t(['旅の途中で水辺を発見','A pool along the road','みずべを はっけん']):t(['町はずれ','Town outskirts','まちはずれ'])}</h2>
 <button type="button" data-leave-trail="" onClick={leave}>{t(['地図へ戻る','Back to map','ちずへ もどる'])}</button></div>
 <div className="sa-trail-stage"> <div className="sa-trail-tools"><button type="button" data-zoom-in="" disabled={scale===0} onClick={()=>zoom(scale-1)}>{t(['拡大','Zoom in','かくだい'])}</button>
 <button type="button" data-zoom-out="" disabled={scale===3} onClick={()=>zoom(scale+1)}>{t(['縮小','Zoom out','しゅくしょう'])}</button>
 <button type="button" data-overview="" onClick={()=>zoom(scale===3?1:3)}>{scale===3?t(['現在地','Locate','いまの ばしょ']):t(['全景','Overview','ぜんけい'])}</button>
 <button type="button" data-center-trail="" disabled={cell===12&&!route.length} onClick={()=>walkTo(12)}>{t(['町の入口へ','Town gate','まちの いりぐち'])}</button>
 </div>
 <svg {...pinch} ref={mapRef} data-trail={cell} data-scale={scale} viewBox={[focus.x-width/2,focus.y-height/2,width,height].join(' ')} onWheel={e=>{if(e.ctrlKey)return;zoom(v=>Math.max(0,Math.min(3,v+Math.sign(e.deltaY))))}} className="sa-trail-map">
 <defs>
 {[ground,2,4].map(id=><pattern key={id} id={'trail-'+id} patternUnits="userSpaceOnUse" width="480" height="240">
 {[0,1,2,3].map(k=><g key={k} transform={`translate(${k%2?480:0} ${k>1?240:0}) scale(${k%2?-1:1} ${k>1?-1:1})`}>
 <svg x={-.85} y={-.65} width="241.7" height="121.3" preserveAspectRatio="none" overflow="hidden" viewBox={`${id%2*627+5} ${Math.floor(id%4/2)*627+5} 617 617`}>
 <image href={assetUrl('sprites/frontier-quarter/codex/webp/'+(id>=4?'joins.webp':'codex/cx-000001.webp'))} width={1254} height={1254}/>
 </svg></g>)}</pattern>)}
 <clipPath id="trail-land"><path d="M240 -381L1390 194 240 769 -910 194Z"/></clipPath>
 </defs>
 {order.unlocked&&inView(site.tile)&&<QuarterMaterialDefs prefix="trail-facility-quarter"/>}
 <TrailLandscape field={field} biome={biome} ground={ground} subregionOpen={subregion?.open} road={scenicRoad}/>
 {river&&<g data-river-crossing={biome} data-river-status={river.options[0].open?'ford':'high'} pointerEvents="none">
  <path d={[river.a,...river.water,river.b].map((i,k)=>{const p=point(i);return (k?'L':'M')+p.x+' '+p.y}).join(' ')} stroke="#2c3440" strokeWidth={18} fill="none" strokeDasharray="5 12" opacity={.75}/>
  {river.water.map((i,k)=>{const p=point(i);return <g key={i} transform={'translate('+p.x+' '+p.y+')'}><ellipse rx={28} ry={12} fill="#b4e6e3" opacity={.42}/><path d="M-18 2L-13 -8L6 -11L18 -3L16 5L-7 10Z" fill={river.options[0].open?'#cbba98':'#809a9f'} stroke="#543e36" strokeWidth={2}/><path d="M-24 10q10 -7 20 0m13 -15q8 -6 16 0" stroke="#deffff" strokeWidth={2.2} fill="none" opacity={river.options[0].open?.45:.9}/>{!river.options[0].open&&<path d="M-25 -5q9 -5 18 0t22 0" fill="none" stroke="#b6f2ff" strokeWidth={3}/>}</g>})}
  {([river.a,river.b]).map((i,k)=>{const p=point(i);return <g key={i} transform={'translate('+p.x+' '+p.y+')'}><ellipse rx={34} ry={15} fill="#d3c69b44" stroke="#f9d48b" strokeWidth={2.4} strokeDasharray="6 3"/><path d="M-24 -5V-40M24 5V-30M-24 -34L24 -24" stroke="#aa8554" strokeWidth={4.5} strokeLinecap="round"/><text x="0" y="-43" fontSize={15} textAnchor="middle" fill="#fff0bc" stroke="#203039" strokeWidth={3} paintOrder="stroke">{k?'B':'A'}</text></g>})}
 </g>}
 <g onClick={activateStep} onKeyDown={activateStep}>
  {cells.map(i=><TrailStep key={i} i={i} enabled={(cell!==i||route.length>0)&&field.available(i)&&!huntTiles.has(i)}
    near={adjacent(i)} onPath={pathCells.has(i)} label={moveLabel}/>)}
 </g>
 <TrailRouteLine cell={cell} steps={route.length?route:guidePreview} destination={route.at(-1)??guideTarget} walking={!!route.length} overview={scale===3}/>
 {[
  ...huntMembers.map((member,index)=>({kind:'foe' as const,cell:member.cell,member,index})),
  ...trees.map(i=>({kind:'terrain' as const,cell:i})),{kind:'hero' as const,cell}
 ].filter(entry=>entry.kind==='hero'||inView(entry.cell)).sort((a,b)=>point(a.cell).y-point(b.cell).y||point(a.cell).x-point(b.cell).x).map(entry=>{
 if(entry.kind==='foe'){
  const {member,index}=entry,template=FOES[member.template],profile=creatureProfile(creatureArt(template));
  const placement=quarterSvgPlacement(profile);
  return <g key={'foe-'+member.cell} data-surface-creature={member.template} data-surface-member={index} data-surface-tile={member.cell} data-trail-actor-depth={point(member.cell).y} data-trail-actor="foe" role="button" tabIndex={0}
   aria-label={t(template.name)+' · '+(index+1)+'/'+huntMembers.length}
   transform={'translate('+point(member.cell).x+' '+point(member.cell).y+')'} style={{cursor:'pointer'}}
   onClick={confront} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();confront()}}}>
   <ellipse rx={Math.max(18,placement.size*.29)} ry={8} fill="#091b17" opacity={.38} pointerEvents="none"/>
   <ellipse rx={25} ry={11} fill="#a74c4020" stroke="#e6ab7e" strokeWidth={1.6}/>
   <rect x={placement.x} y={placement.y} width={placement.size} height={placement.size} fill="transparent" pointerEvents="all"/>
   <QuarterCreatureSvg template={template}/>
  </g>;
 }
 const i=entry.cell,{x,y}=point(i);
 if(entry.kind==='terrain'){
   const decor=scenery.get(i)!;
   const opacity=y>point(cell).y&&y-point(cell).y<115&&Math.abs(x-point(cell).x)<56?0.16:huntMembers.some(m=>y>point(m.cell).y&&y-point(m.cell).y<86&&Math.abs(x-point(m.cell).x)<45)?0.45:1;
   return <TrailTerrainProp key={i} x={x} y={y} decor={decor} opacity={opacity}/>;
 }
 const size=82,dir=face;
 const heroAnchor=biome==='alpine'?.861:biome==='sky'?.797:biome==='coast'||biome==='ember'?.781:biome==='grove'&&(i===19||i>=25&&i%5===0)?.734:null;
 return <g key="player" data-trail-actor-depth={y} data-trail-actor="hero" data-trail-hero-face={face} style={{transform:'translate('+x+'px,'+y+'px)',transition:!window.matchMedia('(prefers-reduced-motion: reduce)').matches?'transform 110ms linear':'none'}}>
 {travelingFriend&&<g data-companion-trail-actor={travelingFriend.resident.id} transform="translate(27 4)" pointerEvents="none"><title>{t(travelingFriend.resident.name)}</title><ellipse rx={13} ry={5} fill="#102821a8"/><QuarterResidentSvg role={travelingFriend.resident.role} residentId={travelingFriend.resident.id} direction={face} carrier={58}/></g>}
 <svg x={-size/2} y={heroAnchor?-size*heroAnchor:-size+11} width={size} height={size} overflow="hidden" pointerEvents="none" opacity={1}
 viewBox={`${dir%2} ${Math.floor(dir/2)} 1 1`}>
 <image data-field-walk="" opacity={walkSheet&&route.length?1:0} onLoad={()=>setWalkSheet(true)} onError={()=>setWalkSheet(false)}
   x={dir%2-stride} y={Math.floor(dir/2)-dir} width={4} height={4}
   href={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'_walk.webp')}/>
 <image opacity={walkSheet&&route.length?0:1} width={2} height={2} href={assetUrl('sprites/frontier-quarter/'+s.character.portrait+'.webp')}/>
 </svg></g>})}
 {ecologySpot&&inView(ecologySpot.cell)&&<g data-ecology-marker={biome} data-ecology-tile={ecologySpot.cell} role="button" tabIndex={0}
    aria-label={t(ecologySpot.resource.name)} transform={'translate('+point(ecologySpot.cell).x+' '+point(ecologySpot.cell).y+')'} style={{cursor:'pointer'}}
    onClick={openEcology} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openEcology()}}}>
    {habitat.record&&habitat.local&&habitat.phase!=='complete'&&<ellipse data-habitat-map={habitat.phase} rx={38} ry={18} fill="none" stroke={habitat.phase==='ready'?'#dafaac':'#8bb4d1'} strokeWidth={3} strokeDasharray={habitat.phase==='ready'?undefined:'4 4'}/>}
    <ellipse rx={31} ry={14} fill={ecology?'#eacb72':'#8db5ad'} fillOpacity={.12} stroke={ecology?'#eacb72':'#8db5ad'} strokeWidth={2}/>
    <svg x={cell===ecologySpot.cell?-ecologySpot.resource.size*.8:-ecologySpot.resource.size/2} y={-ecologySpot.resource.size*ecologySpot.resource.anchor} width={ecologySpot.resource.size} height={ecologySpot.resource.size} viewBox="0 0 1 1" overflow="hidden">
      <image width={2} height={2} href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/wt-'+String(ecologySpot.resource.file).padStart(6,'0')+'.webp')} />
    </svg><path d="M0 -78L8 -70L0 -62L-8 -70Z" fill={ecology?'#c28b40':'#578f83'} stroke="#f6e5ab" strokeWidth={1.5}/>
 </g>}
 {travelerSpot&&inView(travelerSpot.cell)&&<g data-traveler-marker={travelerSpot.resident.id} data-traveler-tile={travelerSpot.cell} role="button" tabIndex={0}
   aria-label={t(travelerSpot.resident.name)+' · '+t(travelerSpot.tale.title)} transform={'translate('+point(travelerSpot.cell).x+' '+point(travelerSpot.cell).y+')'} style={{cursor:'pointer'}}
   onClick={openTraveler} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openTraveler()}}}>
   <ellipse rx={37} ry={16} fill="#3b8192" fillOpacity={.18} stroke="#a4e3e9" strokeWidth={2}/>
   <svg x={cell===travelerSpot.cell?-travelerSpot.tale.size*.9:-travelerSpot.tale.size/2} y={-travelerSpot.tale.size*travelerSpot.tale.anchor} width={travelerSpot.tale.size} height={travelerSpot.tale.size} viewBox="0 0 1 1" overflow="hidden">
     <image href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/wt-'+String(travelerSpot.tale.prop).padStart(6,'0')+'.webp')} width={2} height={2}/>
   </svg>
   {RESIDENT_FULL_BODY[travelerSpot.resident.role]?<g transform="translate(32 0)"><ellipse rx={16} ry={7} fill="#122c3044"/><QuarterResidentSvg role={travelerSpot.resident.role} residentId={travelerSpot.resident.id} direction={0}/><path d="M-5 -86L0 -91L5 -86L0 -81Z" fill="#a4e3e9" stroke="#1b4c45"/></g>:<>
   <defs><clipPath id="trail-visitor-face"><circle cx={26} cy={-62} r={25}/></clipPath></defs>
   <g clipPath="url(#trail-visitor-face)">
    <svg data-traveler-role={travelerSpot.resident.art} x={0} y={-88} width={52} height={52} viewBox={`${travelerSpot.resident.art%3} ${Math.floor(travelerSpot.resident.art/3)} 1 1`} overflow="hidden">
     <image data-traveler-portrait="" href={atlasUrl('residents')} width={3} height={2} preserveAspectRatio="none"/>
    </svg>
   </g>
   <circle cx={26} cy={-62} r={25} fill="none" stroke="#a4e3e9" strokeWidth={2.5}/>
   <path d="M20 -39L26 -29L32 -39Z" fill="#a4e3e9"/>
 </>}
 </g>}
 {freightTarget!==undefined&&inView(freightTarget)&&<g data-freight-marker={freight?'receiver':'depot'} role="button" tabIndex={0} aria-label={t(freight?freightSpec.receiver:freightSpec.depot)} transform={'translate('+point(freightTarget).x+' '+point(freightTarget).y+')'} style={{cursor:'pointer'}} onClick={openFreight} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openFreight()}}}>
  <ellipse rx={36} ry={15} fill="#b2d5d233" stroke="#b2d5d2" strokeWidth={2} strokeDasharray="5 3"/>
  <svg x={cell===freightTarget?-82:-45} y={-68} width={90} height={90} viewBox="0 0 1 1" overflow="hidden"><image href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/wt-'+String(freight?freightSpec.receiverArt:freightSpec.art).padStart(6,'0')+'.webp')} width={2} height={2}/></svg>
  <rect x={-11} y={-89} width={22} height={22} rx={5} fill="#254b50" stroke="#b2d5d2" strokeWidth={2}/>
  <path d="M-6 -82H6V-73H-6Z M-6 -78H6 M0 -82V-73" fill="none" stroke="#e6f8f5" strokeWidth={1.5}/>
 </g>}
 {freight&&inView(cell)&&<g pointerEvents="none" transform={'translate('+(point(cell).x+26)+' '+(point(cell).y-42)+')'}><rect x={-9} y={-9} width={19} height={19} rx={3} fill="#725336" stroke="#e3d5b3" strokeWidth={2}/><path d="M-9 -4H10M0 -9V10" stroke="#f2debc" strokeWidth={1.5}/></g>}
 {subregion&&inView(subregion.cell)&&<g data-subregion-marker={subregion.biome} role="button" tabIndex={0} aria-label={t(subregion.spec.name)} transform={'translate('+point(subregion.cell).x+' '+point(subregion.cell).y+')'} style={{cursor:'pointer'}} onClick={()=>walkTo(subregion.cell)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();walkTo(subregion.cell)}}}>
  <ellipse rx={33} ry={15} fill="#89d2c82c" stroke="#a1dbc9" strokeDasharray="4 3" strokeWidth={2}/>
  <svg x={cell===subregion.cell?-69:-40} y={-80*subregion.spec.anchor} width={80} height={80} viewBox={`${subregion.spec.frame%2} ${Math.floor(subregion.spec.frame/2)} 1 1`} overflow="hidden"><image href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/wt-'+String(subregion.spec.prop).padStart(6,'0')+'.webp')} width={2} height={2}/></svg>
  <path d="M0 -73L9 -65L0 -57L-9 -65Z" fill={subregion.open&&!subregion.done?'#9fe4cc':'#9caaa5'} stroke="#23464b" strokeWidth={2}/>
 </g>}
 {rare&&inView(rare.cell)&&<g data-rare-marker={biome} role="button" tabIndex={0} aria-label={t(rarePatch.title)} transform={'translate('+point(rare.cell).x+' '+point(rare.cell).y+')'} style={{cursor:'pointer'}} onClick={openRare} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openRare()}}}>
  <ellipse rx={36} ry={15} fill="#e9d69f28" stroke="#e9d69f" strokeWidth={2} strokeDasharray="3 3"/>
  <svg x={cell===rare.cell?-rarePatch.size*.95:-rarePatch.size/2} y={-rarePatch.anchor*rarePatch.size} width={rarePatch.size} height={rarePatch.size} viewBox="0 0 1 1" overflow="hidden">
    <image href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/wt-'+String(rarePatch.prop).padStart(6,'0')+'.webp')} width={2} height={2}/>
  </svg><path d="M0 -83L4 -75L12 -73L4 -69L0 -61L-4 -69L-12 -73L-4 -75Z" fill="#fff0b5" stroke="#726146" strokeWidth={1.5}/>
 </g>}
 {survey&&inView(survey.cell)&&<g data-route-survey-marker={survey.stage} role="button" tabIndex={0} aria-label={t(ROUTE_SURVEYS[biome])} transform={'translate('+point(survey.cell).x+' '+point(survey.cell).y+')'} style={{cursor:'pointer'}} onClick={openRouteSurvey} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openRouteSurvey()}}}>
  <ellipse rx={35} ry={15} fill="#78d6df33" stroke="#78d6df" strokeDasharray="5 3" strokeWidth={2}/>
  <g transform={survey.stage==='file'?'translate(26 -46)':'translate(0 -45)'}>
   <path d="M0 -2V36" stroke="#273942" strokeWidth={6}/><path d="M0 -2V36" stroke="#dccaa4" strokeWidth={3}/>
   <path d="M0 -3L22 4L0 14Z" fill="#5bced5" stroke="#173a48" strokeWidth={2}/>
   <rect x={-12} y={14} width={24} height={20} rx={3} fill="#153d49" stroke="#8fe4ed" strokeWidth={2}/>
   <path d="M-7 29L-1 21L3 26L8 19" fill="none" stroke="#e4faf5" strokeWidth={2}/>
  </g>
 </g>}
 {cache&&inView(cache.cell)&&<g data-cache-marker={cache.stage} role="button" tabIndex={0} aria-label={t(cache.site.title)}
 transform={'translate('+point(cache.cell).x+' '+point(cache.cell).y+')'} style={{cursor:'pointer'}} onClick={openCache} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openCache()}}}>
 <ellipse rx={36} ry={15} fill="#e5c17b33" stroke="#e5c17b" strokeDasharray="4 4"/>
 <svg x={-38} y={-67} width={76} height={76} viewBox="0 0 1 1" overflow="hidden">
 <image href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/wt-'+String(cache.stage==='sign'?cache.site.prop:32).padStart(6,'0')+'.webp')} width={2} height={2}/></svg>
 <text textAnchor="middle" y={-70} fill="#fff4cf" stroke="#23343b" strokeWidth={3} paintOrder="stroke" fontSize={18}>{cache.stage==='sign'?'?':'!'}</text></g>}
 {shelterSpot&&inView(shelterSpot.cell)&&<g data-shelter-marker={biome} data-shelter-tile={shelterSpot.cell} role="button" tabIndex={0}
   aria-label={t(shelterSpot.site.title)} transform={'translate('+point(shelterSpot.cell).x+' '+point(shelterSpot.cell).y+')'} style={{cursor:'pointer'}}
   onClick={openShelter} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openShelter()}}}>
   <ellipse rx={37} ry={17} fill="#e3b175" fillOpacity={.16} stroke="#f4d39d" strokeWidth={2}/>
   <svg x={-94} y={-80} width={100} height={100} viewBox="0 0 1 1" overflow="hidden" opacity={propOpacity(shelterSpot.cell,-94,-80,100,100)}>
      <image href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/wt-000009.webp')} width={2} height={2}/>
   </svg>
   {shelterSpot.site.prop!==9&&<svg x={8} y={-shelterSpot.site.size*shelterSpot.site.anchor} width={shelterSpot.site.size} height={shelterSpot.site.size} viewBox="0 0 1 1" overflow="hidden" opacity={propOpacity(shelterSpot.cell,8,-shelterSpot.site.size*shelterSpot.site.anchor,shelterSpot.site.size,shelterSpot.site.size)}>
     <image href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/wt-'+String(shelterSpot.site.prop).padStart(6,'0')+'.webp')} width={2} height={2}/>
   </svg>}
   <circle cx={0} cy={-62} r={13} fill="#614d3b" stroke="#f4d39d" strokeWidth={2}/>
   <path d="M-8 -60L0 -70L8 -60V-57H-8Z M0 -64L-3 -57H3Z" fill="none" stroke="#f4d39d" strokeWidth={1.5}/>
 </g>}
 {outpost.site!==undefined&&inView(outpost.site)&&<g transform={'translate('+point(outpost.site).x+' '+point(outpost.site).y+')'}><OutpostMarker s={s} t={t} onOpen={openOutpost} opacity={propOpacity(outpost.site,-48,-80,112,96)}/></g>}
 {inView(site.tile)&&<g data-landmark-marker={biome} role="button" tabIndex={0} aria-label={t(landmark.title)} transform={'translate('+point(site.tile).x+' '+point(site.tile).y+')'} style={{cursor:'pointer'}} onClick={openLandmark} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openLandmark()}}}>
   {companionTravelAtSite(s)&&<ellipse data-companion-travel-marker rx={42} ry={20} stroke="#a3edc9" fill="none" strokeWidth={3} strokeDasharray="4 3"/>}
   <ellipse rx={36} ry={15} fill="transparent" stroke={record?.choice?'#88b9ad':'#e8cf90'} strokeWidth={3} strokeDasharray={record?.choice?'3 3':undefined}/>
   <rect x={-12} y={-89} width={24} height={24} rx={5} fill="#263c39" stroke="#e8cf90" strokeWidth={2}/>
   <path d="M-8 -83L0 -81L8 -83V-73L0 -71L-8 -73Z M0 -81V-71" fill="none" stroke="#e8cf90" strokeWidth={1.5}/>
 </g>}
 {inView(site.tile)&&!order.unlocked&&<g pointerEvents="none" transform={'translate('+(point(site.tile).x+(cell===site.tile?-28:0))+' '+(point(site.tile).y+(cell===site.tile?4:0))+')'}>
 <svg x={-38} y={-61} width={76} height={76} viewBox="0 0 1 1" overflow="hidden">
 <image width={2} height={2} href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/wt-000056.webp')}/>
 </svg></g>}
 {inView(site.tile)&&order.unlocked&&<g transform={'translate('+(point(site.tile).x+(point(site.tile).x<240?-86:86))+' '+point(site.tile).y+')'}>
 <g transform="translate(0 4) scale(1.375)" pointerEvents="none">
   <QuarterConstructedPiece prefix="trail-facility-quarter" material="timber" shape={0}/>
 </g>
 <svg x={biome==='sky'?-73:-52} y={biome==='sky'?-58:-86} width={biome==='sky'?146:104} height={biome==='sky'?73:104}
   overflow="hidden" viewBox={postFrame<0?undefined:[postFrame%2*627,postFrame<2?-19:608,627,627].join(' ')}>
 <image data-courier={biome} width={postFrame<0?'100%':1254} height={postFrame<0?'100%':1254} role="button" tabIndex={0}
   aria-label={t(['翼の集荷所','Wingpost','つばさの しゅうかじょ'])}
   href={assetUrl('sprites/frontier-quarter/codex/webp/codex/'+postFile+'.webp')}
   onClick={()=>walkTo(site.tile)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();walkTo(site.tile)}}}/>
 </svg></g>}
 <image data-stall="" href={assetUrl('sprites/frontier-quarter/codex/webp/codex/cx-000002.webp')}
   x={22} y={52} width={104} height={104} role="button" tabIndex={0}
   aria-label={t(['屋台に入る','Enter the cookhouse','やたいに はいる'])}
   style={{cursor:'pointer'}} onClick={openKitchen}
   onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openKitchen()}}}/>
 {weatherSites.filter(v=>inView(v.cell)).map(v=><g key={'weather-'+v.cell} data-weather-study-marker={v.method} role="button" tabIndex={0} aria-label={t(WEATHER_STUDY_NAMES[v.method])} transform={'translate('+point(v.cell).x+' '+point(v.cell).y+')'} style={{cursor:'pointer'}} onClick={()=>{if(cell===v.cell)showTrailDetails(true);else walkTo(v.cell)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(cell===v.cell)showTrailDetails(true);else walkTo(v.cell)}}}>
 <ellipse rx={28} ry={12} stroke="#98dfd7" strokeWidth={2} fill="#264b4055" strokeDasharray="3 3"/>
 <rect x={-12} y={-54} width={24} height={24} rx={5} fill="#163b45" stroke="#b9eee1" strokeWidth={2}/>
 {v.method==='shelter'?<path d="M-8 -40L0 -50L8 -40M0 -50V-35" fill="none" stroke="#d6f0bd" strokeWidth={2}/>:<path d="M-8 -47H5Q10 -47 7 -43H-6M-8 -39H7" fill="none" stroke="#d6f0bd" strokeWidth={2}/>}
 </g>)}
 {wildlife&&inView(wildlife.cell)&&<g data-wildlife-marker={wildlife.stage} role="button" tabIndex={0} aria-label={t(WILDLIFE_NAME)} transform={'translate('+point(wildlife.cell).x+' '+point(wildlife.cell).y+')'} style={{cursor:'pointer'}} onClick={()=>{if(cell===wildlife.cell)showTrailDetails(true);else walkTo(wildlife.cell)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(cell===wildlife.cell)showTrailDetails(true);else walkTo(wildlife.cell)}}}>
  <ellipse rx={32} ry={14} fill="#b9e4ae22" stroke="#b9e4ae" strokeWidth={2} strokeDasharray="4 3"/>
  <rect x={-14} y={-54} width={28} height={27} rx={5} fill="#273c38" stroke="#b9e4ae" strokeWidth={2}/>
  <path d="M-7 -43l4 6m1 -12l4 6m1 -4l4 6" stroke="#dbf3bc" strokeWidth={3} strokeLinecap="round"/>
 </g>}
 {wildlife?.stage==='watch'&&inView(wildlife.creature)&&<g data-wildlife-creature={wildlife.template} pointerEvents="none" transform={'translate('+point(wildlife.creature).x+' '+point(wildlife.creature).y+')'}>
  <ellipse rx={24} ry={10} fill="#19322a55" stroke="#b9e4ae"/><QuarterCreatureSvg template={FOES[wildlife.template]} carrier={82}/>
 </g>}
 {/* Danger pins remain a small reachable target even behind a foreground tree
     or another place's tall scenery. The creature itself stays depth-sorted. */}
 {huntMembers.map((member,index)=>({member,index})).filter(({member})=>inView(member.cell)).map(({member,index})=>{
   const p=quarterSvgPlacement(creatureProfile(creatureArt(FOES[member.template]))),badgeY=Math.min(-54,p.y-7),at=point(member.cell);
   return <g key={'danger-'+member.cell} data-surface-hit={index} aria-hidden="true" transform={'translate('+at.x+' '+(at.y+badgeY)+')'} onClick={confront} style={{cursor:'pointer'}}>
    <circle r={11} fill="transparent" pointerEvents="all"/>
    <circle r={8} fill="#963d38" stroke="#ffe0aa" strokeWidth={1.4} pointerEvents="none"/>
    <text y={3.5} fontSize={11} fill="#fff" textAnchor="middle" fontWeight="bold" pointerEvents="none">{index===0?'!':index+1}</text>
   </g>;
 })}
 </svg>
 <div className="sa-trail-movement" role="group" aria-label={t(['移動','Movement','いどう'])}>
   <FieldPad t={t} tag="trail-move" move={trailStep} can={canTrailStep} enabled={!plaza&&!kitchen}/>
   <button type="button" className="sa-trail-stop" data-stop-walk="" disabled={!route.length} onClick={()=>plan([])}>{t(['停止','Stop','とまる'])}</button>
   <small data-trail-coordinate="" aria-label={t(['現在地','Position','いまの ばしょ'])}>{grid(cell).x-2}, {grid(cell).y-2}</small>
 </div>
 </div>
 <TrailNavigator destinations={guideTarget!==null&&!destinations.some(d=>d.cell===guideTarget)?[...destinations,{cell:guideTarget,name:moveLabel+' '+(grid(guideTarget).x-2)+','+(grid(guideTarget).y-2)}]:destinations} cell={cell} selected={guideTarget} preview={guidePreview} route={route} t={t} select={v=>{plan([]);setGuideTarget(v);if(v!==null)zoom(3)}} walk={v=>{if(scale===3)zoom(1);walkTo(v,true)}} stop={()=>plan([])}/>
 <div ref={actionPane} className="sa-trail-action-pane" data-trail-actions="" data-trail-details-expanded={trailDetails||undefined}
    role={trailDetails?'dialog':undefined} aria-modal={trailDetails||undefined} aria-label={trailDetails?t(['周辺の活動と調査','Nearby activities and survey','しゅうへんの かつどうと ちょうさ']):undefined}>
 {trailDetails&&<div className="sa-trail-sheet-head"><strong>{t(['周辺の活動と調査','Nearby activities and survey','しゅうへんの かつどうと ちょうさ'])}</strong>
 <button type="button" ref={detailsToggle} data-trail-details-toggle="" aria-expanded={true} onClick={e=>{restoreToggleFocus.current=e.detail===0;setShowLandmark(false);setShowEcology(false);setShowTraveler(false);setShowShelter(false);setShowCache(false);setShowRouteSurvey(false);setShowRare(false);setShowFreight(false);showTrailDetails(false)}}>{t(['閉じる','Close','とじる'])}</button></div>}
 <div className="sa-trail-sheet-body" data-trail-sheet-body="">
 <div className="sa-inline sa-trail-quick"><button type="button" data-task={activity} disabled={route.length>0||!canActivity(s,activity)} onClick={()=>collect(activity)}>{t(task.name)} · {t(GOODS[activity==='fish'?'fish':activity==='forage'?(localGood==='fish'?'fish':'grain'):localGood].name)} · {activityHours(s,task.hours)}h</button>
 {activity!=='gather'&&<button type="button" data-specialty="" disabled={!!route.length||!canActivity(s,'gather')} onClick={()=>collect('gather')}>
 {t(['特産品','Local goods','とくさんひん'])} · {t(GOODS[localGood].name)} · {activityHours(s,ACTIVITIES.gather.hours)}h</button>}
 {trailDetails&&materialGatherReady(s)&&<button type="button" data-material-gather={biome} disabled={!!route.length||!canActivity(s,'gather')} onClick={()=>collect('gather',true)}>{t(['採集・成功時1個を選別','Gather · reserve 1 on success','さいしゅう・せいこうで 1こ わける'])} · {t(MATERIAL_NAMES[biome])} · {activityHours(s,ACTIVITIES.gather.hours)}h</button>}
 {trailDetails&&heldMaterial(s,biome)&&<small data-material-carried={biome}>{t(MATERIAL_NAMES[biome])} · {t(MATERIAL_GRADE[heldMaterial(s,biome)!.grade])} ×1</small>}
 {activity==='fish'&&trees.some(adjacent)&&<button type="button" disabled={!!route.length||!canActivity(s,'forage')} onClick={()=>collect('forage')}>{t(ACTIVITIES.forage.name)} · {activityHours(s,ACTIVITIES.forage.hours)}h</button>}
 {!canActivity(s,activity)&&<button type="button" data-trail-rest="" onClick={()=>{
 if(send({type:'rest',rest:'bench',hours:2}))report(null)
 }}>{t(['ひと休み','Rest','ひとやすみ'])} · 2h</button>}
 {companionTravelAtSite(s)&&<button type="button" data-companion-landmark-shortcut="" disabled={!!route.length} onClick={openLandmark} style={{borderColor:'#a3edc9',fontWeight:700}}>{cell===site.tile?t(['仲間と名所で話す','Talk at landmark','めいしょで なかまと はなす']):t(['仲間と名所へ','Walk to landmark','なかまと めいしょへ'])} · {site.name}</button>}
 {outpost.site!==undefined&&cell===outpost.site&&!route.length&&<button type="button" data-outpost-enter disabled={!outpost.open||!!freight} onClick={openOutpost}>{t(outpost.spec.title)} · {outpost.open?t(['中に入る','Enter','なかに はいる']):t(['閉店中 8–18時','Closed 8–18h','へいてんちゅう 8–18じ'])}</button>}
 <button type="button" data-visit-plaza="" onClick={()=>{report(null);go(true)}}>{t(['町の広場','Town square','まちの ひろば'])}</button>
 <button type="button" data-visit-kitchen="" onClick={openKitchen}>{t(['町の台所','Town kitchen','まちの だいどころ'])}</button>
 {!trailDetails&&<button type="button" ref={detailsToggle} data-trail-details-toggle="" aria-expanded={false} onClick={e=>{restoreToggleFocus.current=e.detail===0;showTrailDetails(true)}}>{t(['周辺の活動','Activities','しゅうへんの かつどう'])}</button>}
 <small>{timeLabel(s.time)}</small>
 {route.length===0&&exits.map((active,i)=>{
  const next=atOffset(s.location,i);
  return active&&<button type="button" key={i} data-exit-road={i} onClick={()=>cross(i)}>
    {t(DIRECTIONS[i])} · {t(townAt(next).name)} · {travelHours(s,next)}h
  </button>
 })}
 </div>
 {riverBank&&!route.length&&river&&!showLandmark&&!showEcology&&!showTraveler&&!showShelter&&!showCache&&!showRare&&!showRouteSurvey&&!showFreight&&<section data-river-panel="" className="sa-panel" style={{padding:10,marginTop:8,border:'1px solid #dcca91',background:'#293d40'}}>
  <h3>{t(RIVER_NAMES[biome])} · {cell===river.a?'A → B':'B → A'}</h3>
  <p>{t(['通常道','Regular path','いつもの みち'])} {river.detour} {t(['歩','steps','ほ'])} / {t(['川を横断','Cross river','かわを わたる'])} {river.water.length+1} {t(['歩','steps','ほ'])} · {t(seasonAt(s.time).name)}</p>
  <p data-river-reward="">{river.done?t(['今日の流着物は回収済み','Today’s drift goods have been collected','きょうの おとしものは とったよ']):t(['対岸の流着物','Drift goods on far bank','むこうぎしの ながれもの'])+' · '+t(GOODS[river.options[0].good].name)+' ×'+river.options[0].amount}</p>
  <p>{t(['渡渉は晴れた日中のみ（冬・満潮は不可）。足場を補強すれば悪天候でも日中は安全に渡れます。','Ford in fair daylight; not in winter or high tide. Reinforced footing allows daytime crossing in rough weather.','わたれるのは はれた ひる。ふゆ・まんちょうは だめ。あしばを なおすと ひるは わたれるよ。'])}</p>
  <div className="sa-inline">{river.options.map(q=><button key={q.method} type="button" data-river-method={q.method} disabled={!q.ready} onClick={()=>{const to=cell===river.a?river.b:river.a;if(send({type:'river-cross',from:cell,to,time:s.time,method:q.method,event})){move(to);setGuideTarget(to);report(null)}}}>{q.method==='ford'?t(['浅瀬を歩く','Wade the ford','あさせを あるく']):t(['足場を補強','Reinforce footing','あしばを なおす'])} · {q.hours}h · {t(['疲労','Fatigue','つかれ'])} +{q.fatigue}{q.cost?' · '+t(GOODS.timber.name)+' −'+q.cost:''}</button>)}</div>
  {river.blocked&&<p>{t(['対岸に魔物がいて渡れません','A creature occupies a landing bank','むこうぎしに まものが いるよ'])}</p>}
 </section>}
 {meal&&meal.until>s.time&&<div data-trail-meal="" className="sa-meal-active" style={{display:"flex",flexWrap:"wrap",gap:"4px 12px"}}>
   <strong>{t(mealRecipe(meal.id).name)} · {meal.until-s.time}h</strong>
   <small>{t(mealRecipe(meal.id).benefit)}</small>
 </div>}
 <div role="status" data-trail-info="">
 {loot&&<strong data-loot="">{loot} · </strong>}
 {!canActivity(s,activity)?t(['次の採集','Gather again','つぎに とれる とき'])+' '+timeLabel(ready):t(['行き先をタップ。道中は停止や行き先の変更もできます。','Tap a destination. Stop or change paths along the way.','いきさきを タップ。とちゅうで とまったり いきさきを かえたり できるよ。'])}</div>
{showLandmark&&cell===site.tile&&!route.length&&<section data-landmark-panel={biome} className="sa-panel" style={{padding:'12px',marginTop:'8px',border:'1px solid #c8a76b',background:'#263c39'}}>
   <div className="sa-section-row"><h3><BookOpen size={18}/> {t(landmark.title)}</h3><button type="button" data-landmark-close="" onClick={()=>{setShowLandmark(false);showTrailDetails(false)}}>{t(['閉じる','Close','とじる'])}</button></div>
   {companionTravelAtSite(s)&&<CompanionTravelScene s={s} t={t} send={send} cell={cell} event={event}/>}
   <p>{t(landmark.clue)}</p>
   {!record?<button type="button" data-landmark-observe="" onClick={()=>landmarkAction('observe')}>{t(['手帳に記録する','Record observations','てちょうに きろく'])} · 1h</button>:
    record.solved?<><p data-landmark-explain="">{t(landmark.explain)}</p>
      {record.choice?<p data-landmark-complete={record.choice}>{t(['調査完了。もう一度読めます。','Study complete. Read again anytime.','ちょうさ かんりょう。いつでも よめるよ。'])}</p>:<div className="sa-inline">
       <button type="button" data-landmark-choice="guild" onClick={()=>landmarkAction('guild')}>{t(FACTIONS[biome].name)} · {t(['信頼','Standing','しんらい'])} +2</button>
       <button type="button" data-landmark-choice="supplies" onClick={()=>landmarkAction('supplies')}>{t(GOODS[landmark.goods].name)} +{2+Number(Boolean(s.frontier.skills.appraisal))}</button>
      </div>}</>:
    record.attempt===dayAt(s.time)?<p data-landmark-retry="">{t(['観測を見直して、明日もう一度。','Review the observation and try again tomorrow.','みなおして、あした もういちど。'])}</p>:
    <div className="sa-inline">{landmark.answers.map((answer,i)=><button type="button" key={i} data-landmark-answer={i} onClick={()=>landmarkAction('answer',i)}>{t(answer)} · 1h</button>)}</div>}
 </section>}
 {showEcology&&ecologySpot&&cell===ecologySpot.cell&&!route.length&&<section data-ecology-panel={biome} className="sa-panel" style={{padding:'12px',marginTop:'8px',border:'1px solid #aab783',background:'#263c39'}}>
  <div className="sa-section-row"><h3><Leaf size={18}/> {t(ecologySpot.resource.name)}</h3><button type="button" data-ecology-close="" onClick={()=>{setShowEcology(false);showTrailDetails(false)}}>{t(['閉じる','Close','とじる'])}</button></div>
  <p>{t(ecologySpot.resource.hint)} · {t(seasonAt(s.time).name)}</p>
  {ecologyLast&&<small>{t(['地域記録：採集','Regional record: harvests','ちいきの きろく：さいしゅう'])} {ecologyLast.harvested} · {t(['観察','Observations','かんさつ'])} {ecologyLast.observed}</small>}
  {ecology?<div className="sa-inline">
   <button type="button" data-ecology-choice="harvest" disabled={!canActivity(s,ecology.resource.activity)} onClick={()=>send({type:'ecology',cell,event,day:ecology.day,choice:'harvest'})}>
    {t(ACTIVITIES[ecology.resource.activity].name)} + {t(GOODS[ecology.resource.good].name)} ×{ecology.bonus} · {activityHours(s,ACTIVITIES[ecology.resource.activity].hours)}h
   </button>
   <button type="button" data-ecology-choice="record" onClick={()=>send({type:'ecology',cell,event,day:ecology.day,choice:'record'})}>{t(['採らずに観察する','Observe and preserve','とらずに かんさつ'])} · {t(['信頼','Standing','しんらい'])} +1 · 1h</button>
   {!canActivity(s,ecology.resource.activity)&&<small>{t(['採集の休息時間中。観察はできる。','Gathering is on cooldown; you may still observe.','さいしゅうの やすみちゅう。かんさつは できる。'])}</small>}
  </div>:ecologyDone&&<p data-ecology-complete={ecologyDone.choice}>{ecologyDone.choice==='harvest'?t(['採集済み','Collected','とった'])+' · '+t(GOODS[ecologySpot.resource.good].name)+' +'+ecologyDone.amount:t(['観察を記録した。資源を残した。','Observation recorded; resource preserved.','かんさつを きろく。しげんを のこした。'])} · {t(['次の発見は翌日','New find tomorrow','あした つぎの はっけん'])}</p>}
  <HabitatPanel s={s} t={t} send={send} active={!!ecology} cell={cell} event={event} day={ecologySpot.day}/>
 </section>}
 {showTraveler&&travelerSpot&&cell===travelerSpot.cell&&!route.length&&<section data-traveler-panel={biome} className="sa-panel" style={{padding:'12px',marginTop:'8px',border:'1px solid #8dbbc9',background:'#243b40'}}>
  <div className="sa-section-row"><h3><Compass size={18}/> {t(travelerSpot.tale.title)}</h3><button type="button" data-traveler-close="" onClick={()=>{setShowTraveler(false);showTrailDetails(false)}}>{t(['閉じる','Close','とじる'])}</button></div>
  <div style={{display:'flex',alignItems:'center',gap:'10px'}}><svg aria-hidden="true" width={64} height={64} style={{borderRadius:8,flexShrink:0}} viewBox={`${travelerSpot.resident.art%3} ${Math.floor(travelerSpot.resident.art/3)} 1 1`} overflow="hidden"><image href={atlasUrl('residents')} width={3} height={2} preserveAspectRatio="none"/></svg>
   <div><strong>{t(travelerSpot.resident.name)}</strong> · {t(RESIDENT_ROLES[travelerSpot.resident.role].job)}<br/><small>{t(townAt(travelerSpot.origin).name)} · {t(seasonAt(s.time).name)} · {t(['親密度','Trust','しんらい'])} {s.friends[travelerSpot.resident.id]?.trust??0}/8</small></div>
  </div>
  <p>{t(travelerSpot.tale.message)}</p>
  {traveler?<div className="sa-inline">
   <button type="button" data-traveler-choice="aid" disabled={s.goods[traveler.tale.good]<1} onClick={()=>send({type:'traveler',cell,event,day:traveler.day,choice:'aid'})}>{t(['物資を渡す','Give supplies','わたす'])} · {t(GOODS[traveler.tale.good].name)} −1 ({s.goods[traveler.tale.good]}) · {t(['親密度','Trust','しんらい'])} +2 · 1h</button>
   <button type="button" data-traveler-choice="guide" onClick={()=>send({type:'traveler',cell,event,day:traveler.day,choice:'guide'})}>{t(['道を一緒に確認','Check the route together','みちを かくにん'])} · {t(['親密度','Trust','しんらい'])} +1 · 2h</button>
  </div>:travelerDone&&<p data-traveler-complete={travelerDone.choice}>{travelerDone.choice==='aid'?t(['物資を渡し、見送った。','You delivered supplies and saw the traveler off.','ものを わたし、みおくった。']):t(['道を確認し、町への噂を記録した。','You checked the route and recorded the town rumor.','みちを かくにんし、まちの うわさを きろくした。'])} · {t(['次の旅人は翌日','New traveler tomorrow','あした つぎの たびびと'])}</p>}
  {travelerLast&&<small>{t(['地域の記録：物資','Regional record: aid','ちいきの きろく：もの'])} {travelerLast.helped} · {t(['道案内','Guidance','みちあんない'])} {travelerLast.guided}</small>}
 </section>}
 {showFreight&&freightTarget===cell&&!route.length&&<section data-freight-panel={freight?'receiver':'depot'} className="sa-panel" style={{padding:12,marginTop:8,border:'1px solid #b2d5d2',background:'#263e41'}}>
  <div className="sa-section-row"><h3>{t(freight?freightSpec.receiver:freightSpec.depot)}</h3><button type="button" onClick={()=>{setShowFreight(false);showTrailDetails(false)}}>{t(['閉じる','Close','とじる'])}</button></div>
  {freightStart&&!freight?<><p>{t(['今の所持品から物資を2つ積み、実際に荷受け場まで歩いて届けよう。4歩ごとに1時間。12時間内に到着すると運賃を受け取れる。期限切れでは荷物と運賃を失う。','Load two goods from your inventory and walk them to the receiver. Every four steps costs one hour. Arrive within 12 hours for payment. If the deadline passes, the goods and fee are lost.','もちものから ふたつ つみ、うけとりばまで はこぼう。4ほで 1じかん。12じかん いないに とどけよう。きげんぎれは にもつと おかねを うしなう。'])}</p>
  <p>{t(freightSpec.receiver)} · {surfaceTrailPath(field,freightStart.start,freightStart.destination,huntTiles).length}{t(['歩（最短）',' steps (shortest)','ほ（さいたん）'])} · {t(GOODS[freightSpec.good].name)} ×2 ({s.goods[freightSpec.good]}/2)</p>
  <button type="button" data-freight-accept="" disabled={s.goods[freightSpec.good]<2} onClick={()=>{send({type:'trail-freight',operation:'accept',cell,day:freightStart.day});setShowFreight(false)}}>{t(['荷積みをする','Load goods','にづみをする'])} · 1h · +{freightPay(freightSpec)} G</button>
  </>:freight&&<><p>{t(['荷物が届いた。実際に歩いた距離：','Cargo arrived. Actual steps traveled: ','にもつが ついた。あるいた ほすう：'])}{freight.steps} · {t(['期限まで','Due in','きげんまで'])} {freight.deadline-s.time}h</p><button type="button" data-freight-deliver="" onClick={()=>{send({type:'trail-freight',operation:'deliver',cell,day:freight.day});setShowFreight(false)}}>{t(['荷渡し・運賃受取','Hand over cargo and collect payment','にもつを わたす'])} · +{freightPay(freightSpec)} G · 1h</button></>}
 </section>}
 {subregion&&cell===subregion.cell&&!route.length&&<section data-subregion-panel={subregion.biome} className="sa-panel" style={{padding:12,marginTop:8,border:'1px solid #91c7c5',background:'#273d40'}}>
 <h3>{t(subregion.spec.name)}</h3><p>{t(subregion.spec.story)}</p>
 <p>{timeLabel(s.time)} · {t(BIOMES[biome].weather[weatherIndexAt(s.location,s.time)])}{subregion.next!==null&&subregion.next>s.time?' · '+t(['次の採集','Next harvest','つぎの さいしゅう'])+' '+timeLabel(subregion.next):''}</p>
 <button type="button" data-subregion-collect="" disabled={subregion.done||!subregion.open||!subregion.rested} onClick={()=>send({type:'subregion-harvest',cell,time:s.time})}>{subregion.done?t(['採集済み','Collected today','さいしゅうずみ']):!subregion.open?t(['条件外','Conditions unsuitable','じょうけんが あわない']):!subregion.rested?t(['疲労が高い','Too exhausted','つかれすぎ']):t(['採集する','Collect','とる'])+' · '+t(subregion.spec.goodLabel)+' +'+subregion.spec.yield+' · '+subregion.spec.hours+'h'}</button>
 </section>}
 {showRare&&rare&&cell===rare.cell&&!route.length&&<section data-rare-panel={biome} className="sa-panel" style={{padding:12,marginTop:8,border:'1px solid #e9d69f',background:'#473f31'}}>
  <div className="sa-section-row"><h3><Sparkles size={18}/> {t(rarePatch.title)}</h3><button type="button" onClick={()=>{setShowRare(false);showTrailDetails(false)}}>{t(['閉じる','Close','とじる'])}</button></div>
  <div style={{display:'flex',alignItems:'center',gap:8}}><svg aria-hidden="true" width={82} height={82} style={{flexShrink:0}} viewBox="0 0 1 1" overflow="hidden"><image href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/wt-'+String(rarePatch.prop).padStart(6,'0')+'.webp')} width={2} height={2}/></svg><div><p>{t(rarePatch.story)}</p><small>{t(seasonAt(s.time).name)} · {t(weatherAt(s.location,s.time))}</small></div></div>
  <p>{t(['採集量と、資源が再び採れるまでの期間を選ぼう。生息環境は残す。','Choose how much to collect and how long the patch needs to recover. Leave the habitat intact.','とる りょうと もとに もどる ひにちを えらぼう。'])}</p>
  <div style={{display:'grid',gap:6}}>{(['careful','full'] as const).map(choice=><button key={choice} type="button" data-rare-choice={choice} onClick={()=>{send({type:'rare-harvest',cell,day:rare.day,choice});setShowRare(false)}}>{choice==='careful'?t(['少量採集','Light harvest','すこし とる']):t(['多めに採集','Large harvest','おおめに とる'])} · {t(GOODS[rarePatch.good].name)} +{rareYield(choice)} · {choice==='careful'?1:2}h · {t(['再生','Recovery','さいせい'])} {rareRecovery(choice)}{t(['日',' days','にち'])}</button>)}</div>
  {rareLast&&<small>{t(['地域の希少採集記録','Regional harvest record','ちいきの さいしゅう きろく'])} {rareLast.visits}</small>}
 </section>}
 {showRouteSurvey&&survey&&cell===survey.cell&&!route.length&&<section data-route-survey-panel={survey.stage} className="sa-panel" style={{padding:12,marginTop:8,border:'1px solid #78d6df',background:'#203a42'}}>
  <div className="sa-section-row"><h3><Compass size={18}/> {t(ROUTE_SURVEYS[biome])}</h3><button type="button" onClick={()=>{setShowRouteSurvey(false);showTrailDetails(false)}}>{t(['閉じる','Close','とじる'])}</button></div>
  {survey.stage==='answer'?<>
   <p>{t(['障害物を考えず、横・縦に1マスずつ進むとき、名所までの最少歩数を求めよう。','Ignoring obstacles, moving one tile horizontally or vertically at a time, what is the fewest steps to the landmark?','じゃまな ものを かんがえず、よこ・たてに 1マスずつ。めいしょまで なんぽ？'])}</p>
   <svg role="img" aria-label={t(['横・縦の距離','Horizontal and vertical distances','よこ・たての きょり'])} viewBox="0 0 250 126" width="100%" height="126">
    <path d="M30 23H220V106" stroke="#6ccfce" strokeWidth={2} fill="none" strokeDasharray="5 4"/>
    <circle cx={30} cy={23} r={7} fill="#7ee2ea"/><path d="M220 106l-9 -8l9 -8l9 8Z" fill="#ffe3a0"/>
    <text x={125} y={16} textAnchor="middle" fill="#e6f6f8" fontSize={13}>{t(['横','Horizontal','よこ'])} {survey.dx}</text>
    <text x={211} y={66} textAnchor="end" fill="#e6f6f8" fontSize={13}>{t(['縦','Vertical','たて'])} {survey.dy}</text>
    <text x={30} y={42} textAnchor="middle" fill="#d4faf9" fontSize={11}>{t(['現在地','Start','いま'])}</text>
    <text x={218} y={122} textAnchor="middle" fill="#ffe3a0" fontSize={11}>{t(['名所','Landmark','めいしょ'])}</text>
   </svg>
   <div className="sa-inline">{routeAnswers(survey).map(answer=><button type="button" key={answer} data-route-survey-answer={answer} onClick={()=>{send({type:'route-survey',cell,operation:'answer',answer});setShowRouteSurvey(false)}}>{answer} {t(['歩','steps','ほ'])}</button>)}</div>
   <small>{t(['正解後は実際に名所まで歩き、調査記録を届けよう。障害物の回り道で実際の歩数は多くなる場合があるよ。','Once correct, walk to the landmark to deliver your survey. Real routes can be longer when detouring around obstacles.','せいかいしたら めいしょまで あるこう。じゃまな ものを よけて まわりみちも あるよ。'])}</small>
  </>:<>
   <p>{t(['測量の答え：','Survey answer: ','こたえ：'])}{survey.dx} + {survey.dy} = {survey.dx+survey.dy} {t(['歩','steps','ほ'])}</p>
   <button type="button" data-route-survey-file="" onClick={()=>{send({type:'route-survey',cell,operation:'file'});setShowRouteSurvey(false)}}>{t(['地域地図に記録','File the regional map','ちいきの ちずに きろく'])} · {t(['信頼','Standing','しんらい'])} +2 · XP +4 · 1h</button>
  </>}
 </section>}
 {showCache&&cache&&cell===cache.cell&&!route.length&&<section data-cache-panel={cache.stage} className="sa-panel" style={{padding:12,marginTop:8,border:'1px solid #e5c17b'}}>
 <div className="sa-section-row"><h3>{t(cache.site.title)}</h3><button onClick={()=>{setShowCache(false);showTrailDetails(false)}}>{t(['閉じる','Close','とじる'])}</button></div>
 {cache.stage==='sign'?<><p>{t(['道標を調べ、離れた場所にある忘れ物を探そう。雨の日は時間がかかる。','Read the trace to find a hidden bundle elsewhere. Rain can slow the search.','みちしるべを しらべ、はなれた ばしょの にもつを さがそう。'])}</p><button data-cache-choice="clue" onClick={()=>{send({type:'cache-trail',day:cache.day,cell,choice:'clue'});setShowCache(false)}}>{t(['道標を読む','Read trace','みちしるべを よむ'])} · {cacheHours(s)}h</button></>:<><p>{t(['忘れ物の荷を見つけた。資材を回収するか、地域の記録として残すか選ぼう。','The forgotten bundle is here. Recover supplies or leave it and file a report.','わすれものを みつけた。にもつを とるか きろくするか えらぼう。'])}</p><div style={{display:'grid',gap:6}}><button data-cache-choice="take" onClick={()=>send({type:'cache-trail',day:cache.day,cell,choice:'take'})}>{t(['資材を回収','Recover supplies','しざいを とる'])} · {t(GOODS[cache.site.good].name)} +2 · 1h</button><button data-cache-choice="record" onClick={()=>send({type:'cache-trail',day:cache.day,cell,choice:'record'})}>{t(['荷を残して記録','Leave and record','にもつを のこして きろく'])} · {t(['信用','Standing','しんよう'])} +1 · XP+2 · 1h</button></div></>}
 </section>}
 {showShelter&&shelterSpot&&cell===shelterSpot.cell&&!route.length&&<section data-shelter-panel={biome} className="sa-panel" style={{padding:'12px',marginTop:'8px',border:'1px solid #d5b482',background:'#3c3931'}}>
  <div className="sa-section-row"><h3><Home size={18}/> {t(shelterSpot.site.title)}</h3><button type="button" data-shelter-close="" onClick={()=>{setShowShelter(false);showTrailDetails(false)}}>{t(['閉じる','Close','とじる'])}</button></div>
  <p>{t(shelterSpot.site.hint)} · {t(weatherAt(s.location,s.time))} · {t(seasonAt(s.time).name)}</p>
  <small>HP {s.hp} · {t(['集中','Focus','しゅうちゅう'])} {s.focus} · {t(['疲労','Fatigue','ひろう'])} {s.fatigue}{shelterOptions.harsh?' · '+t(['荒天：休息と食事 +1h','Harsh weather: rest and meal +1h','てんこう：やすみと しょくじ +1h']):''}</small>
  {shelter?<div style={{display:'grid',gap:'6px'}}>
   <div className="sa-inline">
    <button type="button" data-shelter-choice="rest" disabled={!shelterOptions.canRest} onClick={()=>send({type:'shelter',cell,event,day:shelter.day,choice:'rest'})}>{t(['野営休息','Sheltered rest','やえい きゅうそく'])} · {t(GOODS.fieldKit.name)} −1 ({s.goods.fieldKit}) · HP+9 / {t(['集中','Focus','しゅうちゅう'])}+4 · {shelterOptions.restHours}h</button>
    <button type="button" data-shelter-choice="meal" disabled={!shelterOptions.canMeal} onClick={()=>send({type:'shelter',cell,event,day:shelter.day,choice:'meal'})}>{t(['携帯食と水','Packed meal and water','べんとうと みず'])} · {t(GOODS.ration.name)} −1 ({s.goods.ration}) / {t(['水','Water','みず'])} −1 ({s.frontier.liquids.water}) · {shelterOptions.mealHours}h</button>
   </div>
   <div className="sa-inline">
    <label>{t(['次の街道','Next road','つぎの かいどう'])} <select data-shelter-direction="" value={shelterDirection} onChange={e=>setShelterDirection(Number(e.target.value))}>
     {DIRECTIONS.map((dir,i)=>{const to=atOffset(s.location,i),hours=travelHours(s,to);return <option key={i} value={i}>{t(dir)} · {t(townAt(to).name)} · {hours}→{Math.max(1,hours-shelterDiscount(s,to))}h</option>})}
    </select></label>
    <button type="button" data-shelter-choice="scout" disabled={!shelterOptions.canScout} onClick={()=>send({type:'shelter',cell,event,day:shelter.day,choice:'scout',direction:shelterDirection})}>{t(['道を記す','Mark route','みちを きろく'])} · {t(GOODS.lantern.name)} −1 ({s.goods.lantern}) · {shelterOptions.scoutHours}h</button>
   </div>
   <small>{t(['休憩所は1日一度。道を記すと今日の次の出発が短縮され、夜の雨で迷わない。','One shelter use per day. Marking a road shortens your next departure today and prevents getting lost in night rain.','1にち 1かい。みちを きろくすると つぎの しゅっぱつが はやくなる。'])}</small>
  </div>:shelterDone&&<p data-shelter-complete={shelterDone.choice}>{t(['休憩所を利用した。明日また使える。','Shelter used. Available tomorrow.','きゅうけいじょを つかった。あした また つかえる。'])}{shelterDone.route&&' · '+t(townAt(shelterDone.route).name)+' −'+shelterDone.discount+'h'}</p>}
 </section>}
 {weatherHere&&!route.length&&<section className="sa-panel" data-weather-study-panel={weatherHere.method} style={{display:'grid',gap:6,padding:12,marginTop:8,border:'1px solid #98dfd7',background:'#203b41'}}>
 <h3>{t(WEATHER_STUDY_NAMES[weatherHere.method])}</h3>
 <p>{t(weatherAt(s.location,s.time))} · {t(['天候に合う場所と道具を選ぶ。木陰は疲れにくく、風通しのよい場所は多くの資材を見つけられる。','Choose a place and equipment for the weather. Cover keeps fatigue low; exposed ground offers more finds.','てんきに あう ばしょと どうぐを えらぶ。こかげは つかれにくく、ひらけた ところには しざいが おおい。'])}</p>
 {[false,true].map(secured=>{const q=weatherStudyQuote(s.location,s.time,weatherHere.method,secured);return q.allowed&&<button key={String(secured)} data-weather-study-choice={secured?'secured':'plain'} type="button" style={{minHeight:36}} disabled={s.fatigue+q.fatigue>9||s.goods.thread<q.cost||Boolean(freight)} onClick={()=>send({type:'weather-study',cell,time:s.time,method:weatherHere.method,secured})}>{t(secured?['魔糸で測器を固定','Secure instrument with thread','まいとで どうぐを とめる']:['観察する','Observe','かんさつする'])} · {t(GOODS[q.good].name)} +{q.amount} · {q.hours}h · {t(['疲労','Fatigue','つかれ'])} +{q.fatigue}{secured?' · '+t(GOODS.thread.name)+' −1':''}</button>})}
 <small>{t(['観察は地域ごとに1日一度。強風や雨では固定すると疲労を減らせる。','One reading per region each day. Securing the instrument limits fatigue in adverse weather.','ちいきごとに 1にち 1かい。てんきが わるいときは どうぐを とめると つかれにくい。'])}</small>
 </section>}
 {wildlife&&cell===wildlife.cell&&!route.length&&<section className="sa-panel" data-wildlife-panel={wildlife.stage} style={{display:'grid',gap:6,padding:12,marginTop:8,border:'1px solid #b9e4ae',background:'#203a34'}}>
  <h3>{t(WILDLIFE_NAME)}</h3>
  {wildlife.stage==='track'?<>
   <p>{t(['野生の魔物の痕跡だ。追う先では攻撃せず、離れた位置から行動を観察しよう。','These are wild creature traces. Follow them and watch from a distance without attacking.','まものの あとだ。たどって すこし はなれた ばしょから かんさつしよう。'])}</p>
   <button type="button" data-wildlife-track disabled={hourAt(s.time)>=22||Boolean(freight)} onClick={()=>send({type:'wildlife-track',time:s.time,cell})}>{t(['痕跡を調べる','Inspect traces','あとを しらべる'])} · 1h</button>
  </>:<>
   <strong>{t(FOES[wildlife.template].name)}</strong>
   <img src={art(creatureArt(FOES[wildlife.template]))} alt="" style={{width:90,height:90,objectFit:'contain',justifySelf:'center'}}/>
   <small>{t(wildlifeQuote(s.location,wildlife.day,s.time,'brief').behavior)}</small>
   <small>{t(['活動時間','Active hours','かつどう じかん'])} · {t(wildlifeQuote(s.location,wildlife.day,s.time,'brief').activeHours)} · {t(wildlifeQuote(s.location,wildlife.day,s.time,'brief').active?['今は活動中','Active now','いまは かつどうちゅう']:['今は静かな時間','Quiet now','いまは しずかな じかん'])}</small>
   {(['brief','patient'] as const).map(mode=>{const q=wildlifeQuote(s.location,wildlife.day,s.time,mode);return <button key={mode} type="button" data-wildlife-observe={mode} disabled={dayAt(s.time+q.hours)!==wildlife.day||s.fatigue+q.fatigue>9||Boolean(freight)} onClick={()=>send({type:'wildlife-observe',time:s.time,cell,mode})}>{t(mode==='brief'?['静かに見守る','Watch quietly','しずかに みる']:['じっくり観察','Observe patiently','じっくり みる'])} · {q.hours}h · {t(['疲労','Fatigue','つかれ'])} +{q.fatigue} · {t(['報告時','On report','ほうこくで'])} +{q.gold} G</button>})}
  </>}
  <small>{t(['今日中に観察を終える。完成した記録は別の日にも町の守り手へ提出できる。','Finish watching today. You can file a completed observation with the town keeper on a later day.','きょうじゅうに かんさつ。できた きろくは あとで ほうこくできる。'])}</small>
 </section>}
 <div className="sa-inline sa-trail-destinations"> {weatherSites.map(v=><button key={v.method} type="button" data-weather-study-route={v.method} onClick={()=>{if(cell===v.cell)showTrailDetails(true);else walkTo(v.cell)}}>{t(WEATHER_STUDY_NAMES[v.method])} · {surfaceTrailPath(field,cell,v.cell,huntTiles).length}{t(['歩',' steps','ほ'])}</button>)}
 {wildlife&&<button type="button" data-wildlife-route={wildlife.stage} onClick={()=>{if(cell===wildlife.cell)showTrailDetails(true);else walkTo(wildlife.cell)}}>{t(WILDLIFE_NAME)} · {t(wildlife.stage==='track'?['痕跡','Traces','あと']:['観察地点','Lookout','かんさつちてん'])} · {surfaceTrailPath(field,cell,wildlife.cell,huntTiles).length}{t(['歩',' steps','ほ'])}</button>}
 {wildlifeLast?.observedAt!==undefined&&wildlifeLast.filedAt===undefined&&<small data-wildlife-ready>{t(['観察完了。','Watch complete. ','かんさつ おわり。'])} {t(townAt(wildlifeLast.place).name)} · {t(['町の守り手へ報告','Report to the keeper','まちの ひとに ほうこく'])}</small>}
 {weatherLast&&<small data-weather-study-record={weatherLast.method}>{t(WEATHER_STUDY_NAMES[weatherLast.method])} · {t(GOODS[weatherLast.good].name)} +{weatherLast.amount} · {t(['記録済み','Recorded','きろくずみ'])}</small>}
 {weatherLast&&<small>{t(['他の地域でも観測し、町の読師へ地方気象通信を届けよう。','Read the weather in another region, then bring the comparison to a town reader.','べつの ちいきでも てんきを しらべ、まちの ひとに とどけよう。'])}</small>}
 {hunt&&<button type="button" data-surface-hunt={hunt.cell} data-surface-count={huntMembers.length}
  disabled={!!route.length&&cell===hunt.cell} onClick={confront}>
  {t(FOES[hunt.template].name)}{huntMembers.length>1?' +'+(huntMembers.length-1):''} · {huntMembers.length}{t(['体',' foes','たい'])} · {t(surfaceDanger(hunt))} · {cell===hunt.cell?t(['対峙する','Confront','たたかう']):t(['魔物の場所へ','Approach creatures','まものの ばしょへ'])}
 </button>}
 {cell===site.tile?<button type="button" data-site-survey="" disabled={!!route.length||!canActivity(s,'survey')} onClick={()=>collect('survey')}>
 {site.name} · {canActivity(s,'survey')?t(ACTIVITIES.survey.name):t(['調査済み','Surveyed','しらべた'])} · {activityHours(s,ACTIVITIES.survey.hours)}h</button>:
 <button type="button" data-site-route={site.tile} onClick={()=>walkTo(site.tile)}>
 {site.name} · {distanceToSite}{t(['歩',' steps','ほ'])}</button>}
 {cell===site.tile&&order.unlocked&&<button type="button" data-supply={order.good} data-pay={order.price}
 disabled={!!route.length||!s.goods[order.good]} onClick={()=>{report(null);send({type:'trade',sell:true,supply:true,good:order.good})}}>
 {t(order.name)} · {t(['納品','Deliver','とどける'])} {t(GOODS[order.good].name)} {s.goods[order.good]}/1 · +{order.price} G · {order.hours}h
 {order.stall?t(['（露店便）',' (stall courier)','（ろてんびん）']):t(['（露店で1h短縮）',' (stall saves 1h)','（ろてんで 1じかん たんしゅく）'])}</button>}
 <button type="button" data-landmark-route={site.tile} onClick={openLandmark} disabled={!!route.length&&cell===site.tile}>
   {t(landmark.title)} · {record?.choice?t(['記録済み','Recorded','きろくずみ']):record?.solved?t(['報告待ち','Report ready','ほうこく まち']):t(['現地調査','Field study','げんち ちょうさ'])}
 </button>
 {ecologySpot&&<button type="button" data-ecology-route={ecologySpot.cell} onClick={openEcology} disabled={!!route.length&&cell===ecologySpot.cell}>{t(ecologySpot.resource.name)} · {ecology?t(['季節の発見','Seasonal find','きせつの はっけん']):t(['記録済み','Recorded','きろくずみ'])}</button>}
 {travelerSpot&&<button type="button" data-traveler-route={travelerSpot.cell} onClick={openTraveler} disabled={!!route.length&&cell===travelerSpot.cell}>{t(travelerSpot.tale.title)} · {traveler?t(['旅人','Traveler','たびびと']):t(['見送り済み','Seen off','みおくった'])}</button>}
 {outpost.site!==undefined&&<button type="button" data-outpost-route={outpost.site} disabled={!!route.length||cell===outpost.site&&!outpost.open} onClick={openOutpost}>{t(outpost.spec.title)} · {outpost.ready&&outpost.local?t(['受取可能','Ready for pickup','うけとり できる']):outpost.pending&&outpost.local?t(['加工中','Processing','かこうちゅう']):storyEvidence?t(['地域の物証へ','Story evidence','ちいきの しるしへ']):t(['加工を預ける','Leave materials','かこうを あずける'])}</button>}
 {shelterSpot&&<button type="button" data-shelter-route={shelterSpot.cell} onClick={openShelter} disabled={!!route.length&&cell===shelterSpot.cell}>{t(shelterSpot.site.title)} · {shelter?t(['野営','Camp','やえい']):t(['利用済み','Used','つかった'])}</button>}
 {cache&&<button type="button" data-cache-route={cache.cell} onClick={openCache}>{t(cache.site.title)} · {t(cache.stage==='sign'?['手がかり','Trace','てがかり']:['荷物の場所','Bundle location','にもつの ばしょ'])}</button>}
 {freightTarget!==undefined&&<button type="button" data-freight-route={freightTarget} onClick={openFreight} style={{borderColor:'#b2d5d2'}}>{t(freightSpec.title)} · {freight?t(['荷受け場へ','Deliver cargo','にもつを とどける']):t(['荷積み','Load cargo','にづみ'])}</button>}
 {freight&&<small data-freight-carrying="" style={{color:'#b2d5d2'}}>{t(GOODS[freightSpec.good].name)} ×2 · {t(['運搬','Carrying','はこぶ'])} {freight.steps}{t(['歩',' steps','ほ'])} · {t(['期限まで','Due in','きげんまで'])} {freight.deadline-s.time}h</small>}
 {freightLast?.status==='carrying'&&!freight&&<small>{t(['荷物のある町：','Cargo town: ','にもつの まち：'])}{t(townAt(freightLast.place).name)}</small>}
 {freightLast?.status==='delivered'&&freightLast.through===dayAt(s.time)&&<small data-freight-done="">{t(['本日の配送完了 ✓','Delivery complete today ✓','きょうの はいそう かんりょう ✓'])}</small>}
 {freightLast?.status==='expired'&&freightLast.through===dayAt(s.time)&&<small data-freight-expired="">{t(['本日の配送期限切れ','Delivery window expired','きげんぎれ'])}</small>}
 {river&&<button type="button" data-river-route={river.a} onClick={()=>walkTo(river.a)} disabled={cell===river.a&&!route.length}>{t(RIVER_NAMES[biome])} A · {river.options[0].open?t(['浅瀬','Ford','あさせ']):t(['増水・凍結注意','High water/ice','ぞうすい・こおり'])}</button>}
 {subregion&&<button type="button" data-subregion-route={subregion.cell} style={{borderColor:'#91c7c5'}} onClick={()=>walkTo(subregion.cell)} disabled={cell===subregion.cell&&!route.length}>{t(subregion.spec.name)} · {subregion.done?t(['本日採集済み','Collected today','きょう とった']):subregion.open?t(['採集可能','Harvest open','さいしゅう できる']):t(['時間・天候待ち','Wait for conditions','じかん・てんき まち'])}</button>}
 {rare?<button type="button" data-rare-route={rare.cell} onClick={openRare} style={{borderColor:'#e9d69f'}}>{t(rarePatch.title)} · {t(['希少な採集','Rare harvest','めずらしい さいしゅう'])}</button>:
 <small data-rare-window="" style={{color:'#decf9c'}}>{t(rarePatch.title)} · {rareLast&&rareLast.recovery>dayAt(s.time)?t(['再生中','Recovering','さいせいちゅう']):t(['採集時期','Harvest window','さいしゅうの じき'])}：{t(SEASONS[rarePatch.season].name)}{' · '+t(BIOMES[biome].weather[rarePatch.weather])}{nextRare!==null?' · '+t(['次：第','Next: day ','つぎ：'])+nextRare+t(['日','','にち']):''}</small>}
 {survey&&<button type="button" data-route-survey={survey.cell} onClick={openRouteSurvey}>{t(ROUTE_SURVEYS[biome])} · {survey.stage==='answer'?t(['歩数計算','Measure steps','ほすうを はかる']):t(['名所で報告','File at landmark','めいしょで ほうこく'])}</button>}
 {surveyLast?.phase==='ready'&&!survey&&<small>{t(['測量記録の報告先：','Survey report destination: ','ほうこくさき：'])}{t(townAt(surveyLast.place).name)}</small>}
 {surveyLast?.phase==='done'&&<small data-route-survey-complete="">{t(['地域の測量完了 ✓','Regional survey complete ✓','そくりょう かんりょう ✓'])}</small>}
 {surveyLast?.phase==='miss'&&surveyLast.through>=dayAt(s.time)&&<small data-route-survey-retry="">{t(['横の歩数と縦の歩数を足す。明日再挑戦。','Add the horizontal and vertical steps. Try tomorrow.','よこの ほすうと たての ほすうを たす。あした ちょうせん。'])}</small>}
 {cacheLast?.through===dayAt(s.time)&&cacheLast.phase!=='clue'&&<small data-cache-complete={cacheLast.phase}>{t(['本日の道の調査完了','Trail investigation complete today','きょうの ちょうさ かんりょう'])}</small>}
 {shelterLast?.route&&preparedShelterRoute(s,shelterLast.route)&&<small data-shelter-prepared="">{t(townAt(shelterLast.route).name)} −{shelterLast.discount}h · {t(['案内済み','Route marked','みちしるべあり'])}</small>}
 {cell===site.tile&&!route.length&&<><CourierOrders s={s} send={send} t={t}/><BundleOrder s={s} send={send} t={t}/></>}
  </div>
 </div>
 </div>
 </section>
}

export function WorldMap({ state: s, send, t, destination, onTownArrival, pendingTownArrival, markPendingTownArrival,resumeTrail,rememberTrail,lesson }: PanelProps & {destination?:Address;onTownArrival?:(direction:number)=>void;pendingTownArrival?:number|null;markPendingTownArrival?:(direction:number)=>void;resumeTrail?:TrailSession|null;rememberTrail?:(session:TrailSession|null)=>void;lesson?:()=>void}) {
  const [trail,enterTrail]=useState<'manual'|'event'|null>(()=>{const trip=outpostVisitHere(s)??surfaceTripHere(s)??landmarkTrailHere(s)??ecologyTrailHere(s)??travelerTrailHere(s)??shelterTrailHere(s)??riverTrailHere(s);return freightHere(s)?'manual':trip?(trip.event?'event':'manual'):pendingTownArrival!=null?'event':resumeTrail?.address===addressKey(s.location)?(resumeTrail.event?'event':'manual'):null;});
  const [mapTrailResume,setMapTrailResume]=useState<TrailSession|null>(resumeTrail??null);
  const [pendingArrival,setPendingArrival]=useState<number|null>(null);
  const travel=(dir:number)=>{
    const next=atOffset(s.location,dir);
    if(!send({type:'travel',direction:dir}))return false;
    rememberTrail?.(null);setMapTrailResume(null);
    if(Math.abs(next.x+2*next.y+dayAt(s.time))%3===0){setPendingArrival(dir);markPendingTownArrival?.(dir);enterTrail('event');}
    else if(onTownArrival){setPendingArrival(null);onTownArrival(dir);}
    return true;
  };
  const destinationDistance=destination?.world===s.location.world?Math.abs(destination.x-s.location.x)+Math.abs(destination.y-s.location.y):0;
  const [local, setLocal] = useState(destinationDistance<=1);
  const [missing, setMissing] = useState(false);
  const [radius,expand]=useState(destinationDistance>2?7:2);
  const nearby = local && !missing;
  const wide=!nearby&&radius>2;
  const side=nearby?5:radius*2+1;
  const [code, setCode] = useState('');
  const [detail, setDetail] = useState<Address | null>(destination?.world===s.location.world?destination:null);
  const [mark, setMark] = useState('');
  const [panel, setPanel] = useState<'roads' | 'realms' | 'map-tools' | null>(destination&&destination.world!==s.location.world?'realms':null);
  const location = s.location;
  const civicCargo=currentCivicRelief(s);
  const civicRoad=civicCargo&&sameAddress(civicCargo.origin,location)&&civicCargo.record.arrivedAt===undefined?civicCargo.plan.direction:undefined;
  const expedition = s.journey.expedition;
  const target =
    (expedition && (expedition.stage === 'scout' ? expedition.station : expedition.source))??companionTravelGoal(s);
  const targetNearby =
    target?.world === location.world &&
    Math.abs(target.x - location.x) + Math.abs(target.y - location.y) <= 1;
  const cells = Array.from({ length: side*side }, (_, index) => ({
    world: location.world,
    x: location.x + (index % side) - Math.floor(side/2),
    y: location.y + Math.floor(index / side) - Math.floor(side/2),
  }));
  const selected = detail?.world === location.world ? detail : targetNearby ? target : location;
  const town = townAt(selected);
  const selectedKey = addressKey(selected);
  const rumor = s.frontier.rumors[selectedKey];
  const observed = s.knownTowns[selectedKey];
  const rumors = Object.values(s.frontier.rumors).filter((place) => place.world === location.world);
  const direction = DIRECTIONS.findIndex((_, index) =>
    sameAddress(atOffset(location, index), selected),
  );
  const pins = Object.entries(s.frontier.marks).flatMap(([key,note])=>{
    const place=s.knownTowns[key] ?? s.frontier.rumors[key];
    if(!place||place.world!==location.world)return [];
    const distance=Math.abs(place.x-location.x)+Math.abs(place.y-location.y);
    return [{key,place,distance,label:note.label}];
  }).sort((a,b)=>a.distance-b.distance);
  const guide=pins.find(pin=>pin.key===selectedKey)??(detail&&detail.world===location.world&&!sameAddress(detail,location)&&(!nearby||Math.abs(detail.x-location.x)+Math.abs(detail.y-location.y)>1)?{distance:Math.abs(detail.x-location.x)+Math.abs(detail.y-location.y)}:undefined);
  const dx=selected.x-location.x,dy=selected.y-location.y;
  const turn=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
  const nextStop=atOffset(location,turn);
  const preview=guide?routePreview(location,selected,wide?7:2):[];
  const gate = worldCode(code);
  const ownWorld = realmName(location.world);
  const currentRealmTownCount = Object.values(s.knownTowns).filter(
    (place) => place.world === location.world,
  ).length;
  const [continent,setContinent]=useState(false);
  const [city,setCity]=useState(false);
  const openCurrentTown=()=>onTownArrival?onTownArrival(0):setCity(true);
  const worldViewport=useRef<HTMLDivElement>(null);
  const atlasCompactMedia='(orientation:portrait) and (max-width:700px), (orientation:landscape) and (max-height:540px)';
  const [compactAtlas,setCompactAtlas]=useState(()=>typeof window!=='undefined'&&window.matchMedia(atlasCompactMedia).matches);
  React.useEffect(()=>{
    const media=window.matchMedia(atlasCompactMedia),update=()=>setCompactAtlas(media.matches);
    media.addEventListener('change',update);return ()=>media.removeEventListener('change',update);
  },[]);
  // The world art still fills the complete stage. Fit nearby town targets
  // to the remaining safe rectangle so every town can be tapped even when
  // translated action labels or route progress change the corner HUD size.
  React.useLayoutEffect(()=>{
    const root=worldViewport.current;
    const layer=root?.querySelector<HTMLElement>('.sa-nearby,.sa-atlas-viewport');
    const pad=root?.querySelector<HTMLElement>('.sa-world-move');
    const commands=root?.querySelector<HTMLElement>('.sa-travel-actions');
    if(!layer||!pad||!commands)return;
    const fit=()=>{
      const board=layer.getBoundingClientRect(),left=pad.getBoundingClientRect(),right=commands.getBoundingClientRect();
      if(board.width<=0||board.height<=0)return;
      const reserveL=Math.max(0,left.right-board.left+5),reserveR=Math.max(0,board.right-right.left+5);
      const reserveB=Math.max(0,board.bottom-Math.min(left.top,right.top)+5);
      // Portrait has usable height above the controls. Landscape has usable
      // width between them, even on the shortest supported phone.
      const sideSpace=board.width-reserveL-reserveR;
      const upperSpace=board.height-reserveB;
      const useSides=sideSpace>=108&&(board.width>board.height||upperSpace<140);
      if(!nearby){
        const head=root?.querySelector<HTMLElement>('.sa-map-board>.sa-section-row')?.getBoundingClientRect();
        const compactLandscape=window.matchMedia('(orientation:landscape) and (max-height:540px)').matches;
        layer.style.setProperty('--atlas-safe-left',compactLandscape?Math.max(reserveL,(head?.right??board.left)-board.left+5)+'px':'0px');
        layer.style.setProperty('--atlas-safe-right',compactLandscape?reserveR+'px':'0px');
        layer.style.setProperty('--atlas-safe-bottom',compactLandscape?'0px':reserveB+'px');
        const grid=layer.querySelector<HTMLElement>('.sa-atlas');
        if(grid){
          // Center once when expanding or entering a different map. Refit
          // the viewport even if its element dimensions did not change, but
          // do not reset the player's intentional pan when choosing a tile.
          const center=addressKey(location);
          if(wide&&grid.dataset.atlasFocus!==center){
            grid.dataset.atlasFocus=center;
            grid.scrollLeft=(grid.scrollWidth-grid.clientWidth)/2;
            grid.scrollTop=(grid.scrollHeight-grid.clientHeight)/2;
          }else if(!wide)delete grid.dataset.atlasFocus;
        }
        return;
      }
      layer.style.setProperty('--near-safe-left',useSides?reserveL+'px':'0px');
      layer.style.setProperty('--near-safe-right',useSides?reserveR+'px':'0px');
      layer.style.setProperty('--near-safe-bottom',useSides?'0px':Math.min(reserveB,Math.max(0,board.height-110))+'px');
    };
    fit();
    const observer=new ResizeObserver(fit);
    observer.observe(layer);observer.observe(pad);observer.observe(commands);
    window.addEventListener('resize',fit);
    return ()=>{observer.disconnect();window.removeEventListener('resize',fit);};
  },[nearby,wide,city,trail,continent,selectedKey,compactAtlas,location]);
  if(city)return <Plaza key={addressKey(location)} state={s} t={t} send={send} direct lesson={lesson} leave={()=>setCity(false)}/>;
  if(trail)return <Trail key={addressKey(location)} cross={dir=>{
    const next=atOffset(location,dir);
    if(travel(dir)){
      setDetail(null);
      if(!onTownArrival)enterTrail(Math.abs(next.x+2*next.y+dayAt(s.time))%3===0?'event':'manual');
    }
  }} state={s} send={send} t={t} lesson={lesson} resume={mapTrailResume} remember={rememberTrail} leave={()=>{rememberTrail?.(null);setMapTrailResume(null);if(outpostVisitHere(s))send({type:'road-outpost',operation:'leave',revision:s.revision});if(surfaceTripHere(s))send({type:'leave-surface'});if(landmarkTrailHere(s))send({type:'leave-landmark'});if(ecologyTrailHere(s))send({type:'leave-ecology'});if(travelerTrailHere(s))send({type:'leave-traveler'});if(shelterTrailHere(s))send({type:'leave-shelter'});if(riverTrailHere(s))send({type:'leave-river'});enterTrail(null);if(onTownArrival&&(pendingArrival!==null||pendingTownArrival!=null||trail==='event')){onTownArrival(pendingArrival??pendingTownArrival??0);setPendingArrival(null)}}} event={trail==='event'}/>;
  if(continent)return <Continent s={s} t={t} initial={selected} remember={a=>{setDetail(a);setMark(s.frontier.marks[addressKey(a)]?.label??'')}} travel={travel} hours={a=>travelHours(s,a)}
    city={openCurrentTown} explore={()=>enterTrail('manual')} leave={a=>{
      setDetail(a);setMark(s.frontier.marks[addressKey(a)]?.label??'');setContinent(false);
      if(!sameAddress(a,location)){setLocal(false);expand(7)}
    }}/>;
  return (
    <div className="sa-travel-screen" data-world-map={nearby?'nearby':'atlas'} ref={worldViewport}>
      <section className="sa-panel sa-map-board">
        <div className="sa-section-row">
          <h1>
            <Compass size={22} />
            {t(ownWorld)}
          </h1>
          <span className="sa-gold">
            {t(['訪れた町', 'Towns visited'])} {currentRealmTownCount}
          </span>
          <div className="sa-atlas-switch">
          <button type="button" data-open-continent="" onClick={()=>setContinent(true)}>{t(['大陸図','Continent','たいりくず'])} 81×81</button>
          <button type="button" data-enter-trail="" title={t(OUTPOSTS[townAt(location).biome].title)} onClick={()=>enterTrail('manual')}>{t(['周辺探索','Explore here','まわりを たんけん'])}</button>
          {!nearby&&<button type="button" data-world-scale={side} onClick={()=>expand(wide?2:7)}>{wide?'5 × 5':'15 × 15'}</button>}
          {!missing && <button type="button" onClick={()=>{
            if(!nearby) {setDetail(location);setMark(s.frontier.marks[addressKey(location)]?.label ?? '');}
            setLocal(!local);
          }}>{nearby ? t(['広域地図','Atlas','こういきちず']) : t(['周辺の町','Nearby towns','まわりの まち'])}</button>}
          </div>
        </div>
        <div className={nearby?'sa-nearby-viewport':'sa-atlas-viewport'}>
        <div className={nearby?'sa-nearby':'sa-atlas'} data-atlas-size={nearby?undefined:side} style={wide?{display:'grid',gridTemplateColumns:'repeat(15,minmax(42px,1fr))',gridTemplateRows:'repeat(15,50px)',overflow:'auto',gap:1}:undefined} role="group" aria-label={t(['世界地図', 'World map'])}>
          {cells.map((cell) => {
            const key = addressKey(cell);
            const here = sameAddress(cell, location);
            const sequence=preview.indexOf(cell.x+','+cell.y)+1;
            const rumored = Boolean(s.frontier.rumors[key]);
            const known = here || Boolean(s.knownTowns[key]) || rumored;
            const near = Math.abs(cell.x - location.x) + Math.abs(cell.y - location.y) === 1;
            if(nearby && !near && !here)return null;
            const place = townAt(cell);
            const marked = target && sameAddress(target, cell) && (known || near);
            const tripMarked=!expedition&&marked&&!!s.companionTrip;
            const researched = Boolean(s.fieldwork.histories[key]);
            const outpostBatch=s.fieldwork.outposts?.[place.biome];
            const outpostPending=outpostBatch?.collectedAt===undefined&&outpostBatch&&addressKey(outpostBatch.place)===key;
            const label =
              (marked
                ? t(tripMarked?['二人旅の目的地','Shared journey destination','ふたりたびの もくてきち']:['遠征の目的地', 'Expedition destination', 'えんせいの もくてきち']) + ' · '
                : '') +
              t(place.name) +
              ' · ' +
              cell.x +
              ', ' +
              cell.y +
              (researched
                ? ' · ' + t(['刻印を発見済み', 'Inscriptions found', 'こくいんを はっけんずみ'])
                : '');
            return (
              <button
                type="button"
                key={key}
                className={nearby?'sa-town-piece':'sa-map-tile'}
                style={{...wide?{padding:0,position:'relative',overflow:'hidden',minWidth:0,minHeight:0}: {},...(sequence?{outline:sequence===1?'3px solid #f7d77d':'2px dashed #9cdcca',outlineOffset:'-3px'}:{}),...nearby?{
                  left:'calc(var(--near-safe-left, 0px) + (100% - var(--near-safe-left, 0px) - var(--near-safe-right, 0px)) * '+((50+31*((cell.x-location.x)-(cell.y-location.y)))/100)+')',
                  top:'calc((100% - var(--near-safe-bottom, 0px)) * '+((50+24*((cell.x-location.x)+(cell.y-location.y)))/100)+')',
                }:{}}}
                data-known={known || near || undefined}
                data-biome={known || near ? place.biome : undefined}
                data-civic-road-link={near&&civicRoadActive(s,cell)||undefined}
                title={near&&civicRoadActive(s,cell)?t(['整備済み街道 −1時間','Maintained road −1 hour','ていれずみ −1じかん']):undefined}
                data-next-stop={guide?.distance && sameAddress(nextStop,cell) || undefined}
                data-here={here || undefined}
                data-expedition={marked&&!tripMarked || undefined}
                data-companion-destination={tripMarked||undefined}
                data-surveyed={researched || undefined}
                data-rumored={rumored || undefined}
                data-outpost-pending={outpostPending?true:undefined}
                aria-pressed={sameAddress(selected, cell)}
                disabled={!wide&&!known&&!near}
                aria-label={known || near || wide ? label+(outpostPending?' · '+t(s.time>=outpostBatch!.readyAt?['加工品の受取可能','Workshop pickup ready','かこうひんの うけとり できる']:['加工品を保管中','Workshop batch stored','かこうひんを ほかんちゅう']):'') : t(['未踏', 'Uncharted'])}
                onClick={() => {
                  setDetail(cell);
                  setMark(s.frontier.marks[key]?.label ?? '');
                }}
              >
                {wide&&<span aria-hidden="true" style={{position:'absolute',inset:0,backgroundImage:'url('+assetUrl('sprites/frontier-quarter/codex/webp/towns.webp')+')',backgroundSize:'300% 300%',backgroundPosition:(townFrame[place.biome]%3)*50+'% '+Math.floor(townFrame[place.biome]/3)*50+'%',opacity:known||near?1:.38}}/>}
                {nearby && <span className="sa-town-model" aria-hidden="true">
                  <img alt="" onError={()=>setMissing(true)} src={assetUrl('sprites/frontier-quarter/codex/webp/towns.webp')}
                    style={{left:-(townFrame[place.biome]%3)*100+'%',top:-Math.floor(townFrame[place.biome]/3)*100+'%'}}/>
                </span>}
                {outpostPending&&<span className="sa-outpost-map-pin" aria-hidden="true" title={t(s.time>=outpostBatch!.readyAt?['受取可能','Ready','うけとり できる']:['加工中','Processing','かこうちゅう'])}><Hammer size={10}/></span>}
                {wide ? <span style={{position:'relative',background:'#101e29bd'}}>{here||s.frontier.marks[key]?<MapPin size={16}/>:sequence||null}</span> : here ? (
                  <MapPin size={18} />
                ) : known || near ? (
                  <span>
                    {marked ? (
                      <Compass size={12} aria-hidden="true" />
                    ) : s.frontier.marks[key] ? (
                      <MapPin size={12} aria-hidden="true" />
                    ) : researched || rumored ? (
                      <BookOpen size={12} aria-hidden="true" />
                    ) : null}
                    {t(place.name)}
                  </span>
                ) : (
                  <span aria-hidden="true">·</span>
                )}
                {!nearby && !wide && (here || near) && (
                  <small>
                    {cell.x}, {cell.y}
                  </small>
                )}
              </button>
            );
          })}
        </div>
        </div>
      </section>
      <div className="sa-world-move"><FieldPad t={t} tag="road-step" repeat={false} enabled={!panel} move={d=>{if(travel(d)){setDetail(null);setMark('')}}}
             tip={d=>t(townAt(atOffset(location,d)).name)+' · '+travelHours(s,atOffset(location,d))+'h'}/></div>
      <section className="sa-panel sa-travel-actions" style={{minHeight:0,maxHeight:"100%",overflow:"auto"}}>
        <div className="sa-inline" style={{flexWrap:'wrap'}}>
          <button type="button" data-map-city="" onClick={openCurrentTown}>{t(['市街を歩く','Walk the city','まちを あるく'])}</button>
        </div>
        <div className="sa-atlas-place">
          <div className="sa-atlas-visit">
            <strong>
              {t(town.name)} · {selected.x}, {selected.y}
            </strong>
            <small>
              {t(FACTIONS[town.biome].name)} · {t(standingName(standing(s, town.biome)))}
            </small>
            {s.fieldwork.outposts?.[town.biome]&&s.fieldwork.outposts[town.biome]!.collectedAt===undefined&&addressKey(s.fieldwork.outposts[town.biome]!.place)===selectedKey&&<small data-outpost-atlas={town.biome}>{t(OUTPOSTS[town.biome].title)}{s.fieldwork.outposts?.[town.biome]?.collectedAt===undefined&&s.fieldwork.outposts?.[town.biome]&&addressKey(s.fieldwork.outposts[town.biome]!.place)===selectedKey?' · '+t(s.time>=s.fieldwork.outposts[town.biome]!.readyAt?['受取可能','Ready for pickup','うけとり できる']:['加工中','Processing','かこうちゅう']):''}</small>}
            {s.frontier.marks[selectedKey] && <small>{s.frontier.marks[selectedKey].label}</small>}
          </div>
          {guide && guide.distance>0 ? (
            <button type="button" data-follow-pin={guide.distance} className="sa-primary"
              onClick={()=>travel(turn)}>
              {t(DIRECTIONS[turn])} · {travelHours(s,nextStop)}h · {t(['残り','Left','のこり'])} {guide.distance}
            </button>
          ) : direction >= 0 ? (
            <button
              type="button"
              className="sa-primary"
              onClick={() => {
                if (travel(direction)) setDetail(null);
              }}
            >
              {t(['ここへ向かう', 'Travel here'])} · {travelHours(s, selected)}h
            </button>
          ) : (
            <span>
              {sameAddress(selected, location)
                ? t(['現在地', 'You are here'])
                : t(['街道をたどって移動', 'Follow the roads to reach it'])}
            </span>
          )}
        </div>
        <div className="sa-inline">
          {!nearby&&compactAtlas?<button type="button" data-atlas-tools="" onClick={()=>setPanel('map-tools')}>
            {t(['地図メニュー','Map tools','ちず メニュー'])}
          </button>:<>
          <RegionDepartureButton s={s} t={t} send={send}/>
          <button type="button" onClick={() => setPanel('roads')}>
            {t(['街道と目印', 'Roads and notes', 'かいどうと めじるし'])}
          </button>
          <button type="button" onClick={() => setPanel('realms')}>
            {t(['別の世界へ', 'Cross into another realm', 'べつの せかいへ'])}
          </button></>}
        </div>
      </section>
      {panel && (
        <ScreenDialog
          title={t(
            panel === 'map-tools' ? ['地図メニュー','Map tools','ちず メニュー'] : panel === 'roads'
              ? ['街道と目印', 'Roads and notes', 'かいどうと めじるし']
              : ['別の世界へ', 'Cross into another realm', 'べつの せかいへ'],
          )}
          t={t}
          close={() => setPanel(null)}
        >
          {panel === 'map-tools'? <div className="sa-stack">
            <button type="button" onClick={()=>setPanel('roads')}>{t(['街道と目印','Roads and notes','かいどうと めじるし'])}</button>
            <button type="button" onClick={()=>setPanel('realms')}>{t(['別の世界へ','Cross into another realm','べつの せかいへ'])}</button>
            <RegionDeparture s={s} t={t} send={send}/>
          </div>:panel === 'roads' ? (
            <div className="sa-stack">
              {pins.length>0&&<label className="sa-field">
                <span>{t(['目印への道案内','Directions to a pin','めじるしへの みちあんない'])}</span>
                <select data-pin-list="" value="" onChange={e=>{
                  const pin=pins.find(p=>p.key===e.target.value);
                  if(pin){setDetail(pin.place);setMark(pin.label);setPanel(null)}
                }}>
                  <option value="">{t(['行き先を選ぶ','Choose destination','いきさきを えらぶ'])}</option>
                  {pins.map(p=><option key={p.key} value={p.key}>{p.label} · {p.place.x}, {p.place.y} · {p.distance}</option>)}
                </select>
              </label>}
              {(observed || rumor) && (
                <form
                  className="sa-inline sa-map-mark"
                  onSubmit={(event) => {
                    event.preventDefault();
                    send({
                      type: 'field',
                      operation: { kind: 'mark', place: selected, label: mark },
                    });
                  }}
                >
                  <label className="sa-field">
                    <span>{t(['地図にメモ', 'Map note', 'ちずに メモ'])}</span>
                    <input
                      value={mark}
                      maxLength={42}
                      onChange={(event) => setMark(event.target.value)}
                    />
                  </label>
                  <button type="submit" disabled={!mark.trim() && !s.frontier.marks[selectedKey]}>
                    {t(['記録する', 'Save map note', 'きろくする'])}
                  </button>
                </form>
              )}
              {rumors.length > 0 && (
                <label className="sa-field sa-rumor-list">
                  <span>{t(['聞き取った史跡', 'Historic site leads', 'きいた しせき'])}</span>
                  <select
                    value={rumor ? selectedKey : ''}
                    onChange={(event) => {
                      const next = s.frontier.rumors[event.target.value];
                      setDetail(next ?? null);
                      setMark(next ? (s.frontier.marks[addressKey(next)]?.label ?? '') : '');
                    }}
                  >
                    <option value="">
                      {t(['行き先を選ぶ', 'Choose a destination', 'いきさきを えらぶ'])}
                    </option>
                    {rumors.map((place) => (
                      <option key={addressKey(place)} value={addressKey(place)}>
                        {t(townAt(place).name)} · {place.x}, {place.y}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="sa-road-list">
                {directionIcons.map((Icon, index) => {
                  const destination = atOffset(location, index);
                  const next = townAt(destination),
                    road = roadBetween(location, destination);
                  return (
                    <button
                      type="button"
                      key={index}
                      data-civic-relief-road={civicRoad===index?'':undefined}
                      style={civicRoad===index?{borderColor:'#a6d8b4',background:'#29423d'}:undefined}
                      onClick={() => {
                        if (travel(index)) {
                          setDetail(null);
                          setPanel(null);
                        }
                      }}
                    >
                      <Icon size={16} />
                      <span>
                        {t(DIRECTIONS[index])} · {t(next.name)}
                        <small>
                          {t(road.name)} · {travelHours(s, destination)}h
                        </small>
                        {civicRoad===index&&<small className="sa-gold">{t(['地域互助便の指定街道','Designated civic relief road','ちいき ごじょびんの かいどう'])}</small>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="sa-stack">
              <p className="sa-hint">
                {t([
                  '世界コードで新しい世界を開きます。同じコードへ戻ると、以前の旅の記録が残っています。',
                  'Open a realm with a world code. Return to the same code to find your previous discoveries.',
                ])}
              </p>
              <div className="sa-inline">
                <label className="sa-field">
                  <span>{t(['世界コード', 'World code'])}</span>
                  <input
                    value={code}
                    maxLength={28}
                    onChange={(event) => setCode(event.target.value)}
                    autoComplete="off"
                    placeholder={t(['例・星雲の海', 'e.g. star-sea'])}
                  />
                </label>
                <button type="button" onClick={() => setCode(freshWorldCode())}>
                  {t(['生成', 'Generate'])}
                </button>
                <button
                  className="sa-primary"
                  type="button"
                  disabled={!gate || gate === s.location.world}
                  onClick={() => {
                    if (send({ type: 'gate', world: gate })) {
                      setCode('');
                      setDetail(null);if(onTownArrival)onTownArrival(0);
                    }
                  }}
                >
                  {t(['渡る', 'Cross'])}
                </button>
              </div>
              <div className="sa-world-list">
                {!sameAddress(s.location, s.homeGate) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (send({ type: 'return-home' })) {setDetail(null);if(onTownArrival)onTownArrival(0);}
                    }}
                  >
                    <strong>{t(['本拠地へ帰る', 'Return to your home base'])}</strong>
                    <small>{t(townAt(s.homeGate).name)}</small>
                  </button>
                )}
                {Object.entries(s.gates)
                  .filter(([world]) => world !== s.location.world)
                  .map(([world, arrival]) => (
                    <button
                      type="button"
                      key={world}
                      onClick={() => {
                        if (send({ type: 'gate', world })) {setDetail(null);if(onTownArrival)onTownArrival(0);}
                      }}
                    >
                      <strong>{t(realmName(world))}</strong>
                      <small>
                        {world} · {t(townAt(arrival).name)}
                      </small>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </ScreenDialog>
      )}
    </div>
  );
}

const WORK_ICONS = {
  work: Hammer,
  gather: Leaf,
  fish: Leaf,
  practice: BookOpen,
  performance: Sparkles,
  forage: Leaf,
} as const;
const costList = (cost: Partial<Goods>, t: Local) =>
  GOOD_IDS.flatMap((good) => (cost[good] ? [t(GOODS[good].name) + ' ×' + cost[good]] : [])).join(
    ' · ',
  );

function RegionalKitchen({ state: s, send, t }: PanelProps) {
  const dishes = MEAL_IDS.filter((id) => knowsMeal(s, id) || (s.journey.meals[id] ?? 0) > 0);
  const meal = s.journey.meal;
  const current = meal && meal.until > s.time ? mealRecipe(meal.id) : null;
  return (
    <div className="sa-kitchen">
      {meal && current && <p className="sa-meal-active"><Sparkles size={16} aria-hidden="true" />
        <span><strong>{t(current.name)} · {meal.until - s.time}h</strong><small>{t(current.benefit)}</small></span>
      </p>}
      <details className="sa-blueprints">
        <summary>{t(['郷土料理を作る', 'Cook regional dishes', 'ふるさとの りょうりを つくる'])} · {dishes.length}/{MEAL_IDS.length}</summary>
        <p className="sa-hint">{t(['旅先の町で覚えられます。地方の遠征を報告すると、その料理をどこでも作れます。', 'Learn dishes in local towns. Complete a region’s expedition to cook its dishes anywhere.', 'その ちほうの まちで おぼえます。えんせいを ほうこくすると どこでも つくれます。'])}</p>
        <p className="sa-hint" data-tasting-progress={Object.keys(s.journey.tasting??{}).length}>{t(['郷土料理の試食会','Regional tasting','ふるさとの ししょくかい'])} · {Object.keys(s.journey.tasting??{}).length}/{MEAL_IDS.length}<br/>{t(['地元の料理1食を12時に宿主へ提供。一日一品、初回のみ評判+1・XP+3・その料理をどの町でも作れるようになります。','At noon, offer one local dish to the innkeeper. One per day; first tasting grants +1 standing, +3 XP and unlocks cooking that recipe anywhere.','12じに その ちほうの りょうり1しょくを やどの ひとに。1にち1しな。はじめてで ひょうばん＋1、XP＋3、どこでも つくれる。'])}</p>
        <div className="sa-dish-list">
          {dishes.map((id) => {
            const recipe = mealRecipe(id);
            const portions = s.journey.meals[id] ?? 0;
            return (
              <article key={id} className="sa-dish" data-dish={id}>
                <img src={art('expedition/' + mealArt(id))} alt="" loading="lazy" />
                <div><strong>{t(recipe.name)} · ×{portions}</strong><small>{t(recipe.benefit)} · {recipe.hours}h</small><small>{costList(recipe.cost, t)}</small></div>
                <div className="sa-inline">
                  <button type="button" disabled={!knowsMeal(s, id) || portions >= 20 || !affordable(s, recipe.cost)} onClick={() => send({ type: 'cook-dish', id })}>{t(['作る', 'Cook', 'つくる'])} · 1h · +{mealPortions(s,id)}</button>
                  <button type="button" disabled={!portions || !canEat(s)} onClick={() => send({ type: 'eat-dish', id })}>{t(['食べる', 'Eat', 'たべる'])}</button>
                  {s.journey.tasting?.[id]?<small data-tasting-filed={id}>{t(['試食会済み・持ち帰りレシピ','Tasting certified · portable recipe','ししょくずみ・もちかえり レシピ'])}</small>:<button data-tasting-submit={id} type="button" disabled={!tastingAvailable(s,id)} onClick={()=>send({type:'file-tasting',id,revision:s.revision})}>{t(['試食会に出す','Offer tasting','ししょくかいに だす'])} · 1h</button>}
                </div>
              </article>
            );
          })}
        </div>
      </details>
    </div>
  );
}

const LIFE_PANELS = {
  work: ['仕事', 'Work', 'しごと'],
  meals: ['食事', 'Meals', 'しょくじ'],
  home: ['住まい', 'Home', 'すまい'],
  market: ['市場', 'Market', 'いちば'],
  craft: ['工房', 'Workshop', 'こうぼう'],
} satisfies Record<string, Text>;

export function LifePanel({ state: s, send, t, lesson, destination, guideCity }: PanelProps & { lesson: () => void; destination?:LifeDestination; guideCity?:(id:string)=>void }) {
  const initial=destination==='home-visits'?'home':destination==='ledger'?'market':destination??'work';
  const [panel, setPanel] = useState<keyof typeof LIFE_PANELS>(initial);
  const workspace=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!destination)return;
    setPanel(initial);
    if(destination!=='home-visits'&&destination!=='ledger')return;
    const frame=requestAnimationFrame(()=>{
      const details=workspace.current?.querySelector<HTMLDetailsElement>(destination==='home-visits'?'[data-home-visit-panel]':'[data-facility-ledger]');
      if(!details)return;
      details.open=true;
      details.scrollIntoView({block:'start'});
      details.querySelector('summary')?.focus({preventScroll:true});
    });
    return ()=>cancelAnimationFrame(frame);
  },[destination,initial]);
  const home = ownDwelling(s);
  const harvest = nextHarvest(s);
  const days = dayAt(s.time);
  return (
    <div className="sa-workspace" ref={workspace}>
      <PanelNavigation
        labels={LIFE_PANELS}
        current={panel}
        select={setPanel}
        t={t}
        name={['暮らしの項目', 'Town life panels', 'くらしの こうもく']}
      />
      <div className="sa-workspace-body" key={panel}>
        {guideCity&&<section className="sa-panel" data-life-city-guide>
          <strong>{t(['町の現地へ案内','Guide to the actual town site','まちの ばしょへ あんない'])}</strong>
          <div className="sa-inline" style={{flexWrap:'wrap'}}>{(panel==='work'?[['grower',['仕事受付へ','To work desk','しごとばへ']],['reader',['学習施設へ','To study desk','がくしゅうしせつへ']],['garden',CITY_UTILITIES.garden.title],['fishing',CITY_UTILITIES.fishing.title],['square',['広場','Square','ひろば']]]:panel==='meals'?[['inn',['宿','Inn','やど']],['dining',['食堂','Dining hall','しょくどう']],['well',CITY_UTILITIES.well.title]]:panel==='home'?[['player-home',['自宅・売地','Home / land','じぶんの いえ・とち']],['bench',CITY_UTILITIES.bench.title],['inn',['宿','Inn','やど']]]:panel==='market'?[['market',['交易所','Trading post','こうえきじょ']]]:[['smith',['工房','Workshop','こうぼう']],['player-home',['自宅工房','Home workshop','いえの こうぼう']]]).map(([id,label])=><button key={id as string} data-life-guide={id as string} onClick={()=>guideCity(id as string)}>{t(label as Text)}</button>)}</div>
          <small>{t(['下の操作は従来の町内ショートカットです。現地で遊ぶ場合は上から案内を選べます。','The controls below are the legacy town-wide shortcuts. Choose a destination above to walk there.','したの ボタンは まちの べんりな きゅうメニュー。うえで いきさきを えらべるよ。'])}</small>
        </section>}
        {panel === 'work' && (
          <section className="sa-panel">
            <h2>
              <Sun size={19} />
              {t(['町で過ごす', 'Life in town', 'まちで すごす'])}
            </h2>
            <div className="sa-action-list">
              {(Object.keys(WORK_ICONS) as Array<keyof typeof WORK_ICONS>).map((activity) => {
                const { name, hours } = ACTIVITIES[activity];
                const Icon = WORK_ICONS[activity];
                return (
                  <button
                    type="button"
                    key={activity}
                    disabled={!canActivity(s, activity as LifeActivity)}
                    onClick={() => send({ type: 'life', activity })}
                  >
                    <Icon size={16} />
                    <span>{t(name)}</span>
                    <small>{activityHours(s, hours)}h</small>
                  </button>
                );
              })}
              <button type="button" disabled={s.inspirationLessonDay === days} onClick={lesson}>
                <BookOpen size={16} />
                <span>{t(['学園の復習', 'Review a lesson', 'がくえんの ふくしゅう'])}</span>
                <small>{t(['任意', 'Optional'])}</small>
              </button>
            </div>
            <BardStagePanel s={s} t={t} send={send}/>
          </section>
        )}
        {panel === 'meals' && (
          <section className="sa-panel">
            <h2>
              <Utensils size={19} /> {t(['食事', 'Meals', 'しょくじ'])}
            </h2>
            <p className="sa-hint">
              {t([
                '一日に一食。空腹が続くと体力と集中が減り、移動や判定に響きます。',
                'Eat once per day. Ongoing hunger drains HP and Focus, slows travel and makes checks harder.',
                'いちにち いっしょく。くうふくが つづくと たいりょくと しゅうちゅうが へります。',
              ])}
            </p>
            {hungerPenalty(s) > 0 && (
              <p className="sa-hunger" data-hungry="true">
                {t([
                  '空腹が解消するまで回復しづらい状態です。',
                  'Recovery is weaker until you eat.',
                  'たべるまで かいふくしづらい じょうたいです。',
                ])}
              </p>
            )}
            <div className="sa-action-list">
              <button
                type="button"
                disabled={!s.goods.ration || !canEat(s)}
                onClick={() => send({ type: 'use', good: 'ration' })}
              >
                <span>
                  {t(['携行する弁当を食べる', 'Eat a packed meal', 'おべんとうを たべる'])}
                </span>
                <small>×{s.goods.ration}</small>
              </button>
              <button
                type="button"
                disabled={s.gold < innMealPrice(s) || !canEat(s)} data-inn-meal-price={innMealPrice(s)}
                onClick={() => send({ type: 'inn-meal',quote:innMealPrice(s) })}
              >
                <span>
                  {t([
                    '宿で温かい食事を取る',
                    'Get a hot meal at the inn',
                    'やどで あたたかい しょくじを とる',
                  ])}
                </span>
                <small>{innMealPrice(s)} G · 1h {innMealPrice(s)<INN_MEAL_PRICE&&<span data-civic-meal-saving>{t(['共同運営','Civic rate','きょうどう うんえい'])} −{INN_MEAL_PRICE-innMealPrice(s)} G</span>}</small>
              </button>
            </div>
            <RegionalKitchen state={s} send={send} t={t} />
          </section>
        )}
        {panel === 'home' && (
          <section className="sa-panel">
            <h2>
              <Home size={19} />
              {t(['住まいと庭', 'Home and garden', 'すまいと にわ'])}
            </h2>
            {home ? (
              <>
                <HomeVisitPanel home={home} s={s} send={send} t={t}/>
                <HomeLodgingPanel home={home} s={s} send={send} t={t}/>
                <HomeShopPanel home={home} s={s} send={send} t={t}/>
                <PlotBuilder home={home} s={s} send={send} t={t}/>
                <p>
                  {t(['作業場', 'Workshop'])} Lv. {home.level} · {t(['畑', 'Plots'])}{' '}
                  {home.planted.length}/{home.level * 2}
                </p>
                {home.planted.length > 0 && (
                  <p className="sa-hint">
                    {harvest
                      ? t(['収穫できる区画', 'Ready to harvest']) + ' ' + harvest
                      : t(['次の収穫まで', 'Next harvest in']) +
                        ' ' +
                        (Math.min(...home.planted) - s.time) +
                        'h'}
                  </p>
                )}
                <div className="sa-action-list">
                  <button type="button" onClick={() => send({ type: 'rest', rest: 'home' })}>
                    <Moon size={16} />
                    {t(['家で眠る', 'Sleep at home'])}
                  </button>
                  <button
                    type="button"
                    disabled={sameAddress(s.location, s.homeGate)}
                    onClick={() => send({ type: 'set-home' })}
                  >
                    <MapPin size={16} />
                    {sameAddress(s.location, s.homeGate)
                      ? t(['本拠地', 'Home base'])
                      : t(['ここを本拠地にする', 'Make this your home base'])}
                  </button>
                  <button
                    type="button"
                    disabled={!s.goods.seed || home.planted.length >= home.level * 2}
                    onClick={() => send({ type: 'build', mode: 'plant' })}
                  >
                    <Leaf size={16} />
                    {t(['種をまく', 'Plant seeds'])} · {t(GOODS.seed.name)} ×1
                  </button>
                  <button
                    type="button"
                    disabled={!harvest}
                    onClick={() => send({ type: 'build', mode: 'harvest' })}
                  >
                    <Leaf size={16} />
                    {t(['収穫する', 'Harvest'])}
                  </button>
                  <button
                    type="button"
                    disabled={
                      home.level >= MAX_HOME_LEVEL ||
                      s.gold < home.level * 24 ||
                      s.goods.timber < home.level * 2 ||
                      !s.goods.ore
                    }
                    onClick={() => send({ type: 'build', mode: 'upgrade' })}
                  >
                    <Hammer size={16} />
                    {t(['作業場を広げる', 'Upgrade workshop'])}
                    <small>
                      {home.level < MAX_HOME_LEVEL
                        ? home.level * 24 +
                          ' G · ' +
                          costList({ timber: home.level * 2, ore: 1 }, t)
                        : t(['最大', 'Max'])}
                    </small>
                  </button>
                </div>
                <details className="sa-blueprints" open>
                  <summary>
                    {t([
                      '拠点に設備を建てる',
                      'Build base facilities',
                      'きょてんに せつびを たてる',
                    ])}
                  </summary>
                  <div className="sa-action-list">
                    {IMPROVEMENTS.map((id) => {
                      const plan = BUILDINGS[id],
                        built = hasImprovement(s, id);
                      return (
                        <button
                          type="button"
                          key={id}
                          disabled={built || home.level < plan.level || !affordable(s, plan.cost)}
                          onClick={() => send({ type: 'build-improvement', improvement: id })}
                        >
                          <span>
                            <strong>{t(plan.name)}</strong>
                            <small>{t(plan.benefit)}</small>
                          </span>
                          <small>
                            {built
                              ? t(['設置済み', 'Built', 'せっちずみ'])
                              : (home.level < plan.level ? 'Lv. ' + plan.level + ' · ' : '') +
                                costList(plan.cost, t)}
                          </small>
                        </button>
                      );
                    })}
                  </div>
                </details>
              </>
            ) : (
              <div className="sa-action-list">
                <button
                  type="button"
                  disabled={!affordable(s, HOUSE_MATERIALS)}
                  onClick={() => send({ type: 'build', mode: 'raise' })}
                >
                  <span>
                    {t([
                      '素材で家を建てる',
                      'Build a house from materials',
                      'そざいで いえを たてる',
                    ])}
                  </span>
                  <small>{costList(HOUSE_MATERIALS, t)} · 5h</small>
                </button>
                <button
                  type="button"
                  disabled={s.gold < homePrice(s)}
                  onClick={() => send({ type: 'build', mode: 'buy' })}
                >
                  <Home size={16} />
                  {t(['庭付きの家を買う', 'Buy a house with a garden'])} · {homePrice(s)} G
                </button>
              </div>
            )}
            <div className="sa-section-row">
              <button type="button" onClick={() => send({ type: 'rest', rest: 'bench' })}>
                <Sun size={16} />
                {t(['ベンチで休む', 'Rest on a bench'])} · 2h
              </button>
              <button
                type="button"
                disabled={s.gold < innRestPrice(s)} data-inn-rest-price={innRestPrice(s)}
                onClick={() => send({ type: 'rest', rest: 'inn',quote:innRestPrice(s) })}
              >
                <Moon size={16} />
                {t(['宿で眠る', 'Stay at the inn'])} · {innRestPrice(s)} G {innRestPrice(s)<INN_REST_PRICE&&<small data-civic-inn-saving>{t(['共同運営','Civic rate','きょうどう うんえい'])} −{INN_REST_PRICE-innRestPrice(s)} G</small>}
              </button>
            </div>
            <button type="button" data-town-wait-hour="" onClick={()=>send({type:'town-wait-hour',revision:s.revision})}>
              {t(['1時間待つ（回復なし）','Wait one hour (no recovery)','1じかん まつ（かいふくなし）'])}
            </button>
            <button
              className="sa-text-button"
              type="button"
              onClick={() => send({ type: 'rest', rest: 'bench', hours: 8 })}
            >
              {t(['8時間、時間を進める', 'Wait eight hours'])}
            </button>
          </section>
        )}
        {panel === 'market' && (
          <section className="sa-panel">
            <h2>
              <Leaf size={19} />
              {t(['市場', 'Market', 'いちば'])}
            </h2>
            <TradeList state={s} t={t} send={send}/>
            {(!home||destination==='ledger')&&<FacilityAccounts s={s} t={t}/>}
          </section>
        )}
        {panel === 'craft' && (
          <section className="sa-panel">
            <h2>
              <Hammer size={19} />
              {t(['料理・工房', 'Kitchen and workshop', 'りょうり・こうぼう'])}
            </h2>
            <WorkshopCatalog state={s} send={send} t={t}/>
          </section>
        )}
      </div>
    </div>
  );
}

const PEOPLE_PANELS = {
  districts: ['町の地区','Town districts','まちの ちく'],
  guide: ['町の手帳','Town daybook','まちの てちょう'],
  residents: ['住民', 'Residents', 'じゅうみん'],
  party: ['仲間と陣形', 'Party and formation', 'なかまと じんけい'],
} satisfies Record<string, Text>;

export function PeoplePanel({ state: s, send, t, startGuide=false, startDistricts=false, startParty=false, initialResidentId, showLife, showMap, interiorResident, meetResident, guideCity }: PanelProps & {startGuide?:boolean;startDistricts?:boolean;startParty?:boolean;initialResidentId?:string;interiorResident?:string;meetResident?:(id:string)=>void;showLife?:(destination:LifeDestination)=>void;showMap?:(address:Address)=>void;guideCity?:(id:string)=>void}) {
  const people = residentsAt(s.location);
  const [picked, setPicked] = useState(initialResidentId??people[0].id);
  const pickResident=(id:string)=>interiorResident?meetResident?.(id):setPicked(id);
  const [panel, setPanel] = useState<keyof typeof PEOPLE_PANELS>(startParty?'party':startDistricts?'districts':startGuide?'guide':'residents');
  const peopleWorkspace=useRef<HTMLDivElement>(null);
  const [route,setRoute]=useState<ResidentDestination|null>(null);
  const go=(target:GuideDestination)=>{
    if(target.type==='life'){showLife?.(target.target);return;}
    setPicked(target.id);setRoute(target.target);setPanel('residents');
  };
  useEffect(()=>{
    if(panel!=='residents'||!route)return;
    const frame=requestAnimationFrame(()=>{
      const selector=route==='talk'?'[data-resident-talk]':route==='wish'?'[data-resident-wish]':'.sa-resident-picker';
      const element=peopleWorkspace.current?.querySelector<HTMLElement>(selector);
      if(element){
        element.scrollIntoView({block:'center'});
        const button=element.matches('button')?element:element.querySelector<HTMLElement>('button:not(:disabled),select');
        if(button&&!button.matches(':disabled'))button.focus({preventScroll:true});
      }
      setRoute(null);
    });
    return ()=>cancelAnimationFrame(frame);
  },[panel,picked,route]);
  const [showStats, setShowStats] = useState(false);
  const subject = people.find((person) => person.id === (interiorResident??picked)) ?? people[0];
  const npcConversation=useResidentConversation(panel==='residents'?subject.id:undefined,t);
  const actualPlace=cityPeople(s).find(p=>p.resident.id===subject.id)?.place;
  const friend = s.friends[subject.id];
  const role = RESIDENT_ROLES[subject.role];
  const trust = friend?.trust ?? 0;
  const day = dayAt(s.time);
  const isFollower = s.followers.includes(subject.id);
  const routine = residentRoutine(subject, s.time);
  const present = isFollower || routine.present;
  const memory = residentStory(s, subject);
  const dailyMoments = friend?.dailyMoments ?? 0;
  const currentMoment = residentMoment(subject,s.time);
  const wish = residentWish(s.location,subject);
  const promise = friend?.wish;
  const affiliation = residentFaction(s.location, subject);
  const faction = FACTIONS[affiliation];
  const influence = standing(s, affiliation);
  return (
    <div className="sa-workspace sa-people" ref={peopleWorkspace}>
      {!interiorResident&&<PanelNavigation
        labels={PEOPLE_PANELS}
        current={panel}
        select={setPanel}
        t={t}
        name={['交流の項目', 'People panels', 'こうりゅうの こうもく']}
      />}
      {showStats && <ScreenDialog title={t(['住民の能力', 'Resident abilities', 'じゅうみんの のうりょく'])}
        t={t} close={() => setShowStats(false)}>
        <CompanionStats s={s} resident={subject} t={t} />
      </ScreenDialog>}
      <div className="sa-workspace-body" key={panel}>
        {panel==='districts'?<TownDistrictView s={s} t={t} visit={id=>go({type:'resident',id,target:'profile'})}/>:panel === 'guide' ? <TownDaybook s={s} t={t} go={go} showMap={showMap}/> : panel === 'residents' ? (
          <section className="sa-panel">
            {!interiorResident&&<label className="sa-field sa-resident-picker">
              <span>{t(['話す相手', 'Choose a resident', 'はなす あいて'])}</span>
              <select value={subject.id} onChange={(event) => setPicked(event.target.value)}>
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {t(person.name)} ·{' '}
                    {t(
                      s.followers.includes(person.id) || residentRoutine(person, s.time).present
                        ? ['話せる', 'Available', 'はなせる']
                        : ['不在', 'Away', 'ふざい'],
                    )}
                  </option>
                ))}
              </select>
            </label>}
            {guideCity&&!interiorResident&&actualPlace&&actualPlace!=='party'&&<div className="sa-inline"><button data-city-resident-route onClick={()=>guideCity(actualPlace==='home-shop'?'player-home':actualPlace)}>{t(['住人のいる場所へ案内','Guide to this resident','じゅうみんへ あんない'])}</button><small>{t(['下の操作は町内の旧ショートカットです。','The actions below are legacy town shortcuts.','したは まちの べんりな きゅうメニュー。'])}</small></div>}
            <div className="sa-npc-head">
              <ResidentPortrait role={subject.role} residentId={subject.id} />
              <div>
                <h2>{t(subject.name)}</h2>
                <p>{t(role.job)}</p>
                <ResidentIdentityView resident={subject} home={s.location} t={t}/>
                <p>
                  {isFollower
                    ? t(['同行中', 'Traveling with you', 'どうこうちゅう'])
                    : (actualPlace?t(cityPlaceTitle(s,actualPlace)):t(routine.activity)) +
                      ' · ' +
                      String(routine.until).padStart(2, '0') +
                      ':00 ' +
                      t(['日課切替', 'Routine changes', 'にっか きりかえ'])}
                </p>
                <b className="sa-gold">
                  {t(['親しさ', 'Trust'])} {trust}/8
                </b>
                <button type="button" className="sa-resident-abilities" onClick={() => setShowStats(true)}>
                  {t(['能力を見る', 'View abilities', 'のうりょくを みる'])}
                </button>
              </div>
            </div>
            <blockquote>
              {present
                ? t(residentDialogue(s,subject) ?? role.lines[Math.min(2, Math.floor(trust / 3))])
                : t([
                    '起きる時間を待つと会えます。',
                    'Come back after they wake up.',
                    'おきる じかんまで まつと あえます。',
                  ])}
            </blockquote>
            {subject.role==='keeper'&&<WildlifeWatchPanel s={s} keeper={subject} t={t} send={send}/>}
            {subject.role==='reader'&&<WeatherBulletinPanel s={s} reader={subject} t={t} send={send}/>}
            <section className="sa-memory" data-resident-journal>
              <h3>{t(['日々のひとこま','Everyday moments','ひびの ひとこま'])} <small>{MOMENTS.filter(m=>Boolean(dailyMoments&momentBit(m))).length}/3</small></h3>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}}>
                {MOMENTS.map(m=><div key={m} data-resident-moment={m} data-seen={Boolean(dailyMoments&momentBit(m))}
                  style={{padding:6,textAlign:'center',borderRadius:6,border:currentMoment===m?'1px solid var(--sa-gold)':'1px solid #78908a',fontSize:12}}>
                  <span aria-hidden="true">{dailyMoments&momentBit(m)?'✓':'○'} </span>{t(MOMENT_NAMES[m])}
                </div>)}
              </div>
              <p className="sa-hint">{dailyMoments===ALL_MOMENTS?t(['思い出完成！','Journal complete!','おもいで かんせい！']):t(['別の日に異なる時間を訪ね、思い出を集めよう。3つそろえるとひらめきを獲得。','Visit at different times on different days. Record all three moments for Inspiration.','べつの ひに ちがう じかんを たずねよう。3つで ひらめき。'])}</p>
            </section>
            <div className="sa-action-list">
              <button
                data-resident-talk
                type="button"
                disabled={!present || friend?.visitedDay === day}
                onClick={() => npcConversation.start(s,subject,'talk',()=>send({ type: 'social', id: subject.id, verb: 'talk' }))}
              >
                {t(['話す', 'Talk', 'はなす'])}
              </button>
              <button
                type="button"
                disabled={!present || friend?.offeredDay === day || !s.goods[role.gift]}
                onClick={() => npcConversation.start(s,subject,'gift',()=>send({ type: 'social', id: subject.id, verb: 'gift' }))}
              >
                {t(['贈り物', 'Give a gift'])}
                <small>{t(GOODS[role.gift].name)} ×1</small>
              </button>
              <button
                type="button"
                disabled={!present || friend?.offeredDay === day}
                onClick={() => npcConversation.start(s,subject,'assist',()=>send({ type: 'social', id: subject.id, verb: 'assist' }))}
              >
                {t(['仕事を手伝う', 'Help with work'])}
              </button>
              <button
                className="sa-primary"
                type="button"
                disabled={
                  !present || trust < 4 || isFollower || s.followers.length >= MAX_PARTY_SIZE - 1
                }
                onClick={() => npcConversation.start(s,subject,'recruit',()=>send({ type: 'social', id: subject.id, verb: 'recruit' }))}
              >
                {isFollower
                  ? t(['旅の仲間', 'In your party'])
                  : t(['旅に誘う', 'Invite to travel'])}
                <small>{t(COMPANION_ROLES[subject.role].copy)}</small>
              </button>
            </div>
            {(['glacier','sporegrove'] as const).map(kind=>{
              const work=localRegionWork(s,kind);
              if(!work||work.certifiedAt===undefined||!regionWorkReportTargets(kind,work).some(r=>r.id===subject.id))return null;
              const recipient=regionWorkReportTargets(kind,work).find(r=>r.id===work.report?.residentId);
              return <section key={kind} className="sa-memory" data-region-report-panel={kind}>
                <h3>{t(['探検報告','Expedition report','たんけん ほうこく'])} · {t(REGION_DEFS[kind].name)}</h3>
                <p>{t(REGION_WORK_COPY[kind][work.choice].title)}</p>
                {recipient?<p data-region-report-done>{t(['報告先','Reported to','ほうこくさき'])} {t(recipient.name)} · {t(['日','Day','にち'])} {dayAt(work.report!.at)}</p>:
                  <><p>{t(subject.role==='reader'?['記録係に調査の成果を伝える。','Share your findings with the local recorder.','きろくがかりに しらべた せいかを つたえる。']:['現場担当に整備の使い方を伝える。','Share how the work helps with the local specialist.','げんばの たんとうに せいびの つかいかたを つたえる。'])}</p>
                  <button type="button" data-region-report={kind} disabled={!regionWorkReportCanSend(s,kind,subject.id)} onClick={()=>npcConversation.startCustom(subject,'expedition-report',frontierResidentVoice(subject),regionWorkReportLines(kind,work,subject),()=>send({type:'region-report',kind,residentId:subject.id,revision:s.revision}))}>
                    {t(['成果を報告する','Report findings','せいかを ほうこくする'])} · 1h
                  </button><small>{t(['報告は整備ごとに一度。金品や親しさの追加報酬はありません。','One report per work. No extra money, supplies or trust.','ほうこくは せいびごとに 1かい。おかねや しなもの、したしさの ついかは ないよ。'])}</small></>}
                {recipient?.id===subject.id&&<div data-region-followup-town={regionFollowupStatus(work)}>
                  <strong>{t(regionFollowupCopy(kind,work))}</strong>
                  {work.followup?.publishedAt!==undefined?<p>{t(['町の案内が完成。探検地の整備画面から道筋を切り替えられます。','Town guide published. Change its route in the expedition work panel.','まちの あんないが かんせい。たんけんちで みちを きりかえられるよ。'])}</p>:work.followup?<button type="button" data-region-followup-publish={kind} disabled={!regionFollowupCanPublish(s,kind,subject.id)} onClick={()=>npcConversation.startCustom(subject,'expedition-followup',frontierResidentVoice(subject),regionFollowupLines(kind,work),()=>send({type:'region-followup-publish',kind,residentId:subject.id,revision:s.revision}))}>{t(['調査を町の案内にする','Publish the survey guide','ちょうさを まちの あんないに する'])} · 1h</button>:<p>{t(['翌日以降に同じ町から再出発し、金色の印で調査。無事帰ってから案内を作ろう。','Depart again on a later day, survey at the gold marker and return safely.','あすから おなじまちで しゅっぱつ、きんいろの しるしで ちょうさし、ぶじに かえろう。'])}</p>}
                </div>}
              </section>;
            })}
            {npcConversation.panel}
            <section className="sa-memory" data-resident-wish>
              <h3>{t(['ささやかな願い','A little wish','ささやかな ねがい'])} · {t(wish.title)}</h3>
              {promise?.completedAt!==undefined ? (
                <>
                  <strong className="sa-gold" data-wish-complete>{t(['約束をかなえた','Wish fulfilled','やくそくを かなえた'])}</strong>
                  <p>{t(wish.success)}</p>
                  <ResidentProjectPanel s={s} resident={subject} t={t} send={send}/>
                </>
              ) : promise || wishReady(friend) ? (
                <>
                  <p>{t(wish.ask)}</p>
                  <div className="sa-inline" style={{flexWrap:'wrap'}}>
                    {wish.costs.map(([id,n])=><small key={id} data-wish-good={id} className={s.goods[id]>=n?'sa-gold':''}>{t(GOODS[id].name)} {s.goods[id]}/{n}</small>)}
                  </div>
                  {promise ? <button type="button" data-wish-deliver disabled={!routine.working||promise.acceptedAt>=s.time||!wishHasGoods(s.goods,wish)}
                    onClick={()=>send({type:'resident-wish',id:subject.id,operation:'deliver',revision:s.revision})}
                  >{t(['仕事場で手渡す','Deliver at their workplace','しごとばで てわたす'])} · {t(['親しさ','Trust','したしさ'])} +2</button>:
                    <button type="button" data-wish-promise disabled={!routine.present}
                    onClick={()=>send({type:'resident-wish',id:subject.id,operation:'promise',revision:s.revision})}
                    >{t(['手伝う約束をする','Promise to help','てつだう やくそくを する'])}</button>}
                  {promise&&!routine.working&&<small>{t(['仕事の時間に届けてください。','Return during their working hours.','しごとの じかんに とどけてください。'])}</small>}
                </>
              ) : <p className="sa-hint">{t(['親しさ4と日々のひとこまで、願いを打ち明けてくれます。','At Trust 4 and one recorded everyday moment, they share a wish.','したしさ4と ひびの ひとこまで、ねがいを はなしてくれます。'])}</p>}
              {(promise||wishReady(friend))&&promise?.project?.openedAt===undefined&&<small>{t(['達成後、食事・休憩中の会話で基本回復（1日1回）','After completion, chats at meals or breaks restore (once daily)','たっせいご、しょくじ・きゅうけいちゅうの かいわで かいふく（1にち1かい）'])} {wish.hp?'HP +'+wish.hp:t(['集中','Focus','しゅうちゅう'])+' +'+wish.focus}</small>}
            </section>
            <ResidentCorrespondencePanel s={s} resident={subject} t={t} send={send} pick={pickResident} showMap={showMap}/>
            <CommunityCoopPanel s={s} resident={subject} t={t} send={send}/>
            <PublicWorksPanel s={s} resident={subject} t={t} send={send} pick={pickResident}/>
            <CivicReliefPanel s={s} resident={subject} t={t} send={send} pick={pickResident}/>
            <CivicServicePanel s={s} resident={subject} t={t} send={send} pick={pickResident}/>
            <CivicRoadPanel s={s} resident={subject} t={t} send={send} pick={pickResident}/>
            <TourismDesk s={s} resident={subject} t={t} send={send} pick={pickResident}/>
            <WarehouseDesk s={s} resident={subject} t={t} send={send} pick={pickResident} quote={marketPrice}/>
            <section className="sa-affiliation">
              <img src={art('expedition/faction-' + affiliation)} alt="" loading="lazy" />
              <div>
                <strong>
                  {t(faction.name)} · {t(standingName(influence))}
                </strong>
                <p className="sa-hint">{t(faction.line)}</p>
                <button
                  type="button"
                  disabled={
                    !present ||
                    influence >= 12 ||
                    !favorAvailable(s, affiliation) ||
                    !s.goods[faction.gift]
                  }
                  onClick={() => send({ type: 'faction-favor', resident: subject.id })}
                >
                  {t([
                    '組織に品物を届ける',
                    'Deliver faction supplies',
                    'そしきに しなものを とどける',
                  ])}{' '}
                  · {t(GOODS[faction.gift].name)} ×1
                </button>
                <small>
                  {t(faction.name)} +2 · {t(FACTIONS[faction.rival].name)} −1
                </small>
                <FactionMediationView s={s} id={subject.id} t={t} send={send}/>
                <button
                  type="button"
                  disabled={
                    !present ||
                    influence <= -3 ||
                    Boolean(s.frontier.pacts[subject.id]) ||
                    s.frontier.liquids.water < 2
                  }
                  onClick={() =>
                    send({ type: 'field', operation: { kind: 'pact', id: subject.id } })
                  }
                >
                  {s.frontier.pacts[subject.id]
                    ? t(['盟約済み', 'Water pact sworn', 'めいやくずみ'])
                    : t([
                        '水を分けて盟約を結ぶ',
                        'Share water and make a pact',
                        'みずを わけて めいやくを むすぶ',
                      ]) + ' · ×2'}
                </button>
              </div>
            </section>
            {memory && (
              <section className="sa-memory">
                <h3>
                  {t(memory.title)} <small>{(friend?.memories ?? 0) + 1}/2</small>
                </h3>
                <p>{t(memory.ask)}</p>
                <div className="sa-inline">
                  <button
                    type="button"
                    disabled={!present || friend?.bondDay === day}
                    onClick={() => send({ type: 'bond', id: subject.id, approach: 'talk' })}
                  >
                    {t(['話を聞く', 'Listen to their story', 'はなしを きく'])} ·{' '}
                    {t(STATS[memory.stat])}
                  </button>
                  <button
                    type="button"
                    disabled={!present || friend?.bondDay === day || !s.goods[memory.item]}
                    onClick={() => send({ type: 'bond', id: subject.id, approach: 'give' })}
                  >
                    {t(['品物を届ける', 'Bring what they need', 'しなものを とどける'])} ·{' '}
                    {t(GOODS[memory.item].name)}
                  </button>
                </div>
              </section>
            )}
          </section>
        ) : (
          <section className="sa-panel sa-party">
            <h3>
              {t(['パーティ', 'Party', 'パーティ'])} {s.followers.length + 1}/{MAX_PARTY_SIZE}
            </h3>
            {s.followers.map((id) => {
              const member = s.friends[id]?.resident;
              return (
                member && (
                  <div key={id} className="sa-companion-order" data-companion-order={id}>
                    <div className="sa-section-row">
                      <span>
                        {t(member.name)} · {t(COMPANION_ROLES[member.role].copy)}
                        {(s.friends[id].memories ?? 0) > 0 &&
                          ' · ' +
                            t(['思い出', 'Memories', 'おもいで']) +
                            ' ' +
                            s.friends[id].memories +
                            '/2'}
                      </span>
                      <button
                        type="button"
                        onClick={() => send({ type: 'social', id, verb: 'dismiss' })}
                      >
                        {t(['別行動', 'Dismiss'])}
                      </button>
                    </div>
                    <div className="sa-inline">
                      <label className="sa-field">
                        <span>{t(['仲間の役割', 'Companion order', 'なかまの やくわり'])}</span>
                        <select data-follower-order={id}
                          value={s.frontier.orders[id] ?? ''}
                          onChange={(event) =>
                            send({
                              type: 'field',
                              operation: {
                                kind: 'order',
                                id,
                                order: event.target.value
                                  ? (event.target.value as FollowerOrder)
                                  : null,
                              },
                            })
                          }
                        >
                          <option value="">{t(['自動', 'Automatic', 'じどう'])}</option>
                          {Object.entries(FOLLOWER_ORDERS).map(([key, label]) => (
                            <option key={key} value={key}>
                              {t(label)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="sa-field">
                        <span>{t(['持たせる装備', 'Loaned equipment', 'もたせる そうび'])}</span>
                        <select
                          value={s.frontier.lent[id] ?? ''}
                          onChange={(event) =>
                            send({
                              type: 'field',
                              operation: { kind: 'lend', id, gear: event.target.value || null },
                            })
                          }
                        >
                          <option value="">{t(['装備なし', 'No loan', 'そうびなし'])}</option>
                          {s.gear
                            .filter(
                              (gear) =>
                                gear.id === s.frontier.lent[id] ||
                                (gear.id !== s.frontier.offhand &&
                                  !Object.values(s.equipment).includes(gear.id) &&
                                  !Object.values(s.frontier.lent).includes(gear.id)),
                            )
                            .map((gear) => (
                              <option key={gear.id} value={gear.id}>
                                {t(gearName(gear))} +{gear.power}
                              </option>
                            ))}
                        </select>
                      </label>
                    </div>
                    {s.friends[id].creature!==undefined&&<section className="sa-memory" data-creature-care={id}>
                      <div className="sa-section-row" style={{justifyContent:"flex-start",gap:8}}><img src={art(creatureArt(FOES[s.friends[id].creature!]))} alt="" style={{display:"block",width:64,height:64,flex:"0 0 64px",objectFit:"contain",borderRadius:6}}/><strong style={{minWidth:0,overflowWrap:"anywhere"}}>{t(['魔物の世話','Creature care','まものの せわ'])} · {t(['親しさ','Trust','したしさ'])} {s.friends[id].trust}/8 · {t(['思い出','Memories','おもいで'])} {s.friends[id].memories??0}/2</strong></div>
                      <p>{t(['食事を分けて一緒に練習すると、次の戦闘に向け最大HPが増え、親しさに応じて力も育ちます。','Share a meal and practice to increase maximum HP and eventually power in future battles.','しょくじを わけて れんしゅうすると、つぎの せんとうで HPと ちからが そだちます。'])}</p>
                      <small>HP {companionParameters(s,id,member.role).max} · {t(['力','Power','ちから'])} {companionParameters(s,id,member.role).power}</small>
                      <button type="button" disabled={!creatureCareReady(s,id)} onClick={()=>send({type:'creature-care',id,revision:s.revision})}>{(s.friends[id].memories??0)>=2?t(['練習完了','Training complete','れんしゅう かんりょう']):s.friends[id].bondDay===dayAt(s.time)?t(['今日は練習済み','Practiced today','きょうは れんしゅうずみ']):t(['食事と練習','Meal and practice','しょくじと れんしゅう'])+' · '+t(GOODS.ration.name)+' ×1 · 2h'}</button>
                    </section>}
                    {s.friends[id].travelMemory&&<small data-companion-travel-hp={TRAVEL_MEMORY_HP}>{t(['旅の記念：最大HP','Travel memory: max HP','たびの きねん：さいだいHP'])} +{TRAVEL_MEMORY_HP}</small>}
                    {s.frontier.orders[id]==='escort'&&<small className="sa-hint" data-escort-hint={id}>{t(ESCORT_HINT)}</small>}
                  </div>
                )
              );
            })}
            {s.followers.length === 0 && (
              <p className="sa-hint">
                {t([
                  '親しさ4以上の人を誘えます。',
                  'You can invite residents with at least 4 Trust.',
                ])}
              </p>
            )}
            <CompanionTravelPanel s={s} t={t} send={send} showMap={showMap}/>
            <FormationChoice s={s} t={t} send={send} />
          </section>
        )}
      </div>
    </div>
  );
}
