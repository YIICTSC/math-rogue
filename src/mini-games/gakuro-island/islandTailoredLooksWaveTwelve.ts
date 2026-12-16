export type IslandWaveTwelveCut='fjordYoke'|'archivistBasque'|'cryoCourier'|'snowSleeper'|'loomFestivalCoat'|'antiqueSurveyCape'|'orbitalMechanic'|'glacierSherpa';
export type IslandWaveTwelveDecoration='weaveMedallion'|'brassLink'|'coolantTabs'|'alpineLoop';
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
const look=<C extends IslandWaveTwelveCut,D extends IslandWaveTwelveDecoration>(names:readonly[string,string,string],cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_TWELVE={
 fjordYokeWeaveMedallion:look(['北の朝靄の織り章フィヨルド切替服','Fjord mist weave medallion fjord yoke pullover','きたの あさもやの おりしょう フィヨルドきりかえふく'],'fjordYoke','weaveMedallion','moss',59),
 fjordYokeBrassLink:look(['白樺道の真鍮環フィヨルド切替服','Birch path brass link fjord yoke pullover','しらかばみちの しんちゅうかん フィヨルドきりかえふく'],'fjordYoke','brassLink','slate',60),
 fjordYokeCoolantTabs:look(['山小屋の冷光片フィヨルド切替服','Mountain hut coolant tabs fjord yoke pullover','やまごやの れいこうへん フィヨルドきりかえふく'],'fjordYoke','coolantTabs','marine',61),
 fjordYokeAlpineLoop:look(['北極星の山岳結びフィヨルド切替服','Polaris alpine loops fjord yoke pullover','ほっきょくせいの さんがくむすび フィヨルドきりかえふく'],'fjordYoke','alpineLoop','apricot',62),
 archivistBasqueWeaveMedallion:look(['紙魚の文庫の織り章古物室バスク服','Paper archive weave medallion archivist basque','しみの ぶんこの おりしょう こぶつしつバスクふく'],'archivistBasque','weaveMedallion','apricot',65),
 archivistBasqueBrassLink:look(['古写真室の真鍮環古物室バスク服','Old photo room brass link archivist basque','こしゃしんしつの しんちゅうかん こぶつしつバスクふく'],'archivistBasque','brassLink','ink',66),
 archivistBasqueCoolantTabs:look(['真鍮時計庫の冷光片古物室バスク服','Brass clock vault coolant tabs archivist basque','しんちゅうどけいこの れいこうへん こぶつしつバスクふく'],'archivistBasque','coolantTabs','plum',67),
 archivistBasqueAlpineLoop:look(['版画台の山岳結び古物室バスク服','Printmakers desk alpine loops archivist basque','はんがだいの さんがくむすび こぶつしつバスクふく'],'archivistBasque','alpineLoop','bark',68),
 cryoCourierWeaveMedallion:look(['低温荷受けの織り章氷晶輸送ジャケット','Cryo receiving weave medallion cryolite courier jacket','ていおんにうけの おりしょう ひょうしょうゆそうジャケット'],'cryoCourier','weaveMedallion','bark',68),
 cryoCourierBrassLink:look(['月影倉庫の真鍮環氷晶輸送ジャケット','Moonshade depot brass link cryolite courier jacket','つきかげそうこの しんちゅうかん ひょうしょうゆそうジャケット'],'cryoCourier','brassLink','rust',69),
 cryoCourierCoolantTabs:look(['氷衛星駅の冷光片氷晶輸送ジャケット','Ice moon station coolant tabs cryolite courier jacket','こおりえいせいえきの れいこうへん ひょうしょうゆそうジャケット'],'cryoCourier','coolantTabs','moss',70),
 cryoCourierAlpineLoop:look(['極夜便の山岳結び氷晶輸送ジャケット','Polar night dispatch alpine loops cryolite courier jacket','きょくやびんの さんがくむすび ひょうしょうゆそうジャケット'],'cryoCourier','alpineLoop','slate',71),
 snowSleeperWeaveMedallion:look(['雪窓の個室の織り章寝台列車防寒服','Snow window cabin weave medallion snow sleeper travel coat','ゆきまどの こしつの おりしょう しんだいれっしゃぼうかんふく'],'snowSleeper','weaveMedallion','slate',67),
 snowSleeperBrassLink:look(['零時の駅前の真鍮環寝台列車防寒服','Midnight station brass link snow sleeper travel coat','れいじの えきまえの しんちゅうかん しんだいれっしゃぼうかんふく'],'snowSleeper','brassLink','marine',68),
 snowSleeperCoolantTabs:look(['駅弁車内の冷光片寝台列車防寒服','Dining carriage coolant tabs snow sleeper travel coat','えきべんしゃないの れいこうへん しんだいれっしゃぼうかんふく'],'snowSleeper','coolantTabs','apricot',69),
 snowSleeperAlpineLoop:look(['峠の終着の山岳結び寝台列車防寒服','Mountain terminus alpine loops snow sleeper travel coat','とうげの しゅうちゃくの さんがくむすび しんだいれっしゃぼうかんふく'],'snowSleeper','alpineLoop','ink',70),
 loomFestivalCoatWeaveMedallion:look(['森の輪舞の織り章北祭り重ね上着','Forest rondo weave medallion northern fair layered coat','もりの りんぶの おりしょう きたまつりかさねうわぎ'],'loomFestivalCoat','weaveMedallion','ink',62),
 loomFestivalCoatBrassLink:look(['赤い市の真鍮環北祭り重ね上着','Red marketplace brass link northern fair layered coat','あかい いちの しんちゅうかん きたまつりかさねうわぎ'],'loomFestivalCoat','brassLink','plum',63),
 loomFestivalCoatCoolantTabs:look(['風車広場の冷光片北祭り重ね上着','Windmill plaza coolant tabs northern fair layered coat','ふうしゃひろばの れいこうへん きたまつりかさねうわぎ'],'loomFestivalCoat','coolantTabs','bark',64),
 loomFestivalCoatAlpineLoop:look(['木皿祭りの山岳結び北祭り重ね上着','Wooden plate fair alpine loops northern fair layered coat','きざらまつりの さんがくむすび きたまつりかさねうわぎ'],'loomFestivalCoat','alpineLoop','rust',65),
 antiqueSurveyCapeWeaveMedallion:look(['方位室の織り章旧式地図測量肩掛け','Compass chamber weave medallion antique survey cape','ほういしつの おりしょう きゅうしきちずそくりょうかたかけ'],'antiqueSurveyCape','weaveMedallion','rust',64),
 antiqueSurveyCapeBrassLink:look(['旧灯台の真鍮環旧式地図測量肩掛け','Old lighthouse brass link antique survey cape','きゅうとうだいの しんちゅうかん きゅうしきちずそくりょうかたかけ'],'antiqueSurveyCape','brassLink','moss',65),
 antiqueSurveyCapeCoolantTabs:look(['石畳採寸の冷光片旧式地図測量肩掛け','Cobble survey coolant tabs antique survey cape','いしだたみさいすんの れいこうへん きゅうしきちずそくりょうかたかけ'],'antiqueSurveyCape','coolantTabs','slate',66),
 antiqueSurveyCapeAlpineLoop:look(['旧水源調査の山岳結び旧式地図測量肩掛け','Old spring survey alpine loops antique survey cape','きゅうすいげんちょうさの さんがくむすび きゅうしきちずそくりょうかたかけ'],'antiqueSurveyCape','alpineLoop','marine',67),
 orbitalMechanicWeaveMedallion:look(['天窓整備の織り章軌道工作スーツ','Skylight service weave medallion orbital workshop suit','てんまどせいびの おりしょう きどうこうさくスーツ'],'orbitalMechanic','weaveMedallion','marine',69),
 orbitalMechanicBrassLink:look(['空気錠の真鍮環軌道工作スーツ','Airlock shift brass link orbital workshop suit','くうきじょうの しんちゅうかん きどうこうさくスーツ'],'orbitalMechanic','brassLink','apricot',70),
 orbitalMechanicCoolantTabs:look(['輪軸点検の冷光片軌道工作スーツ','Wheel ring inspection coolant tabs orbital workshop suit','りんじくてんけんの れいこうへん きどうこうさくスーツ'],'orbitalMechanic','coolantTabs','ink',71),
 orbitalMechanicAlpineLoop:look(['遠心工作室の山岳結び軌道工作スーツ','Spin workshop alpine loops orbital workshop suit','えんしんこうさくしつの さんがくむすび きどうこうさくスーツ'],'orbitalMechanic','alpineLoop','plum',72),
 glacierSherpaWeaveMedallion:look(['谷の雪道の織り章氷河ボアトラベル服','Snow valley weave medallion glacier sherpa travel jacket','たにの ゆきみちの おりしょう ひょうがボアトラベルふく'],'glacierSherpa','weaveMedallion','plum',66),
 glacierSherpaBrassLink:look(['氷河案内所の真鍮環氷河ボアトラベル服','Glacier guide hut brass link glacier sherpa travel jacket','ひょうがあんないじょの しんちゅうかん ひょうがボアトラベルふく'],'glacierSherpa','brassLink','bark',67),
 glacierSherpaCoolantTabs:look(['展望ロッジの冷光片氷河ボアトラベル服','Lookout lodge coolant tabs glacier sherpa travel jacket','てんぼうロッジの れいこうへん ひょうがボアトラベルふく'],'glacierSherpa','coolantTabs','rust',68),
 glacierSherpaAlpineLoop:look(['白夜の帰路の山岳結び氷河ボアトラベル服','White night return alpine loops glacier sherpa travel jacket','びゃくやの きろの さんがくむすび ひょうがボアトラベルふく'],'glacierSherpa','alpineLoop','moss',69),
} as const;
export type IslandTailoredWaveTwelveId=keyof typeof ISLAND_TAILORED_WAVE_TWELVE;
export const ISLAND_TAILORED_WAVE_TWELVE_IDS=Object.keys(ISLAND_TAILORED_WAVE_TWELVE) as IslandTailoredWaveTwelveId[];
export const tailoredWaveTwelve=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_TWELVE,id)?ISLAND_TAILORED_WAVE_TWELVE[id as IslandTailoredWaveTwelveId]:undefined;
