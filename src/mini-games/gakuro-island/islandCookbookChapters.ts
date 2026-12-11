import type {DishGroup,DishIngredient} from './farmCatalog';
import type {FamilyVessel} from './islandKitchenFamilies';
export const COOKBOOK_CHAPTERS=['garden','shore','warm','sweets','picnic','local','morning','teatime','festive','harbor','steam'] as const;
export type CookbookChapter=(typeof COOKBOOK_CHAPTERS)[number];
export const CHAPTER_NAMES={
 garden:['畑のごちそう','From the garden','はたけの ごちそう'],
 shore:['浜の台所','Shore kitchen','はまの だいどころ'],
 warm:['温かな食卓','Warm table','あたたかな しょくたく'],
 sweets:['おやつ工房','Sweet kitchen','おやつ こうぼう'],
 picnic:['お出かけの献立','Picnic menu','おでかけの こんだて'],
 harbor:['港町の洋食','Harbor bistro','みなとまちの ようしょく'],
 steam:['あんかけと蒸し料理','Steamed and sauced','あんかけと むしりょうり'],
 morning:['島の朝ごはん','Island breakfasts','しまの あさごはん'],
 teatime:['お茶の時間','Teatime','おちゃの じかん'],
 festive:['お祝いの食卓','Festival table','おいわいの しょくたく'],
 local:['給食室の献立','Lunch-room collection','きゅうしょくしつの こんだて'],
} as const satisfies Record<CookbookChapter,readonly[string,string,string]>;
export const CHAPTER_NOTES={
 garden:['同じ野菜でも、冷たい料理と温かい料理では組み合わせが変わります。収穫した野菜から献立を選んでみよう。','The same vegetable can work in both hot and cold dishes. Try planning a meal around what you gathered.','おなじ やさいでも、つめたい りょうりと あたたかい りょうりで くみあわせが かわるよ。'],
 shore:['海の幸と畑の食材を一皿で組み合わせます。料理に使う前に、博物館に寄贈する分が必要か考えてみよう。','These dishes pair seafood with island produce. Before cooking, decide whether to keep a specimen for the museum.','うみの さちと はたけの しょくざいを くみあわせるよ。はくぶつかんに おくる ぶんも かんがえよう。'],
 warm:['汁、麺、ごはんは具材が同じでも別の料理です。3皿にすると、1皿の材料を3倍使います。','Soups, noodles, and rice use ingredients differently. Three servings need three times the ingredients of one.','しる、めん、ごはんは ちがう りょうり。3さらには 1さらの ざいりょうを 3ばい つかうよ。'],
 sweets:['果物、お米、牛乳などを組み合わせた島のおやつです。ゲーム内の個数は実際の調理分量ではありません。','Fruit, rice, and milk become island treats. The game quantities are not real cooking measurements.','くだものや おこめ、ぎゅうにゅうを おやつに するよ。ゲームの かずは ほんものの ぶんりょうでは ないよ。'],
 harbor:['魚介・野菜・ミルクを生かした島風の洋食です。スープや焼き料理から献立を組めます。','Combine island seafood, vegetables, and milk in soups, bakes, and other harbor dishes.','さかなや やさい、ミルクを つかった ようしょく。スープと やきりょうりで こんだてを つくろう。'],
 steam:['だしあん・蒸し包み・蒸しごはんを島の食材で。料理の組み合わせに注目しよう。','Try thick stock sauces, steamed parcels, and steamed rice made with island ingredients.','だしあん、むしづつみ、むしごはん。しまの ざいりょうを くみあわせよう。'],
 morning:['おかゆ、汁物、焼きパン。使える食材から朝の一皿を選んでみよう。','Choose breakfast from the ingredients you have: congee, soup, or a toasted roll.','おかゆ、スープ、やきパン。ある ざいりょうで あさごはんを えらぼう。'],
 teatime:['同じ果物を、お茶、おもち、氷菓に。食材で検索すると候補が見つかります。','Find teas, rice cakes, and ices made with your fruit. Search by ingredient to compare.','くだものを おちゃや おもち、こおりがしに。ざいりょうから さがせるよ。'],
 festive:['島のお祝いをイメージした献立です。いつでも作れます。お盆には、先に用意する料理もあります。','These island-inspired celebration dishes are available year-round. Some trays need prepared dishes.','しまの おいわいごはん。いつでも つくれるよ。おぼんに のせる りょうりは さきに つくろう。'],
 local:['富里にちなんだ料理と、島の給食室で出せるお盆です。食材や分量はゲーム用です。','These original island dishes take inspiration from local school lunches. Ingredients and portions are for the game.','とみさとを ヒントに した、しまの きゅうしょく。しょくざいや かずは ゲームようだよ。'],
 picnic:['先に作っておいたおかずやパンを、別の料理の材料に使う献立もあります。持ち物で残りの皿数を確かめよう。','Some picnic recipes use dishes you made earlier as ingredients. Check the portions left in your bag.','さきに つくった おかずや パンを、べつの りょうりの ざいりょうに つかうよ。'],
} as const satisfies Record<CookbookChapter,readonly[string,string,string]>;
const plate=(chapter:CookbookChapter,names:readonly[string,string,string],group:DishGroup,price:number,vessel:FamilyVessel,...ingredients:DishIngredient[])=>({chapter,names,group,price,vessel,ingredients});

/** Authored combinations; no palette variants or generated duplicate IDs. */
export const ISLAND_CHAPTER_RECIPES={
 gingerCabbageSlaw:plate('garden',['キャベツのショウガマリネ','Ginger cabbage slaw','キャベツの ショウガマリネ'],'fresh',45,'side',['cabbage',1],['freshGinger',1]),
 orchardPearCarrotSlaw:plate('garden',['ナシとニンジンのさっぱり和え','Pear and carrot slaw','ナシと ニンジンの さっぱりあえ'],'fresh',58,'side',['pear',1],['carrot',1],['freshGinger',1]),
 goldenTofuSquares:plate('garden',['コーン豆腐の香ばし焼き','Seared corn and tofu squares','コーンどうふの こうばしやき'],'side',67,'side',['sweetCorn',1],['firmTofu',1],['freshGinger',1]),
 pumpkinKelpGlaze:plate('garden',['カボチャのだし照り焼き','Kelp-glazed pumpkin','カボチャの だし てりやき'],'hot',70,'side',['pumpkin',1],['kelpStock',1],['freshGinger',1]),
 doubleTomatoRice:plate('garden',['完熟トマトの焼きおにぎり','Roasted tomato rice balls','トマトの やきおにぎり'],'rice',84,'triangle',['tomato',2],['islandRice',1],['misoPaste',1]),
 eggplantBeanPatties:plate('garden',['ナスと豆腐のみそつくね','Eggplant and tofu patties','ナスと とうふの みそつくね'],'side',72,'skewer',['eggplant',1],['firmTofu',1],['misoPaste',1]),
 pinkMelonCabbage:plate('garden',['スイカとキャベツのフルーツサラダ','Watermelon cabbage fruit salad','スイカと キャベツの フルーツサラダ'],'fresh',96,'side',['tomisatoWatermelon',1],['cabbage',1],['strawberry',1]),
 farmhouseCornBake:plate('garden',['コーンとジャガイモのミルク焼き','Creamy potato and corn bake','コーンと ジャガイモの ミルクやき'],'hot',93,'ricePan',['sweetCorn',1],['potato',1],['islandMilk',1]),
 freshPearTofu:plate('garden',['ナシの白和え','Pear with tofu dressing','ナシの しらあえ'],'side',54,'side',['pear',1],['firmTofu',1],['misoPaste',1]),

 mackerelTomatoPan:plate('shore',['サバとトマトのフライパン蒸し','Skillet mackerel and tomatoes','サバと トマトの フライパンむし'],'sea',82,'fish',['saba',1],['tomato',1],['kelpStock',1]),
 ajiCrispRice:plate('shore',['アジの香ばし米衣焼き','Horse mackerel with a crisp rice crust','アジの こうばし こめごろもやき'],'sea',55,'fish',['aji',1],['islandRice',1],['misoPaste',1]),
 kelpFlounderCabbage:plate('shore',['ヒラメとキャベツの包み蒸し','Flounder and cabbage parcels','ヒラメと キャベツの つつみむし'],'sea',112,'fish',['hirame',1],['cabbage',1],['kelpStock',1]),
 seaBassGingerRice:plate('shore',['スズキのショウガ炊き込み','Sea bass and ginger rice','スズキの ショウガたきこみ'],'rice',103,'rice',['suzuki',1],['islandRice',1],['carrot',1],['freshGinger',1]),
 tomatoClamBroth:plate('shore',['アサリとトマトの澄まし汁','Clear clam and tomato broth','アサリと トマトの すましじる'],'soup',73,'broth',['manilaClam',1],['tomato',1],['kelpStock',1]),
 scallopMisoSkewers:plate('shore',['ホタテとナスのみそ串','Miso scallop and eggplant skewers','ホタテと ナスの みそぐし'],'sea',124,'skewer',['scallop',1],['eggplant',1],['misoPaste',1]),
 aosaMilkChowder:plate('shore',['アオサとじゃがいものミルクスープ','Sea lettuce and potato milk soup','アオサと ジャガイモの ミルクスープ'],'sea',73,'broth',['seaLettuce',1],['potato',1],['islandMilk',1]),
 gingerOctopusRoll:plate('shore',['タコとニンジンのショウガごはん巻き','Ginger octopus and carrot rice roll','タコと ニンジンの ショウガ ごはんまき'],'sea',122,'roll',['octopus',1],['whiteRice',1],['carrot',1],['freshGinger',1]),

 tofuCornPorridge:plate('warm',['コーンと豆腐のおかゆ','Sweet corn and tofu congee','コーンと とうふの おかゆ'],'rice',81,'rice',['islandRice',1],['sweetCorn',1],['firmTofu',1],['kelpStock',1]),
 pumpkinMisoGingerBroth:plate('warm',['カボチャとショウガのみそ汁','Pumpkin and ginger miso soup','カボチャと ショウガの みそしる'],'soup',79,'broth',['pumpkin',1],['misoPaste',1],['freshGinger',1],['kelpStock',1]),
 layeredTomatoTofu:plate('warm',['トマトと豆腐の重ね焼き','Layered tomato and tofu bake','トマトと とうふの かさねやき'],'hot',80,'ricePan',['tomato',1],['firmTofu',1],['islandMilk',1],['misoPaste',1]),
 redNoodlePan:plate('warm',['ナスとトマトの焼きうどん','Eggplant and tomato yaki udon','ナスと トマトの やきうどん'],'noodle',104,'noodlePan',['eggplant',1],['tomato',1],['islandNoodles',1],['misoPaste',1]),
 whiteGingerUdon:plate('warm',['じゃがいもとショウガのミルクうどん','Potato and ginger milk udon','ジャガイモと ショウガの ミルクうどん'],'noodle',73,'noodle',['potato',1],['freshGinger',1],['islandMilk',1],['islandNoodles',1]),
 rusticCornNoodle:plate('warm',['コーンとキャベツのだしうどん','Udon with corn and tender cabbage','コーンと キャベツの だしうどん'],'noodle',98,'noodle',['sweetCorn',1],['cabbage',1],['kelpStock',1],['islandNoodles',1]),
 appleRootStew:plate('warm',['リンゴと根菜のやさしい煮込み','Apple and root vegetable stew','リンゴと こんさいの にこみ'],'hot',90,'broth',['apple',1],['potato',1],['carrot',1],['kelpStock',1]),
 cabbageRiceWrap:plate('warm',['キャベツのお米ロール','Cabbage-wrapped rice parcels','キャベツの おこめロール'],'hot',69,'roll',['cabbage',1],['whiteRice',1],['misoPaste',1]),
 sweetGingerPumpkinRisotto:plate('warm',['カボチャとショウガのミルクリゾット','Pumpkin and ginger milk risotto','カボチャと ショウガの ミルクリゾット'],'rice',94,'ricePan',['pumpkin',1],['freshGinger',1],['islandRice',1],['islandMilk',1]),

 peachMochi:plate('sweets',['モモのやわらかもち','Soft peach mochi','モモの やわらかもち'],'sweet',56,'riceCake',['peach',1],['sweetRiceFlour',1]),
 appleGingerDango:plate('sweets',['リンゴとショウガのだんご','Apple and ginger dango','リンゴと ショウガの だんご'],'season',47,'skewer',['apple',1],['freshGinger',1],['sweetRiceFlour',1]),
 pearAzukiMochi:plate('sweets',['ナシと小豆のもち包み','Pear and red bean mochi parcels','ナシと あずきの もちづつみ'],'sweet',65,'riceCake',['pear',1],['sweetRiceFlour',1],['redBeanPaste',1]),
 watermelonPearIce:plate('sweets',['富里スイカと和ナシの氷菓','Tomisato watermelon and pear ice','とみさとの スイカと わナシの こおりがし'],'sweet',104,'dessertCup',['tomisatoWatermelon',1],['pear',1],['orange',1]),
 teaPumpkinPudding:plate('sweets',['緑茶とカボチャのミルクプリン','Green tea and pumpkin milk pudding','りょくちゃと カボチャの ミルクプリン'],'sweet',86,'dessertCup',['greenTeaLeaves',1],['pumpkin',1],['islandMilk',1]),
 strawberryBeanMilk:plate('sweets',['イチゴと小豆のミルク寒天風','Strawberry and red bean milk jelly','イチゴと あずきの ミルクかんてんふう'],'sweet',82,'dessertCup',['strawberry',1],['redBeanPaste',1],['islandMilk',1],['sweetRiceFlour',1]),
 warmAppleMilk:plate('sweets',['リンゴのホットミルク','Warm apple milk','リンゴの ホットミルク'],'drink',44,'mug',['apple',1],['islandMilk',1],['freshGinger',1]),
 peachGreenTea:plate('sweets',['モモ香る冷たい緑茶','Chilled peach green tea','モモかおる つめたい りょくちゃ'],'drink',44,'glass',['peach',1],['greenTeaLeaves',1]),
 icedMandarinBarley:plate('sweets',['ミカンと麦茶のアイスドリンク','Iced mandarin and roasted barley drink','ミカンと むぎちゃの アイスドリンク'],'drink',42,'glass',['orange',1],['barleyTea',1],['freshGinger',1]),

 bridgeBreakfast:plate('picnic',['橋のたもとの朝ごはん','Bridge-side breakfast','はしの たもとの あさごはん'],'set',117,'tray',['milkRoll',1],['tofuClearBroth',1],['apple',1]),
 seafrontBento:plate('picnic',['浜辺のアジおにぎり弁当','Beachside horse mackerel rice-ball bento','はまべの アジおにぎり べんとう'],'set',111,'tray',['whiteRice',1],['aji',1],['carrotKinpira',1]),
 sunsetFruitTray:plate('picnic',['夕焼けの果樹園セット','Sunset orchard tray','ゆうやけの かじゅえんセット'],'set',153,'tray',['orchardFruitBowl',1],['milkRoll',1],['pear',1]),
 rainWindowTray:plate('picnic',['雨の日の窓辺ごはん','Rainy window lunch','あめの ひの まどべごはん'],'set',165,'tray',['islandMinestrone',1],['whiteRice',1],['sweetCorn',1]),
 lighthouseBento:plate('picnic',['灯台の野菜お弁当','Lighthouse vegetable bento','とうだいの やさいおべんとう'],'set',118,'tray',['whiteRice',1],['tomatoTofu',1],['soyCorn',1]),
 studySnackBox:plate('picnic',['図書館帰りのおやつ箱','After-library snack box','としょかんがえりの おやつばこ'],'set',86,'tray',['applePearJuice',1],['milkRoll',1],['orange',1]),
 winterStudyTable:plate('picnic',['寒い日のあたたかおかゆ膳','Cold-day porridge tray','さむい ひの あたたか おかゆぜん'],'set',145,'tray',['pumpkinRicePorridge',1],['tofuClearBroth',1],['carrot',1]),
 riverBrunch:plate('picnic',['川辺のミルクロール朝食','Riverside milk roll brunch','かわべの ミルクロール ちょうしょく'],'set',96,'tray',['milkRoll',1],['tomatoTofu',1],['barleyIcedTea',1]),
} as const;
