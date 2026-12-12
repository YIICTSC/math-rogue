import {FISH_CATALOG,FISH_IDS,isOriginalFish,isWave7Fish,isWave8Fish,isWave9Fish,isWave10Fish,isWave11Fish,isWave12Fish,isWave13Fish,isWave14Fish,isWave15Fish,isWave20Fish,FISH_WAVE9_STATIONS,FISH_WAVE10_STATIONS,FISH_WAVE11_STATIONS,FISH_WAVE12_STATIONS,FISH_WAVE13_STATIONS,FISH_WAVE14_STATIONS,FISH_WAVE15_STATIONS,FISH_WAVE20_STATIONS,type FishId,type Wave8FishId} from './fishCatalog';
import {INSECTS,INSECT_IDS,isOriginalInsect,isWave9Insect,isWave10Insect,isWave11Insect,isWave14Insect,isWave15Insect,isWave16Insect,isWave17Insect,isWave18Insect,type InsectId} from './insectCatalog';
import {SEA_CATALOG,SEA_IDS,ORIGINAL_SEA_SHORE,ORIGINAL_SEA_REEF,SEA_WAVE8_SHORE,SEA_WAVE8_SEABED,SEA_WAVE8_TIDAL,SEA_WAVE8_REEF,SEA_WAVE9_TIDAL,SEA_WAVE9_DEEP,SEA_WAVE10_SHORE,SEA_WAVE10_OPEN,SEA_WAVE11_STATIONS,type SeaId} from './seaCatalog';
import {FOSSIL_CATALOG,type FossilId} from './fossilCatalog';
import {MUSEUM_SLOTS,MUSEUM_FOSSIL_TRAYS,MUSEUM_FOSSIL_SHOWCASE,hasFossilShowcase} from './museumLayout';
import type {MuseumHabitat} from './museum';
import {habitatExpandedStationPoint} from './museumHabitatFloorPlans';
export type MuseumRoom='fossil'|MuseumHabitat;
export type ExhibitId=FossilId|FishId|InsectId|SeaId;
export type LocalizedLabel=readonly [string,string,string];
export type HallStation={id:string;x:number;z:number;span:number;label:LocalizedLabel;ids:readonly ExhibitId[]};
export const INSECT_FLOWER_ANNEX={x:8.38,z:4.92,width:1.16,depth:1.30} as const;
export const MUSEUM_ROOMS:readonly MuseumRoom[]=['fossil','fish','insect','sea'];
export const MUSEUM_ROOM_NAMES:Record<MuseumRoom,LocalizedLabel>={
 fossil:['化石展示室','Fossil gallery','かせき てんじしつ'],
 fish:['魚の水族館','Aquarium','さかなの すいぞくかん'],
 insect:['昆虫展示室','Insect gallery','こんちゅう てんじしつ'],
 sea:['海の幸展示室','Sea life gallery','うみの さち てんじしつ'],
};
export const EXHIBIT_INFO={...FOSSIL_CATALOG,...FISH_CATALOG,...INSECTS,...SEA_CATALOG};
// The new entrance cases have their placards on the inward face. Avoid
// stealing inspection from already donated displays along the z=6 side lane.
export const isSideFishBasin=(station:HallStation)=>FISH_WAVE20_STATIONS.some(n=>n.id===station.id);
// The wall basins have paired viewing guides in the central aisle. Their
// explicit controls don't take over the long-established nearest-case action.
export const museumSideFishGuide=(station:HallStation)=>({x:station.x<0?3.50:4.50,z:2.37});
export const museumSideFishBasinReach=(station:HallStation,position:{x:number;z:number})=>{
 const guide=museumSideFishGuide(station);
 return isSideFishBasin(station)&&Math.abs(position.x-guide.x)<=.28&&Math.abs(position.z-guide.z)<=.54;
};
export const museumStationFacesPlayer=(station:HallStation,_position:{x:number;z:number})=>!isSideFishBasin(station);
// Plaques face the aisle rather than the far side of the display glass.
const observationPlaqueOffset:Partial<Record<string,number>>={
 'river-surface-and-depth':.27,'coastal-reef-and-tidal':-.27,
 'river-shapes':.32,'coastal-shapes':-.32,'flowers-flight':-.25,
};
export const museumObservationPlaqueX=(station:HallStation)=>station.x+(observationPlaqueOffset[station.id]??0);
export const museumObservationDistance=(station:HallStation,position:{x:number;z:number})=>
 Math.hypot(position.x-museumObservationPlaqueX(station),position.z-station.z);
const build=(x:number,z:number,id:string,label:LocalizedLabel,ids:readonly ExhibitId[],span:number):HallStation=>({x,z,id,label,ids,span});
const freshwater=FISH_IDS.filter(id=>FISH_CATALOG[id].water==='river');
const saltwater=FISH_IDS.filter(id=>FISH_CATALOG[id].water==='sea');
const wave8FishCase={
 islandOyanirami:'river-shapes',islandSnakehead:'river-shapes',
 islandFreshwaterGoby:'river-fins',islandBrookLamprey:'river-fins',
 islandButterflyfish:'coastal-shapes',islandLionfish:'coastal-shapes',
 islandFrogfish:'ocean-silhouettes',islandSawfish:'ocean-silhouettes',
} as const satisfies Record<Wave8FishId,'river-shapes'|'river-fins'|'coastal-shapes'|'ocean-silhouettes'>;
const nextForCase=(id:(typeof wave8FishCase)[Wave8FishId])=>FISH_IDS.filter(f=>isWave8Fish(f)&&wave8FishCase[f]===id);
const wave6Fish=(id:FishId)=>isOriginalFish(id)&&!isWave7Fish(id)&&!isWave8Fish(id)&&!isWave9Fish(id)&&!isWave10Fish(id)&&!isWave11Fish(id)&&!isWave12Fish(id)&&!isWave13Fish(id)&&!isWave14Fish(id)&&!isWave15Fish(id)&&!isWave20Fish(id);
const originalRoomStations: Record<MuseumRoom,readonly HallStation[]>={
 fossil:[...MUSEUM_SLOTS.map(s=>build(s.x,s.z,s.id,FOSSIL_CATALOG[s.id].names,hasFossilShowcase(s.id)?[s.id,...MUSEUM_FOSSIL_SHOWCASE[s.id]]:[s.id],.45)),
  ...MUSEUM_FOSSIL_TRAYS.map(s=>build(s.x,s.z,s.id,s.label,s.ids,.45))],
 fish:[
  build(2.05,2.2,'freshwater',['川の水槽','Freshwater tank','かわの すいそう'],freshwater.filter(id=>!isOriginalFish(id)),.91),
  build(5.95,2.2,'saltwater',['海の水槽','Saltwater tank','うみの すいそう'],saltwater.filter(id=>!isOriginalFish(id)),.91),
  build(1.29,4.18,'river-shapes',['川魚の体くらべ','River fish shapes','かわざかなの からだくらべ'],[...freshwater.filter(wave6Fish),...nextForCase('river-shapes')],.91),
  build(6.71,4.18,'coastal-shapes',['海の魚のひれくらべ','Coastal fins and bodies','うみの さかなの ひれくらべ'],[...saltwater.filter(wave6Fish),...nextForCase('coastal-shapes')],.91),
  // Preserve the main center aisle and both existing side rows.
  build(1,5.89,'river-fins',['川のひれと頭のかたち','River fins and head shapes','かわの ひれと あたまの かたち'],[...freshwater.filter(isWave7Fish),...nextForCase('river-fins')],.68),
  build(7,5.89,'ocean-silhouettes',['海の魚の体くらべ','Ocean fish silhouettes','うみの さかなの からだくらべ'],[...saltwater.filter(isWave7Fish),...nextForCase('ocean-silhouettes')],.68),
  ...FISH_WAVE9_STATIONS,
  ...FISH_WAVE10_STATIONS,
  ...FISH_WAVE11_STATIONS,
  ...FISH_WAVE12_STATIONS,
  ...FISH_WAVE13_STATIONS,
  ...FISH_WAVE14_STATIONS,
  ...FISH_WAVE15_STATIONS,
  ...FISH_WAVE20_STATIONS,
 ],
 insect:[
  build(1.3,2.25,'rocks',['岩場の生きもの','Life around rocks','いわばの いきもの'],INSECT_IDS.filter(id=>!isOriginalInsect(id)&&INSECTS[id].habitat==='rock'),.55),
  build(4,2.25,'flowers',['花に集まる虫','Flower visitors','はなに あつまる むし'],INSECT_IDS.filter(id=>!isOriginalInsect(id)&&INSECTS[id].habitat==='flower'),.55),
  build(6.7,2.25,'trees',['木のそばの虫','Tree dwellers','きの そばの むし'],INSECT_IDS.filter(id=>!isOriginalInsect(id)&&INSECTS[id].habitat==='tree'),.55),
  build(1.3,4.18,'rocks-shapes',['岩場の脚とはさみ','Rock dwellers: legs and pincers','いわばの あしと はさみ'],INSECT_IDS.filter(id=>isOriginalInsect(id)&&!isWave9Insect(id)&&!isWave10Insect(id)&&!isWave11Insect(id)&&!isWave14Insect(id)&&!isWave15Insect(id)&&!isWave16Insect(id)&&!isWave17Insect(id)&&!isWave18Insect(id)&&INSECTS[id].habitat==='rock'),.55),
  // The wing-shape cabinet is in a display alcove, not across the walking lane.
  build(INSECT_FLOWER_ANNEX.x,INSECT_FLOWER_ANNEX.z,'flowers-flight',['花辺の羽のかたち','Flower visitors: wing shapes','はなべの はねの かたち'],INSECT_IDS.filter(id=>isOriginalInsect(id)&&!isWave9Insect(id)&&!isWave10Insect(id)&&!isWave11Insect(id)&&!isWave14Insect(id)&&!isWave15Insect(id)&&!isWave16Insect(id)&&!isWave17Insect(id)&&!isWave18Insect(id)&&INSECTS[id].habitat==='flower'),.55),
  build(6.7,4.03,'trees-shapes',['木に集まる虫くらべ','Tree dwellers up close','きに あつまる むし くらべ'],INSECT_IDS.filter(id=>isOriginalInsect(id)&&!isWave9Insect(id)&&!isWave10Insect(id)&&!isWave11Insect(id)&&!isWave14Insect(id)&&!isWave15Insect(id)&&!isWave16Insect(id)&&!isWave17Insect(id)&&!isWave18Insect(id)&&INSECTS[id].habitat==='tree'),.55),
  build(1.3,5.67,'rocks-wave9',['石の下にくらす虫','Insects under stones','いしの したの むし'],INSECT_IDS.filter(id=>isWave9Insect(id)&&INSECTS[id].habitat==='rock'),.55),
  build(4,1.08,'flowers-wave9',['花の近くの羽と殻','Wings and shells near flowers','はなの そばの はねと から'],INSECT_IDS.filter(id=>isWave9Insect(id)&&INSECTS[id].habitat==='flower'),.55),
  build(6.7,5.75,'trees-wave9',['樹皮と葉の虫','Insects on leaves and bark','きの かわと はっぱの むし'],INSECT_IDS.filter(id=>isWave9Insect(id)&&INSECTS[id].habitat==='tree'),.55),
  build(1.3,1.08,'rocks-wave10',['地面を歩く虫の体','Ground-insect body shapes','じめんを あるく むしの からだ'],INSECT_IDS.filter(id=>isWave10Insect(id)&&INSECTS[id].habitat==='rock'),.55),
  build(2.65,1.08,'flowers-wave10',['花辺の訪問者','Visitors to the flowers','はなべの むし'],INSECT_IDS.filter(id=>isWave10Insect(id)&&INSECTS[id].habitat==='flower'),.55),
  build(6.7,1.08,'trees-wave10',['枝先の虫と触角','Tree insects and feelers','えださきの むしと しょっかく'],INSECT_IDS.filter(id=>isWave10Insect(id)&&INSECTS[id].habitat==='tree'),.55),
  build(.95,6.41,'rocks-wave11',['石垣の小さな虫','Insects along the stone wall','いしがきの ちいさな むし'],INSECT_IDS.filter(id=>isWave11Insect(id)&&INSECTS[id].habitat==='rock'),.55),
  build(5.72,1.39,'flowers-wave11',['花の虫の体と翅','Flower visitors: bodies and wings','はなの むしの からだと はね'],INSECT_IDS.filter(id=>isWave11Insect(id)&&INSECTS[id].habitat==='flower'),.55),
  build(7.05,6.41,'trees-wave11',['葉に似た虫と泡','Leaf shapes and foam','はに にた むしと あわ'],INSECT_IDS.filter(id=>isWave11Insect(id)&&INSECTS[id].habitat==='tree'),.55),
  // Both cabinets flank the entry lane without moving or masking the previous 15.
  build(2.68,5.8,'wetland-wave14',['水辺と草の虫','Wetland and meadow insects','みずべと くさの むし'],['islandWaterStrider','islandWhirligig','islandCaddisLarva','islandDamselfly'],.55),
  build(5.32,5.8,'adaptations-wave14',['体のつくりの違い','How insect bodies are built','むしの からだの つくり'],['islandOrchidMantis','islandMantidfly','islandCottonyScale','islandDobsonfly'],.55),
  // Middle wall lanes leave the central aisle and all prior station positions intact.
  build(1.3,3.2,'edge-life-wave15',['境目で見つかる虫','At the water and woodland edges','みずべと きわで みつかる むし'],['islandShoreBug','islandWaterScorpion','islandWaterPenny','islandBarklouse'],.55),
  build(6.7,3.2,'tools-of-insects-wave15',['虫の体の道具','Insects and their built-in tools','むしの からだの どうぐ'],['islandPaperWasp','islandVineHawkLarva','islandWoolCarder','islandClickBeetle'],.55),
  // Gap between these cases remains wide enough for the established central passage.
  build(2.90,3.2,'aquatic-connections-wave16',['水中から陸へ','From submerged to shore','みずの なかから りくへ'],['islandBackswimmer','islandScavengerLarva','islandWinglessRoach','islandSapBeetle'],.55),
  build(5.10,3.2,'wings-and-colors-wave16',['翅のかたちと模様','Wing angles and patterns','はねの かたちと もよう'],['islandGrassSkipper','islandStripedBlister','islandCruciferBug','islandFeatherwing'],.55),
  // Space the two matching two-row cabinets to leave turning room on the path.
  build(2.89,4,'habitat-comparisons-wave17',['水辺・花・木の虫くらべ','Compare insects from water, flowers and trees','みずべ・はな・きの むし くらべ'],['islandDivingBeetle','islandMosquitoLarva','islandTumblingBeetle','islandHandmaidenMoth','islandCaseLeafBeetle','islandBarkBeetle'],.55),
  build(5.11,4,'adapted-forms-wave18',['水と花と木に合う形','Forms suited to water, flowers and trees','みず・はな・きに あう かたち'],['islandGiantWaterBug','islandPygmyBoatman','islandGreenBottle','islandChalcidWasp','islandHorntail','islandCicadaMothLarva'],.55),
 ],
 sea:[
  build(2.05,2.2,'shore',['海辺の生きもの','Coastal life','うみべの いきもの'],[...SEA_IDS.slice(0,4),...SEA_WAVE8_SHORE],.91),
  build(5.95,2.2,'sea-floor',['海底の生きもの','Seabed life','かいていの いきもの'],[...SEA_IDS.slice(4,8),...SEA_WAVE8_SEABED],.91),
  // Keep the x=3 and x=5 routes from the entrance to the back tanks open.
  build(1.55,4.18,'tidal-margins',['潮だまりの殻と脚','Tidal shells and legs','しおだまりの からと あし'],[...ORIGINAL_SEA_SHORE,...SEA_WAVE8_TIDAL],.91),
  build(6.45,4.18,'rocky-reef',['岩礁のひれと触手','Reef fins and tentacles','いわばの ひれと しょくしゅ'],[...ORIGINAL_SEA_REEF,...SEA_WAVE8_REEF],.91),
  build(1,5.89,'inshore-shells',['浅瀬の殻と脚','Inshore shells and limbs','あさせの からと あし'],SEA_WAVE9_TIDAL,.68),
  build(7,5.89,'seabed-forms',['底にくらす生きもの','Shapes of the seabed','そこに くらす いきもの'],SEA_WAVE9_DEEP,.68),
  build(2.04,1.01,'shore-microhabitats',['浅い海の岩と砂','Shallow rocks and sand','あさい うみの いわと すな'],SEA_WAVE10_SHORE,.68),
  build(5.96,1.01,'marine-meadows',['海草と沖の生きもの','Seagrass and offshore life','うみの くさと おきの いきもの'],SEA_WAVE10_OPEN,.68),
  ...SEA_WAVE11_STATIONS,
 ],
};

const expanded=(room:'fish'|'insect'|'sea')=>originalRoomStations[room].map(station=>{
 const position=habitatExpandedStationPoint(room,station.id);
 return position?{...station,...position}:station;
});
export const MUSEUM_ROOM_STATIONS:Record<MuseumRoom,readonly HallStation[]> = {
 fossil:originalRoomStations.fossil,
 fish:expanded('fish'),insect:expanded('insect'),sea:expanded('sea'),
};
