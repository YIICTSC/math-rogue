import {isPathStyle} from './islandPathCatalog';
import {acceptFieldSale,fieldGardenWork,fieldMealCheck,fieldWorkOwned,type FieldWork} from './islandFieldWorksWaveEight';
import {islandWaveEightResidentName,islandWaveEightSchedule} from './islandResidentWaveEight';
import {islandWaveSevenResidentName,islandWaveSevenSchedule} from './islandResidentWaveSeven';
import {islandWaveSixResidentName,islandWaveSixSchedule} from './islandResidentWaveSix';
import {islandWaveFiveResidentName,islandWaveFiveSchedule} from './islandResidentWaveFive';
import {islandWaveFourResidentName,islandWaveFourSchedule} from './islandResidentWaveFour';
import {INDOOR_FURNITURE,isIndoorFurniture} from './islandIndoorFurniture';
import {FIELD_TOOLS,isFieldTool} from './islandFieldToolCatalog';
import {IslandFieldToolPanel} from './IslandFieldToolPanel';
import {islandWaveThreeResidentName,islandWaveThreeSchedule} from './islandResidentWaveThree';
import {islandWaveTwoResidentName,islandWaveTwoSchedule} from './islandResidentWaveTwo';
import {islandWaveOneResidentName,islandWaveOneSchedule} from './islandResidentWaveOne';
import {IslandLanternProgramPanel} from './IslandLanternProgramPanel';
import {confirmIslandLantern,previewIslandLantern} from './islandLanternProgram';
import {IslandFarmRobotPanel} from './IslandFarmRobotPanel';
import {confirmFarmRobot,previewFarmRobot} from './islandFarmRobot';
import {voyageItemLabel} from './islandVoyageItems';
import {IslandVoyage} from './IslandVoyage';
import {actOnVoyage,departVoyage,ROUTES,DESTINATIONS,type VoyageAction,type VoyageDestination} from './islandVoyages';
import {FESTIVAL_VENUES,festivalVisitor,nearbyFestivalVisitor} from './islandFestivalField';
import {FESTIVAL_FURNITURE,FESTIVAL_FURNITURE_IDS,festivalFurnitureFor,isFestivalFurniture} from './islandFestivalFurniture';
import {residentFestival,residentFestivalSession} from './islandResidentFestivals';
import {festivalDate} from './islandFestivalEvents';
import {IslandFestivalCalendar,type Result as FestivalResult} from './IslandFestivalCalendar';
import {parseFestivalLedger,sameFestivalLedger,scoreFestival,type FestivalRibbon} from './islandFestivalEvents';
import {MAX_COINS} from './engine';
import {islandConstructionToolUnlocked,sameConstructionTutorial} from './islandConstructionTutorialData';
import {IslandConstructionLesson} from './IslandConstructionLesson';
import {IslandFacilityMenu,IslandFacilityNotebook,IslandFacilityNotes,IslandFacilityNotesTarget} from './IslandFacilityMenu';
import {findIslandDoor,nearbyIslandDoors,type IslandDoorway} from './islandDoorway';
import {IslandDoorwayContext} from './IslandDoorwayContext';
import {IslandWalkingFoyer} from './IslandWalkingFoyer';
import {HARBOR_NAME} from './islandHarborData';
import {IslandHarbor} from './IslandHarbor';
import {SALON,SALON_NAME,sameSalonStyle,type HairLook} from './islandSalonData';
import {confirmSalon,type SalonResult} from './islandSalonActions';
import {IslandSalon} from './IslandSalon';
import {CLOTHES,CLOTHES_NAME,sameClothesWardrobe} from './islandClothesData';
import {confirmClothes,type ClothesChoice,type ClothesResult} from './islandClothesActions';
import {IslandClothes} from './IslandClothes';
import {IslandMealSale} from './IslandMealSale';
import {prepareMealSale,sameMealSale,type MealSaleCode,type MealSaleTicket} from './islandMealSaleActions';
import {IslandResort} from './IslandResort';
import {RESORT_SITE,RESORT_NAME,sameResortAlbum,type ResortView,type ResortMood} from './islandResortData';
import {recordResort,type ResortResult} from './islandResortActions';
import {applyIslandHotel,hotelRound,type HotelCommand,type HotelResult} from './islandHotelActions';
import {sameIslandHotel} from './islandHotelData';
import {applyHotelCare,hotelCareRound,type HotelCareCommand,type HotelCareResult} from './islandHotelCare';
import {atIslandFacility as hotelAtFacility} from './islandFacilityApproach';
import {atRetailStand as hotelAtStand} from './islandRetailActions';
import {hotelWalkerGuest,planHotelTourists,sampleHotelTourist} from './islandHotelTourists';
import {canPresentHotelSightseer,hotelSightseeingMinute,planHotelSightseeing,sampleHotelSightseeing} from './islandHotelSightseeing';
import {applyHotelTasting,type HotelTastingResult} from './islandHotelCafeTasting';
import type {HotelTastingGuest} from './islandHotelCafeTastingData';
import {enterHotelParkEscort,finishHotelParkEscort,hotelParkBooking,planHotelParkEscort,sampleHotelParkEscort,type HotelParkEscort,type HotelParkResult} from './islandHotelParkTour';
import {IslandSupermarket} from './IslandSupermarket';
import {SUPER_SITE,SUPER_NAME,sameSuperReceipt} from './islandSupermarketData';
import {purchaseSuper,sameSuperQuote,superQuote,type SuperQuote,type SuperResult} from './islandSupermarketActions';
import {IslandFair} from './IslandFair';
import {FAIR_SITE,FAIR_NAME,sameFairAlbum,type FairToken} from './islandFairData';
import {checkFair,type FairResult} from './islandFairActions';
import {IslandAirport} from './IslandAirport';
import {AIR_SITE,AIR_NAME,sameAirPassport,type AirCargo} from './islandAirportData';
import {checkAirRoute,type AirResult} from './islandAirportActions';
import {IslandTownHall} from './IslandTownHall';
import {TOWN_SITE,TOWN_NAME,sameTownJournal,type TownIdea} from './islandTownHallData';
import {saveTownIdea,type TownResult} from './islandTownHallActions';
import {advanceTownOuting,type OutingResult} from './islandTownOutingActions';
import {IslandHotSpring} from './IslandHotSpring';
import {SPRING_SITE,SPRING_NAME,sameSpringJournal,type SpringStep} from './islandSpringData';
import {checkSpringStep,finishSpring,type SpringAnswers,type SpringResult} from './islandSpringActions';
import {IslandFacilityConstruction} from './IslandFacilityConstruction';
import {acceptConstructionTutorial,canPlanFacilities,constructionTutorialStatus,prepareFacilityConstruction,type ConstructionChoice,type ConstructionCode} from './islandFacilityConstructionActions';
import {newFacilityConstruction,sameFacilityConstruction} from './islandFacilityConstructionData';
import {IslandCamp} from './IslandCamp';
import {CAMP_SITE,CAMP_NAME,sameCampJournal,type CampStep} from './islandCampData';
import {checkCampStep,finishCamp,type CampAnswers,type CampResult} from './islandCampActions';
import {IslandSeedShop} from './IslandSeedShop';
import {SEED_SHOP,SEED_SHOP_NAME} from './islandSeedShopData';
import {buyIslandSeeds,seedQuote,sameSeedQuote,type SeedQuote,type SeedResult} from './islandSeedShopActions';
import {IslandWeatherLab} from './IslandWeatherLab';
import {LAB_NAME,sameWeatherLabLog,type LabStation} from './islandWeatherLabData';
import {checkLabReport,verifyLabReading,type LabAnswers,type LabResult} from './islandWeatherLabActions';
import {availableWeatherLabInstallation} from './engine';
import {IslandCinema} from './IslandCinema';
import {CINEMA_NAME,sameCinemaLog,type Film} from './islandCinemaData';
import {checkScreening,type CinemaResult} from './islandCinemaActions';
import {availableCinemaInstallation} from './engine';
import {recordSpace,sameSpaceLog,type SpaceCode,type SpaceId} from './museumSpaceData';
import {IslandTailor} from './IslandTailor';
import {TAILOR_NAME} from './islandTailorData';
import {fitIslandScarf,fittingQuote,sameFitting,type FittingResult,type FittingTicket} from './islandTailorActions';
import {availableTailorInstallation} from './engine';
import {IslandRetail} from './IslandRetail';
import {RETAIL_NAMES} from './islandRetailData';
import {purchaseRetail,sameRetailQuote,retailQuote,type RetailCode,type RetailQuote} from './islandRetailActions';
import {availableRetailInstallation} from './engine';
import {IslandWindHall} from './IslandWindHall';
import {WIND_HALL_NAMES,sameWindHallLedger,type WindNote,type WindProgram} from './islandWindHallData';
import {finishWindProgram,type WindHallCode} from './islandWindHallActions';
import {availableWindHallInstallation} from './engine';
import {actOnHometown,sameHometownLog,type HometownAction,type HometownCode} from './museumHometownData';
import {IslandCareJournal} from './IslandCareJournal';
import {CARE_FLAGS,applyIslandCare,displayIslandFlag,sameIslandCare,type CareAction,type CareCode} from './islandCareData';
import {availableParkInstallation} from './engine';
import {IslandPocketPark} from './IslandPocketPark';
import {applyParkAction,type ParkAction,type ParkCode} from './islandParkActions';
import {PARK_NAMES,sameParkLedger} from './islandParkData';
import {availableCampusInstallation} from './engine';
import {IslandCampusRoom} from './IslandCampusRoom';
import {applyCampusAction,type CampusAction,type CampusCode} from './islandCampusActions';
import {CAMPUS_NAMES,sameCampusLedger} from './islandCampusData';
import {sameDinoLedger} from './museumDinosaurData';
import {actOnDino,type DinoAction,type DinoCode} from './museumDinosaurActions';
import {IslandDistrictPlanner} from './IslandDistrictPlanner';
import {canOpenDistrict,newDistrictHistory,prepareDistrictMove,type DistrictCode,type DistrictMoveChoice} from './islandDistrictActions';
import {sameDistrictLayout} from './islandDistrictLayout';
import {IslandObservatory} from './IslandObservatory';
import {sameSkyLedger,type SkyPhase} from './islandObservatoryData';
import {recordSkyPhase,type SkyCode} from './islandObservatoryActions';
import {IslandLibraryRoom} from './IslandLibraryRoom';
import {sameIslandLibrary} from './islandLibraryData';
import {useIslandLibrary,type LibraryAction,type LibraryCode} from './islandLibraryActions';
import {sameMuseumArt} from './museumArtData';
import {actOnMuseumArt,type MuseumArtAction,type MuseumArtCode} from './museumArtActions';
import {islandFacilityAt,islandFacilityDoor,type IslandFacilityId} from './engine';
import {ISLAND_FACILITY_VISUAL,islandFacilityVisual} from './islandFacilityVisual';
import {IslandIndoorPortrait} from './islandIndoorAvatar';
import {sameRecipeJournal} from './islandRecipeJournal';
import {IslandLunchRoom} from './IslandLunchRoom';
import {serveIslandLunch,lunchTicketMatches,type LunchCode,type LunchTicket} from './islandLunchActions';
import {sameLunchReceipt} from './islandLunchMenu';
import {IslandPantryShelf} from './IslandPantryShelf';
import {PANTRY_STOCK,isPantryItem} from './islandKitchenFamilies';
import {buyPantrySupply,pantryTicketMatches,type PantryCode,type PantryPurchase} from './islandPantryActions';
import {recordDeepSeaObservation,type DeepSeaCode,type DeepSeaObservation} from './museumDeepSeaActions';
import {sameDeepSeaLog} from './museumDeepSeaData';
import {actOnIslandHistory,type IslandHistoryAction,type IslandHistoryCode} from './museumIslandHistoryActions';
import {sameIslandHistory} from './museumIslandHistoryData';
import {donateGeology,geologyFieldChoices,sampleGeology,type GeologyCode} from './museumGeologyActions';
import {GEOLOGY,geologyMatches,type GeologyId} from './museumGeologyData';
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
import {applyCafeServing,sameCafeTicket,type CafeCode,type CafeTicket} from './islandCafeActions';
import {sameIslandCafe} from './islandCafeData';
import {HOME_DINING_TABLE,sameHomeDining} from './homeLayout';
import {useDiningTable,type DiningAction} from './islandHomeDiningActions';
import {IslandPostOffice} from './IslandPostOffice';
import {IslandBank} from './IslandBank';
import {applyIslandBankTransfer,sameIslandBankBasis,type BankTicket,type BankFailure} from './islandBankActions';
import {sameIslandBank} from './islandBankData';
import {eatIslandDish,isIslandDish,MEAL_ENERGY} from './islandPreparedMeals';
import {IslandGreenhouse} from './IslandGreenhouse';
import {buildIslandGreenhouse,useGreenhouseBed} from './greenhouseActions';
import {GREENHOUSE_COST,sameGreenhouse} from './islandGreenhouseData';
import {drawIslandWaterfallMark} from './islandWaterfallMap';
import {islandChannelWaterfall,sameWaterfallPoint,type IslandWaterfallView} from './islandWaterfall';
import { useRecentMiniGameGameplay } from '../../components/recentMiniGameLaunch';
import {IslandProduceShippingPanel} from './IslandProduceShippingPanel';
import {IslandMarketHarvestBoard} from './IslandMarketHarvestBoard';
import {IslandDiningTheme} from './IslandDiningTheme';
import {prepareProduceShipping,type ProduceShippingAction,type ProduceShippingTicket} from './islandProduceShipping';
import {sameProduceParcel} from './islandProduceShippingData';
import {completeWinterResidentEvent,type WinterResidentTicket} from './islandWinterResidentEvent';
import {IslandWinterResidentConversation} from './IslandWinterResidentConversation';
import {IslandVilla} from './IslandVilla';
import {IslandVacationVilla} from './IslandVacationVilla';
import {VACATION_VILLAS} from './islandVacationVillas';
import {IslandClinic} from './IslandClinic.tsx';
import {CLINIC_NAME} from './islandClinic.ts';
import {IslandDesignStudio} from './IslandDesignStudio.tsx';
import {finishedStudioAtFacility,type StudioJob} from './islandDesignStudio.ts';
import {IslandDesignCanvas} from './IslandDesignCanvas';
import {IslandCreativeStudio} from './IslandCreativeStudio';
import {IslandGuideHall} from './IslandGuideHall';
import {canUseIslandFieldStation,islandFieldStations,islandFieldStationWorld} from './islandFieldStations';
import {IslandLearningBoard} from './IslandLearningBoard';
import {IslandCodeWorkshop} from './IslandCodeWorkshop';
import {recordIslandProgram,type ProgramLesson,type WorkshopProgram} from './islandCodeWorkshopRules';
import {IslandLearningMissions,IslandMissionPicker} from './IslandLearningMissions';
import {completeIslandMission,type IslandMissionId} from './islandLearningMissionRules';
import {IslandLearningBoardVisual} from './IslandLearningBoardVisual';
import {islandDesignFlagKey,loadIslandDesignFlag} from './islandDesignFlagData';
import {loadIslandDesign} from './islandDesignCanvasData';
import {validPathInlay} from './islandPathInlays';
import {collectIslandSeasonalPickup,getIslandSeasonalPickups,nearbyIslandSeasonalPickup,SEASONAL_PICKUP_ITEMS,type IslandSeasonalKind} from './islandSeasonalPickups';
import {isStaleIslandSeasonalLedger} from './islandSeasonalLedger';
import React,{useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Ship,ArrowLeft,BookOpen,Coins,Bone,Bug,Compass,Coffee,CookingPot,Fish,Landmark,Leaf,Lightbulb,Mail,Map,Package,Route,Save,Search,Settings2,Shovel,Sprout,Sun,TentTree,Waves,Zap} from 'lucide-react';
import type {MiniGameComponentProps} from '../../components/MiniGameRouter';
import {assetUrl} from '../../utils/assetPaths';
import {audioService} from '../../services/audioService';
import {createIslandBgmScopes,islandBgmNight} from './islandBgmScopes';
import {PAD,useGameplayGamepad} from '../../hooks/useGameplayGamepad';
import IslandScene from './IslandScene';
import type {IslandActionCue,IslandReward} from './islandActionFeedback';
import {IslandPathPanel,type IslandPathTool} from './IslandPathPanel';
import {IslandCheckup} from './IslandCheckup';
import {IslandLifeGuide} from "./IslandLifeGuide";
import {IslandBambooTravel} from './IslandBambooTravel';
import {abandonBambooExpedition,bambooTripReceipt,departBambooExpedition,gatherBambooExpedition,moveBambooExpedition,returnBambooExpedition} from './islandBambooLedger';
import {IslandOutdoorHistoryControls,IslandOutdoorPanel,OUTDOOR_DIRECTIONS,OUTDOOR_DIRECTION_LABELS,outdoorFailure,outdoorLightLabel,type OutdoorTool} from './IslandOutdoorPanel';
import {canUndoIslandOutdoor,canRedoIslandOutdoor,createIslandOutdoorHistory,editIslandOutdoor,undoIslandOutdoor,redoIslandOutdoor} from './islandOutdoorHistory';
import {applyIslandOutdoorEdit,type IslandOutdoorAction} from './islandOutdoorEdit';
import {isIslandOutdoorOccupied,type IslandOutdoorFixture} from './islandOutdoorTopology';
import {IslandHighlandRampPanel,rampFailure} from './IslandHighlandRampPanel';
import {applyIslandHighlandRampEdit,createHighlandAccessHistory,recordHighlandAccess,replayHighlandAccess,type HighlandRampAction} from './islandHighlandRampEdit';
import {canStepOnIslandSurface,islandSurfaceElevation,type IslandHighlandRamp,type HighlandAccessStyle} from './islandHighlandRamp';
import {IslandHighlandBatch,type HighlandBatchPreview} from './IslandHighlandBatch';
import {IslandHighlandHistoryControls,IslandHighlandPanel,HIGHLAND_DIRECTIONS,highlandFailure} from './IslandHighlandPanel';
import {applyIslandHighlandEdit,type IslandHighlandAction} from './islandHighlandEdit';
import {createIslandHighlandHistory,canUndoIslandHighland,canRedoIslandHighland,editIslandHighland,editIslandHighlands,undoIslandHighland,redoIslandHighland} from './islandHighlandHistory';
import {isIslandHighlandTile} from './islandHighlandTopology';
import {drawHighlandMapRamp,drawHighlandMapCell,highlandVisualCells,highlandVisualEdges} from './islandHighlandVisual';
import {IslandTerrainPlan,islandTerrainPlanMessage} from './IslandTerrainPlan';
import {createTerrainPlanHistory,replayTerrainPlan,stageTerrainPlan,type TerrainPlanOp} from './terrainPlanActions';
import {IslandChannelPanel,channelMessage,type WaterfallDraft} from './IslandChannelPanel';
import {channelPreview,createChannelHistory,isIslandChannelTile,MAX_CHANNEL_LENGTH,recordChannelEdit,recordWaterfallEdit,replayChannelEdit,waterfallPreview,wouldPreserveIslandChannel} from './islandChannel';
import {IslandPondPanel,type PondChoice} from './IslandPondPanel';
import {createIslandPondHistory,recordIslandPondEdit,replayIslandPondEdit,ISLAND_POND_EDIT_ENERGY} from './islandPondEdit';
import {editIslandPond,isIslandPondTile,wouldPreserveIslandPonds} from './islandPondTopology';
import {IslandBridgePanel} from './IslandBridgePanel';
import {ISLAND_BRIDGE_DRAFT_COST,ISLAND_BRIDGE_REMOVAL_ENERGY,previewIslandBridge} from './islandBridgePreview';
import {canRedoIslandBridge,canUndoIslandBridge,createIslandBridgeHistory,editIslandBridge,redoIslandBridge,undoIslandBridge,type IslandBridgeEdit,type BridgeHistoryCode} from './islandBridgeHistory';
import {getIslandTraversal,islandBridges,spanFromEndpoints} from './islandBridgeTopology';
import {islandPaths,previewIslandPath} from './islandPaths';
import {pasteIslandPathStencil,type IslandPathStencil} from './islandPathStencil';
import {canRedoIslandPath,canUndoIslandPath,createIslandPathHistory,editIslandPath,editIslandPathBatch,redoIslandPath,undoIslandPath} from './islandPathHistory';
import {IslandMailBox} from './IslandMailBox';
import {mailboxAvailable,readResidentReply,residentMailbox,sameResidentMail,sendResidentMail,type MailTemplate} from './residentMail';
import {canMeetIslandResident,getIslandResidentIds} from './islandResidentProgression';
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
import {islandVisitorTalkTarget,type IslandVisitorSighting} from './islandLodgeVisitorTalk';
import {islandVisitorDialogue} from './islandHotelTouristDialogue';
import {canStepIslandSurface as visitorCanStep} from './engine';
import type {IslandVisitorId,IslandVisitorVisualPose} from './islandVisitorVisual';
import {planIslandLodgeVisitorRoute,sampleIslandLodgeVisitorRoute} from './islandLodgeVisitorRoute';
import {HOME_BED_ITEM,HOME_UPGRADE_COST,homeUpgrade,homeEntrance,enterHome,exitHome,placeHomeFurniture,rotateHomeFurniture,removeHomeFurniture,type HomeSession,type HomeResult} from './home';
import {IslandFriendshipPanel} from './IslandFriendshipPanel';
import {residentErrand,acceptResidentErrand,deliverResidentErrand} from './residentErrands';
import {getResidentActivity} from './residentErrandRecords';
import {islandResidentVoiceLine,speakIslandResident,type IslandVoiceSpeaker} from './islandResidentVoice';
import {residentLifeContext} from './residentLifeContext';
import {giveResidentGift,residentFriendship,talkToResident} from './friendship';
import {IslandFarmPanel,type FarmPanelCrop} from './IslandFarmPanel';
import {IslandKitchenVisual} from './IslandKitchenVisual';
import {CROP_CATALOG,CROP_IDS,DISH_CATALOG,type CropId,type DishId} from './farmCatalog';
import {prepareMuseumPlantDonation} from './museumPlantDonations';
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
import {FISH_CATALOG,FISH_IDS,isWave11Fish,isWave12Fish,isWave13Fish,isWave14Fish,isWave15Fish,isWave20Fish,type FishId} from './fishCatalog';
import {INSECTS,INSECT_IDS,insectSeasonHint,type InsectId} from './insectCatalog';
import {catchInsect,nearbyInsect} from './insects';
import {castLine,fishingSpot,reelLine,surveyFishingSpot,platformFishingSpot,waterlineFishingSpot,type FishingMethod,type FishingCast} from './fishing';
import {digFossil,fossilSites,identifyFossil} from './fossils';
import {FOSSIL_CATALOG,FOSSIL_IDS,UNASSESSED_FOSSIL,type FossilId} from './fossilCatalog';
import {IslandFossilPreview} from './IslandFossilPreview';
import {IslandItemModelPreview} from './IslandItemModelPreview';
import {IslandMuseum} from './IslandMuseum';
import {donateFossil,donateHabitatSpecimen,recordSeaStarObservation} from './museum';
import type {ExhibitId,MuseumRoom} from './museumHabitatLayouts';
import {newIslandCottageSaveGeneration} from './engine';
import {wouldPreserveIslandHighlands,wouldPreserveIslandOutdoorFixtures,canWalk,createIslandWithFacilityPlan,getIslandForState,islandInitialHomeSites,getConditions,getResidents,interact,movePlayer,tickIsland,readIslandSave,writeIslandSave,ISLAND_SAVE_KEY,ISLAND_BACKUP_KEY,ISLAND_ITEMS,ISLAND_RECIPES,sellItem,craftItem,type IslandPoint,type IslandState,type Item} from './engine';
import IslandTentSitePicker from './IslandTentSitePicker';
import './island.css';
import './islandHudCompact.css';
import IslandHudActions from './IslandHudActions';
import './islandResidentMap.css';

import {islandVisitSignalOptions} from './islandVisitSignalConfig';

type Mode='real'|'play';
const IslandHostHousingEntry=islandVisitSignalOptions(import.meta.env)
 ?React.lazy(()=>import('./IslandHostHousingEntry')):null;
const IslandVisitSnapshotHost=!import.meta.env.VITE_APP_PLATFORM||import.meta.env.VITE_APP_PLATFORM==='web'
 ?React.lazy(()=>import('./IslandVisitSnapshotHost')):null;
const IslandVisitDevEntry=import.meta.env.DEV&&import.meta.env.VITE_ISLAND_VISIT_LOOPBACK==='1'
 ?React.lazy(()=>import('./IslandVisitDevEntry')):null;

type Panel='villaYuzuha'|'villaMameta'|'villaShion'|'creativeStudio'|'festival'|'clinic'|'neighborHome'|'harbor'|'salon'|'clothes'|'resort'|'supermarket'|'fair'|'airport'|'townHall'|'hotSpring'|'camp'|'seedShop'|'construction'|'terrainPlan'|'weatherLab'|'cinema'|'tailor'|'retailFurniture'|'retailGrocery'|'windHall'|'park'|'school'|'gym'|'district'|'sky'|'library'|'design'|'learningBoard'|'villa'|'settings'|'records'|'inventory'|'map'|'residents'|'workshop'|'lodge'|'visitor'|'market'|'fish'|'insects'|'sea'|'fossils'|'appraisal'|'museum'|'farm'|'kitchen'|'greenhouse'|'bank'|'post'|'cafe'|'orchard'|'flowerGarden'|'lodgeMove'|'consultation'|'bakery'|'lunch'|'resident'|'home'|'mail'|'paths'|'bridges'|'ponds'|'channel'|'outdoor'|'highlands';
// New saves share one layout. Saved slots keep their own seed and geometry.
const NEW_ISLAND_SEED='ribbon-river';
const ART='sprites/mini-game-titles/gakuro-island-hero.webp';
const NEIGHBOR_HOMES=[
 ['house-1','こむぎの家','Komugi’s home','こむぎの いえ'],
 ['house-2','ゆずはの家','Yuzuha’s home','ゆずはの いえ'],
 ['house-3','まめたの家','Mameta’s home','まめたの いえ'],
 ['house-4','しおんの家','Shion’s home','しおんの いえ'],
] as const;
type WorkshopSubpanel='district'|'orchard'|'flowerGarden'|'lodgeMove'|'consultation';
const isWorkshopSubpanel=(p:Panel|null):p is WorkshopSubpanel=>p==='district'||p==='orchard'||p==='flowerGarden'||p==='lodgeMove'||p==='consultation';
const INTERIOR_PANELS=new Set<Panel>(['villaYuzuha','villaMameta','villaShion','clinic','neighborHome','workshop','harbor','salon','clothes','resort','supermarket','fair','airport','townHall','hotSpring','camp','seedShop','weatherLab','cinema','tailor','retailFurniture','retailGrocery','windHall','park','school','gym','sky','library','home','lodge','market','museum','greenhouse','bakery','lunch','kitchen','villa','cafe','post','bank','orchard']);
const villaByPanel={villaYuzuha:'facility-villa-yuzuha',villaMameta:'facility-villa-mameta',villaShion:'facility-villa-shion'} as const;
const FACILITY_PANEL:Record<IslandFacilityId,Panel>={
 'facility-villa-yuzuha':'villaYuzuha','facility-villa-mameta':'villaMameta','facility-villa-shion':'villaShion',
 'facility-clinic':'clinic',
 [SALON]:'salon',[CLOTHES]:'clothes',[RESORT_SITE]:'resort',[SUPER_SITE]:'supermarket',[FAIR_SITE]:'fair',[AIR_SITE]:'airport',[TOWN_SITE]:'townHall',[SPRING_SITE]:'hotSpring',[CAMP_SITE]:'camp',[SEED_SHOP]:'seedShop','facility-weather-lab':'weatherLab','facility-cinema':'cinema','facility-tailor':'tailor','facility-furniture':'retailFurniture','facility-grocery':'retailGrocery',
 'facility-wind-hall':'windHall',
 'facility-park':'park',
 'facility-school':'school','facility-gym':'gym',
 'facility-museum':'museum','facility-greenhouse':'greenhouse','facility-bakery':'bakery','facility-lunch':'lunch',
 'facility-bank':'bank','facility-post':'post','facility-cafe':'cafe','facility-library':'library','facility-sky':'sky',
};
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
function readHousingSave(){
  try{return readIslandSave(localStorage.getItem(keyFor(ISLAND_SAVE_KEY,'real')));}catch{return null;}
}
function lodgeTravelKey(s:IslandState) {
  return [s.mode,s.seed,s.createdAt,s.lodgeConstruction,s.districtLayout,s.facilityConstruction,s.campusSite,s.parkSite,s.windHallSite,s.retailSite,s.cinemaSite,s.weatherLabSite,s.customPaths,s.customBridges,s.customPonds,s.customChannel,
    s.outdoorFixtures,s.raisedTerrain,s.highlandRamp,Boolean(s.bambooExpedition.active)] as const;
}
function sameFestivalHome(a:IslandState,b:IslandState){
  const items=(s:IslandState)=>s.homeFurnishings.filter(f=>isFestivalFurniture(f.item)).map(f=>[f.item,f.x,f.z,f.rotation]);
  return FESTIVAL_FURNITURE_IDS.every(id=>(a.inventory[id]??0)===(b.inventory[id]??0))&&JSON.stringify(items(a))===JSON.stringify(items(b));
}
function sameResidentErrandLedger(a:IslandState,b:IslandState){
  if(a.residentErrandDay!==b.residentErrandDay)return false;
  const ids=Object.keys(a.residentErrands) as (keyof IslandState['residentErrands'])[];
  return ids.length===Object.keys(b.residentErrands).length&&ids.every(id=>{
    const l=a.residentErrands[id],r=b.residentErrands[id];
    return l?.day===r?.day&&l?.completed===r?.completed&&l?.activity===r?.activity;
  });
}
// Island slots are shared between this island’s browser tabs only. RPG and Earth
// World scene changes must not affect the saved island or its recovery copy.
function persistSlot(state:IslandState,expected?:IslandState,resetFrom?:IslandState,checkFarm=false,verifyExisting?:(saved:IslandState)=>boolean) {
  const voyageKey=(s:IslandState)=>JSON.stringify([s.bambooExpedition.lastDay,s.bambooExpedition.active?.key,s.bambooExpedition.active?.revision,DESTINATIONS.map(id=>s.voyages?.days[id]),s.voyages?.active?.id,s.voyages?.active?.revision]);
  const farmKeys=<T,>(record:Record<string,T>)=>Object.entries(record).sort(([a],[b])=>a.localeCompare(b));
  const farmPlantsKey=(s:IslandState)=>JSON.stringify(farmKeys(s.farmPlants).map(([id,plant])=>[id,plant.crop,plant.plantedDay,plant.waterings,plant.lastWaterDay]));
  const mode=state.mode as Mode, key=keyFor(ISLAND_SAVE_KEY,mode), backup=keyFor(ISLAND_BACKUP_KEY,mode);
  try {
    const next=writeIslandSave(state);
    const current=localStorage.getItem(key);
    if(current===next&&!expected)return true;
    const existing=readIslandSave(current);
    // Ordinary saves compare the candidate, actions their pre-action state,
    // and deliberate resets the island the player agreed to replace. When
    // recovering a broken primary, its valid backup is the remaining authority.
    const errandBasis=resetFrom??expected??state;
    const errandAuthority=existing??readIslandSave(localStorage.getItem(backup));
    if(errandAuthority&&errandAuthority.cottageSaveGeneration!==errandBasis.cottageSaveGeneration)return false;
    if(errandAuthority&&errandAuthority.mode===errandBasis.mode&&errandAuthority.seed===errandBasis.seed&&
       errandAuthority.createdAt===errandBasis.createdAt&&!sameResidentErrandLedger(errandAuthority,errandBasis))return false;
    const basisForHome=resetFrom??expected??state;
    if(existing&&(resetFrom||existing.seed===basisForHome.seed&&existing.createdAt===basisForHome.createdAt)&&
       (existing.homeSite?.x!==basisForHome.homeSite?.x||existing.homeSite?.z!==basisForHome.homeSite?.z))return false;
    if(existing&&(!sameFestivalLedger(existing.festivalJournal,(resetFrom??expected??state).festivalJournal)||!sameFestivalHome(existing,resetFrom??expected??state)))return false;
    // A stale tab may not evict residents or roll back already saved active days.
    if(existing&&!resetFrom&&existing.seed===state.seed&&existing.createdAt===state.createdAt){
      const prior=existing.residentProgression,later=state.residentProgression;
      if(prior&&(!later||prior.playedDays>later.playedDays||prior.lastPlayedDay>later.lastPlayedDay||
         prior.residentIds.some(id=>!later.residentIds.includes(id))))return false;
    }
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
    if(resetFrom&&existing&&(existing.districtLayout||resetFrom.districtLayout||existing.islandCare||resetFrom.islandCare||existing.parkLedger||resetFrom.parkLedger||existing.parkSite||resetFrom.parkSite||existing.windHallSite||resetFrom.windHallSite||existing.retailSite||resetFrom.retailSite||existing.retailRevision||resetFrom.retailRevision||existing.windHall||resetFrom.windHall||existing.campusLedger||resetFrom.campusLedger||existing.campusSite||resetFrom.campusSite||existing.dinoLedger||resetFrom.dinoLedger||existing.hometown||resetFrom.hometown||existing.spaceLog||resetFrom.spaceLog||existing.salonStyle||resetFrom.salonStyle||existing.clothesWardrobe||resetFrom.clothesWardrobe||existing.hotel||resetFrom.hotel||existing.resortAlbum||resetFrom.resortAlbum||existing.superReceipt||resetFrom.superReceipt||existing.fairAlbum||resetFrom.fairAlbum||existing.airPassport||resetFrom.airPassport||existing.townJournal||resetFrom.townJournal||existing.springJournal||resetFrom.springJournal||existing.campJournal||resetFrom.campJournal||existing.weatherLabLog||resetFrom.weatherLabLog||existing.weatherLabSite!==undefined||resetFrom.weatherLabSite!==undefined||existing.cinemaLog||resetFrom.cinemaLog||existing.cinemaSite!==undefined||resetFrom.cinemaSite!==undefined||existing.homeFurnishings.some(f=>f.item===HOME_DINING_TABLE)||resetFrom.homeFurnishings.some(f=>f.item===HOME_DINING_TABLE)||existing.skyLedger||resetFrom.skyLedger||existing.library||resetFrom.library||existing.museumArt||resetFrom.museumArt||existing.recipeJournal||resetFrom.recipeJournal||existing.lunchReceipt||resetFrom.lunchReceipt||existing.pantryRevision||resetFrom.pantryRevision||existing.deepSeaLog||resetFrom.deepSeaLog||existing.islandHistory||resetFrom.islandHistory||existing.geology||resetFrom.geology||existing.bakery||resetFrom.bakery||existing.consultation||resetFrom.consultation||existing.flowerGarden||resetFrom.flowerGarden||existing.orchard||resetFrom.orchard||existing.cafe||resetFrom.cafe||existing.bank||resetFrom.bank||existing.residentMailDay||resetFrom.residentMailDay||existing.greenhouse||resetFrom.greenhouse||existing.customChannel||resetFrom.customChannel||existing.lodgeStay||resetFrom.lodgeStay||existing.lodgeSouvenir||resetFrom.lodgeSouvenir||existing.winterResidentEvent?.completed||resetFrom.winterResidentEvent?.completed||existing.produceParcel||resetFrom.produceParcel)){
      // Explicitly resetting an island may replace its stay history, but
      // never erase a stay written by another tab after the loaded snapshot.
      if(existing.mode!==resetFrom.mode||existing.seed!==resetFrom.seed||existing.createdAt!==resetFrom.createdAt||
         !sameIslandCare(existing.islandCare,resetFrom.islandCare)||existing.parkSite!==resetFrom.parkSite||existing.windHallSite!==resetFrom.windHallSite||existing.retailSite!==resetFrom.retailSite||existing.retailRevision!==resetFrom.retailRevision||!sameWindHallLedger(existing.windHall,resetFrom.windHall)||!sameParkLedger(existing.parkLedger,resetFrom.parkLedger)||existing.campusSite!==resetFrom.campusSite||!sameFacilityConstruction(existing.facilityConstruction,resetFrom.facilityConstruction)||!sameConstructionTutorial(existing.constructionTutorial,resetFrom.constructionTutorial)||!sameDistrictLayout(existing.districtLayout,resetFrom.districtLayout)||!sameCampusLedger(existing.campusLedger,resetFrom.campusLedger)||!sameDinoLedger(existing.dinoLedger,resetFrom.dinoLedger)||!sameHometownLog(existing.hometown,resetFrom.hometown)||!sameSpaceLog(existing.spaceLog,resetFrom.spaceLog)||!sameSalonStyle(existing.salonStyle,resetFrom.salonStyle)||!sameClothesWardrobe(existing.clothesWardrobe,resetFrom.clothesWardrobe)||!sameIslandHotel(existing.hotel,resetFrom.hotel)||!sameResortAlbum(existing.resortAlbum,resetFrom.resortAlbum)||!sameSuperReceipt(existing.superReceipt,resetFrom.superReceipt)||!sameFairAlbum(existing.fairAlbum,resetFrom.fairAlbum)||!sameAirPassport(existing.airPassport,resetFrom.airPassport)||!sameTownJournal(existing.townJournal,resetFrom.townJournal)||!sameSpringJournal(existing.springJournal,resetFrom.springJournal)||!sameCampJournal(existing.campJournal,resetFrom.campJournal)||!sameWeatherLabLog(existing.weatherLabLog,resetFrom.weatherLabLog)||existing.weatherLabSite!==resetFrom.weatherLabSite||!sameCinemaLog(existing.cinemaLog,resetFrom.cinemaLog)||existing.cinemaSite!==resetFrom.cinemaSite||
         (existing.winterResidentEvent?.completed??'')!==(resetFrom.winterResidentEvent?.completed??'')||
         !sameSkyLedger(existing.skyLedger,resetFrom.skyLedger)||
         !sameIslandLibrary(existing.library,resetFrom.library)||!sameMuseumArt(existing.museumArt,resetFrom.museumArt)||
         !sameRecipeJournal(existing.recipeJournal,resetFrom.recipeJournal)||
         !sameLunchReceipt(existing.lunchReceipt,resetFrom.lunchReceipt)||
         existing.pantryRevision!==resetFrom.pantryRevision||
         !sameDeepSeaLog(existing.deepSeaLog,resetFrom.deepSeaLog)||
         !sameIslandHistory(existing.islandHistory,resetFrom.islandHistory)||
         !geologyMatches(existing.geology,resetFrom.geology)||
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
      if(!sameIslandCare(existing.islandCare,basis.islandCare)||existing.parkSite!==basis.parkSite||existing.windHallSite!==basis.windHallSite||existing.retailSite!==basis.retailSite||existing.retailRevision!==basis.retailRevision||!sameWindHallLedger(existing.windHall,basis.windHall)||!sameParkLedger(existing.parkLedger,basis.parkLedger)||existing.campusSite!==basis.campusSite||!sameCampusLedger(existing.campusLedger,basis.campusLedger)||!sameDinoLedger(existing.dinoLedger,basis.dinoLedger)||!sameHometownLog(existing.hometown,basis.hometown)||!sameSpaceLog(existing.spaceLog,basis.spaceLog)||!sameSalonStyle(existing.salonStyle,basis.salonStyle)||!sameClothesWardrobe(existing.clothesWardrobe,basis.clothesWardrobe)||!sameIslandHotel(existing.hotel,basis.hotel)||!sameResortAlbum(existing.resortAlbum,basis.resortAlbum)||!sameSuperReceipt(existing.superReceipt,basis.superReceipt)||!sameFairAlbum(existing.fairAlbum,basis.fairAlbum)||!sameAirPassport(existing.airPassport,basis.airPassport)||!sameTownJournal(existing.townJournal,basis.townJournal)||!sameSpringJournal(existing.springJournal,basis.springJournal)||!sameCampJournal(existing.campJournal,basis.campJournal)||!sameWeatherLabLog(existing.weatherLabLog,basis.weatherLabLog)||existing.weatherLabSite!==basis.weatherLabSite||!sameCinemaLog(existing.cinemaLog,basis.cinemaLog)||existing.cinemaSite!==basis.cinemaSite||!sameFacilityConstruction(existing.facilityConstruction,basis.facilityConstruction)||!sameConstructionTutorial(existing.constructionTutorial,basis.constructionTutorial)||!sameDistrictLayout(existing.districtLayout,basis.districtLayout))return false;
      // Reject older autosaves or game actions from a tab that has not seen a transfer.
      if(!sameSkyLedger(existing.skyLedger,basis.skyLedger))return false;
      if(!sameIslandLibrary(existing.library,basis.library)||!sameMuseumArt(existing.museumArt,basis.museumArt))return false;
      if(!sameRecipeJournal(existing.recipeJournal,basis.recipeJournal))return false;
      if(!sameLunchReceipt(existing.lunchReceipt,basis.lunchReceipt))return false;
      if(existing.pantryRevision!==basis.pantryRevision)return false;
      if(!sameDeepSeaLog(existing.deepSeaLog,basis.deepSeaLog))return false;
      if(!sameIslandHistory(existing.islandHistory,basis.islandHistory))return false;
      if(!geologyMatches(existing.geology,basis.geology))return false;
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
    }else if(existing&&(expected||existing.districtLayout||state.districtLayout||existing.islandCare||state.islandCare||existing.parkLedger||state.parkLedger||existing.parkSite||state.parkSite||existing.windHallSite||state.windHallSite||existing.retailSite||state.retailSite||existing.retailRevision||state.retailRevision||existing.windHall||state.windHall||existing.campusLedger||state.campusLedger||existing.campusSite||state.campusSite||existing.dinoLedger||state.dinoLedger||existing.hometown||state.hometown||existing.spaceLog||state.spaceLog||existing.salonStyle||state.salonStyle||existing.clothesWardrobe||state.clothesWardrobe||existing.hotel||state.hotel||existing.resortAlbum||state.resortAlbum||existing.superReceipt||state.superReceipt||existing.fairAlbum||state.fairAlbum||existing.airPassport||state.airPassport||existing.townJournal||state.townJournal||existing.springJournal||state.springJournal||existing.campJournal||state.campJournal||existing.weatherLabLog||state.weatherLabLog||existing.weatherLabSite!==undefined||state.weatherLabSite!==undefined||existing.cinemaLog||state.cinemaLog||existing.cinemaSite!==undefined||state.cinemaSite!==undefined||existing.homeFurnishings.some(f=>f.item===HOME_DINING_TABLE)||state.homeFurnishings.some(f=>f.item===HOME_DINING_TABLE)||existing.skyLedger||state.skyLedger||existing.library||state.library||existing.museumArt||state.museumArt||existing.recipeJournal||state.recipeJournal||existing.lunchReceipt||state.lunchReceipt||existing.pantryRevision||state.pantryRevision||existing.deepSeaLog||state.deepSeaLog||existing.islandHistory||state.islandHistory||existing.geology||state.geology||existing.bakery||state.bakery||existing.consultation||state.consultation||existing.flowerGarden||state.flowerGarden||existing.orchard||state.orchard||existing.cafe||state.cafe||existing.bank||state.bank||existing.residentMailDay||state.residentMailDay||existing.greenhouse||state.greenhouse||existing.customChannel||state.customChannel||existing.lodgeStay||state.lodgeStay||existing.lodgeSouvenir||state.lodgeSouvenir||existing.winterResidentEvent?.completed||state.winterResidentEvent?.completed||existing.produceParcel||state.produceParcel))return false;
    if(current===next)return true;
    if(existing&&current)localStorage.setItem(backup,current);
    localStorage.setItem(key,next);
    return true;
  } catch {return false;}
}
type World=ReturnType<typeof getIslandForState>;
function IslandMap({world,position,resident,title,sites,farm,home,preview,ponds,pondPreview,outdoor,outdoorPreview,highlands,highlandPreview,highlandBatch,ramp,waterfall,waterfallPlan}:{world:World;position?:IslandPoint;resident?:IslandPoint;title:string;sites?:readonly IslandPoint[];farm?:readonly IslandPoint[];home?:IslandPoint;ponds?:readonly IslandPoint[];pondPreview?:PondChoice;outdoor?:readonly IslandOutdoorFixture[];outdoorPreview?:IslandPoint;waterfall?:IslandWaterfallView;waterfallPlan?:IslandWaterfallView;highlands?:readonly IslandPoint[];ramp?:IslandHighlandRamp;highlandPreview?:{point:IslandPoint;valid:boolean;access?:IslandHighlandRamp};highlandBatch?:HighlandBatchPreview;preview?:{mode:'build'|'remove';water:readonly IslandPoint[]}}) {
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
   for(const e of world.entities.filter(e=>['hall','shop','house','dock','facility'].includes(e.kind))){
     const place=islandFacilityVisual(e.id);ctx.fillStyle=place?.trim??(e.kind==='hall'?'#59458a':e.kind==='shop'?'#176663':'#805a43');ctx.fillRect(e.x*w-1,e.z*h-1,w+2,h+2);
     if(place){ctx.fillStyle='#f7e4a8';ctx.fillRect(e.x*w,e.z*h+h-1,w,2);}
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
   if(highlandBatch){
    ctx.fillStyle=highlandBatch.valid?(highlandBatch.kind==='raise'?'#f4de8a':'#c4def0'):'#f3a89a';
    ctx.strokeStyle=highlandBatch.valid?'#594c2d':'#972b25';ctx.lineWidth=1.3;
    for(const p of highlandBatch.points){ctx.fillRect(p.x*w,p.z*h,w,h);ctx.strokeRect(p.x*w,p.z*h,w,h);}
   }
   const fall=waterfallPlan??waterfall;
   if(fall)drawIslandWaterfallMark(ctx,fall,fall.x*w,fall.z*h,w,h,!!waterfallPlan);
   if(resident){
     const x=(resident.x+.5)*w,z=(resident.z+.5)*h,d=Math.max(7,Math.min(w,h)*1.15);
     ctx.beginPath();ctx.moveTo(x,z-d);ctx.lineTo(x+d,z);ctx.lineTo(x,z+d);ctx.lineTo(x-d,z);ctx.closePath();
     ctx.fillStyle='#5a3888';ctx.fill();ctx.strokeStyle='#fff8dd';ctx.lineWidth=2;ctx.stroke();
   }
   const point=position??world.spawn;
   ctx.beginPath();ctx.arc((point.x+.5)*w,(point.z+.5)*h,Math.max(3,w*.75),0,Math.PI*2);
   ctx.fillStyle='#ff795c';ctx.fill();ctx.strokeStyle='#fff8dd';ctx.lineWidth=2;ctx.stroke();
 },[world,position,resident,sites,farm,home,preview,ponds,pondPreview,outdoor,outdoorPreview,highlands,highlandPreview,highlandBatch,ramp,waterfall,waterfallPlan]);
 return <canvas ref={canvas} data-island-resident-map-tile={resident&&`${resident.x},${resident.z}`} data-island-highland-batch-preview={highlandBatch?highlandBatch.points.length:undefined} data-island-waterfall-preview={waterfallPlan&&waterfallPlan.x+","+waterfallPlan.z} data-island-access-preview={highlandPreview?.access&&(highlandPreview.access.style??'slope')} width={294} height={162} className="island-map" role="img" aria-label={title}/>;
}

export default function GakuroIsland(props:MiniGameComponentProps){
 const [choice,setChoice]=useState<IslandProblemChoice|null>(null);
 if(!choice)return <IslandProblemPicker languageMode={props.languageMode??'JAPANESE'} assignment={props.assignment}
   modeCorrectCounts={props.modeCorrectCounts} modeMasteryMap={props.modeMasteryMap} onChoose={setChoice} onBack={props.onBack}/>;
 return <IslandGame {...props} choice={choice}/>;
}
const ISLAND_QUALITY_KEY='learning-rogue:gakuro-island:quality:v2';

function IslandGame({onBack,languageMode='JAPANESE',assignment,onAnswerResult,choice,modeCorrectCounts,modeMasteryMap}:MiniGameComponentProps&{choice:IslandProblemChoice}) {
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const L=(ja:string,en:string,hira:string)=>[ja,en,hira][lang];
 const loc=(value:string)=>labels[value]?.[lang]??value;
 const scheduleLabel=(value:string)=>lang===0?value:residentSchedule[value]?.[lang-1]??islandWaveOneSchedule(value,lang)??islandWaveTwoSchedule(value,lang)??islandWaveThreeSchedule(value,lang)??islandWaveFourSchedule(value,lang)??islandWaveFiveSchedule(value,lang)??islandWaveSixSchedule(value,lang)??islandWaveSevenSchedule(value,lang)??islandWaveEightSchedule(value,lang)??value;
 const fishName=(id:FishId)=>FISH_CATALOG[id].names[lang];
 const bugName=(id:InsectId)=>INSECTS[id].names[lang];
 const seaName=(id:SeaId)=>SEA_CATALOG[id].names[lang];
 const fossilName=(id:FossilId)=>FOSSIL_CATALOG[id].names[lang];
 const farmItemName=(value:string)=>{
   if(isPantryItem(value))return PANTRY_STOCK[value].names[lang];
   if(Object.hasOwn(DISH_CATALOG,value))return DISH_CATALOG[value as DishId].names[lang];
   if(Object.hasOwn(BAKING_SUPPLIES,value))return BAKING_SUPPLIES[value as BakingSupply].names[lang];
   const fruit=FRUITS.find(id=>id===value||FRUIT[id].sapling===value);
   if(fruit){const name=FRUIT[fruit].names[lang];return fruit===value?name:lang===1?name+' sapling':name+(lang===2?'の なえ':'の苗');}
   const crop=CROP_IDS.find(id=>id===value||CROP_CATALOG[id].seedItem===value);if(!crop)return;
   const name=CROP_CATALOG[crop].names[lang];return value===crop?name:lang===1?name+' seed':name+(lang===2?'の たね':'の種');
 };
 const item=(value:string)=>isFieldTool(value)?FIELD_TOOLS[value].names[lang]:isIndoorFurniture(value)?INDOOR_FURNITURE[value].names[lang]:isFestivalFurniture(value)?FESTIVAL_FURNITURE[value].name[lang]:value===HOME_DINING_TABLE?L('島の食卓','Island dining table','しまの しょくたく'):value===HOME_BED_ITEM?L('まるい島のベッド','Round island bed','まるい しまの ベッド'):value==='studyDesk'?L('学習机','Study desk','がくしゅうづくえ'):Object.hasOwn(SEASONAL_PICKUP_ITEMS,value)?SEASONAL_PICKUP_ITEMS[value as IslandSeasonalKind].names[lang]:farmItemName(value)??(Object.hasOwn(FOSSIL_CATALOG,value)?fossilName(value as FossilId):Object.hasOwn(SEA_CATALOG,value)?seaName(value as SeaId):Object.hasOwn(INSECTS,value)?bugName(value as InsectId):Object.hasOwn(FISH_CATALOG,value)?fishName(value as FishId):voyageItemLabel(value,lang)??LABEL_ITEMS[value]?.[lang]??value);
 const title=L('ひろがれ学ロアイランド','Gakuro Island','ひろがれ がくロアイランド');
 const [phase,setPhase]=useState<'title'|'setup'|'field'>('title');
 useRecentMiniGameGameplay(phase === 'field');
 const [mode,setMode]=useState<Mode>('real');
 const [tentSite,setTentSite]=useState<IslandPoint>();
 const tentPreview=useMemo(()=>getIslandForState({seed:NEW_ISLAND_SEED,shopLayout:'south-one',facilityConstruction:newFacilityConstruction()}),[]);
 const tentSites=useMemo(()=>islandInitialHomeSites(tentPreview),[tentPreview]);
 const selectedTent=tentSites.find(p=>p.x===tentSite?.x&&p.z===tentSite?.z)??tentSites[0];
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
 const [housingMode,setHousingMode]=useState<'host'|'join'|null>(null);
 const openHousingSave=()=>{
   // Explicit host setup may enroll an old save. It must never take ownership
   // of a different slot/backup or an island that is currently on a trip.
   const active=readHousingSave();
   if(!active||active.bambooExpedition.active||active.voyages?.active)return null;
   if(active.cottageSaveGeneration)return active;
   const generation=newIslandCottageSaveGeneration();
   if(!generation)return null;
   const next={...active,cottageSaveGeneration:generation};
   if(!persistActiveSlot(next,active,undefined,false,current=>writeIslandSave(current)===writeIslandSave(active)))return null;
   setSaved(next);
   return readHousingSave()?.cottageSaveGeneration===generation?next:null;
 };
 const [studioTour,setStudioTour]=useState<StudioJob|null>(null);
 useEffect(()=>{setStudioTour(null);},[panel]);
 const creativeEntry=useRef<{from:Panel|null;button:HTMLButtonElement}|null>(null);
 const closeCreativeStudio=()=>{
   const entry=creativeEntry.current;creativeEntry.current=null;setPanel(entry?.from??null);
   requestAnimationFrame(()=>{if(entry?.button.isConnected)entry.button.focus();else document.querySelector<HTMLElement>('[data-island-creative-open]')?.focus();});
 };
 const [notebookPanel,setNotebookPanel]=useState<Panel|null>(null);
 const [notesTarget,setNotesTarget]=useState<HTMLDivElement|null>(null);
 const facilityNotesOpen=notebookPanel!==null&&notebookPanel===panel;
 const civicEntry=useRef<WorkshopSubpanel|null>(null),civicClose=useRef<HTMLButtonElement>(null);
 const workshopDistrict=useRef<HTMLButtonElement>(null);
 const workshopOrchard=useRef<HTMLButtonElement>(null),workshopFlower=useRef<HTMLButtonElement>(null),workshopLodgeMove=useRef<HTMLButtonElement>(null),workshopConsult=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
   if(isWorkshopSubpanel(panel))civicClose.current?.focus();
   if(panel==='workshop'&&civicEntry.current){
     (civicEntry.current==='district'?workshopDistrict:civicEntry.current==='orchard'?workshopOrchard:civicEntry.current==='flowerGarden'?workshopFlower:civicEntry.current==='lodgeMove'?workshopLodgeMove:workshopConsult).current?.focus();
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
 const [festivalStart,setFestivalStart]=useState<string>();
 const [festivalVenue,setFestivalVenue]=useState<string>();
 const [residentMapId,setResidentMapId]=useState<string>();
 const residentMapSummary=useRef<HTMLElement>(null);
 const residentRosterReturn=useRef<string | undefined>(undefined);
 useLayoutEffect(()=>{
   if(panel==='map'&&residentMapId){
     if(fieldModal.current)fieldModal.current.scrollTop=0;
     residentMapSummary.current?.focus({preventScroll:true});
   }else if(panel!=='map'&&residentMapId){
     setResidentMapId(undefined);
   }
   if(panel==='residents'&&residentRosterReturn.current){
     const id=residentRosterReturn.current;residentRosterReturn.current=undefined;
     fieldModal.current?.querySelector<HTMLElement>(`[data-island-resident-locate="${id}"]`)?.focus();
   }
 },[panel,residentMapId]);
 const [visitorChat,setVisitorChat]=useState<IslandVisitorId|null>(null);
 const visitorChatPoint=useRef<IslandPoint|null>(null),parkEscort=useRef<HotelParkEscort|null>(null);
 const [parkTour,setParkTour]=useState<HotelParkEscort|null>(null);
 const [visitorAvailable,setVisitorAvailable]=useState<IslandVisitorId|null>(null);
 const visitorCandidate=useRef<IslandVisitorId|null>(null),visitorSeen=useRef<IslandVisitorSighting|null>(null);
 const visitorActionBlocked=useRef(true);
 const talkButton=useRef<HTMLButtonElement>(null),interactButton=useRef<HTMLButtonElement>(null);
 const [message,setMessage]=useState('');
 const [reward,setReward]=useState<IslandReward&{place:'field'|'orchard'|'greenhouse'|'bamboo'}>();
 const rewardCounter=useRef(0);
 useEffect(()=>{
   if(!reward)return;
   const timer=window.setTimeout(()=>setReward(undefined),1800);
   return()=>clearTimeout(timer);
 },[reward]);
 const [bridgeSelection,setBridgeSelection]=useState<{id:string;mode:'build'|'remove'}|null>(null);
 const outdoorHistory=useRef(createIslandOutdoorHistory());
 const [outdoorDirection,setOutdoorDirection]=useState<number|null>(null),[outdoorTool,setOutdoorTool]=useState<OutdoorTool>('low-fence');
 const [pondSelection,setPondSelection]=useState<PondChoice>();
 const [channelSelection,setChannelSelection]=useState<readonly IslandPoint[]>([]);
 const [channelFill,setChannelFill]=useState(false);
 const terrainPlanHistory=useRef(createTerrainPlanHistory());
 const channelHistory=useRef(createChannelHistory());
 const [fallDraft,setFallDraft]=useState<WaterfallDraft>();
 const pondHistory=useRef(createIslandPondHistory());
 const [highlandDirection,setHighlandDirection]=useState<number|null>(null);
 const [rampDirection,setRampDirection]=useState<number|null>(null);
 const [rampStyle,setRampStyle]=useState<HighlandAccessStyle>('slope');
 const accessHistory=useRef(createHighlandAccessHistory());
 const highlandHistory=useRef(createIslandHighlandHistory());
 const [highlandBatchPreview,setHighlandBatchPreview]=useState<HighlandBatchPreview>();
 const bridgeHistory=useRef(createIslandBridgeHistory());
 const districtHistory=useRef(newDistrictHistory());
 const lodgeMoveHistory=useRef(newLodgeMoveHistory());
 const pathHistory=useRef(createIslandPathHistory());
 const [pathStencil,setPathStencil]=useState<IslandPathStencil>([]);
 const [pathTarget,setPathTarget]=useState<IslandPoint|null>(null),[pathTool,setPathTool]=useState<IslandPathTool>('stone');
 const [pathDesign,setPathDesign]=useState<string>(),[usePathDesign,setUsePathDesign]=useState(false);
 const [confirmHomeUpgrade,setConfirmHomeUpgrade]=useState(false);
 const [homeSession,setHomeSession]=useState<HomeSession|null>(null);
 const [neighborHome,setNeighborHome]=useState(0);
 const [activeResidentId,setActiveResidentId]=useState<string|null>(null);
 const [activeFarmId,setActiveFarmId]=useState<string|null>(null);
 const [farmHarvestReceipt,setFarmHarvestReceipt]=useState<{crop:CropId;count:number}>();
 const [shownFossil,setShownFossil]=useState<FossilId|null>(null);
 const [study,setStudy]=useState(0),studyCounter=useRef(0),studyOffset=useRef(0),studyAt=useRef<number|null>(null),studyButton=useRef<HTMLButtonElement>(null),studyReturn=useRef<HTMLElement|null>(null);
 const [missionPicker,setMissionPicker]=useState<IslandMissionId>();
 const [missionStudy,setMissionStudy]=useState<{id:IslandMissionId;choice:IslandProblemChoice}>();
 const [dive,setDive]=useState<DiveSession|null>(null),diveRef=useRef<DiveSession|null>(null);
 const changeDive=useCallback((next:DiveSession|null)=>{diveRef.current=next;setDive(next);},[]);
 const [cast,setCast]=useState<FishingCast|null>(null),castRef=useRef<FishingCast|null>(null);
 const [biting,setBiting]=useState(false),biteSoundPlayed=useRef(false);
 const [saveFailure,setSaveFailure]=useState(false);
 // v2 defaults to standard graphics, ignoring old lightweight preferences once. New choices are kept.
 const [lowQuality,setLowQuality]=useState(()=>{try{return localStorage.getItem(ISLAND_QUALITY_KEY)==='low';}catch{return false;}});
 const [fieldMarker,setFieldMarker]=useState<{world:string;point:IslandPoint}|null>(null);
 const [fieldTrailPin,setFieldTrailPin]=useState<{world:string;point:IslandPoint}|null>(null);
 const [itemModel,setItemModel]=useState<Item>();
 useEffect(()=>{setItemModel(undefined);},[panel,lowQuality]);
 const itemModelView=itemModel&&<IslandItemModelPreview id={itemModel} name={item(itemModel)} lang={lang}
  lowQuality={lowQuality} onClose={()=>setItemModel(undefined)}/>;
 const inspectItem=(id:Item)=>!lowQuality&&<button type="button" className="island-item-inspect" data-island-item-inspect={id}
  aria-label={L(`${item(id)}を3Dで見る`,`Inspect ${item(id)} in 3D`,`${item(id)}を 3Dで みる`)}
  aria-pressed={itemModel===id} onClick={()=>setItemModel(prior=>prior===id?undefined:id)}>{L('3Dで見る','View 3D','3Dで みる')}</button>;
 const [sound,setSound]=useState(true);
 const soundOn=useRef(sound);soundOn.current=sound;
 const cue=(action:IslandActionCue)=>{if(soundOn.current)audioService.playIslandAction(action);};
 const showReward=(action:IslandActionCue,name:string,count=1,place:NonNullable<typeof reward>['place']='field',withSound=true)=>{
   setReward({id:++rewardCounter.current,name,count,cue:action,place});
   if(withSound)cue(action);
 };
 const [residentVoiceMuted,setResidentVoiceMuted]=useState(false);
 const residentVoice=useRef<AbortController|null>(null);
 const stopResidentVoice=useCallback(()=>{
   residentVoice.current?.abort();
   residentVoice.current=null;
 },[]);
 const playResidentVoice=(person:IslandVoiceSpeaker)=>{
   stopResidentVoice();
   if(!sound||residentVoiceMuted||document.hidden||!islandResidentVoiceLine(person))return;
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
 const world=useMemo(()=>state?islandFieldStationWorld(state):getIslandForState({seed:NEW_ISLAND_SEED,shopLayout:'south-one'}),
   [state?.seed,state?.homeSite,state?.shopLayout,state?.districtLayout,state?.facilityConstruction,state?.campusSite,state?.parkSite,state?.windHallSite,state?.retailSite,state?.tailorSite,state?.cinemaSite,state?.weatherLabSite,state?.customBridges,state?.customPaths,state?.customPonds,state?.customChannel]);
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
 const residents=useMemo(()=>state?getResidents(state).map(npc=>({...npc,name:islandWaveEightResidentName(npc.id,islandWaveSevenResidentName(npc.id,islandWaveSixResidentName(npc.id,islandWaveFiveResidentName(npc.id,islandWaveFourResidentName(npc.id,islandWaveThreeResidentName(npc.id,islandWaveTwoResidentName(npc.id,islandWaveOneResidentName(npc.id,npc.name,lang),lang),lang),lang),lang),lang),lang),lang)})):[],[state,lang]);
 const residentDistance=(r:IslandPoint,point:IslandPoint)=>Math.abs(r.x-point.x)+Math.abs(r.z-point.z);
 const buildLesson=state?constructionTutorialStatus(state):undefined;
 const nearbyResident=state&&!cast&&!dive?residents.filter(r=>residentDistance(r,state.position)<=1).sort((a,b)=>residentDistance(a,state.position)-residentDistance(b,state.position))[0]:null;
 const houseBuilt=state?.homeLevel===1;
 const pathLayout=useMemo(()=>state?islandPaths(state):[],[state?.seed,state?.customPaths,state?.pathInlays]);
 const pathTargetValid=state&&pathTarget&&panel==='paths'?previewIslandPath(state,pathTarget,pathTool==='remove'?null:pathTool,true,usePathDesign&&pathTool!=='remove'?pathDesign:undefined):null;
 const pathCursor=pathTarget&&pathTargetValid?{...pathTarget,style:pathTool,valid:Boolean(state&&!isIslandPondTile(state,pathTarget)&&!isIslandChannelTile(state,pathTarget)&&!isIslandOutdoorOccupied(state,pathTarget)&&!isIslandHighlandTile(state,pathTarget)&&(pathTargetValid.code==='placeable'||pathTargetValid.code==='removable'))}:undefined;
 const homeAnchor=state?homeEntrance(state):undefined;
 const canOpenMail=Boolean(state&&!cast&&!dive&&mailboxAvailable(state));
 const unreadMail=state?residentMailbox(state).reduce((n,r)=>n+r.unread,0):0;
 const canEnterHome=Boolean(state&&!cast&&!dive&&enterHome(state));
 const activeResident=residents.find(r=>r.id===activeResidentId);
 const mapResident=panel==='map'&&residentMapId&&!state?.bambooExpedition.active&&!state?.voyages?.active?residents.find(r=>r.id===residentMapId):undefined;
 const findResidentOnMap=(id:string)=>{
   setFestivalStart(undefined);setFestivalVenue(undefined);setResidentMapId(id);setPanel('map');
 };
 const residentMapLocation=mapResident&&<aside ref={residentMapSummary} tabIndex={-1} className="island-resident-map-summary" data-island-resident-map-summary={mapResident.id}
       aria-label={L(mapResident.name+'の現在地',mapResident.name+'’s current location',mapResident.name+'の いまの ばしょ')}>
        <h3><span aria-hidden="true">◆</span> {mapResident.name}</h3>
        <p>{scheduleLabel(mapResident.schedule)} · {mapResident.x+1}, {mapResident.z+1}</p>
        <button type="button" onClick={()=>{residentRosterReturn.current=mapResident.id;setPanel('residents');}}>
          {L('住民の名簿に戻る','Back to residents','じゅうみんの めいぼに もどる')}</button>
      </aside>;
 const voiceActivity=(snapshot:IslandState,id:string)=>{const task=residentErrand(snapshot,id);return task?.status==='completed'?undefined:task?.activity;};
 const residentSpeaker=activeResident&&state&&conditions?{...activeResident,activity:voiceActivity(state,activeResident.id),life:{seed:state.seed,context:residentLifeContext(state.seed,activeResident.id,conditions)}}:undefined;
 const residentLine=residentSpeaker&&islandResidentVoiceLine(residentSpeaker);
 const voiceDisplay=useRef({lang,reading:residentLine?.reading});
 useEffect(()=>{
   const prior=voiceDisplay.current;
   if(prior.lang!==lang||(prior.reading&&prior.reading!==residentLine?.reading))stopResidentVoice();
   voiceDisplay.current={lang,reading:residentLine?.reading};
 },[lang,residentLine?.reading,stopResidentVoice]);
 const plots=useMemo(()=>state?farmPlots(state):[],[state?.seed,state?.farmPlants,state?.farmWatered,conditions?.day]);
 const farmVisual:readonly IslandFarmMarker[]=plots;
 const activeFarm=plots.find(p=>p.id===activeFarmId);
 const farmOptions:FarmPanelCrop[]=CROP_IDS.map(id=>({id,label:CROP_CATALOG[id].names,seeds:state?.inventory[CROP_CATALOG[id].seedItem]??0,color:CROP_CATALOG[id].color,required:CROP_CATALOG[id].wateringDays}));

 const bambooTrip=state?.bambooExpedition.active;
 const islandVoyage=state?.voyages?.active;
 const [bambooOverflow,setBambooOverflow]=useState(0);
 const sailingDock=world.entities.find(e=>e.id==='dock');
 const nearSailingDock=Boolean(state&&!bambooTrip&&!cast&&!dive&&sailingDock&&residentDistance(sailingDock,state.position)<=1);
 const update=useCallback((next:IslandState)=>{
   current.current=next;setState(next);
 },[]);
 const residentPadCheck=useRef(-Infinity);
 const [newNeighbors,setNewNeighbors]=useState<readonly string[]>([]);
 const playResidentDay=(now=Date.now())=>{
   const base=current.current;
   if(phase!=='field'||!base||document.hidden)return;
   const next=tickIsland(base,now,0,true);
   if(next===base)return;
   const previous=getIslandResidentIds(base),ids=getIslandResidentIds(next);
   update(next);
   if(ids.length===previous.length)return;
   const seen=new Set<string>(previous);
   const arriving=getResidents(next).filter(person=>!seen.has(person.id));
   if(arriving.length)setNewNeighbors(arriving.map(person=>islandWaveEightResidentName(person.id,islandWaveSevenResidentName(person.id,islandWaveSixResidentName(person.id,islandWaveFiveResidentName(person.id,islandWaveFourResidentName(person.id,islandWaveThreeResidentName(person.id,
     islandWaveTwoResidentName(person.id,islandWaveOneResidentName(person.id,person.name,lang),lang),lang),lang),lang),lang),lang),lang)));
 };
 useEffect(()=>{
   if(!newNeighbors.length)return;
   const hide=window.setTimeout(()=>setNewNeighbors([]),9000);
   return()=>window.clearTimeout(hide);
 },[newNeighbors]);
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
 const hotelRoutes=useMemo(()=>state?planHotelTourists(state):[],[world,state?.hotel,state?.seed,state?.mode,state?.createdAt,
   visitorMinute,state?.seasonalPickups,state?.fossilDays,state?.raisedTerrain,state?.highlandRamp,state?.outdoorFixtures,state?.customPonds,state?.customChannel]);
 const hotelSightseeing=useMemo(()=>state?planHotelSightseeing(state,lodgeView?.code==='active'?lodgeTravel(state)?.blocks:undefined):undefined,
   [world,lodgeView,state?.hotel,state?.seed,state?.mode,state?.createdAt,visitorMinute,state?.raisedTerrain,state?.highlandRamp,
    state?.outdoorFixtures,state?.customPonds,state?.customChannel,state?.customBridges,state?.customPaths,state?.bambooExpedition?.active,state?.voyages?.active,lodgeTravel]);
 const hotelCafeSightseeing=useMemo(()=>state?planHotelSightseeing(state,lodgeView?.code==='active'?lodgeTravel(state)?.blocks:undefined,'cafe'):undefined,
   [world,lodgeView,state?.hotel,state?.seed,state?.mode,state?.createdAt,visitorMinute,state?.raisedTerrain,state?.highlandRamp,
    state?.outdoorFixtures,state?.customPonds,state?.customChannel,state?.customBridges,state?.customPaths,state?.bambooExpedition?.active,state?.voyages?.active,lodgeTravel]);
 const visitorKey=state&&(visitorRoute||hotelRoutes.length||parkTour||hotelSightseeing||hotelCafeSightseeing)?
   JSON.stringify([state.mode,state.seed,state.createdAt,visitorRoute,hotelRoutes,parkTour?.guest,hotelSightseeing,hotelCafeSightseeing]):null;
 const visitorPresentation=useRef({route:visitorRoute,hotelRoutes,hotelSightseeing,hotelCafeSightseeing,paused:false,key:visitorKey});
 visitorPresentation.current={route:visitorRoute,hotelRoutes,hotelSightseeing,hotelCafeSightseeing,key:visitorKey,paused:phase!=='field'||Boolean(panel||study||dive||cast||bambooTrip||islandVoyage)};
 const visitorClock=useRef<{key:string|null;elapsed:number;last:number|null;reduced:boolean}>({key:null,elapsed:0,last:null,reduced:false});
 useEffect(()=>{
   if(!visitorKey)return;
   const query=window.matchMedia?.('(prefers-reduced-motion: reduce)');
   const sync=()=>{visitorClock.current.reduced=Boolean(query?.matches);};
   const visibility=()=>{visitorClock.current.last=null;};
   sync();query?.addEventListener?.('change',sync);document.addEventListener('visibilitychange',visibility);
   return()=>{query?.removeEventListener?.('change',sync);document.removeEventListener('visibilitychange',visibility);visibility();};
 },[visitorKey]);
 useEffect(()=>{
   if(parkTour&&(!state||state.seed!==parkTour.seed||state.createdAt!==parkTour.createdAt||state.mode!==parkTour.mode||
      conditions?.day!==parkTour.day||phase!=='field')){
     parkEscort.current=null;setParkTour(null);
   }
 },[parkTour,state?.seed,state?.createdAt,state?.mode,conditions?.day,phase]);
 const getVisitorPoses=useCallback(():readonly IslandVisitorVisualPose[]=>{
   const view=visitorPresentation.current,clock=visitorClock.current;
   if(!view.key||view.paused||document.hidden){
     clock.last=null;
     return [];
   }
   const now=performance.now();
   if(view.key!==clock.key){clock.key=view.key;clock.elapsed=0;clock.last=null;}
   // Clamp renderer gaps rather than jumping across the route after throttling.
   if(clock.last!==null&&!clock.reduced)clock.elapsed+=Math.max(0,Math.min(.1,(now-clock.last)/1000));
   clock.last=now;
   const at=movement.current??current.current?.position,t=clock.reduced?0:clock.elapsed;
   const traveler=view.route&&sampleIslandLodgeVisitorRoute(view.route,t,at);
   const escort=parkEscort.current,base=current.current;
   const beforeLead=escort?.lead,beforeBlocked=escort?.blocked;
   const companion=escort&&base&&at?sampleHotelParkEscort(base,escort,at,now,lodgeTravel(base)?.blocks):undefined;
   if(escort&&(beforeLead!==escort.lead||beforeBlocked!==escort.blocked))setParkTour({...escort});
   const minute=base?hotelSightseeingMinute(base):0;
   const cafeSightseer=!escort&&base?sampleHotelSightseeing(view.hotelCafeSightseeing,minute):undefined;
   const sightseer=cafeSightseer??(!escort&&base?sampleHotelSightseeing(view.hotelSightseeing,minute):undefined);
   const activeSightseeing=cafeSightseer?view.hotelCafeSightseeing:view.hotelSightseeing;
   const tourists=view.hotelRoutes.flatMap(route=>{
     if(companion?.id===route.id||sightseer?.pose.id===route.id)return [];
     const pose=sampleHotelTourist(route,t,at);return pose?[pose]:[];
   });
   if(companion)tourists.push(companion);
   if(sightseer?.zone==='outside'&&base&&activeSightseeing&&canPresentHotelSightseer(base,activeSightseeing,sightseer,lodgeTravel(base)?.blocks)&&
      (!at||Math.hypot(at.x-sightseer.pose.position.x,at.z-sightseer.pose.position.z)>=.85))tourists.push(sightseer.pose);
   const shown=traveler?[traveler,...tourists]:tourists;
   if(at&&shown.length>1)shown.sort((a,b)=>Math.hypot(a.position.x-at.x,a.position.z-at.z)-Math.hypot(b.position.x-at.x,b.position.z-at.z));
   return clock.reduced?shown.map(pose=>({...pose,moving:false})):shown;
 },[lodgeTravel]);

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
 const stepIntoDoor=useRef<(base:IslandState,from:IslandPoint,to:IslandPoint)=>boolean>(()=>false);
 const walk=useCallback((dx:number,dz:number)=>{
   const existing=current.current;if(!existing||existing.bambooExpedition.active||existing.voyages?.active||castRef.current)return false;
   const swimming=diveRef.current;
   if(swimming){const next=moveDive(existing,swimming,dx,dz);if(next===swimming)return false;resetPose();changeDive(next);return true;}
   if(studyAt.current===null&&stepIntoDoor.current(existing,existing.position,{x:existing.position.x+dx,z:existing.position.z+dz}))return true;
   const next=movePlayer(existing,dx,dz,lodgeTravel(existing)?.blocks);if(next===existing)return false;
   resetPose();update(next);return true;
 },[update,changeDive,resetPose,lodgeTravel]);
 const changeCast=(next:FishingCast|null)=>{
   castRef.current=next;setCast(next);setBiting(false);biteSoundPlayed.current=false;
 };
 const showMissionPicker=(id:IslandMissionId)=>{clearControls();setMissionPicker(id);};
 const openStudy=()=>{
   if(!current.current||studyAt.current!==null)return;
   studyReturn.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
   studyAt.current=performance.now();clearControls();setStudy(++studyCounter.current);
 };
 const finishStudy=()=>{
   const started=studyAt.current;if(started===null)return;
   const elapsed=performance.now()-started;
   studyAt.current=null;setStudy(0);setMissionStudy(undefined);clearControls();
   if(castRef.current){
     const shifted={...castRef.current,biteAt:castRef.current.biteAt+elapsed,endsAt:castRef.current.endsAt+elapsed};
     castRef.current=shifted;setCast(shifted);
   }
   if(diveRef.current?.submergedAt!=null)changeDive({...diveRef.current,submergedAt:diveRef.current.submergedAt+elapsed});
   window.requestAnimationFrame(()=>{const prior=studyReturn.current;
     if(prior?.isConnected&&prior!==document.body)prior.focus();else studyButton.current?.focus();
   });
 };
 const commitPaid=(next:IslandState,atomic=false)=>{
   const paid=spendIslandEnergy(next);
   if(!paid){setMessage(L('エネルギーが足りません。問題に正解すると回復します。','Solve a question to gain energy.','エネルギーが たりません。もんだいに せいかいすると ふえるよ。'));openStudy();return false;}
   if(atomic)return commitMaterialOnly(paid);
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
 const saveWorkshopLesson=(id:ProgramLesson,program:WorkshopProgram)=>{
   const active=current.current,next=active&&recordIslandProgram(active,id,program);
   return Boolean(next&&commitMaterialOnly(next));
 };
 const earnEnergy=()=>{
   const base=current.current;if(!base)return;
   const next=refillIslandEnergy(base);
   update(next);setSaveFailure(!persistActiveSlot(next));
 };
 const startFishing=(method:FishingMethod='ordinary')=>{
   if(!current.current||panel||castRef.current||diveRef.current)return;
   const next=castLine(current.current,performance.now(),Math.random(),Math.random(),method);
   if(!next||!commitPaid(current.current,true))return;
   clearControls();setReward(undefined);setMessage('');changeCast(next);
   cue('cast');
 };
 const scoopInsect=()=>{
   if(!current.current||castRef.current||diveRef.current||panel)return;
   const result=catchInsect(current.current);
   if(result.code==='caught'){
     if(!commitPaid(result.state,true))return;
     setMessage(L('つかまえた！','Caught one!','つかまえたよ！')+' '+bugName(result.insect));
     showReward('net',bugName(result.insect));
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
     if(!commitMaterialOnly(result.state))return;
     setMessage(L('つれた！','Caught it!','つれたよ！')+' '+fishName(result.fish));
     showReward('fish',fishName(result.fish));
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
   const wait=window.setTimeout(()=>{
     if(castRef.current!==cast||studyAt.current!==null||performance.now()>cast.endsAt)return;
     setBiting(true);
     if(!biteSoundPlayed.current){biteSoundPlayed.current=true;cue('bite');}
   },Math.max(0,cast.biteAt-performance.now()));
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
   if(result.code==='gathered'&&result.item){
     if(!commitPaid(result.state,true))return;
     const key=result.item,name=item(key);
     setMessage(L(name+'を手に入れました。','Picked up '+name+'.',name+'を てに いれたよ。'));
     showReward(key==='wood'?'wood':key==='stone'?'stone':'pick',name);
     return;
   }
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
     if(!commitPaid(base,true))return;
     clearControls();setReward(undefined);setMessage('');changeDive(submergeDive(base,active,now));cue('dive');return;
   }
   const result=collectDive(base,active,now);
   if(result.code==='collected'&&result.catch&&!commitMaterialOnly(result.state))return;
   changeDive(result.dive);
   if(result.code==='collected'&&result.catch){
     setMessage(L('海の幸を見つけた！','Found a sea creature!','うみの さちを みつけたよ！')+' '+seaName(result.catch));
     showReward('sea',seaName(result.catch));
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
 const openFarm=(id:string)=>{clearControls();setMessage('');setFarmHarvestReceipt(undefined);setActiveFarmId(id);setPanel('farm');};
 const useFarm=(action:(base:IslandState)=>{state:IslandState;code:string;harvestCount?:number},energyCost=1)=>{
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
    harvested:result.harvestCount===2?['旬の収穫で2個とれました！','In-season harvest: two crops!','しゅんの しゅうかくで 2こ とれたよ！']:['収穫しました！','Harvested!','しゅうかく したよ！'],
    cooked:['料理ができました！','Your dish is ready!','りょうりが できたよ！'],
    'no-produce':['料理に必要な材料が足りません。','Some of the ingredients listed in the recipe are missing.','りょうりに つかう ざいりょうが たりないよ。'],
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
   if(success){
     if(result.code==='sown')cue('sow');
     else if(result.code==='watered')cue('water');
     else if(result.code==='harvested')cue('harvest');
     else if(sound)audioService.playSound('select');
   }
   return success;
 };
 const facilityEntry=useRef<HTMLButtonElement>(null),refocusFacility=useRef(false);
 const closeFacility=()=>{
   if(panel==='park'&&parkEscort.current?.inside){parkEscort.current=null;setParkTour(null);}
   clearControls();setMessage('');refocusFacility.current=true;setPanel(null);
 };
 useEffect(()=>{if(panel===null&&refocusFacility.current){refocusFacility.current=false;facilityEntry.current?.focus();}},[panel]);
 const enterFacility=(choice?:IslandFacilityId)=>{
   const base=current.current;
   if(!base||phase!=='field'||panel||castRef.current||diveRef.current||studyAt.current!==null||base.bambooExpedition.active)return false;
   const id=islandFacilityAt(getIslandForState(base),base.position);
   if(!id||(choice&&choice!==id))return false;
   if(id==='facility-park'&&parkEscort.current&&!parkEscort.current.inside){
     const escort=parkEscort.current;
     if(!enterHotelParkEscort(base,escort)){
       setMessage(L('お客さまが入口近くに来るまで待とう。','Wait at the entrance for your guest to catch up.','おきゃくさんが いりぐちに くるまで まとう。'));return false;
     }
     const inside={...escort,inside:true};parkEscort.current=inside;setParkTour(inside);
   }
   clearControls();setMessage('');setPanel(FACILITY_PANEL[id]);
   if(sound)audioService.playSound('select');
   return true;
 };
 const showFacilityMap=()=>{clearControls();setMessage('');setPanel('map');};
 const makeDonation=(room:MuseumRoom,id:ExhibitId)=>{
   const base=current.current;if(!base||studyAt.current!==null)return;
   const result=room==='fossil'?donateFossil(base,id):donateHabitatSpecimen(base,room,id);
   if(result.code==='donated'){
     if(!commitPaid(result.state,true))return;
     setMessage(L('寄贈しました。展示室で見られます。','Donated! You can see it in the gallery.','きぞうしたよ。てんじしつで みられるよ。'));
     if(sound)audioService.playSound('select');
   }else setMessage(result.code==='already-donated'?L('この種類はすでに寄贈済みです。','This type has already been donated.','この しゅるいは もう てんじしているよ。'):
     L('この標本は今は寄贈できません。','This specimen cannot be donated right now.','この ひょうほんは いまは わたせないよ。'));
 };
 const makePlantDonation=(id:CropId)=>{
   const base=current.current;
   if(!base||panel!=='museum'||studyAt.current!==null)return;
   const result=prepareMuseumPlantDonation(base,id);
   if(result.code==='donated'){
     if(!commitPaid(result.state,true))return;
     setMessage(L('種を寄贈しました。植物展示室で標本を見られます。','Seed donated! See its specimen in the plant gallery.','たねを わたしたよ。てんじしつで ひょうほんを みられるよ。'));
   }else setMessage(result.code==='already-donated'?L('この種類は寄贈済みです。','This plant has already been donated.','この しゅるいは きぞうずみだよ。'):
     L('今はこの種を寄贈できません。','This seed cannot be donated right now.','いまは この たねを わたせないよ。'));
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
     if(!commitPaid(result.state,true))return;
     setMessage(L('未鑑定の化石を掘り出した！ 案内所で鑑定できます。','Fossil dug up! Identify it at the hall.','かせきを ほりだしたよ！ あんないじょで なまえを しらべよう。'));
     showReward('dig',item(UNASSESSED_FOSSIL));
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
 const openResident=(id:string,trigger?:HTMLButtonElement)=>{
   const base=current.current;if(!base||studyAt.current!==null||diveRef.current||castRef.current)return;
   const result=talkToResident(base,id);
   if(result.code!=='talked'&&result.code!=='already-talked'&&result.code!=='clock-rollback'){
     setMessage(L('住民のそばで話しかけよう。','Walk closer to talk.','じゅうみんの そばで はなそう。'));return;
   }
   if(result.state!==base&&base.constructionTutorial&&constructionTutorialStatus(base)?.resident===id){
     // The request can be accepted immediately after a greeting, before the autosave.
     // Commit the greeting first so the request transaction sees the same save.
     if(persistActiveSlot(result.state,base)){update(result.state);setSaveFailure(false);}
     else setSaveFailure(true);
   }else if(result.state!==base)update(result.state);
   const talkButton=residentTalkButton.current;
   residentFocusId.current=id;
   fieldFocusBefore.current=trigger??(talkButton?.dataset.islandTalk===id?talkButton:null);
   clearControls();setActiveResidentId(id);setPanel('resident');
   setMessage(result.code==='talked'?L('なかよし度が1上がりました。','Friendship increased by 1.','なかよしどが 1 あがったよ。'):'');
   const person=getResidents(base).find(r=>r.id===id);
   if(person){
     const speaker={...person,activity:voiceActivity(base,id),life:{seed:base.seed,context:residentLifeContext(base.seed,id,getConditions(base))}};
     voiceDisplay.current={lang,reading:islandResidentVoiceLine(speaker)?.reading};
     playResidentVoice(speaker);
   }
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
   // Active-day progression has its own monotonic write guard; it is not a civic edit.
   const {clockMinutes,position,residentProgression,...game}=JSON.parse(writeIslandSave({...snapshot,seasonalPickups,bambooExpedition})).state;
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
 const finishCalendar=(id:string,variant:number,moves:readonly number[]):FestivalResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='festival'||studyAt.current!==null||castRef.current||diveRef.current||base.bambooExpedition.active)return 'stale';
   const hosted=residentFestival(id);
   if(hosted&&residentFestivalSession(hosted,{...getConditions(base),seed:base.seed,weekday:festivalDate(base).weekday,
     canMeet:host=>canMeetIslandResident(base,host)})?.variant!==variant)return 'stale';
   const result=scoreFestival(base.festivalJournal,id,variant,moves);
   if(result.code!=='recorded')return result.code;
   const gift=festivalFurnitureFor(id);
   const inventory=gift?{...base.inventory,[gift]:Math.max(1,base.inventory[gift]??0)}:base.inventory;
   const saved=commitCivicChange(base,{...base,inventory,festivalJournal:result.ledger,coins:Math.min(MAX_COINS,base.coins+(hosted?0:3))},
     old=>sameFestivalLedger(old.festivalJournal,base.festivalJournal));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?'recorded':saved;
 };
 const wearFestivalRibbon=(wear:FestivalRibbon|undefined)=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='festival'||base.bambooExpedition.active||!base.festivalJournal)return 'stale';
   const ledger=parseFestivalLedger({...base.festivalJournal,wear});
   if(!ledger||ledger.wear!==wear)return 'stale';
   if(sameFestivalLedger(base.festivalJournal,ledger))return 'done';
   return commitCivicChange(base,{...base,festivalJournal:ledger},old=>sameFestivalLedger(old.festivalJournal,base.festivalJournal));
 };
 const backFromCivicCounter=()=>{civicEntry.current=isWorkshopSubpanel(panel)?panel:null;setMessage('');setPanel('workshop');};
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
   return saved==='done'?prepared.code:saved;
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
   if(saved==='done'){
     if(a.kind==='harvest'){
       const fruit=base.orchard?.trees[a.site]?.fruit;
       if(fruit)showReward('harvest',item(fruit),prepared.state.inventory[fruit]-base.inventory[fruit],'orchard');
       else cue('harvest');
     }
     else if(a.kind==='water')cue('water');
     else if(a.kind==='plant')cue('sow');
     else if(sound)audioService.playSound('select');
   }
   return saved;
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
 const applyMealSale=(ticket:MealSaleTicket):MealSaleCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='market'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const sale=prepareMealSale(base,ticket);
   if(sale.state===base)return sale.code;
   // prepareMealSale already validates the live counter tile. The prior
   // autosave can still be at the kitchen where the meal was prepared.
   // Keep the persisted inventory, geometry, balances and identity checks.
   const saved=commitCivicChange(base,sale.state,s=>sameMealSale({...s,position:base.position},ticket));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?'sold':saved;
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
   const event=result.errand?.activity&&getResidentActivity(result.errand.activity).kind==='event';
   if(result.code==='accepted'||result.code==='delivered'){
     if(!persistActiveSlot(result.state,base)){
       setSaveFailure(true);
       setMessage(L('おつかいを保存できませんでした。島のタイトルに戻り、「つづきから」で開き直してください。','The errand was not saved. Return to the island title and choose Continue to reopen your saved island.','おつかいを ほぞんできなかったよ。しまの タイトルに もどって、「つづきから」で ひらきなおしてね。'));
       return;
     }
     update(result.state);setSaveFailure(false);
   }
   if(result.code==='accepted'){
     setMessage(event?L('イベントのお手伝いを引き受けました。','You offered to help with the event.','イベントの おてつだいを ひきうけたよ。'):L('おつかいを引き受けました。','Errand accepted.','おつかいを ひきうけたよ。'));
   }else if(result.code==='delivered'){
     setMessage(event?L('イベントのお手伝い完了。お礼を受け取りました！','Event help complete. You received your reward!','イベントの おてつだい おわり。おれいを もらったよ！'):L('おつかい完了。お礼を受け取りました！','Errand complete. You received your reward!','おつかい おわり。おれいを もらったよ！'));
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
 const fieldSample=(id:GeologyId)=>{
   const base=current.current;
   if(!base||phase!=='field'||panel||studyAt.current!==null||castRef.current||diveRef.current)return;
   const result=sampleGeology(base,id);
   if(!result.next){setMessage(result.code==='energy'?L('標本を採るにはエネルギーが1必要です。','Sampling needs one energy.','ひょうほんを とるには エネルギーが 1 いるよ。'):'');return;}
   const saved=commitCivicChange(base,result.next,s=>geologyMatches(s.geology,base.geology));
   if(saved!=='done'){setMessage(L('保存できなかったため、標本を採っていません。','Could not save. No sample was taken.','ほぞんできなかったので、ひょうほんは とっていないよ。'));return;}
   setMessage(GEOLOGY[id].names[lang]+' · '+L('博物館に寄贈できます。','You can donate it to the museum.','はくぶつかんに きぞうできるよ。'));
   showReward('stone',GEOLOGY[id].names[lang]);
 };
 const observeDeepSea=(a:DeepSeaObservation):DeepSeaCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='museum'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const r=recordDeepSeaObservation(base,a);
   if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>sameDeepSeaLog(s.deepSeaLog,base.deepSeaLog));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');
   return r.code;
 };
 const actInSky=(p:IslandPoint,phase:SkyPhase):SkyCode=>{
   const base=current.current;
   if(!base||panel!=='sky'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const r=recordSkyPhase(base,p,phase);if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>sameSkyLedger(s.skyLedger,base.skyLedger));if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');return r.code;
 };
 const actInLibrary=(p:IslandPoint,a:LibraryAction):LibraryCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='library'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const r=useIslandLibrary(base,p,a);if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>sameIslandLibrary(s.library,base.library));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');return r.code;
 };
 const reopenDeferredCampus=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current)return;
   const site=availableCampusInstallation(base);if(!site)return;
   const result=commitCivicChange(base,{...base,campusSite:site},saved=>saved.campusSite==='deferred');
   if(result==='done'){setMessage(L('空いている場所に学校と体育館ができました。東地区の入口を見に行こう。','The school and gym are open in a vacant area of the east district.','あいた ばしょに がっこうと たいいくかんが できたよ。'));if(sound)audioService.playSound('select');}
 };
 const reopenDeferredRetail=()=>{
   const base=current.current;if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current)return;
   const site=availableRetailInstallation(base);if(!site)return;
   const result=commitCivicChange(base,{...base,retailSite:site},s=>s.retailSite==='deferred');
   if(result==='done')setMessage(L('家具店と朝市ストアを設置しました。東地区の地図で入口を確認できます。','The new shops are open. Find their doors on the east district map.','かぐてんと ストアが できたよ。ひがしの ちずで みてみよう。'));
 };
 const actInRetail=(point:IslandPoint,ticket:RetailQuote):RetailCode=>{
   const base=current.current,expected=ticket.action.kind==='furniture'?'retailFurniture':'retailGrocery';
   if(!base||phase!=='field'||panel!==expected||studyAt.current!==null||castRef.current||diveRef.current)return 'invalid';
   const result=purchaseRetail(base,point,ticket);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameRetailQuote(retailQuote(s,ticket.action),ticket));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const actAtCamp=(p:IslandPoint,key:string,step:CampStep,v:string,answers:CampAnswers):CampResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='camp'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   return checkCampStep(base,p,key,step,v,answers);
 };
 const stampCamp=(p:IslandPoint,key:string,choices:CampAnswers):CampResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='camp'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=finishCamp(base,p,key,choices);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameCampJournal(s.campJournal,base.campJournal));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const applySalon=(p:IslandPoint,key:string,look:HairLook|undefined):SalonResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='salon'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=confirmSalon(base,p,key,look);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameSalonStyle(s.salonStyle,base.salonStyle));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const buyClothes=(p:IslandPoint,choice:ClothesChoice):ClothesResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='clothes'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=confirmClothes(base,p,choice);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameClothesWardrobe(s.clothesWardrobe,base.clothesWardrobe)&&s.coins===base.coins);
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const saveResort=(p:IslandPoint,key:string,view:ResortView,mood:ResortMood):ResortResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='resort'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=recordResort(base,p,key,view,mood);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameResortAlbum(s.resortAlbum,base.resortAlbum));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const actInHotel=(key:string,command:HotelCommand):HotelResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='resort'||studyAt.current!==null||castRef.current||diveRef.current||facilityNotesOpen)return 'unavailable';
   const result=applyIslandHotel(base,key,command);if(!result.next)return result.code;
   return commitCivicChange(base,result.next,s=>sameIslandHotel(s.hotel,base.hotel)&&hotelRound(s).day<=hotelRound(base).day);
 };
 const actInHotelCare=(key:string,command:HotelCareCommand,p?:IslandPoint):HotelCareResult|'save-failed'=>{
   const base=current.current;
   if(!base||phase!=='field'||studyAt.current!==null||castRef.current||diveRef.current||facilityNotesOpen||
      (command.kind==='welcome'?panel!=='visitor':panel!=='resort')||!base.hotel)return 'unavailable';
   const round=hotelRound(base);
   const nearby=command.kind==='complete'&&p&&hotelAtStand(p,(['bay','reef','lantern'] as const).indexOf(command.station))?command.station:undefined;
   const outcome=applyHotelCare(base.hotel.care,key,command,{
      day:round.day,open:round.open,bookings:round.ledger.stays.map(stay=>{
        const park=round.ledger.park,taste=round.ledger.tasting;
        const parkBonus=park?.day===round.day&&park.guest===stay.guest?park.lastBonus??Number(park.bonus>0):0;
        const tastingBonus=taste?.day===round.day&&taste.guest===stay.guest?taste.lastBonus:0;
        return {...stay,stars:Math.min(5,stay.stars+parkBonus+tastingBonus)};
      }),
      spokenWith:visitorChat?hotelWalkerGuest(visitorChat):undefined,
      staffDesk:panel==='resort'&&hotelAtFacility(base,'facility-resort'),
      nearStation:panel==='resort'&&hotelAtFacility(base,'facility-resort')?nearby:undefined,
   });
   if(!outcome.next)return outcome.code;
   const saved=commitCivicChange(base,{...base,hotel:{...round.ledger,care:outcome.next}},
      s=>sameIslandHotel(s.hotel,base.hotel)&&hotelRound(s).day<=round.day);
   return saved;
 };
 const serveHotelTasting=(p:IslandPoint,guest:HotelTastingGuest,key:string):HotelTastingResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='cafe'||parkEscort.current||studyAt.current!==null||facilityNotesOpen)return 'unavailable';
   const result=applyHotelTasting(base,p,guest,key,Date.now(),lodgeTravel(base)?.blocks);
   if(!result.next)return result.code;
   return commitCivicChange(base,result.next,s=>sameIslandHotel(s.hotel,base.hotel)&&getConditions(s).day<=getConditions(base).day);
 };
 const buySuper=(p:IslandPoint,ticket:SuperQuote):SuperResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='supermarket'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=purchaseSuper(base,p,ticket);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameSuperQuote(superQuote(s,ticket.cart),ticket)&&sameSuperReceipt(s.superReceipt,base.superReceipt));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const playFair=(p:IslandPoint,key:string,pattern:readonly FairToken[],station:0|1|2):FairResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='fair'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=checkFair(base,p,key,pattern,station);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameFairAlbum(s.fairAlbum,base.fairAlbum));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const checkAirport=(p:IslandPoint,key:string,route:number,cargo:readonly AirCargo[],station:0|1|2):AirResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='airport'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=checkAirRoute(base,p,key,route,cargo,station);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameAirPassport(s.airPassport,base.airPassport));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const recordTownIdea=(p:IslandPoint,key:string,idea:TownIdea|undefined):TownResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='townHall'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=saveTownIdea(base,p,key,idea);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameTownJournal(s.townJournal,base.townJournal));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const playTownOuting=(p:IslandPoint,key:string):OutingResult=>{
   const base=current.current;
   if(!base||phase!=='field'||(panel!=='windHall'&&panel!=='park')||studyAt.current!==null||facilityNotesOpen||castRef.current||diveRef.current)return 'unavailable';
   const result=advanceTownOuting(base,panel==='park'?'facility-park':'facility-wind-hall',p,key);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameTownJournal(s.townJournal,base.townJournal));
   if(saved==='done'&&sound&&panel==='park')audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const actAtSpring=(p:IslandPoint,key:string,step:SpringStep,v:string,answers:SpringAnswers):SpringResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='hotSpring'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   return checkSpringStep(base,p,key,step,v,answers);
 };
 const stampSpring=(p:IslandPoint,key:string,choices:SpringAnswers):SpringResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='hotSpring'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=finishSpring(base,p,key,choices);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameSpringJournal(s.springJournal,base.springJournal));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const purchaseSeeds=(p:IslandPoint,ticket:SeedQuote):SeedResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='seedShop'||studyAt.current!==null||castRef.current||diveRef.current)return 'invalid';
   const result=buyIslandSeeds(base,p,ticket);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameSeedQuote(seedQuote(s,ticket),ticket));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?result.code:saved;
 };
 const checkLab=(p:IslandPoint,station:LabStation,key:string,value:string|number):LabResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='weatherLab'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   return verifyLabReading(base,p,station,key,value);
 };
 const recordLab=(p:IslandPoint,key:string,answers:LabAnswers):LabResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='weatherLab'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const r=checkLabReport(base,p,key,answers);if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>sameWeatherLabLog(s.weatherLabLog,base.weatherLabLog)&&s.weatherLabSite===base.weatherLabSite);
   return saved==='done'?r.code:saved;
 };
 const installLab=()=>{
   const base=current.current;if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current)return;
   const site=availableWeatherLabInstallation(base);if(site===undefined)return;
   const saved=commitCivicChange(base,{...base,weatherLabSite:site},s=>s.weatherLabSite==='deferred'&&availableWeatherLabInstallation(s)===site);
   if(saved==='done')setMessage(L('空き区画に気象研究所を設置しました。','Weather lab built on a vacant lot.','あいた ばしょに けんきゅうじょが できたよ。'));
 };
 const actInCinema=(p:IslandPoint,id:Film,order:readonly number[]):CinemaResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='cinema'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const r=checkScreening(base,p,id,order);if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>sameCinemaLog(s.cinemaLog,base.cinemaLog)&&s.cinemaSite===base.cinemaSite);
   return saved==='done'?r.code:saved;
 };
 const installCinema=()=>{
   const base=current.current;if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current)return;
   const site=availableCinemaInstallation(base);if(site===undefined)return;
   const saved=commitCivicChange(base,{...base,cinemaSite:site},s=>s.cinemaSite==='deferred'&&availableCinemaInstallation(s)===site);
   if(saved==='done')setMessage(L('空き区画に映画館を設置しました。','Cinema built on a vacant lot.','あいた ばしょに えいがかんが できたよ。'));
 };
 const actInTailor=(p:IslandPoint,ticket:FittingTicket):FittingResult=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='tailor'||studyAt.current!==null||castRef.current||diveRef.current)return 'invalid';
   const r=fitIslandScarf(base,p,ticket);if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>sameFitting(fittingQuote(s,ticket.style),ticket));
   if(saved==='done'&&sound)audioService.playSound('select');
   return saved==='done'?r.code:saved;
 };
 const reopenDeferredTailor=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current)return;
   const site=availableTailorInstallation(base);if(site===undefined)return;
   const saved=commitCivicChange(base,{...base,tailorSite:site},s=>s.tailorSite==='deferred');
   if(saved==='done')setMessage(L('空き区画に仕立て屋を設置しました。','The tailor shop is open in a vacant lot.','あいた ばしょに したてやが できたよ。'));
 };
 const reopenDeferredWindHall=()=>{
   const base=current.current;if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current)return;
   const site=availableWindHallInstallation(base);if(!site)return;
   const result=commitCivicChange(base,{...base,windHallSite:site},s=>s.windHallSite==='deferred');
   if(result==='done')setMessage(L('風音ホールを設置しました。東地区の地図で入口を見てみよう。','Wind Chime Hall is open. Find its door on the east district map.','かぜおと ホールが できたよ。ひがしの ちずで みてみよう。'));
 };
 const actInWindHall=(point:IslandPoint,id:WindProgram,notes:readonly WindNote[]):WindHallCode=>{
   const base=current.current;if(!base||phase!=='field'||panel!=='windHall'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const r=finishWindProgram(base,point,id,notes);if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>sameWindHallLedger(s.windHall,base.windHall));
   return saved==='done'?r.code:saved;
 };
 const reopenDeferredPark=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current)return;
   const site=availableParkInstallation(base);if(!site)return;
   const result=commitCivicChange(base,{...base,parkSite:site},saved=>saved.parkSite==='deferred');
   if(result==='done'){setMessage(L('空き区画に公園ができました。','The park is open on a vacant site.','あいた ばしょに こうえんが できたよ。'));if(sound)audioService.playSound('select');}
 };
 const actOnCare=(a:CareAction):CareCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='records'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=applyIslandCare(base,a);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameIslandCare(s.islandCare,base.islandCare));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');
   return result.code;
 };
 const actInPark=(p:IslandPoint,a:ParkAction):ParkCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='park'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=applyParkAction(base,p,a);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameParkLedger(s.parkLedger,base.parkLedger));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');
   return result.code;
 };
 const actOnCampus=(p:IslandPoint,a:CampusAction):CampusCode=>{
   const base=current.current,expected=a.kind==='stamp'?'school':'gym';
   if(!base||phase!=='field'||panel!==expected||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=applyCampusAction(base,p,a);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameCampusLedger(s.campusLedger,base.campusLedger));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');
   return result.code;
 };
 const actInSpace=(p:IslandPoint,id:SpaceId,answer:number):SpaceCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='museum'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const r=recordSpace(base,p,id,answer);if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>sameSpaceLog(s.spaceLog,base.spaceLog));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');return r.code;
 };
 const actInHometown=(p:IslandPoint,a:HometownAction):HometownCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='museum'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const r=actOnHometown(base,p,a);if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>sameHometownLog(s.hometown,base.hometown)&&
    (a.kind!=='donate'||s.inventory.tomisatoWatermelon===base.inventory.tomisatoWatermelon));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');return r.code;
 };
 const actInDinosaurWing=(p:IslandPoint,a:DinoAction):DinoCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='museum'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const result=actOnDino(base,p,a);if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>sameDinoLedger(s.dinoLedger,base.dinoLedger));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');
   return result.code;
 };
 const actInMuseumArt=(p:IslandPoint,a:MuseumArtAction):MuseumArtCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='museum'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const r=actOnMuseumArt(base,p,a);if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>sameMuseumArt(s.museumArt,base.museumArt));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');return r.code;
 };
 const actInMuseumHistory=(p:IslandPoint,a:IslandHistoryAction):IslandHistoryCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='museum'||studyAt.current!==null||castRef.current||diveRef.current)return 'wrong-place';
   const r=actOnIslandHistory(base,p,a);
   if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>sameIslandHistory(s.islandHistory,base.islandHistory));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');
   return r.code;
 };
 const geologyDonate=(p:IslandPoint,id:GeologyId):GeologyCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='museum'||studyAt.current!==null||castRef.current||diveRef.current)return 'wrong-site';
   const r=donateGeology(base,p,id);
   if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>geologyMatches(s.geology,base.geology));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');
   return 'donated';
 };
 const applyPantryPurchase=(ticket:PantryPurchase):PantryCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='market'||studyAt.current!==null||castRef.current||diveRef.current)return 'need-shop';
   const result=buyPantrySupply(base,ticket);
   if(!result.next)return result.code;
   const saved=commitCivicChange(base,result.next,s=>pantryTicketMatches(s,ticket));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');return 'bought';
 };
 const serveLunchRoom=(p:IslandPoint,a:LunchTicket):LunchCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='lunch'||studyAt.current!==null||castRef.current||diveRef.current)return 'too-far';
   const r=serveIslandLunch(base,p,a);
   if(!r.next)return r.code;
   const saved=commitCivicChange(base,r.next,s=>lunchTicketMatches(s,a));
   if(saved!=='done')return saved;
   if(sound)audioService.playSound('select');
   return r.code;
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
 const acceptBuildLesson=(step:1|2|3|4)=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='resident'||bridgeBlocked(base)||!activeResident)return;
   const next=acceptConstructionTutorial(base,activeResident.id,step);
   if(!next){setMessage(L('住人の近くで、もう一度話しかけてください。','Talk to the resident again while standing nearby.','じゅうみんの そばで もういちど はなしかけてね。'));return;}
   const saved=commitCivicChange(base,next,stored=>sameConstructionTutorial(stored.constructionTutorial,base.constructionTutorial));
   setMessage(saved==='done'?L('依頼を引き受けました。案内所で場所を選ぼう。','Request accepted. Choose a plot at Resident Services.','おねがいを うけたよ。あんないじょで ばしょを えらぼう。'):
     L('依頼を記録できませんでした。島を開き直してもう一度試してください。','Could not save the request. Reopen the island and try again.','おねがいを きろく できなかったよ。しまを ひらきなおしてね。'));
 };
 const openConstruction=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||bridgeBlocked(base)||!canPlanFacilities(base))return;
   clearControls();resetPose();setMessage('');setPanel('construction');
 };
 const buildFacility=(choice:ConstructionChoice):ConstructionCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='construction'||bridgeBlocked(base))return 'unavailable';
   const result=prepareFacilityConstruction(base,choice);
   if(!('next'in result))return result.code;
   const saved=commitCivicChange(base,result.next,persisted=>sameFacilityConstruction(persisted.facilityConstruction,base.facilityConstruction)&&
     !(persisted.position.x===result.door.x&&persisted.position.z===result.door.z-1));
   if(saved!=='done')return saved;
   resetPose();if(sound)audioService.playSound('select');
   return result.code;
 };
 const openDistrict=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='workshop'||studyAt.current!==null||castRef.current||diveRef.current||!canOpenDistrict(base))return;
   clearControls();setMessage('');setPanel('district');
 };
 const moveDistrict=(choice:DistrictMoveChoice):DistrictCode=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='district'||studyAt.current!==null||castRef.current||diveRef.current)return 'unavailable';
   const preview=prepareDistrictMove(base,districtHistory.current,choice);
   if(!('next'in preview))return preview.code;
   const saved=commitCivicChange(base,preview.next,persisted=>sameDistrictLayout(persisted.districtLayout,base.districtLayout)&&
     !(persisted.position.x===preview.newDoor.x&&persisted.position.z===preview.newDoor.z-1));
   if(saved!=='done')return saved;
   districtHistory.current=preview.history;
   resetPose();if(sound)audioService.playSound('select');
   return preview.code;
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
   const base=current.current;if(phase!=='field'||!base||bridgeBlocked(base)||!islandConstructionToolUnlocked(base.constructionTutorial,'bridges'))return;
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
 const capturePathDesign=(base:IslandState)=>{
   let design:string|undefined;
   try{
    const saved=loadIslandDesign(window.localStorage,base);
    if(saved.code==='loaded'&&validPathInlay(saved.pixels))design=saved.pixels;
   }catch{/* Browser storage may be disabled. Ordinary paving is still available. */}
   setPathDesign(design);setUsePathDesign(false);
 };
 const openTerrainPlan=()=>{
   const base=current.current;
   if(phase!=='field'||panel!=='map'||!base||bridgeBlocked(base)||!islandConstructionToolUnlocked(base.constructionTutorial,'terrainPlan'))return;
   capturePathDesign(base);clearControls();resetPose();setMessage('');setPanel('terrainPlan');
 };
 const changeTerrainPlan=(work:readonly TerrainPlanOp[]|'undo'|'redo')=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='terrainPlan'||bridgeBlocked(base))return false;
   const history=terrainPlanHistory.current;
   const result=typeof work==='string'?replayTerrainPlan(base,history,work):stageTerrainPlan(base,history,work);
   if(result.state===base){setMessage(islandTerrainPlanMessage(result.code,lang));return false;}
   const saved=commitCivicChange(base,result.state,()=>true);
   if(saved!=='done'){
    setMessage(saved==='stale'?L('別のタブで島が更新されました。島を開き直してください。','Another tab updated the island. Reopen your island.','べつの タブで しまが かわったよ。しまを ひらきなおしてね。'):
     L('保存できませんでした。工事も材料も変わっていません。','Could not save. Terrain and materials are unchanged.','ほぞん できなかったよ。こうじも ざいりょうも そのままだよ。'));
    return false;
   }
   terrainPlanHistory.current=result.history;resetPose();
   setMessage(result.code==='undone'?L('工事一式を元に戻しました。','Undid the full plan.','こうじを まとめて もどしたよ。'):
     result.code==='redone'?L('工事一式をやり直しました。','Redid the full plan.','こうじを まとめて やりなおしたよ。'):
     L('工事一式を保存しました。','Saved the full plan.','こうじを まとめて ほぞんしたよ。'));
   return true;
 };
 const openPonds=()=>{
   const base=current.current;
   if(phase!=='field'||panel!=='map'||!base||bridgeBlocked(base)||!islandConstructionToolUnlocked(base.constructionTutorial,'ponds'))return;
   clearControls();resetPose();setPondSelection(undefined);setMessage('');setPanel('ponds');
 };
 const resetChannelDraft=()=>{setChannelSelection([]);setChannelFill(false);setFallDraft(undefined);};
 const openChannel=()=>{
   const base=current.current;
   if(phase!=='field'||panel!=='map'||!base||bridgeBlocked(base)||!islandConstructionToolUnlocked(base.constructionTutorial,'channel'))return;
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
   if(phase!=='field'||panel!=='map'||!base||bridgeBlocked(base)||!islandConstructionToolUnlocked(base.constructionTutorial,'highlands'))return;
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
 const changeHighlandHistory=(action:IslandHighlandAction|'undo'|'redo'|{kind:'batch';points:readonly IslandPoint[];mode:IslandHighlandAction['kind']})=>{
   const base=current.current;
   if(phase!=='field'||panel!=='highlands'||!base||bridgeBlocked(base))return false;
   const history=highlandHistory.current;
   const result=action==='undo'?undoIslandHighland(base,history):action==='redo'?
     redoIslandHighland(base,history):action.kind==='batch'?editIslandHighlands(base,history,action.points,action.mode):editIslandHighland(base,history,action);
   if(result.state===base){setMessage(highlandFailure(result.code,lang));return false;}
   if(!lodgeEditAllowed(base,history,result.state,result.history))return false;
   if(!persistActiveSlot(result.state,base)){
     setSaveFailure(true);setMessage(L('保存できず、高台は変更していません。','The save failed. Your highlands did not change.','ほぞん できなかったから、たかだいは そのままだよ。'));return false;
   }
   highlandHistory.current=result.history;
   update(result.state);resetPose();setHighlandDirection(null);setSaveFailure(false);
   setMessage(result.code==='undone'?L('高台づくりを1つ元に戻しました。','Undid one highland edit.','たかだいづくりを ひとつ もどしたよ。'):
     result.code==='redone'?L('高台づくりを1つやり直しました。','Redid one highland edit.','たかだいづくりを ひとつ やりなおしたよ。'):
     result.code==='raised'?L('土地を一段高くしました。','Terrain raised one level.','とちを いちだん たかく したよ。'):
     L('元の草地に戻しました。','The original grassland is restored.','もとの くさちに もどしたよ。'));
   return true;
 };
 const outdoorConflict=()=>L('屋外設備があるため、この場所は変更できません。','An outdoor fixture prevents this change.','そとの どうぐが あるから、ここは かえられないよ。');
 const openOutdoors=()=>{
   const base=current.current;
   if(phase!=='field'||panel!=='map'||!base||bridgeBlocked(base)||!islandConstructionToolUnlocked(base.constructionTutorial,'outdoor'))return;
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
   if(phase!=='field'||(panel!=='outdoor'&&!(light&&(panel===null||panel==='inventory'&&(base?.inventory.fieldLampKey??0)>0)))||!base||bridgeBlocked(base))return;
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
   return true;
 };
 const openPaths=()=>{
   const base=current.current;if(!base||studyAt.current!==null||diveRef.current||castRef.current||!islandConstructionToolUnlocked(base.constructionTutorial,'paths'))return;
   capturePathDesign(base);clearControls();resetPose();setMessage('');setPathTool('stone');setPathTarget({...base.position});setPanel('paths');
 };
 const notebookFieldWork=(work:FieldWork)=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!=='inventory'||studyAt.current!==null||castRef.current||diveRef.current||!fieldWorkOwned(base,work))return;
   if(work.kind==='garden'){
     const result=fieldGardenWork(base,work.plot,work.work);
     if(useFarm(()=>result)&&result.code==='harvested'){
       const crop=CROP_IDS.find(c=>result.state.inventory[c]>base.inventory[c]);
       if(crop)showReward('harvest',item(crop),result.state.inventory[crop]-base.inventory[crop],'field',false);
     }
   }else if(work.kind==='lamp')changeOutdoorHistory({kind:'toggle-light',point:work.point});
   else if(work.kind==='sell'){
     const result=acceptFieldSale(base,work.quote);
     if(result)useResult(result);
     else setMessage(L('持ち物やコインが変わりました。売却内容を確認し直してください。','Stock or coins changed. Review the sale again.','もちものや コインが かわったよ。もういちど うる ないようを みてね。'));
   }else if(work.kind==='meal'){
     const meal=fieldMealCheck(base,work.id);
     if(meal?.energy){setMealChoice(meal.id);setMessage('');}
   }else if(isPathStyle(work.style)&&islandConstructionToolUnlocked(base.constructionTutorial,'paths')){
     openPaths();setPathTool(work.style);
   }
 };
 const changePathHistory=(action:'edit'|'paste'|'undo'|'redo',points?:readonly IslandPoint[])=>{
   const base=current.current;if(!base||panel!=='paths'||!pathTarget||studyAt.current!==null)return false;
   const history=pathHistory.current;
   const style=pathTool==='remove'?null:pathTool;
   const design=style!==null&&usePathDesign?pathDesign:undefined;
   const operation=action==='paste'?pasteIslandPathStencil(base,history,pathStencil):action==='edit'?(points?editIslandPathBatch(base,history,points,style,design):editIslandPath(base,history,pathTarget,style,design)):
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
     if(!persistActiveSlot(operation.state,base)){setSaveFailure(true);setMessage(L('保存できなかったので、道も材料も変わっていません。','Could not save. Paths and materials are unchanged.','ほぞん できなかったよ。みちも ざいりょうも そのまま。'));return false;}
     pathHistory.current=operation.history;update(operation.state);setSaveFailure(false);
     const count=operation.count??1;
     setMessage(action==='paste'?L(`型紙どおりに${count}マスの道を敷きました。`,`Laid ${count} tiles from the stencil.`,`かたがみの とおりに ${count}マスの みちを おいたよ。`):count>1&&action==='edit'?(style===null?L(`${count}マスの道をはがしました。`,`Removed ${count} path tiles.`,`${count}マスの みちを はがしたよ。`):
       L(`${count}マスに道を敷きました。`,`Laid ${count} path tiles.`,`${count}マスに みちを つくったよ。`)):notices[operation.code as keyof typeof notices]);
     if(sound)audioService.playSound('select');
     return true;
   }else{
     const failure=operation.code==='design-limit'?L('使える柄は24種類までです。','Up to 24 different designs can be used.','がらは 24しゅるいまで つかえるよ。'):
       operation.code==='locked-style'?L('案内所の暮らし相談で使えるようになります。','Unlock this style at the guide hall consultation.','あんないじょの くらしそうだんで つかえるように なるよ。'):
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
   if(!base||studyAt.current!==null||diveRef.current||castRef.current)return false;
   const room=enterHome(base);if(!room)return false;
   clearControls();resetPose();setMessage('');setHomeSession(room);setPanel('home');
   if(sound)audioService.playSound('select');
   return true;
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
    'table-full':['食卓には合わせて3皿まで並べられます。','The table holds three servings in total.','あわせて 3さらまで ならべられるよ。'],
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
     if(isFestivalFurniture(result.furniture?.item)){
       const saved=commitCivicChange(base,result.state,persisted=>sameFestivalHome(persisted,base));
       if(saved!=='done'){setMessage(L('保存できなかったため変更していません。','Nothing changed because saving failed.','ほぞんできなかったので へんこうしていないよ。'));return;}
     }else if(result.furniture?.item===HOME_DINING_TABLE){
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
     showReward('pick',name);
   };
   if(navigator.locks)void navigator.locks.request('gakuro-island-seasonal:'+original.mode,action).catch(()=>{
     setSaveFailure(true);
     setMessage(L('保存できなかったため拾っていません。','Nothing was collected because the save failed.','ほぞん できなかったので、ひろっていないよ。'));
   });
   else action();
 };
 const openVisitorDialogue=(expected?:IslandVisitorId)=>{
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
   clearControls();visitorChatPoint.current={...point};visitorSeen.current=null;setMessage('');setVisitorChat(prospect);setPanel('visitor');
   return true;
 };
 const closeVisitorDialogue=()=>{
   clearControls();setVisitorChat(null);setPanel(null);
   requestAnimationFrame(()=>(talkButton.current??interactButton.current)?.focus());
 };
 const beginHotelPark=()=>{
   const base=current.current,guest=visitorChat?hotelWalkerGuest(visitorChat):undefined;
   if(!base||guest===undefined||panel!=='visitor'||!visitorChatPoint.current||parkEscort.current)return;
   const escort=planHotelParkEscort(base,guest,visitorChatPoint.current,lodgeTravel(base)?.blocks);
   if(!escort){setMessage(L('公園が開いていて安全に歩けるときに案内できるよ。','A park walk needs an open park and a walkable route.','こうえんが あいていて、あるける ときに あんない できるよ。'));return;}
   parkEscort.current=escort;setParkTour(escort);closeVisitorDialogue();
 };
 const completeHotelPark=(p:IslandPoint):HotelParkResult=>{
   const base=current.current,escort=parkEscort.current;
   if(!base||!escort||panel!=='park'||studyAt.current!==null||facilityNotesOpen)return 'unavailable';
   const result=finishHotelParkEscort(base,escort,p);if(!result.next)return result.code;
   return commitCivicChange(base,result.next,s=>sameIslandHotel(s.hotel,base.hotel)&&getConditions(s).day<=escort.day);
 };
 const useNearby=()=>{
   if(studyAt.current!==null)return;
   if(diveRef.current){diveAction();return;}
   if(castRef.current){reelFishing();return;}
   const base=current.current;if(!base)return;
   const fieldStation=islandFieldStations(islandFieldStationWorld(base)).find(p=>p.x===base.position.x&&p.z===base.position.z);
   if(fieldStation?.id==='board'){openLearningBoard();return;}
   if(fieldStation?.id==='mail'){openMailbox();return;}
   const door=manualDoors(base)[0];
   if(door&&enterNearbyDoor(door.key))return;
   if(enterFacility()||enterBuiltLodge()||openHarbor())return;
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
   if(sound&&!['gathered','already-gathered','full'].includes(result.code))audioService.playSound('select');
 };
 const commitVoyage=(base:IslandState,next:IslandState)=>{
   if(base===next||current.current!==base)return false;
   if(!persistActiveSlot(next,base)){setSaveFailure(true);return false;}
   setSaveFailure(false);update(next);return true;
 };
 const openHarbor=()=>{
   const base=current.current;
   if(!base||phase!=='field'||panel||castRef.current||diveRef.current||studyAt.current!==null||base.bambooExpedition.active)return false;
   const w=getIslandForState(base),dock=w.entities.find(e=>e.id==='dock');
   if(!dock||!canWalk(w,base.position)||residentDistance(dock,base.position)>1)return false;
   clearControls();setMessage('');setPanel('harbor');return true;
 };
 const openNeighborHome=(index:number)=>{
   const base=current.current;
   if(!base||panel||phase!=='field'||castRef.current||diveRef.current||studyAt.current!==null||base.bambooExpedition.active)return false;
   const w=getIslandTraversal(base),e=w.entities.find(e=>e.kind==='house'&&e.id===NEIGHBOR_HOMES[index]?.[0]);
   if(!e||base.position.x!==e.x||base.position.z!==e.z+1||!canWalk(w,base.position))return false;
   clearControls();resetPose();setMessage('');setNeighborHome(index);setPanel('neighborHome');
   return true;
 };
 type WalkInDoor=IslandDoorway&{panel:Panel;facility?:IslandFacilityId;neighbor?:number};
 const canUseFieldDoor=(base:IslandState)=>phase==='field'&&!panel&&studyAt.current===null&&
   !castRef.current&&!diveRef.current&&!base.bambooExpedition.active&&!base.voyages?.active;
 const fieldDoors=(base:IslandState,from:IslandPoint,reach:0|1)=>{
   const w=getIslandTraversal(base),travel=lodgeTravel(base);
   const doors:WalkInDoor[]=[{key:'home',point:homeEntrance(base),panel:'home'}];
   for(const e of w.entities){
     const point=e.id==='dock'?{x:e.x-1,z:e.z}:{x:e.x,z:e.z+1};
     if(Math.abs(point.x-from.x)+Math.abs(point.z-from.z)>reach)continue;
     if(e.id==='dock'){
       doors.push({key:e.id,point,panel:'harbor',direction:'east'});
     }else if(e.kind==='facility'){
       const facility=islandFacilityAt(w,point);
       if(facility)doors.push({key:e.id,point,panel:FACILITY_PANEL[facility],facility});
     }else if(e.kind==='house'){
       const neighbor=NEIGHBOR_HOMES.findIndex(h=>h[0]===e.id);
       if(neighbor>=0)doors.push({key:e.id,point,panel:'neighborHome',neighbor});
     }else if(e.id==='hall'||e.id==='shop'){
       doors.push({key:e.id,point,panel:e.id==='hall'?'workshop':'market'});
     }
   }
   if(travel?.view.code==='active')doors.push({key:'lodge',point:travel.view.plan.front,panel:'lodge'});
   const walkable=(p:IslandPoint)=>!travel?.blocks(p)&&!isIslandPondTile(base,p)&&!isIslandChannelTile(base,p)&&
      !isIslandOutdoorOccupied(base,p)&&!isIslandHighlandTile(base,p)&&canWalk(w,p);
   return {doors,walkable};
 };
 const enterFieldDoor=(base:IslandState,door:WalkInDoor)=>{
   // Keep the existing facility checks and exit position tied to the real doorway.
   const atDoor=sameMovementPoint(base.position,door.point)?base:{...base,position:{...door.point}};
   if(atDoor!==base)update(atDoor);
   let opened=true;
   if(door.neighbor!==undefined)opened=openNeighborHome(door.neighbor);
   else if(door.panel==='home')opened=openHome();
   else if(door.panel==='lodge')opened=enterBuiltLodge();
   else if(door.panel==='harbor')opened=openHarbor();
   else if(door.facility)opened=enterFacility(door.facility);
   else{
     clearControls();setMessage('');
     if(door.panel==='workshop')setConfirmHomeUpgrade(false);
     setPanel(door.panel);
   }
   if(opened)resetPose();
   else if(atDoor!==base)update(base);
   return opened;
 };
 const manualDoors=(base:IslandState)=>{
   if(!canUseFieldDoor(base))return [];
   const {doors,walkable}=fieldDoors(base,base.position,1);
   return nearbyIslandDoors(doors,base.position,walkable);
 };
 const enterNearbyDoor=(key:string)=>{
   const base=current.current;
   const door=base&&manualDoors(base).find(d=>d.key===key);
   return base&&door?enterFieldDoor(base,door):false;
 };
 stepIntoDoor.current=(base,from,to)=>{
   if(!canUseFieldDoor(base)||(to.z>=from.z&&to.x<=from.x))return false;
   const approach=movementCell(from),{doors,walkable}=fieldDoors(base,approach,0);
   const door=findIslandDoor(doors.filter(d=>sameMovementPoint(approach,d.point)),from,to);
   return Boolean(door&&walkable(door.point)&&enterFieldDoor(base,door));
 };
 const setOutVoyage=(destination:VoyageDestination)=>{
   const base=current.current;
   if(!base||phase!=='field'||panel!==(ROUTES[destination].by==='plane'?'airport':'harbor')||facilityNotesOpen||castRef.current||diveRef.current||studyAt.current!==null)return;
   const next=departVoyage(base,destination);if(next===base)return;
   if(commitVoyage(base,next)){clearControls();resetPose();setPanel(null);setMessage('');}
   else setMessage(L('保存できなかったため、まだ出発していません。','Save failed. You have not departed.','ほぞん できなかったよ。まだ しゅっぱつ していないよ。'));
 };
 const runOnVoyage=(action:VoyageAction)=>{
   const base=current.current,trip=base?.voyages?.active;if(!base||!trip)return;
   const result=actOnVoyage(base,trip,action);
   if(result.code==='full'){setMessage(L('この持ち物は満杯です。','Your bag is full for this item.','この もちものは いっぱいだよ。'));return;}
   if(result.state===base)return;
   if(!commitVoyage(base,result.state)){setMessage(L('保存できませんでした。場所と荷物はそのままです。','Save failed. Your position and cargo are unchanged.','ほぞん できなかったよ。ばしょと にもつは そのままだよ。'));return;}
   if(result.code==='picked')setMessage(L('旅の荷物に入れました。','Added to your trip cargo.','たびの にもつに いれたよ。'));
   else if(result.code==='observed')setMessage(L('旅の観察帳に記録しました。','Added to your voyage journal.','たびの かんさつちょうに きろくしたよ。'));
   else if(result.code==='returned'){
     const route=ROUTES[trip.destination];clearControls();resetPose();
     setMessage(L(`本島に戻りました。 ${route.label[0]} × ${result.count}`,`Back home. ${route.label[1]} × ${result.count}`,`しまに かえったよ。 ${route.label[2]} × ${result.count}`));
   }else setMessage('');
 };
 const sailToBamboo=()=>{
   const base=current.current;if(!base||castRef.current||diveRef.current||studyAt.current!==null||panel!=='harbor')return;
   const result=departBambooExpedition(base);
   if(result.code!=='departed'){
     setMessage(result.code==='already-sailed'?L('今日はもう離島へ行きました。また明日。','You have already sailed today. Try again tomorrow.','きょうは もう ふねに のったよ。また あした。'):
      L('いまは離島行きの船に乗れません。','The boat is not available right now.','いまは ふねに のれません。'));return;
   }
   if(commitVoyage(base,result.state)){clearControls();resetPose();setPanel(null);setMessage('');setBambooOverflow(0);}
   else setMessage(L('保存できなかったため、出航していません。','Save failed. You have not departed.','ほぞん できなかったから、まだ ふねに のって いないよ。'));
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
      showReward('harvest',L('竹','Bamboo','たけ'),1,'bamboo');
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
   terrainPlanHistory.current=createTerrainPlanHistory();setPondSelection(undefined);pondHistory.current=createIslandPondHistory();resetChannelDraft();channelHistory.current=createChannelHistory();
   pathHistory.current=createIslandPathHistory();setPathStencil([]);districtHistory.current=newDistrictHistory();lodgeMoveHistory.current=newLodgeMoveHistory();
   bridgeHistory.current=createIslandBridgeHistory();setBridgeSelection(null);
   clearControls();resetPose();setConfirmReset(false);setPanel(null);setMessage('');setNewNeighbors([]);update(tickIsland(next));
   setPhase('field');if(sound)void audioService.unlockAudio();
 };
 const newGame=(islandMode:Mode)=>{
   setMode(islandMode);setPanel(null);setTentSite(undefined);setConfirmReset(false);setPhase('setup');
 };
 const begin=()=>{
   const occupied=mode==='play'?sandbox:saved;
   if(occupied&&!confirmReset){setConfirmReset(true);return;}
   const planned=createIslandWithFacilityPlan({name:islandName.trim()||L('こもれび島','Sunbeam Isle','こもれびしま'),playerName:playerName.trim()||L('旅人','Traveler','たびびと'),seed:NEW_ISLAND_SEED,mode,avatar,homeSite:selectedTent,guidedConstruction:true});
   const generation=mode==='real'?newIslandCottageSaveGeneration():undefined;
   const next=generation?{...planned,cottageSaveGeneration:generation}:planned;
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
   if(phase==='field'&&!save()){
     if(!window.confirm(L('保存できませんでした。島を出ますか？','Could not save. Leave the island?','ほぞんできなかったよ。しまを でる？')))return;
     setSaved(loadSlot('real'));setSandbox(loadSlot('play'));
   }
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
 const islandBgm=useMemo(()=>createIslandBgmScopes((track,options,priority)=>audioService.acquireBgmScene(track,options,priority)),[]);
 const museumStudyMusic=panel==='museum'&&study!==0;
 const islandNightMusic=islandBgmNight(conditions?.hour??12);
 const islandFacilityMusic=panel!==null&&(INTERIOR_PANELS.has(panel)||isWorkshopSubpanel(panel)||panel==='creativeStudio');
 useEffect(()=>{islandBgm.update(sound,panel,museumStudyMusic,{phase,night:islandNightMusic,facility:islandFacilityMusic});},
   [islandBgm,sound,panel,museumStudyMusic,phase,islandNightMusic,islandFacilityMusic]);
 useEffect(()=>()=>islandBgm.dispose(),[islandBgm]);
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
     if(base&&!base.bambooExpedition.active&&!base.voyages?.active&&!panel&&studyAt.current===null&&!document.hidden&&!castRef.current&&(!swimming||swimming.submergedAt===null)&&(input.x||input.z)){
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
       if(!swimming&&stepIntoDoor.current(base,point,next)){frame=requestAnimationFrame(integrate);return;}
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
   const saveField=()=>{
     const base=current.current;if(!base)return;
     // While a construction draft is open, background writes must respect
     // the same newer-save check as Apply, Undo and Redo.
     if(panel==='terrainPlan'){
       let stale=true;
       const saved=persistActiveSlot(base,undefined,undefined,false,latest=>{
         const day=Math.max(getConditions(base).day,getConditions(latest).day);
         stale=civicSignature(base,day)!==civicSignature(latest,day);
         return !stale;
       });
       if(!saved){if(stale)civicConflict.current=base;setSaveFailure(true);}
     }else if(!persistActiveSlot(base))setSaveFailure(true);
   };
   const autosave=window.setInterval(()=>{if(!document.hidden)saveField();},3500);
   const clear=clearControls;
   const flush=()=>{clear();saveField();};
   window.addEventListener('pagehide',flush);window.addEventListener('blur',clear);
   document.addEventListener('visibilitychange',flush);
   return()=>{clearInterval(second);cancelAnimationFrame(frame);clearInterval(autosave);
     if(panel==='terrainPlan')saveField();
     window.removeEventListener('pagehide',flush);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',flush);
   };
 },[phase,panel,update,changeDive,clearControls,lodgeTravel]);
 // The field notebook is separate from walkable rooms and their own nested dialogs.
 const fieldNotebook=phase==='field'&&(panel==='inventory'||panel==='map'||panel==='residents'||panel==='fish'||
   panel==='insects'||panel==='sea'||panel==='fossils'||panel==='appraisal'||panel==='records'||panel==='festival'||panel==='settings');
 const residentModal=phase==='field'&&panel==='resident';
 const fieldModalOpen=fieldNotebook||residentModal;
 const fieldModal=useRef<HTMLElement>(null),fieldModalClose=useRef<HTMLButtonElement>(null);
 const residentTalkButton=useRef<HTMLButtonElement>(null),residentFocusId=useRef<string|null>(null);
 const fieldNotebookButton=useRef<HTMLButtonElement>(null),fieldFocusBefore=useRef<HTMLElement|null>(null);
 const fieldModalSession=useRef(false);
 useLayoutEffect(()=>{
   if(fieldModalOpen){
     fieldModalSession.current=true;
     if(!study&&!missionPicker&&!fieldModal.current?.contains(document.activeElement)&&!document.querySelector('dialog[open]')){
       (fieldModalClose.current??fieldModal.current)?.focus({preventScroll:true});
     }
   }else if(!panel&&fieldModalSession.current){
     fieldModalSession.current=false;
     const opener=fieldFocusBefore.current,expectedResident=residentFocusId.current;
     fieldFocusBefore.current=null;residentFocusId.current=null;
     if(phase==='field'){
       const valid=opener?.isConnected&&(!expectedResident||opener.dataset.islandTalk===expectedResident)&&!opener.closest('[inert]')&&!opener.matches(':disabled')&&opener.getClientRects().length;
       (valid?opener:fieldNotebookButton.current)?.focus({preventScroll:true});
     }
   }
 },[fieldModalOpen,panel,phase,study,missionPicker]);
 // Confirming a gift or errand can remove or disable the focused action.
 // Keep focus in the resident dialog while its localized status announces the result.
 useLayoutEffect(()=>{
   if(!residentModal||study||missionPicker||document.querySelector('dialog[open]'))return;
   const active=document.activeElement;
   if(!fieldModal.current?.contains(active)||active?.matches(':disabled')){
     (fieldModalClose.current??fieldModal.current)?.focus({preventScroll:true});
   }
 },[residentModal,message,state,study,missionPicker]);
 const fieldModalKey=(e:KeyboardEvent)=>{
   if(e.defaultPrevented||document.querySelector('dialog[open]'))return;
   if(e.key==='Escape'){
     e.preventDefault();
     if(!e.repeat){clearControls();setMessage('');setPanel(null);}
     return;
   }
   const sheet=fieldModal.current;
   if(e.key!=='Tab'||!sheet)return;
   const stops=[...sheet.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,summary,[contenteditable="true"],[tabindex]')]
     .filter(el=>el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[inert],[aria-hidden="true"]')&&el.getClientRects().length>0&&getComputedStyle(el).visibility==='visible');
   const focus=document.activeElement,first=stops[0],last=stops.at(-1);
   if(!first||!stops.some(el=>el===focus)||focus===(e.shiftKey?first:last)){
     e.preventDefault();((e.shiftKey?last:first)??sheet).focus();
   }
 };
 const keyboard=useRef<(e:KeyboardEvent)=>void>(()=>{});
 keyboard.current=(e:KeyboardEvent)=>{
     if(current.current?.bambooExpedition.active||current.current?.voyages?.active||panel==='design'||panel==='creativeStudio')return;
     if(missionPicker)return;
     if(studyAt.current!==null){if(e.key==='Escape'){e.preventDefault();finishStudy();}return;}
     if(fieldModalOpen){fieldModalKey(e);return;}
     if(facilityNotesOpen){if(e.key==='Escape'){e.preventDefault();setNotebookPanel(null);}return;}
     if(physicalInterior&&e.key==='Escape'){e.preventDefault();closeFacility();return;}
     if((isWorkshopSubpanel(panel))&&e.key==='Escape'){e.preventDefault();backFromCivicCounter();return;}
     if(panel==='learningBoard'&&e.key==='Escape'){e.preventDefault();closeLearningBoard();return;}
     if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea'))return;
     if(e.key==='Escape'){if(diveRef.current){e.preventDefault();leaveSea();}else if(castRef.current){e.preventDefault();changeCast(null);}else if(panel){e.preventDefault();if(panel==='home')closeHome();else if(panel==='lodge')exitBuiltLodge();else if(panel==='visitor')closeVisitorDialogue();else setPanel(null);}else if(phase==='field'||phase==='setup'){e.preventDefault();leave();}return;}
     if(phase!=='field'||panel||e.altKey||e.ctrlKey||e.metaKey)return;
     const direction=keys[e.code];
     if(e.isTrusted&&!e.repeat&&(direction||['KeyQ','KeyR','KeyG','KeyF','KeyE','KeyI'].includes(e.code)))playResidentDay();
     if(direction){e.preventDefault();if(e.code.startsWith('Key')){if(!e.repeat)pressed.current.add(e.code);}else walk(...direction);return;}
     if(e.code==='KeyQ'&&!e.repeat){e.preventDefault();if(diveRef.current)leaveSea();else enterSea();}
     if(e.code==='KeyR'&&!e.repeat){e.preventDefault();scoopInsect();}
     if(e.code==='KeyG'&&!e.repeat){e.preventDefault();digAt();}
     if(e.code==='KeyF'&&!e.repeat){e.preventDefault();startFishing();}
     if(e.code==='KeyE'&&!e.repeat){e.preventDefault();useNearby();}
     if(e.code==='KeyI'&&!e.repeat){e.preventDefault();clearControls();setPanel('inventory');}
 };
 useEffect(()=>{
   const down=(event:KeyboardEvent)=>keyboard.current(event);
   const up=(e:KeyboardEvent)=>{pressed.current.delete(e.code);};
   window.addEventListener('keydown',down);window.addEventListener('keyup',up);
   return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);};
 },[]);
 useGameplayGamepad('gakuro-island',pad=>{
   if(phase!=='field'||current.current?.bambooExpedition.active||current.current?.voyages?.active||panel||studyAt.current!==null||!pad.active){padVector.current={x:0,z:0};return;}
   padVector.current=stickMoveVector(pad.x,pad.y,.23);
   const sampled=performance.now();
   if(pad.pressed.some(Boolean)||((padVector.current.x||padVector.current.z)&&sampled-residentPadCheck.current>=1000)){
     residentPadCheck.current=sampled;playResidentDay();
   }
   if(pad.pressed[PAD.RB]){if(diveRef.current)leaveSea();else enterSea();}
   if(pad.pressed[PAD.LB])scoopInsect();
   if(pad.pressed[PAD.X])startFishing();
   if(pad.pressed[PAD.A])useNearby();if(pad.pressed[PAD.Y])setPanel('inventory');
 });
 const panelTitle=(p:Panel)=>({villaYuzuha:VACATION_VILLAS['facility-villa-yuzuha'].name[lang],villaMameta:VACATION_VILLAS['facility-villa-mameta'].name[lang],villaShion:VACATION_VILLAS['facility-villa-shion'].name[lang],creativeStudio:L('自由開拓アトリエ','Island workshop','じゆう かいたく アトリエ'),festival:L('島の行事カレンダー','Island event calendar','しまの ぎょうじ カレンダー'),clinic:CLINIC_NAME[lang],neighborHome:NEIGHBOR_HOMES[neighborHome][lang===1?2:lang===2?3:1],construction:L('島の施設計画','Island facility plans','しまの しせつけいかく'),terrainPlan:L('島のまとめ工事','Island construction plan','しまの まとめこうじ'),harbor:HARBOR_NAME[lang],salon:SALON_NAME[lang],clothes:CLOTHES_NAME[lang],resort:RESORT_NAME[lang],supermarket:SUPER_NAME[lang],fair:FAIR_NAME[lang],airport:AIR_NAME[lang],townHall:TOWN_NAME[lang],hotSpring:SPRING_NAME[lang],camp:CAMP_NAME[lang],seedShop:SEED_SHOP_NAME[lang],weatherLab:LAB_NAME[lang],cinema:CINEMA_NAME[lang],tailor:TAILOR_NAME[lang],retailFurniture:RETAIL_NAMES['facility-furniture'][lang],retailGrocery:RETAIL_NAMES['facility-grocery'][lang],windHall:WIND_HALL_NAMES[lang],park:PARK_NAMES[lang],school:CAMPUS_NAMES['facility-school'][lang],gym:CAMPUS_NAMES['facility-gym'][lang],district:L('東地区の建物を移す','Relocate east district buildings','ひがしの たてものを うつす'),sky:L('月あかり天文台','Moonlight Observatory','つきあかり てんもんだい'),library:L('潮風図書館','Sea Breeze Library','しおかぜ としょかん'),learningBoard:L('島のまなび掲示板','Island learning board','しまの まなび けいじばん'),design:L('マイデザイン','My Design','まいでざいん'),villa:L('別荘づくり','Villa design','べっそうづくり'),settings:L('設定','Settings','せってい'),records:L('島の記録','Island records','しまの きろく'),inventory:L('持ち物','Inventory','もちもの'),map:L('島の地図','Island map','しまの ちず'),lodge:L('島の宿','Island lodge','しまの やど'),visitor:L('旅人と話す','Talk to the visitor','たびびとと はなす'),residents:L('住民の名簿','Residents','じゅうみんの めいぼ'),resident:L('住民と話す','Talk to a resident','じゅうみんと はなす'),mail:L('郵便ポスト','Mailbox','ゆうびんポスト'),paths:L('道づくり','Build paths','みちづくり'),bridges:L('橋づくり','Build bridges','はしづくり'),ponds:L('池づくり','Make ponds','いけづくり'),channel:L('水路づくり','Dig a channel','すいろづくり'),outdoor:L('屋外設備','Outdoor fixtures','そとの どうぐ'),highlands:L('崖・高台づくり','Build highlands','がけ・たかだいづくり'),home:houseBuilt?L('マイハウス','My cottage','マイハウス'):L('マイテント','My tent','マイテント'),workshop:L('工作台','Workshop','こうさくだい'),market:L('島の商店','Island market','しまの おみせ'),fish:L('魚図鑑','Fish guide','さかな ずかん'),insects:L('虫図鑑','Bug guide','むし ずかん'),sea:L('海の幸図鑑','Sea life guide','うみの さち ずかん'),fossils:L('化石図鑑','Fossil guide','かせき ずかん'),appraisal:L('化石の鑑定','Identify fossils','かせきの なまえを しらべる'),museum:L('島の博物館','Island museum','しまの はくぶつかん'),farm:L('島の畑','Island garden','しまの はたけ'),kitchen:L('料理台','Cooking station','りょうりだい'),greenhouse:L('温室','Greenhouse','おんしつ'),bank:L('島の銀行','Island bank','しまの ぎんこう'),post:L('島の郵便局','Island post office','しまの ゆうびんきょく'),cafe:L('こもれび喫茶','Sunbeam Café','こもれび きっさ'),orchard:L('こもれび果樹園','Sunbeam Orchard','こもれび かじゅえん'),flowerGarden:L('花の交配ガーデン','Flower breeding garden','はなの こうはい ガーデン'),lodgeMove:L('島の宿の移設','Relocate the island lodge','しまの やどの いせつ'),consultation:L('島の暮らし相談','Island life consultation','しまの くらしそうだん'),bakery:L('朝やけパン工房','Sunrise Bakehouse','あさやけ パンこうぼう'),lunch:L('島の給食室','Island lunch room','しまの きゅうしょくしつ')})[p];
 const known=state??saved??sandbox;
 const customFlagPixels=postedFlag?.key===flagKey?postedFlag.pixels??undefined:undefined;
 const careFlag=state?.islandCare?.display;
 const shownCareFlag=postedFlag?.key===flagKey&&!customFlagPixels?careFlag:undefined;

 const spot=state&&!dive&&fishingSpot(state);
 const surveySpot=state&&!dive&&!cast&&surveyFishingSpot(state);
 const platformSpot=state&&!dive&&!cast&&platformFishingSpot(state);
 const waterlineSpot=state&&!dive&&!cast&&waterlineFishingSpot(state);
 const canEnterSea=Boolean(state&&!dive&&!cast&&beginDive(state));
 const scenePosition=dive?.position??state?.position;
 const renderPosition=pose&&scenePosition&&sameMovementPoint(movementCell(pose),scenePosition)?pose:scenePosition;
 const bubbles=state&&dive?seaSpots(state,dive).filter(spot=>spot.available):[];
 const besideHall=state&&world.entities.some(e=>e.id==='hall'&&Math.abs(e.x-state.position.x)+Math.abs(e.z-state.position.z)<=1);
 const besideLearningBoard=state&&canUseIslandFieldStation(world,'board',state.position);
 const openLearningBoard=()=>{
   const active=current.current;
   if(phase!=='field'||!active||panel||castRef.current||diveRef.current||studyAt.current!==null||active.bambooExpedition.active||active.voyages?.active)return;
   if(!canUseIslandFieldStation(islandFieldStationWorld(active),'board',active.position))return;
   clearControls();setMessage('');setPanel('learningBoard');
 };
 const liveFestival=state&&!dive?festivalVisitor(state,lang):undefined;
 const localFestival=state&&!panel&&!cast&&!dive&&!study?nearbyFestivalVisitor(state,lang):undefined;
 const festivalWear=state?.festivalJournal?.wear;
 const fieldState=state&&(renderPosition||festivalWear)?{...state,position:renderPosition??state.position,
   ...(festivalWear?{wardrobe:{version:1 as const,revision:state.wardrobe?.revision??1,owned:state.wardrobe?.owned??[],wear:('festival-'+festivalWear) as `festival-${FestivalRibbon}`}}:{})}:state;
 const openFestivalVisitor=()=>{
   const base=current.current;
   if(!base||panel||castRef.current||diveRef.current||studyAt.current!==null)return;
   const local=nearbyFestivalVisitor(base,lang);if(!local)return;
   clearControls();setMessage('');setFestivalStart(local.event);setFestivalVenue(undefined);setPanel('festival');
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
 const entryDoors=state&&!cast&&!dive&&!study?manualDoors(state):[];
 const hasHarborDoor=entryDoors.some(d=>d.panel==='harbor');
 const facilityStudio=panel&&state?finishedStudioAtFacility(state,panel):undefined;
 const touringStudio=!!facilityStudio&&studioTour===facilityStudio;
 const mappedVilla=panel&&Object.hasOwn(villaByPanel,panel)?villaByPanel[panel as keyof typeof villaByPanel]:undefined;
 const physicalInterior=!!mappedVilla||panel==='clinic'||panel==='neighborHome'||panel==='harbor'||panel==='salon'||panel==='clothes'||panel==='resort'||panel==='supermarket'||panel==='fair'||panel==='airport'||panel==='townHall'||panel==='hotSpring'||panel==='camp'||panel==='seedShop'||panel==='weatherLab'||panel==='cinema'||panel==='tailor'||panel==='retailFurniture'||panel==='retailGrocery'||panel==='windHall'||panel==='park'||panel==='school'||panel==='gym'||panel==='sky'||panel==='library'||panel==='museum'||panel==='greenhouse'||panel==='bakery'||panel==='lunch'||panel==='bank'||panel==='post'||panel==='cafe';
 const inGuideHall=panel==='workshop';
 const leaveVacationVilla=()=>{
   const base=current.current;
   if(base)setSaveFailure(!persistActiveSlot(base,base));
   closeFacility();
 };
 const leaveThroughDoor=panel==='home'?closeHome:panel==='lodge'?exitBuiltLodge:
   panel==='kitchen'?backFromCivicCounter:mappedVilla?leaveVacationVilla:physicalInterior?closeFacility:
   panel==='workshop'||panel==='market'?()=>{clearControls();resetPose();setMessage('');setPanel(null);}:null;
 const fullInterior=Boolean(panel&&INTERIOR_PANELS.has(panel));
 const nearbyFarm=state&&!cast&&!dive?plots.find(p=>Math.abs(p.x-state.position.x)+Math.abs(p.z-state.position.z)<=1):undefined;
 const nearbyDig=state&&!cast&&!dive?digSites.find(s=>Math.abs(s.x-state.position.x)+Math.abs(s.z-state.position.z)<=1):undefined;
 const unknownCount=state?.inventory[UNASSESSED_FOSSIL]??0;
 const stillKnown=(shownFossil&&state?.fossilLog[shownFossil])?shownFossil:null;
 const guideModel=stillKnown??FOSSIL_IDS.find(id=>Boolean(state?.fossilLog[id]));
 const pendingGeology=state&&!cast&&!dive&&!panel?geologyFieldChoices(state)[0]:undefined;
 const insect=state&&!cast&&!dive?nearbyInsect(state,2):null;
 visitorActionBlocked.current=!state||!visitorKey||visitorPresentation.current.paused||Boolean(
   nearbySeasonal||nearbyDig||insect&&insect.distance<=1||nearbyResident||canEnterHome||canOpenMail||besideLearningBoard||nearSailingDock||
   world.entities.some(entity=>residentDistance(entity,state.position)<=1)||
   lodgeView&&isLodgeConstructionEntrance(lodgeView,state.position));
 const fishingText=biting?L('今だ！','Now!','いまだ！'):L('ウキを見て待とう…','Watch the float…','ウキを みて まとう…');
 return <section className="gakuro-island" data-gakuro-island onPointerDownCapture={e=>{if(e.isTrusted&&e.button===0)playResidentDay();}} onClickCapture={e=>{if(e.isTrusted&&e.detail===0)playResidentDay();}} data-island-phase={phase} data-island-position={scenePosition?scenePosition.x+','+scenePosition.z:undefined} data-island-pose={renderPosition?renderPosition.x.toFixed(4)+','+renderPosition.z.toFixed(4):undefined} data-island-energy={state?.energy} data-island-played-days={state?.residentProgression?.playedDays} data-island-surface-rise={state&&renderPosition&&!dive?islandSurfaceElevation(state,renderPosition).toFixed(3):undefined} data-island-dive={dive?(dive.submergedAt===null?'surface':'underwater'):undefined} data-gamepad-live={phase==='field'&&panel!=='museum'?'gakuro-island':undefined}>
   {phase==='field'&&!panel&&parkTour&&!parkTour.inside&&<div className="island-hotel-escort" data-hotel-park-escort
    data-hotel-escort-next={(()=>{const e=parkTour.route[Math.min(parkTour.route.length-1,parkTour.lead+1)];return e.x+','+e.z;})()}
    data-hotel-escort-stage={parkTour.lead+1===parkTour.route.length?'meet':'walk'}>
     <span>{(()=>{
       const e=parkEscort.current,at=renderPosition??state?.position;
       const target=e?.route[Math.min(e.route.length-1,e.lead+1)];
       if(e?.blocked)return L('道が変わりました。案内をやめてやり直そう。','The route changed. Cancel and start again.','みちが かわったよ。やりなおそう。');
       if(!target||!at)return '';
       const dx=target.x-Math.round(at.x),dz=target.z-Math.round(at.z);
       const direction=Math.abs(dx)>Math.abs(dz)?dx>0?'→':'←':dz>0?'↓':dz<0?'↑':'●';
       return L('公園へ案内','Walk to the park','こうえんへ あんない')+' '+direction+' · '+(e!.lead+1)+'/'+e!.route.length;
     })()}</span>
     <button type="button" onClick={()=>{parkEscort.current=null;setParkTour(null);}}>{L('中止','Cancel','やめる')}</button>
   </div>}
   {phase!=='field'&&<><img className="island-hero" alt="" src={assetUrl(ART)}/><div className="island-hero-shade"/></>}
   {phase==='title'&&<main className="island-title">
    <button className="island-back" onClick={onBack}><ArrowLeft size={17}/>{L('ミニゲームへ戻る','Back to mini-games','ミニゲームへ もどる')}</button>
    <div className="island-title-copy"><p className="island-eyebrow">LEARNING ROGUE · ISLAND LIFE</p><h1 aria-label={title}>{lang===1?title:<><span>{L('ひろがれ','Grow','ひろがれ')}</span><span>{lang===2?'がくロアイランド':'学ロアイランド'}</span></>}</h1><p>{L('まなびが育つ、ぼくだけの島。','A little island to learn and grow.','まなびが そだつ、ぼくだけの しま。')}</p></div>
    <nav aria-label={title} className="island-title-menu">
      {saved&&<button className="island-primary" onClick={()=>resume(saved)}><Leaf size={18}/>{L('つづきから','Continue','つづきから')} <small>{saved.name}</small></button>}
      <button className={saved?'':'island-primary'} onClick={()=>newGame('real')}><TentTree size={18}/>{L('はじめから','Start a new island','はじめから')}</button>
      <button onClick={()=>sandbox?resume(sandbox):newGame('play')}><Compass size={18}/>{L('練習の島','Practice island','れんしゅうの しま')}</button>
      <button type="button" data-island-creative-open onClick={e=>{creativeEntry.current={from:null,button:e.currentTarget};setPanel('creativeStudio');}}><Shovel size={18}/>{panelTitle('creativeStudio')}</button>
      <button onClick={()=>setPanel('records')}><BookOpen size={18}/>{panelTitle('records')}</button>
      <button onClick={()=>setPanel('settings')}><Settings2 size={18}/>{panelTitle('settings')}</button>
      {IslandHostHousingEntry&&!assignment&&<><button type="button" data-island-housing-start="host" disabled={!saved} onClick={()=>setHousingMode('host')}>{L('オンライン部屋を作る','Create online room','オンライン へやを つくる')}</button>
      <button type="button" data-island-housing-start="join" onClick={()=>setHousingMode('join')}>{L('招待から参加','Join by invitation','しょうたいから さんか')}</button></>}
    </nav>
    {IslandHostHousingEntry&&housingMode&&!assignment&&<React.Suspense fallback={null}><IslandHostHousingEntry key={housingMode} lang={lang} mode={housingMode} prepareHost={openHousingSave} readHost={readHousingSave} onClose={()=>setHousingMode(null)}/></React.Suspense>}
   </main>}
   {phase==='setup' &&<main className="island-setup">
    <div className="island-setup-card">
     <button className="island-back" onClick={leave}><ArrowLeft size={17}/>{L('タイトルへ','Back to title','タイトルへ')}</button>
     <h1>{L('島の暮らしをはじめよう','Start your island life','しまの くらしを はじめよう')}</h1>
     <IslandTentSitePicker world={tentPreview} sites={tentSites} value={selectedTent} lang={lang} onChange={site=>{setTentSite(site);setConfirmReset(false);}}/>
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
     reward={reward?.place==='bamboo'?reward:undefined} onMove={moveOnBamboo} onGather={collectBamboo} onReturn={returnFromBamboo} onAbandon={()=>returnFromBamboo(true,true)==='done'} onSaveAndLeave={leave}/>}
   {phase==='field'&&islandVoyage&&state&&<IslandVoyage lang={lang} trip={islandVoyage} avatar={state.avatar} hour={getConditions(state).hour} lowQuality={lowQuality} notice={message} onAction={runOnVoyage} onLeave={()=>{if(save())leave();else setMessage(L('保存できませんでした。旅行を続けられます。','Save failed. Your voyage is still active.','ほぞん できなかったよ。たびを つづけられるよ。'));}}/>}
   {phase==='field'&&!bambooTrip&&!islandVoyage&&state&&conditions&&<div style={{display:'contents'}} inert={fieldModalOpen}
     onFocusCapture={e=>{if(!fieldModalSession.current&&e.target instanceof HTMLElement)fieldFocusBefore.current=e.target;}}>
      <IslandScene reward={!panel&&!study&&reward?.place==='field'?reward:undefined} world={world} fieldStations={dive?undefined:islandFieldStations(world)} islandFlagPixels={displayIslandFlag(customFlagPixels,shownCareFlag)} builtLodgeOrigin={builtLodgeOrigin} getVisitorPoses={visitorKey&&!visitorPresentation.current.paused?getVisitorPoses:undefined} onVisitorPresented={visitorPresented} seasonalPickups={seasonalPickups} highlandRamp={state.highlandRamp} highlands={state.raisedTerrain} ponds={state.customPonds} channel={state.customChannel} waterfall={waterfall} outdoorFixtures={state.outdoorFixtures} state={fieldState??state} residents={liveFestival?[...residents,liveFestival.actor]:residents} conditions={conditions} lowQuality={lowQuality} label={L('島の風景','Island scenery','しまの ふうけい')}
        continuousMovement={Boolean(pose)} bridgeAxes={bridgeAxes} fossilSites={digSites} farmPlots={farmVisual} laidPaths={pathLayout} pathCursor={pathCursor} homeSite={homeAnchor?{...homeAnchor,level:houseBuilt?1:0}:undefined} conversationResident={residentModal&&!study?activeResident?.id:undefined} quietBackdrop={fullInterior||Boolean(study)||panel==='mail'||panel==='map'||panel==='terrainPlan'||panel==='inventory'||panel==='records'} paused={!!mappedVilla||inGuideHall||panel==='festival'||panel==='market'||panel==='lodge'||panel==='harbor'||panel==='salon'||panel==='clothes'||panel==='resort'||panel==='supermarket'||panel==='fair'||panel==='airport'||panel==='townHall'||panel==='hotSpring'||panel==='camp'||panel==='seedShop'||panel==='weatherLab'||panel==='cinema'||panel==='tailor'||panel==='retailFurniture'||panel==='retailGrocery'||panel==='windHall'||panel==='park'||panel==='school'||panel==='gym'||panel==='district'||panel==='sky'||panel==='library'||panel==='museum'||panel==='home'||panel==='villa'||panel==='design'||panel==='creativeStudio'||panel==='greenhouse'||panel==='cafe'||panel==='orchard'||panel==='flowerGarden'||panel==='lodgeMove'||panel==='consultation'||panel==='bakery'||panel==='lunch'}
        oceanDive={dive?{submerged:dive.submergedAt!==null,spots:bubbles}:undefined}
        nearbyBug={insect?{...insect,color:INSECTS[insect.insect].color,winged:INSECTS[insect.insect].winged}:undefined}
        fishingFloat={cast?{...cast.spot,biting}:undefined}
        onTileSelect={(x,z)=>{
          if(panel||studyAt.current!==null||!scenePosition)return;
          const reach=Math.abs(x-scenePosition.x)+Math.abs(z-scenePosition.z);
          if(!cast&&!dive&&reach<=1){
            const target=islandFieldStations(world).find(p=>p.x===x&&p.z===z);
            if(target?.id==='board'){openLearningBoard();return;}
            if(target?.id==='mail'){openMailbox();return;}
          }
          if(reach===1)walk(x-scenePosition.x,z-scenePosition.z);
        }}/>
      <header className="island-hud" inert={Boolean(study)||panel==='design'||inGuideHall}>
       <button onClick={leave} aria-label={L('島のタイトルへ','Island title','しまの タイトルへ')}><ArrowLeft size={18}/></button>
       <div className="island-hud-card"><strong title={state.name}>{state.name}</strong></div>
       <div className="island-energy" role="group" aria-label={L('エネルギー','Energy','エネルギー')+' '+state.energy} title={L('エネルギー','Energy','エネルギー')}><Zap size={15} aria-hidden="true"/><b>{state.energy}</b></div>
       <div className="island-hud-actions"><button aria-haspopup="dialog" onClick={e=>{fieldFocusBefore.current=e.currentTarget;clearControls();setPanel('map');}} aria-label={panelTitle('map')}><Map size={19}/></button>
        <button ref={fieldNotebookButton} aria-haspopup="dialog" onClick={e=>{fieldFocusBefore.current=e.currentTarget;clearControls();setFestivalStart(undefined);setFestivalVenue(undefined);setPanel('inventory');}} aria-label={L('アイランドノート','Island notebook','アイランドノート')}><BookOpen size={20}/></button></div>
      </header>
      <div className="island-bottom" inert={Boolean(study)||panel==='design'||inGuideHall}>
       <IslandStick label={L('移動','Movement','いどう')} disabled={Boolean(panel||study||cast||dive&&dive.submergedAt!==null)} onVector={setStickVector}/>
       {cast&&<p className="island-fishing-signal" role="status" data-island-fishing={biting?'bite':'waiting'}><Fish size={18}/>{fishingText}</p>}
       {dive&&<p className="island-fishing-signal island-dive-signal" role="status"><Waves size={18}/>{dive.submergedAt===null?L('泡を目印に泳ごう','Swim toward the bubbles','あわを めじるしに およごう'):L('海の幸を探そう','Look for sea life','うみの さちを さがそう')}</p>}
       {(message||!panel&&!dive&&newNeighbors.length>0)&&panel!=='resident'&&panel!=='bridges'&&panel!=='ponds'&&panel!=='terrainPlan'&&panel!=='channel'&&panel!=='outdoor'&&panel!=='highlands'&&!cast&&(!dive||message)&&<p className="island-message" role="status" data-island-resident-arrival={!panel&&!dive&&newNeighbors.length>0?true:undefined}>
         {!panel&&!dive&&newNeighbors.length>0?L(
           `${newNeighbors.join('、')}が島に引っ越してきました！`,
           `New neighbours moved to the island: ${newNeighbors.join(', ')}!`,
           `${newNeighbors.join('、')}が しまに ひっこしてきたよ！`)
           :message}</p>}
       <div className="island-field-actions">
        <IslandHudActions moreLabel={L('ほかの操作','Other actions','ほかの そうさ')}>
        {pendingGeology&&<button type="button" data-geology-field={pendingGeology} onClick={()=>fieldSample(pendingGeology)}><Search size={16}/>{L('標本を採る','Take a sample','ひょうほんを とる')} · {GEOLOGY[pendingGeology].names[lang]}</button>}
        {dive?<button onClick={leaveSea}>{L('岸に戻る','Return to shore','きしに もどる')}</button>:canEnterSea&&<button onClick={enterSea}><Waves size={16}/>{L('海に入る','Enter the sea','うみに はいる')}</button>}
        {cast?<button onClick={()=>changeCast(null)}>{L('やめる','Cancel','やめる')}</button>:spot&&<button onClick={state.inventory.rod?()=>startFishing():()=>setMessage(L('案内所の工作台でつりざおを作ろう。','Craft a fishing rod at the workshop.','あんないじょで つりざおを つくろう。'))}><Fish size={16}/>{L('つりをする','Cast line','つりを する')}</button>}
        {surveySpot&&state&&state.inventory.rod>0&&<button type="button" data-island-survey-fishing={surveySpot.habitat} onClick={()=>startFishing('survey')}>
          <Fish size={16}/>{surveySpot.habitat==='survey-channel'?L('水路で観察釣り','Survey cast in channel','すいろで かんさつづり'):L('河口で観察釣り','Survey cast at estuary','かこうで かんさつづり')}</button>}
        {platformSpot&&state&&state.inventory.rod>0&&<button type="button" data-island-platform-fishing={platformSpot.habitat} onClick={()=>startFishing('platform')}>
          <Fish size={16}/>{platformSpot.habitat==='platform-river'?L('橋の上から釣る','Cast from the bridge','はしの うえから つる'):L('桟橋から釣る','Cast from the pier','さんばしから つる')}</button>}
        {waterlineSpot&&state&&state.inventory.rod>0&&<button type="button" data-island-waterline-fishing={waterlineSpot.habitat} onClick={()=>startFishing('waterline')}>
          <Fish size={16}/>{waterlineSpot.habitat==='waterline-waterfall'?L('滝つぼで釣る','Cast at the waterfall','たきつぼで つる'):L('磯で釣る','Cast on the rocky shore','いそで つる')}</button>}
        {entryDoors.map(door=>{
          const {facility,neighbor}=door;
          const name=facility?ISLAND_FACILITY_VISUAL[facility].name:undefined;
          const label=name?L(name[0]+'に入る','Enter '+name[1],name[2]+'に はいる'):
            neighbor!==undefined?L(NEIGHBOR_HOMES[neighbor][1]+'に入る','Enter '+NEIGHBOR_HOMES[neighbor][2],NEIGHBOR_HOMES[neighbor][3]+'に はいる'):
            door.panel==='home'?(houseBuilt?L('マイハウスに入る','Enter my cottage','マイハウスに はいる'):L('マイテントに入る','Enter my tent','マイテントに はいる')):
            door.panel==='lodge'?L('宿に入る','Enter the lodge','やどに はいる'):
            door.panel==='harbor'?L('船着き場に入る','Enter the pier','ふなつきばに はいる'):
            door.panel==='workshop'?L('工作台を開く','Open workshop','こうさくだいを ひらく'):
            L('島の商店に入る','Enter the island market','しまの おみせに はいる');
          return <button type="button" key={door.key} data-island-door-entry={door.key}
            ref={facility||door.panel==='harbor'?facilityEntry:door.panel==='lodge'?lodgeEntryButton:undefined}
            className="island-facility-entry" data-island-facility-entry={facility}
            data-island-neighbor-entry={neighbor===undefined?undefined:NEIGHBOR_HOMES[neighbor][0]}
            data-island-enter-home={door.panel==='home'?true:undefined}
            data-island-harbor-entry={door.panel==='harbor'?true:undefined}
            data-island-lodge-entrance={door.panel==='lodge'?true:undefined}
            onClick={()=>enterNearbyDoor(door.key)}>
            {door.panel==='home'?<TentTree size={16}/>:door.panel==='harbor'?<Ship size={16}/>:<Landmark size={17}/>}
            {label}</button>;
        })}
        {!cast&&!dive&&!study&&besideLearningBoard&&(!panel||panel==='learningBoard')&&<button type="button" ref={learningBoardEntry}
          data-island-learning-board-open onClick={openLearningBoard}><BookOpen size={16}/>{panelTitle('learningBoard')}</button>}
        {canOpenMail&&<button data-island-mailbox-entry onClick={openMailbox}><Mail size={16}/>{L('郵便ポストを開く','Open mailbox','ゆうびんポストを ひらく')}{unreadMail>0&&<small> · {unreadMail}</small>}</button>}
        {nearSailingDock&&!hasHarborDoor&&!panel&&!study&&<button ref={facilityEntry} data-island-harbor-entry className="island-facility-entry" onClick={openHarbor}><Ship size={16}/>{L('船着き場に入る','Enter the pier','ふなつきばに はいる')}</button>}
        {nearSailingDock&&!panel&&!study&&<button type="button" className="island-facility-entry" data-island-harbor-festival-open
          onClick={()=>{clearControls();setMessage('');setFestivalStart('harbor-summer-venue');setFestivalVenue(undefined);setPanel('festival');}}>
          <Compass size={16}/>{L('港の夏便り','Summer at the harbour','みなとの なつだより')}</button>}
        {nearbyResident&&<button ref={residentTalkButton} aria-haspopup="dialog" data-island-talk={nearbyResident.id} data-resident-building-request={buildLesson?.status==='offered'&&buildLesson.resident===nearbyResident.id||undefined} onClick={e=>openResident(nearbyResident.id,e.currentTarget)}>{L(nearbyResident.name+'と話す','Talk to '+nearbyResident.name,nearbyResident.name+'と はなす')}{buildLesson?.status==='offered'&&buildLesson.resident===nearbyResident.id&&<small>{L('！依頼','! Request','！おねがい')}</small>}</button>}
        {nearbyFarm&&<button onClick={()=>openFarm(nearbyFarm.id)}><Sprout size={16}/>{L('畑をみる','Tend plot','はたけを みる')}</button>}
        {nearbyLanterns.map(({lamp,direction})=><button key={direction} data-island-lantern-toggle={lamp.lit?'on':'off'}
          onClick={()=>changeOutdoorHistory({kind:'toggle-light',point:lamp})}>
          <Lightbulb size={16}/>{outdoorLightLabel(Boolean(lamp.lit),lang)}{nearbyLanterns.length>1?' · '+OUTDOOR_DIRECTION_LABELS[direction][lang]:''}
        </button>)}
        {nearbySeasonal&&<button data-island-seasonal-pickup={nearbySeasonal.kind} onClick={()=>takeSeasonalPickup(nearbySeasonal)}><Leaf size={16}/>{L(item(nearbySeasonal.kind)+'を拾う','Pick up '+item(nearbySeasonal.kind).toLowerCase(),item(nearbySeasonal.kind)+'を ひろう')}</button>}
        {nearbyDig&&<button onClick={()=>digAt(nearbyDig.id)}><Shovel size={16}/>{L('ここを掘る','Dig here','ここを ほる')}</button>}
        {insect&&insect.distance<=1&&<button onClick={scoopInsect}><Bug size={16}/>{L('虫をとる','Catch bug','むしを とる')}</button>}
        {localFestival&&<button type="button" data-island-festival-talk={localFestival.event} onClick={openFestivalVisitor}>
          {L(localFestival.actor.name+'と話す','Talk to '+localFestival.actor.name,localFestival.actor.name+'と はなす')}</button>}
        {visitorAvailable&&!visitorPresentation.current.paused&&!visitorActionBlocked.current&&
          <button ref={talkButton} data-island-lodge-visitor-talk data-island-visitor-id={visitorAvailable} onClick={()=>openVisitorDialogue(visitorAvailable)}>{L(islandVisitorDialogue(visitorAvailable,lang).name+'と話す','Talk to '+islandVisitorDialogue(visitorAvailable,lang).name,islandVisitorDialogue(visitorAvailable,lang).name+'と はなす')}</button>}
        </IslandHudActions>
        <div className="island-core-actions"><button className="island-study-start" ref={studyButton} onClick={openStudy}><BookOpen size={16}/>{L('問題','Study','もんだい')}</button>
        <button ref={interactButton} className="island-primary island-use" onClick={useNearby}>{dive?<><Waves size={17}/>{dive.submergedAt===null?L('もぐる','Dive','もぐる'):L('海の幸をとる','Collect sea life','うみの さちを とる')}</>:cast?<><Fish size={17}/>{L('ひきあげる','Reel in','ひきあげる')}</>:<><Leaf size={17}/>{L('しらべる','Interact','しらべる')}</>}</button></div>
       </div>
      </div>
   </div>}
   {saveFailure&&!islandVoyage&&<p className="island-save-warning" role="alert">{L('島を保存できません。別のタブでの更新や空き容量を確認してください。','Island save failed. Check for changes in another tab or available storage.','しまを ほぞんできなかったよ。べつの タブや あきようりょうを かくにんしてね。')}</p>}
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
   {panel==='creativeStudio'&&<div className="island-creative-shell"><IslandCreativeStudio lang={lang} onClose={closeCreativeStudio}/></div>}
   {panel&&panel!=='design'&&panel!=='creativeStudio'&&<div className={'island-sheet-overlay'+(fullInterior?' island-interior-overlay':'')+(residentModal?' island-resident-overlay':'')} onClick={e=>{if(e.target===e.currentTarget){if(physicalInterior)closeFacility();else if(panel==='home')closeHome();else if(panel==='lodge')exitBuiltLodge();else if(panel==='visitor')closeVisitorDialogue();else if(panel==='learningBoard')closeLearningBoard();else if(isWorkshopSubpanel(panel))backFromCivicCounter();else setPanel(null);}}}>
    <section ref={fieldModalOpen?fieldModal:undefined} tabIndex={fieldModalOpen?-1:undefined} className={'island-sheet'+(fullInterior?' island-interior-sheet':'')+(inGuideHall?' island-guide-hall-sheet':'')+(panel==='museum'?' island-museum-sheet':panel==='kitchen'?' island-kitchen-sheet':panel==='greenhouse'?' island-greenhouse-sheet':panel==='flowerGarden'?' island-flower-sheet':panel==='paths'?' island-path-sheet':(panel==='home'||panel==='villa')?' island-home-sheet':panel==='records'?' island-records-sheet':'')+(residentModal?' island-resident-sheet':'')} data-island-interior={fullInterior?panel:undefined} inert={Boolean(study)||fieldModalOpen&&Boolean(missionPicker)} role="dialog" aria-modal="true" aria-label={panelTitle(panel)} data-gamepad-modal>
      <IslandDoorwayContext.Provider value={leaveThroughDoor}>
      <IslandFacilityNotesTarget.Provider value={notesTarget}>
      <header data-facility-header={fullInterior||undefined} className={panel==='resident'||panel==='visitor'?undefined:'island-compact-sheet-header'}>{!residentModal&&<p className="island-eyebrow">{(panel==='retailFurniture'||panel==='retailGrocery')?'EAST DISTRICT SHOPS':panel==='windHall'?'EAST DISTRICT MUSIC HALL':panel==='park'?'EAST DISTRICT PARK':panel==='museum'?L('島の博物館','ISLAND MUSEUM','しまの はくぶつかん'):inGuideHall?'ISLAND HALL':fullInterior?L('施設内','ISLAND INTERIOR','しせつの なか'):L('島の手帳','ISLAND NOTEBOOK','しまの てちょう')}</p>}<h2>{residentModal?activeResident?.name:inGuideHall?L('案内所','Resident services','あんないじょ'):panelTitle(panel)}{fullInterior&&state&&<span className="island-interior-avatar"><IslandIndoorPortrait avatar={state.avatar} lang={lang}/></span>}</h2>{fullInterior&&<span className="island-facility-note-action"><button type="button" data-island-facility-note-open aria-haspopup="dialog" aria-expanded={facilityNotesOpen} aria-label={L('施設の手帳','Facility notebook','しせつの てちょう')} onClick={()=>{clearControls();setNotebookPanel(panel);}}><BookOpen size={20}/></button></span>}<button ref={isWorkshopSubpanel(panel)?civicClose:fieldModalOpen?fieldModalClose:undefined} autoFocus={!fieldModalOpen} onClick={()=>{if(physicalInterior){closeFacility();return;}if(panel==='home'){closeHome();return;}if(panel==='lodge'){exitBuiltLodge();return;}if(panel==='visitor'){closeVisitorDialogue();return;}if(panel==='learningBoard'){closeLearningBoard();return;}if(isWorkshopSubpanel(panel)){backFromCivicCounter();return;}setMessage('');setPanel(null);}} aria-label={panel==='orchard'?L('工作台に戻る','Return to workshop','こうさくだいに もどる'):panel==='museum'?L('島へ出る','Leave museum','しまへ でる'):fullInterior&&!inGuideHall?L('外へ出る','Go outside','そとへ でる'):panel==='records'?L('戻る','Back','もどる'):L('閉じる','Close','とじる')}>{fullInterior?<><ArrowLeft size={20}/>{panel==='orchard'?L('戻る','Back','もどる'):L('外へ','Exit','そとへ')}</>:panel==='records'?L('戻る','Back','もどる'):'×'}</button></header>
      {panel==='map'&&<>{residentMapLocation}<figure className="island-main-map">
        <IslandMap world={world} position={state?.position} resident={mapResident} title={panelTitle('map')} sites={digSites} farm={farmVisual} home={homeAnchor} ponds={state?.customPonds} outdoor={state?.outdoorFixtures} highlands={state?.raisedTerrain} ramp={state?.highlandRamp} waterfall={waterfall}/>
        <figcaption>{L('オレンジの点は現在地、×印は発掘跡、茶色のマスは畑、緑の三角は住まい、茶色の縁がある緑のマスは造成した高台です。','Orange marks your location, X marks dig spots, brown tiles are gardens, the green triangle is your home, and green tiles with brown edges are raised highlands.','オレンジは いまの ばしょ、×は ほれる ばしょ、ちゃいろは はたけ、みどりの さんかくは すまい、ちゃいろい ふちの みどりは たかだいだよ。')}</figcaption>
      </figure></>}
      {phase==='field'&&!fullInterior&&panel!=='neighborHome'&&panel!=='harbor'&&panel!=='salon'&&panel!=='clothes'&&panel!=='resort'&&panel!=='supermarket'&&panel!=='fair'&&panel!=='airport'&&panel!=='townHall'&&panel!=='hotSpring'&&panel!=='camp'&&panel!=='seedShop'&&panel!=='weatherLab'&&panel!=='cinema'&&panel!=='tailor'&&panel!=='retailFurniture'&&panel!=='retailGrocery'&&panel!=='windHall'&&panel!=='park'&&panel!=='school'&&panel!=='gym'&&panel!=='construction'&&panel!=='district'&&panel!=='sky'&&panel!=='library'&&panel!=='museum'&&panel!=='lodge'&&panel!=='visitor'&&panel!=='resident'&&panel!=='villa'&&panel!=='home'&&panel!=='mail'&&panel!=='paths'&&panel!=='bridges'&&panel!=='ponds'&&panel!=='terrainPlan'&&panel!=='channel'&&panel!=='outdoor'&&panel!=='highlands'&&panel!=='learningBoard'&&panel!=='kitchen'&&panel!=='greenhouse'&&panel!=='bank'&&panel!=='post'&&panel!=='cafe'&&panel!=='orchard'&&panel!=='flowerGarden'&&panel!=='lodgeMove'&&panel!=='consultation'&&panel!=='bakery'&&panel!=='lunch'&&<nav className="island-notebook-tab-rail" aria-label={L('アイランドノート','Island notebook','しまの てちょう')}>{(['inventory','map','residents','fish','insects','sea','fossils','records','festival','settings'] as const).map(p=><button key={p} aria-pressed={p===panel} onClick={()=>{setFestivalStart(undefined);setFestivalVenue(undefined);setPanel(p);}}>{panelTitle(p)}</button>)}
       {state&&!cast&&!dive&&<button type="button" ref={designEntryButton} data-island-design-open onClick={()=>{
         if(studyAt.current!==null||castRef.current||diveRef.current||current.current?.bambooExpedition.active)return;
         clearControls();setMessage('');returnFromDesign.current=panel;setPanel('design');
       }}>{panelTitle('design')}</button>}
       {state&&!cast&&!dive&&<button type="button" data-island-creative-open onClick={e=>{
         if(studyAt.current!==null||castRef.current||diveRef.current||current.current?.bambooExpedition.active)return;
         clearControls();setMessage('');creativeEntry.current={from:panel,button:e.currentTarget};setPanel('creativeStudio');
       }}>{panelTitle('creativeStudio')}</button>}
      </nav>}
      {panel==='festival'&&state&&<IslandFestivalCalendar state={state} lang={lang} sound={sound} onFinish={finishCalendar} initial={festivalStart} onWear={wearFestivalRibbon}
       residentCalendar={conditions?{...conditions,seed:state.seed,canMeet:id=>canMeetIslandResident(state,id)}:undefined}
       onLocate={id=>{setFestivalVenue(id);setFestivalStart(undefined);setPanel('map');}}/>}
      {panel==='learningBoard'&&state&&<><button type="button" data-island-festival-open disabled={Boolean(state.bambooExpedition.active)}
       onClick={()=>{clearControls();setMessage('');setFestivalStart(undefined);setPanel('festival');}}>{panelTitle('festival')}</button>
       <IslandLearningBoard identity={state} lang={lang} visual={<IslandLearningBoardVisual lowQuality={lowQuality} lang={lang}/>}/>
       {IslandVisitSnapshotHost&&window.location.protocol==='https:'&&state.mode==='real'&&!assignment&&<React.Suspense fallback={null}>
        <IslandVisitSnapshotHost lang={lang} project={()=>{const active=current.current;if(!active||active.mode!=='real')return null;
         const terrain=islandFieldStationWorld(active);
         return {width:terrain.width,height:terrain.height,center:active.position,tiles:terrain.tiles.map(({x,z,terrain})=>({x,z,terrain}))};
        }}/>
       </React.Suspense>}
       {IslandVisitDevEntry&&state.mode==='real'&&!assignment&&<React.Suspense fallback={null}>
        <IslandVisitDevEntry lang={lang} project={()=>{const active=current.current;if(!active||active.mode!=='real')return null;
         const terrain=islandFieldStationWorld(active);
         return {width:terrain.width,height:terrain.height,center:active.position,tiles:terrain.tiles.map(({x,z,terrain})=>({x,z,terrain}))};
        }}/>
       </React.Suspense>}
       <IslandLearningMissions lang={lang} ledger={state.learningMissions} enabled={!assignment} onSelect={showMissionPicker}/>
       <IslandCodeWorkshop lang={lang} ledger={state.workshopLessons} onSave={saveWorkshopLesson}/></>}
      {inGuideHall&&state&&<div className="island-guide-hall-layout"><IslandGuideHall state={state} lang={lang} mode={panel} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)}
       onUse={()=>{if(!besideHall||studyAt.current!==null||castRef.current||diveRef.current||state.bambooExpedition.active)return;
        requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-island-guide-workbench]')?.focus());
       }}/>
      <div className="island-guide-hall-tools">
      {panel==='workshop'&&<div className="island-guide-workbench" data-island-guide-workbench tabIndex={-1}><IslandFacilityNotes><p>{L('島の暮らしや建設を手伝う案内所です。外の掲示板とマイテントのそばのポストも使えます。','Ask about island life and construction here. Find the noticeboard outside and the mailbox by your home.','くらしや けんせつを てつだう あんないじょだよ。けいじばんは そと、ポストは おうちの そば。')}</p></IslandFacilityNotes>
       <IslandFacilityMenu status={message?<p role="status">{message}</p>:undefined} lang={lang} initial={civicEntry.current==='lodgeMove'?4:civicEntry.current==='flowerGarden'||civicEntry.current==='orchard'?3:civicEntry.current?1:undefined} rows={[
        {id:'craft',label:L('道具をつくる','Craft tools','どうぐを つくる'),icon:<Shovel size={16}/>},
        {id:'construction',label:L('施設の建設・相談','Facilities and planning','しせつの けんせつ・そうだん'),icon:<Map size={16}/>},
        {id:'home',label:L('家の増築','Upgrade your home','いえを ひろくする'),icon:<TentTree size={16}/>},
        {id:'life',label:L('畑・料理・花','Garden, cook and grow','はたけ・りょうり・はな'),icon:<Sprout size={16}/>},
        {id:'lodge',label:L('宿の案内','Lodge services','やどの あんない'),icon:<Landmark size={16}/>},
        {id:'fossils',label:L('化石を調べる','Fossil services','かせきを しらべる'),icon:<Bone size={16}/>},
       ]}>{category=>category===0?<><ul className="island-list">{Object.entries(ISLAND_RECIPES).map(([id,r])=><li key={id} data-island-recipe={id}><span>{item(r.output)}<br/><small>{Object.entries(r.cost).map(([k,n])=>item(k)+' × '+n).join(' / ')}</small></span>
        <button onClick={()=>{if(current.current)useResult(craftItem(current.current,id as Parameters<typeof craftItem>[1]),id===HOME_BED_ITEM||id===HOME_DINING_TABLE);}}>{L('作る','Craft','つくる')}</button></li>)}</ul></>:
        category===1?<>{!state?.facilityConstruction&&state?.weatherLabSite==='deferred'&&<aside className="island-home-upgrade"><p>{L('島の配置を守るため、気象研究所の設置を待っています。','Weather lab placement is on hold to protect your layout.','しまの はいちを まもるため、けんきゅうじょは まだ できていないよ。')}</p><button type="button" data-lab-install onClick={installLab} disabled={availableWeatherLabInstallation(state)===undefined}>{L('空き区画に研究所を設置','Install the lab on a vacant lot','あいた ばしょに けんきゅうじょを つくる')}</button></aside>}
       {!state?.facilityConstruction&&state?.cinemaSite==='deferred'&&<aside className="island-home-upgrade"><p>{L('島の配置を守るため、映画館の設置を待っています。','Cinema placement is on hold to protect your layout.','しまの はいちを まもるため、えいがかんは まだ できていないよ。')}</p><button type="button" data-cinema-install onClick={installCinema} disabled={availableCinemaInstallation(state)===undefined}>{L('空き区画に映画館を設置','Install on a vacant lot','あいた ばしょに えいがかんを つくる')}</button></aside>}
       {!state?.facilityConstruction&&state?.tailorSite==='deferred'&&<aside className="island-home-upgrade">
        <p>{L('島の配置を守るため、仕立て屋の設置を待っています。','The tailor shop is on hold to protect your existing layout.','しまの はいちを まもるため、したてやは まっています。')}</p>
        <button type="button" data-tailor-install disabled={availableTailorInstallation(state)===undefined} onClick={reopenDeferredTailor}>{L('空き区画に仕立て屋を設置','Open the tailor shop on a vacant lot','あいた ばしょに したてやを つくる')}</button>
       </aside>}
       {!state?.facilityConstruction&&state?.retailSite==='deferred'&&<aside className="island-home-upgrade" data-retail-deferred>
        <p>{L('作った道を守るため、家具店と朝市ストアの建設を待っています。','The two shops are waiting for vacant lots so old paths can stay.','みちを のこすため、ふたつの おみせは まっているよ。')}</p>
        <button type="button" data-retail-install disabled={!availableRetailInstallation(state)} onClick={reopenDeferredRetail}>{L('空き区画に2店を設置','Open both shops on vacant lots','あいた ばしょに おみせを ふたつ つくる')}</button>
       </aside>}
       {!state?.facilityConstruction&&state?.windHallSite==='deferred'&&<aside className="island-home-upgrade" data-wind-deferred>
        <p>{L('作った道を守るため、風音ホールの建設を待っています。','The music hall is waiting until a safe lot is available.','みちを のこすため、ホールは まっているよ。')}</p>
        <button type="button" data-wind-install disabled={!availableWindHallInstallation(state)} onClick={reopenDeferredWindHall}>{L('空き区画にホールを設置','Open hall on a vacant lot','あいた ばしょに ホールを つくる')}</button>
       </aside>}
       {!state?.facilityConstruction&&state?.parkSite==='deferred'&&<aside className="island-home-upgrade" data-park-deferred>
        <p>{L('作った道を守るため、公園の建設を待っています。空き区画ができたら公園を開けます。','The park is waiting for a vacant site, so your custom paths can stay.','みちを のこすため、こうえんは まっているよ。あいた ばしょが できたら ひらけるよ。')}</p>
        <button type="button" data-park-install disabled={!availableParkInstallation(state)} onClick={reopenDeferredPark}>{L('空き区画に公園を設置','Open the park on a vacant site','あいた ばしょに こうえんを つくる')}</button>
       </aside>}
       {!state?.facilityConstruction&&state?.campusSite==='deferred'&&<aside className="island-home-upgrade" data-campus-deferred>
        <p>{L('作った道を守るため、学校と体育館の建設を待っています。空き区画を使えるようになったら、ここから設置できます。','School and gym construction is waiting so your custom paths can stay in place. When a site is free, you can install both here.','つくった みちを のこすため、がっこうと たいいくかんは まっているよ。あいた ばしょが できたら ここで たてられるよ。')}</p>
        <button type="button" disabled={!availableCampusInstallation(state)} data-campus-install onClick={reopenDeferredCampus}>{L('空き区画に学校と体育館を設置','Build the school and gym on vacant lots','あいた ばしょに がっこうと たいいくかんを たてる')}</button>
       </aside>}
       {state&&<IslandConstructionLesson state={state} lang={lang} view="workshop"/>}
       {state&&canPlanFacilities(state)&&<button type="button" data-open-island-construction onClick={openConstruction}><Map size={16}/>{panelTitle('construction')}</button>}
       {state&&canOpenDistrict(state)&&<button type="button" data-island-open-district ref={workshopDistrict} onClick={openDistrict}><Map size={16}/>{panelTitle('district')}</button>}
       {state&&orchardEntrance(state)&&<button type="button" data-island-open-consultation ref={workshopConsult} onClick={openConsultation}><Map size={16}/>{L('島の暮らし相談','Island life consultation','しまの くらしそうだん')}</button>}
       <button type="button" onClick={showFacilityMap} data-island-facility-map><Map size={16}/>{L('博物館・施設の場所を地図で見る','Find the museum and facilities on the map','はくぶつかん・しせつの ばしょを ちずで みる')}</button></>:
        category===2?<>{state&&<section className="island-home-upgrade" data-house-stage={houseBuilt?'cottage':'tent'}>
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
       </section>}</>:
        category===3?<>{!state?.farmStarterClaimed&&<button onClick={()=>useFarm(claimFarmStarter)}><Sprout size={16}/>{L('はじめての種をもらう','Pick up starter seeds','はじめての たねを もらう')}</button>}
       <button onClick={()=>{clearControls();setMessage('');setPanel('kitchen');}}><CookingPot size={16}/>{L('料理台を開く','Open cooking station','りょうりだいを ひらく')}</button>
       {state&&orchardEntrance(state)&&<button type="button" data-island-open-flower ref={workshopFlower} onClick={openFlowerGarden}><Sprout size={16}/>{L('花の交配ガーデンへ','Visit the flower garden','はなの こうはい ガーデンへ')}</button>}
       {state&&orchardEntrance(state)&&<button type="button" data-island-open-orchard ref={workshopOrchard} onClick={openOrchard}><Sprout size={16}/>{L('こもれび果樹園へ','Visit Sunbeam Orchard','こもれび かじゅえんへ')}</button>}</>:
        category===4?<IslandLodgeAtHall onBuild={buildLodge} construction={lodgeView?.code} lang={lang} lowQuality={lowQuality} onSurvey={selection=>current.current?surveyLodgeSite(current.current,selection):null} onBookmark={changeLodgeBookmark}>
       {state&&lodgeView?.code==='active'&&orchardEntrance(state)&&<button type="button" data-island-open-lodge-move ref={workshopLodgeMove} onClick={openLodgeMove}><Map size={16}/>{L('島の宿の移設','Relocate the lodge','しまの やどの いせつ')}</button>}</IslandLodgeAtHall>:
        <><button onClick={openAppraisal}>{panelTitle('appraisal')}{unknownCount>0?' · '+unknownCount:''}</button></>}</IslandFacilityMenu></div>}
      </div></div>}
      {panel==='sky'&&state&&<IslandObservatory sound={sound} lowQuality={lowQuality} state={state} lang={lang} paused={Boolean(study||facilityNotesOpen)} onRecord={actInSky} onBack={closeFacility}/>}
      {panel==='library'&&state&&<IslandLibraryRoom sound={sound} lowQuality={lowQuality} state={state} lang={lang} paused={Boolean(study||facilityNotesOpen)} onAction={actInLibrary} onBack={closeFacility}/>}
      {panel==='harbor'&&state&&<IslandHarbor state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} notice={message} onBoard={sailToBamboo} onVoyage={setOutVoyage}/>}
      {panel==='salon'&&state&&<IslandSalon state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onSave={applySalon}/>}
      {facilityStudio&&!touringStudio&&!facilityNotesOpen&&!study&&<button type="button" data-island-facility-studio onClick={()=>{clearControls();setStudioTour(facilityStudio);}}>{L('完成した設計を見学','Visit your finished design','かんせいした せっけいを けんがく')}</button>}
      {touringStudio&&facilityStudio&&state&&<IslandDesignStudio allowAmbience={sound&&!study&&!facilityNotesOpen} key={facilityStudio} identity={state} avatar={state.avatar} owner={state} tour={facilityStudio} lang={lang} lowQuality={lowQuality} onBack={()=>setStudioTour(null)}/>}
      {mappedVilla&&state&&<IslandVacationVilla allowAmbience={sound&&!study&&!facilityNotesOpen} key={mappedVilla} id={mappedVilla} state={state} lang={lang} lowQuality={lowQuality} paused={Boolean(study||facilityNotesOpen)} onExit={leaveThroughDoor}/>}
      {panel==='clinic'&&!touringStudio&&state&&<IslandClinic state={state} lang={lang} lowQuality={lowQuality} paused={Boolean(study||facilityNotesOpen)}/>}
      {panel==='clothes'&&!touringStudio&&state&&<IslandClothes state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onSave={buyClothes}/>}
      {panel==='resort'&&state&&<IslandResort state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onSave={saveResort} onHotelAction={actInHotel} onHotelCare={actInHotelCare}/>}
      {panel==='supermarket'&&state&&<IslandSupermarket state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onBuy={buySuper}/>}
      {panel==='fair'&&state&&<IslandFair state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onCheck={playFair}/>}
      {panel==='airport'&&state&&<IslandAirport state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onCheck={checkAirport} voyageNotice={message} onVoyage={setOutVoyage}/>}
      {panel==='townHall'&&state&&<IslandTownHall state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onRecord={recordTownIdea}/>}
      {panel==='hotSpring'&&state&&<IslandHotSpring state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onStep={actAtSpring} onFinish={stampSpring}/>}
      {panel==='camp'&&state&&<IslandCamp state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onStep={actAtCamp} onFinish={stampCamp}/>}
      {panel==='seedShop'&&state&&<IslandSeedShop state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onPurchase={purchaseSeeds}/>}
      {panel==='weatherLab'&&state&&<IslandWeatherLab state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onRead={checkLab} onRecord={recordLab}/>}
      {panel==='cinema'&&state&&<IslandCinema state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onScreen={actInCinema}/>}
      {panel==='tailor'&&state&&<IslandTailor sound={sound} state={state} lang={lang} lowQuality={lowQuality} paused={Boolean(study||facilityNotesOpen)} onFit={actInTailor}/>}
      {(panel==='retailFurniture'||panel==='retailGrocery')&&state&&<IslandRetail sound={sound} key={panel} lowQuality={lowQuality} facility={panel==='retailFurniture'?'facility-furniture':'facility-grocery'} state={state} lang={lang} paused={Boolean(study||facilityNotesOpen)} onPurchase={actInRetail} onBack={closeFacility}/>}
      {panel==='windHall'&&state&&<IslandWindHall state={state} lang={lang} sound={sound} paused={Boolean(study||facilityNotesOpen)} lowQuality={lowQuality} onFinish={actInWindHall} onOuting={playTownOuting} onBack={closeFacility}/>}
      {panel==='park'&&state&&<IslandPocketPark hotelSightseeing={parkTour?undefined:hotelSightseeing} hotelGuest={parkTour?.inside?parkTour.guest:undefined} onHotelVisit={completeHotelPark} state={state} lang={lang} paused={Boolean(study||facilityNotesOpen)} lowQuality={lowQuality} sound={sound} onAction={actInPark} onOuting={playTownOuting} onBack={closeFacility}/>}
      {(panel==='school'||panel==='gym')&&!touringStudio&&state&&<IslandCampusRoom sound={sound} lowQuality={lowQuality} id={panel==='school'?'facility-school':'facility-gym'} key={panel} state={state} lang={lang} paused={Boolean(study||facilityNotesOpen)} onAction={actOnCampus} onBack={closeFacility} onSaveProgram={saveWorkshopLesson}/>}
      {panel==='museum'&&state&&<IslandMuseum sound={sound} onSpace={actInSpace} onHometown={actInHometown} onDinosaur={actInDinosaurWing} onArt={actInMuseumArt} state={state} lang={lang} study={Boolean(study||facilityNotesOpen)} lowQuality={lowQuality} notice={message} onStudy={openStudy} onDonate={makeDonation} onPlantDonate={makePlantDonation} onObserveSeaStar={observeSeaStar} onGeologyDonate={geologyDonate} onHistory={actInMuseumHistory} onDeepSea={observeDeepSea}/>}
      {panel==='bridges'&&state&&<>
       <IslandMap world={world} position={state.position} title={panelTitle('bridges')} preview={shownBridge&&bridgeSelection?{mode:bridgeSelection.mode,water:shownBridge.water}:undefined}/>
       <IslandBridgePanel lang={lang} nearby={bridgeCandidates} removable={bridgeRemovable} available={{wood:state.inventory.wood,stone:state.inventory.stone,energy:state.energy}}
        cost={ISLAND_BRIDGE_DRAFT_COST} removalEnergy={ISLAND_BRIDGE_REMOVAL_ENERGY} notice={message} selection={bridgeSelection} onPreview={(id,mode)=>{setMessage('');setBridgeSelection(id&&mode?{id,mode}:null);}}
        onBuild={id=>{const candidate=bridgeCandidates.find(b=>b.id===id);if(candidate)editBridge({kind:'place',start:candidate.start,end:candidate.end});}}
        onRemove={id=>editBridge({kind:'remove',id})} onStudy={openStudy} blocked={Boolean(study||cast||dive||bambooTrip||homeSession)}
        canUndo={canUndoIslandBridge(bridgeHistory.current)} canRedo={canRedoIslandBridge(bridgeHistory.current)} onUndo={()=>editBridge('undo')} onRedo={()=>editBridge('redo')}/>
      </>}
      {panel==='construction'&&state&&<IslandFacilityConstruction state={state} lang={lang} onBuild={buildFacility} onBack={()=>{setMessage('');setPanel('workshop');}}/>}
      {panel==='terrainPlan'&&state&&<IslandTerrainPlan state={state} lang={lang} design={pathDesign} history={terrainPlanHistory.current} blocked={Boolean(study||cast||dive||bambooTrip||homeSession)}
       notice={message} onApply={changeTerrainPlan} onStudy={openStudy} onBack={()=>{setMessage('');setPanel('map');}}/>}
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
        ramp={state.highlandRamp} highlands={state.raisedTerrain} highlandBatch={highlandBatchPreview} highlandPreview={rampPlan?{point:rampPlan.action.point,valid:rampPlan.code==='placed'||rampPlan.code==='removed',access:rampPlan.access}:highlandPlan?{point:highlandPlan.action.point,valid:highlandPlan.code==='raised'||highlandPlan.code==='lowered'}:undefined}/>
       <IslandHighlandBatch state={state} lang={lang} blocked={Boolean(study||cast||dive||bambooTrip||homeSession)}
        onCommit={(points,mode)=>changeHighlandHistory({kind:'batch',points,mode})} onStudy={openStudy} onPreview={setHighlandBatchPreview}/>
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
       {outdoorPoint&&outdoorExisting?.fixture==='outdoor-lantern'&&<IslandLanternProgramPanel key={outdoorPoint.x+','+outdoorPoint.z} lang={lang}
        preview={program=>current.current?previewIslandLantern(current.current,outdoorPoint,program):{code:'unavailable'}}
        apply={(program,token)=>{
         const base=current.current;
         if(!base||studyAt.current!==null||panel!=='outdoor'||!confirmIslandLantern(base,outdoorPoint,program,token))return false;
         return changeOutdoorHistory({kind:'toggle-light',point:outdoorPoint})===true;
        }}/>}
      </>}
      {panel==='paths'&&state&&pathTarget&&<IslandPathPanel state={state} target={pathTarget} tool={pathTool} lang={lang} design={pathDesign} useDesign={usePathDesign} onDesignToggle={()=>{setUsePathDesign(v=>!v);setMessage('');}} notice={message} onTool={tool=>{setMessage('');setPathTool(tool);}} onTarget={point=>{setMessage('');setPathTarget(point);}} onConfirm={()=>changePathHistory('edit')} onBatchConfirm={points=>changePathHistory('edit',points)} stencil={pathStencil} onCopy={stencil=>{setMessage('');setPathStencil(stencil);}} onPaste={()=>changePathHistory('paste')} onStudy={openStudy} canUndo={canUndoIslandPath(pathHistory.current)} canRedo={canRedoIslandPath(pathHistory.current)} onUndo={()=>changePathHistory('undo')} onRedo={()=>changePathHistory('redo')}/>}
      {panel==='flowerGarden'&&state&&<IslandFlowerGarden state={state} lowQuality={lowQuality} lang={lang} onAction={actInFlowerGarden} onBack={backFromCivicCounter}/>}
      {panel==='orchard'&&state&&<IslandOrchard sound={sound} lowQuality={lowQuality} controlsPaused={Boolean(study||facilityNotesOpen)} reward={reward?.place==='orchard'?reward:undefined} state={state} lang={lang} onAction={actInOrchard} onBack={backFromCivicCounter}/>}
      {panel==='cafe'&&!touringStudio&&state&&<IslandCafe hotelSightseeing={parkTour?undefined:hotelCafeSightseeing} onHotelTasting={serveHotelTasting} state={state} lang={lang} lowQuality={lowQuality} sound={sound} studyOpen={Boolean(study||facilityNotesOpen)} onServe={serveAtCafe} onBack={closeFacility}/>}
      {panel==='post'&&state&&<IslandPostOffice state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} names={Object.fromEntries(residents.map(r=>[r.id,r.name]))} notice={message} onSend={sendMail} onRead={readMail} onStudy={openStudy} onBack={closeFacility}/>}
      {panel==='mail'&&state&&<IslandMailBox state={state} lang={lang} names={Object.fromEntries(residents.map(r=>[r.id,r.name]))} notice={message} onSend={sendMail} onRead={readMail} onStudy={openStudy}/>}
      {panel==='home'&&state&&homeSession&&<IslandHome state={state} session={homeSession} lang={lang} lowQuality={lowQuality} study={Boolean(study||facilityNotesOpen)} notice={message} itemName={item}
       onDining={onHomeDining} onMove={setHomeSession} onExit={closeHome} onStudy={openStudy} onPlace={(item,p)=>homeAction((s,r)=>placeHomeFurniture(s,r,item,p.x,p.z))}
       onRotate={p=>homeAction((s,r)=>rotateHomeFurniture(s,r,p.x,p.z))} onRemove={p=>homeAction((s,r)=>removeHomeFurniture(s,r,p.x,p.z))}/>}
      {panel==='villa'&&state&&<IslandVilla allowAmbience={sound&&!study&&!facilityNotesOpen} identity={state} avatar={state.avatar} owner={state} lang={lang} lowQuality={lowQuality} onBack={()=>setPanel('resident')}/>}
      {panel==='resident'&&state&&activeResident&&<IslandFriendshipPanel key={activeResident.id} state={state} id={activeResident.id} name={activeResident.name} schedule={scheduleLabel(activeResident.schedule)}
       dialogue={lang===0?residentLine?.ja??activeResident.dialogue:lang===1?residentLine?.english??('Good to see you! '+scheduleLabel(activeResident.schedule)+'.'):residentLine?.kana??('あえて うれしいな！ '+scheduleLabel(activeResident.schedule)+'。')}
       onReplay={sound&&!residentVoiceMuted&&residentSpeaker&&residentLine?()=>playResidentVoice(residentSpeaker):undefined}
       voiceMuted={residentVoiceMuted} onToggleVoice={sound?()=>{if(!residentVoiceMuted)stopResidentVoice();setResidentVoiceMuted(!residentVoiceMuted);}:undefined}
       notice={message===L('なかよし度が1上がりました。','Friendship increased by 1.','なかよしどが 1 あがったよ。')?'':message} lang={lang} itemName={item} onGift={sendGift} onAccept={()=>useResidentErrand('accept')} onDeliver={()=>useResidentErrand('deliver')} onStudy={openStudy}
       talkActions={<IslandWinterResidentConversation key={activeResident.id} state={state} id={activeResident.id} lang={lang} disabled={study!==0} onHear={hearWinterConversation}/>}
       requestActions={<>
        {activeResident.id==='komugi'&&<button type="button" data-open-island-villa onClick={()=>{clearControls();setMessage('');setPanel('villa');}}>{L('別荘の話をする','Talk about the villa','べっそうの はなしを する')}</button>}
        <IslandConstructionLesson state={state} lang={lang} view="resident" resident={activeResident.id} onAccept={acceptBuildLesson}/>
       </>}/>}
      {panel==='farm'&&activeFarm&&state&&<IslandFarmPanel season={getConditions(state).season} plot={activeFarm} lang={lang} crops={farmOptions} growth={activeFarm.waterings} notice={message} hasCan={state.inventory.wateringCan>0}
       harvestReceipt={farmHarvestReceipt}
       robot={activeFarm.crop&&<IslandFarmRobotPanel key={activeFarm.id} lang={lang} crop={CROP_CATALOG[activeFarm.crop].names[lang]}
        preview={program=>{const base=current.current;return base?previewFarmRobot(base,activeFarm.id,program):{code:'unavailable'};}}
        apply={(program,token)=>{
         const base=current.current;
         if(!base||studyAt.current!==null||panel!=='farm'||activeFarmId!==activeFarm.id)return 'stale';
         const result=confirmFarmRobot(base,activeFarm.id,program,token);
         if(result.code!=='ready')return 'stale';
         if(!persistActiveSlot(result.state,base,undefined,true)){setSaveFailure(true);return 'failed';}
         update(result.state);setSaveFailure(false);return 'saved';
        }}/>}
       onSow={crop=>{if(useFarm(s=>sowCrop(s,activeFarm.id,crop as CropId)))setFarmHarvestReceipt(undefined);}}
       onWater={()=>useFarm(s=>waterCrop(s,activeFarm.id))}
       onHarvest={()=>{
        const crop=activeFarm.crop;
        let count=0;
        const saved=useFarm(s=>{const result=harvestCrop(s,activeFarm.id);count=result.harvestCount??0;return result;});
        if(saved&&crop&&count>0)setFarmHarvestReceipt({crop,count});
       }}/>}
      {panel==='bank'&&state&&<IslandBank state={state} lang={lang} lowQuality={lowQuality} sound={sound} paused={Boolean(study||facilityNotesOpen)} onApply={saveBankTransfer} onBack={closeFacility}/>}
      {panel==='greenhouse'&&state&&<IslandGreenhouse reward={reward?.place==='greenhouse'?reward:undefined} state={state} lang={lang} crops={farmOptions} notice={message} sound={sound}
       paused={Boolean(study||facilityNotesOpen||cast||dive||bambooTrip)} lowQuality={lowQuality} onStudy={openStudy}
       onLeave={closeFacility}
       onBuild={()=>{if(panel==='greenhouse')useFarm(buildIslandGreenhouse,GREENHOUSE_COST.energy);}}
       onUse={(pos,id,action)=>{
        if(panel!=='greenhouse')return;
        const base=current.current;
        if(!base)return;
        const result=useGreenhouseBed(base,pos,id,action);
        if(useFarm(()=>result)&&result.code==='harvested'){
          const crop=CROP_IDS.find(c=>result.state.inventory[c]>base.inventory[c]);
          if(crop)showReward('harvest',item(crop),result.state.inventory[crop]-base.inventory[crop],'greenhouse',false);
        }
       }}/>}
      {panel==='kitchen'&&state&&<IslandWalkingFoyer kind="kitchen" state={state} lang={lang} paused={Boolean(study||facilityNotesOpen)} lowQuality={lowQuality}/>}
      {panel==='kitchen'&&state&&<IslandKitchenVisual lang={lang} lowQuality={lowQuality} notice={message} inventory={state.inventory} journal={state.recipeJournal} itemName={item}
       onCook={(id,n)=>useFarm(s=>cookIslandDish(s,id,n),n)===true}/>}
      {panel==='inventory'&&<>
       {state&&conditions&&<details className="island-notebook-now" data-island-notebook-now>
        <summary><Sun size={16} aria-hidden="true"/>{L('島のようす・操作','Island status & controls','しまの ようす・そうさ')}</summary>
        <p>{loc(conditions.season)} · {loc(conditions.weather)} · {String(conditions.hour).padStart(2,'0')}:{String(conditions.minute).padStart(2,'0')}</p>
        {shownCareFlag&&<p data-island-care-banner={shownCareFlag}>{CARE_FLAGS[shownCareFlag].names[lang]}</p>}
        <p>{L('スティック・矢印・WASDで移動。Eでしらべる。','Move with the stick, arrows or WASD. Press E to interact.','スティック・やじるし・WASDで いどう。Eで しらべる。')}</p>
       </details>}
       {state&&phase==='field'&&!bambooTrip&&<IslandFieldToolPanel state={state} world={world} lang={lang} marker={fieldMarker?.world===state.seed+':'+state.createdAt?fieldMarker.point:null} setMarker={p=>setFieldMarker(p?{world:state.seed+':'+state.createdAt,point:p}:null)} itemName={item}
        fieldWorks={{pin:fieldTrailPin?.world===state.mode+':'+state.seed+':'+state.createdAt?fieldTrailPin.point:null,
         onPin:p=>setFieldTrailPin(p?{world:state.mode+':'+state.seed+':'+state.createdAt,point:{...p}}:null),
         onWork:notebookFieldWork,blocks:lodgeTravel(state)?.blocks}}/>}
       <p><Package size={16}/> {L('島コイン','Island coins','しまコイン')} <strong>{state?.coins??0}</strong></p>
       {state&&phase==='field'&&<p role="status" data-island-meal-notice>{message}</p>}
       {state&&mealChoice&&state.inventory[mealChoice]>0&&<section className="island-meal-confirm">
        <p>{L(`${item(mealChoice)}を1つ食べて、エネルギーを${MEAL_ENERGY}補充しますか？`,
         `Eat one serving of ${item(mealChoice)} to restore ${MEAL_ENERGY} energy?`,
         `${item(mealChoice)}を ひとつ たべて、エネルギーを ${MEAL_ENERGY} ふやす？`)}</p>
        <button type="button" data-island-meal-confirm onClick={()=>takeMeal(mealChoice)}>{L('食べる','Eat','たべる')}</button>
        <button type="button" data-island-meal-cancel onClick={()=>setMealChoice(undefined)}>{L('やめる','Cancel','やめる')}</button>
       </section>}
       {itemModelView}
       <ul className="island-list">{Object.entries(state?.inventory??{}).filter(([,n])=>Number(n)>0).map(([k,n])=><li key={k}>
        <span>{item(k)} × <b>{String(n)}</b></span>
        {Object.hasOwn(ISLAND_ITEMS,k)&&inspectItem(k as Item)}
        {phase==='field'&&!bambooTrip&&isIslandDish(k)&&<button type="button" data-island-meal-select={k} aria-pressed={mealChoice===k}
         onClick={()=>{setMessage('');setMealChoice(k);}}>{L('食べる…','Eat…','たべる…')}</button>}
       </li>)}</ul>
       {!Object.values(state?.inventory??{}).some(n=>Number(n)>0)&&<p>{L('島で見つけたものがここに入ります。','Things you find on the island appear here.','しまの もちものは ここに はいるよ。')}</p>}
      </>}
      {panel==='fish'&&state&&<>
       <p className="island-fish-count"><Fish size={16}/>{Object.keys(state.fishLog).length} / {FISH_IDS.length}</p>
       {itemModelView}
       <ul className="island-fish-list">{FISH_IDS.map(id=>{
         const fish=FISH_CATALOG[id],n=state.fishLog[id]??0;
         return <li key={id} data-fish-discovered={n>0}><Fish size={21} color={n?fish.color:undefined}/><span><strong>{n?fishName(id):'???'}</strong><small>{isWave11Fish(id)?L('つくった池','Dug pond','つくった いけ'):isWave12Fish(id)?fish.water==='sea'?L('海が広がる岸','Open coast','うみが ひろがる きし'):L('流れが続く川','Connected river','ながれが つづく かわ'):isWave13Fish(id)?fish.water==='sea'?L('入り江と浅瀬','Sheltered coast','いりえと あさせ'):L('静かな川の岸辺','Sheltered riverbank','しずかな かわの きしべ'):isWave14Fish(id)?fish.water==='sea'?L('海と川が出会う河口','River mouth estuary','うみと かわが であう かこう'):L('3マス以上の水路の中ほど','Middle of a channel with 3+ tiles','3マスいじょうの すいろの なかほど'):isWave15Fish(id)?fish.water==='sea'?L('海に面した桟橋','Island sea pier','うみに めんした さんばし'):L('川にかかる橋','Bridge across a river','かわに かかる はし'):isWave20Fish(id)?fish.water==='sea'?L('自然の岩に近い海岸','Natural rocky shore','しぜんの いわに ちかい かいがん'):L('水路に作った滝のそば','Beside a built waterfall','すいろに つくった たきの そば'):fish.water==='sea'?L('海','Sea','うみ'):L('川','River','かわ')}</small></span>{n>0&&<><b>× {n}</b>{inspectItem(id)}</>}</li>;
       })}</ul>
      </>}
      {panel==='insects'&&state&&<>
       <p className="island-fish-count"><Bug size={16}/>{Object.keys(state.insectLog).length} / {INSECT_IDS.length}</p>
       {itemModelView}
       <ul className="island-fish-list">{INSECT_IDS.map(id=>{
         const bug=INSECTS[id],n=state.insectLog[id]??0;
         const place=bug.habitat==='rock'?L('岩のそば','Near rocks','いわの そば'):bug.habitat==='tree'?L('木のそば','Near trees','きの そば'):L('花のそば','Near flowers','はなの そば');
         const seasonHint=insectSeasonHint(id,lang);
         return <li key={id} data-island-bug-found={n>0}><Bug size={21} color={n?bug.color:undefined}/><span><strong>{n?bugName(id):'???'}</strong><small>{place}{seasonHint&&<> · <span data-island-insect-hint={id}>{seasonHint}</span></>}</small></span>{n>0&&<><b>× {n}</b>{inspectItem(id)}</>}</li>;
       })}</ul>
      </>}
      {panel==='sea'&&state&&<>
       <p className="island-fish-count"><Waves size={16}/>{Object.keys(state.seaLog).length} / {SEA_IDS.length}</p>
       {itemModelView}
       <ul className="island-fish-list">{SEA_IDS.map(id=>{
         const n=state.seaLog[id]??0;
         return <li key={id} data-island-sea-found={n>0}><Waves size={21}/><span><strong>{n?seaName(id):'???'}</strong><small>{L('海','Sea','うみ')}</small></span>{n>0&&<><b>× {n}</b>{inspectItem(id)}</>}</li>;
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
      {panel==='neighborHome'&&state&&<IslandWalkingFoyer kind="neighbor" neighbor={neighborHome} state={state} lang={lang} paused={Boolean(study||facilityNotesOpen)} lowQuality={lowQuality}/>}
      {panel==='market'&&state&&<div className="island-market-facility">
       <IslandWalkingFoyer kind="market" state={state} lang={lang} paused={Boolean(study||facilityNotesOpen)} lowQuality={lowQuality}/>
       <IslandFacilityNotes><p>{L('種と食材を買ったり、島で集めたものを売ったりできます。','Buy seeds and ingredients or sell what you gathered on the island.','たねや ざいりょうを かったり、しまの ものを うったり できるよ。')}</p></IslandFacilityNotes>
       <div className="island-market-services"><IslandDiningTheme kind="islandMarket" lang={lang} enabled={sound&&!study&&!facilityNotesOpen}/>
       <IslandFacilityMenu status={message?<p role="status">{message}</p>:undefined} lang={lang} rows={[
        {id:'seeds',label:L('種を買う','Buy seeds','たねを かう'),icon:<Sprout size={16}/>},
        {id:'pantry',label:L('食材を買う','Buy ingredients','ざいりょうを かう'),icon:<CookingPot size={16}/>},
        {id:'sell',label:L('持ち物を売る','Sell items','もちものを うる'),icon:<Coins size={16}/>},
        {id:'meals',label:L('料理を売る','Sell meals','りょうりを うる'),icon:<CookingPot size={16}/>},
        {id:'ship',label:L('作物を出荷','Ship crops','さくもつを しゅっか'),icon:<Sprout size={16}/>},
        {id:'harvest-board',label:L('島の旬だより','Island harvest board','しまの しゅんだより'),icon:<Sprout size={16}/>},
       ]}>{category=>category===0?
        <ul className="island-list">{CROP_IDS.map(id=><li key={id}>{CROP_CATALOG[id].names[lang]}<button data-farm-buy={id} onClick={()=>useFarm(s=>buyCropSeed(s,id))}>{L('種を買う','Buy seed','たねを かう')} · {CROP_CATALOG[id].seedPrice}</button></li>)}</ul>:
        category===1?<IslandPantryShelf state={state} lang={lang} onBuy={applyPantryPurchase}/>:
        category===3?<IslandMealSale state={state} lang={lang} itemName={item} onSell={applyMealSale}/>:
        category===4?<IslandProduceShippingPanel state={state} lang={lang} onApply={applyProduceShipment}/>:
        category===5?<IslandMarketHarvestBoard state={state} lang={lang} onApply={applyProduceShipment}/>:
        <ul className="island-list">{Object.entries(ISLAND_ITEMS).map(([id,meta])=>{
         const count=state.inventory[id as Item]??0;if(count<=0||isIslandDish(id)||id===UNASSESSED_FOSSIL||id==='studyDesk'||id===HOME_DINING_TABLE||id===HOME_BED_ITEM)return null;
         return <li key={id}>{item(id)} × {count}<button onClick={()=>{if(current.current)useResult(sellItem(current.current,id as Item));}}>{L('1個売る','Sell one','ひとつ うる')} · {meta.price}</button></li>;
        })}</ul>}</IslandFacilityMenu></div>
      </div>}
      {panel==='visitor'&&visitorChat&&<section data-island-lodge-visitor-dialogue={visitorChat}>
       <p><strong>{islandVisitorDialogue(visitorChat,lang).name}</strong></p>
       <p>{islandVisitorDialogue(visitorChat,lang).text}</p>
       {state&&!parkTour&&(()=>{
         const guest=hotelWalkerGuest(visitorChat);
         return guest!==undefined&&hotelParkBooking(state,guest)?<button type="button" data-hotel-park-invite onClick={beginHotelPark}>
           {L('一緒に公園へ行く','Walk to the park together','いっしょに こうえんへ いく')}</button>:null;
       })()}
       {state?.hotel&&(()=>{
         const guest=hotelWalkerGuest(visitorChat),day=getConditions(state).day;
         const tour=hotelCareRound(state.hotel.care,day);
         if(guest===undefined||state.hotel.day!==day||!state.hotel.stays.some(s=>s.guest===guest)||tour.ledger.guests.some(g=>g.guest===guest))return null;
         return <button type="button" data-hotel-welcome onClick={()=>{
           const result=actInHotelCare(tour.key,{kind:'welcome',guest,staff:state.hotel!.staff});
           setMessage(result==='done'?L('受付で案内の準備をしよう。','Prepare the tour at reception.','うけつけで あんないの じゅんびを しよう。'):
             L('案内を記録できませんでした。','The invitation was not saved.','あんないを きろく できなかったよ。'));
         }}>{L('展望テラスに誘う','Invite to the scenic terrace','テラスに さそう')}</button>;
       })()}
       <button type="button" data-island-lodge-visitor-close onClick={closeVisitorDialogue}>{L('会話を終える','End conversation','おはなしを おえる')}</button>
      </section>}
      {panel==='lunch'&&!touringStudio&&state&&<IslandLunchRoom state={state} lang={lang} lowQuality={lowQuality} sound={sound} studyOpen={Boolean(study||facilityNotesOpen)} onServe={serveLunchRoom} onBack={closeFacility}/>}
      {panel==='bakery'&&state&&<IslandBakery state={state} lang={lang} sound={sound} paused={Boolean(study||facilityNotesOpen)} lowQuality={lowQuality} onAction={actInBakery} onBack={closeFacility}/>}
      {panel==='consultation'&&state&&<IslandConsultation state={state} lang={lang} onStamp={stampConsultation} onBack={backFromCivicCounter}/>}
      {panel==='district'&&state&&<IslandDistrictPlanner state={state} lang={lang} history={districtHistory.current} onMove={moveDistrict} onBack={backFromCivicCounter}/>}
      {panel==='lodgeMove'&&state&&<IslandLodgeMove state={state} lang={lang} lowQuality={lowQuality} history={lodgeMoveHistory.current} onMove={moveBuiltLodge} onBack={backFromCivicCounter}/>}
      {panel==='lodge'&&state&&<IslandLodgeAtHall sound={sound} lang={lang} avatar={state.avatar} lowQuality={lowQuality} onExit={exitBuiltLodge}
       lodgeState={state} lodgePaused={Boolean(study||facilityNotesOpen)}
       guestStay={<IslandLodgeStayPanel lang={lang} receipt={islandLodgeStayReceipt(state,lodgeView)} latest={state.lodgeStay} history={state.lodgeStayHistory} onStay={stayAtBuiltLodge} souvenir={lodgePostcardOffer(state,lodgeView)} onSouvenir={takeLodgePostcard}/>}/>}
      {panel==='map'&&<>{festivalVenue&&FESTIVAL_VENUES[festivalVenue]&&(()=>{
       const venue=FESTIVAL_VENUES[festivalVenue],site=world.entities.find(e=>e.id===venue.id);
       return <aside className="island-home-upgrade" data-island-festival-venue={venue.id}><b>{venue.name[lang]}</b> ·
         {site?' '+(site.x+1)+', '+(site.z+1):L('この島ではまだ開いていません。','Not open on this island yet.','この しまでは まだ あいていないよ。')}
         <button type="button" onClick={()=>setPanel('festival')}>{panelTitle('festival')}</button>
       </aside>;
      })()}{state&&<IslandConstructionLesson state={state} lang={lang} view="map"/>}<details className="island-facility-legend">
       <summary>{L('東の施設エリア','East district','ひがしの しせつ エリア')}</summary>
       <p>{L('東の橋を渡り、入りたい建物の正面まで歩こう。','Cross the east bridge and walk to the front door.','ひがしの はしを わたり、たてものの まえまで あるこう。')}</p>
       <ul>{Object.entries(ISLAND_FACILITY_VISUAL).map(([id,place])=>{
        const door=islandFacilityDoor(world,id as IslandFacilityId);
        return door&&<li key={id} data-island-facility-marker={id}><span aria-hidden="true" style={{background:place.trim}}>{place.symbol}</span>{place.name[lang]} <small>{door.x+1}, {door.z+1}</small></li>;
       })}</ul>
      </details>{state&&!cast&&!dive&&<><button data-open-island-terrain-plan onClick={openTerrainPlan} disabled={!islandConstructionToolUnlocked(state.constructionTutorial,'terrainPlan')}><Shovel size={16}/>{panelTitle('terrainPlan')}</button><button data-open-island-paths onClick={openPaths} disabled={!islandConstructionToolUnlocked(state.constructionTutorial,'paths')}><Route size={16}/>{panelTitle('paths')}</button><button data-open-island-bridges onClick={openBridges} disabled={!islandConstructionToolUnlocked(state.constructionTutorial,'bridges')}><Route size={16}/>{panelTitle('bridges')}</button><button data-open-island-ponds onClick={openPonds} disabled={!islandConstructionToolUnlocked(state.constructionTutorial,'ponds')}><Route size={16}/>{panelTitle('ponds')}</button><button data-open-island-channel onClick={openChannel} disabled={!islandConstructionToolUnlocked(state.constructionTutorial,'channel')}><Shovel size={16}/>{panelTitle('channel')}</button><button data-open-island-outdoor onClick={openOutdoors} disabled={!islandConstructionToolUnlocked(state.constructionTutorial,'outdoor')}><Route size={16}/>{panelTitle('outdoor')}</button><button data-open-island-highlands onClick={openHighlands} disabled={!islandConstructionToolUnlocked(state.constructionTutorial,'highlands')}><Shovel size={16}/>{panelTitle('highlands')}</button></>}</>}
      {panel==='residents'&&<ul className="island-list">{residents.map(r=><li className="island-resident-roster-row" key={r.id}>
       <div><strong>{r.name}</strong><small>{scheduleLabel(r.schedule)} · {L('なかよし度','Friendship','なかよしど')} {state?residentFriendship(state,r.id).points:0}{state&&residentErrand(state,r.id)?.status==='accepted'?' · '+L('おつかい中','Errand active','おつかいちゅう'):''}</small></div>
       {phase==='field'&&state&&!cast&&!dive&&!state.bambooExpedition.active&&!state.voyages?.active&&
        <button type="button" data-island-resident-locate={r.id} onClick={()=>findResidentOnMap(r.id)}
         aria-label={L(r.name+'を地図で探す','Find '+r.name+' on the map',r.name+'を ちずで さがす')}>{L('地図で探す','Find on map','ちずで さがす')}</button>}
      </li>)}</ul>}
      {panel==='records'&&<>{known?<><p>{known.name} · {known.playerName}</p><p>{L('島コイン','Island coins','しまコイン')} {known.coins}</p><IslandLifeGuide state={known} lang={lang}/><IslandCareJournal state={known} lang={lang} editable={phase==='field'} hasCustomFlag={Boolean(customFlagPixels)} onAction={actOnCare}/><IslandCheckup state={known} lang={lang}/></>:<p>{L('島で暮らし始めると、ここに記録が残ります。','Your records appear after you start island life.','しまに すむと きろくが のこるよ。')}</p>}
       {phase==='field'&&<button onClick={()=>{if(save())setMessage(L('島を保存しました。','Island saved.','しまを ほぞんしたよ。'));}}><Save size={16}/>{L('島を保存する','Save island','しまを ほぞん')}</button>}</>}
      {panel==='settings'&&<div className="island-settings">
       {phase==='field'&&state&&<IslandHeroPicker lang={lang} value={state.avatar} onChange={avatar=>{
         if(!current.current)return;
         const next={...current.current,avatar};
         update(next);setSaveFailure(!persistActiveSlot(next));
       }}/>}
       <label><input type="checkbox" checked={lowQuality} onChange={e=>{setLowQuality(e.target.checked);try{localStorage.setItem(ISLAND_QUALITY_KEY,e.target.checked?'low':'normal');}catch{}}}/>{L('軽い画質にする','Performance mode','かるい がしつ')}</label>
       <label><input type="checkbox" checked={sound} onChange={e=>{if(e.target.checked)void audioService.unlockAudio();else stopResidentVoice();setSound(e.target.checked);}}/>{L('音楽と効果音','Music and sounds','おんがくと こうかおん')}</label>
       <p>{L('島の記録はこの端末に保存します。','The island is saved on this device.','しまの きろくは この たんまつに ほぞんします。')}</p>
      </div>}
    {state&&panel!=='learningBoard'&&(fullInterior?
     <IslandFacilityNotes><IslandLearningMissions key={panel} lang={lang} location={panel} ledger={state.learningMissions} enabled={!assignment} onSelect={showMissionPicker}/></IslandFacilityNotes>:
     <IslandLearningMissions key={panel} lang={lang} location={panel==='market'?'shop':panel} ledger={state.learningMissions} enabled={!assignment} onSelect={showMissionPicker}/>)}
    {fullInterior&&state&&<IslandFacilityNotebook open={facilityNotesOpen} onTarget={setNotesTarget} onClose={()=>setNotebookPanel(null)} title={inGuideHall?L('案内所','Resident services','あんないじょ'):panelTitle(panel)} lang={lang} coins={state.coins} energy={state.energy}/>}
    </IslandFacilityNotesTarget.Provider>
    </IslandDoorwayContext.Provider>
    </section>
   </div>}
   {missionPicker&&!assignment&&<IslandMissionPicker id={missionPicker} lang={lang} languageMode={languageMode} modeCorrectCounts={modeCorrectCounts} modeMasteryMap={modeMasteryMap}
     onClose={()=>setMissionPicker(undefined)} onChoose={next=>{setMissionStudy({id:missionPicker,choice:next});setMissionPicker(undefined);openStudy();}}/>}
   {study!==0&&state&&<IslandStudy key={study} choice={missionStudy?.choice??choice} assignment={assignment} languageMode={languageMode} energy={state.energy} problemOffset={studyOffset.current} onBack={finishStudy}
     onResult={result=>{
       const active=current.current;studyOffset.current++;
       if(result.correct&&active?.createdAt===state.createdAt&&active.seed===state.seed&&active.mode===state.mode){
         const mission=missionStudy&&!assignment?completeIslandMission(refillIslandEnergy(active),missionStudy.id,result):null;
         if(mission)commitMaterialOnly(mission);else earnEnergy();
       }
       onAnswerResult?.(result);
     }}/>}
 </section>;
}
