import {observeMarket,recordMarketTrade} from './marketJournal';
import {regionWorkMarketSaving} from './expeditionRegions';
import {materialGatherReady,separateMaterial,materialMatches,consumeMaterial,returnMaterial} from './regionalMaterials';
import {recordApprenticeship} from './callingApprenticeship';
import {applyHomeShop,activeShopBuyer} from './homeShop';
import {applyHomeLodging,lodgingOccupied} from './homeLodging';
import {applyArtisanExchange} from './artisanExchange';
import {applyDiningCircle} from './diningCircle';
import {applyMarketGuest} from './marketGuests';
import {applyWarehouse} from './townWarehouse';
import {buyCityLand,cityLandPrice} from './cityProperty';
import {applyTownTourism} from './townTourism';
import {CIVIC_SERVICES,civicServiceSaving,useCivicService} from './civicService';
import {civicRoadActive} from './civicRoad';
import {applyPublicProject,markCivicReliefRoad,publicReliefSaving,publicSupplySaving} from './publicWorks';
import {applyCommunityCoop} from './communityCoop';
import {earnLifePractice,lifePracticeMastered,LIFE_PRACTICE,type PracticeActivity,consumeDailyPracticeBonus} from './lifePractice';
import {applyFurnitureDye} from './furnitureDye';
import {adjustFurnitureOffset} from './furnitureOffset';
import {homeVisit,VISIT_KINDS,VISIT_NAMES} from './homeVisits';
import {roomComfort,studyPlan,STUDY_FOCUS,COMFORT_REST_HOURS,ORDINARY_BED_HOURS,COMFORT_MEAL_BONUS} from './roomComfort';
import { residentWish, wishReady, wishHasGoods, residentProject, projectOperation, projectHasGoods } from './residentWishes';
import {applyResidentCorrespondence} from './residentCorrespondence';
import {householdSpots} from './household';
import {pantryCapacity} from './pantry';
import {festivalAvailable} from './festival';
import {preparedShelterRoute,consumeShelterRoute} from './shelter';
import {CROP_TYPES,CROP_SPEC,SEED_TRAITS,SEED_TRAIT,SEED_SELECTION_COST,canSelectSeed,cropAssigned,cropCanSow,cropFacilities,cropPlan,cropYield} from './crops';
import {artisanOffer,artisanRoom,artisanStation,WORKSTATIONS} from './artisanOrders';
import {henFacilities,henComfort,henPlan,HEN_PRICE} from './livestock';
import {apiaryFacilities,apiaryPlan} from './apiary';
import {editWallDecor,stampRoomBlueprint,buildWallPerimeter,layFloorArea,editPlot,editTerrain,editWater,editEdgeWall,editRoomSetting,propFor,moveFurniture,finishYard,expandYard,YARD_EXPANSION_PRICE,LARGE_YARD_COST,nextEstateSide,yardSide,ESTATE_EXPANSION_COST} from './plot';
import { TALES, type Boon } from './tales';
import { recordFacility } from './facilityEconomy';
import { HOUSE_MATERIALS, MAX_HOME_LEVEL, BLUEPRINTS, blueprint, buildImprovement, fabricate, hasImprovement } from './building';
import { relicPower, regionalMastery } from './journeyState';
import { seasonAt } from './journeyContent';
import { FOOD_GOODS, MEALS, mealEffect, mealRecipe, type MealId } from './provisions';
import { ALL_MOMENTS, momentBit, residentDialogue, residentMoment } from './residentJournal';
import { BOND_STORIES } from './bondStories';
import { alliesWith, changeStanding, standing } from './factions';
import { fieldCondition, fieldRecipeBonus, fieldSkill, travelLoad, twoHanded } from './frontierState';
import { surveySite } from './frontierWorld';
import {
  BIOMES,
  GOODS,
  GOOD_IDS,
  type Goods,
  RECIPES,
  RESIDENT_ROLES,
  STAT_IDS,
  type Recipe,
  type Good,
  type Slot,
  type Stat,
  type Text,
} from './content';
import { adjustGearCaps, forgeGear, gearName, gearValue, SLOT_IDS } from './inventory';
import { temperGear } from './gearTempering';
import { serviceGear } from './gearService';
import { quickSalvageOre, recoverGear } from './gearSalvage';
import {
  advance,
  MAX_LIGHT,
  MAX_PARTY_SIZE,
  missedMeals,
  awardExperience,
  awardInspiration,
  consumeFieldRecipe,
  equipped,
  maxFocus,
  maxHp,
  note,
  recover,
  rollCheck,
  spendGoods,
  succeeded,
  worldCode,
  type Action,
  type ActiveMission,
  type Adventure,
  type LifeActivity,
} from './state';
import {
  addressKey,
  atOffset,
  dayAt,
  floorKey,
  hash,
  hourAt,
  isNight,
  missionsAt,
  residentPresent,
  residentRoutine,
  HOURS_PER_DAY,
  residentsAt,
  roadBetween,
  sameAddress,
  townAt,
  weatherIndexAt,
  type Address,
  type Resident,
} from './world';

export const ACTIVITIES: Record<LifeActivity, { name: Text; stat: Stat; hours: number }> = {
  work: { name: ['町で働く', 'Work a shift', 'まちで はたらく'], stat: 'might', hours: 4 },
  gather: { name: ['採集する', 'Gather materials', 'さいしゅうする'], stat: 'finesse', hours: 2 },
  fish: { name: ['釣りをする', 'Go fishing', 'つりをする'], stat: 'finesse', hours: 2 },
  practice: {
    name: ['研究・修練', 'Research and train', 'けんきゅう・しゅうれん'],
    stat: 'insight',
    hours: 3,
  },
  survey: {
    name: ['名所を調べる', 'Survey a landmark', 'めいしょを しらべる'],
    stat: 'insight',
    hours: 2,
  },
  performance: {
    name: ['広場で演奏', 'Perform in the square', 'ひろばで えんそう'],
    stat: 'presence',
    hours: 3,
  },
  forage: {
    name: ['野辺で食材探し', 'Forage for food', 'しょくざいを さがす'],
    stat: 'insight',
    hours: 2,
  },
};
export const localBoon = (s: Adventure): Boon | undefined =>
  s.townTales[addressKey(s.location)]?.boon;
export const INN_MEAL_PRICE = CIVIC_SERVICES.meal.base;
export const INN_REST_PRICE=CIVIC_SERVICES.lodging.base;
export const innMealPrice=(s:Adventure)=>INN_MEAL_PRICE-civicServiceSaving(s,'meal');
export const innRestPrice=(s:Adventure)=>INN_REST_PRICE-civicServiceSaving(s,'lodging');
export const activityHours = (s: Adventure, base: number) => base + Math.min(2, missedMeals(s));
export const ownDwelling = (s: Adventure) => s.workshop[addressKey(s.location)];
// Defer this call: cityProperty also uses engine/state/plot imports, and a
// direct assignment snapshots an incompletely initialized binding in some bundles.
export function homePrice(s:Adventure){return cityLandPrice(s);}
export const nextHarvest = (s: Adventure) =>
  ownDwelling(s)?.planted.filter((time) => s.time >= time).length ?? 0;

export function gardenFacilities(s:Adventure){
  const ids=new Set(ownDwelling(s)?.plot?.map(stack=>propFor(stack.at(-1)??-1)?.id));
  const stations=WORKSTATIONS;
  const recipes=(Object.keys(stations) as Recipe[]).filter(id=>ids.has(stations[id]));
  return {tray:ids.has(10000056),stall:ids.has(10000040),recipes};
}

function marketQuote(s: Adventure, good: Good) {
  const region = townAt(s.location).biome;
  const biome = BIOMES[region];
  const favor = standing(s, region);
  const base =
    GOODS[good].price +
    (biome.local === good ? -2 : 0) +
    (FOOD_GOODS.includes(good) ? seasonAt(s.time).food : 0) +
    (hash(addressKey(s.location) + good + dayAt(s.time)) % 3);
  const tradeFriend = residentsAt(s.location).find((r) => r.role === 'broker');
  const discount = tradeFriend && (s.friends[tradeFriend.id]?.trust ?? 0) >= 4 ? 1 : 0;
  const buy = Math.max(2, base - discount - (localBoon(s) === 'trade' ? 2 : 0) -
    Number(favor >= 3) - Number(favor >= 7) + Number(favor <= -3));
  const sell = Math.max(1, Math.min(buy - 1, Math.floor(base * 0.57)));
  const saving = publicSupplySaving(s,good,buy,sell);
  const reliefSaving=publicReliefSaving(s,good,buy-saving,sell);
  const regionSaving=regionWorkMarketSaving(s,good,buy-saving-reliefSaving,sell);
  return {buy:buy-saving-reliefSaving-regionSaving,sell,saving,reliefSaving,regionSaving};
}

export const marketPrice = (s:Adventure,good:Good,sell:boolean)=>sell?marketQuote(s,good).sell:marketQuote(s,good).buy;
export const marketPublicSaving = (s:Adventure,good:Good)=>marketQuote(s,good).saving;
export const marketRegionSaving=(s:Adventure,good:Good)=>marketQuote(s,good).regionSaving;
export const marketReliefSaving = (s:Adventure,good:Good)=>marketQuote(s,good).reliefSaving;

const supplyOrders:Record<keyof typeof BIOMES,[Good,Text]>={
 academy:['grain',['学園食堂','Campus canteen','がくえんしょくどう']],
 grove:['herb',['森の薬局','Forest apothecary','もりの やっきょく']],
 coast:['fish',['浜の干物店','Dried fish shop','はまの ひものてん']],
 alpine:['timber',['峠の薪小屋','Pass woodshed','とうげの まきごや']],
 ember:['ore',['谷の鍛冶場','Valley forge','たにの かじば']],
 sky:['grain',['空港の弁当店','Skyport lunch shop','くうこうの べんとうてん']],
};
export function supplyOrder(s:Adventure){
 const [good,name]=supplyOrders[townAt(s.location).biome];
 const stall=gardenFacilities(s).stall;
 return {good,name,stall,hours:stall?1:2,price:marketPrice(s,good,true)+4,
   unlocked:!!s.exploredLandmarks[addressKey(s.location)]};
}

// Each pair goes with the local specialty. Alternate the request at midnight.
const extras:Record<keyof typeof BIOMES,[Good,Good]>={
 academy:['fish','herb'], grove:['timber','grain'], coast:['timber','herb'],
 alpine:['ore','grain'], ember:['timber','fish'], sky:['herb','fish'],
};
export function dailyBundle(s:Adventure){
 const key=addressKey(s.location);
 const day=dayAt(s.time);
 const id=key+'/board/'+day+'/wingpost';
 const order=supplyOrder(s);
 const extra=extras[townAt(s.location).biome][(day+hash(key))%2];
 return {...order,id,extra,claimed:s.fulfilled.includes(id),price:order.price+marketPrice(s,extra,true)+3};
}

const stallFavorites:Record<keyof typeof BIOMES,[Recipe,Recipe]>={
 academy:['ration','seed'],grove:['seed','tonic'],coast:['ration','lantern'],
 alpine:['lantern','tonic'],ember:['tonic','ration'],sky:['seed','lantern'],
};

export function stallMarket(s:Adventure){
 const day=dayAt(s.time);
 const key=addressKey(s.location);
 const id=key+'/board/'+day+'/processed';
 const pair=stallFavorites[townAt(s.location).biome];
 const featured=pair[(day+hash(key))%2];
 const claimed=s.fulfilled.includes(id);
 const offers=(Object.keys(RECIPES) as Recipe[]).map(good=>{
   const bonus=good===featured&&!claimed?4:0;
   const price=marketPrice(s,good,true)+bonus;
   const materials=Object.entries(RECIPES[good].cost).reduce((sum,[item,n])=>
     sum+marketPrice(s,item as Good,true)*Number(n),0);
   const yieldCount=workshopYield(s,good);
   // The premium only applies to the first item of a batch.
   const difference=(price-bonus)*yieldCount+bonus-materials;
   return {good,bonus,price,difference,yieldCount};
 });
 return {id,featured,claimed,offers};
}

function recordBoardJob(s:Adventure,id:string){
 const today='/board/'+dayAt(s.time)+'/';
 s.fulfilled.unshift(id);
 s.fulfilled=s.fulfilled.filter(key=>typeof key==='string'&&key.includes(today));
}

/** One facility shift per trusted local friend each day: deliveries, harvests, production or sales. */
export function courierShifts(s:Adventure){
 return residentsAt(s.location).flatMap(person=>{
   const friend=s.friends[person.id];
   if(!friend||friend.trust<4||s.followers.includes(person.id))return [];
   for(let time=s.time;time<s.time+2*HOURS_PER_DAY;time++){
     if(friend.dispatchDay!==dayAt(time)&&residentRoutine(person,time).working)
       return [{person,time}];
   }
   return [];
 });
}

export function travelHours(s: Adventure, to: Address) {
  const road = roadBetween(s.location, to);
  return Math.max(1, activityHours(s,
    2 + road.hours + Number(isNight(s.time)) +
    seasonAt(s.time).travel -
    relicPower(s, 'coast') - mealEffect(s, 'travel') +
    Number(weatherIndexAt(to, s.time) === 1) -
    Number(localBoon(s) === 'roads') -
    Number(hasImprovement(s, 'watchtower')) - Number(alliesWith(s, townAt(s.location).biome)) + travelLoad(s) -
    Number(fieldSkill(s, 'wayfinding')) - Number(fieldCondition(s, 'wing')) - Number(fieldRecipeBonus(s, 'road')) * 2 + Number(fieldCondition(s, 'lost')) * 2 - (preparedShelterRoute(s,to)?.discount??0) - Number(civicRoadActive(s,to))));
}

function arrive(s: Adventure, to: Address, time: number, material?: Good) {
  const key = addressKey(to);
  const visited = Object.hasOwn(s.knownTowns, key);
  if (!visited && material) {
    s.goods[material]++;
    note(s, ['街道で' + GOODS[material].name[0] + 'を拾った。', 'You find ' + GOODS[material].name[1] + ' along the road.'], 'good');
  }
  s.location = to;
  s.knownTowns[key] = to;
  advance(s, time);
  s.fatigue = Math.min(9, s.fatigue + 1);
  const town = townAt(to);
  note(s, [`${town.name[0]}に到着した。`, `You arrive in ${town.name[1]}.`]);
  if (!visited) {
    if (s.character.ideal === 'discovery') awardInspiration(s);
    awardExperience(s, 2);
  }
}
function workCount(s: Adventure, count = 1) {
  const key = addressKey(s.location);
  s.townWork[key] = (s.townWork[key] ?? 0) + count;
  s.counters.jobs += count;
}
export function canActivity(s: Adventure, activity: LifeActivity) {
  return activity === 'survey'
    ? !s.exploredLandmarks[addressKey(s.location)]
    : activity === 'gather' || activity === 'forage' || activity === 'fish'
      ? s.lastGather?.location !== addressKey(s.location) || s.time - s.lastGather.time >= 4
      : true;
}
function recordLifePractice(s:Adventure,activity:PracticeActivity,day:number){
  recordApprenticeship(s,activity,day);
  if(earnLifePractice(s,activity,day))note(s,[
    `${LIFE_PRACTICE[activity].name[0]}の実践を修めた！ 次の成功から ${LIFE_PRACTICE[activity].reward[0]}`,
    `${LIFE_PRACTICE[activity].name[1]} mastered! From the next success: ${LIFE_PRACTICE[activity].reward[1]}`],'good');
}
function recordMerchantSale(s:Adventure){
  const day=dayAt(s.time);
  if(consumeDailyPracticeBonus(s,'merchant',day)){
    awardExperience(s,2);
    note(s,['商人の熟練：今日の初売却で経験＋2。','Merchant mastery: +2 XP on today’s first sale.','しょうにんの じゅくれん：きょうの はじめの ばいきゃくで けいけん＋2。'],'good');
  }
  recordLifePractice(s,'merchant',day);
}
function life(s: Adventure, activity: LifeActivity, separate=false) {
  if (!Object.hasOwn(ACTIVITIES, activity) || !canActivity(s, activity)) return false;
  const town = townAt(s.location);
  const biome = BIOMES[town.biome];
  const { stat, hours } = ACTIVITIES[activity];
  const outside = ['gather', 'fish', 'forage', 'survey'].includes(activity);
  const dc =
    9 +
    biome.risk +
    Number(isNight(s.time) && activity !== 'performance') +
    (outside && weatherIndexAt(s.location, s.time) === 1 ? 2 : 0);
  const check = rollCheck(s, stat, dc);
  const success = succeeded(check);
  const excellent = check.outcome === 'critical';
  const practiceDay=dayAt(s.time),gatherAt=s.time;
  const learnedBonus=Number(success&&lifePracticeMastered(s,activity));
  const tone = success ? 'good' : 'risk';
  advance(s, activityHours(s, hours));
  s.fatigue = Math.min(9, s.fatigue + (activity === 'work' ? 2 : 1));
  if (activity === 'gather' || activity === 'fish' || activity === 'forage') {
    const good =
      activity === 'fish'
        ? 'fish'
        : activity === 'forage'
          ? biome.local === 'fish'
            ? 'fish'
            : 'grain'
          : biome.local;
    const season = seasonAt(s.time);
    const amount = 1 + Number(success) + Number(excellent) + Number(localBoon(s) === 'garden') +
      (activity === 'fish' ? season.fish : season.gather) + relicPower(s, 'grove') + mealEffect(s, 'gather') +
      Number(equipped(s, 'coat')?.masterwork === 'groveVest') + learnedBonus;
    s.goods[good] += amount;
    const extra = activity === 'gather' ? good === 'ore' ? 'timber' :
      hash(addressKey(s.location) + '/supply/' + dayAt(s.time)) % 2 ? 'timber' : 'ore' : undefined;
    if (extra) s.goods[extra] += 1 + Number(success);
    if (s.character.calling === 'naturalist') s.goods.herb++;
    if (activity === 'forage' && fieldSkill(s, 'herbalism')) s.goods.herb++;
    s.lastGather = { location: addressKey(s.location), time: s.time };
    if(separate&&activity==='gather'&&success)separateMaterial(s,town.biome,gatherAt,excellent?2:1,amount);
    note(
      s,
      [
        `${GOODS[good].name[0]}を${amount}手に入れた。${extra ? ' ' + GOODS[extra].name[0] + ' ×' + (1 + Number(success)) : ''}`,
        `Collected ${amount} × ${GOODS[good].name[1]}.${extra ? ' ' + GOODS[extra].name[1] + ' ×' + (1 + Number(success)) : ''}`,
      ],
      tone,
      check,
    );
  } else if (activity === 'survey') {
    const landmark = town.landmark;
    if (success) {
      s.exploredLandmarks[addressKey(s.location)] = true;
      s.counters.landmarks++;
      if (fieldSkill(s, 'wayfinding')) {
        const next = surveySite(s.location).sequel;
        s.frontier.rumors[addressKey(next)] = next;
      }
      s.goods.relic += 1 + Number(excellent) + learnedBonus;
      awardInspiration(s);
      note(
        s,
        [
          `${landmark[0]}で忘れられた記録を見つけた。`,
          `You find a forgotten record at ${landmark[1]}.`,
        ],
        'good',
        check,
      );
    } else {
      note(
        s,
        [
          `${landmark[0]}の痕跡は薄い。時間を改めて再調査できる。`,
          `The trace at ${landmark[1]} is faint. Come back for another look.`,
        ],
        'risk',
        check,
      );
    }
  } else if (activity === 'practice') {
    if (success) {awardInspiration(s); if(learnedBonus)awardInspiration(s);}
    note(
      s,
      ['読み書きと修練に時間を使った。', 'You spend time studying and training.'],
      tone,
      check,
    );
  } else {
    const money = (activity === 'work' ? 10 : 7) + (success ? 9 : 0) + (excellent ? 6 : 0) + learnedBonus*2;
    s.gold += money;
    workCount(s);
    if (activity === 'performance' && success) {
      const listener = residentsAt(s.location).find((resident) =>
        residentPresent(resident, s.time),
      );
      if (listener) addTrust(s, listener, 1);
    }
    note(s, [`${money} Gを稼いだ。`, `Earned ${money} G.`], tone, check);
  }
  if(success)recordLifePractice(s,activity,practiceDay);
  awardExperience(
    s,
    (activity === 'practice' ? (localBoon(s) === 'study' ? 12 : 7) : 4) + (success ? 3 : 0),
  );
  return true;
}

export function addTrust(s: Adventure, resident: Resident, amount: number) {
  const previous = s.friends[resident.id];
  const before = previous?.trust ?? 0;
  const trust = Math.max(0, Math.min(8, before + amount));
  s.friends[resident.id] = {
    ...previous,
    resident,
    trust,
    visitedDay: previous?.visitedDay ?? 0,
    offeredDay: previous?.offeredDay ?? 0,
  };
  if (before < 4 && trust >= 4) {
    if (s.character.ideal === 'kindness') awardInspiration(s);
    note(
      s,
      [`${resident.name[0]}と友達になった。`, `You and ${resident.name[1]} become friends.`],
      'good',
    );
  }
}

export function residentStory(s: Adventure, resident: Resident) {
  const friend = s.friends[resident.id];
  const index = friend?.memories ?? 0;
  if (!friend || friend.trust < (index === 0 ? 2 : 5)) return undefined;
  return BOND_STORIES[resident.role][index];
}

/** A real meal and training hour for a recruited travelling creature. */
export function creatureCareReady(s: Adventure, id: string) {
  const friend=s.friends[id];
  return Boolean(friend?.creature!==undefined && s.followers.includes(id) &&
    (friend.memories??0)<2 && friend.bondDay!==dayAt(s.time) &&
    s.goods.ration>0 && !s.delve && !s.regionExpedition && !s.surfaceTrip &&
    !s.landmarkTrail && !s.ecologyTrail && !s.travelerTrail && !s.shelterTrail &&
    !s.journey.expedition && s.fallenAt===null);
}

function careCreature(s:Adventure, action:Extract<Action,{type:'creature-care'}>){
  if(action.revision!==s.revision || !creatureCareReady(s,action.id))return false;
  const friend=s.friends[action.id];
  s.goods.ration--;
  friend.bondDay=dayAt(s.time);
  friend.memories=(friend.memories??0)+1;
  friend.trust=Math.min(8,friend.trust+1);
  note(s,['仲間の魔物に食事を分け、連携を練習した。思い出＋1・親しさ＋1','Shared a meal and practiced with your creature. Memory +1 · Trust +1','なかまの まものと しょくじと れんしゅう。おもいで＋1・したしさ＋1'],'good');
  advance(s,2);
  return true;
}

function resolveBond(s: Adventure, action: Extract<Action, { type: 'bond' }>) {
  const resident = residentsAt(s.location).find((person) => person.id === action.id);
  if (!resident || (!s.followers.includes(resident.id) && !residentPresent(resident, s.time))) return false;
  const scene = residentStory(s, resident);
  const friend = s.friends[resident.id];
  const day = dayAt(s.time);
  if (!scene || friend.bondDay === day || !['give', 'talk'].includes(action.approach)) return false;
  if (action.approach === 'give' && !spendGoods(s, { [scene.item]: 1 })) return false;
  const check = action.approach === 'talk' ? rollCheck(s, scene.stat, 12 + (friend.memories ?? 0) * 2) : undefined;
  friend.bondDay = day;
  advance(s, 2);
  if (check && !succeeded(check) && check.outcome !== 'partial') {
    note(s, ['今日は答えを急がず、また会う約束をした。', 'You leave the question open and agree to meet again.'], 'story', check);
    return true;
  }
  friend.memories = (friend.memories ?? 0) + 1;
  addTrust(s, resident, 1);
  s.goods[scene.gift]++;
  awardExperience(s, 10);
  note(s, scene.ending, 'good', check);
  return true;
}

function resolveResidentWish(s:Adventure,action:Extract<Action,{type:'resident-wish'}>){
 const person=residentsAt(s.location).find(r=>r.id===action.id);
 if(!person||action.revision!==s.revision||!residentPresent(person,s.time))return false;
 const friend=s.friends[person.id];
 if(!friend)return false;
 const wish=residentWish(s.location,person);
 if(action.operation==='promise'){
   if(!wishReady(friend)||friend.wish!==undefined)return false;
   friend.wish={acceptedAt:s.time};
   note(s,[person.name[0]+'と約束した。'+wish.title[0],'Made a promise with '+person.name[1]+': '+wish.title[1]],'story');
   advance(s,1);
   return true;
 }
 if(action.operation!=='deliver'){
   if(projectOperation(friend,person,s.time)!==action.operation||!friend.wish)return false;
   const project=residentProject(person);
   if(action.operation==='plan-project'){
     friend.wish.project={plannedAt:s.time};
     note(s,project.ask,'story');
   }else if(action.operation==='deliver-project'){
     if(!projectHasGoods(s.goods,project)||!spendGoods(s,Object.fromEntries(project.costs)))return false;
     friend.wish.project!.deliveredAt=s.time;
     note(s,project.delivery,'good');
   }else if(action.operation==='open-project'){
     friend.wish.project!.openedAt=s.time;
     s.goods[project.reward]++;
     addTrust(s,person,1);
     note(s,project.success,'good');
   }else return false;
   advance(s,1);
   return true;
 }
 if(!friend.wish||friend.wish.completedAt!==undefined||
   friend.wish.acceptedAt>=s.time||!residentRoutine(person,s.time).working||!wishHasGoods(s.goods,wish))return false;
 if(!spendGoods(s,Object.fromEntries(wish.costs)))return false;
 friend.wish.completedAt=s.time;
 addTrust(s,person,2);
 note(s,wish.success,'good');
 advance(s,1);
 return true;
}
function interact(s: Adventure, action: Extract<Action, { type: 'social' }>) {
  const id = action.id;
  if (action.verb === 'dismiss') {
    if (!s.followers.includes(id)) return false;
    s.followers = s.followers.filter((member) => member !== id);
    delete s.frontier.orders[id];
    delete s.frontier.lent[id];
    note(s, ['仲間は町で待つことになった。', 'Your companion will wait in town.']);
    return true;
  }
  const resident = residentsAt(s.location).find((person) => person.id === id);
  if (!resident || (!s.followers.includes(id) && !residentPresent(resident, s.time))) return false;
  const role = RESIDENT_ROLES[resident.role],
    day = dayAt(s.time),
    friend = s.friends[id];
  if (action.verb === 'recruit') {
    if ((friend?.trust ?? 0) < 4 || s.followers.includes(id) || s.followers.length >= MAX_PARTY_SIZE - 1)
      return false;
    s.followers.push(id);
    note(
      s,
      [
        `${resident.name[0]}と一緒に旅をすることになった。`,
        `${resident.name[1]} joins your travels.`,
      ],
      'good',
    );
    return true;
  }
  if (action.verb === 'talk') {
    if (friend?.visitedDay === day) return false;
    const line=residentDialogue(s,resident);
    const moment=residentMoment(resident,s.time);
    addTrust(
      s,
      resident,
      1 + Number(s.character.calling === 'envoy') + Number(localBoon(s) === 'trust'),
    );
    s.friends[id].visitedDay = day;
    note(s, line ?? role.lines[Math.min(2, Math.floor(s.friends[id].trust / 3))]);
    if(moment){
      const before=s.friends[id].dailyMoments??0;
      const after=before|momentBit(moment);
      s.friends[id].dailyMoments=after;
      if(before!==ALL_MOMENTS && after===ALL_MOMENTS){
        awardInspiration(s);
        note(s,[resident.name[0]+'との日々の記録が完成した。', 'Completed the daily-life journal with '+resident.name[1]+'.'], 'good');
      }
    }
    if(s.friends[id].wish?.completedAt!==undefined && (moment==='meal'||moment==='rest')){
      const wish=residentWish(s.location,resident);
      const beforeHp=s.hp,beforeFocus=s.focus;
      const bonus=Number(s.friends[id].wish?.project?.openedAt!==undefined);
      recover(s,wish.hp+bonus*Number(wish.hp>0),wish.focus+bonus*Number(wish.focus>0));
      if(s.hp>beforeHp||s.focus>beforeFocus){
        const gained=(s.hp>beforeHp?'HP +'+(s.hp-beforeHp):'FOCUS +'+(s.focus-beforeFocus));
        note(s,[resident.name[0]+'とのひと休みで力を取り戻した。 '+gained,'A break with '+resident.name[1]+' restores your strength. '+gained],'good');
      }
    }
    advance(s, 1);
    return true;
  }
  if (friend?.offeredDay === day) return false;
  if (action.verb === 'gift') {
    if (!spendGoods(s, { [role.gift]: 1 })) return false;
    addTrust(s, resident, 2);
    note(
      s,
      [`${resident.name[0]}が贈り物を受け取った。`, `${resident.name[1]} accepts your gift.`],
      'good',
    );
    advance(s, 1);
  } else if (action.verb === 'assist') {
    const check = rollCheck(s, role.stat, 12);
    const amount = succeeded(check) ? 2 + Number(s.character.calling === 'envoy') : 1;
    addTrust(s, resident, amount);
    s.gold += 5 + (succeeded(check) ? 7 : 0);
    workCount(s);
    awardExperience(s, 6);
    note(
      s,
      [`${resident.name[0]}の仕事を手伝った。`, `You lend ${resident.name[1]} a hand.`],
      'good',
      check,
    );
    advance(s, 3);
  } else return false;
  s.friends[id].offeredDay = dayAt(s.time);
  return true;
}

export function missionProgress(s: Adventure, mission: ActiveMission) {
  switch (mission.kind) {
    case 'supply':
    case 'craft':
      return mission.good ? s.goods[mission.good] : 0;
    case 'delivery':
      return Number(sameAddress(mission.target, s.location));
    case 'service':
      return (s.townWork[addressKey(mission.from)] ?? 0) - mission.baseline;
    case 'guardian':
      return Number((s.deepest[addressKey(mission.from)] ?? 0) >= (mission.depth ?? 1));
    case 'survey':
      return s.floors[floorKey(mission.from, 1)]?.seen.length ?? 0;
  }
}
export const canClaimMission = (s: Adventure, mission: ActiveMission) =>
  sameAddress(mission.target, s.location) && missionProgress(s, mission) >= mission.goal;

/** The advertised commission payout and the credited amount share one rule. */
export const commissionPayout = (s: Adventure, mission: Pick<ActiveMission, 'reward' | 'kind'>) =>
  mission.reward + (s.character.calling === 'captain' && mission.kind === 'delivery' ? 10 : 0);

export function claimMission(s: Adventure) {
  const mission = s.mission;
  if (!mission || !canClaimMission(s, mission)) return false;
  if (mission.good && !spendGoods(s, { [mission.good]: mission.goal })) return false;
  const coins = commissionPayout(s, mission);
  s.gold += coins;
  s.counters.contracts++;
  recordBoardJob(s,mission.id);
  s.mission = null;
  changeStanding(s, townAt(mission.from).biome, 1);
  awardExperience(s, 12);
  awardInspiration(s);
  note(
    s,
    [`依頼を果たして${coins} Gを受け取った。`, `Commission complete. Earned ${coins} G.`],
    'good',
  );
  return true;
}

function build(s: Adventure, mode: Extract<Action, { type: 'build' }>['mode'], workerId?:string) {
  if(workerId!==undefined&&mode!=='harvest')return false;
  const home = ownDwelling(s);
  if (mode === 'buy' || mode === 'raise') {
    if (home) return false;
    if (mode === 'buy') {
      const price = homePrice(s);
      if (s.gold < price) return false;
      s.gold -= price;
    } else {
      if (!spendGoods(s, HOUSE_MATERIALS)) return false;
      advance(s, 5);
    }
    s.workshop[addressKey(s.location)] = { level: 1, planted: [] };
    note(
      s,
      [
        '庭付きの住まいができた。道具を備え、旅の拠点にしよう。',
        'You have a home with a garden. Equip it with useful facilities for your travels.',
      ],
      'good',
    );
  } else {
    if (!home) return false;
    if (mode === 'upgrade') {
      if (
        home.level >= MAX_HOME_LEVEL ||
        s.gold < home.level * 24 ||
        !spendGoods(s, { timber: home.level * 2, ore: 1 })
      )
        return false;
      s.gold -= home.level * 24;
      home.level++;
      advance(s, 3);
      note(s, ['作業場と庭を広げた。', 'You expand your garden and workshop.'], 'good');
    } else if (mode === 'plant') {
      if (home.planted.length >= home.level * 2 || !spendGoods(s, { seed: 1 })) return false;
      home.planted.push(s.time + (hasImprovement(s, 'greenhouse') ? 13 : 20));
      advance(s, 1);
      note(s, ['種をまいた。旅の間にも育つ。', 'You plant a seed. It grows while you travel.']);
    } else {
      if(mode!=='harvest')return false;
      const worker=workerId===undefined?null:courierShifts(s).find(w=>w.time===s.time&&w.person.id===workerId)?.person;
      if(workerId!==undefined&&(!worker||!gardenFacilities(s).tray||s.gold<1))return false;
      const amount = nextHarvest(s);
      if (!amount) return false;
      home.planted = home.planted.filter((time) => time > s.time);
      s.goods.grain += amount * (home.level + 1 + Number(gardenFacilities(s).tray) + Number(localBoon(s) === 'garden') + Number(hasImprovement(s, 'greenhouse')));
      s.goods.herb += amount;
      s.goods.seed += amount;
      s.counters.harvests += amount;
      // Harvest is a physical output; only a commissioned harvest incurs a fee.
      recordFacility(s,'harvest',amount,0,!!worker);
      if(worker){
        s.gold--;
        s.friends[worker.id].dispatchDay=dayAt(s.time);
        note(s,[worker.name[0]+'が'+amount+'区画を収穫した。−1 G',worker.name[1]+' harvested '+amount+' plots. −1 G'],'good');
        return true;
      }
      const practiceDay=dayAt(s.time);
      if(consumeDailyPracticeBonus(s,'farmer',practiceDay)){
        s.goods.grain++;
        note(s,['農家の熟練：今日の初収穫で穀物＋1。','Farmer mastery: +1 grain on today’s first harvest.','のうかの じゅくれん：きょうの はじめの しゅうかくで こくもつ＋1。'],'good');
      }
      recordLifePractice(s,'farmer',practiceDay);
      advance(s, 1);
      awardExperience(s, 3 * amount);
      note(s, [`${amount}区画を収穫した。`, `You harvest ${amount} garden plots.`], 'good');
    }
  }
  return true;
}

export function equipmentCost(s: Adventure, slot: Slot) {
  const ore = 3 - Number(s.character.calling === 'artisan') - Number(localBoon(s) === 'forge');
  return slot === 'weapon'
    ? { ore, timber: 1 }
    : slot === 'coat'
      ? { ore, thread: 2 }
      : { ore: ore - 1, relic: 1 };
}
export function workshopYield(s:Adventure,recipe:Recipe){
  return 1+Number(recipe==='ration'&&hasImprovement(s,'larder'));
}
function craft(s: Adventure, recipe: Good | Slot, workerId?:string) {
  const practiceDay=dayAt(s.time),bonus=workerId===undefined&&lifePracticeMastered(s,'craft')?2:0;
  const worker=workerId===undefined?null:courierShifts(s).find(w=>w.time===s.time&&w.person.id===workerId)?.person;
  if(workerId!==undefined&&(!worker||s.gold<1||!gardenFacilities(s).recipes.includes(recipe as Recipe)))return false;
  if (SLOT_IDS.some((slot) => slot === recipe)) {
    const slot = recipe as Slot;
    if (!spendGoods(s, equipmentCost(s, slot))) return false;
    advance(s, 3);
    forgeGear(
      s,
      s.level + (ownDwelling(s)?.level ?? 0),
      (ownDwelling(s)?.level ?? 0) >= 3 ? 2 : 1,
      slot,
    );
  } else {
    if (!Object.hasOwn(RECIPES, recipe)) return false;
    const entry = RECIPES[recipe as keyof typeof RECIPES];
    if (!spendGoods(s, entry.cost)) return false;
    const count=workshopYield(s,entry.good);
    s.goods[entry.good]+=count;
    if(gardenFacilities(s).recipes.includes(entry.good))recordFacility(s,'workshop',count,0,!!worker);
    if(worker){
      s.gold--;
      s.friends[worker.id].dispatchDay=dayAt(s.time);
      s.counters.crafted++;
      note(s,[worker.name[0]+'が'+GOODS[entry.good].name[0]+'を加工。×'+count+'（−1 G）',worker.name[1]+' made '+GOODS[entry.good].name[1]+' ×'+count+' (−1 G)'],'good');
      return true;
    }
    advance(s, 1);
    note(
      s,
      [`${GOODS[entry.good].name[0]}を作った。`, `Made ${GOODS[entry.good].name[1]}.`],
      'good',
    );
  }
  s.counters.crafted++;
  awardExperience(s, 5+bonus);
  if(workerId===undefined)recordLifePractice(s,'craft',practiceDay);
  return true;
}

export const canEat = (s: Adventure) =>
  s.time - s.lastMealAt >= 8 || s.fatigue > 0 || s.hp < maxHp(s) || s.focus < maxFocus(s);

function eatMeal(s: Adventure, inn: boolean, atTable=false, cozy=false) {
  s.lastMealAt = s.time;
  s.fatigue = Math.max(0, s.fatigue - (inn ? 5 : 3) - (cozy?COMFORT_MEAL_BONUS.fatigue:0));
  recover(s, (inn ? 10 : 5)+(cozy?COMFORT_MEAL_BONUS.hp:0), (inn ? 6 : 4)+(cozy?COMFORT_MEAL_BONUS.focus:0));
  note(s, atTable
    ? ['食卓でゆっくり食事を取った。','Enjoyed a meal at the dining table.','しょくたくで ゆっくり たべた。']
    : inn
    ? ['宿で温かい食事を取った。', 'You eat a hot meal at the inn.', 'やどで あたたかい しょくじを とった。']
    : ['弁当を食べた。', 'You eat a packed meal.', 'べんとうを たべた。'], 'good');
}

export const knowsMeal = (s: Adventure, id: MealId) =>
  Object.hasOwn(MEALS, id) &&
  (!!s.journey.tasting?.[id] || id==='honey-tea'||id==='egg-soup'||id==='garden-root-stew'||id==='garden-berry-porridge'||townAt(s.location).biome === mealRecipe(id).biome || regionalMastery(s, mealRecipe(id).biome) > 0);

export const mealPortions=(s:Adventure,id:MealId)=>Math.min(20-(s.journey.meals[id]??0),1+Number(hasImprovement(s,'kitchen'))+Number(hasImprovement(s,'smokehouse'))+Number(lifePracticeMastered(s,'cook')));
export const homesteadMealPortions=(s:Adventure,id:MealId)=>Math.min(20-(s.journey.meals[id]??0),1+Number(lifePracticeMastered(s,'cook')));
export function cookDish(s: Adventure, id: MealId, homestead=false) {
  const count = s.journey.meals[id] ?? 0;
  if (!knowsMeal(s, id) || count >= 20 || !spendGoods(s, homestead?{...mealRecipe(id).cost,timber:1}:mealRecipe(id).cost)) return false;
  const recipe = mealRecipe(id);
  const practiceDay=dayAt(s.time), portions=homestead?homesteadMealPortions(s,id):mealPortions(s,id);
  s.journey.meals[id] = count + portions;
  s.counters.crafted++;
  advance(s, 1);
  note(s, homestead?[recipe.name[0]+'を'+portions+'食作った。','Prepared '+portions+' portions of '+recipe.name[1]+'.',(recipe.name[2]??recipe.name[0])+'を '+portions+'しょく つくった。']:[recipe.name[0] + 'を' + portions + '食作った。', 'Prepared ' + portions + ' portions of ' + recipe.name[1] + '.'], 'good');
  recordLifePractice(s,'cook',practiceDay);
  return true;
}

// Host-certified tasting teaches one local recipe permanently, even before a
// regional expedition. A prepared portion is spent, not generated as a reward.
export function tastingAvailable(s:Adventure,id:MealId){
 if(!Object.hasOwn(MEALS,id)||s.journey.tasting?.[id]||s.journey.meals[id]===undefined||!(s.journey.meals[id]!>0)||
   townAt(s.location).biome!==mealRecipe(id).biome||hourAt(s.time)!==12||s.delve||s.surfaceTrip||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.shelterTrail||s.riverTrail||s.regionExpedition||s.fallenAt!==null||s.hp<=0||
   Object.values(s.journey.tasting??{}).some(r=>r&&dayAt(r.at)===dayAt(s.time)))return null;
 const host=residentsAt(s.location).find(r=>r.role==='host');
 return host&&residentPresent(host,s.time)&&!s.followers.includes(host.id)&&s.friends[host.id]?.visitedDay!==dayAt(s.time)?host:null;
}
function fileTasting(s:Adventure,id:MealId,revision:number){
 if(revision!==s.revision)return false;
 const host=tastingAvailable(s,id);if(!host)return false;
 s.journey.meals[id]!--;
 (s.journey.tasting??={})[id]={at:s.time,place:{...s.location}};
 addTrust(s,host,1);s.friends[host.id].visitedDay=dayAt(s.time);
 advance(s,1);awardExperience(s,3);changeStanding(s,townAt(s.location).biome,1);
 note(s,[mealRecipe(id).name[0]+'の試食会が成功。いつでも作れるようになった。', 'Tasting accepted: '+mealRecipe(id).name[1]+'. You can cook it anywhere.', 'ししょくかい せいこう。どこでも つくれるよ。'],'good');return true;
}

export function eatDish(s: Adventure, id: MealId, atTable=false) {
  if (!Object.hasOwn(MEALS, id) || !(s.journey.meals[id] > 0) || !canEat(s)) return false;
  const recipe = mealRecipe(id);
  s.journey.meals[id]--;
  if (!s.journey.tasted.includes(id)) s.journey.tasted.push(id);
  s.journey.meal = { id, until: s.time + recipe.hours };
  eatMeal(s, false, atTable);
  note(s, atTable?[recipe.name[0]+'を食べた。'+recipe.benefit[0]+'。','Ate '+recipe.name[1]+'. '+recipe.benefit[1]+'.',(recipe.name[2]??recipe.name[0])+'を たべた。'+(recipe.benefit[2]??recipe.benefit[0])+'。']:[recipe.name[0] + 'を食べた。' + recipe.benefit[0] + '。', 'Ate ' + recipe.name[1] + '. ' + recipe.benefit[1] + '.'], 'good');
  return true;
}

/** A local gathered meal is packed for later travel, not eaten on cooking. */
export function packHomesteadMeal(s:Adventure){
 const h=s.homestead;
 if(!h||!h.mushrooms||!s.goods.berry||!s.goods.timber||!Number.isSafeInteger(s.goods.ration+1))return false;
 h.mushrooms--;s.goods.berry--;s.goods.timber--;s.goods.ration++;s.counters.crafted++;
 const day=dayAt(s.time);advance(s,1);
 note(s,['野の食材で持ち歩ける弁当を1食作った。','Packed one meadow meal for the road.','のの しょくざいで おべんとうを 1しょく つくった。'],'good');
 recordLifePractice(s,'cook',day);return true;
}
export function eatHomesteadRation(s:Adventure){
 if(!s.goods.ration||!canEat(s))return false;
 s.goods.ration--;eatMeal(s,false,true);return true;
}

export function useSupply(s: Adventure, good: Extract<Action, { type: 'use' }>['good']) {
  if (!(s.goods[good] > 0)) return false;
  const delve = s.delve;
  if (good === 'ration') {
    if (!canEat(s)) return false;
    s.goods.ration--;
    eatMeal(s, false);
    return true;
  }
  if (good === 'tonic' || good === 'strongTonic') {
    if (missedMeals(s) >= 2 || (s.hp >= maxHp(s) && (good === 'tonic' || s.focus >= maxFocus(s)))) return false;
    recover(s, (good === 'tonic' ? 14 : 24) + s.level, good === 'tonic' ? 0 : 5);
  } else if (good === 'lantern') {
    if (!delve || delve.light >= 14) return false;
    delve.light = Math.min(MAX_LIGHT, delve.light + 12);
  } else if (good === 'fieldKit') {
    if (!delve || delve.encounter || missedMeals(s) >= 2) return false;
    advance(s, 1);
    delve.light = Math.min(MAX_LIGHT, delve.light + 3);
    recover(s, 10, 5);
    s.fatigue = Math.max(0, s.fatigue - 3);
  } else return false;
  s.goods[good]--;
  note(s, [`${GOODS[good].name[0]}を使った。`, `Used ${GOODS[good].name[1]}.`], 'good');
  return true;
}

export function declareInTown(s: Adventure, action: Extract<Action, { type: 'declare' }>) {
  const check = rollCheck(
    s,
    action.stat,
    11 + BIOMES[townAt(s.location).biome].risk,
    action.inspiration,
  );
  const success = succeeded(check);
  const money = success
    ? 11 + Number(check.outcome === 'critical') * 5
    : check.outcome === 'partial'
      ? 6
      : 2;
  const town = townAt(s.location);
  advance(s, 3);
  workCount(s);
  s.fatigue = Math.min(9, s.fatigue + 1);
  s.gold += money;
  if (success && action.stat === 'presence') {
    const listener = residentsAt(s.location).find(
      (resident) => resident.role === 'broker' && residentPresent(resident, s.time),
    );
    if (listener) addTrust(s, listener, 2);
  } else if (success && action.stat === 'insight') {
    s.goods.relic++;
  } else if (success && action.stat === 'finesse') {
    s.goods[BIOMES[town.biome].local]++;
  } else if (success) {
    s.goods.timber++;
  }
  awardExperience(s, success ? 8 : 4);
  note(
    s,
    [
      `「${action.statement}」を試みた。${money} Gの報酬を得た。`,
      `You attempt “${action.statement}” and earn ${money} G.`,
    ],
    success ? 'good' : 'risk',
    check,
  );
  return true;
}

export function applyTownAction(s: Adventure, action: Action): boolean {
  switch (action.type) {
    case 'market-journal': return observeMarket(s,action,marketPrice);
    case 'artisan-exchange': {
      const day=dayAt(s.time),bonus=lifePracticeMastered(s,'craft');
      if(!applyArtisanExchange(s,action))return false;
      if(action.operation==='learn'||action.operation==='craft'){
        if(bonus)awardExperience(s,2);
        recordLifePractice(s,'craft',day);
        if(gardenFacilities(s).recipes.includes(action.id))recordFacility(s,'workshop',1,0,false);
      }
      return true;
    }
    case 'city-land-buy': return buyCityLand(s,action);
    case 'festival': {
      const offer=festivalAvailable(s),key=addressKey(s.location);
      if(action.town!==key||action.revision!==s.revision||action.week!==offer.week||!offer.open||offer.visit||!offer.stocked||
        (action.mode!=='sale'&&action.mode!=='share'))return false;
      s.goods[offer.produce]-=2;s.goods[offer.craft]--;
      (s.festivalHistory??={})[key]={week:offer.week,mode:action.mode};
      if(action.mode==='sale'){s.gold+=offer.price;recordFacility(s,'festival',3,offer.price,false);s.counters.trades++;addTrust(s,offer.host,1);
        note(s,['地域のお祭りで商品を販売した。＋'+offer.price+' G','Sold your goods at the community fair. +'+offer.price+' G'],'good');
      }else{addTrust(s,offer.host,2);changeStanding(s,townAt(s.location).biome,1);
        note(s,['町のみんなと品物を分け合った。地域の評判＋1。','Shared your goods with the community. Regional standing +1.'],'good');
      }
      advance(s,1);return true;
    }
    case 'home-lodging': return applyHomeLodging(s,action);
    case 'home-shop': {
      if(!applyHomeShop(s,action))return false;
      if(action.operation==='serve')recordMerchantSale(s);
      return true;
    }
    case 'home-visit': {
      const home=ownDwelling(s);
      if(!home||action.town!==addressKey(s.location)||action.revision!==s.revision||!VISIT_KINDS.includes(action.kind))return false;
      const visit=homeVisit(s,home,action.kind),place=visit.attraction;
      if(!visit.ready||!place||action.room!==place.room||action.good!==place.good||action.resident!==visit.visitor.id)return false;
      if(!spendGoods(s,{[place.good]:1}))return false;
      (home.visits??={})[action.kind]={time:s.time,resident:visit.visitor.id,room:place.room,roomName:place.name,good:place.good};
      addTrust(s,visit.visitor,1);
      changeStanding(s,townAt(s.location).biome,1);
      note(s,[visit.visitor.name[0]+'が'+VISIT_NAMES[action.kind][0]+'を見学した。記念札を受け取った。',visit.visitor.name[1]+' visited '+VISIT_NAMES[action.kind][1]+'. Souvenir stamp earned.'],'good');
      advance(s,1);
      return true;
    }
    case 'household': {
      const home=ownDwelling(s);
      if(!home||action.town!==addressKey(s.location)||action.revision!==s.revision)return false;
      const spot=householdSpots(home).find(p=>p.service===action.service&&p.cell===action.cell&&p.furniture===action.furniture&&p.room===action.room);
      if(!spot||action.service==='sleep'&&lodgingOccupied(home,s.time,spot.furniture))return false;
      if(action.service==='study'){
        const plan=studyPlan(s,home,spot);
        if(plan.block!=='ready')return false;
        advance(s,plan.hours);
        const before=s.focus;
        recover(s,0,STUDY_FOCUS);
        const gain=s.focus-before;
        note(s,['静かな書斎で読書した。集中+'+gain+'。','Read in the quiet study. Focus +'+gain+'.','しずかな しょさいで ほんを よんだ。しゅうちゅう+'+gain+'。'],'good');
        return true;
      }
      const cozy=roomComfort(home,spot,s.time).cozy;
      if(action.service==='sleep'){
        // A furnished sheltered bed makes the normal eight-hour home rest two hours shorter.
        advance(s,cozy?COMFORT_REST_HOURS:ORDINARY_BED_HOURS);
        s.frontier.hydration=s.time;s.frontier.injuries={};delete s.frontier.conditions.spore;
        s.fatigue=0;recover(s,maxHp(s),maxFocus(s));
        if(hasImprovement(s,'shrine')||(s.character.calling==='bard'&&s.followers.length>0))awardInspiration(s);
        note(s,cozy?['快適な部屋でぐっすり休んだ。休息1時間短縮。','Slept soundly in the cozy room; rest shortened by one hour.','ここちよい へやで やすんだ。1じかん はやく なった。']:['屋根のある寝台で休んだ。','Rested in a sheltered bed.','やねの ある ベッドで やすんだ。'],'good');
        return true;
      }
      const fromPantry=action.service==='pantry-meal';
      if((!fromPantry&&action.service!=='meal')||!canEat(s))return false;
      if(fromPantry){
        if(s.delve||s.surfaceTrip||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.shelterTrail||s.journey.expedition||s.hp<=0)return false;
        const count=home.pantry?.ration??0;
        if(!Number.isSafeInteger(count)||count<=0)return false;
        if(count>1)home.pantry!.ration=count-1;
        else delete home.pantry!.ration;
        if(!Object.keys(home.pantry!).length)delete home.pantry;
      }else{
        if(!s.goods.ration)return false;
        s.goods.ration--;
      }
      advance(s,1);eatMeal(s,true,true,cozy);
      if(fromPantry)note(s,['食堂で保管していた弁当を1つ使った。','Served one ration from your dining-room pantry.','しょくどうで しまっていた べんとうを1つ つかった。'],'good');
      if(cozy)note(s,['快適な食卓で回復量が増えた。','The cozy dining area increased recovery.','ここちよい しょくたくで かいふくが ふえた。'],'good');
      return true;
    }
    case 'pantry': {
      const home=ownDwelling(s);
      if(!home||action.town!==addressKey(s.location)||action.revision!==s.revision||!Object.hasOwn(GOODS,action.good)||
        !Number.isSafeInteger(action.amount)||action.amount<=0||
        (action.mode!=='deposit'&&action.mode!=='withdraw'))return false;
      const {capacity,count}=pantryCapacity(home),stock=home.pantry?.[action.good]??0;
      if(action.mode==='deposit'){
        if(action.amount>capacity-count||action.amount>s.goods[action.good])return false;
        s.goods[action.good]-=action.amount;
        (home.pantry??={})[action.good]=stock+action.amount;
      }else{
        if(action.amount>stock||!Number.isSafeInteger(s.goods[action.good]+action.amount))return false;
        s.goods[action.good]+=action.amount;
        const remaining=stock-action.amount;
        if(remaining)home.pantry![action.good]=remaining;
        else delete home.pantry![action.good];
        if(!Object.keys(home.pantry!).length)delete home.pantry;
      }
      return true;
    }
    case 'crop': {
      const home=ownDwelling(s);
      if(!home||action.town!==addressKey(s.location)||action.revision!==s.revision||!CROP_TYPES.includes(action.kind)||
        (action.selection!==undefined&&!SEED_TRAITS.includes(action.selection)))return false;
      if(action.mode==='sow'){
        if(action.cropId!==undefined||action.worker!==undefined||!cropCanSow(home,action.kind))return false;
        const seed=action.selection===undefined?undefined:home.seedBank?.[action.kind];
        if(action.selection!==undefined){
          if(!seed||seed.trait!==action.selection)return false;
        }else if(!spendGoods(s,{seed:1}))return false;
        (home.crops??=[]).push(cropPlan(s,home,action.kind,seed));
        if(seed){delete home.seedBank![action.kind];if(!Object.keys(home.seedBank!).length)delete home.seedBank;}
        advance(s,1);
        note(s,seed?[CROP_SPEC[action.kind].name[0]+'：'+SEED_TRAIT[seed.trait].name[0]+'をまいた。',
          CROP_SPEC[action.kind].name[1]+': sowed an '+SEED_TRAIT[seed.trait].name[1]+'.',
          CROP_SPEC[action.kind].name[2]+'：'+SEED_TRAIT[seed.trait].name[2]+'を まいた。']:
          [CROP_SPEC[action.kind].name[0]+'の種をまいた。', 'You sow '+CROP_SPEC[action.kind].name[1]+'.'],'good');return true;
      }
      const crop=home.crops?.find(c=>c.started===action.cropId&&c.kind===action.kind);
      if(!crop||!cropAssigned(home,crop))return false;
      if(action.mode==='water'){
        if(action.worker!==undefined||action.selection!==undefined||crop.watered||s.time>=crop.ready||!cropFacilities(home).irrigation)return false;
        crop.watered=true;advance(s,1);note(s,['畑に水をやった。収穫量＋1。','You water the crop. Harvest yield +1.','はたけに みずを あげたよ。とれる かず＋1。'],'good');return true;
      }
      if(action.mode!=='harvest'||s.time<crop.ready||
        (action.selection!==undefined&&(action.worker!==undefined||!canSelectSeed(home,crop,s.time))))return false;
      const worker=action.worker===undefined?null:courierShifts(s).find(w=>w.time===s.time&&w.person.id===action.worker)?.person;
      if(action.worker!==undefined&&(!worker||s.gold<1))return false;
      const practiceDay=dayAt(s.time),farmerBonus=action.worker===undefined&&consumeDailyPracticeBonus(s,'farmer',practiceDay);
      const selected=action.selection;
      const quantity=cropYield(crop)+Number(farmerBonus)-(selected?SEED_SELECTION_COST:0);
      if(selected)(home.seedBank??={})[crop.kind]={trait:selected,source:crop.started,selected:s.time};
      s.goods[CROP_SPEC[crop.kind].good]+=quantity;
      home.crops=home.crops!.filter(c=>c.started!==crop.started);s.counters.harvests++;
      recordFacility(s,'crops',quantity,0,!!worker);
      if(worker){s.gold--;s.friends[worker.id].dispatchDay=dayAt(s.time);note(s,[worker.name[0]+'が'+CROP_SPEC[crop.kind].name[0]+'を'+quantity+'個収穫。−1 G',worker.name[1]+' harvested '+quantity+' '+CROP_SPEC[crop.kind].name[1]+'. −1 G'],'good');}
      else{recordLifePractice(s,'farmer',practiceDay);if(farmerBonus)note(s,['農家の熟練：今日の初収穫で主作物＋1。','Farmer mastery: +1 crop on today’s first harvest.','のうかの じゅくれん：きょうの はじめの しゅうかくで さくもつ＋1。'],'good');advance(s,1);awardExperience(s,3);note(s,[CROP_SPEC[crop.kind].name[0]+'を'+quantity+'個収穫した。','You harvested '+quantity+' '+CROP_SPEC[crop.kind].name[1]+'.'],'good');}
      if(selected)note(s,[SEED_TRAIT[selected].name[0]+'を1粒保管した。収穫物2個を選抜に使用。',
        'Saved one '+SEED_TRAIT[selected].name[1]+'. Used two units of the harvest.',
        SEED_TRAIT[selected].name[2]+'を ひとつ ほかんしたよ。とれた ものを ふたつ つかった。'],'good');
      return true;
    }
    case 'artisan-order': {
      const home=ownDwelling(s),offer=artisanOffer(s.location,s.time);
      if(!home||action.town!==addressKey(s.location)||action.round!==offer.round||action.revision!==s.revision||!artisanStation(home,offer.good))return false;
      const order=home.artisanOrder;
      if(action.mode==='accept'){
        if(action.worker!==undefined||order?.round===offer.round)return false;
        home.artisanOrder={round:offer.round,delivered:0};
        note(s,['工房の特注を引き受けた。納品した分から代金を受け取れる。','Accepted the workshop commission. Each delivery is paid immediately.','こうぼうの とくちゅうを うけたよ。とどけたぶんの おかねが もらえるよ。']);
        return true;
      }
      if(action.mode!=='deliver'||!order||order.round!==offer.round||order.delivered>=offer.quantity||s.goods[offer.good]<1)return false;
      const worker=action.worker===undefined?null:courierShifts(s).find(w=>w.time===s.time&&w.person.id===action.worker)?.person;
      if(action.worker!==undefined&&(!worker||s.gold<1))return false;
      s.goods[offer.good]--;order.delivered++;
      const complete=order.delivered===offer.quantity;
      const gross=offer.price+(complete?offer.completion+(artisanRoom(home,offer.good)?2:0):0);
      s.gold+=gross-Number(!!worker);recordFacility(s,'artisan',1,gross,!!worker);
      s.counters.trades++;
      if(complete){changeStanding(s,townAt(s.location).biome,1);note(s,['工房の特注が完了。地域の評判＋1。','Workshop commission completed. Regional standing +1.','とくちゅう クリア！ ちいきの ひょうばん＋1。'],'good');}
      if(worker){s.friends[worker.id].dispatchDay=dayAt(s.time);note(s,[worker.name[0]+'が特注品を1個納めた。+'+(gross-1)+' G',worker.name[1]+' delivered one commission item. +'+(gross-1)+' G'],'good');}
      else{advance(s,1);note(s,['特注品を1個納めた。+'+gross+' G','You delivered one commission item. +'+gross+' G'],'good');}
      return true;
    }
    case 'livestock': {
      const home=ownDwelling(s);
      if(!home||action.town!==addressKey(s.location)||action.revision!==s.revision)return false;
      const h=home.hens,facilities=henFacilities(home);
      if(!facilities.capacity)return false;
      if(action.mode==='adopt'){
        if(action.worker!==undefined||h?.cycle||(h?.count??0)>=facilities.capacity||s.gold<HEN_PRICE)return false;
        s.gold-=HEN_PRICE;
        home.hens={count:(h?.count??0)+1,comfort:h?henComfort(h,s.time):2,cared:s.time};
        advance(s,1);
        note(s,['庭に鶏を迎えた。−'+HEN_PRICE+' G','A hen joins your garden. −'+HEN_PRICE+' G','にわに にわとりを むかえたよ。'],'good');
        return true;
      }
      if(!h)return false;
      if(action.mode==='feed'){
        if(action.worker!==undefined||h.cycle||!spendGoods(s,{grain:h.count}))return false;
        const plan=henPlan(h,s.time);
        h.cared=s.time;h.comfort=plan.comfort;h.cycle={ready:s.time+plan.hours,eggs:plan.eggs};
        advance(s,1);
        note(s,['鶏に穀物を与え、巣を整えた。','You feed the hens and make their nest comfortable.','にわとりに えさを あげて すを ととのえたよ。'],'good');
        return true;
      }
      if(action.mode!=='collect'||!h.cycle||s.time<h.cycle.ready)return false;
      const worker=action.worker===undefined?null:courierShifts(s).find(w=>w.time===s.time&&w.person.id===action.worker)?.person;
      if(action.worker!==undefined&&(!worker||s.gold<1))return false;
      const practiceDay=dayAt(s.time),bonus=action.worker===undefined&&consumeDailyPracticeBonus(s,'poultry',practiceDay);
      const eggs=h.cycle.eggs+Number(bonus);delete h.cycle;s.goods.egg+=eggs;
      recordFacility(s,'livestock',eggs,0,!!worker);
      if(worker){s.gold--;s.friends[worker.id].dispatchDay=dayAt(s.time);
        note(s,[worker.name[0]+'が卵を'+eggs+'個集めた。−1 G',worker.name[1]+' collected '+eggs+' eggs. −1 G'],'good');}
      else{recordLifePractice(s,'poultry',practiceDay);if(bonus)note(s,['養鶏家の熟練：今日の初卵集めで卵＋1。','Poultry mastery: +1 egg for today’s first collection.','ようけいかの じゅくれん：きょうの はじめの たまごあつめで たまご＋1。'],'good');advance(s,1);awardExperience(s,3);note(s,['卵を'+eggs+'個集めた。','Collected '+eggs+' eggs.'],'good');}
      return true;
    }
    case 'apiary': {
      const home=ownDwelling(s);
      if(!home||action.town!==addressKey(s.location)||!apiaryFacilities(home).hive)return false;
      if(action.mode==='tend'){
        if(home.apiary||action.worker!==undefined||action.cycle!==s.time||!spendGoods(s,{seed:1}))return false;
        const plan=apiaryPlan(s.time,apiaryFacilities(home).flowers);
        home.apiary={started:s.time,ready:s.time+plan.hours,yield:plan.yield};
        advance(s,1);
        note(s,['蜂のために花の種をまき、巣を整えた。蜂蜜を待とう。','You plant forage for the bees and tend the hive. Wait for honey.','はちの ために たねを まいた。はちみつを まとう。']);
        return true;
      }
      if(action.mode!=='collect'||!home.apiary||action.cycle!==home.apiary.started||s.time<home.apiary.ready)return false;
      const worker=action.worker===undefined?null:courierShifts(s).find(w=>w.time===s.time&&w.person.id===action.worker)?.person;
      if(action.worker!==undefined&&(!worker||s.gold<1))return false;
      const practiceDay=dayAt(s.time),bonus=action.worker===undefined&&consumeDailyPracticeBonus(s,'beekeeper',practiceDay);
      const amount=home.apiary.yield+Number(bonus);
      delete home.apiary;
      s.goods.honey+=amount;
      recordFacility(s,'apiary',amount,0,!!worker);
      if(worker){
        s.gold--;s.friends[worker.id].dispatchDay=dayAt(s.time);
        note(s,[worker.name[0]+'が蜂蜜を'+amount+'個収穫した。−1 G',worker.name[1]+' harvested '+amount+' honey. −1 G'],'good');
      }else{
        recordLifePractice(s,'beekeeper',practiceDay);if(bonus)note(s,['養蜂家の熟練：今日の初蜂蜜収穫で蜂蜜＋1。','Beekeeper mastery: +1 honey for today’s first harvest.','ようほうかの じゅくれん：きょうの はじめの はちみつとりで はちみつ＋1。'],'good');
        advance(s,1);awardExperience(s,3);
        note(s,['蜂蜜を'+amount+'個収穫した。','You harvested '+amount+' honey.'],'good');
      }
      return true;
    }
    case 'cook-dish':
      return cookDish(s, action.id);
    case 'file-tasting': return fileTasting(s,action.id,action.revision);
    case 'eat-dish':
      return eatDish(s, action.id);
    case 'tale': {
      const key = addressKey(s.location),
        day = dayAt(s.time);
      const previous = s.townTales[key];
      if (previous?.boon || previous?.day === day) return false;
      const option = TALES[townAt(s.location).biome].options[action.option];
      if (!option) return false;
      const check = rollCheck(
        s,
        option.stat,
        13 + BIOMES[townAt(s.location).biome].risk,
        false,
        s.exploredLandmarks[key] ? 2 : 0,
      );
      const signed = succeeded(check) || check.outcome === 'partial';
      s.townTales[key] = { day, ...(signed ? { boon: option.boon } : {}) };
      advance(s, 3);
      if (signed) {
        awardExperience(s, 14);
        note(s, option.resolution, 'good', check);
      } else {
        s.goods.herb++;
        note(
          s,
          [
            '今日は決着がつかなかった。次の日に別の案を試せる。',
            'The matter remains open. Try another approach tomorrow.',
          ],
          'risk',
          check,
        );
      }
      return true;
    }
    case 'travel': {
      if (!Number.isInteger(action.direction) || action.direction < 0 || action.direction >= 4)
        return false;
      const to = atOffset(s.location, action.direction);
      if (!Number.isSafeInteger(to.x) || !Number.isSafeInteger(to.y)) return false;
      const time = travelHours(s, to);
      const sheltered=Boolean(preparedShelterRoute(s,to));
      const cared=civicRoadActive(s,to);
      if(cared)note(s,['住民が整備した街道を通った。','You follow the resident-maintained road.','じゅうみんが ていれした みちを とおった。'],'good');
      consumeShelterRoute(s);
      if(sheltered)note(s,['休憩所で記した道をたどった。','You follow the road marked at the shelter.'],'good');
      consumeFieldRecipe(s, 'road');
      const poorVisibility = s.frontier.rules.weather && isNight(s.time) && weatherIndexAt(to, s.time) === 1 && !fieldSkill(s, 'wayfinding')&&!sheltered&&!cared;
      const from=s.location;
      arrive(s, to, time, roadBetween(from, to).material);
      markCivicReliefRoad(s,from,to);
      if (poorVisibility && s.hp > 0) {
        s.frontier.conditions.lost = s.time + 6;
        note(s, ['夜の雨で目印を見失った。方角を確かめられる。', 'The rain hides the landmarks. You can reorient yourself.'], 'risk');
      }
      return true;
    }
    case 'gate': {
      const world = worldCode(action.world);
      if (!world || world === s.location.world || world === '__proto__') return false;
      const found = Object.hasOwn(s.gates, world);
      const to = found ? s.gates[world] : { world, x: 0, y: 0 };
      s.gates[s.location.world] = s.location;
      s.gates[world] = to;
      if (s.character.ideal === 'freedom' && !found) awardInspiration(s);
      arrive(s, to, 4);
      return true;
    }
    case 'set-home':
      if (!ownDwelling(s) || sameAddress(s.homeGate, s.location)) return false;
      s.homeGate = s.location;
      note(s, ['この住まいを本拠地にした。', 'You make this dwelling your home base.'], 'good');
      return true;
    case 'return-home': {
      if (sameAddress(s.homeGate, s.location)) return false;
      const crossing = s.location.world !== s.homeGate.world;
      const distance =
        Math.abs(s.location.x - s.homeGate.x) + Math.abs(s.location.y - s.homeGate.y);
      if (crossing) s.gates[s.location.world] = s.location;
      arrive(s, s.homeGate, crossing ? 6 : Math.max(2, Math.min(12, distance + 1)));
      return true;
    }
    case 'life':
      if(action.separate!==undefined&&(action.separate!==true||action.activity!=='gather'||action.revision!==s.revision||!materialGatherReady(s)))return false;
      return life(s, action.activity,action.separate===true);
    case 'return-material':return returnMaterial(s,action.biome,action.revision);
    case 'inn-meal': {
      const price=innMealPrice(s);
      if ((action.quote!==undefined&&action.quote!==price)||s.gold < price || !canEat(s)) return false;
      s.gold -= price;
      useCivicService(s,'meal');
      eatMeal(s, true);
      advance(s, 1);
      return true;
    }
    case 'town-wait-hour': {
      if(action.revision!==s.revision||s.delve||s.regionExpedition||s.fallenAt!==null||s.hp<=0)return false;
      advance(s,1);
      return true;
    }
    case 'rest': {
      const rest = action.rest,innPrice=innRestPrice(s);
      if ((action.quote!==undefined&&(rest!=='inn'||action.quote!==innPrice))||(rest === 'home' && !ownDwelling(s)) || (rest === 'inn' && s.gold < innPrice)) return false;
      if (rest === 'inn'){s.gold -= innPrice;useCivicService(s,'lodging');}
      if (rest !== 'bench') {
        advance(s, 8);
        s.frontier.hydration = s.time;
        s.frontier.injuries = {};
        delete s.frontier.conditions.spore;
        s.fatigue = 0;
        recover(s, maxHp(s), maxFocus(s));
        if ((rest === 'home' && hasImprovement(s, 'shrine')) || (s.character.calling === 'bard' && s.followers.length > 0)) awardInspiration(s);
      } else {
        const hours = [2, 4, 8].includes(action.hours ?? 2) ? (action.hours ?? 2) : 2;
        advance(s, hours);
        s.fatigue = Math.max(0, s.fatigue - Math.ceil(hours / 2));
        recover(s, Math.ceil(hours * 1.5), Math.floor(hours / 2));
      }
      note(s, [`${hourAt(s.time)}時まで休んだ。`, `You rest until ${hourAt(s.time)}:00.`]);
      return true;
    }
    case 'trade': {
      if (typeof action.sell!=='boolean'||!Object.hasOwn(GOODS, action.good)) return false;
      // An explicit stall trade is distinct from the ordinary town market. Legacy
      // premium stallOrder actions remain compatible. A delegated sale consumes
      // the same daily worker slot as a harvest, a workshop job or a delivery.
      if(action.stallSale!==undefined||action.stallOrder!==undefined||action.stallWorker!==undefined||action.stallQuote!==undefined||action.stallPrice!==undefined){
        if((action.stallSale!==undefined&&action.stallSale!==true)||!action.sell||action.supply||action.bundleId!==undefined||
           action.courier!==undefined||!gardenFacilities(s).stall||s.goods[action.good]<1)return false;
        const market=stallMarket(s);
        const offer=market.offers.find(v=>v.good===action.good);
        if(action.good!=='grain'&&action.good!=='honey'&&action.good!=='egg'&&action.good!=='vegetable'&&action.good!=='berry'&&action.good!=='herb'&&!offer)return false;
        if(action.stallOrder!==undefined){
          if(!offer?.bonus||market.id!==action.stallOrder)return false;
        }else if(offer?.bonus)return false; // a stale daily-price selection cannot silently change its terms
        const worker=action.stallWorker===undefined?null:courierShifts(s).find(
          ({person,time})=>time===s.time&&person.id===action.stallWorker
        )?.person;
        if(action.stallWorker!==undefined&&(!worker||s.gold<1||action.stallSale!==true))return false;
        const price=offer?.price??marketPrice(s,action.good,true);
        // Explicit sales must match the date and amount shown on their button.
        // A deferred regular sale from a previous day must not silently trade.
        if(action.stallSale===true&&(action.stallQuote!==market.id||action.stallPrice!==price))return false;
        if(action.stallSale!==true&&(action.stallQuote!==undefined||action.stallPrice!==undefined))return false;
        const net=price-Number(!!worker);
        if(action.stallOrder!==undefined)recordBoardJob(s,market.id);
        s.goods[action.good]--;
        s.gold+=net;
        s.counters.trades++;
        recordFacility(s,'stall',1,price,!!worker);
        if(worker){
          s.friends[worker.id].dispatchDay=dayAt(s.time);
          note(s,[
            worker.name[0]+'が'+GOODS[action.good].name[0]+'を露店で販売。手数料後 +'+net+' G',
            worker.name[1]+' sold '+GOODS[action.good].name[1]+' at the stall. After fees: +'+net+' G',
          ],'good');
        }else{
          if(action.stallWorker===undefined)recordMerchantSale(s);
          note(s,[GOODS[action.good].name[0]+'を露店で'+(offer?.bonus?'特売':'販売')+'。+'+price+' G',
            (offer?.bonus?'Stall special sold: ':'Stall sale: ')+GOODS[action.good].name[1]+' +'+price+' G'],'good');
        }
        return true;
      }
      if(!action.supply&&(action.courier!==undefined||action.bundleId!==undefined))return false;
      if(action.supply){
        const bundle=action.bundleId===undefined?null:dailyBundle(s);
        if(bundle&&(bundle.id!==action.bundleId||bundle.claimed))return false;
        const order=bundle??supplyOrder(s);
        if(!action.sell||!order.unlocked||action.good!==order.good)return false;
        const worker=action.courier===undefined?null:courierShifts(s).find(
          ({person,time})=>time===s.time&&person.id===action.courier
        )?.person;
        if(action.courier!==undefined&&(!order.stall||!worker))return false;
        const cost=bundle?{[order.good]:1,[bundle.extra]:1}:{[order.good]:1};
        if(!spendGoods(s,cost))return false;
        if(bundle)recordBoardJob(s,bundle.id);
        const net=order.price-Number(!!worker);
        s.gold+=net;
        s.counters.trades++;
        recordFacility(s,'delivery',bundle?2:1,order.price,!!worker);
        if(worker){
          s.friends[worker.id].dispatchDay=dayAt(s.time);
          note(s,[
            worker.name[0]+'が'+order.name[0]+'へ納品。手数料を引いて +'+net+' G',
            worker.name[1]+' delivered to '+order.name[1]+'. After fees: +'+net+' G',
          ],'good');
        }else{
          advance(s,order.hours);
          note(s,[order.name[0]+'へ納品。+'+net+' G','Delivered to '+order.name[1]+'. +'+net+' G'],'good');
        }
        return true;
      }
      const price = marketPrice(s, action.good, action.sell);
      if (action.sell ? s.goods[action.good] <= 0 : s.gold < price) return false;
      s.gold += action.sell ? price : -price;
      s.goods[action.good] += action.sell ? -1 : 1;
      s.counters.trades++;
      recordMarketTrade(s,action.good,action.sell,price);
      const item = GOODS[action.good].name;
      if(action.sell)recordMerchantSale(s);
      note(s, [
        `${item[0]}を${price} Gで${action.sell ? '売った' : '買った'}。`,
        `${action.sell ? 'Sold' : 'Bought'} ${item[1]} for ${price} G.`,
      ]);
      return true;
    }
    case 'social':
      if(activeShopBuyer(s,s.time)?.buyer.id===action.id)return false;
      return interact(s, action);
    case 'bond':
      return resolveBond(s, action);
    case 'creature-care':
      return careCreature(s,action);
    case 'community-coop':
      return applyCommunityCoop(s,action);
    case 'dining-circle':
      return applyDiningCircle(s,action);
    case 'market-guest':
      return applyMarketGuest(s,action,marketPrice);
    case 'town-warehouse':
      return applyWarehouse(s,action,marketPrice);
    case 'town-tourism':
      return applyTownTourism(s,action,marketPrice);
    case 'public-project':
      return applyPublicProject(s,action,marketPrice);
    case 'resident-correspondence':
      return applyResidentCorrespondence(s,action,addTrust);
    case 'resident-wish':
      return resolveResidentWish(s,action);
    case 'yard-expand': {
      const home=ownDwelling(s);
      if(!home||s.gold<YARD_EXPANSION_PRICE||!expandYard(home))return false;
      s.gold-=YARD_EXPANSION_PRICE;
      note(s,['隣の土地を購入し、庭を7×7へ拡張した。','Bought adjoining land, expanding the yard to 7×7.'],'good');
      return true;
    }
    case 'yard-expand-large': {
      const home=ownDwelling(s),cost=LARGE_YARD_COST;
      if(!home||action.revision!==s.revision||s.surfaceTrip||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.shelterTrail||s.journey.expedition||
        !Number.isSafeInteger(s.gold)||s.gold<cost.gold||!Number.isSafeInteger(s.goods.timber)||s.goods.timber<cost.timber||
        !Number.isSafeInteger(s.goods.ore)||s.goods.ore<cost.ore||!expandYard(home,9))return false;
      s.gold-=cost.gold;s.goods.timber-=cost.timber;s.goods.ore-=cost.ore;
      note(s,['東と南の用地を整備し、庭を9×9へ拡張した。','Prepared adjoining land, expanding the yard to 9×9.','ひがしと みなみの とちを ととのえ、にわを9×9に ひろげた。'],'good');
      return true;
    }
    case 'yard-expand-estate': {
      const home=ownDwelling(s),target=home?nextEstateSide(yardSide(home.plot)):undefined;
      if(!home||target===undefined||action.target!==target||action.revision!==s.revision||s.surfaceTrip||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.shelterTrail||s.journey.expedition)return false;
      const cost=ESTATE_EXPANSION_COST[target];
      if(!Number.isSafeInteger(s.gold)||s.gold<cost.gold||!Number.isSafeInteger(s.goods.timber)||s.goods.timber<cost.timber||
        !Number.isSafeInteger(s.goods.ore)||s.goods.ore<cost.ore||!expandYard(home,target))return false;
      s.gold-=cost.gold;s.goods.timber-=cost.timber;s.goods.ore-=cost.ore;
      note(s,[`東と南の用地を整備し、庭を${target}×${target}へ拡張した。`,`Prepared adjoining land, expanding the yard to ${target}×${target}.`,`ひがしと みなみの とちを ととのえ、にわを${target}×${target}に ひろげた。`],'good');
      return true;
    }
    case 'yard-finish': {
      const home=ownDwelling(s);
      return Boolean(home&&action.revision===s.revision&&finishYard(home,s.goods,action.target,action.material));
    }
    case 'yard-dye': {
      const home=ownDwelling(s);
      return Boolean(home&&action.revision===s.revision&&applyFurnitureDye(home,s.goods,action.anchor,action.piece,action.dye));
    }
    case 'yard-offset': {
      const home=ownDwelling(s);
      return Boolean(home&&action.revision===s.revision&&adjustFurnitureOffset(home,action.anchor,action.piece,action.x,action.y));
    }
    case 'yard-move': {
      const home=ownDwelling(s);
      return Boolean(home&&action.revision===s.revision&&moveFurniture(home,action.source,action.target,action.direction,action.piece));
    }
    case 'yard-room': {
      const home=ownDwelling(s);
      return Boolean(home&&editRoomSetting(home,action.room,action.name,action.purpose,action.roof));
    }
    case 'edge-wall': {
      const home=ownDwelling(s);
      return Boolean(home&&editEdgeWall(home,s.goods,action.cell,action.direction,action.operation,action.material));
    }
    case 'water': {
      const home=ownDwelling(s);
      return Boolean(home&&editWater(home,action.cell,action.radius,action.mode));
    }
    case 'terrain': {
      const home=ownDwelling(s);
      return Boolean(home && editTerrain(home,action.cell,action.radius,action.mode));
    }
    case 'yard-wall-decor': {
      const home=ownDwelling(s);
      return Boolean(home&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&action.revision===s.revision&&editWallDecor(home,s.goods,action.cell,action.direction,action.art));
    }
    case 'yard-room-blueprint': {
      const home=ownDwelling(s);
      return Boolean(home&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&action.revision===s.revision&&stampRoomBlueprint(home,s.goods,action.source,action.target));
    }
    case 'yard-wall-perimeter': {
      const home=ownDwelling(s);
      return Boolean(home&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&action.revision===s.revision&&buildWallPerimeter(home,s.goods,action.from,action.to,action.material));
    }
    case 'yard-floor-area': {
      const home=ownDwelling(s);
      return Boolean(home&&!s.surfaceTrip&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&action.revision===s.revision&&layFloorArea(home,s.goods,action.from,action.to,action.material));
    }
    case 'plot': {
      const home=ownDwelling(s);
      return Boolean(home && editPlot(home,s.goods,action.cell,action.piece));
    }
    case 'build':
      return build(s, action.mode, action.worker);
    case 'craft': {
      const count = action.count ?? 1;
      if (!Number.isInteger(count) || count < 1 || count > 10) return false;
      if(action.material!==undefined){
        if(count!==1||action.worker!==undefined||action.revision!==s.revision||!['tonic','ration'].includes(action.recipe)||!materialMatches(s,action.material,RECIPES[action.recipe as Recipe].cost))return false;
        if(!craft(s,action.recipe))return false;
        const sample=consumeMaterial(s,action.material);
        s.goods[action.recipe as Recipe]+=sample.grade;
        if(gardenFacilities(s).recipes.includes(action.recipe as Recipe))recordFacility(s,'workshop',sample.grade,0,false);
        note(s,['選別した原料で製作数＋'+sample.grade+'。','Selected material yields +'+sample.grade+' additional supplies.','せんべつした ざいりょうで せいさくすう＋'+sample.grade+'。'],'good');
        return true;
      }
      if (count === 1) return craft(s, action.recipe, action.worker);
      // Only deterministic basic supplies may be queued. Recheck the full cost first,
      // then execute the existing recipe once per hour; stop immediately on defeat.
      if (action.worker !== undefined || !Object.hasOwn(RECIPES, action.recipe)) return false;
      const entry = RECIPES[action.recipe as Recipe];
      if (!GOOD_IDS.every(good => s.goods[good] >= ((entry.cost as Partial<Goods>)[good] ?? 0) * count)) return false;
      let completed = 0;
      while (completed < count && s.hp > 0 && craft(s, action.recipe)) completed++;
      if (!completed) return false;
      if (completed < count) note(s, [`製作を中断（${completed}/${count}）。`, `Crafting stopped (${completed}/${count}).`, `せいさくを ちゅうだん（${completed}/${count}）。`], 'risk');
      return true;
    }
    case 'fabricate': {
      const practiceDay=dayAt(s.time),bonus=lifePracticeMastered(s,'craft');
      if(action.material!==undefined){
        if(!Object.hasOwn(BLUEPRINTS,action.recipe)||action.revision!==s.revision||s.gear.length>=120)return false;
        const plan=blueprint(action.recipe);
        if(!('slot' in plan.output)||plan.output.masterwork||!materialMatches(s,action.material,plan.cost)||!['alpine','ember','sky'].includes(action.material))return false;
      }
      const previous=s.nextGear;
      if(!fabricate(s,action.recipe))return false;
      if(action.material!==undefined){
        const gear=s.gear.find(g=>g.id==='gear-'+previous);if(!gear)return false;
        gear.material=consumeMaterial(s,action.material);gear.power+=gear.material.grade;
        note(s,['選別した原料で装備性能＋'+gear.material.grade+'。','Selected material adds power +'+gear.material.grade+'.','せんべつした ざいりょうで そうびの せいのう＋'+gear.material.grade+'。'],'good');
      }
      if(bonus)awardExperience(s,2);
      recordLifePractice(s,'craft',practiceDay);
      return true;
    }
    case 'build-improvement':
      return buildImprovement(s, action.improvement);
    case 'recover-gear':
      return recoverGear(s, action.id, action.revision);
    case 'temper-gear':
      return temperGear(s, action.id, action.choice, action.revision);
    case 'service-gear':
      return serviceGear(s,action.id,action.revision);
    case 'equip':
    case 'salvage':
    case 'sell-gear': {
      const gear = s.gear.find((item) => item.id === action.id);
      if (!gear || Object.values(s.frontier.lent).includes(gear.id)) return false;
      if (action.type === 'equip') {
        if (gear.slot === 'weapon' && (s.frontier.offhand === gear.id || twoHanded(gear.weapon))) s.frontier.offhand = null;
        s.equipment[gear.slot] = gear.id;
        adjustGearCaps(s);
      } else {
        if (s.equipment[gear.slot] === gear.id || s.frontier.offhand === gear.id) return false;
        s.gear = s.gear.filter((item) => item.id !== gear.id);
        if (action.type === 'salvage') s.goods.ore += quickSalvageOre(gear);
        else s.gold += gearValue(gear);
      }
      const name = gearName(gear);
      const words =
        action.type === 'equip'
          ? ['装備', 'Equipped']
          : action.type === 'salvage'
            ? ['分解', 'Salvaged']
            : ['売却', 'Sold'];
      note(s, [`${name[0]}を${words[0]}した。`, `${words[1]} ${name[1]}.`]);
      return true;
    }
    case 'train':
      if (!STAT_IDS.includes(action.stat) || s.talent <= 0 || s.character.stats[action.stat] >= 12)
        return false;
      s.talent--;
      s.character.stats[action.stat]++;
      return true;
    case 'use':
      return useSupply(s, action.good);
    case 'lesson':
      if (s.inspirationLessonDay === dayAt(s.time)) return false;
      s.inspirationLessonDay = dayAt(s.time);
      s.counters.lessons++;
      advance(s, 1);
      if (action.correct > 0) {
        awardInspiration(s);
        awardExperience(s, 8);
        note(
          s,
          ['学園の復習でひらめきを得た。', 'Reviewing your lessons gave you Inspiration.'],
          'good',
        );
      } else {
        awardExperience(s, 3);
        note(s, ['授業の復習をした。', 'You review your lessons.']);
      }
      return true;
    case 'mission': {
      if (s.mission || s.fulfilled.includes(action.id)) return false;
      const order = missionsAt(s.location, s.time).find((mission) => mission.id === action.id);
      if (!order) return false;
      s.mission = { ...order, baseline: s.townWork[addressKey(order.from)] ?? 0 };
      note(s, [`「${order.title[0]}」を引き受けた。`, `Accepted “${order.title[1]}”.`]);
      return true;
    }
    case 'claim-mission':
      return claimMission(s);
    case 'cancel-mission':
      if (!s.mission) return false;
      s.mission = null;
      return true;
    default:
      return false;
  }
}
