export type IslandWaveThirteenCut='seedSatchelSmock'|'drizzleDolman'|'gardenTwineApron'|'libraryKnitVest'|'fogRainHood'|'bookshopOvershirt'|'pearOrchardJumper'|'eveningTerraceSet';
export type IslandWaveThirteenDecoration='wateringLoop'|'rainFastener'|'linenPatch'|'glassLeaf';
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
const look=<C extends IslandWaveThirteenCut,D extends IslandWaveThirteenDecoration>(names:readonly[string,string,string],cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_THIRTEEN={
 seedSatchelSmockWateringLoop:look(['春苗のじょうろ留め種まき鞄つきスモック','Spring seedlings watering loop seed satchel smock','はるなえの じょうろどめ たねまきかばんつきスモック'],'seedSatchelSmock','wateringLoop','moss',53),
 seedSatchelSmockRainFastener:look(['日なた畑の雨粒留め種まき鞄つきスモック','Sunny field rain clasp seed satchel smock','ひなたばたけの あまつぶどめ たねまきかばんつきスモック'],'seedSatchelSmock','rainFastener','slate',54),
 seedSatchelSmockLinenPatch:look(['豆の棚の麻布章種まき鞄つきスモック','Bean shelf linen patch seed satchel smock','まめの たなの あさぬのしょう たねまきかばんつきスモック'],'seedSatchelSmock','linenPatch','marine',55),
 seedSatchelSmockGlassLeaf:look(['菜園の朝の硝子の葉種まき鞄つきスモック','Kitchen garden dawn glass leaf seed satchel smock','さいえんの あさの ガラスの は たねまきかばんつきスモック'],'seedSatchelSmock','glassLeaf','apricot',56),
 drizzleDolmanWateringLoop:look(['雨だれ屋根のじょうろ留め小雨ドルマン外衣','Eaves in rain watering loop drizzle dolman shell','あまだれやねの じょうろどめ こさめドルマンそとぎ'],'drizzleDolman','wateringLoop','apricot',61),
 drizzleDolmanRainFastener:look(['小雨の駅の雨粒留め小雨ドルマン外衣','Drizzle station rain clasp drizzle dolman shell','こさめの えきの あまつぶどめ こさめドルマンそとぎ'],'drizzleDolman','rainFastener','ink',62),
 drizzleDolmanLinenPatch:look(['五月雨の街路の麻布章小雨ドルマン外衣','Early summer shower linen patch drizzle dolman shell','さみだれの がいろの あさぬのしょう こさめドルマンそとぎ'],'drizzleDolman','linenPatch','plum',63),
 drizzleDolmanGlassLeaf:look(['軒先の待合の硝子の葉小雨ドルマン外衣','Waiting under eaves glass leaf drizzle dolman shell','のきさきの まちあいの ガラスの は こさめドルマンそとぎ'],'drizzleDolman','glassLeaf','bark',64),
 gardenTwineApronWateringLoop:look(['花束台のじょうろ留め園芸紐エプロン服','Bouquet table watering loop garden twine apron set','はなたばだいの じょうろどめ えんげいひもエプロンふく'],'gardenTwineApron','wateringLoop','bark',55),
 gardenTwineApronRainFastener:look(['苗木の棚の雨粒留め園芸紐エプロン服','Sapling shelf rain clasp garden twine apron set','なえぎの たなの あまつぶどめ えんげいひもエプロンふく'],'gardenTwineApron','rainFastener','rust',56),
 gardenTwineApronLinenPatch:look(['紐巻き工房の麻布章園芸紐エプロン服','Twine workshop linen patch garden twine apron set','ひもまきこうぼうの あさぬのしょう えんげいひもエプロンふく'],'gardenTwineApron','linenPatch','moss',57),
 gardenTwineApronGlassLeaf:look(['香草の鉢の硝子の葉園芸紐エプロン服','Potted herbs glass leaf garden twine apron set','こうそうの はちの ガラスの は えんげいひもエプロンふく'],'gardenTwineApron','glassLeaf','slate',58),
 libraryKnitVestWateringLoop:look(['日曜の本棚のじょうろ留め図書室ニットベスト','Sunday shelves watering loop reading room knit vest','にちようの ほんだなの じょうろどめ としょしつニットベスト'],'libraryKnitVest','wateringLoop','slate',54),
 libraryKnitVestRainFastener:look(['読書席の雨粒留め図書室ニットベスト','Reading corner rain clasp reading room knit vest','どくしょせきの あまつぶどめ としょしつニットベスト'],'libraryKnitVest','rainFastener','marine',55),
 libraryKnitVestLinenPatch:look(['絵本の日の麻布章図書室ニットベスト','Picture book day linen patch reading room knit vest','えほんの ひの あさぬのしょう としょしつニットベスト'],'libraryKnitVest','linenPatch','apricot',56),
 libraryKnitVestGlassLeaf:look(['午後の手紙の硝子の葉図書室ニットベスト','Afternoon letter glass leaf reading room knit vest','ごごの てがみの ガラスの は としょしつニットベスト'],'libraryKnitVest','glassLeaf','ink',57),
 fogRainHoodWateringLoop:look(['早朝の靄のじょうろ留め霧よけフード上着','Early morning fog watering loop fog hood jacket','そうちょうの もやの じょうろどめ きりよけフードうわぎ'],'fogRainHood','wateringLoop','ink',60),
 fogRainHoodRainFastener:look(['雨あがりの雨粒留め霧よけフード上着','After the rain rain clasp fog hood jacket','あめあがりの あまつぶどめ きりよけフードうわぎ'],'fogRainHood','rainFastener','plum',61),
 fogRainHoodLinenPatch:look(['霧の庭の麻布章霧よけフード上着','Fog garden linen patch fog hood jacket','きりの にわの あさぬのしょう きりよけフードうわぎ'],'fogRainHood','linenPatch','bark',62),
 fogRainHoodGlassLeaf:look(['薄明の台所の硝子の葉霧よけフード上着','Twilight kitchen glass leaf fog hood jacket','はくめいの だいどころの ガラスの は きりよけフードうわぎ'],'fogRainHood','glassLeaf','rust',63),
 bookshopOvershirtWateringLoop:look(['文具店のじょうろ留め街のシャツ上着','Stationery shop watering loop corner shop overshirt','ぶんぐてんの じょうろどめ まちの シャツうわぎ'],'bookshopOvershirt','wateringLoop','rust',56),
 bookshopOvershirtRainFastener:look(['レコード棚の雨粒留め街のシャツ上着','Vinyl shelf rain clasp corner shop overshirt','レコードだなの あまつぶどめ まちの シャツうわぎ'],'bookshopOvershirt','rainFastener','moss',57),
 bookshopOvershirtLinenPatch:look(['花瓶売り場の麻布章街のシャツ上着','Vase counter linen patch corner shop overshirt','かびんうりばの あさぬのしょう まちの シャツうわぎ'],'bookshopOvershirt','linenPatch','slate',58),
 bookshopOvershirtGlassLeaf:look(['夕刊売店の硝子の葉街のシャツ上着','Evening newsstand glass leaf corner shop overshirt','ゆうかんばいてんの ガラスの は まちの シャツうわぎ'],'bookshopOvershirt','glassLeaf','marine',59),
 pearOrchardJumperWateringLoop:look(['梨の列のじょうろ留め果樹園ジャンパースカート','Pear row watering loop orchard jumper skirt','なしの れつの じょうろどめ かじゅえんジャンパースカート'],'pearOrchardJumper','wateringLoop','marine',58),
 pearOrchardJumperRainFastener:look(['果実かごの雨粒留め果樹園ジャンパースカート','Fruit basket rain clasp orchard jumper skirt','かじつかごの あまつぶどめ かじゅえんジャンパースカート'],'pearOrchardJumper','rainFastener','apricot',59),
 pearOrchardJumperLinenPatch:look(['春の接ぎ木の麻布章果樹園ジャンパースカート','Spring grafting linen patch orchard jumper skirt','はるの つぎきの あさぬのしょう かじゅえんジャンパースカート'],'pearOrchardJumper','linenPatch','ink',60),
 pearOrchardJumperGlassLeaf:look(['果樹園の木陰の硝子の葉果樹園ジャンパースカート','Orchard shade glass leaf orchard jumper skirt','かじゅえんの こかげの ガラスの は かじゅえんジャンパースカート'],'pearOrchardJumper','glassLeaf','plum',61),
 eveningTerraceSetWateringLoop:look(['夕方の椅子のじょうろ留め夕庭のリラックス服','Evening chair watering loop evening terrace set','ゆうがたの いすの じょうろどめ ゆうにわの くつろぎふく'],'eveningTerraceSet','wateringLoop','plum',55),
 eveningTerraceSetRainFastener:look(['開いた窓の雨粒留め夕庭のリラックス服','Open window rain clasp evening terrace set','ひらいた まどの あまつぶどめ ゆうにわの くつろぎふく'],'eveningTerraceSet','rainFastener','bark',56),
 eveningTerraceSetLinenPatch:look(['温かな紅茶の麻布章夕庭のリラックス服','Warm tea linen patch evening terrace set','あたたかな こうちゃの あさぬのしょう ゆうにわの くつろぎふく'],'eveningTerraceSet','linenPatch','rust',57),
 eveningTerraceSetGlassLeaf:look(['家路の庭の硝子の葉夕庭のリラックス服','Garden homecoming glass leaf evening terrace set','いえじの にわの ガラスの は ゆうにわの くつろぎふく'],'eveningTerraceSet','glassLeaf','moss',58),
} as const;
export type IslandTailoredWaveThirteenId=keyof typeof ISLAND_TAILORED_WAVE_THIRTEEN;
export const ISLAND_TAILORED_WAVE_THIRTEEN_IDS=Object.keys(ISLAND_TAILORED_WAVE_THIRTEEN) as IslandTailoredWaveThirteenId[];
export const tailoredWaveThirteen=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_THIRTEEN,id)?ISLAND_TAILORED_WAVE_THIRTEEN[id as IslandTailoredWaveThirteenId]:undefined;
