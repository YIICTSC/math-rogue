export type IslandWaveTenCut='danceFlounce'|'waterwatchVest'|'benchOveralls'|'snowWrapCoat'|'loomDolman'|'skatePractice';
export type IslandWaveTenDecoration='pinwheel'|'buoyRail'|'braidedLoom'|'frostHex';
const palettes={
 apricot:['#b87757','#795043','#f5ddac','#504447'],
 moss:['#6c8161','#42583e','#dfd89e','#3f5143'],
 slate:['#637889','#41546a','#dfe3e4','#3c4559'],
 ink:['#514e74','#35354f','#dcd1e6','#36374a'],
 rust:['#9e5547','#713e3e','#f5ceb0','#523d43'],
 marine:['#3f7d80','#335655','#d1e6cb','#375251'],
 bark:['#987b54','#62513b','#efd3a3','#5a4c40'],
 plum:['#8c617b','#603f57','#efcddf','#4c3b4c'],
} as const;
const look=<C extends IslandWaveTenCut,D extends IslandWaveTenDecoration>(names:readonly[string,string,string],cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_TEN={
 danceFlouncePinwheel:look(['夕映えダンスの風車飾りひらり踊り服','Sunset dancing whirligig pin flounce dancewear','ゆうばえダンスの かざぐるまかざり ひらりおどりふく'],'danceFlounce','pinwheel','moss',51),
 danceFlounceBuoyRail:look(['お祝いステップの浮標留めひらり踊り服','Celebration steps buoy toggles flounce dancewear','おいわいステップの うきどめ ひらりおどりふく'],'danceFlounce','buoyRail','slate',52),
 danceFlounceBraidedLoom:look(['晴れ舞台の編み紐ひらり踊り服','Opening recital braided band flounce dancewear','はれぶたいの あみひも ひらりおどりふく'],'danceFlounce','braidedLoom','marine',53),
 danceFlounceFrostHex:look(['月明りの踊り場の雪晶留めひらり踊り服','Moonlit deck snow crystal flounce dancewear','つきあかりの おどりばの ゆきの けっしょう ひらりおどりふく'],'danceFlounce','frostHex','apricot',54),
 waterwatchVestPinwheel:look(['河口見守りの風車飾り水辺見守りベスト','Estuary watch whirligig pin waterwatch vest','かこうみまもりの かざぐるまかざり みずべみまもりベスト'],'waterwatchVest','pinwheel','apricot',54),
 waterwatchVestBuoyRail:look(['水門当番の浮標留め水辺見守りベスト','Sluice patrol buoy toggles waterwatch vest','すいもんとうばんの うきどめ みずべみまもりベスト'],'waterwatchVest','buoyRail','ink',55),
 waterwatchVestBraidedLoom:look(['潮だまりの編み紐水辺見守りベスト','Rockpool safety braided band waterwatch vest','しおだまりの あみひも みずべみまもりベスト'],'waterwatchVest','braidedLoom','plum',56),
 waterwatchVestFrostHex:look(['池の休日の雪晶留め水辺見守りベスト','Pond holiday snow crystal waterwatch vest','いけの きゅうじつの ゆきの けっしょう みずべみまもりベスト'],'waterwatchVest','frostHex','bark',57),
 benchOverallsPinwheel:look(['木工台の風車飾り作業つなぎ','Carpentry bench whirligig pin bench overalls','もっこうだいの かざぐるまかざり さぎょうつなぎ'],'benchOveralls','pinwheel','bark',57),
 benchOverallsBuoyRail:look(['歯車工房の浮標留め作業つなぎ','Gear workshop buoy toggles bench overalls','はぐるまこうぼうの うきどめ さぎょうつなぎ'],'benchOveralls','buoyRail','rust',58),
 benchOverallsBraidedLoom:look(['模型部の編み紐作業つなぎ','Model club braided band bench overalls','もけいぶの あみひも さぎょうつなぎ'],'benchOveralls','braidedLoom','moss',59),
 benchOverallsFrostHex:look(['ものづくり市の雪晶留め作業つなぎ','Maker market snow crystal bench overalls','ものづくりいちの ゆきの けっしょう さぎょうつなぎ'],'benchOveralls','frostHex','slate',60),
 snowWrapCoatPinwheel:look(['冬の買い出しの風車飾り雪巻きコート','Winter errands whirligig pin snow wrap coat','ふゆの かいだしの かざぐるまかざり ゆきまきコート'],'snowWrapCoat','pinwheel','slate',60),
 snowWrapCoatBuoyRail:look(['雪絵の丘の浮標留め雪巻きコート','Snow sketch hill buoy toggles snow wrap coat','ゆきえの おかの うきどめ ゆきまきコート'],'snowWrapCoat','buoyRail','marine',61),
 snowWrapCoatBraidedLoom:look(['寒空の広場の編み紐雪巻きコート','Cold square braided band snow wrap coat','さむぞらの ひろばの あみひも ゆきまきコート'],'snowWrapCoat','braidedLoom','apricot',62),
 snowWrapCoatFrostHex:look(['白樺の冬の雪晶留め雪巻きコート','White birch winter snow crystal snow wrap coat','しらかばの ふゆの ゆきの けっしょう ゆきまきコート'],'snowWrapCoat','frostHex','ink',63),
 loomDolmanPinwheel:look(['織り機の部屋の風車飾り織り袖上着','Loom room whirligig pin loom dolman','おりきの へやの かざぐるまかざり おりそでうわぎ'],'loomDolman','pinwheel','ink',63),
 loomDolmanBuoyRail:look(['布見本市の浮標留め織り袖上着','Fabric fair buoy toggles loom dolman','ぬのみほんいちの うきどめ おりそでうわぎ'],'loomDolman','buoyRail','plum',64),
 loomDolmanBraidedLoom:look(['紡ぎ場の編み紐織り袖上着','Spinning hall braided band loom dolman','つむぎばの あみひも おりそでうわぎ'],'loomDolman','braidedLoom','bark',65),
 loomDolmanFrostHex:look(['染料棚の雪晶留め織り袖上着','Dye shelf snow crystal loom dolman','せんりょうだなの ゆきの けっしょう おりそでうわぎ'],'loomDolman','frostHex','rust',66),
 skatePracticePinwheel:look(['氷上の朝練の風車飾り氷上練習服','Morning ice drills whirligig pin ice practice outfit','ひょうじょうの あされんの かざぐるまかざり ひょうじょうれんしゅうふく'],'skatePractice','pinwheel','rust',66),
 skatePracticeBuoyRail:look(['氷上リズム会の浮標留め氷上練習服','Ice rhythm club buoy toggles ice practice outfit','ひょうじょうリズムかいの うきどめ ひょうじょうれんしゅうふく'],'skatePractice','buoyRail','moss',67),
 skatePracticeBraidedLoom:look(['屋外リンクの編み紐氷上練習服','Open air rink braided band ice practice outfit','おくがいリンクの あみひも ひょうじょうれんしゅうふく'],'skatePractice','braidedLoom','slate',68),
 skatePracticeFrostHex:look(['冬の発表会の雪晶留め氷上練習服','Winter recital snow crystal ice practice outfit','ふゆの はっぴょうかいの ゆきの けっしょう ひょうじょうれんしゅうふく'],'skatePractice','frostHex','marine',69),
} as const;
export type IslandTailoredWaveTenId=keyof typeof ISLAND_TAILORED_WAVE_TEN;
export const ISLAND_TAILORED_WAVE_TEN_IDS=Object.keys(ISLAND_TAILORED_WAVE_TEN) as IslandTailoredWaveTenId[];
export const tailoredWaveTen=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_TEN,id)?ISLAND_TAILORED_WAVE_TEN[id as IslandTailoredWaveTenId]:undefined;
