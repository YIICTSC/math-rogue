import type {DishGroup,DishIngredient} from './farmCatalog';
import type {FamilyVessel} from './islandKitchenFamilies';
const dish=(names:readonly[string,string,string],group:DishGroup,price:number,vessel:FamilyVessel,...ingredients:DishIngredient[])=>
 ({chapter:'local' as const,names,group,price,vessel,ingredients});
/** Original in-game portions and menu compositions. The regional chicken rice
 * is inspired by cooked rice mixed with seasoned chicken, not a topping bowl.
 * The municipal source is cited in the development notebook, not reproduced. */
export const TOMISATO_LUNCH_RECIPES={
 toriteriMixedRice:dish(['とりてりごはん','Ginger-soy chicken mixed rice','とりてりごはん'],'rice',51,'rice',['whiteRice',1],['chickenThigh',1],['gingerSoyGlaze',1]),
 freshWatermelonSlice:dish(['ひと切れ富里スイカ','Fresh Tomisato watermelon slice','ひときれ とみさとスイカ'],'fresh',63,'side',['tomisatoWatermelon',1]),
 milkFriedKinakoRoll:dish(['きなこあげパン','Fried milk roll with kinako','きなこ あげパン'],'sweet',35,'side',['milkRoll',1],['kinako',1]),
 tomisatoSummerTray:dish(['富里にちなんだ給食のお盆','Tomisato-inspired lunch tray','とみさとに ちなんだ きゅうしょくの おぼん'],'set',160,'tray',['toriteriMixedRice',1],['gardenRootMiso',1],['cabbageSlaw',1]),
 islandFriedBreadTray:dish(['きなこあげパン給食のお盆','Kinako fried-bread lunch tray','きなこ あげパン きゅうしょくの おぼん'],'set',108,'tray',['milkFriedKinakoRoll',1],['carrotSoup',1],['tomatoSalad',1]),
 gingerChickenBroth:dish(['鶏とショウガのすまし汁','Clear chicken and ginger broth','とりと ショウガの すましじる'],'soup',54,'broth',['chickenThigh',1],['freshGinger',1],['kelpStock',1],['carrot',1]),
 chickenCornUdon:dish(['鶏とコーンのあたたかうどん','Warm chicken and corn udon','とりと コーンの あたたかうどん'],'noodle',84,'noodle',['chickenThigh',1],['sweetCorn',1],['islandNoodles',1],['kelpStock',1]),
 glazedPumpkinChickenSkewers:dish(['鶏とカボチャのてり串','Glazed chicken and pumpkin skewers','とりと カボチャの てりぐし'],'hot',84,'skewer',['chickenThigh',1],['pumpkin',1],['gingerSoyGlaze',1]),
 eggplantChickenHotPot:dish(['鶏とナスのだし鍋','Chicken and eggplant stock hot pot','とりと ナスの だしなべ'],'hot',87,'broth',['chickenThigh',1],['eggplant',1],['kelpStock',1],['cabbage',1]),
 misoChickenTofuBowl:dish(['鶏と豆腐のみそそぼろ丼','Miso chicken and tofu rice bowl','とりと とうふの みそそぼろどん'],'rice',78,'rice',['chickenThigh',1],['firmTofu',1],['misoPaste',1],['whiteRice',1]),
 pearKinakoMochi:dish(['和ナシときなこのおもち','Pear mochi with kinako','わナシと きなこの おもち'],'season',55,'riceCake',['pear',1],['sweetRiceFlour',1],['kinako',1]),
 strawberryKinakoMilk:dish(['イチゴきなこミルク','Strawberry kinako milk','イチゴ きなこミルク'],'drink',67,'glass',['strawberry',1],['islandMilk',1],['kinako',1]),
 cornKinakoBites:dish(['コーンときなこのミルクもち','Corn and kinako milk bites','コーンと きなこの ミルクもち'],'sweet',68,'riceCake',['sweetCorn',1],['islandMilk',1],['sweetRiceFlour',1],['kinako',1]),
 appleKinakoRicePudding:dish(['リンゴときなこのお米プリン','Apple and kinako rice pudding','リンゴと きなこの おこめプリン'],'sweet',69,'dessertCup',['apple',1],['whiteRice',1],['islandMilk',1],['kinako',1]),
 summerSchoolFruitSalad:dish(['スイカとモモの給食フルーツサラダ','Lunch-room watermelon and peach salad','スイカと モモの きゅうしょく フルーツサラダ'],'fresh',104,'side',['tomisatoWatermelon',1],['peach',1],['pear',1]),
 tomatoChickenRiceWrap:dish(['鶏とトマトの菜っぱごはん巻き','Chicken and tomato rice wrapped in cabbage','とりと トマトの なっぱ ごはんまき'],'hot',103,'roll',['chickenThigh',1],['tomato',1],['cabbage',1],['whiteRice',1]),
} as const;
