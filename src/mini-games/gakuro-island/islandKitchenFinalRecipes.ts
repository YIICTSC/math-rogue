import type {DishGroup,DishIngredient} from './farmCatalog';
import type {FamilyVessel} from './islandKitchenFamilies';
type Words=readonly[string,string,string];
const dish=(chapter:'harbor'|'steam',names:Words,group:DishGroup,price:number,vessel:FamilyVessel,...ingredients:DishIngredient[])=>({chapter,names,group,price,vessel,ingredients});
type BreadForm='twist'|'pocket'|'pull'|'half'|'flat'|'scone'|'ring'|'roll';
const bread=(names:Words,group:'hot'|'sweet',price:number,breadForm:BreadForm,...extra:DishIngredient[])=>({names,group,price,breadForm,venue:'bakery' as const,ingredients:[['proofedDough',1] as const,...extra]});

/** Original island menus with existing ingredients, venues and baked-portion rules. */
export const ISLAND_KITCHEN_FINAL_RECIPES={
 harborChickenTomatoStew:dish('harbor',['鶏とトマトの港町煮込み','Harbor chicken and tomato stew','とりと トマトの みなとまち にこみ'],'hot',70,'broth',['chickenThigh',1],['tomato',1],['potato',1]),
 scallopCornChowder:dish('harbor',['ホタテとコーンのチャウダー','Scallop and corn chowder','ホタテと コーンの チャウダー'],'soup',102,'broth',['scallop',1],['sweetCorn',1],['islandMilk',1]),
 carrotTomatoToast:dish('harbor',['ニンジンとトマトのオープントースト','Carrot and tomato open toast','ニンジンと トマトの オープントースト'],'hot',69,'side',['milkRoll',1],['carrot',1],['tomato',1]),
 mackerelMandarinSkillet:dish('harbor',['サバのミカン香るソテー','Mandarin mackerel skillet','サバの ミカンかおる ソテー'],'sea',67,'fish',['saba',1],['orange',1],['potato',1]),
 pearPumpkinMilkBake:dish('harbor',['ナシとカボチャのミルク焼き','Pear and pumpkin milk bake','ナシと カボチャの ミルクやき'],'hot',81,'ricePan',['pear',1],['pumpkin',1],['islandMilk',1]),
 seaBassTomatoRisotto:dish('harbor',['スズキの赤いリゾット','Sea bass and tomato risotto','スズキの あかい リゾット'],'rice',110,'ricePan',['suzuki',1],['tomato',1],['islandRice',1],['islandMilk',1]),
 harborChickenPotatoGratin:dish('harbor',['鶏とジャガイモのグラタン','Chicken and potato gratin','とりと ジャガイモの グラタン'],'hot',77,'ricePan',['chickenThigh',1],['potato',1],['islandMilk',1]),
 flounderCarrotParcel:dish('harbor',['ヒラメと根菜の蒸し包み','Flounder and root vegetable parcels','ヒラメと こんさいの むしづつみ'],'sea',112,'fish',['hirame',1],['carrot',1],['potato',1]),
 cornCabbageMilkSoup:dish('harbor',['コーンとキャベツのミルクスープ','Corn and cabbage milk soup','コーンと キャベツの ミルクスープ'],'soup',74,'broth',['sweetCorn',1],['cabbage',1],['islandMilk',1]),
 orchardPeachToast:dish('harbor',['モモとナシの港のトースト','Harbor peach and pear toast','モモと ナシの みなとの トースト'],'sweet',68,'side',['milkRoll',1],['peach',1],['pear',1]),
 scallopTomatoNoodlePan:dish('harbor',['ホタテとトマトの洋風焼きうどん','Scallop and tomato skillet udon','ホタテと トマトの ようふう やきうどん'],'noodle',118,'noodlePan',['scallop',1],['tomato',1],['islandNoodles',1]),
 appleGingerCarrotPotage:dish('harbor',['リンゴとニンジンのショウガポタージュ','Apple carrot ginger potage','リンゴと ニンジンの ショウガポタージュ'],'soup',58,'broth',['apple',1],['carrot',1],['freshGinger',1],['islandMilk',1]),
 potatoSeaLettuceFritters:dish('harbor',['アオサとジャガイモのカリカリ焼き','Crispy sea lettuce potato fritters','アオサと ジャガイモの カリカリやき'],'side',55,'side',['potato',1],['seaLettuce',1],['sweetRiceFlour',1]),
 peachCornChilledCup:dish('harbor',['モモとコーンの冷たいカップスープ','Chilled peach and corn soup','モモと コーンの つめたい カップスープ'],'soup',73,'mug',['peach',1],['sweetCorn',1],['islandMilk',1]),
 harborGardenSoupSet:dish('harbor',['港町のトマトスープセット','Harbor tomato soup set','みなとまちの トマトスープセット'],'set',135,'tray',['islandMinestrone',1],['milkRoll',1],['tomatoSalad',1]),
 goldenCornRiceGratin:dish('harbor',['コーンとナスのミルクドリア','Corn and eggplant milk gratin rice','コーンと ナスの ミルクドリア'],'rice',88,'ricePan',['sweetCorn',1],['eggplant',1],['whiteRice',1],['islandMilk',1]),
 seasidePearParfait:dish('harbor',['ナシとモモの港町パフェ','Pear and peach harbor parfait','ナシと モモの みなとまちパフェ'],'sweet',76,'dessertCup',['pear',1],['peach',1],['islandMilk',1]),
 harborClamToastPlatter:dish('harbor',['アサリとミルクロールの港の一皿','Clams and milk rolls harbor plate','アサリと ミルクロールの みなとの ひとさら'],'set',93,'tray',['manilaClam',1],['milkRoll',1],['cabbageSlaw',1]),

 steamedTofuGinger:dish('steam',['キャベツと蒸し豆腐のショウガだれ','Steamed tofu and cabbage with ginger sauce','キャベツと むしどうふの ショウガだれ'],'hot',63,'side',['firmTofu',1],['cabbage',1],['freshGinger',1],['gingerSoyGlaze',1]),
 tomatoCabbageThickSauce:dish('steam',['トマトとキャベツのだしあん','Tomato and cabbage in thick stock sauce','トマトと キャベツの だしあん'],'hot',64,'broth',['tomato',1],['cabbage',1],['kelpStock',1],['sweetRiceFlour',1]),
 cornTofuRiceSauce:dish('steam',['コーンと豆腐のとろみごはん','Corn tofu rice in thick sauce','コーンと とうふの とろみごはん'],'rice',87,'rice',['sweetCorn',1],['firmTofu',1],['whiteRice',1],['sweetRiceFlour',1]),
 ajiGingerSteamedRice:dish('steam',['アジのショウガ蒸しごはん','Ginger steamed rice with horse mackerel','アジの ショウガむしごはん'],'rice',71,'rice',['aji',1],['islandRice',1],['freshGinger',1]),
 eggplantScallopSauce:dish('steam',['ホタテとナスのショウガあん','Scallops and eggplant in ginger sauce','ホタテと ナスの ショウガあん'],'sea',113,'side',['scallop',1],['eggplant',1],['freshGinger',1],['sweetRiceFlour',1]),
 chickenCarrotSteamRoll:dish('steam',['鶏とニンジンの湯気ロール','Steamed chicken and carrot wraps','とりと ニンジンの ゆげロール'],'hot',77,'roll',['chickenThigh',1],['carrot',1],['cabbage',1],['gingerSoyGlaze',1]),
 soyNoodlePumpkin:dish('steam',['カボチャのしょうゆ焼きうどん','Soy-glazed pumpkin skillet udon','カボチャの しょうゆ やきうどん'],'noodle',78,'noodlePan',['pumpkin',1],['islandNoodles',1],['gingerSoyGlaze',1]),
 clamGingerSteamedTofu:dish('steam',['アサリと豆腐のショウガ蒸し','Ginger-steamed clams and tofu','アサリと とうふの ショウガむし'],'sea',72,'broth',['manilaClam',1],['firmTofu',1],['freshGinger',1]),
 pearCarrotSteamCake:dish('steam',['ナシとニンジンの蒸しもち','Steamed pear and carrot cakes','ナシと ニンジンの むしもち'],'sweet',65,'riceCake',['pear',1],['carrot',1],['sweetRiceFlour',1]),
 redBeanMandarinDumpling:dish('steam',['ミカンと小豆の蒸しだんご','Mandarin and red bean steamed dumplings','ミカンと あずきの むしだんご'],'sweet',57,'riceCake',['orange',1],['redBeanPaste',1],['sweetRiceFlour',1],['greenTeaLeaves',1]),
 cabbageScallopSoup:dish('steam',['ホタテとキャベツの澄ましスープ','Clear scallop and cabbage soup','ホタテと キャベツの すましスープ'],'soup',93,'broth',['scallop',1],['cabbage',1],['kelpStock',1]),
 tomatoCarrotFragrantRice:dish('steam',['トマトとニンジンの香り蒸しごはん','Tomato and carrot fragrant rice','トマトと ニンジンの かおりむしごはん'],'rice',85,'rice',['tomato',1],['carrot',1],['islandRice',1],['freshGinger',1]),
 stockSteamedOctopusCornRice:dish('steam',['タコとコーンのだし蒸しごはん','Stock-steamed octopus and corn rice','タコと コーンの だしむしごはん'],'rice',109,'rice',['octopus',1],['sweetCorn',1],['whiteRice',1],['kelpStock',1]),
 islandSteamedSaladSet:dish('steam',['蒸し野菜と根菜みそ汁の膳','Steamed vegetables and root miso tray','むしやさいと こんさいみそしるの ぜん'],'set',105,'tray',['pumpkin',1],['gardenRootMiso',1],['whiteRice',1]),
 gingerPuddingPeach:dish('steam',['モモとショウガの蒸しミルクプリン','Steamed peach and ginger milk pudding','モモと ショウガの むしミルクプリン'],'sweet',61,'dessertCup',['peach',1],['freshGinger',1],['islandMilk',1],['sweetRiceFlour',1]),
 mackerelGingerSteamSet:dish('steam',['サバの蒸しものとトマト小鉢','Steamed mackerel and tomato side tray','サバの むしものと トマトこばち'],'set',106,'tray',['saba',1],['tomatoSalad',1],['whiteRice',1],['freshGinger',1]),
 soyCarrotCornSkewer:dish('steam',['ニンジンとコーンのしょうゆ串','Soy-glazed carrot and corn skewers','ニンジンと コーンの しょうゆぐし'],'side',70,'skewer',['carrot',1],['sweetCorn',1],['gingerSoyGlaze',1]),
 sweetWatermelonPearRiceCup:dish('steam',['スイカとナシの米粉蒸しカップ','Watermelon pear steamed rice cups','スイカと ナシの こめこ むしカップ'],'sweet',88,'dessertCup',['tomisatoWatermelon',1],['pear',1],['sweetRiceFlour',1]),

 carrotMisoRoll:bread(['ニンジンみそロール','Carrot miso roll','ニンジンみそロール'],'hot',33,'roll',['carrot',1],['misoPaste',1]),
 glazedChickenPocketBread:bread(['しょうゆチキン包みパン','Soy-glazed chicken pocket','しょうゆチキンの つつみパン'],'hot',45,'pocket',['chickenThigh',1],['gingerSoyGlaze',1]),
 cornMilkPullApartBread:bread(['コーンミルクのちぎりパン','Corn milk pull-apart bread','コーンミルクの ちぎりパン'],'hot',49,'pull',['sweetCorn',1],['islandMilk',1]),
 halfMoonEggplantRoll:bread(['ナスみその半月パン','Half-moon eggplant miso bread','ナスみその はんつきパン'],'hot',47,'half',['eggplant',1],['misoPaste',1]),
 winterPumpkinBeanRoll:bread(['カボチャと小豆の冬ロール','Winter pumpkin and red bean roll','カボチャと あずきの ふゆロール'],'sweet',61,'roll',['pumpkin',1],['redBeanPaste',1]),
 tomatoKelpFlatbread:bread(['だし香るトマト平焼きパン','Stock-scented tomato flatbread','だしかおる トマトひらやきパン'],'hot',38,'flat',['tomato',1],['kelpStock',1]),
 appleKinakoTwist:bread(['リンゴときなこのねじりパン','Apple kinako twist','リンゴと きなこの ねじりパン'],'sweet',39,'twist',['apple',1],['kinako',1]),
 pearGingerHandPie:bread(['ナシとショウガの手のひらパイ','Pear ginger hand pie','ナシと ショウガの てのひらパイ'],'sweet',39,'half',['pear',1],['freshGinger',1]),
 mandarinKinakoRoll:bread(['ミカンきなこコッペ','Mandarin kinako roll','ミカンきなこコッペ'],'sweet',38,'roll',['orange',1],['kinako',1]),
 berryRedBeanRibbonBread:bread(['イチゴあんのリボンパン','Strawberry bean-paste ribbon bread','イチゴあんの リボンパン'],'sweet',56,'twist',['strawberry',1],['redBeanPaste',1]),
 peachTeaBun:bread(['モモと緑茶の香りパン','Peach green-tea bun','モモと りょくちゃの かおりパン'],'sweet',44,'pocket',['peach',1],['greenTeaLeaves',1]),
 twoFruitIslandBraid:bread(['リンゴとナシの編みパン','Apple and pear braid','リンゴと ナシの あみパン'],'sweet',55,'twist',['apple',1],['pear',1]),
 cabbageTofuPocketBread:bread(['キャベツと豆腐のお食事パン','Cabbage and tofu savory pocket','キャベツと とうふの おしょくじパン'],'hot',47,'pocket',['cabbage',1],['firmTofu',1]),
 sweetCreamPumpkinBiscuit:bread(['カボチャミルクの小さなスコーン','Pumpkin milk scones','カボチャミルクの ちいさな スコーン'],'sweet',56,'scone',['pumpkin',1],['islandMilk',1]),
 carrotPotatoGardenToast:bread(['根菜のポケットフォカッチャ','Root-vegetable focaccia pocket','こんさいの ポケットフォカッチャ'],'hot',55,'flat',['carrot',1],['potato',1]),
 cornCabbageGardenBun:bread(['コーンとキャベツの畑パン','Corn and cabbage garden bun','コーンと キャベツの はたけパン'],'hot',69,'pull',['sweetCorn',1],['cabbage',1]),
 gingerMilkBreakfastBread:bread(['ショウガミルクの朝パン','Ginger milk breakfast bread','ショウガミルクの あさパン'],'hot',24,'roll',['freshGinger',1],['islandMilk',1]),
 applePumpkinPartyBread:bread(['リンゴとカボチャの収穫パン','Apple and pumpkin harvest bread','リンゴと カボチャの しゅうかくパン'],'sweet',65,'ring',['apple',1],['pumpkin',1]),
 watermelonBeanPartyBun:bread(['スイカあんのお祝いパン','Watermelon red-bean celebration bun','スイカあんの おいわいパン'],'sweet',79,'pocket',['tomisatoWatermelon',1],['redBeanPaste',1]),
} as const;

export const ISLAND_FINAL_BREAD_IDS=Object.keys(ISLAND_KITCHEN_FINAL_RECIPES).filter(id=>
 'venue' in ISLAND_KITCHEN_FINAL_RECIPES[id as keyof typeof ISLAND_KITCHEN_FINAL_RECIPES],
) as readonly (keyof typeof ISLAND_KITCHEN_FINAL_RECIPES)[];
