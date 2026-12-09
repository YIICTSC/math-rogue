import {SALON,SALON_NAME} from './islandSalonData';
import {CLOTHES,CLOTHES_NAME} from './islandClothesData';
import {RESORT_SITE,RESORT_NAME} from "./islandResortData";
import {SUPER_SITE,SUPER_NAME} from "./islandSupermarketData";
import {FAIR_SITE,FAIR_NAME} from "./islandFairData";
import {AIR_SITE,AIR_NAME} from './islandAirportData';
import {TOWN_SITE,TOWN_NAME} from './islandTownHallData';
import {SPRING_SITE,SPRING_NAME} from './islandSpringData';
import {CAMP_SITE,CAMP_NAME} from './islandCampData';
import {SEED_SHOP,SEED_SHOP_NAME} from './islandSeedShopData';
import {LAB_NAME} from './islandWeatherLabData';
import {CINEMA_NAME} from './islandCinemaData';
import {TAILOR_NAME} from './islandTailorData';
import {RETAIL_NAMES} from './islandRetailData';
import {WIND_HALL_NAMES} from './islandWindHallData';
import {PARK_NAMES} from './islandParkData';
import {CAMPUS_NAMES} from './islandCampusData';
/** Read-only appearance shared by the scene, signposts and island map. */
export const ISLAND_FACILITY_VISUAL={
 [SALON]:{color:'#b57586',wall:'#f2ded8',trim:'#804d72',symbol:'髪',name:SALON_NAME},
 [CLOTHES]:{color:'#407e8b',wall:'#eddbb9',trim:'#385e71',symbol:'服',name:CLOTHES_NAME},
 [RESORT_SITE]:{color:"#68b3b3",wall:"#e9d1a0",trim:"#4d827a",symbol:"≈",name:RESORT_NAME},
 [SUPER_SITE]:{color:"#7caa74",wall:"#e8ead3",trim:"#386a61",symbol:"▥",name:SUPER_NAME},
 [FAIR_SITE]:{color:"#d99284",wall:"#f8dda4",trim:"#773b5c",symbol:"★",name:FAIR_NAME},
 [AIR_SITE]:{color:'#6aabab',wall:'#e4ebe2',trim:'#355877',symbol:'✈',name:AIR_NAME},
 [TOWN_SITE]:{color:'#526f62',wall:'#ede0ba',trim:'#805d47',symbol:'⌂',name:TOWN_NAME},
 [SPRING_SITE]:{color:'#405a64',wall:'#e4c497',trim:'#7b4b41',symbol:'♨',name:SPRING_NAME},
 [CAMP_SITE]:{color:'#8d8058',wall:'#e2bd7a',trim:'#5a6947',symbol:'△',name:CAMP_NAME},
 [SEED_SHOP]:{color:'#6a915d',wall:'#f2dfaa',trim:'#3e684c',symbol:'芽',name:SEED_SHOP_NAME},
 'facility-weather-lab':{color:'#588e9d',wall:'#d6e7e3',trim:'#2a6379',symbol:'雲',name:LAB_NAME},
 'facility-cinema':{color:'#945478',wall:'#efe0c9',trim:'#57395f',symbol:'映',name:CINEMA_NAME},
 'facility-tailor':{color:'#a95e83',wall:'#f3e4c9',trim:'#724569',symbol:'糸',name:TAILOR_NAME},
 'facility-furniture':{color:'#bd8c5b',wall:'#efddbd',trim:'#785242',symbol:'椅',name:RETAIL_NAMES['facility-furniture']},
 'facility-grocery':{color:'#749853',wall:'#f4dbaf',trim:'#476f49',symbol:'籠',name:RETAIL_NAMES['facility-grocery']},
 'facility-wind-hall':{color:'#b57b54',wall:'#eedabb',trim:'#735084',symbol:'♪',name:WIND_HALL_NAMES},
 'facility-park':{color:'#6b9b57',wall:'#efe3b7',trim:'#52774b',symbol:'葉',name:PARK_NAMES},
 'facility-school':{color:'#2f806d',wall:'#e8e0b8',trim:'#205d56',symbol:'学',name:CAMPUS_NAMES['facility-school']},
 'facility-gym':{color:'#d07c47',wall:'#efe0cd',trim:'#973e35',symbol:'走',name:CAMPUS_NAMES['facility-gym']},
 'facility-museum':{color:'#7669a8',wall:'#e5d6c8',trim:'#514977',symbol:'◆',name:['島の博物館','Island museum','しまの はくぶつかん']},
 'facility-greenhouse':{color:'#609e80',wall:'#bfe2d4',trim:'#366f57',symbol:'✦',name:['温室','Greenhouse','おんしつ']},
 'facility-bakery':{color:'#b65e50',wall:'#f8d4a4',trim:'#805146',symbol:'●',name:['朝やけパン工房','Sunrise Bakehouse','あさやけ パンこうぼう']},
 'facility-lunch':{color:'#c79147',wall:'#f1e6b3',trim:'#865d36',symbol:'■',name:['島の給食室','Island lunch room','しまの きゅうしょくしつ']},
 'facility-bank':{color:'#566e9a',wall:'#d8e2ed',trim:'#394e76',symbol:'円',name:['島の銀行','Island bank','しまの ぎんこう']},
 'facility-post':{color:'#db795b',wall:'#f7d9b6',trim:'#9b4c45',symbol:'✉',name:['島の郵便局','Island post office','しまの ゆうびんきょく']},
 'facility-sky':{color:'#54638b',wall:'#c9d6df',trim:'#394e75',symbol:'☾',name:['月あかり天文台','Moonlight Observatory','つきあかり てんもんだい']},
 'facility-library':{color:'#597d91',wall:'#e6dbc2',trim:'#345765',symbol:'▤',name:['潮風図書館','Sea Breeze Library','しおかぜ としょかん']},
 'facility-villa-yuzuha':{color:'#c76d81',wall:'#f5d4ae',trim:'#935466',symbol:'花',name:['ゆずはの花の別荘','Yuzuha’s flower villa','ゆずはの はなの べっそう']},
 'facility-villa-mameta':{color:'#627da4',wall:'#efdbb1',trim:'#424c7b',symbol:'★',name:['まめたの星見別荘','Mameta’s stargazing villa','まめたの ほしみ べっそう']},
 'facility-villa-shion':{color:'#419791',wall:'#d7eade',trim:'#347673',symbol:'波',name:['しおんの海辺の別荘','Shion’s seaside villa','しおんの うみべの べっそう']},
 'facility-clinic':{color:'#88aca1',wall:'#f6f0df',trim:'#2d796e',symbol:'✚',name:['木もれび診療所','Sunbeam clinic','こもれび しんりょうじょ']},
 'facility-cafe':{color:'#6b8d65',wall:'#f1e0c0',trim:'#4f6749',symbol:'☕',name:['こもれび喫茶','Sunbeam Café','こもれび きっさ']},
} as const;
export function islandFacilityVisual(id:string){
 return Object.hasOwn(ISLAND_FACILITY_VISUAL,id)?ISLAND_FACILITY_VISUAL[id as keyof typeof ISLAND_FACILITY_VISUAL]:undefined;
}
