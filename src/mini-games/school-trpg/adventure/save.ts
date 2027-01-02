import {validCombatDiscipline,learnedPreparations} from './combatDiscipline';
import {validHomestead} from './homestead';
import {validBusinessAccounts} from './businessAccounts';
import {validMarketJournal} from './marketJournal';
import {validBeacons} from './dungeonBeacon';
import {validDungeonSupplies} from './dungeonSupply';
import {validDungeonSurveys} from './dungeonSurvey';
import {validDungeonWaymarks} from './dungeonWaymark';
import {validDungeonRecon} from './dungeonRecon';
import {ruinLayout,ruinFloor} from './ruinSystems';
import {validRevisits} from './dungeonRevisit';
import {heroVoiceFor,validFrontierHeroVoice} from './heroVoiceSettings';
import {validQualityMaterials} from './regionalMaterials';
import {validRegionalStories} from './regionalStories';
import {validRegionalExchanges} from './regionalExchange';
import {validCompanionRecord,validCompanionTravel,companionTrailResume} from './companionTravel';
import {validResidentCorrespondence} from './residentCorrespondence';
import {validOutposts} from './roadsideOutposts';
import {validShop} from './homeShop';
import {validLodging} from './homeLodging';
import {validHabitats} from './habitatRecovery';
import {validTutorial} from './clearingTutorialModel';
import {validWildlife,validWildlifeAtlas} from './wildlifeWatch';
import {validWeatherBulletin} from './weatherBulletin';
import {validWeatherStudy} from './weatherStudy';
import {validRiverRecord} from './riverCrossing';
import {validCityLand} from './cityProperty';
import { validServiceOutcome } from './gearService';
import {validCircleHistory} from './diningCircle';
import {validGuestContacts} from './marketGuests';
import {validCommunityCoops} from './communityCoop';
import {validRegionState} from './expeditionRegions';
import {validFurnitureDyes} from './furnitureDye';
import {validFurnitureOffsets} from './furnitureOffset';
import {validHomeVisits} from './homeVisits';
import {validResidentWish} from './residentWishes';
import {validPantryStock} from './pantry';
import {validFestivalHistory} from './festival';
import {validFreightRecord} from './trailFreight';
import {validRareRecord} from './rareHarvest';
import {validSubregionRecord} from './subregions';
import {validRouteRecord} from './routeSurvey';
import {validCache} from './cacheTrail';
import {validShelterRecord} from './shelter';
import {validTravelerRecord} from './traveler';
import {validEcologyRecord} from './ecology';
import {BIOMES} from './content';
import {validBattleResearch} from './combatResearch';
import {CALLING_PRACTICE_GOAL} from './callingPractice';
import {validApprenticeship} from './callingApprenticeship';
import {validLifePractice} from './lifePractice';
import {guardianTrophyRegion} from './guardianTrophies';
import {landmarkCell} from './landmarks';
import {validPlot,validTerrain,validWater,validWalls,validWallDecor,validRoomSettings} from './plot';
import {surfaceFloor,surfaceEncounterMembers,surfaceFoeIndex,surfaceFoeIndices,validTrailCell} from './outdoor';
import {
  SCHOOL_ADVENTURE_SAVE_KEY as KEY,
  SCHOOL_ADVENTURE_PENDING_KEY as PENDING,
} from '../schoolTrpgSave';
import {
  AFFIXES,
  CALLINGS,
  FOES,
  GOOD_IDS,
  IDEALS,
  MASTERWORKS,
  ORIGINS,
  RARITIES,
  STAT_IDS,
  WEAPONS,
} from './content';
import { SLOT_IDS } from './inventory';
import { MAX_MASTERY_USES } from './battleTechniques';
import { BUILDINGS, MAX_HOME_LEVEL } from './building';
import { newFieldwork, validFieldwork } from './fieldworkState';
import {validArtisanProgress} from './artisanOrders';
import {validCrops,validSeedBank} from './crops';
import {validHens} from './livestock';
import {validApiary} from './apiary';
import {validFacilityLedger} from './facilityEconomy';
import { ADDRESS_NAMES } from './frontierContent';
import { legacyFieldRules, newFrontier, twoHanded, validFieldRules, validFrontier } from './frontierState';
import { newJourney, validJourney } from './journeyState';
import { ADVENTURE_VERSION, DEATH_RULES, MAX_LIGHT, MAX_PARTY_SIZE, PORTRAIT_IDS, type Adventure } from './state';
import { addressKey, dayAt, hash, SIDE, floorKey, floorContains, floorBounds, cellPoint, neighbor, generateFloor, townAt, type Address } from './world';

export const ADVENTURE_SLOTS = 8;

type RecordBook = {
  schema: 'school-adventure';
  serial: number;
  checksum: number;
  slots: Adventure[];
};
const integer = (value: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) && value >= min && value <= max;
const validAddress = (address: Address) =>
  address &&
  typeof address.world === 'string' &&
  address.world.length > 0 &&
  address.world.length <= 28 &&
  Number.isSafeInteger(address.x) &&
  Number.isSafeInteger(address.y);

// Validate only the new layout records strictly; old records keep the exact
// legacy format and geometry, including previously visited floors.
function validExpandedDungeonRecords(s:Adventure){
 return Object.entries(s.floors??{}).every(([key,record])=>{
  if(!record||record.layoutVersion===undefined)return true;
  if(record.layoutVersion!==2)return false;
  const split=key.lastIndexOf('/'),place=s.knownTowns[key.slice(0,split)],depth=Number(key.slice(split+1));
  if(!place||!validAddress(place)||!Number.isSafeInteger(depth)||depth<1||key!==floorKey(place,depth)||depth>(s.deepest?.[addressKey(place)]??0)+1)return false;
  const base=generateFloor(place,depth,2),shortcut=ruinLayout(place,depth,base).shortcut,changes=s.frontier?.alterations?.[key];
  const possible=new Set([...base.open,...(shortcut>=0?[shortcut]:[])]);
  if(changes){
   if(!Array.isArray(changes.dug)||new Set(changes.dug).size!==changes.dug.length)return false;
   for(const cell of changes.dug){
    const p=cellPoint(cell),bounds=floorBounds(base);
    if(!floorContains(base,cell)||p.x<=0||p.y<=0||p.x>=bounds.width-1||p.y>=bounds.height-1||base.open.has(cell)||![0,1,2,3].some(d=>possible.has(neighbor(cell,d,bounds))))return false;
    possible.add(cell);
   }
  }
  if(changes?.patches&&Object.keys(changes.patches).some(k=>!possible.has(Number(k))))return false;
  if(!Array.isArray(record.seen)||!Array.isArray(record.cleared)||!Array.isArray(record.inspected))return false;
  if([record.seen,record.cleared,record.inspected].some(list=>new Set(list).size!==list.length||list.some(cell=>!Number.isInteger(cell)||!possible.has(cell))))return false;
  return record.cleared.every(cell=>Object.hasOwn(base.features,cell)&&record.seen.includes(cell))&&record.inspected.every(cell=>record.seen.includes(cell));
 });
}
function validSlot(slot: Adventure) {
  const c = slot?.character;
  if (
    !slot ||
    slot.version !== ADVENTURE_VERSION ||
    !validTutorial(slot) ||
    !validHomestead(slot) ||
    !validMarketJournal(slot) ||
    typeof slot.id !== 'string' ||
    !integer(slot.revision) ||
    !validAddress(slot.location) ||
    !validAddress(slot.homeGate) ||
    !integer(slot.lastMealAt, 0, slot.time) ||
    !integer(slot.defeats) ||
    !c ||
    typeof c.name !== 'string' ||
    (c.addressedAs !== undefined && !Object.hasOwn(ADDRESS_NAMES, c.addressedAs)) ||
    (c.voice!==undefined&&!validFrontierHeroVoice(c.voice)) ||
    !PORTRAIT_IDS.includes(c.portrait) ||
    !DEATH_RULES.includes(c.deathRule) ||
    (slot.fallenAt === null ? slot.hp <= 0 : c.deathRule !== 'permadeath' || !integer(slot.fallenAt, 0, slot.time) || slot.hp !== 0 || slot.delve !== null) ||
    !Object.hasOwn(CALLINGS, c.calling) ||
    !Object.hasOwn(ORIGINS, c.origin) ||
    !Object.hasOwn(IDEALS, c.ideal) ||
    !c.stats ||
    !STAT_IDS.every((id) => integer(c.stats[id], 1, 12))
  )
    return false;
  if (
    ![
      slot.time,
      slot.xp,
      slot.talent,
      slot.hp,
      slot.focus,
      slot.gold,
      slot.nextGear,
      slot.rng,
    ].every((v) => integer(v)) ||
    !integer(slot.level, 1) ||
    !validJourney(slot.journey, slot.time, validAddress) ||
    !validFieldwork(slot.fieldwork, dayAt(slot.time), validAddress) ||
    !integer(slot.inspiration, 0, 5) ||
    !integer(slot.fatigue, 0, 9) ||
    !slot.goods ||
    !GOOD_IDS.every((good) => integer(slot.goods[good])) ||
    !Array.isArray(slot.gear) ||
    !slot.gear.every(
      (gear) =>
        gear &&
        SLOT_IDS.includes(gear.slot) &&
        Object.hasOwn(RARITIES, gear.rarity) &&
        integer(gear.power, 1) &&
        (gear.serviced === undefined || gear.serviced === true) &&
        (gear.tempered === undefined || (!gear.masterwork && (gear.tempered === "reinforced" || (gear.tempered === "refitted" && !!gear.affix)))) &&
        (!gear.affix || Object.hasOwn(AFFIXES, gear.affix)) &&
        (!gear.masterwork || (Object.hasOwn(MASTERWORKS, gear.masterwork) && MASTERWORKS[gear.masterwork].slot === gear.slot)) &&
        (gear.slot !== 'weapon' || (gear.weapon && Object.hasOwn(WEAPONS, gear.weapon))),
    )
  )
    return false;
  if (
    !slot.gates ||
    !Object.values(slot.gates).every(validAddress) ||
    !slot.knownTowns ||
    !slot.knownTowns[addressKey(slot.location)] ||
    !validBusinessAccounts(slot) ||
    !validOutposts(slot,validAddress) ||
    !validRegionalStories(slot,validAddress) ||
    !validRegionalExchanges(slot,validAddress) ||
    !validQualityMaterials(slot,validAddress) ||
    !validFestivalHistory(slot.festivalHistory,slot.knownTowns,slot.time) ||
    !validFacilityLedger(slot.facilityLedger,slot.knownTowns,slot.lifePractice) ||
    !validCommunityCoops(slot.communityCoops,slot.knownTowns,slot.time,slot.defeats) ||
    !validGuestContacts(slot.guestContacts,slot.knownTowns,slot.time) ||
    !validCircleHistory(slot.circleHistory,slot.knownTowns,slot.time) ||
    !slot.floors ||
    !validExpandedDungeonRecords(slot) ||
    !validBeacons(slot,validAddress) ||
    !validDungeonSupplies(slot,validAddress) ||
    !validDungeonSurveys(slot,validAddress) ||
    !validDungeonWaymarks(slot,validAddress) ||
    !validDungeonRecon(slot,validAddress) ||
    !validRevisits(slot,validAddress) ||
    !slot.workshop ||
    !Object.entries(slot.workshop).every(([key,home]) => home && validCityLand(home,key,slot,validAddress) && (home.visits===undefined||Object.hasOwn(slot.knownTowns,key)&&validAddress(slot.knownTowns[key])&&addressKey(slot.knownTowns[key])===key&&validHomeVisits(home.visits,slot.knownTowns[key],slot.time,slot)) && (home.lodging===undefined||Object.hasOwn(slot.knownTowns,key)&&validAddress(slot.knownTowns[key])&&validLodging(home.lodging,slot.knownTowns[key],slot.time,home,slot.guestContacts)) && (home.shop===undefined||Object.hasOwn(slot.knownTowns,key)&&validAddress(slot.knownTowns[key])&&addressKey(slot.knownTowns[key])===key&&validShop(home.shop,slot.knownTowns[key],slot.time,home)) && (home.artisanOrder===undefined||Object.hasOwn(slot.knownTowns,key)&&validAddress(slot.knownTowns[key])&&addressKey(slot.knownTowns[key])===key&&validArtisanProgress(home.artisanOrder,slot.knownTowns[key],slot.time)) && integer(home.level, 1, MAX_HOME_LEVEL) &&
      validPlot(home.plot) && validFurnitureDyes(home.furnitureDyes,home.plot) && validFurnitureOffsets(home.furnitureOffsets,home.plot) && validTerrain(home.terrain,home.plot) && validWater(home.water,home.plot) && validWalls(home.walls,home) && validWallDecor(home.wallDecor,home) && validRoomSettings(home.roomSettings,home) && validApiary(home.apiary,slot.time) && validHens(home.hens,slot.time) && validCrops(home.crops,slot.time) && validSeedBank(home.seedBank,slot.time) && validPantryStock(home.pantry) && Array.isArray(home.planted) && home.planted.every((time) => integer(time)) &&
      (!home.additions || Object.entries(home.additions).every(([key, time]) =>
        Object.hasOwn(BUILDINGS, key) && typeof time === 'number' && integer(time, 0, slot.time)))) ||
    !slot.friends ||
    !Object.entries(slot.friends).every(([key,friend]) => friend &&
      validResidentWish(friend,key,slot.knownTowns,slot.time) &&
      (friend.travelMemory===undefined||validCompanionRecord(friend.travelMemory,key,friend,slot.knownTowns,slot.time,true)) &&
      (friend.memories === undefined || integer(friend.memories, 0, 2)) &&
      (friend.dispatchDay === undefined || integer(friend.dispatchDay, 1)) &&
      (friend.bondDay === undefined || integer(friend.bondDay)) &&
      (friend.dailyMoments === undefined || integer(friend.dailyMoments, 0, 7)) &&
      (friend.creature === undefined || integer(friend.creature, 0, FOES.length - 1))) ||
    !validResidentCorrespondence(slot,validAddress) ||
    !validLifePractice(slot.lifePractice,slot.time) ||
    !validApprenticeship(slot,validAddress) ||
    (slot.callingPractice !== undefined && !integer(slot.callingPractice,0,CALLING_PRACTICE_GOAL)) ||
    !validCombatDiscipline(slot) ||
    (slot.weaponTraining !== undefined &&
      (!slot.weaponTraining || Array.isArray(slot.weaponTraining) || typeof slot.weaponTraining !== 'object' ||
        Object.entries(slot.weaponTraining).some(([weapon, uses]) =>
          !Object.hasOwn(WEAPONS, weapon) || !integer(uses, 0, MAX_MASTERY_USES)))) ||
    !slot.deepest ||
    !slot.equipment ||
    !slot.exploredLandmarks ||
    !slot.townTales ||
    !slot.badges ||
    !slot.townWork ||
    !slot.counters ||
    !Array.isArray(slot.followers) ||
    slot.followers.length >= MAX_PARTY_SIZE ||
    new Set(slot.followers).size !== slot.followers.length ||
    !slot.followers.every((id) => typeof id === 'string' && Object.hasOwn(slot.friends, id)) ||
    !validCompanionTravel(slot) ||
    !Array.isArray(slot.fulfilled) ||
    !Array.isArray(slot.goals) ||
    !Array.isArray(slot.journal) || slot.journal.some(entry=>!validServiceOutcome(entry?.serviceOutcome))
  )
    return false;
  if(slot.journey.artisanExchange&&Object.values(slot.journey.artisanExchange).some(r=>!r||!Object.hasOwn(slot.knownTowns,addressKey(r.source))||(r.destination&&!Object.hasOwn(slot.knownTowns,addressKey(r.destination)))))return false;
  if(slot.journey.tasting&&Object.values(slot.journey.tasting).some(r=>!r||!Object.hasOwn(slot.knownTowns,addressKey(r.place))))return false;
  if (slot.journey.museum&&(slot.character.calling!=='scholar'||Object.values(slot.journey.museum.samples).some(sample=>sample&&
    (!Object.hasOwn(slot.knownTowns,addressKey(sample.place))||
      (sample.kind==='region'&&(!sample.region||(slot.regionHistory?.[sample.region]??0)<dayAt(Math.max(0,sample.at-1))))))))return false;
  if(slot.journey.bardStage&&(slot.character.calling!=='bard'||(slot.journey.bardStage.last&&(!Object.hasOwn(slot.knownTowns,addressKey(slot.journey.bardStage.last.place))||!Object.hasOwn(slot.friends,slot.journey.bardStage.last.listener)))))return false;
  if (!validRegionState(slot)) return false;
  if (!validFrontier(slot.frontier, slot.time, validAddress, slot.gear.map((gear) => gear.id), slot.followers,new Set(Object.entries(slot.floors).filter(([,record])=>record?.layoutVersion===2).map(([key])=>key)))) return false;
  if (slot.frontier.formulas&&Object.keys(slot.frontier.formulas).length&&(slot.character.calling!=='scholar'||!(slot.journey?.combatResearch?.insight?.length)))return false;
  if (slot.frontier.offhand !== null) {
    const paired = slot.gear.find((gear) => gear.id === slot.frontier.offhand);
    const main = slot.gear.find((gear) => gear.id === slot.equipment.weapon);
    if (paired?.slot !== 'weapon' || main?.id === paired.id || twoHanded(paired.weapon) || twoHanded(main?.weapon)) return false;
  }
  const freights=slot.fieldwork.freights;
  if(freights!==undefined&&(!freights||typeof freights!=='object'||Array.isArray(freights)||Object.entries(freights).some(([id,r])=>!Object.hasOwn(BIOMES,id)||!validFreightRecord(r!,id as keyof typeof BIOMES,slot.time,validAddress))))return false;
  if(!validWildlifeAtlas(slot.fieldwork.wildlifeAtlas,slot,validAddress))return false;
  const wildlife=slot.fieldwork.wildlife;
  if(wildlife!==undefined&&(!wildlife||typeof wildlife!=='object'||Array.isArray(wildlife)||Object.entries(wildlife).some(([id,r])=>!validWildlife(r!,id as keyof typeof BIOMES,slot,validAddress))))return false;
  const bulletins=slot.fieldwork.weatherBulletins;
  if(bulletins!==undefined&&(!bulletins||typeof bulletins!=='object'||Array.isArray(bulletins)||Object.entries(bulletins).some(([id,r])=>!validWeatherBulletin(r!,id as keyof typeof BIOMES,slot,validAddress))||new Set(Object.values(bulletins).map(r=>r!.through)).size!==Object.keys(bulletins).length))return false;
  const weatherStudies=slot.fieldwork.weatherStudies;
  if(weatherStudies!==undefined&&(!weatherStudies||typeof weatherStudies!=='object'||Array.isArray(weatherStudies)||Object.entries(weatherStudies).some(([id,r])=>!validWeatherStudy(r!,id as keyof typeof BIOMES,slot.time,validAddress))))return false;
  const rivers=slot.fieldwork.rivers;
  if(rivers!==undefined&&(!rivers||typeof rivers!=='object'||Array.isArray(rivers)||Object.entries(rivers).some(([id,r])=>!validRiverRecord(r!,id as keyof typeof BIOMES,slot.time,validAddress))))return false;
  if(slot.riverTrail!==undefined){const trail=slot.riverTrail,r=rivers?.[townAt(slot.location).biome];if(!trail||!validAddress(trail.location)||addressKey(trail.location)!==addressKey(slot.location)||!r||addressKey(r.place)!==addressKey(slot.location)||r.to!==trail.cell||typeof trail.event!=='boolean'||slot.delve||slot.regionExpedition||slot.surfaceTrip||slot.landmarkTrail||slot.ecologyTrail||slot.travelerTrail||slot.shelterTrail)return false;}
  const subregions=slot.fieldwork.subregions;
  if(subregions!==undefined&&(!subregions||typeof subregions!=='object'||Array.isArray(subregions)||Object.entries(subregions).some(([id,r])=>!validSubregionRecord(r!,id as keyof typeof BIOMES,slot.time,validAddress))))return false;
  const rare=slot.fieldwork.rarePatches;
  if(rare!==undefined&&(!rare||typeof rare!=='object'||Array.isArray(rare)||Object.entries(rare).some(([id,r])=>!Object.hasOwn(BIOMES,id)||!validRareRecord(r!,id as keyof typeof BIOMES,dayAt(slot.time),validAddress))))return false;
  const surveys=slot.fieldwork.routeSurveys;
  if(surveys!==undefined&&(!surveys||typeof surveys!=='object'||Array.isArray(surveys)||Object.entries(surveys).some(([id,r])=>!Object.hasOwn(BIOMES,id)||!validRouteRecord(r!,id as keyof typeof BIOMES,dayAt(slot.time),validAddress,slot))))return false;
  const caches=slot.fieldwork.caches;
  if(caches!==undefined&&(!caches||typeof caches!=='object'||Array.isArray(caches)||Object.entries(caches).some(([id,r])=>!Object.hasOwn(BIOMES,id)||!validCache(r!,id as keyof typeof BIOMES,dayAt(slot.time),validAddress,slot))))return false;
  const shelters=slot.fieldwork.shelters;
  if(shelters!==undefined&&(!shelters||typeof shelters!=='object'||Array.isArray(shelters)||Object.entries(shelters).some(([id,r])=>!Object.hasOwn(BIOMES,id)||!validShelterRecord(r!,id as keyof typeof BIOMES,dayAt(slot.time),slot.time,validAddress))))return false;
  if(slot.shelterTrail!==undefined){
   const trail=slot.shelterTrail,record=shelters?.[townAt(slot.location).biome];
   if(!trail||!validAddress(trail.location)||addressKey(trail.location)!==addressKey(slot.location)||!record||addressKey(record.place)!==addressKey(slot.location)||record.cell!==trail.cell||record.day!==trail.day||typeof trail.event!=='boolean'||slot.delve||slot.surfaceTrip||slot.landmarkTrail||slot.ecologyTrail||slot.travelerTrail)return false;
  }
  const travelers=slot.fieldwork.travelers;
  if(travelers!==undefined&&(!travelers||typeof travelers!=='object'||Array.isArray(travelers)||Object.entries(travelers).some(([id,r])=>!Object.hasOwn(BIOMES,id)||!validTravelerRecord(r!,id as keyof typeof BIOMES,dayAt(slot.time),validAddress))))return false;
  if(slot.travelerTrail!==undefined){
   const trail=slot.travelerTrail,record=travelers?.[townAt(slot.location).biome];
   if(!trail||!validAddress(trail.location)||addressKey(trail.location)!==addressKey(slot.location)||!record||addressKey(record.place)!==addressKey(slot.location)||record.cell!==trail.cell||record.day!==trail.day||typeof trail.event!=='boolean'||slot.delve||slot.surfaceTrip||slot.landmarkTrail||slot.ecologyTrail)return false;
  }
  const ecology=slot.fieldwork.ecology;
  if(ecology!==undefined&&(!ecology||typeof ecology!=='object'||Array.isArray(ecology)||Object.entries(ecology).some(([id,r])=>!Object.hasOwn(BIOMES,id)||!validEcologyRecord(r!,id as keyof typeof BIOMES,dayAt(slot.time),validAddress))))return false;
  if(!validHabitats(slot.fieldwork.habitats,slot,validAddress))return false;
  if(slot.ecologyTrail!==undefined){
   const trail=slot.ecologyTrail,record=ecology?.[townAt(slot.location).biome];
   if(!trail||!validAddress(trail.location)||addressKey(trail.location)!==addressKey(slot.location)||!record||addressKey(record.place)!==addressKey(slot.location)||record.cell!==trail.cell||record.day!==trail.day||typeof trail.event!=='boolean'||slot.delve||slot.surfaceTrip||slot.landmarkTrail)return false;
  }
  if(slot.landmarkTrail!==undefined&&(!slot.landmarkTrail||!validAddress(slot.landmarkTrail.location)||addressKey(slot.landmarkTrail.location)!==addressKey(slot.location)||slot.landmarkTrail.cell!==landmarkCell(slot)||typeof slot.landmarkTrail.event!=='boolean'||slot.delve||slot.surfaceTrip||!slot.fieldwork.landmarks?.[townAt(slot.location).biome]&&!companionTrailResume(slot)))return false;
  const trip=slot.surfaceTrip;
  if(trip!==undefined && (!trip || !validAddress(trip.location) || addressKey(trip.location)!==addressKey(slot.location) ||
    !validTrailCell(trip.cell) || !validTrailCell(trip.foeCell) || ![31,39,41,49].includes(surfaceFoeIndex(trip)) || !surfaceFloor(trip).open.has(surfaceFoeIndex(trip)) || typeof trip.event!=='boolean' || !integer(trip.day,1,dayAt(slot.time)) ||
    !integer(trip.template,0,FOES.length-1) || FOES[trip.template].warden ||
    FOES[trip.template].theme!==townAt(slot.location).biome || !surfaceFloor(trip).open.size))return false;
  if(trip){
    if(trip.foes!==undefined&&(!Array.isArray(trip.foes)||trip.foes.length<1||trip.foes.length>4||
      trip.foes.some(member=>!member||!validTrailCell(member.cell)||!integer(member.template,0,FOES.length-1)||
        FOES[member.template].warden||FOES[member.template].theme!==townAt(slot.location).biome)))return false;
    const members=surfaceEncounterMembers(trip),indices=surfaceFoeIndices(trip),arena=surfaceFloor(trip).open;
    if(members[0].template!==trip.template||members[0].cell!==trip.foeCell||
      new Set(indices).size!==members.length||indices.some(i=>i===40||!arena.has(i)))return false;
  }
  if(slot.surfaceClears!==undefined && (!slot.surfaceClears || typeof slot.surfaceClears!=='object' || Array.isArray(slot.surfaceClears) ||
    Object.entries(slot.surfaceClears).some(([key,day])=>key.length>90||!integer(day,1,dayAt(slot.time)))))return false;
  const d = slot.delve;
  if (!d) return d === null;
  const e = d.encounter;
  if(trip && !d.surface)return false;
  if(d.surface!==undefined && (d.surface!==true || !trip || d.floor!==1 || !e || e.guardian || e.bound || !Array.isArray(e.enemies) ||
    e.enemies.length!==surfaceEncounterMembers(trip).length ||
    surfaceEncounterMembers(trip).some((member,i)=>e.enemies[i]?.template!==member.template) || !surfaceFloor(trip).open.has(d.cell)))return false;
  if(d.surface&&trip&&e?.tactics){
    const arena=surfaceFloor(trip).open, occupied=new Set([d.cell]);
    if(!Array.isArray(e.tactics.cells)||e.tactics.cells.length!==e.enemies.length||
      e.tactics.cells.some((cell,i)=>{
        if(!arena.has(cell))return true;
        if(e.enemies[i].hp<=0)return false;
        if(occupied.has(cell))return true;
        occupied.add(cell);return false;
      }))return false;
    if(e.tactics.party&&Object.values(e.tactics.party).some(cell=>!arena.has(cell)))return false;
  }
  const modern=!d.surface&&slot.floors[floorKey(slot.location,d.floor)]?.layoutVersion===2;
  const modernFloor=modern?ruinFloor(slot.location,d.floor,slot.fieldwork.circuits[floorKey(slot.location,d.floor)]?.mode,2):undefined;
  if(modernFloor)for(const cell of slot.frontier.alterations[floorKey(slot.location,d.floor)]?.dug??[])modernFloor.open.add(cell);
  const validCell=(cell:number)=>modernFloor?Number.isInteger(cell)&&modernFloor.open.has(cell):integer(cell,0,SIDE*SIDE-1);
  if(modernFloor&&(!validCell(d.cell)||(d.previous!==null&&!floorContains(modernFloor,d.previous))||e&&!validCell(e.cell)))return false;
  const positions = e?.tactics?.party;
  if (positions !== undefined) {
    if (!positions || Array.isArray(positions) || typeof positions !== 'object' ||
      !Array.isArray(e?.tactics?.cells) || (e.allies !== undefined && !Array.isArray(e.allies))) return false;
    const cells = new Set([d.cell, ...e.tactics.cells.filter((_, at) => (e.enemies?.[at]?.hp ?? 0) > 0)]);
    for (const [id, cell] of Object.entries(positions)) {
      if (!slot.followers.includes(id) || !validCell(cell)) return false;
      if (e?.allies?.some((ally) => ally?.id === id && ally.hp <= 0)) continue;
      if (cells.has(cell)) return false;
      cells.add(cell);
    }
  }
  return (
    integer(d.floor, 1) &&
    integer(d.direction, 0, 3) &&
    validCell(d.cell) &&
    integer(d.light, 0, MAX_LIGHT) &&
    integer(d.threat) &&
    (e === null ||
      (integer(e.turn, 1) && validBattleResearch(e) &&
        (e.supportAlly===undefined || (typeof e.supportAlly==='string' && e.tactics?.movement!==undefined && Array.isArray(e.allies) && e.allies.some(ally=>ally?.id===e.supportAlly) && slot.followers.includes(e.supportAlly))) &&
        (e.preparedTurn===undefined || (!!e.tactics && e.preparedTurn===e.turn && learnedPreparations(slot).length>0)) &&
        (e.rescueUsed===undefined || (e.rescueUsed===true && !!e.allies?.length)) &&
        (e.callingPractice===undefined || e.callingPractice==="performed" || (e.callingPractice==="bonus"&&slot.callingPractice===CALLING_PRACTICE_GOAL)) &&
        (e.guardianCountered===undefined||(e.guardianCountered===true&&e.guardian===true&&e.bound===true&&!d.surface&&Array.isArray(e.enemies)&&e.enemies.length===1&&
          guardianTrophyRegion(e.enemies[0]?.template)!==undefined&&(slot.journey.bestiary[e.enemies[0].template]?.signatureCounters??0)>0)) &&
        (e.allies === undefined ||
          (Array.isArray(e.allies) &&
            new Set(e.allies.map((ally) => ally?.id)).size === e.allies.length &&
            e.allies.every((ally) => ally && slot.followers.includes(ally.id) && integer(ally.max, 1) && integer(ally.hp, 0, ally.max)))) &&
        Array.isArray(e.enemies) &&
        e.enemies.length >= 1 &&
        (e.tactics === undefined || (e.tactics && Array.isArray(e.tactics.cells) && e.tactics.cells.length === e.enemies.length &&
          e.tactics.cells.every(validCell) &&
          (e.tactics.movement===undefined || ((modern || (d.surface && e.tactics.elevation===true)) && integer(e.tactics.movement,0,3))) &&
          (e.tactics.elevation===undefined||(e.tactics.elevation===true&&(d.surface||modern))) &&
          (e.tactics.aim === null || integer(e.tactics.aim, 0, e.enemies.length - 1)) &&
          (e.tactics.linked === undefined || (e.tactics.linked && integer(e.tactics.linked.foe, 0, e.enemies.length - 1) && integer(e.tactics.linked.until))))) &&
        e.enemies.every(
          (foe) =>
            integer(foe.template, 0, FOES.length - 1) && integer(foe.hp) && integer(foe.max, 1) &&
            (foe.pinnedUntil === undefined || integer(foe.pinnedUntil, 1, e.turn + 1)) &&
            (foe.markedUntil === undefined || integer(foe.markedUntil, 1, e.turn + 3)),
        )))
  );
}

function migrateSlot(entry: unknown): Adventure | null {
  if (!entry || typeof entry !== 'object' || !('version' in entry)) return null;
  let original = entry as Adventure;
  // A malformed or newer optional voice payload cannot make an otherwise
  // valid adventure unreadable. Old slots remain byte-for-byte unchanged.
  if(original.character?.voice!==undefined){
    const character={...original.character};
    if(validFrontierHeroVoice(character.voice))character.voice=heroVoiceFor(character);
    else delete character.voice;
    original={...original,character};
  }
  const slot = original.goods && (['honey','egg','vegetable','berry'].some(good=>!Object.hasOwn(original.goods,good))) ? {...original,goods:{honey:0,egg:0,vegetable:0,berry:0,...original.goods}} : original;
  const previousRules = validFieldRules(slot.character?.fieldRules) ? slot.character.fieldRules : legacyFieldRules();
  if (entry.version === 4) return { ...slot, version: ADVENTURE_VERSION, frontier: newFrontier(slot.location, slot.time, undefined, undefined, previousRules) };
  if (entry.version === 3) return { ...slot, version: ADVENTURE_VERSION, frontier: newFrontier(slot.location, slot.time, undefined, undefined, previousRules), fieldwork: newFieldwork() };
  if (entry.version === 2) return { ...slot, version: ADVENTURE_VERSION, frontier: newFrontier(slot.location, slot.time, undefined, undefined, previousRules), journey: newJourney(), fieldwork: newFieldwork() };
  if (entry.version !== 1) return slot;
  return {
    ...slot,
    version: ADVENTURE_VERSION,
    journey: newJourney(),
    fieldwork: newFieldwork(),
    frontier: newFrontier(slot.location, slot.time, undefined, undefined, previousRules),
    character: { ...slot.character, deathRule: 'return-town' },
    lastMealAt: slot.time,
    fallenAt: null,
    defeats: 0,
    goods: { meat: 0, strongTonic: 0, fieldKit: 0, ...slot.goods },
  };
}

function decode(raw: string | null): RecordBook | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as RecordBook;
    if (
      data.schema !== 'school-adventure' ||
      !integer(data.serial) ||
      !Array.isArray(data.slots) ||
      data.slots.length > ADVENTURE_SLOTS ||
      hash(JSON.stringify(data.slots)) !== data.checksum
    )
      return null;
    const slots = data.slots.map(migrateSlot).filter((slot): slot is Adventure => slot !== null && validSlot(slot));
    return slots.length === data.slots.length ? { ...data, slots } : null;
  } catch {
    return null;
  }
}

function read(storage: Storage) {
  const saved = decode(storage.getItem(KEY));
  const pending = decode(storage.getItem(PENDING));
  return pending && (!saved || pending.serial > saved.serial) ? pending : saved;
}

export function loadAdventures(): Adventure[] {
  if (typeof window === 'undefined') return [];
  try {
    return read(window.localStorage)?.slots ?? [];
  } catch {
    return [];
  }
}

function write(storage: Storage, slots: Adventure[], serial: number) {
  const book: RecordBook = {
    schema: 'school-adventure',
    serial,
    slots,
    checksum: hash(JSON.stringify(slots)),
  };
  const raw = JSON.stringify(book);
  storage.setItem(PENDING, raw);
  try {
    storage.setItem(KEY, raw);
  } catch {
    // The complete pending copy remains recoverable if the durable write fails.
    return;
  }
  storage.removeItem(PENDING);
}

export type SaveResult = 'saved' | 'changed' | 'full' | 'unavailable';
export function saveAdventure(slot: Adventure, expectedRevision: number | null): SaveResult {
  if (typeof window === 'undefined') return 'unavailable';
  try {
    const storage = window.localStorage;
    const book = read(storage);
    const slots = book?.slots ?? [];
    const previous = slots.find((entry) => entry.id === slot.id);
    if ((previous?.revision ?? null) !== expectedRevision || (previous?.fallenAt != null && previous.fallenAt !== slot.fallenAt)) return 'changed';
    if (!previous && slots.length >= ADVENTURE_SLOTS) return 'full';
    if (!validSlot(slot)) return 'unavailable';
    write(
      storage,
      [slot, ...slots.filter((entry) => entry.id !== slot.id)],
      (book?.serial ?? 0) + 1,
    );
    return 'saved';
  } catch {
    return 'unavailable';
  }
}

export function deleteAdventure(id: string) {
  try {
    const storage = window.localStorage;
    const book = read(storage);
    if (!book) return true;
    write(
      storage,
      book.slots.filter((slot) => slot.id !== id),
      book.serial + 1,
    );
    return true;
  } catch {
    return false;
  }
}
