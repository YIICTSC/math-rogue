import type {DishGroup,DishIngredient} from './farmCatalog';
import type {FamilyVessel} from './islandKitchenFamilies';
type Chapter='morning'|'teatime'|'festive';
const dish=(chapter:Chapter,names:readonly[string,string,string],group:DishGroup,price:number,vessel:FamilyVessel,...ingredients:DishIngredient[])=>({chapter,names,group,price,vessel,ingredients});

/** Island portions and prices only. No recipe here alters real crop or food rules. */
export const ISLAND_TABLE_RECIPES={
  dawnCarrotCongee:dish('morning',['朝のニンジンがゆ','Morning carrot congee','あさの ニンジンがゆ'],'rice',55,'rice',['islandRice',1],['carrot',1],['kelpStock',1]),
  cornMisoToast:dish('morning',['コーンみそのトースト','Corn miso toast','コーンみその トースト'],'hot',64,'side',['milkRoll',1],['sweetCorn',1],['misoPaste',1]),
  cabbageChickenBreakfastPorridge:dish('morning',['鶏とキャベツの朝がゆ','Chicken and cabbage breakfast congee','とりと キャベツの あさがゆ'],'rice',85,'rice',['chickenThigh',1],['cabbage',1],['islandRice',1],['kelpStock',1]),
  appleGingerPorridge:dish('morning',['リンゴとショウガのミルクがゆ','Apple ginger milk porridge','リンゴと ショウガの ミルクがゆ'],'rice',67,'rice',['apple',1],['islandRice',1],['freshGinger',1],['islandMilk',1]),
  seaLettuceCarrotSoup:dish('morning',['アオサとニンジンのみそ汁','Sea lettuce and carrot miso soup','アオサと ニンジンの みそしる'],'soup',52,'broth',['seaLettuce',1],['carrot',1],['misoPaste',1]),
  bakedPearRoll:dish('morning',['焼きナシのミルクロールサンド','Baked pear milk-roll sandwich','やきナシの ミルクロールサンド'],'hot',54,'roll',['pear',1],['milkRoll',1],['orange',1]),
  creamyCornTofuSoup:dish('morning',['コーンと豆腐の白いスープ','Creamy corn and tofu soup','コーンと とうふの しろい スープ'],'soup',70,'broth',['sweetCorn',1],['firmTofu',1],['islandMilk',1]),
  mandarinGingerRiceBall:dish('morning',['ミカンとショウガの香りおにぎり','Mandarin and ginger rice balls','ミカンと ショウガの かおりおにぎり'],'rice',58,'triangle',['orange',1],['whiteRice',1],['freshGinger',1]),
  potatoKelpRiceCake:dish('morning',['だし香るジャガイモもち','Kelp-stock potato cakes','だしかおる ジャガイモもち'],'hot',56,'riceCake',['potato',1],['kelpStock',1],['sweetRiceFlour',1]),
  morningOrchardBowl:dish('morning',['ミカンとナシの朝のフルーツ鉢','Mandarin and pear breakfast bowl','ミカンと ナシの あさの フルーツばち'],'fresh',75,'side',['orange',1],['pear',1],['strawberry',1]),
  ajiMisoBreakfastSet:dish('morning',['アジと根菜のみそ汁の朝定食','Horse mackerel and root miso breakfast','アジと こんさいの みそしるの あさていしょく'],'set',113,'tray',['aji',1],['whiteRice',1],['gardenRootMiso',1]),
  udonPumpkinWarmStart:dish('morning',['カボチャとキャベツの朝うどん','Breakfast udon with pumpkin and cabbage','カボチャと キャベツの あさうどん'],'noodle',94,'noodle',['pumpkin',1],['cabbage',1],['islandNoodles',1],['kelpStock',1]),

  gingerPearGreenTea:dish('teatime',['ナシとショウガの香り緑茶','Pear and ginger green tea','ナシと ショウガの かおりりょくちゃ'],'drink',46,'mug',['pear',1],['freshGinger',1],['greenTeaLeaves',1]),
  icedTomisatoBarley:dish('teatime',['富里スイカの冷やし麦茶','Iced Tomisato watermelon barley tea','とみさとスイカの ひやしむぎちゃ'],'drink',69,'glass',['tomisatoWatermelon',1],['barleyTea',1]),
  roastBarleyPearMilk:dish('teatime',['ナシと麦茶のミルクラテ','Pear and barley milk latte','ナシと むぎちゃの ミルクラテ'],'drink',49,'mug',['pear',1],['barleyTea',1],['islandMilk',1]),
  mandarinKinakoMochi:dish('teatime',['ミカンのきなこもち','Mandarin kinako mochi','ミカンの きなこもち'],'sweet',54,'riceCake',['orange',1],['sweetRiceFlour',1],['kinako',1]),
  twoToneBeanDango:dish('teatime',['イチゴと小豆の二色だんご','Two-color strawberry and bean dango','イチゴと あずきの にしょくだんご'],'sweet',65,'skewer',['strawberry',1],['redBeanPaste',1],['sweetRiceFlour',1],['kinako',1]),
  peachOrangeMilkIce:dish('teatime',['モモとミカンのミルク氷','Peach and mandarin milk ice','モモと ミカンの ミルクごおり'],'sweet',72,'dessertCup',['peach',1],['orange',1],['islandMilk',1]),
  pumpkinBeanTeaCake:dish('teatime',['カボチャと小豆のお茶もち','Pumpkin and red bean tea cake','カボチャと あずきの おちゃもち'],'season',74,'riceCake',['pumpkin',1],['redBeanPaste',1],['sweetRiceFlour',1],['greenTeaLeaves',1]),
  toastedAppleBeanRoll:dish('teatime',['リンゴと小豆の焼きサンド','Toasted apple and red bean roll','リンゴと あずきの やきサンド'],'sweet',51,'roll',['apple',1],['redBeanPaste',1],['milkRoll',1]),
  chilledMelonMilkPudding:dish('teatime',['スイカと米粉のひんやりミルクもち','Chilled watermelon milk rice bites','スイカと こめこの ひんやりミルクもち'],'sweet',77,'riceCake',['tomisatoWatermelon',1],['sweetRiceFlour',1],['islandMilk',1]),
  pearMandarinCompote:dish('teatime',['ナシとミカンのショウガ煮','Ginger pear and mandarin compote','ナシと ミカンの ショウガに'],'sweet',58,'dessertCup',['pear',1],['orange',1],['freshGinger',1]),
  pinkGreenTeaTray:dish('teatime',['イチゴと緑茶のおやつ盆','Strawberry and green tea snack tray','イチゴと りょくちゃの おやつぼん'],'set',99,'tray',['strawberry',1],['greenTeaLeaves',1],['milkFriedKinakoRoll',1]),
  cornGingerMilkCup:dish('teatime',['コーンとショウガのホットミルク','Warm corn ginger milk','コーンと ショウガの ホットミルク'],'drink',58,'mug',['sweetCorn',1],['freshGinger',1],['islandMilk',1]),

  harvestChickenCabbageSkewer:dish('festive',['鶏とキャベツのだし串','Chicken and cabbage stock skewers','とりと キャベツの だしぐし'],'hot',80,'skewer',['chickenThigh',1],['cabbage',1],['kelpStock',1],['gingerSoyGlaze',1]),
  moonScallopCornRice:dish('festive',['ホタテとコーンの月見ごはん','Moonlight scallop and corn rice','ホタテと コーンの つきみごはん'],'rice',111,'rice',['scallop',1],['sweetCorn',1],['islandRice',1],['kelpStock',1]),
  shoreTastingSkewers:dish('festive',['タコとホタテの浜辺串','Shore octopus and scallop skewers','タコと ホタテの はまべぐし'],'sea',126,'skewer',['octopus',1],['scallop',1],['gingerSoyGlaze',1]),
  townMackerelFestTray:dish('festive',['サバと畑の秋祭り膳','Autumn festival mackerel and garden tray','サバと はたけの あきまつりぜん'],'set',125,'tray',['saba',1],['whiteRice',1],['cabbageSlaw',1],['carrotKinpira',1]),
  goldenCornCarrotFritter:dish('festive',['コーンとニンジンの黄金米粉焼き','Golden corn and carrot rice-flour fritters','コーンと ニンジンの こがねこめこやき'],'hot',78,'side',['sweetCorn',1],['carrot',1],['sweetRiceFlour',1],['misoPaste',1]),
  mackerelPumpkinMisoPan:dish('festive',['サバとカボチャのみそ焼き','Mackerel and pumpkin miso skillet','サバと カボチャの みそやき'],'sea',100,'fish',['saba',1],['pumpkin',1],['misoPaste',1]),
  festivalLayeredRice:dish('festive',['畑の三色重ねごはん','Three-color garden layered rice','はたけの さんしょく かさねごはん'],'rice',107,'ricePan',['carrot',1],['sweetCorn',1],['tomato',1],['whiteRice',1]),
  clamPumpkinFestivalNoodles:dish('festive',['アサリとカボチャの祭りうどん','Festival clam and pumpkin udon','アサリと カボチャの まつりうどん'],'noodle',101,'noodle',['manilaClam',1],['pumpkin',1],['islandNoodles',1],['kelpStock',1]),
  moonAppleBeanRiceCake:dish('festive',['お月さまのリンゴ小豆もち','Moon-shaped apple and bean cakes','おつきさまの リンゴあずきもち'],'season',60,'riceCake',['apple',1],['redBeanPaste',1],['sweetRiceFlour',1]),
  springPinkOrchardPlatter:dish('festive',['春色の三種フルーツ盛り','Spring-color three-fruit platter','はるいろの さんしゅフルーツもり'],'fresh',88,'side',['strawberry',1],['peach',1],['orange',1]),
  twoColorTomatoTofuSkewers:dish('festive',['トマトと豆腐の紅白串','Red-and-white tomato and tofu skewers','トマトと とうふの こうはくぐし'],'side',65,'skewer',['tomato',1],['firmTofu',1],['gingerSoyGlaze',1]),
  tomisatoCelebrationTray:dish('festive',['富里スイカのお祝い膳','Tomisato watermelon celebration tray','とみさとスイカの おいわいぜん'],'set',151,'tray',['tomisatoWatermelon',1],['toriteriMixedRice',1],['tomatoSalad',1]),
} as const;
