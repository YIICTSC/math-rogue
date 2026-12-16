import type {DishGroup,DishIngredient} from './farmCatalog';

export const PANTRY_STOCK={
 islandRice:{names:['お米','Rice','おこめ'],price:12,color:'#f2e9cd'},
 firmTofu:{names:['木綿豆腐','Firm tofu','もめん どうふ'],price:15,color:'#f7eed1'},
 misoPaste:{names:['みそ','Miso','みそ'],price:9,color:'#9d6744'},
 kelpStock:{names:['昆布だし','Kelp stock','こんぶだし'],price:8,color:'#d4ad68'},
 freshGinger:{names:['ショウガ','Ginger','ショウガ'],price:9,color:'#d8b170'},
 barleyTea:{names:['麦茶用の麦','Roasted barley','むぎちゃの むぎ'],price:7,color:'#967343'},
 islandNoodles:{names:['うどん用の麺','Udon noodles','うどんの めん'],price:13,color:'#e9d8ab'},
 sweetRiceFlour:{names:['もち粉','Glutinous rice flour','もちこ'],price:11,color:'#f2ebdb'},
 redBeanPaste:{names:['小豆あん','Sweet red bean paste','あずきあん'],price:14,color:'#75495f'},
 chickenThigh:{names:['鶏もも肉','Chicken thigh','とり ももにく'],price:25,color:'#efa582'},
 gingerSoyGlaze:{names:['ショウガしょうゆだれ','Ginger soy glaze','ショウガ しょうゆだれ'],price:12,color:'#a36141'},
 kinako:{names:['きなこ','Roasted soybean flour','きなこ'],price:9,color:'#e7b779'},
 greenTeaLeaves:{names:['緑茶の葉','Green tea leaves','りょくちゃの は'],price:10,color:'#55945a'},
} as const;
export type PantryItem=keyof typeof PANTRY_STOCK;
export const PANTRY_IDS=Object.keys(PANTRY_STOCK) as PantryItem[];
export const isPantryItem=(v:unknown):v is PantryItem=>typeof v==='string'&&Object.hasOwn(PANTRY_STOCK,v);
export const parsePantryRevision=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=1&&value<=1_000_000?value:undefined;
/** Cooked components whose portions can be assembled into trays. Existing dishes keep their IDs. */
export type TrayIngredient='whiteRice'|'carrotKinpira'|'tofuClearBroth'|'tomatoTofu'|'barleyIcedTea'|'islandMinestrone'|'milkRoll'|'orchardFruitBowl'|'applePearJuice'|'pumpkinRicePorridge'|'soyCorn'|'toriteriMixedRice'|'milkFriedKinakoRoll'|'gardenRootMiso'|'cabbageSlaw'|'carrotSoup'|'tomatoSalad';
export type FamilyVessel='rice'|'triangle'|'ricePan'|'side'|'broth'|'glass'|'mug'|'tray'|'fish'|'roll'|'noodle'|'noodlePan'|'riceCake'|'skewer'|'dessertCup';
const family=(names:readonly [string,string,string],group:DishGroup,price:number,vessel:FamilyVessel,...ingredients:DishIngredient[])=>({names,group,price,vessel,ingredients});
export const KITCHEN_FAMILY_RECIPES={
 whiteRice:family(['炊きたてごはん','Steamed rice','たきたて ごはん'],'rice',19,'rice',['islandRice',1]),
 butterCornRice:family(['コーンの炊き込みごはん','Corn rice','コーンの たきこみ ごはん'],'rice',61,'rice',['islandRice',1],['sweetCorn',1],['kelpStock',1]),
 gingerRiceBall:family(['ニンジンとショウガのおにぎり','Carrot and ginger rice ball','ニンジンと ショウガの おにぎり'],'rice',52,'triangle',['islandRice',1],['carrot',1],['freshGinger',1]),
 tofuRiceBowl:family(['甘みそ豆腐丼','Tofu and miso rice bowl','あまみそ とうふどん'],'rice',47,'rice',['islandRice',1],['firmTofu',1],['misoPaste',1]),
 tomatoKelpRisotto:family(['トマトと昆布だしのリゾット','Tomato and kelp risotto','トマトと こんぶだしの リゾット'],'rice',58,'ricePan',['islandRice',1],['tomato',1],['kelpStock',1]),
 pumpkinRicePorridge:family(['カボチャのおかゆ','Pumpkin rice porridge','カボチャの おかゆ'],'rice',74,'rice',['islandRice',1],['pumpkin',1],['kelpStock',1]),
 gingerEggplantRice:family(['焼きナスのショウガごはん','Grilled eggplant and ginger rice','やきナスの ショウガごはん'],'rice',67,'ricePan',['islandRice',1],['eggplant',1],['freshGinger',1]),
 carrotKinpira:family(['ニンジンのきんぴら','Carrot and ginger kinpira','ニンジンの きんぴら'],'side',40,'side',['carrot',1],['freshGinger',1]),
 soyCorn:family(['トウモロコシのみそ和え','Miso-dressed corn','トウモロコシの みそあえ'],'side',59,'side',['sweetCorn',1],['misoPaste',1]),
 misoPotato:family(['みそじゃが','Miso potatoes','みそじゃが'],'side',49,'side',['potato',1],['misoPaste',1]),
 kelpCabbage:family(['キャベツの昆布だし煮','Cabbage simmered in kelp stock','キャベツの こんぶだしに'],'side',53,'side',['cabbage',1],['kelpStock',1]),
 tomatoTofu:family(['トマトの冷ややっこ','Chilled tofu and tomato','トマトの ひややっこ'],'side',50,'side',['firmTofu',1],['tomato',1]),
 misoEggplant:family(['ナスの田楽','Eggplant dengaku','ナスの でんがく'],'side',56,'side',['eggplant',1],['misoPaste',1]),
 tofuClearBroth:family(['豆腐のすまし汁','Clear kelp broth with tofu','とうふの すましじる'],'soup',34,'broth',['firmTofu',1],['kelpStock',1]),
 gardenRootMiso:family(['根菜のみそ汁','Root vegetable miso soup','こんさいの みそしる'],'soup',73,'broth',['carrot',1],['potato',1],['misoPaste',1],['kelpStock',1]),
 barleyIcedTea:family(['冷たい麦茶','Iced barley tea','つめたい むぎちゃ'],'drink',13,'glass',['barleyTea',1]),
 islandGreenTea:family(['島の緑茶','Island green tea','しまの りょくちゃ'],'drink',16,'mug',['greenTeaLeaves',1]),
 watermelonJuice:family(['富里スイカのジュース','Tomisato watermelon juice','とみさとの スイカジュース'],'drink',71,'glass',['tomisatoWatermelon',1]),
 applePearJuice:family(['リンゴとナシのジュース','Apple and pear juice','リンゴと ナシの ジュース'],'drink',52,'glass',['apple',1],['pear',1]),
 peachMilkDrink:family(['モモのミルクドリンク','Peach milk drink','モモの ミルクドリンク'],'drink',45,'glass',['peach',1],['islandMilk',1]),
 mandarinGingerTea:family(['ミカンのショウガ茶','Mandarin ginger tea','ミカンの ショウガちゃ'],'drink',43,'mug',['orange',1],['freshGinger',1]),
 islandCanteenTray:family(['島の野菜給食','Island vegetable lunch tray','しまの やさいきゅうしょく'],'set',109,'tray',['whiteRice',1],['carrotKinpira',1],['tofuClearBroth',1]),
 summerCanteenTray:family(['ひんやり夏の給食','Cool summer lunch tray','ひんやり なつの きゅうしょく'],'set',96,'tray',['whiteRice',1],['tomatoTofu',1],['barleyIcedTea',1]),
 bakerCanteenTray:family(['パン屋さんの給食','Bakehouse lunch tray','パンやさんの きゅうしょく'],'set',188,'tray',['milkRoll',1],['islandMinestrone',1],['applePearJuice',1]),
 orchardCanteenTray:family(['果樹園のおかゆ膳','Orchard porridge tray','かじゅえんの おかゆぜん'],'set',242,'tray',['pumpkinRicePorridge',1],['soyCorn',1],['orchardFruitBowl',1]),
} as const;
