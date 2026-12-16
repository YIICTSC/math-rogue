export type IslandWaveFiveCut='bolero'|'tabard'|'trench'|'kimono'|'bomber'|'gilet'|'doublet'|'splitApron';
export type IslandWaveFiveClosure='lanternHook'|'tileMosaic'|'toggleKnots'|'badgeChain';
const colors={
 moon:['#535985','#333d58','#d5cde6','#303848'],
 orchard:['#7b8b56','#4d633f','#ebd392','#4e533c'],
 river:['#42847d','#315653','#d0e5c7','#344b48'],
 fest:['#ad5a4c','#753935','#f6dab5','#553d3b'],
 grove:['#826b4d','#544737','#e5bb75','#564a42'],
 city:['#58707e','#384856','#e6d9ac','#394351'],
 plum:['#845572','#58405b','#e8bcd2','#483951'],
 ice:['#658c9f','#425c74','#e5eaf3','#3e5164'],
} as const;
function look<C extends IslandWaveFiveCut,F extends IslandWaveFiveClosure>(names:readonly [string,string,string],cut:C,feature:F,swatches:keyof typeof colors,price:number){
 const [tone,lining,trim,bottom]=colors[swatches];
 return {names,cut,feature,tone,lining,trim,bottom,price};
}
export const ISLAND_TAILORED_WAVE_FIVE={
 lanternDanceBolero:look(['灯籠舞のランタンボレロ','Lantern dance bolero','とうろうまいの ボレロ'],'bolero','lanternHook','moon',51),
 courtyardTileBolero:look(['中庭模様の象嵌ボレロ','Courtyard tile bolero','なかにわもようの ボレロ'],'bolero','tileMosaic','river',48),
 cedarRecitalBolero:look(['音楽会の木留めボレロ','Cedar-toggle recital bolero','おんがくかいの ボレロ'],'bolero','toggleKnots','grove',49),
 museumReceptionBolero:look(['美術館の飾り鎖ボレロ','Museum reception bolero','びじゅつかんの ボレロ'],'bolero','badgeChain','plum',54),
 gloamGuideTabard:look(['夕暮れ案内の灯りタバード','Gloam guide tabard','ゆうぐれあんないの タバード'],'tabard','lanternHook','city',55),
 crestLibraryTabard:look(['図書塔の菱紋タバード','Library tower mosaic tabard','としょとうの タバード'],'tabard','tileMosaic','plum',55),
 woodgateTabard:look(['木の門番の留め結びタバード','Woodgate toggle tabard','きの もんばんの タバード'],'tabard','toggleKnots','orchard',53),
 regattaTabard:look(['港の競技会のタバード','Harbor regatta badge tabard','みなとの きょうぎかい タバード'],'tabard','badgeChain','river',57),
 harborPatrolTrench:look(['霧の岸壁の灯付きトレンチ','Fog-quay lantern trench','きりの がんぺきの トレンチ'],'trench','lanternHook','ice',60),
 stoneLaneTrench:look(['石畳の菱飾りトレンチ','Stone-lane mosaic trench','いしだたみの トレンチ'],'trench','tileMosaic','city',59),
 rainSchoolTrench:look(['雨の通学路の木留めトレンチ','School-lane toggle trench','あめの つうがくろ トレンチ'],'trench','toggleKnots','grove',59),
 midnightPostTrench:look(['夜間郵便の鎖飾りトレンチ','Night post chain trench','やかんゆうびんの トレンチ'],'trench','badgeChain','moon',62),
 fireflyDojoJacket:look(['ほたる稽古の灯り道着','Firefly practice jacket','ほたる けいこの どうぎ'],'kimono','lanternHook','river',47),
 diamondDojoJacket:look(['菱紋を織りこんだ道着','Woven diamond dojo jacket','ひしもんの どうぎ'],'kimono','tileMosaic','moon',48),
 harvestPracticeJacket:look(['収穫祭の紐留め道着','Harvest tie dojo jacket','しゅうかくさいの どうぎ'],'kimono','toggleKnots','fest',48),
 shrineGuardJacket:look(['石段の案内役の道着','Shrine guide chain jacket','いしだんの あんないやく どうぎ'],'kimono','badgeChain','orchard',52),
 signalFlightBomber:look(['航路信号の灯付きブルゾン','Signal flight bomber','こうろしんごうの ブルゾン'],'bomber','lanternHook','fest',55),
 cloudStripeBomber:look(['雲間の菱飾り飛行ブルゾン','Cloud-break mosaic bomber','くもまの ひこうブルゾン'],'bomber','tileMosaic','ice',53),
 gliderTowBomber:look(['グライダー係の留め具ブルゾン','Glider tow toggle bomber','グライダーがかり ブルゾン'],'bomber','toggleKnots','orchard',52),
 runwayMarshalBomber:look(['滑走路の誘導員ブルゾン','Runway marshal chain bomber','かっそうろの ゆうどういん ブルゾン'],'bomber','badgeChain','city',58),
 grottoScoutGilet:look(['洞穴調査のランタンジレ','Grotto scout lantern gilet','ほらあなちょうさの ジレ'],'gilet','lanternHook','grove',48),
 marshPatternGilet:look(['湿原観測の菱模様ジレ','Marsh survey mosaic gilet','しつげんかんそくの ジレ'],'gilet','tileMosaic','river',47),
 woodlandToggleGilet:look(['木立の紐留めジレ','Woodland toggle gilet','こだちの ひもどめ ジレ'],'gilet','toggleKnots','orchard',46),
 observatoryGilet:look(['観測室のメダル飾りジレ','Observatory chain gilet','かんそくしつの ジレ'],'gilet','badgeChain','moon',52),
 gatekeeperDoublet:look(['古城の夜警ダブレット','Keep watch lantern doublet','こじょうの やけい ダブレット'],'doublet','lanternHook','ice',59),
 guildHeraldDoublet:look(['工房ギルドの菱紋ダブレット','Guild herald mosaic doublet','こうぼうギルドの ダブレット'],'doublet','tileMosaic','plum',60),
 alderCraftDoublet:look(['木工師の木留めダブレット','Alder crafter toggle doublet','もっこうしの ダブレット'],'doublet','toggleKnots','grove',57),
 stageHeraldDoublet:look(['舞台の口上役ダブレット','Stage herald chain doublet','ぶたいの こうじょうやく ダブレット'],'doublet','badgeChain','fest',62),
 ovenWatchApron:look(['夜焼きパンの灯付き割り前掛け','Night baker split apron','よるやきパンの わりまえかけ'],'splitApron','lanternHook','grove',49),
 ceramicsApron:look(['陶房の菱飾り割り前掛け','Ceramic studio split apron','とうぼうの わりまえかけ'],'splitApron','tileMosaic','river',48),
 harvestKitchenApron:look(['収穫キッチンの木留め前掛け','Harvest kitchen toggle apron','しゅうかく キッチンの まえかけ'],'splitApron','toggleKnots','orchard',48),
 atriumHostApron:look(['中庭の配膳係の割り前掛け','Atrium host chain apron','なかにわの はいぜんがかり まえかけ'],'splitApron','badgeChain','plum',52),
} as const;
export type IslandTailoredWaveFiveId=keyof typeof ISLAND_TAILORED_WAVE_FIVE;
export const ISLAND_TAILORED_WAVE_FIVE_IDS=Object.keys(ISLAND_TAILORED_WAVE_FIVE) as IslandTailoredWaveFiveId[];
export const tailoredWaveFive=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_FIVE,id)?ISLAND_TAILORED_WAVE_FIVE[id as IslandTailoredWaveFiveId]:undefined;
