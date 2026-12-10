export type IslandWaveSixCut='frock'|'poncho'|'cardigan'|'fencingJacket'|'boxJacket'|'ridingHabit';
export type IslandWaveSixDecoration='flowerBadge'|'wingPatch'|'soutacheWave'|'ropeLoops';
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
const look=<C extends IslandWaveSixCut,D extends IslandWaveSixDecoration>(names:readonly[string,string,string],cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_SIX={
 conservatoryFrock:look(['温室音楽会の花章フロック','Conservatory flower frock','おんしつおんがくかいの フロック'],'frock','flowerBadge','moss',64),
 duskSwiftFrock:look(['夕つばめの羽章フロック','Evening swift frock','ゆうつばめの フロック'],'frock','wingPatch','ink',64),
 galleryWaveFrock:look(['画廊の波飾りフロック','Gallery braid frock','がろうの なみかざり フロック'],'frock','soutacheWave','plum',63),
 museumCordFrock:look(['博物館の縄飾りフロック','Museum cord frock','はくぶつかんの なわかざり フロック'],'frock','ropeLoops','bark',65),
 hillsideFlowerPoncho:look(['花の丘のポンチョ','Hillside flower poncho','はなの おかの ポンチョ'],'poncho','flowerBadge','apricot',57),
 heronRainPoncho:look(['雨の水鳥ポンチョ','Heron rain poncho','あめの みずどり ポンチョ'],'poncho','wingPatch','marine',58),
 lighthouseBraidPoncho:look(['岬の波飾りポンチョ','Headland braid poncho','みさきの なみかざり ポンチョ'],'poncho','soutacheWave','slate',60),
 nightCampCordPoncho:look(['夜の野営の縄飾りポンチョ','Night camp cord poncho','よるの やえい ポンチョ'],'poncho','ropeLoops','bark',59),
 bookClubFlowerCardigan:look(['読書会の花章カーディガン','Reading club flower cardigan','どくしょかいの カーディガン'],'cardigan','flowerBadge','plum',49),
 morningLarkCardigan:look(['朝ひばりの羽章カーディガン','Morning lark cardigan','あさひばりの カーディガン'],'cardigan','wingPatch','slate',50),
 warmRoomBraidCardigan:look(['談話室の波飾りカーディガン','Lounge braid cardigan','だんわしつの カーディガン'],'cardigan','soutacheWave','apricot',50),
 hearthCordCardigan:look(['暖炉端の結び縄カーディガン','Hearth cord cardigan','だんろばたの カーディガン'],'cardigan','ropeLoops','rust',51),
 springBoutFencing:look(['春の剣技大会の花章服','Spring bout fencing jacket','はるの けんぎたいかいの ふく'],'fencingJacket','flowerBadge','moss',62),
 swiftBoutFencing:look(['つばめ剣技会の羽章服','Swift bout fencing jacket','つばめ けんぎかいの ふく'],'fencingJacket','wingPatch','ink',63),
 hallBraidFencing:look(['剣技場の波飾り稽古服','Hall braid fencing jacket','けんぎじょうの けいこふく'],'fencingJacket','soutacheWave','marine',62),
 woodRingCordFencing:look(['木の試合場の結び縄稽古服','Wooden ring cord fencing jacket','きの しあいじょうの けいこふく'],'fencingJacket','ropeLoops','bark',61),
 floristBoxJacket:look(['花屋の角袖ジャケット','Florist box jacket','はなやの かくそで ジャケット'],'boxJacket','flowerBadge','moss',55),
 rooftopBirdBoxJacket:look(['屋上観測の羽章角袖ジャケット','Rooftop bird box jacket','おくじょうかんそくの ジャケット'],'boxJacket','wingPatch','slate',57),
 tileStudioBoxJacket:look(['タイル工房の波飾り角袖服','Tile studio braid box jacket','タイルこうぼうの かくそでふく'],'boxJacket','soutacheWave','plum',56),
 workshipCordBoxJacket:look(['作業船の結び縄角袖服','Workboat cord box jacket','さぎょうせんの かくそでふく'],'boxJacket','ropeLoops','marine',55),
 meadowRideHabit:look(['花いちめんの乗馬服','Meadow flower riding habit','はないちめんの じょうばふく'],'ridingHabit','flowerBadge','apricot',66),
 courierRideHabit:look(['丘越え便の羽章乗馬服','Hill courier wing riding habit','おかごえびんの じょうばふく'],'ridingHabit','wingPatch','ink',67),
 atriumRideHabit:look(['回廊の波飾り乗馬服','Arcade braid riding habit','かいろうの じょうばふく'],'ridingHabit','soutacheWave','rust',66),
 timberRideHabit:look(['木立巡回の縄飾り乗馬服','Timber patrol cord riding habit','こだちじゅんかいの じょうばふく'],'ridingHabit','ropeLoops','bark',65),
} as const;
export type IslandTailoredWaveSixId=keyof typeof ISLAND_TAILORED_WAVE_SIX;
export const ISLAND_TAILORED_WAVE_SIX_IDS=Object.keys(ISLAND_TAILORED_WAVE_SIX) as IslandTailoredWaveSixId[];
export const tailoredWaveSix=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_SIX,id)?ISLAND_TAILORED_WAVE_SIX[id as IslandTailoredWaveSixId]:undefined;
