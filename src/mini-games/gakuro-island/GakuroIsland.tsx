import {IslandBakery} from './IslandBakery';
import {workBakery,type BakeryAction,type BakeryCode} from './islandBakeryActions';
import {BAKING_SUPPLIES,sameBakery,type BakingSupply} from './islandBakeryData';
import {IslandConsultation} from './IslandConsultation';
import {recordConsultation,type ConsultationCode} from './islandConsultationActions';
import {sameConsultation,type ConsultationGoal} from './islandConsultationData';
import {IslandLodgeMove} from './IslandLodgeMove';
import {newLodgeMoveHistory,prepareLodgeMove,type LodgeMoveChoice,type LodgeMoveCode} from './islandLodgeMoveActions';
import {IslandFlowerGarden} from './IslandFlowerGarden';
import {workFlowerGarden,type GardenAction,type GardenResult} from './flowerGardenActions';
import {sameFlowerGarden} from './flowerGardenData';
import {IslandOrchard} from './IslandOrchard';
import {orchardEntrance,tendOrchard,type OrchardAction,type OrchardCode} from './orchardActions';
import {FRUIT,FRUITS,sameOrchard} from './orchardData';
import {IslandCafe} from './IslandCafe';
import {applyCafeServing,islandCafeEntrance,sameCafeTicket,type CafeCode,type CafeTicket} from './islandCafeActions';
import {sameIslandCafe} from './islandCafeData';
import {HOME_DINING_TABLE,sameHomeDining} from './homeLayout';
import {useDiningTable,type DiningAction} from './islandHomeDiningActions';
import {IslandPostOffice} from './IslandPostOffice';
import {IslandBank} from './IslandBank';
import {applyIslandBankTransfer,isAtIslandBank,sameIslandBankBasis,type BankTicket,type BankFailure} from './islandBankActions';
import {sameIslandBank} from './islandBankData';
import {eatIslandDish,isIslandDish,MEAL_ENERGY} from './islandPreparedMeals';
import {IslandGreenhouse} from './IslandGreenhouse';
import {buildIslandGreenhouse,isAtGreenhouseEntrance,useGreenhouseBed} from './greenhouseActions';
import {GREENHOUSE_COST,sameGreenhouse} from './islandGreenhouseData';
import {drawIslandWaterfallMark} from './islandWaterfallMap';
import {islandChannelWaterfall,sameWaterfallPoint,type IslandWaterfallView} from './islandWaterfall';
import { useRecentMiniGameGameplay } from '../../components/recentMiniGameLaunch';
import {IslandProduceShippingPanel} from './IslandProduceShippingPanel';
import {prepareProduceShipping,type ProduceShippingAction,type ProduceShippingTicket} from './islandProduceShipping';
import {sameProduceParcel} from './islandProduceShippingData';
import {completeWinterResidentEvent,type WinterResidentTicket} from './islandWinterResidentEvent';
import {IslandWinterResidentConversation} from './IslandWinterResidentConversation';
import {IslandVilla} from './IslandVilla';
import {IslandDesignCanvas} from './IslandDesignCanvas';
import {IslandLearningBoard} from './IslandLearningBoard';
import {IslandLearningBoardVisual} from './IslandLearningBoardVisual';
import {islandDesignFlagKey,loadIslandDesignFlag} from './islandDesignFlagData';
import {collectIslandSeasonalPickup,getIslandSeasonalPickups,nearbyIslandSeasonalPickup,SEASONAL_PICKUP_ITEMS,type IslandSeasonalKind} from './islandSeasonalPickups';
import {isStaleIslandSeasonalLedger} from './islandSeasonalLedger';
import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Ship,ArrowLeft,BookOpen,Bone,Bug,Compass,Coffee,CookingPot,Fish,Landmark,Leaf,Lightbulb,Mail,Map,Package,Route,Save,Settings2,Shovel,Sprout,Sun,TentTree,Waves,Zap} from 'lucide-react';
import type {MiniGameComponentProps} from '../../components/MiniGameRouter';
import {assetUrl} from '../../utils/assetPaths';
import {audioService} from '../../services/audioService';
import {PAD,useGameplayGamepad} from '../../hooks/useGameplayGamepad';
import IslandScene from './IslandScene';
import {IslandPathPanel,type IslandPathTool} from './IslandPathPanel';
import {IslandCheckup} from './IslandCheckup';
import {IslandBambooTravel} from './IslandBambooTravel';
import {abandonBambooExpedition,bambooTripReceipt,departBambooExpedition,gatherBambooExpedition,moveBambooExpedition,returnBambooExpedition} from './islandBambooLedger';
import {IslandOutdoorHistoryControls,IslandOutdoorPanel,OUTDOOR_DIRECTIONS,OUTDOOR_DIRECTION_LABELS,outdoorFailure,outdoorLightLabel,type OutdoorTool} from './IslandOutdoorPanel';
import {canUndoIslandOutdoor,canRedoIslandOutdoor,createIslandOutdoorHistory,editIslandOutdoor,undoIslandOutdoor,redoIslandOutdoor} from './islandOutdoorHistory';
import {applyIslandOutdoorEdit,type IslandOutdoorAction} from './islandOutdoorEdit';
import {isIslandOutdoorOccupied,type IslandOutdoorFixture} from './islandOutdoorTopology';
import {IslandHighlandRampPanel,rampFailure} from './IslandHighlandRampPanel';
import {applyIslandHighlandRampEdit,createHighlandAccessHistory,recordHighlandAccess,replayHighlandAccess,type HighlandRampAction} from './islandHighlandRampEdit';
import {canStepOnIslandSurface,islandSurfaceElevation,type IslandHighlandRamp,type HighlandAccessStyle} from './islandHighlandRamp';
import {IslandHighlandHistoryControls,IslandHighlandPanel,HIGHLAND_DIRECTIONS,highlandFailure} from './IslandHighlandPanel';
import {applyIslandHighlandEdit,type IslandHighlandAction} from './islandHighlandEdit';
import {createIslandHighlandHistory,canUndoIslandHighland,canRedoIslandHighland,editIslandHighland,undoIslandHighland,redoIslandHighland} from './islandHighlandHistory';
import {isIslandHighlandTile} from './islandHighlandTopology';
import {drawHighlandMapRamp,drawHighlandMapCell,highlandVisualCells,highlandVisualEdges} from './islandHighlandVisual';
import {IslandChannelPanel,channelMessage,type WaterfallDraft} from './IslandChannelPanel';
import {channelPreview,createChannelHistory,isIslandChannelTile,MAX_CHANNEL_LENGTH,projectIslandChannel,recordChannelEdit,recordWaterfallEdit,replayChannelEdit,waterfallPreview,wouldPreserveIslandChannel} from './islandChannel';
import {IslandPondPanel,type PondChoice} from './IslandPondPanel';
import {createIslandPondHistory,recordIslandPondEdit,replayIslandPondEdit,ISLAND_POND_EDIT_ENERGY} from './islandPondEdit';
import {editIslandPond,getIslandPondTraversal,isIslandPondTile,wouldPreserveIslandPonds} from './islandPondTopology';
import {IslandBridgePanel} from './IslandBridgePanel';
import {ISLAND_BRIDGE_DRAFT_COST,ISLAND_BRIDGE_REMOVAL_ENERGY,previewIslandBridge} from './islandBridgePreview';
import {canRedoIslandBridge,canUndoIslandBridge,createIslandBridgeHistory,editIslandBridge,redoIslandBridge,undoIslandBridge,type IslandBridgeEdit,type BridgeHistoryCode} from './islandBridgeHistory';
import {getIslandTraversal,islandBridges,spanFromEndpoints} from './islandBridgeTopology';
import {islandPaths,previewIslandPath} from './islandPaths';
import {canRedoIslandPath,canUndoIslandPath,createIslandPathHistory,editIslandPath,editIslandPathBatch,redoIslandPath,undoIslandPath} from './islandPathHistory';
import {IslandMailBox} from './IslandMailBox';
import {mailboxAvailable,postOfficeAvailable,readResidentReply,residentMailbox,sameResidentMail,sendResidentMail,type MailTemplate} from './residentMail';
import {IslandHome} from './IslandHome';
import {IslandLodgeAtHall} from './IslandLodgeAtHall';
import {surveyLodgeSite} from './IslandLodgeSite';
import {prepareLodgeBookmarkChange,type LodgeBookmarkChange} from './islandLodgeBookmark';
import {sameIslandLodgeBookmark} from './islandLodgeBookmarkData';
import {IslandLodgeStayPanel,type LodgeStaySaveResult} from './IslandLodgeStayPanel';
import {islandLodgeStayReceipt,lodgePostcardOffer,prepareIslandLodgeStay,prepareLodgePostcard,type LodgeStayClaim,type LodgePostcardClaim} from './islandLodgeStay';
import {sameIslandLodgeStay,sameIslandLodgeStayHistory} from './islandLodgeStayData';
import {inspectIslandLodgeConstruction,isLodgeConstructionEntrance,prepareIslandLodgeConstruction,type LodgeConstructionConsent} from './islandLodgeConstruction';
import {sameIslandLodgeConstruction} from './islandLodgeConstructionData';
import {createIslandLodgeTraversal,guardIslandLodgeGeometryEdit} from './islandLodgeRuntimeSafety';
import {ISLAND_VISITOR_CHATS,islandVisitorTalkTarget,type IslandVisitorSighting} from './islandLodgeVisitorTalk';
import {LODGE_GUESTS,type LodgeGuestId} from './islandLodgeGuests';
import {canStepIslandSurface as visitorCanStep} from './engine';
import type {IslandVisitorVisualPose} from './islandVisitorVisual';
import {planIslandLodgeVisitorRoute,sampleIslandLodgeVisitorRoute,type IslandLodgeVisitorPose} from './islandLodgeVisitorRoute';
import {HOME_BED_ITEM,HOME_UPGRADE_COST,homeUpgrade,homeEntrance,enterHome,exitHome,placeHomeFurniture,rotateHomeFurniture,removeHomeFurniture,type HomeSession,type HomeResult} from './home';
import {IslandFriendshipPanel} from './IslandFriendshipPanel';
import {residentErrand,acceptResidentErrand,deliverResidentErrand} from './residentErrands';
import {islandResidentVoiceLine,speakIslandResident} from './islandResidentVoice';
import {giveResidentGift,residentFriendship,talkToResident} from './friendship';
import {IslandFarmPanel,type FarmPanelCrop} from './IslandFarmPanel';
import {IslandKitchenVisual} from './IslandKitchenVisual';
import {CROP_CATALOG,CROP_IDS,DISH_CATALOG,type CropId,type DishId} from './farmCatalog';
import {farmPlots,claimFarmStarter,buyCropSeed,sowCrop,waterCrop,harvestCrop,cookIslandDish} from './farm';
import type {IslandFarmMarker} from './islandSceneTypes';
import {IslandProblemPicker,IslandStudy,type IslandProblemChoice} from './IslandLearning';
import {refillIslandEnergy,spendIslandEnergy} from './islandEnergy';
import {beginDive,canSwimAt,moveDive,submergeDive,tickDive,collectDive,finishDive,seaSpots,DIVE_SURFACE_MS,type DiveSession} from './diving';
import {SEA_CATALOG,SEA_IDS,type SeaId} from './seaCatalog';
import {IslandHeroPicker} from './IslandHeroPicker';
import type {IslandAvatar} from './islandHeroes';
import IslandStick from './IslandStick';
import {limitMoveVector,movementCell,sameMovementPoint,stickMoveVector,sweepFreeMovement} from './freeMovement';
import {FISH_CATALOG,FISH_IDS,type FishId} from './fishCatalog';
import {INSECTS,INSECT_IDS,type InsectId} from './insectCatalog';
import {catchInsect,nearbyInsect} from './insects';
import {castLine,fishingSpot,reelLine,type FishingCast} from './fishing';
import {digFossil,fossilSites,identifyFossil} from './fossils';
import {FOSSIL_CATALOG,FOSSIL_IDS,UNASSESSED_FOSSIL,type FossilId} from './fossilCatalog';
import {IslandFossilPreview} from './IslandFossilPreview';
import {IslandMuseum} from './IslandMuseum';
import {donateFossil,donateHabitatSpecimen,recordSeaStarObservation} from './museum';
import type {ExhibitId,MuseumRoom} from './museumHabitatLayouts';
import {wouldPreserveIslandHighlands,wouldPreserveIslandOutdoorFixtures,canWalk,createIsland,getIslandForState,getConditions,getResidents,interact,movePlayer,tickIsland,readIslandSave,writeIslandSave,ISLAND_SAVE_KEY,ISLAND_BACKUP_KEY,ISLAND_ITEMS,ISLAND_RECIPES,sellItem,craftItem,type IslandPoint,type IslandState,type Item} from './engine';
import './island.css';

type Mode='real'|'play';
type Panel='design'|'learningBoard'|'villa'|'settings'|'records'|'inventory'|'map'|'residents'|'workshop'|'lodge'|'visitor'|'market'|'fish'|'insects'|'sea'|'fossils'|'appraisal'|'museum'|'farm'|'kitchen'|'greenhouse'|'bank'|'post'|'cafe'|'orchard'|'flowerGarden'|'lodgeMove'|'consultation'|'bakery'|'resident'|'home'|'mail'|'paths'|'bridges'|'ponds'|'channel'|'outdoor'|'highlands';
const PRESETS=[
 {seed:'sunrise-mile',ja:'あさひ湾',en:'Sunrise Cove',hint:['海辺から歩きやすい入り江','An easygoing coast by the bay','うみべを あるきやすい いりえ']},
 {seed:'ribbon-river',ja:'リボン川',en:'Ribbon River',hint:['橋を渡って川の両岸を探索','Explore both banks across the bridge','はしを わたって かわを たんけん']},
 {seed:'clover-shores',ja:'クローバー浜',en:'Clover Shore',hint:['木立と海の景色を楽しむ島','A shore with woods and open sea','きと うみの けしきを たのしむ しま']},
] as const;
const ART='sprites/mini-game-titles/gakuro-island-hero.webp';
const keys:Record<string,[number,number]>={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
const keyFor=(key:string,mode:Mode)=>mode==='real'?key:key+':play';
const LABEL_ITEMS:Record<string,[string,string,string]>={wateringCan:['じょうろ','Watering can','じょうろ'],shovel:['シャベル','Shovel','シャベル'],[UNASSESSED_FOSSIL]:['未鑑定の化石','Unidentified fossil','まだ なまえの わからない かせき'],wood:['木材','Wood','もくざい'],stone:['石','Stone','いし'],fruit:['くだもの','Fruit','くだもの'],petal:['花びら','Petal','はなびら'],shell:['貝がら','Shell','かいがら'],twig:['枝','Twig','えだ'],weed:['草','Grass','くさ'],bench:['ベンチ','Bench','ベンチ'],lantern:['ランタン','Lantern','ランタン'],rod:['つりざお','Fishing rod','つりざお'],net:['虫とりあみ','Bug net','むしとりあみ'],flower:['花','Flower','はな'],bouquet:['花束','Bouquet','はなたば'],charm:['お守り','Charm','おまもり']};
const labels:Record<string,[string,string,string]>={spring:['春','Spring','はる'],summer:['夏','Summer','なつ'],autumn:['秋','Autumn','あき'],winter:['冬','Winter','ふゆ'],sunny:['晴れ','Sunny','はれ'],clear:['晴れ','Clear','はれ'],cloudy:['くもり','Cloudy','くもり'],rain:['雨','Rain','あめ'],snow:['雪','Snow','ゆき'],fog:['霧','Fog','きり'],storm:['雷雨','Storm','らいう']};

const residentSchedule:Record<string,[string,string]>={
 '家の前でのんびり':['Relaxing at home','おうちの まえで のんびり'],
 '雨や雪を避けて家の軒下へ':['Sheltering under the eaves','あめや ゆきを よけて おうちへ'],
 '家に帰るところ':['Heading home','おうちへ かえる ところ'],
 '朝の花の見回り':['Checking the morning flowers','あさの はなを みまわり'],
 '広場でひと休み':['Taking a plaza break','ひろばで ひとやすみ'],
 '川辺の散歩':['Walking by the river','かわべを さんぽ'],
 '商店のお手伝い':['Helping at the market','おみせの おてつだい'],
 '道具の点検':['Inspecting tools','どうぐを てんけん'],
 '島の工作のお手伝い':['Helping with island crafts','しまの こうさくを おてつだい'],
 '潮風を観察':['Watching the sea breeze','しおかぜを かんさつ'],
 '海辺を散歩':['Walking along the shore','うみべを さんぽ']
};
const RESULTS:Record<string,[string,string]> = {
 'too-far':['Walk up to something to interact.','ものの そばで しらべてね。'],
 talk:['You chatted with a neighbor.','じゅうみんと おはなししたよ。'],
 'already-gathered':['Come back another day to gather here.','また あした とりに きてね。'],
 full:['Your bag is full.','もちものが いっぱいだよ。'], gathered:['You found a useful material!','そざいを ひろったよ！'],
 shop:['You’re at the island market.','しまの おみせだよ。'],hall:['Welcome to the workshop.','こうさくしつへ ようこそ。'],
 dock:['This is the island pier.','しまの さんばしだよ。'],house:['A neighbor lives here.','じゅうみんの おうちだよ。'],
 'need-shop':['Sell items beside the island market.','おみせの そばで うってね。'],
 'not-enough-items':['You don’t have enough items to sell.','うる ものが たりないよ。'],sold:['Sold! The coins went into your bag.','うれたよ！コインを もらったよ。'],
 'need-hall':['Craft beside the island workshop.','こうさくしつの そばで つくってね。'],
 'unknown-recipe':['This recipe isn’t available.','この レシピは つかえないよ。'],
 'not-enough-materials':['Gather more materials for this recipe.','つくる そざいが たりないよ。'],crafted:['Crafting finished! Check your bag.','できたよ！もちものを みてね。']
};
function loadSlot(mode:Mode) {
  try {
    const saved=localStorage.getItem(keyFor(ISLAND_SAVE_KEY,mode));
    return readIslandSave(saved)??readIslandSave(localStorage.getItem(keyFor(ISLAND_BACKUP_KEY,mode)));
  } catch { return null; }
}
function lodgeTravelKey(s:IslandState) {
  return [s.mode,s.seed,s.createdAt,s.lodgeConstruction,s.customPaths,s.customBridges,s.customPonds,s.customChannel,
    s.outdoorFixtures,s.raisedTerrain,s.highlandRamp,Boolean(s.bambooExpedition.active)] as const;
}
function persistSlot(state:IslandState,expected?:IslandState,resetFrom?:IslandState,checkFarm=false,verifyExisting?:(saved:IslandState)=>boolean) {
  const voyageKey=(s:IslandState)=>JSON.stringify([s.bambooExpedition.lastDay,s.bambooExpedition.active?.key,s.bambooExpedition.active?.revision]);
  const farmKeys=<T,>(record:Record<string,T>)=>Object.entries(record).sort(([a],[b])=>a.localeCompare(b));
  const farmPlantsKey=(s:IslandState)=>JSON.stringify(farmKeys(s.farmPlants).map(([id,plant])=>[id,plant.crop,plant.plantedDay,plant.waterings,plant.lastWaterDay]));
  const mode=state.mode as Mode, key=keyFor(ISLAND_SAVE_KEY,mode), backup=keyFor(ISLAND_BACKUP_KEY,mode);
  try {
    const next=writeIslandSave(state);
    const current=localStorage.getItem(key);
    if(current===next&&!expected)return true;
    const existing=readIslandSave(current);
    if(verifyExisting&&(!existing||!verifyExisting(existing)))return false;
    if(checkFarm&&(!existing||!expected||existing.mode!==expected.mode||existing.seed!==expected.seed||
       existing.createdAt!==expected.createdAt||existing.energy!==expected.energy||existing.coins!==expected.coins||
       existing.farmDay!==expected.farmDay||existing.farmStarterClaimed!==expected.farmStarterClaimed||
       JSON.stringify(existing.inventory)!==JSON.stringify(expected.inventory)||
       farmPlantsKey(existing)!==farmPlantsKey(expected)||
       JSON.stringify(farmKeys(existing.farmWatered))!==JSON.stringify(farmKeys(expected.farmWatered))))return false;
    const editingChannel=!!expected&&(JSON.stringify(expected.customChannel??[])!==JSON.stringify(state.customChannel??[])||!sameWaterfallPoint(expected.customWaterfall,state.customWaterfall));
    if(editingChannel&&(!existing||existing.mode!==state.mode||existing.seed!==state.seed||existing.createdAt!==state.createdAt||
       existing.energy!==expected.energy))return false;
    const building=Boolean(expected&&!expected.lodgeConstruction&&state.lodgeConstruction);
    const shipping=Boolean(expected&&!sameProduceParcel(expected.produceParcel,state.produceParcel));
    const staying=Boolean(expected&&state.lodgeStay&&!sameIslandLodgeStay(expected.lodgeStay,state.lodgeStay));
    const collecting=Boolean(expected&&state.lodgeSouvenir&&expected.lodgeSouvenir!==state.lodgeSouvenir);
    // Do not construct over a missing, corrupt, newer or different slot.
    if((building||staying||collecting||shipping)&&(!existing||existing.mode!==state.mode))return false;
    if(shipping&&existing&&expected){
      const crop=state.produceParcel?.crop??expected.produceParcel?.crop;
      if(!crop||existing.inventory[crop]!==expected.inventory[crop]||existing.coins!==expected.coins||
         getConditions(existing).day>getConditions(expected).day)return false;
    }
    if(collecting&&existing&&(!state.lodgeStay||getConditions(existing).day!==state.lodgeStay.day))return false;
    if(staying&&existing&&state.lodgeStay&&getConditions(existing).day>state.lodgeStay.day)return false;
    if(resetFrom&&existing&&(existing.homeFurnishings.some(f=>f.item===HOME_DINING_TABLE)||resetFrom.homeFurnishings.some(f=>f.item===HOME_DINING_TABLE)||existing.bakery||resetFrom.bakery||existing.consultation||resetFrom.consultation||existing.flowerGarden||resetFrom.flowerGarden||existing.orchard||resetFrom.orchard||existing.cafe||resetFrom.cafe||existing.bank||resetFrom.bank||existing.residentMailDay||resetFrom.residentMailDay||existing.greenhouse||resetFrom.greenhouse||existing.customChannel||resetFrom.customChannel||existing.lodgeStay||resetFrom.lodgeStay||existing.lodgeSouvenir||resetFrom.lodgeSouvenir||existing.winterResidentEvent?.completed||resetFrom.winterResidentEvent?.completed||existing.produceParcel||resetFrom.produceParcel)){
      // Explicitly resetting an island may replace its stay history, but
      // never erase a stay written by another tab after the loaded snapshot.
      if(existing.mode!==resetFrom.mode||existing.seed!==resetFrom.seed||existing.createdAt!==resetFrom.createdAt||
         (existing.winterResidentEvent?.completed??'')!==(resetFrom.winterResidentEvent?.completed??'')||
         !sameBakery(existing.bakery,resetFrom.bakery)||
         !sameConsultation(existing.consultation,resetFrom.consultation)||
         !sameFlowerGarden(existing.flowerGarden,resetFrom.flowerGarden)||
         !sameOrchard(existing.orchard,resetFrom.orchard)||
         !sameIslandCafe(existing.cafe,resetFrom.cafe)||
         !sameHomeDining(existing.homeFurnishings,resetFrom.homeFurnishings)||
         !sameResidentMail(existing,resetFrom)||
         !sameIslandBank(existing.bank,resetFrom.bank)||
         !sameGreenhouse(existing.greenhouse,resetFrom.greenhouse)||
         JSON.stringify(existing.customChannel??[])!==JSON.stringify(resetFrom.customChannel??[])||
         !sameWaterfallPoint(existing.customWaterfall,resetFrom.customWaterfall)||
         !sameProduceParcel(existing.produceParcel,resetFrom.produceParcel)||
         existing.lodgeSouvenir!==resetFrom.lodgeSouvenir||
         !sameIslandLodgeStay(existing.lodgeStay,resetFrom.lodgeStay)||
         !sameIslandLodgeStayHistory(existing.lodgeStay,existing.lodgeStayHistory,resetFrom.lodgeStayHistory)||
         !sameIslandLodgeConstruction(existing.lodgeConstruction,resetFrom.lodgeConstruction))return false;
    }else if(existing&&existing.seed===state.seed&&existing.createdAt===state.createdAt){
      if(voyageKey(existing)!==voyageKey(expected??state))return false;
      if(existing.museumSeaStarObservation!==(expected??state).museumSeaStarObservation)return false;
      if(isStaleIslandSeasonalLedger(existing.seasonalPickups,(expected??state).seasonalPickups))return false;
      if(!sameIslandLodgeBookmark(existing.lodgeBookmark,(expected??state).lodgeBookmark))return false;
      const basis=expected??state;
      // Reject older autosaves or game actions from a tab that has not seen a transfer.
      if(!sameBakery(existing.bakery,basis.bakery))return false;
      if(!sameConsultation(existing.consultation,basis.consultation))return false;
      if(!sameFlowerGarden(existing.flowerGarden,basis.flowerGarden))return false;
      if(!sameOrchard(existing.orchard,basis.orchard))return false;
      if(!sameIslandCafe(existing.cafe,basis.cafe))return false;
      if(!sameHomeDining(existing.homeFurnishings,basis.homeFurnishings))return false;
      if(!sameResidentMail(existing,basis)||!sameIslandBank(existing.bank,basis.bank))return false;
      if(!sameGreenhouse(existing.greenhouse,basis.greenhouse))return false;
      if(!sameProduceParcel(existing.produceParcel,basis.produceParcel))return false;
      if((existing.winterResidentEvent?.completed??'')!==(basis.winterResidentEvent?.completed??''))return false;
      if(!sameIslandLodgeConstruction(existing.lodgeConstruction,basis.lodgeConstruction))return false;
      if(existing.lodgeSouvenir!==basis.lodgeSouvenir||!sameIslandLodgeStay(existing.lodgeStay,basis.lodgeStay)||
         !sameIslandLodgeStayHistory(existing.lodgeStay,existing.lodgeStayHistory,basis.lodgeStayHistory))return false;
      if((building||basis.lodgeConstruction)&&(
         JSON.stringify(existing.customBridges)!==JSON.stringify(basis.customBridges)||
         JSON.stringify(existing.customPaths)!==JSON.stringify(basis.customPaths)))return false;
      if(expected&&!sameIslandLodgeBookmark(expected.lodgeBookmark,state.lodgeBookmark)&&
         JSON.stringify(existing.customPaths)!==JSON.stringify(expected.customPaths))return false;
      if(JSON.stringify(existing.outdoorFixtures??[])!==JSON.stringify((expected??state).outdoorFixtures??[]))return false;
      if(JSON.stringify(existing.customPonds??[])!==JSON.stringify((expected??state).customPonds??[]))return false;
      if(JSON.stringify(existing.customChannel??[])!==JSON.stringify(basis.customChannel??[])||!sameWaterfallPoint(existing.customWaterfall,basis.customWaterfall))return false;
      if(JSON.stringify(existing.raisedTerrain??[])!==JSON.stringify((expected??state).raisedTerrain??[]))return false;
      if(JSON.stringify(existing.highlandRamp??null)!==JSON.stringify((expected??state).highlandRamp??null))return false;
    }else if(existing&&(expected||existing.homeFurnishings.some(f=>f.item===HOME_DINING_TABLE)||state.homeFurnishings.some(f=>f.item===HOME_DINING_TABLE)||existing.bakery||state.bakery||existing.consultation||state.consultation||existing.flowerGarden||state.flowerGarden||existing.orchard||state.orchard||existing.cafe||state.cafe||existing.bank||state.bank||existing.residentMailDay||state.residentMailDay||existing.greenhouse||state.greenhouse||existing.customChannel||state.customChannel||existing.lodgeStay||state.lodgeStay||existing.lodgeSouvenir||state.lodgeSouvenir||existing.winterResidentEvent?.completed||state.winterResidentEvent?.completed||existing.produceParcel||state.produceParcel))return false;
    if(current===next)return true;
    if(existing&&current)localStorage.setItem(backup,current);
    localStorage.setItem(key,next);
    return true;
  } catch {return false;}
}
type World=ReturnType<typeof getIslandForState>;
function IslandMap({world,position,title,sites,farm,home,preview,ponds,pondPreview,outdoor,outdoorPreview,highlands,highlandPreview,ramp,waterfall,waterfallPlan}:{world:World;position?:IslandPoint;title:string;sites?:readonly IslandPoint[];farm?:readonly IslandPoint[];home?:IslandPoint;ponds?:readonly IslandPoint[];pondPreview?:PondChoice;outdoor?:readonly IslandOutdoorFixture[];outdoorPreview?:IslandPoint;waterfall?:IslandWaterfallView;waterfallPlan?:IslandWaterfallView;highlands?:readonly IslandPoint[];ramp?:IslandHighlandRamp;highlandPreview?:{point:IslandPoint;valid:boolean;access?:IslandHighlandRamp};preview?:{mode:'build'|'remove';water:readonly IslandPoint[]}}) {
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
   const target=canvas.current,ctx=target?.getContext('2d');if(!ctx||!target)return;
   const palette:Record<string,string>={grass:'#7fbb78',sand:'#ead390',sea:'#75bbb9',river:'#59b5cf',bridge:'#99704c',plaza:'#e9af74',path:'#dfbd85'};
   ctx.fillStyle=palette.sea;ctx.fillRect(0,0,target.width,target.height);
   const w=target.width/world.width,h=target.height/world.height;
   for(const t of world.tiles){ctx.fillStyle=palette[t.terrain]??palette.grass;ctx.fillRect(t.x*w,t.z*h,Math.ceil(w),Math.ceil(h));}
   ctx.fillStyle='#136e6b';
   for(const p of ponds??[])ctx.fillRect(p.x*w,p.z*h,Math.ceil(w),Math.ceil(h));
   const hills=highlandVisualCells(world,highlands);
   for(const p of hills.values())drawHighlandMapCell(ctx,p.x*w,p.z*h,Math.min(w,h),false,highlandVisualEdges(hills,p.x,p.z));
   if(ramp)drawHighlandMapRamp(ctx,ramp.x*w,ramp.z*h,Math.min(w,h),false,ramp);
   if(highlandPreview){
     const {point:p,valid,access}=highlandPreview;
     if(access){
       ctx.save();ctx.globalAlpha=.68;drawHighlandMapRamp(ctx,p.x*w,p.z*h,Math.min(w,h),false,access);ctx.restore();
     }
     ctx.strokeStyle=valid?'#fff2ab':'#972b25';ctx.lineWidth=1.6;ctx.strokeRect(p.x*w,p.z*h,w,h);
   }
   ctx.fillStyle='#76533e';
   for(const p of outdoor??[])ctx.fillRect(p.x*w+1,p.z*h+1,w-1,h-1);
   if(outdoorPreview){
     ctx.strokeStyle='#b4551c';ctx.lineWidth=1.5;
     ctx.strokeRect(outdoorPreview.x*w,outdoorPreview.z*h,w,h);
   }
   if(pondPreview){
     const {point:p,action}=pondPreview;
     ctx.fillStyle=action==='dig'?'#32d7cf':'#ffe099';ctx.strokeStyle='#183e38';ctx.lineWidth=1;
     ctx.fillRect(p.x*w,p.z*h,w,h);ctx.strokeRect(p.x*w,p.z*h,w,h);
   }
   for(const e of world.entities.filter(e=>['hall','shop','house','dock'].includes(e.kind))){
     ctx.fillStyle='#805a43';ctx.fillRect(e.x*w-1,e.z*h-1,w+2,h+2);
   }
   for(const plot of farm??[]){ctx.fillStyle='#a26343';ctx.fillRect(plot.x*w,plot.z*h,w,h);}
   ctx.strokeStyle='#432f20';ctx.lineWidth=1.6;
   for(const site of sites??[]){const x=(site.x+.5)*w,z=(site.z+.5)*h,d=2.4;ctx.beginPath();ctx.moveTo(x-d,z-d);ctx.lineTo(x+d,z+d);ctx.moveTo(x-d,z+d);ctx.lineTo(x+d,z-d);ctx.stroke();}
   if(home){const x=(home.x+.5)*w,z=(home.z+.5)*h;ctx.beginPath();ctx.moveTo(x,z-4.5);ctx.lineTo(x-4.3,z+3.6);ctx.lineTo(x+4.3,z+3.6);ctx.closePath();ctx.fillStyle='#217455';ctx.fill();}
   if(preview){
    ctx.fillStyle=preview.mode==='build'?'#ffe099':'#ff9454';
    ctx.strokeStyle='#41341f';ctx.lineWidth=1;
    for(const p of preview.water){ctx.fillRect(p.x*w,p.z*h,w,h);ctx.strokeRect(p.x*w,p.z*h,w,h);}
   }
   const fall=waterfallPlan??waterfall;
   if(fall)drawIslandWaterfallMark(ctx,fall,fall.x*w,fall.z*h,w,h,!!waterfallPlan);
   const point=position??world.spawn;
   ctx.beginPath();ctx.arc((point.x+.5)*w,(point.z+.5)*h,Math.max(3,w*.75),0,Math.PI*2);
   ctx.fillStyle='#ff795c';ctx.fill();ctx.strokeStyle='#fff8dd';ctx.lineWidth=2;ctx.stroke();
 },[world,position,sites,farm,home,preview,ponds,pondPreview,outdoor,outdoorPreview,highlands,highlandPreview,ramp,waterfall,waterfallPlan]);
 return <canvas ref={canvas} data-island-waterfall-preview={waterfallPlan&&waterfallPlan.x+","+waterfallPlan.z} data-island-access-preview={highlandPreview?.access&&(highlandPreview.access.style??'slope')} width={180} height={140} className="island-map" role="img" aria-label={title}/>;
}

export default function GakuroIsland(props:MiniGameComponentProps){
 const [choice,setChoice]=useState<IslandProblemChoice|null>(null);
 if(!choice)return <IslandProblemPicker languageMode={props.languageMode??'JAPANESE'} assignment={props.assignment}
   modeCorrectCounts={props.modeCorrectCounts} modeMasteryMap={props.modeMasteryMap} onChoose={setChoice} onBack={props.onBack}/>;
 return <IslandGame {...props} choice={choice}/>;
}
function IslandGame({onBack,languageMode='JAPANESE',assignment,onAnswerResult,choice}:MiniGameComponentProps&{choice:IslandProblemChoice}) {
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const L=(ja:string,en:string,hira:string)=>[ja,en,hira][lang];
 const loc=(value:string)=>labels[value]?.[lang]??value;
 const scheduleLabel=(value:string)=>lang===0?value:residentSchedule[value]?.[lang-1]??value;
 const fishName=(id:FishId)=>FISH_CATALOG[id].names[lang];
 const bugName=(id:InsectId)=>INSECTS[id].names[lang];
 const seaName=(id:SeaId)=>SEA_CATALOG[id].names[lang];
 const fossilName=(id:FossilId)=>FOSSIL_CATALOG[id].names[lang];
 const farmItemName=(value:string)=>{
   if(Object.hasOwn(DISH_CATALOG,value))return DISH_CATALOG[value as DishId].names[lang];
   if(Object.hasOwn(BAKING_SUPPLIES,value))return BAKING_SUPPLIES[value as BakingSupply].names[lang];
   const fruit=FRUITS.find(id=>id===value||FRUIT[id].sapling===value);
   if(fruit){const name=FRUIT[fruit].names[lang];return fruit===value?name:lang===1?name+' sapling':name+(lang===2?'の なえ':'の苗');}
   const crop=CROP_IDS.find(id=>id===value||CROP_CATALOG[id].seedItem===value);if(!crop)return;
   const name=CROP_CATALOG[crop].names[lang];return value===crop?name:lang===1?name+' seed':name+(lang===2?'の たね':'の種');
 };
 const item=(value:string)=>value===HOME_DINING_TABLE?L('島の食卓','Island dining table','しまの しょくたく'):value===HOME_BED_ITEM?L('まるい島のベッド','Round island bed','まるい しまの ベッド'):value==='studyDesk'?L('学習机','Study desk','がくしゅうづくえ'):Object.hasOwn(SEASONAL_PICKUP_ITEMS,value)?SEASONAL_PICKUP_ITEMS[value as IslandSeasonalKind].names[lang]:farmItemName(value)??(Object.hasOwn(FOSSIL_CATALOG,value)?fossilName(value as FossilId):Object.hasOwn(SEA_CATALOG,value)?seaName(value as SeaId):Object.hasOwn(INSECTS,value)?bugName(value as InsectId):Object.hasOwn(FISH_CATALOG,value)?fishName(value as FishId):LABEL_ITEMS[value]?.[lang]??value);
 const title=L('ひろがれ学ロアイランド','Gakuro Island','ひろがれ がくロアイランド');
 const [phase,setPhase]=useState<'title'|'setup'|'field'>('title');
 useRecentMiniGameGameplay(phase === 'field');
 const [mode,setMode]=useState<Mode>('real');
 const [seed,setSeed]=useState<string>(PRESETS[0].seed);
 const [islandName,setIslandName]=useState('');
 const [playerName,setPlayerName]=useState('');
 const [avatar,setAvatar]=useState<IslandAvatar>('islander');
 const [saved,setSaved]=useState<IslandState|null>(()=>loadSlot('real'));
 const [sandbox,setSandbox]=useState<IslandState|null>(()=>loadSlot('play'));
 const [state,setState]=useState<IslandState|null>(null);
 const current=useRef(state);current.current=state;
 const civicConflict=useRef<Pick<IslandState,'mode'|'seed'|'createdAt'>|null>(null);
 const persistActiveSlot=useCallback((...args:Parameters<typeof persistSlot>)=>{
   const [candidate]=args,blocked=civicConflict.current;
   if(blocked&&candidate.mode===blocked.mode&&candidate.seed===blocked.seed&&candidate.createdAt===blocked.createdAt)return false;
   return persistSlot(...args);
 },[]);
 const [panel,setPanel]=useState<Panel|null>(null);
 const civicEntry=useRef<'bank'|'post'|'cafe'|'orchard'|'flowerGarden'|'lodgeMove'|'consultation'|'bakery'|null>(null),civicClose=useRef<HTMLButtonElement>(null);
 const workshopBank=useRef<HTMLButtonElement>(null),workshopPost=useRef<HTMLButtonElement>(null),workshopCafe=useRef<HTMLButtonElement>(null),workshopOrchard=useRef<HTMLButtonElement>(null),workshopFlower=useRef<HTMLButtonElement>(null),workshopLodgeMove=useRef<HTMLButtonElement>(null),workshopConsult=useRef<HTMLButtonElement>(null),workshopBakery=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
   if(panel==='bank'||panel==='post'||panel==='cafe'||panel==='orchard'||panel==='flowerGarden'||panel==='lodgeMove'||panel==='consultation'||panel==='bakery')civicClose.current?.focus();
   if(panel==='workshop'&&civicEntry.current){
     (civicEntry.current==='bank'?workshopBank:civicEntry.current==='cafe'?workshopCafe:civicEntry.current==='orchard'?workshopOrchard:civicEntry.current==='flowerGarden'?workshopFlower:civicEntry.current==='lodgeMove'?workshopLodgeMove:civicEntry.current==='consultation'?workshopConsult:civicEntry.current==='bakery'?workshopBakery:workshopPost).current?.focus();
     civicEntry.current=null;
   }
 },[panel]);
 const [mealChoice,setMealChoice]=useState<DishId>();
 useEffect(()=>{if(panel!=='inventory')setMealChoice(undefined);},[panel]);
 const learningBoardEntry=useRef<HTMLButtonElement>(null),returnFromLearningBoard=useRef(false);
 useEffect(()=>{
   if(panel===null&&returnFromLearningBoard.current){returnFromLearningBoard.current=false;learningBoardEntry.current?.focus();}
 },[panel]);
 const closeLearningBoard=()=>{
   returnFromLearningBoard.current=true;
   setPanel(null);
 };
 const activeSeed=state?.seed,activeMode=state?.mode,activeCreatedAt=state?.createdAt;
 const flagIdentity=useMemo(()=>activeSeed!==undefined&&activeMode!==undefined&&activeCreatedAt!==undefined?
   {seed:activeSeed,mode:activeMode,createdAt:activeCreatedAt}:null,[activeSeed,activeMode,activeCreatedAt]);
 const flagKey=flagIdentity?islandDesignFlagKey(flagIdentity):null;
 const [postedFlag,setPostedFlag]=useState<{key:string;pixels:string|null}|null>(null);
 useEffect(()=>{
   if(phase!=='field'||!flagIdentity||!flagKey){setPostedFlag(null);return;}
   const read=()=>{
     let pixels:string|null=null;
     try{pixels=loadIslandDesignFlag(window.localStorage,flagIdentity).pixels;}catch{}
     setPostedFlag(prev=>prev?.key===flagKey&&prev.pixels===pixels?prev:{key:flagKey,pixels});
   };
   const changed=(event:StorageEvent)=>{if(event.key===flagKey||event.key===null)read();};
   read();
   window.addEventListener('storage',changed);
   return()=>window.removeEventListener('storage',changed);
 },[phase,flagIdentity,flagKey]);
 const designEntryButton=useRef<HTMLButtonElement>(null);
 const returnFromDesign=useRef<Panel|null>(null);
 const refocusDesignEntry=useRef(false);
 useEffect(()=>{
   if(panel!=='design'&&refocusDesignEntry.current){
     refocusDesignEntry.current=false;
     designEntryButton.current?.focus();
   }
 },[panel]);
 const closeDesign=()=>{
   refocusDesignEntry.current=true;
   setPanel(returnFromDesign.current??'inventory');
   returnFromDesign.current=null;
 };
 const [visitorChat,setVisitorChat]=useState<LodgeGuestId|null>(null);
 const [visitorAvailable,setVisitorAvailable]=useState<LodgeGuestId|null>(null);
 const visitorCandidate=useRef<LodgeGuestId|null>(null),visitorSeen=useRef<IslandVisitorSighting|null>(null);
 const visitorActionBlocked=useRef(true);
 const talkButton=useRef<HTMLButtonElement>(null),interactButton=useRef<HTMLButtonElement>(null);
 const [message,setMessage]=useState('');
 const [bridgeSelection,setBridgeSelection]=useState<{id:string;mode:'build'|'remove'}|null>(null);
 const outdoorHistory=useRef(createIslandOutdoorHistory());
 const [outdoorDirection,setOutdoorDirection]=useState<number|null>(null),[outdoorTool,setOutdoorTool]=useState<OutdoorTool>('low-fence');
 const [pondSelection,setPondSelection]=useState<PondChoice>();
 const [channelSelection,setChannelSelection]=useState<readonly IslandPoint[]>([]);
 const [channelFill,setChannelFill]=useState(false);
 const channelHistory=useRef(createChannelHistory());
 const [fallDraft,setFallDraft]=useState<WaterfallDraft>();
 const pondHistory=useRef(createIslandPondHistory());
 const [highlandDirection,setHighlandDirection]=useState<number|null>(null);
 const [rampDirection,setRampDirection]=useState<number|null>(null);
 const [rampStyle,setRampStyle]=useState<HighlandAccessStyle>('slope');
 const accessHistory=useRef(createHighlandAccessHistory());
 const highlandHistory=useRef(createIslandHighlandHistory());
 const bridgeHistory=useRef(createIslandBridgeHistory());
 const lodgeMoveHistory=useRef(newLodgeMoveHistory());
 const pathHistory=useRef(createIslandPathHistory());
 const [pathTarget,setPathTarget]=useState<IslandPoint|null>(null),[pathTool,setPathTool]=useState<IslandPathTool>('stone');
 const [confirmHomeUpgrade,setConfirmHomeUpgrade]=useState(false);
 const [homeSession,setHomeSession]=useState<HomeSession|null>(null);
 const [activeResidentId,setActiveResidentId]=useState<string|null>(null);
 const [activeFarmId,setActiveFarmId]=useState<string|null>(null);
 const [shownFossil,setShownFossil]=useState<FossilId|null>(null);
 const [study,setStudy]=useState(0),studyCounter=useRef(0),studyOffset=useRef(0),studyAt=useRef<number|null>(null),studyButton=useRef<HTMLButtonElement>(null),studyReturn=useRef<HTMLElement|null>(null);
 const [dive,setDive]=useState<DiveSession|null>(null),diveRef=useRef<DiveSession|null>(null);
 const changeDive=useCallback((next:DiveSession|null)=>{diveRef.current=next;setDive(next);},[]);
 const [cast,setCast]=useState<FishingCast|null>(null),castRef=useRef<FishingCast|null>(null);
 const [biting,setBiting]=useState(false);
 const [saveFailure,setSaveFailure]=useState(false);
 const [lowQuality,setLowQuality]=useState(()=>{try{return localStorage.getItem('learning-rogue:gakuro-island:quality')!=='normal';}catch{return true;}});
 const [sound,setSound]=useState(true);
 const residentVoice=useRef<AbortController|null>(null);
 const stopResidentVoice=useCallback(()=>{
   residentVoice.current?.abort();
   residentVoice.current=null;
 },[]);
 const playResidentVoice=(person:{id:string;dialogue:string})=>{
   stopResidentVoice();
   if(!sound||document.hidden||!islandResidentVoiceLine(person))return;
   const control=new AbortController();
   residentVoice.current=control;
   void speakIslandResident(person,control.signal).finally(()=>{
     if(residentVoice.current===control)residentVoice.current=null;
   });
 };
 const [confirmReset,setConfirmReset]=useState(false);
 const pressed=useRef(new Set<string>());
 const touchVector=useRef<IslandPoint>({x:0,z:0}),padVector=useRef<IslandPoint>({x:0,z:0});
 const movement=useRef<IslandPoint|null>(null);
 const [pose,setPose]=useState<IslandPoint|null>(null);
 const resetPose=useCallback(()=>{movement.current=null;setPose(null);},[]);
 const clearControls=useCallback(()=>{pressed.current.clear();touchVector.current={x:0,z:0};padVector.current={x:0,z:0};},[]);
 const setStickVector=useCallback((x:number,z:number)=>{touchVector.current={x,z};},[]);
 const world=useMemo(()=>state?projectIslandChannel(getIslandPondTraversal(state,state.customPonds),state.customChannel):getIslandForState({seed,shopLayout:'south-one'}),
   [seed,state?.seed,state?.shopLayout,state?.customBridges,state?.customPaths,state?.customPonds,state?.customChannel]);
 const channelTiles=channelFill?(state?.customChannel??[]):channelSelection;
 const waterfall=useMemo(()=>islandChannelWaterfall(state?.customChannel,state?.customWaterfall),[state?.customChannel,state?.customWaterfall]);
 const waterfallPlan=useMemo(()=>fallDraft&&islandChannelWaterfall(state?.customChannel,fallDraft.end),[state?.customChannel,fallDraft]);
 const waterfallCode=useMemo(()=>state&&panel==='channel'&&fallDraft?waterfallPreview(state,fallDraft.end,fallDraft.action).code:undefined,[state,panel,fallDraft]);
 const channelPlan=useMemo(()=>state&&panel==='channel'&&channelTiles.length>=2?
   channelPreview(state,channelTiles,channelFill?'fill':'dig'):undefined,[state,panel,channelTiles,channelFill]);
 const pondChoices=useMemo(()=>state&&panel==='ponds'?
   [[0,-1],[1,0],[0,1],[-1,0]].flatMap(([dx,dz],direction):PondChoice[]=>{
     const point={x:state.position.x+dx,z:state.position.z+dz};
     const action=isIslandPondTile(state,point)?'fill':'dig';
     return 'world' in editIslandPond(state,state.customPonds??[],point,action)?[{point,action,direction}]:[];
   }):[],[panel,state?.position,state?.customPonds,state?.customChannel,state?.customPaths,state?.customBridges,state?.raisedTerrain,state?.seed,state?getConditions(state).day:0]);
 const highlandPlan=useMemo(()=>{
   const dir=highlandDirection===null?undefined:HIGHLAND_DIRECTIONS[highlandDirection];
   if(!state||panel!=='highlands'||!dir)return undefined;
   const point={x:state.position.x+dir.dx,z:state.position.z+dir.dz};
   const action:IslandHighlandAction={kind:isIslandHighlandTile(state,point)?'lower':'raise',point};
   return {action,code:applyIslandHighlandEdit(state,action).code};
 },[panel,highlandDirection,state]);
 const rampPlan=useMemo(()=>{
   if(!state||panel!=='highlands'||rampDirection===null)return undefined;
   const d=HIGHLAND_DIRECTIONS[rampDirection],existing=state.highlandRamp;
   const action:HighlandRampAction|undefined=rampDirection===4&&existing?{kind:'remove',point:existing}:d?
     {kind:'place',point:{x:state.position.x+d.dx,z:state.position.z+d.dz},uphill:{dx:d.dx,dz:d.dz},style:rampStyle==='stairs'?'stairs':undefined}:undefined;
   if(!action)return undefined;
   const draft=applyIslandHighlandRampEdit(state,action);
   return {action,code:draft.code,access:action.kind==='place'&&draft.code==='placed'?draft.state.highlandRamp:undefined};
 },[state,panel,rampDirection,rampStyle]);
 const outdoorPoint=state&&panel==='outdoor'&&outdoorDirection!==null?{x:state.position.x+OUTDOOR_DIRECTIONS[outdoorDirection][0],z:state.position.z+OUTDOOR_DIRECTIONS[outdoorDirection][1]}:undefined;
 const outdoorExisting=outdoorPoint&&state?.outdoorFixtures?.find(p=>p.x===outdoorPoint.x&&p.z===outdoorPoint.z);
 const outdoorAction:IslandOutdoorAction|undefined=outdoorPoint?(outdoorTool==='rotate'||outdoorTool==='remove'||outdoorTool==='toggle-light'?
   {kind:outdoorTool,point:outdoorPoint}:{kind:'place',point:outdoorPoint,fixture:outdoorTool}):undefined;
 const outdoorCode=useMemo(()=>state&&outdoorAction?applyIslandOutdoorEdit(state,outdoorAction).code:undefined,
   [panel,outdoorDirection,outdoorTool,state?.position,state?.inventory,state?.energy,state?.seed,state?.outdoorFixtures,state?.customBridges,state?.customPaths,state?.customPonds,state?.customChannel,state?.raisedTerrain,state?.highlandRamp,state?.bambooExpedition.active,state?.seasonalPickups,state?Math.floor(state.clockMinutes):0]);
 const builtBridges=useMemo(()=>state?islandBridges(state):[],[state?.customBridges]);
 const bridgeAxes=useMemo(()=>Object.fromEntries(builtBridges.flatMap(b=>b.water.map(p=>[p.x+','+p.z,b.start.x===b.end.x?'z':'x'] as const))),[builtBridges]);
 const bridgeDirections=[{direction:'north',dx:0,dz:-1},{direction:'east',dx:1,dz:0},{direction:'south',dx:0,dz:1},{direction:'west',dx:-1,dz:0}] as const;
 const bridgeCandidates=state&&panel==='bridges'?bridgeDirections.flatMap(d=>{
  // Use the tile underfoot as the operation bank; the preview decides if it is safe.
  const start=state.position;
  for(let step=2;step<=5;step++){
    const end={x:start.x+d.dx*step,z:start.z+d.dz*step},result=previewIslandBridge(state,start,end),span=spanFromEndpoints(start,end);
    if(span&&(result.code==='preview'||result.code==='not-enough'))return [{...span,start,end,direction:d.direction,length:span.water.length}];
  }
  return [];
 }):[];
 const bridgeRemovable=state&&panel==='bridges'?builtBridges.flatMap(b=>{
  const distance=(p:IslandPoint)=>Math.abs(p.x-state.position.x)+Math.abs(p.z-state.position.z);
  const [start,end]=distance(b.start)<=distance(b.end)?[b.start,b.end]:[b.end,b.start];
  if(distance(start)>1||b.water.some(p=>distance(p)===0))return [];
  const direction=end.x>start.x?'east':end.x<start.x?'west':end.z>start.z?'south':'north';
  return [{...b,start,end,direction,length:b.water.length}] as const;
 }):[];
 const shownBridge=bridgeSelection&&(bridgeSelection.mode==='build'?bridgeCandidates:bridgeRemovable).find(b=>b.id===bridgeSelection.id);
 const conditions=useMemo(()=>state?getConditions(state):null,[state]);
 const residents=useMemo(()=>state?getResidents(state):[],[state]);
 const residentDistance=(r:IslandPoint,point:IslandPoint)=>Math.abs(r.x-point.x)+Math.abs(r.z-point.z);
 const nearbyResident=state&&!cast&&!dive?residents.filter(r=>residentDistance(r,state.position)<=1).sort((a,b)=>residentDistance(a,state.position)-residentDistance(b,state.position))[0]:null;
 const houseBuilt=state?.homeLevel===1;
 const pathLayout=useMemo(()=>state?islandPaths(state):[],[state?.seed,state?.customPaths]);
 const pathTargetValid=state&&pathTarget&&panel==='paths'?previewIslandPath(state,pathTarget,pathTool==='remove'?null:pathTool):null;
 const pathCursor=pathTarget&&pathTargetValid?{...pathTarget,style:pathTool,valid:Boolean(state&&!isIslandPondTile(state,pathTarget)&&!isIslandChannelTile(state,pathTarget)&&!isIslandOutdoorOccupied(state,pathTarget)&&!isIslandHighlandTile(state,pathTarget)&&(pathTargetValid.code==='placeable'||pathTargetValid.code==='removable'))}:undefined;
 const homeAnchor=state?homeEntrance(state):undefined;
 const canOpenMail=Boolean(state&&!cast&&!dive&&mailboxAvailable(state));
 const unreadMail=state?residentMailbox(state).reduce((n,r)=>n+r.unread,0):0;
 const canEnterHome=Boolean(state&&!cast&&!dive&&enterHome(state));
 const activeResident=residents.find(r=>r.id===activeResidentId);
 const plots=useMemo(()=>state?farmPlots(state):[],[state?.seed,state?.farmPlants,state?.farmWatered,conditions?.day]);
 const farmVisual:readonly IslandFarmMarker[]=plots;
 const activeFarm=plots.find(p=>p.id===activeFarmId);
 const farmOptions:FarmPanelCrop[]=CROP_IDS.map(id=>({id,label:CROP_CATALOG[id].names,seeds:state?.inventory[CROP_CATALOG[id].seedItem]??0,color:CROP_CATALOG[id].color,required:CROP_CATALOG[id].wateringDays}));

 const bambooTrip=state?.bambooExpedition.active;
 const [bambooOverflow,setBambooOverflow]=useState(0);
 const sailingDock=world.entities.find(e=>e.id==='dock');
 const nearSailingDock=Boolean(state&&!bambooTrip&&!cast&&!dive&&sailingDock&&residentDistance(sailingDock,state.position)<=1);
 const update=useCallback((next:IslandState)=>{
   current.current=next;setState(next);
 },[]);
 const savedLodgeTravel=useRef<{key:ReturnType<typeof lodgeTravelKey>;position:IslandPoint;travel:ReturnType<typeof createIslandLodgeTraversal>}|null>(null);
 const lodgeTravel=useCallback((snapshot:IslandState)=>{
   if(!snapshot.lodgeConstruction){savedLodgeTravel.current=null;return undefined;}
   const key=lodgeTravelKey(snapshot),cached=savedLodgeTravel.current;
   // Geometry changes invalidate the survey; an invalid legacy landing can also recover by walking away.
   if(cached&&key.every((part,i)=>part===cached.key[i])&&
      (cached.travel.view.code==='active'||sameMovementPoint(cached.position,snapshot.position)))return cached.travel;
   const travel=createIslandLodgeTraversal(snapshot);
   savedLodgeTravel.current={key,position:snapshot.position,travel};
   return travel;
 },[]);
 const lodgeView=state?lodgeTravel(state)?.view:undefined;
 const builtLodgeOrigin=lodgeView?.code==='active'?lodgeView.plan.origin:undefined;
 // This visitor is scenery and is not part of occupancy, progression, or a save.
 // Re-plan only for calendar/resource/geometry changes, not individual walking frames.
 const visitorMinute=state?Math.floor(state.clockMinutes):null;
 const visitorRoute=useMemo(()=>state&&lodgeView?.code==='active'?planIslandLodgeVisitorRoute(state,lodgeView):null,
   [lodgeView,state?.seed,state?.mode,state?.createdAt,visitorMinute,state?.fossilDays,state?.seasonalPickups]);
 const visitorKey=visitorRoute&&state?
   JSON.stringify([state.mode,state.seed,state.createdAt,visitorRoute.day,visitorRoute.guestId,visitorRoute.points]):null;
 const visitorPresentation=useRef({route:visitorRoute,paused:false,key:visitorKey});
 visitorPresentation.current={route:visitorRoute,key:visitorKey,paused:phase!=='field'||Boolean(panel||study||dive||cast||bambooTrip)};
 const visitorClock=useRef<{key:string|null;elapsed:number;last:number|null;reduced:boolean}>({key:null,elapsed:0,last:null,reduced:false});
 useEffect(()=>{
   if(!visitorKey)return;
   const query=window.matchMedia?.('(prefers-reduced-motion: reduce)');
   const sync=()=>{visitorClock.current.reduced=Boolean(query?.matches);};
   const visibility=()=>{visitorClock.current.last=null;};
   sync();query?.addEventListener?.('change',sync);document.addEventListener('visibilitychange',visibility);
   return()=>{query?.removeEventListener?.('change',sync);document.removeEventListener('visibilitychange',visibility);visibility();};
 },[visitorKey]);
 const getVisitorPoses=useCallback(():readonly IslandLodgeVisitorPose[]=>{
   const view=visitorPresentation.current,clock=visitorClock.current;
   if(!view.route||!view.key||view.paused||document.hidden){
     clock.last=null;
     return [];
   }
   const now=performance.now();
   if(view.key!==clock.key){clock.key=view.key;clock.elapsed=0;clock.last=null;}
   // Clamp renderer gaps rather than jumping across the route after throttling.
   if(clock.last!==null&&!clock.reduced)clock.elapsed+=Math.max(0,Math.min(.1,(now-clock.last)/1000));
   clock.last=now;
   const traveler=sampleIslandLodgeVisitorRoute(view.route,clock.reduced?0:clock.elapsed,movement.current??current.current?.position);
   return traveler?[clock.reduced?{...traveler,moving:false}:traveler]:[];
 },[]);

 const visitorPresented=useCallback((pose:IslandVisitorVisualPose|null)=>{
   const live=visitorPresentation.current,now=performance.now();
   visitorSeen.current=pose&&live.key&&!live.paused&&!document.hidden?{pose,key:live.key,shownAt:now}:null;
   const id=islandVisitorTalkTarget(visitorSeen.current,movement.current??current.current?.position,live.key,now,visitorActionBlocked.current);
   if(visitorCandidate.current!==id){visitorCandidate.current=id;setVisitorAvailable(id);}
 },[]);
 useEffect(()=>{
   const hide=()=>{if(document.hidden)visitorPresented(null);};
   document.addEventListener('visibilitychange',hide);
   return()=>document.removeEventListener('visibilitychange',hide);
 },[visitorPresented]);
 const digSites=useMemo(()=>state?fossilSites(state).filter(s=>s.available):[],
   [state?.seed,conditions?.day,state?.fossilDays,state?.customPonds,state?.customChannel,state?.outdoorFixtures,state?.raisedTerrain,state?.highlandRamp,builtLodgeOrigin]);
 const walk=useCallback((dx:number,dz:number)=>{
   const existing=current.current;if(!existing||existing.bambooExpedition.active||castRef.current)return false;
   const swimming=diveRef.current;
   if(swimming){const next=moveDive(existing,swimming,dx,dz);if(next===swimming)return false;resetPose();changeDive(next);return true;}
   const next=movePlayer(existing,dx,dz,lodgeTravel(existing)?.blocks);if(next===existing)return false;
   resetPose();update(next);return true;
 },[update,changeDive,resetPose,lodgeTravel]);
 const changeCast=(next:FishingCast|null)=>{
   castRef.current=next;setCast(next);setBiting(false);
 };
 const openStudy=()=>{
   if(!current.current||studyAt.current!==null)return;
   studyReturn.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
   studyAt.current=performance.now();clearControls();setStudy(++studyCounter.current);
 };
 const finishStudy=()=>{
   const started=studyAt.current;if(started===null)return;
   const elapsed=performance.now()-started;
   studyAt.current=null;setStudy(0);clearControls();
   if(castRef.current){
     const shifted={...castRef.current,biteAt:castRef.current.biteAt+elapsed,endsAt:castRef.current.endsAt+elapsed};
     castRef.current=shifted;setCast(shifted);
   }
   if(diveRef.current?.submergedAt!=null)changeDive({...diveRef.current,submergedAt:diveRef.current.submergedAt+elapsed});
   window.requestAnimationFrame(()=>{const prior=studyReturn.current;
     if(prior?.isConnected&&prior!==document.body)prior.focus();else studyButton.current?.focus();
   });
 };
 const commitPaid=(next:IslandState)=>{
   const paid=spendIslandEnergy(next);
   if(!paid){setMessage(L('エネルギーが足りません。問題に正解すると回復します。','Solve a question to gain energy.','エネルギーが たりません。もんだいに せいかいすると ふえるよ。'));openStudy();return false;}
   update(paid);setSaveFailure(!persistActiveSlot(paid));return true;
 };
 const commitMaterialOnly=(next:IslandState)=>{
   if(!current.current||!persistActiveSlot(next,current.current)){
     setSaveFailure(true);
     setMessage(L('保存できなかったため変更していません。','Nothing changed because saving failed.','ほぞんできなかったので へんこうしていないよ。'));
     return false;
   }
   update(next);setSaveFailure(false);return true;
 };
 const earnEnergy=()=>{
   const base=current.current;if(!base)return;
   const next=refillIslandEnergy(base);
   update(next);setSaveFailure(!persistActiveSlot(next));
 };
 const startFishing=()=>{
   if(!current.current||panel||castRef.current||diveRef.current)return;
   const next=castLine(current.current,performance.now(),Math.random(),Math.random());
   if(!next||!commitPaid(current.current))return;
   clearControls();setMessage('');changeCast(next);
   if(sound)audioService.playSound('select');
 };
 const scoopInsect=()=>{
   if(!current.current||castRef.current||diveRef.current||panel)return;
   const result=catchInsect(current.current);
   if(result.code==='caught'){
     if(!commitPaid(result.state))return;
     setMessage(L('つかまえた！','Caught one!','つかまえたよ！')+' '+bugName(result.insect));
     if(sound)audioService.playSound('select');
   }else if(result.code==='need-net'){
     setMessage(L('案内所の工作台で虫とりあみを作ろう。','Craft a bug net at the workshop.','あんないじょで むしとりあみを つくろう。'));
   }else if(result.code==='full'){
     setMessage(L('これ以上は持てません。','Your bag is full.','これいじょうは もてないよ。'));
   }
 };
 const reelFishing=()=>{
   const active=castRef.current,base=current.current;
   if(!active||!base)return;
   changeCast(null);
   const result=reelLine(base,active,performance.now());
   if(result.code==='caught'){
     update(result.state);setSaveFailure(!persistActiveSlot(result.state));
     setMessage(L('つれた！','Caught it!','つれたよ！')+' '+fishName(result.fish));
     if(sound)audioService.playSound('select');
   }else if(result.code==='early'){
     setMessage(L('早すぎた！ウキが沈むまで待とう。','Too early! Wait for the float to dip.','はやかった！ ウキが しずむまで まとう。'));
   }else if(result.code==='full'){
     setMessage(L('これ以上は持てません。','Your bag is full.','これいじょうは もてないよ。'));
   }else if(result.code==='late'){
     setMessage(L('魚が逃げた。もう一度つってみよう。','The fish got away. Try another cast.','さかなが にげたよ。もういちど つってみよう。'));
   }
 };
 useEffect(()=>{
   if(!cast||study)return;
   if(phase!=='field'||panel){changeCast(null);return;}
   const wait=window.setTimeout(()=>{if(castRef.current===cast&&studyAt.current===null)setBiting(true);},Math.max(0,cast.biteAt-performance.now()));
   const expire=window.setTimeout(()=>{
     if(castRef.current!==cast||studyAt.current!==null)return;
     changeCast(null);
     setMessage(lang===1?'The fish got away. Try another cast.':lang===2?'さかなが にげたよ。もういちど つってみよう。':'魚が逃げた。もう一度つってみよう。');
   },Math.max(0,cast.endsAt-performance.now()));
   const cancel=()=>changeCast(null);
   const visibility=()=>{if(document.hidden)cancel();};
   window.addEventListener('blur',cancel);window.addEventListener('pagehide',cancel);document.addEventListener('visibilitychange',visibility);
   return()=>{clearTimeout(wait);clearTimeout(expire);window.removeEventListener('blur',cancel);window.removeEventListener('pagehide',cancel);document.removeEventListener('visibilitychange',visibility);};
 },[cast,phase,panel,lang,study]);
 const useResult=(result:ReturnType<typeof interact>,withoutEnergy=false)=>{
   if(withoutEnergy&&result.code==='crafted'){
     if(!commitMaterialOnly(result.state))return;
   }else if(['talk','gathered','crafted','sold'].includes(result.code)){if(!commitPaid(result.state))return;}else update(result.state);
   const copy=RESULTS[result.code];
   setMessage(lang===0||!copy?result.message:copy[lang-1]);
 };
 const enterSea=()=>{
   if(!current.current||panel||castRef.current||diveRef.current)return;
   const next=beginDive(current.current);if(!next)return;
   clearControls();setMessage('');resetPose();changeDive(next);
 };
 const leaveSea=()=>{
   const active=diveRef.current,base=current.current;
   if(!active||!base)return;
   changeDive(null);resetPose();clearControls();setMessage('');
   const next=finishDive(base,active);if(next!==base)update(next);
 };
 const diveAction=()=>{
   const active=diveRef.current,base=current.current;
   if(!active||!base)return;
   const now=performance.now();
   if(active.submergedAt===null){
     if(!commitPaid(base))return;
     clearControls();setMessage('');changeDive(submergeDive(base,active,now));return;
   }
   const result=collectDive(base,active,now);changeDive(result.dive);
   if(result.code==='collected'&&result.catch){
     update(result.state);setSaveFailure(!persistActiveSlot(result.state));
     setMessage(L('海の幸を見つけた！','Found a sea creature!','うみの さちを みつけたよ！')+' '+seaName(result.catch));
     if(sound)audioService.playSound('select');
   }else if(result.code==='searching'){
     setMessage(L('泡の近くでもう少し待とう。','Wait a moment near the bubbles.','あわの ちかくで もうすこし まとう。'));
   }else if(result.code==='full'){
     setMessage(L('これ以上は持てません。','Your bag is full.','これいじょうは もてないよ。'));
   }else if(result.code==='empty'||result.code==='collected-today'){
     setMessage(L('ここにはいないみたい。別の泡を探そう。','Try looking near another patch of bubbles.','べつの あわを さがそう。'));
   }
 };
 useEffect(()=>{
   if(!dive||study)return;
   if(panel||phase!=='field'){leaveSea();return;}
   if(dive.submergedAt===null)return;
   const timer=window.setTimeout(()=>{
     if(diveRef.current!==dive||studyAt.current!==null)return;
     changeDive(tickDive(dive,performance.now()+1));
   },Math.max(0,dive.submergedAt+DIVE_SURFACE_MS-performance.now())+16);
   return ()=>clearTimeout(timer);
 },[dive,panel,phase,changeDive,study]);
 const openFarm=(id:string)=>{clearControls();setMessage('');setActiveFarmId(id);setPanel('farm');};
 const useFarm=(action:(base:IslandState)=>{state:IslandState;code:string},energyCost=1)=>{
   const base=current.current;if(!base||studyAt.current!==null)return;
   const result=action(base);
   const success=result.state!==base;
   if(success){
     const energy=base.energy-energyCost;
     if(!Number.isSafeInteger(energy)||energy<0){
       setMessage(L('エネルギーが足りません。問題に正解すると回復します。','Solve a question to gain energy.','エネルギーが たりません。もんだいに せいかいすると ふえるよ。'));
       openStudy();return false;
     }
     const next={...result.state,energy};
     if(!persistActiveSlot(next,base,undefined,true)){
       setSaveFailure(true);
       setMessage(L('保存できなかったため作業は反映していません。','The save failed. No ingredients, crops or energy were used.','ほぞんできなかったから、ざいりょうも エネルギーも そのままだよ。'));
       return false;
     }
     update(next);setSaveFailure(false);
   }
   const messages:Record<string,[string,string,string]>={
    starter:['初めての種を受け取りました。畑へ行ってみよう。','Your first seeds are ready. Try the garden.','はじめての たねを もらったよ。はたけへ いこう。'],
    bought:['種を買いました。','Seeds purchased.','たねを かったよ。'],
    sown:['種をまきました。','The seed is planted.','たねを まいたよ。'],
    watered:['水をあげました。','Watering complete.','みずを あげたよ。'],
    harvested:['収穫しました！','Harvested!','しゅうかく したよ！'],
    cooked:['料理ができました！','Your dish is ready!','りょうりが できたよ！'],
    'no-produce':['料理に必要な作物が足りません。','Some of the crops listed in the recipe are missing.','りょうりに つかう やさいや くだものが ないよ。'],
    'need-watering-can':['工作台でじょうろを作ろう。','Craft a watering can at the workshop.','こうさくだいで じょうろを つくろう。'],
    'already-watered':['この畑は今日、水やり済みです。','This plot was already watered today.','この はたけは きょう みずやりずみ。'],
    'not-enough-coins':['島コインが足りません。','Not enough island coins.','しまコインが たりません。'],
    'clock-rollback':['島の時計が戻ったため、この作業はまだできません。','The island clock moved back. Try again on a later day.','しまの とけいが もどりました。ひが すすんだら もういちど。'],
    full:['これ以上は持てません。','Your bag is full.','これいじょうは もてないよ。'],
    'greenhouse-built':['温室ができました。中の畑へどうぞ！','The greenhouse is ready. Try the beds inside!','おんしつが できたよ。なかの はたけへ どうぞ！'],
    'greenhouse-materials':['温室を建てる材料か島コインが足りません。','You need the listed materials and coins to build the greenhouse.','おんしつを たてる ざいりょうか コインが たりないよ。'],
    'greenhouse-exists':['もう温室があります。','The greenhouse already exists.','おんしつは もう あるよ。'],
   };
   const copy=messages[result.code];
   setMessage(copy?copy[lang]:success?L('畑の作業ができました。','Garden action complete.','はたけの さぎょうが できたよ。'):L('今はこの作業ができません。','This garden action is not available now.','いまは この さぎょうが できません。'));
   if(success&&sound)audioService.playSound('select');
   return success;
 };
 const openMuseum=()=>{clearControls();setMessage('');setPanel('museum');};
 const makeDonation=(room:MuseumRoom,id:ExhibitId)=>{
   const base=current.current;if(!base||studyAt.current!==null)return;
   const result=room==='fossil'?donateFossil(base,id):donateHabitatSpecimen(base,room,id);
   if(result.code==='donated'){
     if(!commitPaid(result.state))return;
     setMessage(L('寄贈しました。展示室で見られます。','Donated! You can see it in the gallery.','きぞうしたよ。てんじしつで みられるよ。'));
     if(sound)audioService.playSound('select');
   }else setMessage(result.code==='already-donated'?L('この種類はすでに寄贈済みです。','This type has already been donated.','この しゅるいは もう てんじしているよ。'):
     L('この標本は今は寄贈できません。','This specimen cannot be donated right now.','この ひょうほんは いまは わたせないよ。'));
 };
 const observeSeaStar=(choice:unknown)=>{
   const base=current.current;if(!base||panel!=='museum'||studyAt.current!==null)return false;
   const next=recordSeaStarObservation(base,choice);
   if(next===base)return Boolean(base.museumSeaStarObservation);
   if(!persistActiveSlot(next,base)){setSaveFailure(true);return false;}
   update(next);setSaveFailure(false);return true;
 };
 const openAppraisal=()=>{clearControls();setMessage('');setShownFossil(null);setPanel('appraisal');};
 const digAt=(id?:string)=>{
   const base=current.current;if(!base||castRef.current||diveRef.current||panel||studyAt.current!==null)return;
   const result=digFossil(base,id);
   if(result.code==='dug'){
     if(!commitPaid(result.state))return;
     setMessage(L('未鑑定の化石を掘り出した！ 案内所で鑑定できます。','Fossil dug up! Identify it at the hall.','かせきを ほりだしたよ！ あんないじょで なまえを しらべよう。'));
     if(sound)audioService.playSound('select');
     return;
   }
   setMessage(result.code==='need-shovel'?L('工作台でシャベルを作ろう。','Craft a shovel at the workshop.','こうさくだいで シャベルを つくろう。'):
     result.code==='full'?L('これ以上は持てません。','Your bag is full.','これいじょうは もてないよ。'):
     result.code==='already-dug'?L('今日はもうここを掘りました。','This spot was dug today.','きょうは もう ここを ほったよ。'):
     L('地面の×印に近づいて掘ろう。','Move next to a dig mark.','じめんの ×じるしの そばで ほろう。'));
 };
 const appraise=()=>{
   const base=current.current;if(!base||studyAt.current!==null)return;
   const result=identifyFossil(base);
   if(result.code==='identified'&&result.fossil){
     if(!commitPaid(result.state))return;
     setShownFossil(result.fossil);
     setMessage(L('鑑定できました！ 化石図鑑に記録しました。','Identified! Saved to the fossil guide.','なまえが わかったよ！ かせき ずかんに かいたよ。')+' '+fossilName(result.fossil));
     if(sound)audioService.playSound('select');
   }else setMessage(result.code==='need-hall'?L('案内所のそばで鑑定できます。','Identify fossils beside the hall.','あんないじょの そばで しらべられるよ。'):
     result.code==='full'?L('これ以上は持てません。','Your bag is full.','これいじょうは もてないよ。'):
     L('まだ未鑑定の化石がありません。','No unidentified fossils yet.','まだ しらべる かせきは ないよ。'));
 };
 const openResident=(id:string)=>{
   const base=current.current;if(!base||studyAt.current!==null||diveRef.current||castRef.current)return;
   const result=talkToResident(base,id);
   if(result.code!=='talked'&&result.code!=='already-talked'&&result.code!=='clock-rollback'){
     setMessage(L('住民のそばで話しかけよう。','Walk closer to talk.','じゅうみんの そばで はなそう。'));return;
   }
   clearControls();setActiveResidentId(id);setPanel('resident');if(result.state!==base)update(result.state);
   setMessage(result.code==='talked'?L('なかよし度が1上がりました。','Friendship increased by 1.','なかよしどが 1 あがったよ。'):'');
   const person=getResidents(base).find(r=>r.id===id);
   if(person)playResidentVoice(person);
   if(sound)audioService.playSound('select');
 };
 const hearWinterConversation=(ticket:WinterResidentTicket)=>{
   const base=current.current;
   if(!base||panel!=='resident'||!activeResidentId||studyAt.current!==null||diveRef.current||castRef.current)return 'unavailable';
   const result=completeWinterResidentEvent(base,base.winterResidentEvent,activeResidentId,ticket);
   if(result.code!=='heard')return 'unavailable';
   const next={...base,winterResidentEvent:result.ledger};
   if(!persistActiveSlot(next,base)){setSaveFailure(true);return 'save-failed';}
   update(next);setSaveFailure(false);return 'heard';
 };
 const civicSignature=(snapshot:IslandState,comparisonDay:number)=>{
   // Compare both records at the same day boundary. A passive rollover may
   // already be visible in memory although the periodic save has not fired.
   const seasonalPickups=(snapshot.seasonalPickups?.day??0)<comparisonDay?
     {day:comparisonDay,collected:[]}:snapshot.seasonalPickups;
   const bambooExpedition=snapshot.bambooExpedition.lastDay&&comparisonDay<=100_000&&
     snapshot.bambooExpedition.maxDay<comparisonDay?{...snapshot.bambooExpedition,maxDay:comparisonDay}:snapshot.bambooExpedition;
   const {clockMinutes,position,...game}=JSON.parse(writeIslandSave({...snapshot,seasonalPickups,bambooExpedition})).state;
   return JSON.stringify(game,(_,value:unknown)=>value&&typeof value==='object'&&!Array.isArray(value)?
     Object.fromEntries(Object.entries(value).sort(([a],[b])=>a<b?-1:a>b?1:0)):value);
 };
 const commitCivicChange=(base:IslandState,next:IslandState,matches:(saved:IslandState)=>boolean):'done'|'stale'|'save-failed'=>{
   let stale=Boolean(civicConflict.current);
   if(!persistActiveSlot(next,base,undefined,false,saved=>{
     const day=Math.max(getConditions(saved).day,getConditions(base).day);
     stale=!matches(saved)||civicSignature(saved,day)!==civicSignature(base,day);
     return !stale;
   })){if(stale)civicConflict.current=base;setSaveFailure(true);return stale?'stale':'save-failed';}
   update(next);setSaveFailure(false);return 'done';
 };
 const backFromCivicCounter=()=>{civicEntry.current=panel==='post'||panel==='cafe'||panel==='orchard'||panel==='flowerGarden'||panel==='lodgeMove'||panel==='consultation'||panel==='bakery'?panel:'bank';setMessage('');setPanel('workshop');};
 const openFlowerGarden=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current||!orchardEntrance(base))return;
   clearControls();setMessage('');setPanel('flowerGarden');
 };
 const actInFlowerGarden=(p:IslandPoint,a:GardenAction):GardenResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='flowerGarden'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const prepared=workFlowerGarden(base,p,a);
   if(!prepared.state)return prepared.code;
   const saved=commitCivicChange(base,prepared.state,state=>sameFlowerGarden(state.flowerGarden,base.flowerGarden));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved;
 };
 const openOrchard=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current||!orchardEntrance(base))return;
   clearControls();setMessage('');setPanel('orchard');
 };
 const actInOrchard=(p:IslandPoint,a:OrchardAction):OrchardCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='orchard'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const prepared=tendOrchard(base,p,a);
   if(!prepared.state)return prepared.code;
   const saved=commitCivicChange(base,prepared.state,state=>sameOrchard(state.orchard,base.orchard));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved;
 };
 const openCafe=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current||!islandCafeEntrance(base))return;
   clearControls();setMessage('');setPanel('cafe');
 };
 const serveAtCafe=(p:IslandPoint,ticket:CafeTicket):CafeCode|'served'=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='cafe'||studyAt.current!==null||castRef.current||diveRef.current)return 'too-far';
   const prepared=applyCafeServing(base,p,ticket);
   if('code' in prepared)return prepared.code;
   const saved=commitCivicChange(base,prepared.state,state=>sameCafeTicket(state,ticket));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');
   return 'served';
 };
 const saveBankTransfer=(ticket:BankTicket):BankFailure|'done'=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='bank'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=applyIslandBankTransfer(base,ticket);
   if('code' in result)return result.code;
   // Compare all persisted gameplay state (not the passive clock or live feet) so a
   // transfer never rolls back a crop, meal, gift or construction from another tab.
   const saved=commitCivicChange(base,result.state,saved=>sameIslandBankBasis(saved,ticket));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');
   return 'done';
 };
 const applyProduceShipment=(ticket:ProduceShippingTicket,action:ProduceShippingAction)=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='market'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=prepareProduceShipping(base,ticket,action);
   if(result.state===base)return result.code;
   if(!persistActiveSlot(result.state,base)){setSaveFailure(true);return 'save-failed';}
   update(result.state);setSaveFailure(false);
   return result.code;
 };
 const takeMeal=(id:DishId)=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='inventory'||studyAt.current!==null||castRef.current||diveRef.current)return;
   const result=eatIslandDish(base,id);
   if(result.code!=='ate'){
     setMessage(result.code==='energy-full'?L('これ以上エネルギーを増やせません。','You cannot gain any more energy.','これいじょう エネルギーを ふやせないよ。'):
       L('この料理はもう食べられません。','This serving is no longer available.','この りょうりは もう たべられないよ。'));return;
   }
   if(!persistActiveSlot(result.state,base,undefined,true)){
     setSaveFailure(true);setMessage(L('保存できなかったため料理は使っていません。','The save failed. The meal was not used.','ほぞんできなかったから りょうりは そのままだよ。'));return;
   }
   update(result.state);setSaveFailure(false);setMealChoice(undefined);
   setMessage(L(`料理を食べてエネルギーが ${MEAL_ENERGY} 増えました。`,`The meal restored ${MEAL_ENERGY} energy.`,`りょうりを たべて エネルギーが ${MEAL_ENERGY} ふえたよ。`));
 };
 const sendGift=(gift:Item)=>{
   const base=current.current;if(!base||!activeResidentId||studyAt.current!==null)return;
   const result=giveResidentGift(base,activeResidentId,gift);
   if(result.code==='gifted'){
     const lastGift=(s:IslandState)=>Object.entries(s.friendships).find(([id])=>id===activeResidentId)?.[1].lastGiftDay??0;
     if(isIslandDish(gift)&&!persistActiveSlot(result.state,base,undefined,true,saved=>lastGift(saved)===lastGift(base))){
       setSaveFailure(true);setMessage(L('保存できなかったため料理は渡していません。','The meal gift was not saved. Nothing changed.','ほぞんできなかったから、りょうりは わたして いないよ。'));return;
     }
     if(isIslandDish(gift))setSaveFailure(false);
     update(result.state);
     const n=result.delta??0;
     setMessage(result.liked?L('大好物だったみたい！ なかよし度 +'+n,'A favorite! Friendship +'+n,'だいすきな ものだったよ！ なかよしど +'+n):L('贈り物を渡しました。 なかよし度 +'+n,'Gift given. Friendship +'+n,'おくりものを わたしたよ。 なかよしど +'+n));
     if(sound)audioService.playSound('select');
   }else setMessage(result.code==='need-energy'?L('エネルギーが足りません。','Not enough energy.','エネルギーが たりないよ。'):result.code==='too-far'?L('住民が移動しました。そばで話しかけよう。','The resident moved. Walk closer.','じゅうみんが いどうしたよ。そばまで いこう。'):L('今はこの贈り物を渡せません。','You cannot give this gift right now.','いまは この おくりものを わたせないよ。'));
 };
 const useResidentErrand=(action:'accept'|'deliver')=>{
   const base=current.current;if(!base||!activeResidentId||studyAt.current!==null)return;
   const result=(action==='accept'?acceptResidentErrand:deliverResidentErrand)(base,activeResidentId);
   if(result.code==='accepted'){
     update(result.state);setSaveFailure(!persistActiveSlot(result.state));
     setMessage(L('おつかいを引き受けました。','Errand accepted.','おつかいを ひきうけたよ。'));
   }else if(result.code==='delivered'){
     update(result.state);setSaveFailure(!persistActiveSlot(result.state));
     setMessage(L('おつかい完了。お礼を受け取りました！','Errand complete. You received your reward!','おつかい おわり。おれいを もらったよ！'));
     if(sound)audioService.playSound('select');
   }else {
     setMessage(result.code==='too-far'?L('住民のそばで話そう。','Move closer to the resident.','じゅうみんの そばで はなそう。'):
       result.code==='need-energy'?L('エネルギーが足りません。','Not enough energy.','エネルギーが たりないよ。'):
       L('今はおつかいを進められません。','This errand can’t be updated right now.','いまは おつかいを すすめられないよ。'));
   }
 };
 const changeLodgeBookmark=(change:LodgeBookmarkChange)=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null)return 'stale';
   const result=prepareLodgeBookmarkChange(base,change);
   if(result.code!=='ready')return result.code;
   if(!persistActiveSlot(result.state,base))return 'save-failed';
   update(result.state);setSaveFailure(false);
   return change.action==='remember'?'saved':'removed';
 };
 const openBakery=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current||!orchardEntrance(base))return;
   clearControls();setMessage('');setPanel('bakery');
 };
 const actInBakery=(p:IslandPoint,a:BakeryAction):BakeryCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='bakery'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=workBakery(base,p,a);
   if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,persisted=>sameBakery(persisted.bakery,base.bakery));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');
   return result.code;
 };
 const openConsultation=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current||!orchardEntrance(base))return;
   clearControls();setMessage('');setPanel('consultation');
 };
 const stampConsultation=(goal:ConsultationGoal):ConsultationCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='consultation'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=recordConsultation(base,goal);
   if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,persisted=>sameConsultation(persisted.consultation,base.consultation));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');return 'stamped';
 };
 const openLodgeMove=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current||!orchardEntrance(base)||lodgeTravel(base)?.view.code!=='active')return;
   clearControls();setMessage('');setPanel('lodgeMove');
 };
 const moveBuiltLodge=(choice:LodgeMoveChoice):LodgeMoveCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='lodgeMove'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=prepareLodgeMove(base,lodgeMoveHistory.current,choice);
   if(!('next'in result))return result.code;
   const saved=commitCivicChange(base,result.next,persisted=>sameIslandLodgeConstruction(persisted.lodgeConstruction,base.lodgeConstruction));
   if(saved!=='done')return saved;
   lodgeMoveHistory.current=result.history;
   resetPose();if(sound)audioService.playSound('select');
   return result.code;
 };
 const buildLodge=(claim:LodgeConstructionConsent)=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current)return 'stale';
   const candidate=prepareIslandLodgeConstruction(base,claim);
   if(candidate.code!=='ready')return candidate.code==='already-built'?'already-built':'stale';
   if(!persistActiveSlot(candidate.state,base)){setSaveFailure(true);return 'save-failed';}
   update(candidate.state);setSaveFailure(false);
   return 'built';
 };
 const lodgeEntryButton=useRef<HTMLButtonElement>(null);
 const enterBuiltLodge=()=>{
   const base=current.current;
   if(!base||panel||phase!=='field'||studyAt.current!==null||castRef.current||diveRef.current||base.bambooExpedition.active)return false;
   const view=lodgeTravel(base)?.view;
   if(!view||!isLodgeConstructionEntrance(view,base.position))return false;
   clearControls();resetPose();setMessage('');setPanel('lodge');
   return true;
 };
 const stayAtBuiltLodge=(claim:LodgeStayClaim):LodgeStaySaveResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='lodge'||studyAt.current!==null||castRef.current||diveRef.current)return 'stale';
   const candidate=prepareIslandLodgeStay(base,inspectIslandLodgeConstruction(base),claim);
   if(candidate.code!=='ready')return 'stale';
   if(!persistActiveSlot(candidate.state,base)){setSaveFailure(true);return 'save-failed';}
   update(candidate.state);setSaveFailure(false);
   return 'stayed';
 };
 const takeLodgePostcard=(claim:LodgePostcardClaim):'received'|'save-failed'|'stale'=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='lodge'||studyAt.current!==null||castRef.current||diveRef.current)return 'stale';
   const candidate=prepareLodgePostcard(base,inspectIslandLodgeConstruction(base),claim);
   if(candidate.code!=='ready')return 'stale';
   if(!persistActiveSlot(candidate.state,base)){setSaveFailure(true);return 'save-failed';}
   update(candidate.state);setSaveFailure(false);
   return 'received';
 };
 const exitBuiltLodge=()=>{
   clearControls();setPanel(null);setMessage('');
   requestAnimationFrame(()=>lodgeEntryButton.current?.focus());
 };
 const buildHouse=()=>{
   const base=current.current;if(!base||studyAt.current!==null||!confirmHomeUpgrade)return;
   const result=homeUpgrade(base);
   if(result.code==='upgraded'){
     update(result.state);setSaveFailure(!persistActiveSlot(result.state));setConfirmHomeUpgrade(false);
     setMessage(L('小さな一軒家ができました！ 家具はそのままです。','Your cottage is ready! Your furniture stayed in place.','ちいさな いえが できたよ！ かぐは そのまま。'));
     if(sound)audioService.playSound('select');
   }else if(result.code==='need-energy')openStudy();
   else setMessage(result.code==='no-material'?L('木材と石が足りません。','You need more wood and stone.','もくざいと いしが たりないよ。'):
     result.code==='not-enough-coins'?L('島コインが足りません。','You need more island coins.','しまコインが たりないよ。'):
     L('案内所のそばで増築できます。','Upgrade beside the hall.','あんないじょの そばで いえを ひろく できるよ。'));
 };
 const bridgeBlocked=(base:IslandState)=>studyAt.current!==null||diveRef.current!==null||
   castRef.current!==null||Boolean(base.bambooExpedition.active)||Boolean(homeSession);
 const openBridges=()=>{
   const base=current.current;if(phase!=='field'||!base||bridgeBlocked(base))return;
   clearControls();resetPose();setMessage('');setBridgeSelection(null);setPanel('bridges');
 };
 const bridgeFailure=(code:BridgeHistoryCode)=>{
   switch(code){
     case 'on-bridge':return L('橋の上では撤去できません。岸へ移動してください。','Step onto a bank before removing this bridge.','はしの うえでは とりのぞけないよ。きしに いこう。');
     case 'not-at-bank':return L('対象の橋の岸辺に近づいてください。','Move closer to either bank of this bridge.','この はしの きしに ちかづいてね。');
     case 'would-block':return L('島の通り道を保てないため変更できません。','This change would block an island route.','しまの みちが とおれなくなるから、かえられないよ。');
     case 'reserved':case 'overlap':return L('道や別の橋などがあるため変更できません。','A path, another bridge, or a landmark is in the way.','みちや ほかの はしなどが あるから、かえられないよ。');
     case 'not-enough':return L('木材、石、またはエネルギーが足りません。','Not enough wood, stone, or energy.','もくざい、いし、または エネルギーが たりないよ。');
     case 'material-full':return L('持ち物に返却する材料の空きがありません。','Make room in your bag for the refunded materials.','もどる ざいりょうを いれる あきが ないよ。');
     case 'energy-full':return L('エネルギーが上限のため返却できません。','Your energy is too full for the refund.','エネルギーが いっぱいで もどせないよ。');
     case 'limit':return L('かけられる橋の数が上限です。','You have reached the bridge limit.','これいじょう はしを かけられないよ。');
     case 'history-conflict':case 'not-found':case 'no-history':return L('橋の状態が変わったため操作できません。','The bridge has changed, so this edit cannot be replayed.','はしの ようすが かわったから、そうさ できないよ。');
     default:return L('この場所には安全な橋をかけられません。','A safe bridge cannot be built here.','ここには あんぜんな はしを かけられないよ。');
   }
 };
 const lodgeEditAllowed=<H,>(base:IslandState,history:H,candidate:IslandState,nextHistory:H)=>{
   if(!wouldPreserveIslandChannel(candidate)){
     setMessage(L('水路を壊したり通り道をふさいだりする変更はできません。','This change would conflict with the channel or block access.','すいろを こわしたり、とおりみちを ふさいだり できないよ。'));
     return false;
   }
   const guarded=guardIslandLodgeGeometryEdit(base,history,candidate,nextHistory);
   if(guarded.code==='ready')return true;
   setMessage(L('宿の建物や入口をふさぐ変更はできません。','This change would block the lodge or its entrance.','やどや いりぐちを ふさぐ へんこうは できないよ。'));
   return false;
 };
 const editBridge=(action:IslandBridgeEdit|'undo'|'redo')=>{
   const base=current.current;if(phase!=='field'||panel!=='bridges'||!base||bridgeBlocked(base))return;
   const history=bridgeHistory.current;
   const result=action==='undo'?undoIslandBridge(base,history):action==='redo'?redoIslandBridge(base,history):editIslandBridge(base,history,action);
   if(result.state===base){setMessage(bridgeFailure(result.code));return;}
   if(!wouldPreserveIslandOutdoorFixtures(result.state)){setMessage(outdoorConflict());return;}
   if(!wouldPreserveIslandPonds(result.state)){setMessage(pondConflict());return;}
   if(!wouldPreserveIslandHighlands(result.state)){setMessage(highlandConflict());return;}
   if(!lodgeEditAllowed(base,history,result.state,result.history))return;
   if(!persistActiveSlot(result.state,base)){
     setSaveFailure(true);
     setMessage(L('保存できなかったので、橋と履歴は変更していません。','The save failed. Your bridges and edit history did not change.','ほぞんできなかったから、はしも りれきも そのままだよ。'));
     return;
   }
   bridgeHistory.current=result.history;setBridgeSelection(null);resetPose();update(result.state);setSaveFailure(false);
   setMessage(result.code==='placed'?L('橋をかけました。','Bridge built.','はしを かけたよ。'):
     result.code==='removed'?L('橋を撤去しました。','Bridge removed.','はしを とりのぞいたよ。'):
     result.code==='undone'?L('橋づくりを1つ元に戻しました。','Undid one bridge edit.','はしづくりを ひとつ もどしたよ。'):
     L('橋づくりを1つやり直しました。','Redid one bridge edit.','はしづくりを ひとつ やりなおしたよ。'));
 };
 const pondConflict=()=>L('池があるため、この場所は変更できません。','An existing pond prevents this change.','いけが あるから、ここは かえられないよ。');
 const openPonds=()=>{
   const base=current.current;
   if(phase!=='field'||panel!=='map'||!base||bridgeBlocked(base))return;
   clearControls();resetPose();setPondSelection(undefined);setMessage('');setPanel('ponds');
 };
 const resetChannelDraft=()=>{setChannelSelection([]);setChannelFill(false);setFallDraft(undefined);};
 const openChannel=()=>{
   const base=current.current;
   if(phase!=='field'||panel!=='map'||!base||bridgeBlocked(base))return;
   clearControls();resetPose();resetChannelDraft();setMessage('');setPanel('channel');
 };
 const addChannel=(dx:number,dz:number)=>{
   const base=current.current;
   if(phase!=='field'||panel!=='channel'||!base||base.customChannel||bridgeBlocked(base))return;
   setChannelSelection(old=>{
     const last=old.at(-1)??base.position,point={x:last.x+dx,z:last.z+dz};
     return old.length>=MAX_CHANNEL_LENGTH||sameMovementPoint(base.position,point)||old.some(p=>sameMovementPoint(p,point))?old:[...old,point];
   });
   setMessage('');
 };
 const changeChannel=(action:'edit'|'fall'|'undo'|'redo')=>{
   const base=current.current;
   if(phase!=='field'||panel!=='channel'||!base||bridgeBlocked(base))return;
   const history=channelHistory.current;
   if(action==='fall'&&!fallDraft)return;
   const result=action==='fall'&&fallDraft?recordWaterfallEdit(base,history,fallDraft.end,fallDraft.action):
     action==='undo'||action==='redo'?replayChannelEdit(base,history,action):recordChannelEdit(base,history,channelTiles,channelFill?'fill':'dig');
   if(result.state===base){setMessage(channelMessage(result.code,lang));return;}
   if(!lodgeEditAllowed(base,history,result.state,result.history))return;
   if(!persistActiveSlot(result.state,base)){
     setSaveFailure(true);setMessage(L('保存できなかったので水路と履歴は変更していません。','The save failed. The channel and its history did not change.','ほぞんできなかったから、すいろと きろくは そのままだよ。'));return;
   }
   channelHistory.current=result.history;
   clearControls();resetPose();resetChannelDraft();update(result.state);setSaveFailure(false);setMessage(channelMessage(result.code,lang));
 };
 const changePond=(action:'edit'|'undo'|'redo')=>{
   const base=current.current;
   if(phase!=='field'||panel!=='ponds'||!base||bridgeBlocked(base))return;
   const history=pondHistory.current;
   if(action==='edit'&&!pondSelection)return;
   const result=action==='edit'&&pondSelection?recordIslandPondEdit(base,history,pondSelection.point,pondSelection.action):
     replayIslandPondEdit(base,history,action==='undo'?'undo':'redo');
   if(!('world' in result)){
     setMessage(result.code==='need-energy'?L('エネルギーが足りません。','You need more energy.','エネルギーが たりないよ。'):
       result.code==='too-far'?L('対象のマスに近づいてください。','Move next to the selected tile.','その マスの となりへ いこう。'):
       L('安全に編集できる場所ではありません。','This tile cannot be edited safely.','ここは あんぜんに かえられないよ。'));
     return;
   }
   if(!lodgeEditAllowed(base,history,result.state,result.history))return;
   if(!persistActiveSlot(result.state,base)){
     setSaveFailure(true);setMessage(L('保存できなかったので池は変更していません。','The save failed. Your ponds did not change.','ほぞんできなかったから、いけは そのままだよ。'));return;
   }
   pondHistory.current=result.history;
   update(result.state);resetPose();setPondSelection(undefined);setSaveFailure(false);
   setMessage(result.code==='undone'?L('池づくりを1つ元に戻しました。','Undid one pond edit.','いけづくりを ひとつ もどしたよ。'):
     result.code==='redone'?L('池づくりを1つやり直しました。','Redid one pond edit.','いけづくりを ひとつ やりなおしたよ。'):
     result.code==='dug'?L('小さな池を掘りました。','A small pond is ready.','ちいさな いけを ほったよ。'):
     L('池を埋め戻しました。','The pond is filled.','いけを うめもどしたよ。'));
 };
 const highlandConflict=()=>L('造成した高台があるため、この場所は変更できません。','A raised highland prevents this edit.','たかだいが あるから、ここは かえられないよ。');
 const openHighlands=()=>{
   const base=current.current;
   if(phase!=='field'||panel!=='map'||!base||bridgeBlocked(base))return;
   clearControls();resetPose();setHighlandDirection(null);setRampDirection(null);setMessage('');setPanel('highlands');
 };
 const changeHighlandAccess=(action:HighlandRampAction|'undo'|'redo')=>{
   const base=current.current;
   if(phase!=='field'||panel!=='highlands'||!base||bridgeBlocked(base))return;
   const result=typeof action==='string'?replayHighlandAccess(base,accessHistory.current,action):
     recordHighlandAccess(base,accessHistory.current,action);
   if(result.state===base){
     setMessage(result.code==='no-history'||result.code==='history-conflict'?L('この工事履歴は使えません。','This access edit cannot be replayed.','この こうじの きろくは つかえないよ。'):
       result.code==='energy-full'?L('エネルギーを戻せません。','There is no room to refund the energy.','エネルギーを もどせないよ。'):
       result.code==='undone'||result.code==='redone'?'':rampFailure(result.code,lang));
     return;
   }
   if(!lodgeEditAllowed(base,undefined,result.state,undefined))return;
   const stairs=(result.state.highlandRamp??base.highlandRamp)?.style==='stairs';
   if(!persistActiveSlot(result.state,base)){
     setSaveFailure(true);setMessage(stairs?L('保存できず、階段は変更していません。','The save failed. Your stairs did not change.','ほぞん できなかったから、かいだんは そのままだよ。'):
       L('保存できず、坂は変更していません。','The save failed. Your ramp did not change.','ほぞん できなかったから、さかは そのままだよ。'));return;
   }
   accessHistory.current=result.history;
   setRampDirection(null);resetPose();update(result.state);setSaveFailure(false);
   if(result.code==='undone'||result.code==='redone'){
     setMessage(result.code==='undone'?L('坂・階段の工事を1つ元に戻しました。','Undid one access edit.','さか・かいだんの こうじを ひとつ もどしたよ。'):
       L('坂・階段の工事を1つやり直しました。','Redid one access edit.','さか・かいだんの こうじを ひとつ やりなおしたよ。'));
     return;
   }
   if(stairs){setMessage(result.code==='placed'?L('高台へ登る階段を作りました。','Stairs now connect to the highland.','たかだいへ のぼる かいだんを つくったよ。'):
     L('階段を撤去しました。','Stairs removed.','かいだんを とりのぞいたよ。'));return;}
   setMessage(result.code==='placed'?L('高台へ登る坂をかけました。','A ramp now connects to the highland.','たかだいへ のぼる さかを かけたよ。'):
    L('坂を撤去しました。','Ramp removed.','さかを とりのぞいたよ。'));
 };
 const changeHighlandHistory=(action:IslandHighlandAction|'undo'|'redo')=>{
   const base=current.current;
   if(phase!=='field'||panel!=='highlands'||!base||bridgeBlocked(base))return;
   const history=highlandHistory.current;
   const result=action==='undo'?undoIslandHighland(base,history):action==='redo'?
     redoIslandHighland(base,history):editIslandHighland(base,history,action);
   if(result.state===base){setMessage(highlandFailure(result.code,lang));return;}
   if(!lodgeEditAllowed(base,history,result.state,result.history))return;
   if(!persistActiveSlot(result.state,base)){
     setSaveFailure(true);setMessage(L('保存できず、高台は変更していません。','The save failed. Your highlands did not change.','ほぞん できなかったから、たかだいは そのままだよ。'));return;
   }
   highlandHistory.current=result.history;
   update(result.state);resetPose();setHighlandDirection(null);setSaveFailure(false);
   setMessage(result.code==='undone'?L('高台づくりを1つ元に戻しました。','Undid one highland edit.','たかだいづくりを ひとつ もどしたよ。'):
     result.code==='redone'?L('高台づくりを1つやり直しました。','Redid one highland edit.','たかだいづくりを ひとつ やりなおしたよ。'):
     result.code==='raised'?L('土地を一段高くしました。','Terrain raised one level.','とちを いちだん たかく したよ。'):
     L('元の草地に戻しました。','The original grassland is restored.','もとの くさちに もどしたよ。'));
 };
 const outdoorConflict=()=>L('屋外設備があるため、この場所は変更できません。','An outdoor fixture prevents this change.','そとの どうぐが あるから、ここは かえられないよ。');
 const openOutdoors=()=>{
   const base=current.current;
   if(phase!=='field'||panel!=='map'||!base||bridgeBlocked(base))return;
   clearControls();resetPose();setOutdoorDirection(null);setOutdoorTool('low-fence');setMessage('');setPanel('outdoor');
 };
 const selectOutdoorTile=(i:number)=>{
   const base=current.current;
   if(!base||bridgeBlocked(base)||!OUTDOOR_DIRECTIONS[i])return;
   const [dx,dz]=OUTDOOR_DIRECTIONS[i];
   setOutdoorDirection(i);setOutdoorTool(isIslandOutdoorOccupied(base,{x:base.position.x+dx,z:base.position.z+dz})?'rotate':'low-fence');setMessage('');
 };
 const changeOutdoorHistory=(action:IslandOutdoorAction|'undo'|'redo')=>{
   const base=current.current;
   const light=typeof action!=='string'&&action.kind==='toggle-light';
   if(phase!=='field'||(panel!=='outdoor'&&!(light&&panel===null))||!base||bridgeBlocked(base))return;
   const history=outdoorHistory.current;
   const result=action==='undo'?undoIslandOutdoor(base,history):action==='redo'?redoIslandOutdoor(base,history):editIslandOutdoor(base,history,action);
   if(result.state===base){setMessage(outdoorFailure(result.code,lang));return;}
   if(!wouldPreserveIslandHighlands(result.state)){setMessage(highlandConflict());return;}
   if(!lodgeEditAllowed(base,history,result.state,result.history))return;
   if(!persistActiveSlot(result.state,base)){
     setSaveFailure(true);setMessage(L('保存できなかったので設備は変更していません。','The save failed. Your fixtures did not change.','ほぞんできなかったから、そとの どうぐは そのままだよ。'));return;
   }
   outdoorHistory.current=result.history;
   update(result.state);setSaveFailure(false);
   if(!light){resetPose();setOutdoorDirection(null);}
   setMessage(result.code==='undone'?L('屋外設備の編集を1つ元に戻しました。','Undid one outdoor edit.','そとの どうぐの へんしゅうを ひとつ もどしたよ。'):
     result.code==='redone'?L('屋外設備の編集を1つやり直しました。','Redid one outdoor edit.','そとの どうぐの へんしゅうを ひとつ やりなおしたよ。'):
     result.code==='placed'?L('屋外設備を設置しました。','Fixture placed.','そとの どうぐを おいたよ。'):
     result.code==='rotated'?L('設備を90°回しました。','Fixture rotated 90°.','どうぐを 90° まわしたよ。'):
     result.code==='lit'?L('ランタンをつけました。','Lantern turned on.','ランタンを つけたよ。'):
     result.code==='unlit'?L('ランタンを消しました。','Lantern turned off.','ランタンを けしたよ。'):
     L('屋外設備を撤去しました。','Fixture removed.','そとの どうぐを とりのぞいたよ。'));
 };
 const openPaths=()=>{
   const base=current.current;if(!base||studyAt.current!==null||diveRef.current||castRef.current)return;
   clearControls();resetPose();setMessage('');setPathTool('stone');setPathTarget({...base.position});setPanel('paths');
 };
 const changePathHistory=(action:'edit'|'undo'|'redo',points?:readonly IslandPoint[])=>{
   const base=current.current;if(!base||!pathTarget||studyAt.current!==null)return false;
   const history=pathHistory.current;
   const style=pathTool==='remove'?null:pathTool;
   const operation=action==='edit'?(points?editIslandPathBatch(base,history,points,style):editIslandPath(base,history,pathTarget,style)):
     action==='undo'?undoIslandPath(base,history):redoIslandPath(base,history);
   const notices={
     placed:L('道を敷きました。','Path laid.','みちを つくったよ。'),
     removed:L('道をはがしました。','Path removed.','みちを はがしたよ。'),
     undone:L('道づくりを1つ元に戻しました。','Undid one path edit.','みちづくりを ひとつ もどしたよ。'),
     redone:L('道づくりを1つやり直しました。','Redid one path edit.','みちづくりを ひとつ やりなおしたよ。'),
   } as const;
   if(Object.hasOwn(notices,operation.code)){
     if(!wouldPreserveIslandOutdoorFixtures(operation.state)){setMessage(outdoorConflict());return false;}
     if(!wouldPreserveIslandPonds(operation.state)){setMessage(pondConflict());return false;}
     if(!wouldPreserveIslandHighlands(operation.state)){setMessage(highlandConflict());return false;}
     if(!lodgeEditAllowed(base,history,operation.state,operation.history))return false;
     if(!persistActiveSlot(operation.state,base)){setSaveFailure(true);return false;}
     pathHistory.current=operation.history;update(operation.state);setSaveFailure(false);
     const count=operation.count??1;
     setMessage(count>1&&action==='edit'?(style===null?L(`${count}マスの道をはがしました。`,`Removed ${count} path tiles.`,`${count}マスの みちを はがしたよ。`):
       L(`${count}マスに道を敷きました。`,`Laid ${count} path tiles.`,`${count}マスに みちを つくったよ。`)):notices[operation.code as keyof typeof notices]);
     if(sound)audioService.playSound('select');
     return true;
   }else{
     const failure=operation.code==='locked-style'?L('案内所の暮らし相談で使えるようになります。','Unlock this style at the guide hall consultation.','あんないじょの くらしそうだんで つかえるように なるよ。'):
       operation.code==='too-far'?L('対象のマスに近づいてください。','Move closer to the target tile.','その マスの そばに いこう。'):
       operation.code==='energy-full'||operation.code==='material-full'?L('持ち物やエネルギーに空きが必要です。','You need space for the refund.','もちものや エネルギーに あきが いるよ。'):
       L('今はこの操作をやり直せません。','This edit can’t be changed right now.','いまは この そうさを かえられないよ。');
     setMessage(failure);
     return false;
   }
 };
 const openMailbox=()=>{
   const base=current.current;if(!base||studyAt.current!==null||castRef.current||diveRef.current||!mailboxAvailable(base))return;
   clearControls();setMessage('');setPanel('mail');if(sound)audioService.playSound('select');
 };
 const mailFailure=(stale:boolean)=>setMessage(stale?
   L('別の操作で記録が変わりました。島を開き直してください。','The island record changed. Reopen the island.','しまの きろくが かわったよ。しまを ひらきなおしてね。'):
   L('保存できませんでした。手紙とエネルギーは変えていません。','Could not save. Mail and energy are unchanged.','ほぞん できなかったよ。てがみと エネルギーは そのままです。'));
 const openPostOffice=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current||!postOfficeAvailable(base))return;
   clearControls();setMessage('');setPanel('post');
 };
 const sendMail=(id:string,template:MailTemplate)=>{
   const base=current.current;
   if(!base||(panel!=='mail'&&panel!=='post')||studyAt.current!==null||castRef.current||diveRef.current)return;
   const result=sendResidentMail(base,id,template,panel==='post'?'post':'home');
   if(result.code==='sent'){
     const saved=commitCivicChange(base,result.state,saved=>sameResidentMail(saved,base));
     if(saved!=='done'){mailFailure(saved==='stale');return;}
     setMessage(L('手紙を送りました。返事は翌日から届きます。','Letter sent. Look for a reply from tomorrow.','てがみを おくったよ。おへんじは あしたから。'));
     if(sound)audioService.playSound('select');
   }else if(result.code==='need-energy')openStudy();
   else setMessage(L('今は手紙を送れません。','You can’t send a letter right now.','いまは てがみを おくれないよ。'));
 };
 const readMail=(id:string,day:number)=>{
   const base=current.current;
   if(!base||(panel!=='mail'&&panel!=='post')||studyAt.current!==null||castRef.current||diveRef.current)return false;
   const result=readResidentReply(base,id,day,panel==='post'?'post':'home');
   if(result.code==='read'){
     const saved=commitCivicChange(base,result.state,saved=>sameResidentMail(saved,base));
     if(saved!=='done'){mailFailure(saved==='stale');return false;}
     setMessage('');return true;
   }
   if(result.code==='already-read')return true;
   setMessage(L('まだ返信を読めません。','The reply isn’t available yet.','まだ おへんじは よめないよ。'));return false;
 };
 const openHome=()=>{
   const base=current.current;
   if(!base||studyAt.current!==null||diveRef.current||castRef.current)return;
   const room=enterHome(base);if(!room)return;
   clearControls();resetPose();setMessage('');setHomeSession(room);setPanel('home');
   if(sound)audioService.playSound('select');
 };
 const closeHome=()=>{
   const base=current.current;if(base&&homeSession){const next=exitHome(base,homeSession);if(next!==base)update(next);}
   setHomeSession(null);setMessage('');setPanel(null);
 };
 const onHomeDining=(p:IslandPoint,action:DiningAction)=>{
   const base=current.current;
   if(!base||panel!=='home'||!homeSession||studyAt.current!==null||castRef.current||diveRef.current)return false;
   const result=useDiningTable(base,homeSession,p,action);
   if(result.state!==base){
     const saved=commitCivicChange(base,result.state,persisted=>sameHomeDining(persisted.homeFurnishings,base.homeFurnishings));
     if(saved!=='done'){
       setMessage(saved==='stale'?L('別の操作で記録が変わりました。島を開き直してください。','The island record changed. Reopen the island.','しまの きろくが かわったよ。しまを ひらきなおしてね。'):
        L('保存できなかったため、料理はそのままです。','The save failed. The food is unchanged.','ほぞんできなかったので りょうりは そのままです。'));return false;
     }
     if(sound)audioService.playSound('select');
   }
   const text:Record<typeof result.code,readonly [string,string,string]>={
    plated:['食卓に料理を並べました。','The meal is on the table.','しょくたくに りょうりを ならべたよ。'],
    served:['1皿食べてエネルギーが2増えました。','One serving restored 2 energy.','ひとさら たべて エネルギーが 2 ふえたよ。'],
    returned:['残りの料理を持ち物に戻しました。','Leftovers are back in your bag.','のこりの りょうりを もちものへ もどしたよ。'],
    'table-too-far':['食卓の隣に近づいてください。','Move next to the dining table.','しょくたくの となりへ いこう。'],
    'table-full':['食卓には同じ料理を3皿まで並べられます。','The table holds up to three servings of one dish.','おなじ りょうりを 3さらまで ならべられるよ。'],
    'no-meal':['使える料理がありません。','There are no servings available.','つかえる りょうりが ないよ。'],
    'bag-full':['持ち物に料理を戻す空きがありません。','Make room in your bag for the leftovers.','もちものに りょうりを もどす あきが ないよ。'],
    'invalid-serving':['料理と皿数を確認してください。','Check the dish and serving count.','りょうりと さらの かずを たしかめてね。'],
    'energy-full':['これ以上エネルギーは増やせません。','You cannot gain any more energy.','これいじょう エネルギーは ふやせないよ。'],
   };
   setMessage(text[result.code][lang]);return result.state!==base;
 };
 const homeAction=(perform:(base:IslandState,room:HomeSession)=>HomeResult)=>{
   const base=current.current;if(!base||!homeSession||studyAt.current!==null)return;
   const result=perform(base,homeSession);
   const checks:Partial<Record<HomeResult['code'],[string,string,string]>>={
    placed:['家具を置きました。','Furniture placed.','かぐを おいたよ。'],
    rotated:['家具の向きを変えました。','Furniture rotated.','かぐの むきを かえたよ。'],
    removed:['家具を持ち物に戻しました。','Furniture returned to your bag.','かぐを もちものへ もどしたよ。'],
    overlap:['家具が重なっています。','There is furniture in the way.','かぐが かさなっているよ。'],
    'table-served':['食卓を片づける前に料理を持ち物に戻してください。','Return the food before putting the table away.','しょくたくを かたづける まえに りょうりを もどしてね。'],
    'blocked-door':['出入口を空けておこう。','Keep the doorway clear.','でいりぐちを あけておこう。'],
    'blocked-route':['部屋を歩けるように通路を空けよう。','Leave a path to every open tile.','へやを あるけるように みちを あけよう。'],
    'occupied-by-player':['立っているマスには置けません。','Move away from that tile first.','たっている マスには おけないよ。'],
   };
   if(result.state!==base){
     if(result.furniture?.item===HOME_DINING_TABLE){
       const saved=commitCivicChange(base,result.state,persisted=>sameHomeDining(persisted.homeFurnishings,base.homeFurnishings));
       if(saved!=='done'){setMessage(L('保存できなかったため変更していません。','Nothing changed because saving failed.','ほぞんできなかったので へんこうしていないよ。'));return;}
     }else if(!(result.furniture?.item===HOME_BED_ITEM?commitMaterialOnly(result.state):commitPaid(result.state)))return;
     if(sound)audioService.playSound('select');
   }
   setMessage(checks[result.code]?.[lang]??L('そこには置けません。','That action is unavailable.','そこには おけないよ。'));
 };
 const takeSeasonalPickup=(point:IslandPoint)=>{
   const original=current.current;
   if(!original||panel||castRef.current||diveRef.current||studyAt.current!==null)return;
   const action=()=>{
     const base=current.current;
     if(!base||base.seed!==original.seed||base.createdAt!==original.createdAt||base.mode!==original.mode
       ||base.position.x!==original.position.x||base.position.z!==original.position.z||castRef.current||diveRef.current||studyAt.current!==null)return;
     const result=collectIslandSeasonalPickup(base,point);
     if(result.code!=='collected'){
       setMessage(result.code==='need-energy'?L('エネルギーが足りません。問題を解くと回復します。','Not enough energy. Answer a question to recharge.','エネルギーが たりないよ。もんだいを とくと かいふくするよ。'):
         result.code==='full'?L('これ以上は持てません。','Your bag is full.','これいじょうは もてないよ。'):
         L('ここでは拾えません。','You cannot pick it up from here.','ここでは ひろえないよ。'));
       return;
     }
     if(!persistActiveSlot(result.state,base)){
       setSaveFailure(true);
       setMessage(L('保存できなかったため拾っていません。別のタブで拾った場合は島を開き直してください。','Nothing was collected because the save failed. If you picked it up in another tab, reopen the island.','ほぞん できなかったので、ひろっていないよ。べつの タブで ひろったときは、しまを ひらきなおしてね。'));
       return;
     }
     setSaveFailure(false);update(result.state);
     const name=item(result.pickup.kind);
     setMessage(L(name+'を拾いました！','Picked up a '+name.toLowerCase()+'!',name+'を ひろったよ！'));
     if(sound)audioService.playSound('select');
   };
   if(navigator.locks)void navigator.locks.request('gakuro-island-seasonal:'+original.mode,action).catch(()=>{
     setSaveFailure(true);
     setMessage(L('保存できなかったため拾っていません。','Nothing was collected because the save failed.','ほぞん できなかったので、ひろっていないよ。'));
   });
   else action();
 };
 const openVisitorDialogue=(expected?:LodgeGuestId)=>{
   const base=current.current,live=visitorPresentation.current;
   if(!base||phase!=='field'||live.paused||panel||studyAt.current!==null||diveRef.current||castRef.current||
      base.bambooExpedition.active||document.hidden)return false;
   const entrance=lodgeTravel(base)?.view;
   if((entrance&&isLodgeConstructionEntrance(entrance,base.position))||interact(base).code!=='too-far'||
      enterHome(base)||mailboxAvailable(base)||nearbyIslandSeasonalPickup(base)||nearbyInsect(base)||
      fossilSites(base).some(site=>site.available&&residentDistance(site,base.position)<=1))return false;
   const prospect=islandVisitorTalkTarget(visitorSeen.current,movement.current??base.position,live.key,performance.now(),false);
   if(!prospect||(expected&&expected!==prospect))return false;
   const point=visitorSeen.current?.pose.position;
   if(!point)return false;
   const cell=movementCell(point),actor=base.position;
   if(!sameMovementPoint(actor,cell)&&!visitorCanStep(base,actor,cell,lodgeTravel(base)?.blocks))return false;
   clearControls();visitorSeen.current=null;setMessage('');setVisitorChat(prospect);setPanel('visitor');
   return true;
 };
 const closeVisitorDialogue=()=>{
   clearControls();setVisitorChat(null);setPanel(null);
   requestAnimationFrame(()=>(talkButton.current??interactButton.current)?.focus());
 };
 const useNearby=()=>{
   if(studyAt.current!==null)return;
   if(diveRef.current){diveAction();return;}
   if(castRef.current){reelFishing();return;}
   const base=current.current;if(!base)return;
   if(enterBuiltLodge())return;
   const seasonal=nearbyIslandSeasonalPickup(base);
   if(seasonal){takeSeasonalPickup(seasonal);return;}
   const result=interact(base);
   if(result.code==='too-far'&&openVisitorDialogue())return;
   if(result.code==='talk'){
     const person=getResidents(base).filter(r=>residentDistance(r,base.position)<=1).sort((a,b)=>residentDistance(a,base.position)-residentDistance(b,base.position))[0];
     if(person){openResident(person.id);return;}
   }
   useResult(result);
   if(result.code==='shop')setPanel('market');
   if(result.code==='hall'){setConfirmHomeUpgrade(false);setPanel('workshop');}
   if(sound)audioService.playSound('select');
 };
 const commitVoyage=(base:IslandState,next:IslandState)=>{
   if(base===next||current.current!==base)return false;
   if(!persistActiveSlot(next,base)){setSaveFailure(true);return false;}
   setSaveFailure(false);update(next);return true;
 };
 const sailToBamboo=()=>{
   const base=current.current;if(!base||castRef.current||diveRef.current||studyAt.current!==null||panel)return;
   const result=departBambooExpedition(base);
   if(result.code!=='departed'){
     setMessage(result.code==='already-sailed'?L('今日はもう離島へ行きました。また明日。','You have already sailed today. Try again tomorrow.','きょうは もう ふねに のったよ。また あした。'):
      L('いまは離島行きの船に乗れません。','The boat is not available right now.','いまは ふねに のれません。'));return;
   }
   if(commitVoyage(base,result.state)){clearControls();resetPose();setMessage('');setBambooOverflow(0);}
 };
 const moveOnBamboo=(dx:number,dz:number)=>{
   const base=current.current;if(!base)return;
   const receipt=bambooTripReceipt(base),from=base.bambooExpedition.active?.position;
   if(!receipt||!from)return;
   const result=moveBambooExpedition(base,receipt,{x:from.x+dx,z:from.z+dz});
   if(result.code==='moved'&&commitVoyage(base,result.state))setMessage('');
 };
 const collectBamboo=(id:string)=>{
   const base=current.current;if(!base)return;
   const receipt=bambooTripReceipt(base);if(!receipt)return;
   const result=gatherBambooExpedition(base,receipt,id);
   if(result.code==='gathered'&&commitVoyage(base,result.state)){
      setMessage(L('竹を旅の荷物に入れました。','Bamboo added to your trip cargo.','たけを たびの にもつに いれたよ。'));
      if(sound)audioService.playSound('select');
   }else if(result.code==='expired'||result.code==='clock-rollback'){
      setMessage(L('今日はこれ以上採れません。採った竹は桟橋から持ち帰れます。','Gathering is closed for this trip. Bring your cargo home from the pier.','もう たけは とれないよ。とった たけは さんばしから もちかえれるよ。'));
   }
 };
 const returnFromBamboo=(allowOverflow:boolean,abandon=false):'done'|'confirm'|'failed'=>{
   const base=current.current;if(!base)return 'failed';
   const receipt=bambooTripReceipt(base);if(!receipt)return 'failed';
   const result=abandon?abandonBambooExpedition(base,receipt):returnBambooExpedition(base,receipt);
   if(result.code!=='returned'&&result.code!=='abandoned')return 'failed';
   if(!abandon&&result.leftBehind&&!allowOverflow){setBambooOverflow(result.leftBehind);return 'confirm';}
   // The engine returns to the dock/spawn. Validate the original active site with
   // that trip cleared so an unavailable site never invents a replacement landing.
   if(base.lodgeConstruction&&lodgeTravel({...result.state,position:base.position})?.blocks(result.state.position))return 'failed';
   if(!commitVoyage(base,result.state))return 'failed';
   clearControls();resetPose();setBambooOverflow(0);
   setMessage(abandon?L('本島に戻りました。竹は離島に残しました。','Back on your island. The bamboo stayed behind.','しまに かえったよ。たけは こじまに おいてきたよ。'):
    L(`本島に戻りました。木材を ${result.wood} 個持ち帰りました。`,`Back home with ${result.wood} wood.`,`しまに かえったよ。もくざい ${result.wood} こを もちかえったよ。`));
   return 'done';
 };
 const resume=(next:IslandState)=>{
   if(civicConflict.current?.mode===next.mode){
     const latest=loadSlot(next.mode);
     if(!latest){setSaveFailure(true);return;}
     next=latest;civicConflict.current=null;setSaveFailure(false);
   }
   savedLodgeTravel.current=null;
   outdoorHistory.current=createIslandOutdoorHistory();setOutdoorDirection(null);setHighlandDirection(null);setRampDirection(null);highlandHistory.current=createIslandHighlandHistory();accessHistory.current=createHighlandAccessHistory();setRampStyle('slope');
   setPondSelection(undefined);pondHistory.current=createIslandPondHistory();resetChannelDraft();channelHistory.current=createChannelHistory();
   pathHistory.current=createIslandPathHistory();lodgeMoveHistory.current=newLodgeMoveHistory();
   bridgeHistory.current=createIslandBridgeHistory();setBridgeSelection(null);
   clearControls();resetPose();setConfirmReset(false);setPanel(null);setMessage('');update(tickIsland(next));
   setPhase('field');if(sound)void audioService.unlockAudio();
 };
 const newGame=(islandMode:Mode)=>{
   setMode(islandMode);setPanel(null);setConfirmReset(false);setPhase('setup');
 };
 const begin=()=>{
   const occupied=mode==='play'?sandbox:saved;
   if(occupied&&!confirmReset){setConfirmReset(true);return;}
   const next=createIsland({name:islandName.trim()||L('こもれび島','Sunbeam Isle','こもれびしま'),playerName:playerName.trim()||L('旅人','Traveler','たびびと'),seed,mode,avatar});
   const resetFrom=occupied&&confirmReset?occupied:undefined;
   if(!persistActiveSlot(next,undefined,resetFrom)){
     setSaveFailure(true);
     if(resetFrom)return;
   }
   if(mode==='play')setSandbox(next);else setSaved(next);
   resume(next);
 };
 const save=()=>{
   const s=current.current;if(!s)return;
   const ok=persistActiveSlot(s);setSaveFailure(!ok);
   if(ok){if(s.mode==='play')setSandbox(s);else setSaved(s);}
   return ok;
 };
 const leave=()=>{
   if(phase==='field'&&!save()&&!window.confirm(L('保存できませんでした。島を出ますか？','Could not save. Leave the island?','ほぞんできなかったよ。しまを でる？')))return;
   changeCast(null);changeDive(null);clearControls();resetPose();setPanel(null);setMessage('');setPhase('title');
 };
 useEffect(()=>{
   if(panel!=='resident'||phase!=='field'||!sound||study)stopResidentVoice();
 },[panel,phase,sound,study,stopResidentVoice]);
 useEffect(()=>{
   const hide=()=>{if(document.hidden)stopResidentVoice();};
   document.addEventListener('visibilitychange',hide);
   window.addEventListener('pagehide',stopResidentVoice);
   return ()=>{
     document.removeEventListener('visibilitychange',hide);
     window.removeEventListener('pagehide',stopResidentVoice);
     stopResidentVoice();
   };
 },[stopResidentVoice]);
 useEffect(()=>{
   if(!sound)return;
   return audioService.acquireBgmScene('rest',{theme:'elementary'},25);
 },[sound]);
 useEffect(()=>{
   if(sound&&(panel==='cafe'||panel==='bakery'))return audioService.acquireBgmScene('shop',{theme:'elementary'},30);
 },[sound,panel]);
 useEffect(()=>{
   if(phase!=='field')return;
   let last=Date.now();
   const second=window.setInterval(()=>{
     const now=Date.now();const delta=now-last;last=now;
     if(current.current&&!document.hidden)update(tickIsland(current.current,now,delta));
   },1000);
   let frame=0,previous=performance.now();
   if(panel)clearControls();
   const integrate=(now:number)=>{
     const dt=Math.min(.05,Math.max(0,(now-previous)/1000));previous=now;
     const base=current.current,swimming=diveRef.current;
     const {current:held}=pressed;
     const manual=limitMoveVector(Number(held.has('KeyD'))-Number(held.has('KeyA')),Number(held.has('KeyS'))-Number(held.has('KeyW')));
     const touch=touchVector.current,pad=padVector.current;
     const input=touch.x||touch.z?touch:manual.x||manual.z?manual:pad;
     if(base&&!base.bambooExpedition.active&&!panel&&studyAt.current===null&&!document.hidden&&!castRef.current&&(!swimming||swimming.submergedAt===null)&&(input.x||input.z)){
       const anchor=swimming?.position??base.position;
       const point=movement.current&&sameMovementPoint(movementCell(movement.current),anchor)?movement.current:anchor;
       const world=getIslandTraversal(base);
       const speed=swimming?3.1:5.6;
       const blocks=swimming?undefined:lodgeTravel(base)?.blocks;
       const walk=(cell:IslandPoint)=>!blocks?.(cell)&&!isIslandPondTile(base,cell)&&!isIslandChannelTile(base,cell)&&!isIslandOutdoorOccupied(base,cell)&&canWalk(world,cell);
       const useRamp=!swimming&&Boolean(base.highlandRamp);
       const next=sweepFreeMovement(point,input.x*dt*speed,input.z*dt*speed,
        cell=>swimming?canSwimAt(base,swimming,cell):walk(cell)&&(useRamp||!isIslandHighlandTile(base,cell)),
        useRamp?(from,to)=>canStepOnIslandSurface(base,from,to,walk):undefined);
       if(!sameMovementPoint(point,next)){
         movement.current=next;setPose(next);
         const cell=movementCell(next);
         if(!sameMovementPoint(cell,anchor)){
           if(swimming)changeDive({...swimming,position:cell});
           else update({...base,position:cell});
         }
       }
     }
     frame=requestAnimationFrame(integrate);
   };
   frame=requestAnimationFrame(integrate);
   const autosave=window.setInterval(()=>{if(current.current&&!document.hidden&&!persistActiveSlot(current.current))setSaveFailure(true);},3500);
   const clear=clearControls;
   const flush=()=>{clear();if(current.current)persistActiveSlot(current.current);};
   window.addEventListener('pagehide',flush);window.addEventListener('blur',clear);
   document.addEventListener('visibilitychange',flush);
   return()=>{clearInterval(second);cancelAnimationFrame(frame);clearInterval(autosave);
     window.removeEventListener('pagehide',flush);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',flush);
   };
 },[phase,panel,update,changeDive,clearControls,lodgeTravel]);
 const keyboard=useRef<(e:KeyboardEvent)=>void>(()=>{});
 keyboard.current=(e:KeyboardEvent)=>{
     if(current.current?.bambooExpedition.active||panel==='design')return;
     if(studyAt.current!==null){if(e.key==='Escape'){e.preventDefault();finishStudy();}return;}
     if((panel==='bank'||panel==='post'||panel==='cafe'||panel==='orchard'||panel==='flowerGarden'||panel==='lodgeMove'||panel==='consultation'||panel==='bakery')&&e.key==='Escape'){e.preventDefault();backFromCivicCounter();return;}
     if(panel==='greenhouse'&&e.key==='Escape'){e.preventDefault();setMessage('');setPanel('workshop');return;}
     if(panel==='learningBoard'&&e.key==='Escape'){e.preventDefault();closeLearningBoard();return;}
     if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea'))return;
     if(e.key==='Escape'){if(diveRef.current){e.preventDefault();leaveSea();}else if(castRef.current){e.preventDefault();changeCast(null);}else if(panel){e.preventDefault();if(panel==='home')closeHome();else if(panel==='lodge')exitBuiltLodge();else if(panel==='visitor')closeVisitorDialogue();else setPanel(null);}else if(phase==='field'||phase==='setup'){e.preventDefault();leave();}return;}
     if(phase!=='field'||panel||e.altKey||e.ctrlKey||e.metaKey)return;
     const direction=keys[e.code];
     if(direction){e.preventDefault();if(e.code.startsWith('Key')){if(!e.repeat)pressed.current.add(e.code);}else walk(...direction);return;}
     if(e.code==='KeyQ'&&!e.repeat){e.preventDefault();if(diveRef.current)leaveSea();else enterSea();}
     if(e.code==='KeyR'&&!e.repeat){e.preventDefault();scoopInsect();}
     if(e.code==='KeyG'&&!e.repeat){e.preventDefault();digAt();}
     if(e.code==='KeyF'&&!e.repeat){e.preventDefault();startFishing();}
     if(e.code==='KeyE'&&!e.repeat){e.preventDefault();useNearby();}
     if(e.code==='KeyI'&&!e.repeat){e.preventDefault();setPanel('inventory');}
 };
 useEffect(()=>{
   const down=(event:KeyboardEvent)=>keyboard.current(event);
   const up=(e:KeyboardEvent)=>{pressed.current.delete(e.code);};
   window.addEventListener('keydown',down);window.addEventListener('keyup',up);
   return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);};
 },[]);
 useGameplayGamepad('gakuro-island',pad=>{
   if(phase!=='field'||current.current?.bambooExpedition.active||panel||studyAt.current!==null||!pad.active){padVector.current={x:0,z:0};return;}
   padVector.current=stickMoveVector(pad.x,pad.y,.23);
   if(pad.pressed[PAD.RB]){if(diveRef.current)leaveSea();else enterSea();}
   if(pad.pressed[PAD.LB])scoopInsect();
   if(pad.pressed[PAD.X])startFishing();
   if(pad.pressed[PAD.A])useNearby();if(pad.pressed[PAD.Y])setPanel('inventory');
 });
 const panelTitle=(p:Panel)=>({learningBoard:L('島のまなび掲示板','Island learning board','しまの まなび けいじばん'),design:L('マイデザイン','My Design','まいでざいん'),villa:L('別荘づくり','Villa design','べっそうづくり'),settings:L('設定','Settings','せってい'),records:L('島の記録','Island records','しまの きろく'),inventory:L('持ち物','Inventory','もちもの'),map:L('島の地図','Island map','しまの ちず'),lodge:L('島の宿','Island lodge','しまの やど'),visitor:L('旅人と話す','Talk to the visitor','たびびとと はなす'),residents:L('住民の名簿','Residents','じゅうみんの めいぼ'),resident:L('住民と話す','Talk to a resident','じゅうみんと はなす'),mail:L('郵便ポスト','Mailbox','ゆうびんポスト'),paths:L('道づくり','Build paths','みちづくり'),bridges:L('橋づくり','Build bridges','はしづくり'),ponds:L('池づくり','Make ponds','いけづくり'),channel:L('水路づくり','Dig a channel','すいろづくり'),outdoor:L('屋外設備','Outdoor fixtures','そとの どうぐ'),highlands:L('崖・高台づくり','Build highlands','がけ・たかだいづくり'),home:houseBuilt?L('マイハウス','My cottage','マイハウス'):L('マイテント','My tent','マイテント'),workshop:L('工作台','Workshop','こうさくだい'),market:L('島の商店','Island market','しまの おみせ'),fish:L('魚図鑑','Fish guide','さかな ずかん'),insects:L('虫図鑑','Bug guide','むし ずかん'),sea:L('海の幸図鑑','Sea life guide','うみの さち ずかん'),fossils:L('化石図鑑','Fossil guide','かせき ずかん'),appraisal:L('化石の鑑定','Identify fossils','かせきの なまえを しらべる'),museum:L('島の博物館','Island museum','しまの はくぶつかん'),farm:L('島の畑','Island garden','しまの はたけ'),kitchen:L('料理台','Cooking station','りょうりだい'),greenhouse:L('温室','Greenhouse','おんしつ'),bank:L('島の銀行','Island bank','しまの ぎんこう'),post:L('島の郵便局','Island post office','しまの ゆうびんきょく'),cafe:L('こもれび喫茶','Sunbeam Café','こもれび きっさ'),orchard:L('こもれび果樹園','Sunbeam Orchard','こもれび かじゅえん'),flowerGarden:L('花の交配ガーデン','Flower breeding garden','はなの こうはい ガーデン'),lodgeMove:L('島の宿の移設','Relocate the island lodge','しまの やどの いせつ'),consultation:L('島の暮らし相談','Island life consultation','しまの くらしそうだん'),bakery:L('朝やけパン工房','Sunrise Bakehouse','あさやけ パンこうぼう')})[p];
 const known=state??saved??sandbox;
 const spot=state&&!dive&&fishingSpot(state);
 const canEnterSea=Boolean(state&&!dive&&!cast&&beginDive(state));
 const scenePosition=dive?.position??state?.position;
 const renderPosition=pose&&scenePosition&&sameMovementPoint(movementCell(pose),scenePosition)?pose:scenePosition;
 const bubbles=state&&dive?seaSpots(state,dive).filter(spot=>spot.available):[];
 const besideHall=state&&world.entities.some(e=>e.id==='hall'&&Math.abs(e.x-state.position.x)+Math.abs(e.z-state.position.z)<=1);
 const openLearningBoard=()=>{
   const active=current.current;
   if(phase!=='field'||!active||panel||castRef.current||diveRef.current||studyAt.current!==null||active.bambooExpedition.active)return;
   if(!world.entities.some(e=>e.id==='hall'&&Math.abs(e.x-active.position.x)+Math.abs(e.z-active.position.z)<=1))return;
   clearControls();setMessage('');setPanel('learningBoard');
 };
 const seasonalMinute=state?Math.floor(state.clockMinutes):null;
 const seasonalPickups=useMemo(()=>state?getIslandSeasonalPickups(state):undefined,
   [state?.seed,state?.createdAt,state?.mode,seasonalMinute,state?.seasonalPickups,state?.bambooExpedition.active,
    state?.customPaths,state?.customBridges,state?.customPonds,state?.customChannel,state?.outdoorFixtures,state?.raisedTerrain,state?.highlandRamp,builtLodgeOrigin]);
 const nearbySeasonal=state&&!panel&&!cast&&!dive&&!study?nearbyIslandSeasonalPickup(state,seasonalPickups):undefined;
 const nearbyLanterns=state&&!panel&&!cast&&!dive&&!study&&!homeSession?OUTDOOR_DIRECTIONS.flatMap(([dx,dz],direction)=>{
   const lamp=state.outdoorFixtures?.find(p=>p.fixture==='outdoor-lantern'&&p.x===state.position.x+dx&&p.z===state.position.z+dz);
   return lamp?[{lamp,direction}]:[];
 }):[];
 const nearbyFarm=state&&!cast&&!dive?plots.find(p=>Math.abs(p.x-state.position.x)+Math.abs(p.z-state.position.z)<=1):undefined;
 const nearbyDig=state&&!cast&&!dive?digSites.find(s=>Math.abs(s.x-state.position.x)+Math.abs(s.z-state.position.z)<=1):undefined;
 const unknownCount=state?.inventory[UNASSESSED_FOSSIL]??0;
 const stillKnown=(shownFossil&&state?.fossilLog[shownFossil])?shownFossil:null;
 const guideModel=stillKnown??FOSSIL_IDS.find(id=>Boolean(state?.fossilLog[id]));
 const insect=state&&!cast&&!dive?nearbyInsect(state,2):null;
 visitorActionBlocked.current=!state||!visitorRoute||visitorPresentation.current.paused||Boolean(
   nearbySeasonal||nearbyDig||insect&&insect.distance<=1||nearbyResident||canEnterHome||canOpenMail||nearSailingDock||
   world.entities.some(entity=>residentDistance(entity,state.position)<=1)||
   lodgeView&&isLodgeConstructionEntrance(lodgeView,state.position));
 const fishingText=biting?L('今だ！','Now!','いまだ！'):L('ウキを見て待とう…','Watch the float…','ウキを みて まとう…');
 return <section className="gakuro-island" data-gakuro-island data-island-phase={phase} data-island-position={scenePosition?scenePosition.x+','+scenePosition.z:undefined} data-island-pose={renderPosition?renderPosition.x.toFixed(4)+','+renderPosition.z.toFixed(4):undefined} data-island-energy={state?.energy} data-island-surface-rise={state&&renderPosition&&!dive?islandSurfaceElevation(state,renderPosition).toFixed(3):undefined} data-island-dive={dive?(dive.submergedAt===null?'surface':'underwater'):undefined} data-gamepad-live={phase==='field'&&panel!=='museum'?'gakuro-island':undefined}>
   {phase!=='field'&&<><img className="island-hero" alt="" src={assetUrl(ART)}/><div className="island-hero-shade"/></>}
   {phase==='title'&&<main className="island-title">
    <button className="island-back" onClick={onBack}><ArrowLeft size={17}/>{L('ミニゲームへ戻る','Back to mini-games','ミニゲームへ もどる')}</button>
    <div className="island-title-copy"><p className="island-eyebrow">LEARNING ROGUE · ISLAND LIFE</p><h1 aria-label={title}>{lang===1?title:<><span>{L('ひろがれ','Grow','ひろがれ')}</span><span>{lang===2?'がくロアイランド':'学ロアイランド'}</span></>}</h1><p>{L('まなびが育つ、ぼくだけの島。','A little island to learn and grow.','まなびが そだつ、ぼくだけの しま。')}</p></div>
    <nav aria-label={title} className="island-title-menu">
      {saved&&<button className="island-primary" onClick={()=>resume(saved)}><Leaf size={18}/>{L('つづきから','Continue','つづきから')} <small>{saved.name}</small></button>}
      <button className={saved?'':'island-primary'} onClick={()=>newGame('real')}><TentTree size={18}/>{L('はじめから','Start a new island','はじめから')}</button>
      <button onClick={()=>sandbox?resume(sandbox):newGame('play')}><Compass size={18}/>{L('練習の島','Practice island','れんしゅうの しま')}</button>
      <button onClick={()=>setPanel('records')}><BookOpen size={18}/>{panelTitle('records')}</button>
      <button onClick={()=>setPanel('settings')}><Settings2 size={18}/>{panelTitle('settings')}</button>
    </nav>
   </main>}
   {phase==='setup'&&<main className="island-setup">
    <div className="island-setup-card">
     <button className="island-back" onClick={leave}><ArrowLeft size={17}/>{L('タイトルへ','Back to title','タイトルへ')}</button>
     <h1>{L('住む島をえらぼう','Choose an island','すむ しまを えらぼう')}</h1>
     <div className="island-presets" role="group" aria-label={L('島候補','Island choices','しまの こうほ')}>
      {PRESETS.map(c=><button key={c.seed} aria-pressed={seed===c.seed} onClick={()=>{setSeed(c.seed);setConfirmReset(false);}}>
       <IslandMap world={getIslandForState({seed:c.seed,shopLayout:'south-one'})} title={lang===1?c.en:c.ja}/><strong>{lang===1?c.en:c.ja}</strong><small>{c.hint[lang]}</small>
      </button>)}
     </div>
     <div className="island-names">
      <label>{L('島の名前','Island name','しまの なまえ')}<input maxLength={24} value={islandName} placeholder={L('まなび島','Learning Isle','まなびしま')} onChange={e=>setIslandName(e.target.value)}/></label>
      <label>{L('プレイヤーの名前','Player name','プレイヤーの なまえ')}<input maxLength={20} value={playerName} placeholder={L('旅人','Traveler','たびびと')} onChange={e=>setPlayerName(e.target.value)}/></label>
     </div>
     <IslandHeroPicker lang={lang} value={avatar} onChange={id=>{setAvatar(id);setConfirmReset(false);}}/>
     {confirmReset&&<p role="alert">{L('この島のセーブを置き換えます。もう一度押すと確定します。','This replaces the save for this mode. Press again to confirm.','この モードの きろくを おきかえるよ。もういちど おしてね。')}</p>}
     <button className="island-primary" onClick={begin}>{confirmReset?L('新しい島に置き換える','Replace with new island','あたらしい しまに おきかえる'):L('島へ出発','Travel to the island','しまへ しゅっぱつ')}</button>
    </div>
   </main>}
   {phase==='field'&&bambooTrip&&<IslandBambooTravel trip={bambooTrip} lang={lang} lowQuality={lowQuality} notice={message} leftBehind={bambooOverflow}
     onMove={moveOnBamboo} onGather={collectBamboo} onReturn={returnFromBamboo} onAbandon={()=>returnFromBamboo(true,true)==='done'} onSaveAndLeave={leave}/>}
   {phase==='field'&&!bambooTrip&&state&&conditions&&<>
      <IslandScene world={world} islandFlagPixels={postedFlag?.key===flagKey?postedFlag.pixels??undefined:undefined} builtLodgeOrigin={builtLodgeOrigin} getVisitorPoses={visitorRoute&&!visitorPresentation.current.paused?getVisitorPoses:undefined} onVisitorPresented={visitorPresented} seasonalPickups={seasonalPickups} highlandRamp={state.highlandRamp} highlands={state.raisedTerrain} ponds={state.customPonds} channel={state.customChannel} waterfall={waterfall} outdoorFixtures={state.outdoorFixtures} state={renderPosition?{...state,position:renderPosition}:state} residents={residents} conditions={conditions} lowQuality={lowQuality} label={L('島の風景','Island scenery','しまの ふうけい')}
        continuousMovement={Boolean(pose)} bridgeAxes={bridgeAxes} fossilSites={digSites} farmPlots={farmVisual} laidPaths={pathLayout} pathCursor={pathCursor} homeSite={homeAnchor?{...homeAnchor,level:houseBuilt?1:0}:undefined} paused={panel==='museum'||panel==='home'||panel==='villa'||panel==='design'||panel==='learningBoard'||panel==='greenhouse'||panel==='cafe'||panel==='orchard'||panel==='flowerGarden'||panel==='lodgeMove'||panel==='consultation'||panel==='bakery'}
        oceanDive={dive?{submerged:dive.submergedAt!==null,spots:bubbles}:undefined}
        nearbyBug={insect?{...insect,color:INSECTS[insect.insect].color,winged:INSECTS[insect.insect].winged}:undefined}
        fishingFloat={cast?{...cast.spot,biting}:undefined}
        onTileSelect={(x,z)=>{if(!panel&&studyAt.current===null&&scenePosition&&Math.abs(x-scenePosition.x)+Math.abs(z-scenePosition.z)===1)walk(x-scenePosition.x,z-scenePosition.z);}}/>
      <header className="island-hud" inert={Boolean(study)||panel==='design'||panel==='learningBoard'}>
       <button onClick={leave} aria-label={L('島のタイトルへ','Island title','しまの タイトルへ')}><ArrowLeft size={18}/></button>
       <div className="island-hud-card"><strong>{state.name}</strong><small><Sun size={13}/>{loc(conditions.season)} · {loc(conditions.weather)} · {String(conditions.hour).padStart(2,'0')}:{String(conditions.minute).padStart(2,'0')}</small></div>
       <div className="island-energy" title={L('エネルギー','Energy','エネルギー')}><Zap size={15}/><b>{state.energy}</b></div>
       <div className="island-hud-actions"><button onClick={()=>{clearControls();setPanel('map');}} aria-label={panelTitle('map')}><Map size={19}/></button>
        <button onClick={()=>{clearControls();setPanel('inventory');}} aria-label={L('アイランドノート','Island notebook','アイランドノート')}><BookOpen size={20}/></button></div>
      </header>
      <div className="island-bottom" inert={Boolean(study)||panel==='design'||panel==='learningBoard'}>
       <IslandStick label={L('移動','Movement','いどう')} disabled={Boolean(panel||study||cast||dive&&dive.submergedAt!==null)} onVector={setStickVector}/>
       {cast&&<p className="island-fishing-signal" role="status" data-island-fishing={biting?'bite':'waiting'}><Fish size={18}/>{fishingText}</p>}
       {dive&&<p className="island-fishing-signal island-dive-signal" role="status"><Waves size={18}/>{dive.submergedAt===null?L('泡を目印に泳ごう','Swim toward the bubbles','あわを めじるしに およごう'):L('海の幸を探そう','Look for sea life','うみの さちを さがそう')}</p>}
       {panel!=='bridges'&&panel!=='ponds'&&panel!=='channel'&&panel!=='outdoor'&&panel!=='highlands'&&!cast&&(!dive||message)&&<p className="island-message" role="status">{message||(!dive&&L('矢印・WASDで移動、Eでしらべる','Move with arrows or WASD. Press E to interact.','やじるし・WASDで いどう、Eで しらべる'))}</p>}
       <div className="island-field-actions">
        {dive?<button onClick={leaveSea}>{L('岸に戻る','Return to shore','きしに もどる')}</button>:canEnterSea&&<button onClick={enterSea}><Waves size={16}/>{L('海に入る','Enter the sea','うみに はいる')}</button>}
        {cast?<button onClick={()=>changeCast(null)}>{L('やめる','Cancel','やめる')}</button>:spot&&<button onClick={state.inventory.rod?startFishing:()=>setMessage(L('案内所の工作台でつりざおを作ろう。','Craft a fishing rod at the workshop.','あんないじょで つりざおを つくろう。'))}><Fish size={16}/>{L('つりをする','Cast line','つりを する')}</button>}
        {!cast&&!dive&&besideHall&&<button onClick={()=>{clearControls();setConfirmHomeUpgrade(false);setPanel('workshop');}}>{L('工作台を開く','Open workshop','こうさくだいを ひらく')}</button>}
        {!cast&&!dive&&!study&&besideHall&&(!panel||panel==='learningBoard')&&<button type="button" ref={learningBoardEntry}
          data-island-learning-board-open onClick={openLearningBoard}><BookOpen size={16}/>{panelTitle('learningBoard')}</button>}
        {canOpenMail&&<button data-island-mailbox-entry onClick={openMailbox}><Mail size={16}/>{L('郵便ポストを開く','Open mailbox','ゆうびんポストを ひらく')}{unreadMail>0&&<small> · {unreadMail}</small>}</button>}
        {canEnterHome&&<button data-island-enter-home onClick={openHome}><TentTree size={16}/>{houseBuilt?L('マイハウスに入る','Enter my cottage','マイハウスに はいる'):L('マイテントに入る','Enter my tent','マイテントに はいる')}</button>}
        {nearSailingDock&&<button data-island-bamboo-depart onClick={sailToBamboo}><Ship size={16}/>{L('竹の小島へ行く','Sail to Bamboo Islet','たけの こじまへ いく')}</button>}
        {nearbyResident&&<button data-island-talk={nearbyResident.id} onClick={()=>openResident(nearbyResident.id)}>{L(nearbyResident.name+'と話す','Talk to '+nearbyResident.name,nearbyResident.name+'と はなす')}</button>}
        {nearbyFarm&&<button onClick={()=>openFarm(nearbyFarm.id)}><Sprout size={16}/>{L('畑をみる','Tend plot','はたけを みる')}</button>}
        {nearbyLanterns.map(({lamp,direction})=><button key={direction} data-island-lantern-toggle={lamp.lit?'on':'off'}
          onClick={()=>changeOutdoorHistory({kind:'toggle-light',point:lamp})}>
          <Lightbulb size={16}/>{outdoorLightLabel(Boolean(lamp.lit),lang)}{nearbyLanterns.length>1?' · '+OUTDOOR_DIRECTION_LABELS[direction][lang]:''}
        </button>)}
        {nearbySeasonal&&<button data-island-seasonal-pickup={nearbySeasonal.kind} onClick={()=>takeSeasonalPickup(nearbySeasonal)}><Leaf size={16}/>{L(item(nearbySeasonal.kind)+'を拾う','Pick up '+item(nearbySeasonal.kind).toLowerCase(),item(nearbySeasonal.kind)+'を ひろう')}</button>}
        {nearbyDig&&<button onClick={()=>digAt(nearbyDig.id)}><Shovel size={16}/>{L('ここを掘る','Dig here','ここを ほる')}</button>}
        {state&&lodgeView&&!panel&&!cast&&!dive&&!study&&isLodgeConstructionEntrance(lodgeView,state.position)&&
          <button ref={lodgeEntryButton} data-island-lodge-entrance onClick={enterBuiltLodge}>{L('宿に入る','Enter the lodge','やどに はいる')}</button>}
        {insect&&insect.distance<=1&&<button onClick={scoopInsect}><Bug size={16}/>{L('虫をとる','Catch bug','むしを とる')}</button>}
        {visitorAvailable&&!visitorPresentation.current.paused&&!visitorActionBlocked.current&&
          <button ref={talkButton} data-island-lodge-visitor-talk onClick={()=>openVisitorDialogue(visitorAvailable)}>{L(LODGE_GUESTS[visitorAvailable].name[lang]+'と話す','Talk to '+LODGE_GUESTS[visitorAvailable].name[lang],LODGE_GUESTS[visitorAvailable].name[lang]+'と はなす')}</button>}
        <div className="island-core-actions"><button className="island-study-start" ref={studyButton} onClick={openStudy}><BookOpen size={16}/>{L('問題','Study','もんだい')}</button>
        <button ref={interactButton} className="island-primary island-use" onClick={useNearby}>{dive?<><Waves size={17}/>{dive.submergedAt===null?L('もぐる','Dive','もぐる'):L('海の幸をとる','Collect sea life','うみの さちを とる')}</>:cast?<><Fish size={17}/>{L('ひきあげる','Reel in','ひきあげる')}</>:<><Leaf size={17}/>{L('しらべる','Interact','しらべる')}</>}</button></div>
       </div>
      </div>
   </>}
   {saveFailure&&<p className="island-save-warning" role="alert">{L('島を保存できません。別のタブでの更新や空き容量を確認してください。','Island save failed. Check for changes in another tab or available storage.','しまを ほぞんできなかったよ。べつの タブや あきようりょうを かくにんしてね。')}</p>}
   {panel==='design'&&phase==='field'&&state&&<div className="island-sheet-overlay">
    <section className="island-sheet island-design-sheet" role="dialog" aria-modal="true" aria-label={panelTitle('design')} data-gamepad-modal
     onKeyDown={e=>{
       if(e.key!=='Tab'||e.defaultPrevented)return;
       const stops=[...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),[tabindex="0"]')]
         .filter(el=>el.tabIndex>=0&&el.getClientRects().length>0&&!el.closest('[inert]'));
       if(!stops.length)return;
       const active=document.activeElement;
       if(!stops.some(el=>el===active)||active===(e.shiftKey?stops[0]:stops.at(-1))){
         e.preventDefault();(e.shiftKey?stops.at(-1):stops[0])?.focus();
       }
     }}>
     <IslandDesignCanvas key={JSON.stringify([state.mode,state.seed,state.createdAt])}
       identity={state} lang={lang} onClose={closeDesign}
       onFlagChange={pixels=>{if(flagKey)setPostedFlag({key:flagKey,pixels});}}/>
    </section>
   </div>}
   {panel&&panel!=='design'&&<div className="island-sheet-overlay" onClick={e=>{if(e.target===e.currentTarget){if(panel==='home')closeHome();else if(panel==='lodge')exitBuiltLodge();else if(panel==='visitor')closeVisitorDialogue();else if(panel==='learningBoard')closeLearningBoard();else if(panel==='bank'||panel==='post'||panel==='cafe'||panel==='orchard'||panel==='flowerGarden'||panel==='lodgeMove'||panel==='consultation'||panel==='bakery')backFromCivicCounter();else setPanel(null);}}}>
    <section className={panel==='museum'?'island-sheet island-museum-sheet':panel==='kitchen'?'island-sheet island-kitchen-sheet':panel==='greenhouse'?'island-sheet island-greenhouse-sheet':panel==='paths'?'island-sheet island-path-sheet':(panel==='home'||panel==='villa')?'island-sheet island-home-sheet':panel==='records'?'island-sheet island-records-sheet':'island-sheet'} inert={Boolean(study)} role="dialog" aria-modal="true" aria-label={panelTitle(panel)} data-gamepad-modal>
      <header><p className="island-eyebrow">{panel==='museum'?'ISLAND MUSEUM':panel==='learningBoard'?'ISLAND HALL':'ISLAND NOTEBOOK'}</p><h2>{panel==='learningBoard'?L('案内所','Resident services','あんないじょ'):panelTitle(panel)}</h2><button ref={panel==='bank'||panel==='post'||panel==='cafe'||panel==='orchard'||panel==='flowerGarden'||panel==='lodgeMove'||panel==='consultation'||panel==='bakery'?civicClose:undefined} autoFocus onClick={()=>{if(panel==='home'){closeHome();return;}if(panel==='lodge'){exitBuiltLodge();return;}if(panel==='visitor'){closeVisitorDialogue();return;}if(panel==='learningBoard'){closeLearningBoard();return;}if(panel==='bank'||panel==='post'||panel==='cafe'||panel==='orchard'||panel==='flowerGarden'||panel==='lodgeMove'||panel==='consultation'||panel==='bakery'){backFromCivicCounter();return;}setMessage('');setPanel(null);}} aria-label={panel==='museum'?L('島へ出る','Leave museum','しまへ でる'):panel==='records'?L('戻る','Back','もどる'):L('閉じる','Close','とじる')}>{panel==='records'?L('戻る','Back','もどる'):'×'}</button></header>
      {phase==='field'&&panel!=='museum'&&panel!=='lodge'&&panel!=='visitor'&&panel!=='resident'&&panel!=='villa'&&panel!=='home'&&panel!=='mail'&&panel!=='paths'&&panel!=='bridges'&&panel!=='ponds'&&panel!=='channel'&&panel!=='outdoor'&&panel!=='highlands'&&panel!=='learningBoard'&&panel!=='kitchen'&&panel!=='greenhouse'&&panel!=='bank'&&panel!=='post'&&panel!=='cafe'&&panel!=='orchard'&&panel!=='flowerGarden'&&panel!=='lodgeMove'&&panel!=='consultation'&&panel!=='bakery'&&<nav aria-label="Island notebook">{(['inventory','map','residents','fish','insects','sea','fossils','records','settings'] as const).map(p=><button key={p} aria-pressed={p===panel} onClick={()=>setPanel(p)}>{panelTitle(p)}</button>)}
       {state&&!cast&&!dive&&<button type="button" ref={designEntryButton} data-island-design-open onClick={()=>{
         if(studyAt.current!==null||castRef.current||diveRef.current||current.current?.bambooExpedition.active)return;
         clearControls();setMessage('');returnFromDesign.current=panel;setPanel('design');
       }}>{panelTitle('design')}</button>}
      </nav>}
      {panel==='learningBoard'&&state&&<IslandLearningBoard identity={state} lang={lang}
        visual={<IslandLearningBoardVisual lowQuality={lowQuality} lang={lang}/>}/>}
      {panel==='museum'&&state&&<IslandMuseum state={state} lang={lang} study={Boolean(study)} lowQuality={lowQuality} notice={message} onStudy={openStudy} onDonate={makeDonation} onObserveSeaStar={observeSeaStar}/>}
      {panel==='bridges'&&state&&<>
       <IslandMap world={world} position={state.position} title={panelTitle('bridges')} preview={shownBridge&&bridgeSelection?{mode:bridgeSelection.mode,water:shownBridge.water}:undefined}/>
       <IslandBridgePanel lang={lang} nearby={bridgeCandidates} removable={bridgeRemovable} available={{wood:state.inventory.wood,stone:state.inventory.stone,energy:state.energy}}
        cost={ISLAND_BRIDGE_DRAFT_COST} removalEnergy={ISLAND_BRIDGE_REMOVAL_ENERGY} notice={message} selection={bridgeSelection} onPreview={(id,mode)=>{setMessage('');setBridgeSelection(id&&mode?{id,mode}:null);}}
        onBuild={id=>{const candidate=bridgeCandidates.find(b=>b.id===id);if(candidate)editBridge({kind:'place',start:candidate.start,end:candidate.end});}}
        onRemove={id=>editBridge({kind:'remove',id})} onStudy={openStudy} blocked={Boolean(study||cast||dive||bambooTrip||homeSession)}
        canUndo={canUndoIslandBridge(bridgeHistory.current)} canRedo={canRedoIslandBridge(bridgeHistory.current)} onUndo={()=>editBridge('undo')} onRedo={()=>editBridge('redo')}/>
      </>}
      {panel==='ponds'&&state&&<>
       <IslandMap world={world} position={state.position} title={panelTitle('ponds')} ponds={state.customPonds} pondPreview={pondSelection}/>
       <IslandPondPanel lang={lang} choices={pondChoices} selected={pondSelection} energy={state.energy} cost={ISLAND_POND_EDIT_ENERGY}
        blocked={Boolean(study||cast||dive||bambooTrip||homeSession)} notice={message}
        onSelect={choice=>{setPondSelection(choice);setMessage('');}} onConfirm={()=>changePond('edit')} onStudy={openStudy}
        canUndo={pondHistory.current.past.length>0} canRedo={pondHistory.current.future.length>0} onUndo={()=>changePond('undo')} onRedo={()=>changePond('redo')}/>
      </>}
      {panel==='channel'&&state&&<>
       <IslandMap world={world} position={state.position} title={panelTitle('channel')} ponds={state.customPonds} waterfall={waterfall} waterfallPlan={waterfallPlan}
        preview={channelTiles.length?{mode:channelFill?'remove':'build',water:channelTiles}:undefined}/>
       <IslandChannelPanel lang={lang} state={state} cells={channelSelection} filling={channelFill} code={channelPlan?.code} notice={message} fall={fallDraft} fallCode={waterfallCode}
        onPickFall={draft=>{setFallDraft(draft);setMessage('');}} onCommitFall={()=>changeChannel('fall')}
        blocked={Boolean(study||cast||dive||bambooTrip||homeSession)} onAdd={addChannel}
        onRemovePoint={()=>{setChannelSelection(old=>old.slice(0,-1));setMessage('');}}
        onPreviewFill={()=>{setFallDraft(undefined);setChannelFill(true);setMessage('');}} onCancel={()=>{resetChannelDraft();setMessage('');}}
        onConfirm={()=>changeChannel('edit')} canUndo={channelHistory.current.past.length>0} canRedo={channelHistory.current.future.length>0}
        onUndo={()=>changeChannel('undo')} onRedo={()=>changeChannel('redo')} onStudy={openStudy}/>
      </>}
      {panel==='highlands'&&state&&<>
       <IslandHighlandHistoryControls lang={lang} canUndo={canUndoIslandHighland(highlandHistory.current)}
        canRedo={canRedoIslandHighland(highlandHistory.current)} blocked={Boolean(study||cast||dive||bambooTrip||homeSession)}
        onUndo={()=>changeHighlandHistory('undo')} onRedo={()=>changeHighlandHistory('redo')}/>
       <IslandMap world={world} position={state.position} title={panelTitle('highlands')} ponds={state.customPonds} outdoor={state.outdoorFixtures}
        ramp={state.highlandRamp} highlands={state.raisedTerrain} highlandPreview={rampPlan?{point:rampPlan.action.point,valid:rampPlan.code==='placed'||rampPlan.code==='removed',access:rampPlan.access}:highlandPlan?{point:highlandPlan.action.point,valid:highlandPlan.code==='raised'||highlandPlan.code==='lowered'}:undefined}/>
       <IslandHighlandPanel state={state} lang={lang} direction={highlandDirection} action={highlandPlan?.action} code={highlandPlan?.code}
        notice={message} blocked={Boolean(study||cast||dive||bambooTrip||homeSession)}
        onTile={i=>{setHighlandDirection(i);setRampDirection(null);setMessage('');}} onConfirm={()=>{if(highlandPlan)changeHighlandHistory(highlandPlan.action);}}
        onBack={()=>{setHighlandDirection(null);setRampDirection(null);setMessage('');setPanel('map');}} onStudy={openStudy}/>
       <IslandHighlandRampPanel lang={lang} placed={Boolean(state.highlandRamp)} style={state.highlandRamp?.style??(state.highlandRamp?'slope':rampStyle)} onStyle={s=>{setRampStyle(s);setRampDirection(null);setMessage('');}} selected={rampDirection} action={rampPlan?.action} code={rampPlan?.code}
        blocked={Boolean(study||cast||dive||bambooTrip||homeSession)}
        onSelect={i=>{setRampDirection(i);setHighlandDirection(null);setMessage('');}} onConfirm={()=>{if(rampPlan)changeHighlandAccess(rampPlan.action);}}
        canUndo={accessHistory.current.past.length>0} canRedo={accessHistory.current.future.length>0}
        onUndo={()=>changeHighlandAccess('undo')} onRedo={()=>changeHighlandAccess('redo')}/>
      </>}
      {panel==='outdoor'&&state&&<>
       <IslandOutdoorHistoryControls lang={lang} canUndo={canUndoIslandOutdoor(outdoorHistory.current)} canRedo={canRedoIslandOutdoor(outdoorHistory.current)}
        onUndo={()=>changeOutdoorHistory('undo')} onRedo={()=>changeOutdoorHistory('redo')} blocked={Boolean(study||cast||dive||bambooTrip||homeSession)}/>
       <div className="island-outdoor-map"><IslandMap world={world} position={state.position} title={panelTitle('outdoor')} ponds={state.customPonds} outdoor={state.outdoorFixtures} outdoorPreview={outdoorPoint}/></div>
       <IslandOutdoorPanel state={state} lang={lang} direction={outdoorDirection} tool={outdoorTool} existing={outdoorExisting}
        code={outdoorCode} notice={message} blocked={Boolean(study||cast||dive||bambooTrip||homeSession)}
        onTile={selectOutdoorTile} onTool={tool=>{setOutdoorTool(tool);setMessage('');}} onConfirm={()=>{if(outdoorAction)changeOutdoorHistory(outdoorAction);}}
        onCancel={()=>{setOutdoorDirection(null);setMessage('');}} onBack={()=>{setOutdoorDirection(null);setMessage('');setPanel('map');}} onStudy={openStudy}/>
      </>}
      {panel==='paths'&&state&&pathTarget&&<IslandPathPanel state={state} target={pathTarget} tool={pathTool} lang={lang} notice={message} onTool={tool=>{setMessage('');setPathTool(tool);}} onTarget={point=>{setMessage('');setPathTarget(point);}} onConfirm={()=>changePathHistory('edit')} onBatchConfirm={points=>changePathHistory('edit',points)} onStudy={openStudy} canUndo={canUndoIslandPath(pathHistory.current)} canRedo={canRedoIslandPath(pathHistory.current)} onUndo={()=>changePathHistory('undo')} onRedo={()=>changePathHistory('redo')}/>}
      {panel==='flowerGarden'&&state&&<IslandFlowerGarden state={state} lang={lang} onAction={actInFlowerGarden} onBack={backFromCivicCounter}/>}
      {panel==='orchard'&&state&&<IslandOrchard state={state} lang={lang} onAction={actInOrchard} onBack={backFromCivicCounter}/>}
      {panel==='cafe'&&state&&<IslandCafe state={state} lang={lang} onServe={serveAtCafe} onBack={backFromCivicCounter}/>}
      {panel==='post'&&state&&<IslandPostOffice state={state} lang={lang} names={Object.fromEntries(residents.map(r=>[r.id,r.name]))} notice={message} onSend={sendMail} onRead={readMail} onStudy={openStudy} onBack={backFromCivicCounter}/>}
      {panel==='mail'&&state&&<IslandMailBox state={state} lang={lang} names={Object.fromEntries(residents.map(r=>[r.id,r.name]))} notice={message} onSend={sendMail} onRead={readMail} onStudy={openStudy}/>}
      {panel==='home'&&state&&homeSession&&<IslandHome state={state} session={homeSession} lang={lang} lowQuality={lowQuality} study={Boolean(study)} notice={message} itemName={item}
       onDining={onHomeDining} onMove={setHomeSession} onExit={closeHome} onStudy={openStudy} onPlace={(item,p)=>homeAction((s,r)=>placeHomeFurniture(s,r,item,p.x,p.z))}
       onRotate={p=>homeAction((s,r)=>rotateHomeFurniture(s,r,p.x,p.z))} onRemove={p=>homeAction((s,r)=>removeHomeFurniture(s,r,p.x,p.z))}/>}
      {panel==='villa'&&state&&<IslandVilla identity={state} lang={lang} lowQuality={lowQuality} onBack={()=>setPanel('resident')}/>}
      {panel==='resident'&&state&&activeResident?.id==='komugi'&&<button type="button" data-open-island-villa onClick={()=>{clearControls();setMessage('');setPanel('villa');}}>{L('別荘の話をする','Talk about the villa','べっそうの はなしを する')}</button>}
      {panel==='resident'&&state&&activeResident&&<IslandFriendshipPanel state={state} id={activeResident.id} name={activeResident.name} schedule={scheduleLabel(activeResident.schedule)}
       dialogue={lang===0?activeResident.dialogue:lang===1?islandResidentVoiceLine(activeResident)?.english??('Good to see you! '+scheduleLabel(activeResident.schedule)+'.'):islandResidentVoiceLine(activeResident)?.kana??('あえて うれしいな！ '+scheduleLabel(activeResident.schedule)+'。')}
       onReplay={sound&&islandResidentVoiceLine(activeResident)?()=>playResidentVoice(activeResident):undefined}
       notice={message} lang={lang} itemName={item} onGift={sendGift} onAccept={()=>useResidentErrand('accept')} onDeliver={()=>useResidentErrand('deliver')} onStudy={openStudy}>
        <IslandWinterResidentConversation key={activeResident.id} state={state} id={activeResident.id} lang={lang} disabled={study!==0} onHear={hearWinterConversation}/>
       </IslandFriendshipPanel>}
      {panel==='farm'&&activeFarm&&state&&<IslandFarmPanel plot={activeFarm} lang={lang} crops={farmOptions} growth={activeFarm.waterings} notice={message} hasCan={state.inventory.wateringCan>0}
       onSow={crop=>useFarm(s=>sowCrop(s,activeFarm.id,crop as CropId))}
       onWater={()=>useFarm(s=>waterCrop(s,activeFarm.id))}
       onHarvest={()=>useFarm(s=>harvestCrop(s,activeFarm.id))}/>}
      {panel==='bank'&&state&&<IslandBank state={state} lang={lang} onApply={saveBankTransfer} onBack={backFromCivicCounter}/>}
      {panel==='greenhouse'&&state&&<IslandGreenhouse state={state} lang={lang} crops={farmOptions} notice={message}
       paused={Boolean(study||cast||dive||bambooTrip)} lowQuality={lowQuality} onStudy={openStudy}
       onLeave={()=>{clearControls();setMessage('');setPanel('workshop');}}
       onBuild={()=>{if(panel==='greenhouse')useFarm(buildIslandGreenhouse,GREENHOUSE_COST.energy);}}
       onUse={(pos,id,action)=>{if(panel==='greenhouse')useFarm(base=>useGreenhouseBed(base,pos,id,action));}}/>}
      {panel==='kitchen'&&state&&<IslandKitchenVisual lang={lang} lowQuality={lowQuality} notice={message} inventory={state.inventory} itemName={item}
       onCook={(id,n)=>useFarm(s=>cookIslandDish(s,id,n),n)===true}/>}
      {panel==='inventory'&&<>
       <p><Package size={16}/> {L('島コイン','Island coins','しまコイン')} <strong>{state?.coins??0}</strong></p>
       {state&&phase==='field'&&<p role="status" data-island-meal-notice>{message}</p>}
       {state&&mealChoice&&state.inventory[mealChoice]>0&&<section className="island-meal-confirm">
        <p>{L(`${item(mealChoice)}を1つ食べて、エネルギーを${MEAL_ENERGY}補充しますか？`,
         `Eat one serving of ${item(mealChoice)} to restore ${MEAL_ENERGY} energy?`,
         `${item(mealChoice)}を ひとつ たべて、エネルギーを ${MEAL_ENERGY} ふやす？`)}</p>
        <button type="button" data-island-meal-confirm onClick={()=>takeMeal(mealChoice)}>{L('食べる','Eat','たべる')}</button>
        <button type="button" data-island-meal-cancel onClick={()=>setMealChoice(undefined)}>{L('やめる','Cancel','やめる')}</button>
       </section>}
       <ul className="island-list">{Object.entries(state?.inventory??{}).filter(([,n])=>Number(n)>0).map(([k,n])=><li key={k}>
        <span>{item(k)} × <b>{String(n)}</b></span>
        {phase==='field'&&!bambooTrip&&isIslandDish(k)&&<button type="button" data-island-meal-select={k} aria-pressed={mealChoice===k}
         onClick={()=>{setMessage('');setMealChoice(k);}}>{L('食べる…','Eat…','たべる…')}</button>}
       </li>)}</ul>
       {!Object.values(state?.inventory??{}).some(n=>Number(n)>0)&&<p>{L('島で見つけたものがここに入ります。','Things you find on the island appear here.','しまの もちものは ここに はいるよ。')}</p>}
      </>}
      {panel==='fish'&&state&&<>
       <p className="island-fish-count"><Fish size={16}/>{Object.keys(state.fishLog).length} / {FISH_IDS.length}</p>
       <ul className="island-fish-list">{FISH_IDS.map(id=>{
         const fish=FISH_CATALOG[id],n=state.fishLog[id]??0;
         return <li key={id} data-fish-discovered={n>0}><Fish size={21} color={n?fish.color:undefined}/><span><strong>{n?fishName(id):'???'}</strong><small>{fish.water==='sea'?L('海','Sea','うみ'):L('川','River','かわ')}</small></span>{n>0&&<b>× {n}</b>}</li>;
       })}</ul>
      </>}
      {panel==='insects'&&state&&<>
       <p className="island-fish-count"><Bug size={16}/>{Object.keys(state.insectLog).length} / {INSECT_IDS.length}</p>
       <ul className="island-fish-list">{INSECT_IDS.map(id=>{
         const bug=INSECTS[id],n=state.insectLog[id]??0;
         const place=bug.habitat==='rock'?L('岩のそば','Near rocks','いわの そば'):bug.habitat==='tree'?L('木のそば','Near trees','きの そば'):L('花のそば','Near flowers','はなの そば');
         return <li key={id} data-island-bug-found={n>0}><Bug size={21} color={n?bug.color:undefined}/><span><strong>{n?bugName(id):'???'}</strong><small>{place}</small></span>{n>0&&<b>× {n}</b>}</li>;
       })}</ul>
      </>}
      {panel==='sea'&&state&&<>
       <p className="island-fish-count"><Waves size={16}/>{Object.keys(state.seaLog).length} / {SEA_IDS.length}</p>
       <ul className="island-fish-list">{SEA_IDS.map(id=>{
         const n=state.seaLog[id]??0;
         return <li key={id} data-island-sea-found={n>0}><Waves size={21}/><span><strong>{n?seaName(id):'???'}</strong><small>{L('海','Sea','うみ')}</small></span>{n>0&&<b>× {n}</b>}</li>;
       })}</ul>
      </>}
      {panel==='fossils'&&state&&<>
       <p className="island-fish-count"><Bone size={16}/>{FOSSIL_IDS.filter(id=>Boolean(state.fossilLog[id])).length} / {FOSSIL_IDS.length}</p>
       {guideModel&&<IslandFossilPreview model={guideModel} label={fossilName(guideModel)}/>}
       <ul className="island-fish-list">{FOSSIL_IDS.map(id=>{
         const n=state.fossilLog[id]??0;return <li key={id} data-island-fossil-found={n>0}><Bone size={21} color={n?FOSSIL_CATALOG[id].color:undefined}/>
         <span>{n>0?<button className="island-fossil-select" onClick={()=>setShownFossil(id)} aria-pressed={guideModel===id}>{fossilName(id)}</button>:<strong>???</strong>}</span>{n>0&&<b>× {n}</b>}</li>;
       })}</ul>
       {!guideModel&&<p>{L('地面の×印を掘り、案内所で化石の名前を調べよう。','Dig at an X and identify your fossil at the hall.','じめんの ×じるしを ほって、あんないじょで かせきの なまえを しらべよう。')}</p>}
      </>}
      {panel==='appraisal'&&state&&<>
       {(stillKnown||unknownCount>0)&&<IslandFossilPreview model={stillKnown??UNASSESSED_FOSSIL} label={stillKnown?fossilName(stillKnown):item(UNASSESSED_FOSSIL)} table/>}
       <p>{item(UNASSESSED_FOSSIL)} <b>× {unknownCount}</b></p>
       <p role="status">{message}</p>
       <div className="island-fossil-actions"><button className="island-primary" disabled={unknownCount===0} onClick={appraise}>{L('1個鑑定する','Identify one','ひとつ しらべる')}</button>
       <button onClick={()=>setPanel('fossils')}>{panelTitle('fossils')}</button></div>
      </>}
      {panel==='market'&&<>
       {state&&<IslandProduceShippingPanel state={state} lang={lang} onApply={applyProduceShipment}/>}
       <p>{L('島コイン','Island coins','しまコイン')} <strong>{state?.coins??0}</strong></p>
       <p role="status">{message}</p>
       <h3>{L('種を買う','Buy seeds','たねを かう')}</h3>
       <ul className="island-list">{CROP_IDS.map(id=><li key={id}>{CROP_CATALOG[id].names[lang]}<button data-farm-buy={id} onClick={()=>useFarm(s=>buyCropSeed(s,id))}>{L('種を買う','Buy seed','たねを かう')} · {CROP_CATALOG[id].seedPrice}</button></li>)}</ul>
       <ul className="island-list">{Object.entries(ISLAND_ITEMS).map(([id,meta])=>{
        const count=state?.inventory[id as Item]??0;if(count<=0||id===UNASSESSED_FOSSIL||id==='studyDesk'||id===HOME_DINING_TABLE||id===HOME_BED_ITEM)return null;
        return <li key={id}>{item(id)} × {count}<button onClick={()=>{if(current.current)useResult(sellItem(current.current,id as Item));}}>{L('1個売る','Sell one','ひとつ うる')} · {meta.price}</button></li>;
       })}</ul>
      </>}
      {panel==='visitor'&&visitorChat&&<section data-island-lodge-visitor-dialogue={visitorChat}>
       <p><strong>{LODGE_GUESTS[visitorChat].name[lang]}</strong></p>
       <p>{ISLAND_VISITOR_CHATS[visitorChat][lang]}</p>
       <button type="button" data-island-lodge-visitor-close onClick={closeVisitorDialogue}>{L('会話を終える','End conversation','おはなしを おえる')}</button>
      </section>}
      {panel==='bakery'&&state&&<IslandBakery state={state} lang={lang} lowQuality={lowQuality} onAction={actInBakery} onBack={backFromCivicCounter}/>}
      {panel==='consultation'&&state&&<IslandConsultation state={state} lang={lang} onStamp={stampConsultation} onBack={backFromCivicCounter}/>}
      {panel==='lodgeMove'&&state&&<IslandLodgeMove state={state} lang={lang} lowQuality={lowQuality} history={lodgeMoveHistory.current} onMove={moveBuiltLodge} onBack={backFromCivicCounter}/>}
      {panel==='lodge'&&state&&<IslandLodgeAtHall lang={lang} lowQuality={lowQuality} onExit={exitBuiltLodge}
       guestStay={<IslandLodgeStayPanel lang={lang} receipt={islandLodgeStayReceipt(state,lodgeView)} latest={state.lodgeStay} history={state.lodgeStayHistory} onStay={stayAtBuiltLodge} souvenir={lodgePostcardOffer(state,lodgeView)} onSouvenir={takeLodgePostcard}/>}/>}
      {panel==='workshop'&&<IslandLodgeAtHall onBuild={buildLodge} construction={lodgeView?.code} lang={lang} lowQuality={lowQuality} onSurvey={selection=>current.current?surveyLodgeSite(current.current,selection):null} onBookmark={changeLodgeBookmark}>
       <p role="status">{message}</p>
       {state&&orchardEntrance(state)&&<button type="button" data-island-open-bakery ref={workshopBakery} onClick={openBakery}><CookingPot size={16}/>{L('朝やけパン工房へ','Visit Sunrise Bakehouse','あさやけ パンこうぼうへ')}</button>}
       {state&&orchardEntrance(state)&&<button type="button" data-island-open-consultation ref={workshopConsult} onClick={openConsultation}><Map size={16}/>{L('島の暮らし相談','Island life consultation','しまの くらしそうだん')}</button>}
       {state&&lodgeView?.code==='active'&&orchardEntrance(state)&&<button type="button" data-island-open-lodge-move ref={workshopLodgeMove} onClick={openLodgeMove}><Map size={16}/>{L('島の宿の移設','Relocate the lodge','しまの やどの いせつ')}</button>}
       {state&&<section className="island-home-upgrade" data-house-stage={houseBuilt?'cottage':'tent'}>
        <p><strong>{houseBuilt?L('マイハウス','My cottage','マイハウス'):L('マイテントの増築','Upgrade your tent','テントを ひろくする')}</strong></p>
        {houseBuilt?<p>{L('9×9マスの小さな一軒家に増築しました。','Your cottage is 9×9 tiles.','9×9マスの ちいさな いえに なったよ。')}</p>:<>
         <p>{L('7×7のテントから9×9の一軒家へ。家具はそのまま残ります。','Upgrade from a 7×7 tent to a 9×9 cottage and keep your furniture in place.','7×7の テントを 9×9の いえに。かぐは そのまま。')}</p>
         <ul><li>{item('wood')} {state.inventory.wood}/{HOME_UPGRADE_COST.wood}</li><li>{item('stone')} {state.inventory.stone}/{HOME_UPGRADE_COST.stone}</li>
          <li>{L('島コイン','Island coins','しまコイン')} {state.coins}/{HOME_UPGRADE_COST.coins}</li><li>{L('エネルギー','Energy','エネルギー')} {state.energy}/1</li></ul>
         {confirmHomeUpgrade?<div>
          <button data-house-confirm onClick={buildHouse}>{L('材料を使って増築する','Use materials and upgrade','ざいりょうを つかって ひろくする')}</button>
          <button onClick={()=>setConfirmHomeUpgrade(false)}>{L('やめる','Cancel','やめる')}</button>
         </div>:<button data-house-request onClick={()=>setConfirmHomeUpgrade(true)}>{L('一軒家への増築を申し込む','Request a cottage upgrade','いえを ひろくする')}</button>}
        </>}
       </section>}
       {!state?.farmStarterClaimed&&<button onClick={()=>useFarm(claimFarmStarter)}><Sprout size={16}/>{L('はじめての種をもらう','Pick up starter seeds','はじめての たねを もらう')}</button>}
       <button onClick={()=>{clearControls();setMessage('');setPanel('kitchen');}}><CookingPot size={16}/>{L('料理台を開く','Open cooking station','りょうりだいを ひらく')}</button>
       {state&&isAtGreenhouseEntrance(state)&&<button type="button" data-island-open-greenhouse onClick={()=>{clearControls();setMessage('');setPanel('greenhouse');}}>
        <Sprout size={16}/>{state.greenhouse?L('温室に入る','Enter the greenhouse','おんしつに はいる'):L('温室の計画を見る','View greenhouse plans','おんしつの けいかくを みる')}</button>}
       {state&&orchardEntrance(state)&&<button type="button" data-island-open-flower ref={workshopFlower} onClick={openFlowerGarden}><Sprout size={16}/>{L('花の交配ガーデンへ','Visit the flower garden','はなの こうはい ガーデンへ')}</button>}
       {state&&orchardEntrance(state)&&<button type="button" data-island-open-orchard ref={workshopOrchard} onClick={openOrchard}><Sprout size={16}/>{L('こもれび果樹園へ','Visit Sunbeam Orchard','こもれび かじゅえんへ')}</button>}
       {state&&islandCafeEntrance(state)&&<button type="button" data-island-open-cafe ref={workshopCafe} onClick={openCafe}><Coffee size={16}/>{L('こもれび喫茶へ','Visit Sunbeam Café','こもれび きっさへ')}</button>}
       {state&&postOfficeAvailable(state)&&<button type="button" data-island-open-post ref={workshopPost} onClick={openPostOffice}><Mail size={16}/>{L('島の郵便局へ','Visit the island post office','しまの ゆうびんきょくへ')}</button>}
       {state&&isAtIslandBank(state)&&<button type="button" data-island-open-bank ref={workshopBank} onClick={()=>{
        const base=current.current;
        if(!base||!isAtIslandBank(base)||castRef.current||diveRef.current||studyAt.current!==null)return;
        clearControls();setMessage('');setPanel('bank');
       }}><Landmark size={16}/>{L('島の銀行へ','Visit the island bank','しまの ぎんこうへ')}</button>}
       <button onClick={openMuseum}><Landmark size={16}/>{L('博物館に入る','Enter museum','はくぶつかんに はいる')}</button>
       <button onClick={openAppraisal}>{panelTitle('appraisal')}{unknownCount>0?' · '+unknownCount:''}</button>
       <ul className="island-list">{Object.entries(ISLAND_RECIPES).map(([id,r])=><li key={id} data-island-recipe={id}><span>{item(r.output)}<br/><small>{Object.entries(r.cost).map(([k,n])=>item(k)+' × '+n).join(' / ')}</small></span>
        <button onClick={()=>{if(current.current)useResult(craftItem(current.current,id as Parameters<typeof craftItem>[1]),id===HOME_BED_ITEM||id===HOME_DINING_TABLE);}}>{L('作る','Craft','つくる')}</button></li>)}</ul>
      </IslandLodgeAtHall>}
      {panel==='map'&&<><IslandMap world={world} position={state?.position} title={panelTitle('map')} sites={digSites} farm={farmVisual} home={homeAnchor} ponds={state?.customPonds} outdoor={state?.outdoorFixtures} highlands={state?.raisedTerrain} ramp={state?.highlandRamp} waterfall={waterfall}/><p>{L('オレンジの点は現在地、×印は発掘跡、茶色のマスは畑、緑の三角は住まい、茶色の縁がある緑のマスは造成した高台です。','Orange marks your location, X marks dig spots, brown tiles are gardens, the green triangle is your home, and green tiles with brown edges are raised highlands.','オレンジは いまの ばしょ、×は ほれる ばしょ、ちゃいろは はたけ、みどりの さんかくは すまい、ちゃいろい ふちの みどりは たかだいだよ。')}</p>{state&&!cast&&!dive&&<><button data-open-island-paths onClick={openPaths}><Route size={16}/>{panelTitle('paths')}</button><button data-open-island-bridges onClick={openBridges}><Route size={16}/>{panelTitle('bridges')}</button><button data-open-island-ponds onClick={openPonds}><Route size={16}/>{panelTitle('ponds')}</button><button data-open-island-channel onClick={openChannel}><Shovel size={16}/>{panelTitle('channel')}</button><button data-open-island-outdoor onClick={openOutdoors}><Route size={16}/>{panelTitle('outdoor')}</button><button data-open-island-highlands onClick={openHighlands}><Shovel size={16}/>{panelTitle('highlands')}</button></>}</>}
      {panel==='residents'&&<ul className="island-list">{residents.map(r=><li key={r.id}><span>{r.name}</span><small>{scheduleLabel(r.schedule)} · {L('なかよし度','Friendship','なかよしど')} {state?residentFriendship(state,r.id).points:0}{state&&residentErrand(state,r.id)?.status==='accepted'?' · '+L('おつかい中','Errand active','おつかいちゅう'):''}</small></li>)}</ul>}
      {panel==='records'&&<>{known?<><p>{known.name} · {known.playerName}</p><p>{L('島コイン','Island coins','しまコイン')} {known.coins}</p><IslandCheckup state={known} lang={lang}/></>:<p>{L('島で暮らし始めると、ここに記録が残ります。','Your records appear after you start island life.','しまに すむと きろくが のこるよ。')}</p>}
       {phase==='field'&&<button onClick={()=>{if(save())setMessage(L('島を保存しました。','Island saved.','しまを ほぞんしたよ。'));}}><Save size={16}/>{L('島を保存する','Save island','しまを ほぞん')}</button>}</>}
      {panel==='settings'&&<div className="island-settings">
       {phase==='field'&&state&&<IslandHeroPicker lang={lang} value={state.avatar} onChange={avatar=>{
         if(!current.current)return;
         const next={...current.current,avatar};
         update(next);setSaveFailure(!persistActiveSlot(next));
       }}/>}
       <label><input type="checkbox" checked={lowQuality} onChange={e=>{setLowQuality(e.target.checked);try{localStorage.setItem('learning-rogue:gakuro-island:quality',e.target.checked?'low':'normal');}catch{}}}/>{L('軽い画質にする','Performance mode','かるい がしつ')}</label>
       <label><input type="checkbox" checked={sound} onChange={e=>{if(e.target.checked)void audioService.unlockAudio();else stopResidentVoice();setSound(e.target.checked);}}/>{L('音楽と効果音','Music and sounds','おんがくと こうかおん')}</label>
       <p>{L('島の記録はこの端末に保存します。','The island is saved on this device.','しまの きろくは この たんまつに ほぞんします。')}</p>
      </div>}
    </section>
   </div>}
   {study!==0&&state&&<IslandStudy key={study} choice={choice} assignment={assignment} languageMode={languageMode} energy={state.energy} problemOffset={studyOffset.current} onBack={finishStudy}
     onResult={result=>{
       const active=current.current;studyOffset.current++;
       if(result.correct&&active?.createdAt===state.createdAt&&active.seed===state.seed&&active.mode===state.mode)earnEnergy();
       onAnswerResult?.(result);
     }}/>}
 </section>;
}
