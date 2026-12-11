/** Fifty original cut-and-construction pairs. Colors are secondary to the garments' actual silhouettes. */
export type IslandTailoredCut='blouson'|'vest'|'wrap'|'duster'|'tunic'|'pinafore'|'cloak'|'jersey'|'utility'|'field';
export type IslandTailoredFeature='lapels'|'panels'|'apron'|'straps'|'storm'|'cross'|'ribs'|'sash'|'cargo'|'bib';
const palettes=[
 ['#3d5681','#2e3851','#e9c980','#343e50'], // harbour / school
 ['#a75347','#603a36','#f4d3a0','#554538'], // town / craft
 ['#4e745d','#365244','#dce7a8','#384d41'], // woods / garden
 ['#654e7a','#48385c','#d8b7e7','#40354d'], // magic / stage
 ['#337780','#235159','#8bdcdc','#273f45'], // science / coast
 ['#936334','#674a32','#f1ca81','#594437'], // history / adventure
 ['#a06379','#6e3b52','#f8debc','#493440'], // autumn / music
 ['#4d738f','#35536a','#e6eeee','#354b63'], // winter / outdoors
] as const;
const look=<C extends IslandTailoredCut,F extends IslandTailoredFeature>(names:readonly [string,string,string], cut:C,feature:F,palette:number,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];
 return {names,tone,lining,trim,bottom,price,cut,feature};
};
export const ISLAND_TAILORED_WAVE_FOUR={
 harborPilotBlouson:look(['港の水先案内ジャケット','Harbor pilot blouson','みなとの あんない ジャケット'],'blouson','storm',0,41),
 radioClubBlouson:look(['放送部の機材ポケットジャケット','Radio club equipment blouson','ほうそうぶの ジャケット'],'blouson','cargo',4,38),
 townScrimmageBlouson:look(['町の大会のゼッケンブルゾン','Town tournament bib blouson','まちの たいかい ブルゾン'],'blouson','bib',1,36),
 gardenZipBlouson:look(['庭園係のリブ入りブルゾン','Garden keeper ribbed blouson','ていえんがかりの ブルゾン'],'blouson','ribs',2,34),
 stageCrewBlouson:look(['舞台係の斜めベルトブルゾン','Stage crew sash blouson','ぶたいがかりの ブルゾン'],'blouson','sash',3,39),
 archivePocketVest:look(['資料室の整理ベスト','Archive sorting vest','しりょうしつの ベスト'],'vest','panels',5,34),
 musicLapelVest:look(['音楽室の襟つきベスト','Music room lapel vest','おんがくしつの えりつき ベスト'],'vest','lapels',6,33),
 transectStrapVest:look(['野外観測のストラップベスト','Field transect strap vest','やがいかんそく ベスト'],'vest','straps',2,39),
 marketApronVest:look(['朝市の前掛けベスト','Morning market apron vest','あさいちの まえかけ ベスト'],'vest','apron',1,32),
 shoreRescueVest:look(['磯の救助カラーベスト','Rockshore rescue collar vest','いその きゅうじょ ベスト'],'vest','storm',7,42),
 paperMakerWrap:look(['紙漉き工房の交差羽織','Papermaker cross wrap','かみすき こうぼうの はおり'],'wrap','cross',5,41),
 readingSashWrap:look(['読書会の帯留め羽織','Book club sash wrap','どくしょかいの はおり'],'wrap','sash',6,36),
 aquariumLabWrap:look(['水槽室の前掛け羽織','Aquarium work apron wrap','すいそうしつの はおり'],'wrap','apron',4,40),
 winterWindWrap:look(['冬の防風合わせ羽織','Winter storm wrap','ふゆの ぼうふう はおり'],'wrap','storm',7,43),
 folioPocketWrap:look(['絵地図屋の二室ポケット羽織','Mapmaker panel wrap','えちずやの ポケット はおり'],'wrap','panels',2,40),
 nightWatchDuster:look(['星見当番の襟長コート','Starwatch lapel duster','ほしみとうばんの コート'],'duster','lapels',3,53),
 parcelTownDuster:look(['配達係の荷物ポケット長コート','Parcel courier cargo duster','はいたつがかりの ながコート'],'duster','cargo',1,52),
 saltRoadDuster:look(['海岸街道の防風長コート','Salt-road storm duster','かいがんかいどうの コート'],'duster','storm',7,54),
 marshTransectDuster:look(['湿原観測の肩帯長コート','Marsh transect strap duster','しつげんかんそくの コート'],'duster','straps',2,51),
 stationCrossDuster:look(['駅舎案内の交差合わせコート','Station guide cross duster','えきしゃあんないの コート'],'duster','cross',0,52),
 orchardApronTunic:look(['果樹見本園の前掛けチュニック','Orchard apron tunic','かじゅみほんえんの チュニック'],'tunic','apron',2,38),
 shellKeeperTunic:look(['貝殻整理室の仕切りチュニック','Shell room panel tunic','かいがらせいりしつの チュニック'],'tunic','panels',4,42),
 concertSashTunic:look(['中庭演奏会の帯チュニック','Courtyard concert sash tunic','なかにわ えんそうかいの チュニック'],'tunic','sash',6,43),
 mineralBibTunic:look(['鉱物観察の胸当てチュニック','Mineral survey bib tunic','こうぶつかんさつの チュニック'],'tunic','bib',5,42),
 arcadeRibTunic:look(['回廊の編み目チュニック','Arcade ribbed tunic','かいろうの あみめ チュニック'],'tunic','ribs',1,38),
 floristPinafore:look(['温室案内の胸当てジャンパー','Conservatory guide pinafore','おんしつあんないの ジャンパー'],'pinafore','bib',2,41),
 chemistryPinny:look(['理科室の保護前掛けジャンパー','Science lab apron pinafore','りかしつの まえかけ ジャンパー'],'pinafore','apron',4,42),
 tailorSashPinafore:look(['仕立屋の帯つきジャンパー','Tailor’s belted pinafore','したてやの おびつき ジャンパー'],'pinafore','sash',6,43),
 bookCartPinafore:look(['図書当番の仕切りジャンパー','Library duty panel pinafore','としょとうばんの ジャンパー'],'pinafore','panels',0,41),
 jubileeRibPinafore:look(['記念祭の畝織りジャンパー','Jubilee rib pinafore','きねんさいの ジャンパー'],'pinafore','ribs',1,45),
 lanternCloak:look(['街灯点検の交差留めマント','Lamplighter cross cloak','がいとうてんけんの マント'],'cloak','cross',5,51),
 moorCloak:look(['丘陵見回りの防風マント','Moor patrol storm cloak','きゅうりょうみまわりの マント'],'cloak','storm',7,55),
 cometCloak:look(['彗星観察の斜め帯マント','Cometwatch sash cloak','すいせいかんさつの マント'],'cloak','sash',3,56),
 fairMarshalCloak:look(['広場の行進の襟つきマント','Parade marshal lapel cloak','ひろばの こうしん マント'],'cloak','lapels',1,53),
 oldTownStoryCloak:look(['旧市街語り部の肩帯マント','Old town storyteller cloak','きゅうしがいの かたりべ マント'],'cloak','straps',6,56),
 schoolRelayJersey:look(['校庭リレーのゼッケン服','School relay bib jersey','こうてい リレーの ふく'],'jersey','bib',0,30),
 riverPaddleJersey:look(['川下りの肩ベルトジャージ','River paddle strap jersey','かわくだり ジャージ'],'jersey','straps',4,34),
 winterArenaJersey:look(['冬の練習場の防風ジャージ','Winter arena storm jersey','ふゆの れんしゅう ジャージ'],'jersey','storm',7,37),
 coveVolleyJersey:look(['浜のバレーの畝袖ジャージ','Beach volley ribbed jersey','はまの バレー ジャージ'],'jersey','ribs',0,33),
 sunriseGardenJersey:look(['朝の庭仕事の作業ポケット服','Sunrise garden cargo jersey','あさの にわしごと ジャージ'],'jersey','cargo',2,35),
 stationUtilitySuit:look(['駅の点検用胸当て作業服','Station inspection bib suit','えきの てんけん さぎょうふく'],'utility','bib',0,49),
 roofUtilitySuit:look(['屋根点検の肩ベルト作業服','Roof survey harness suit','やねてんけんの さぎょうふく'],'utility','straps',5,46),
 kitchenUtilitySuit:look(['野外炊事の前掛けつなぎ','Camp kitchen apron suit','やがいすいじの つなぎ'],'utility','apron',1,45),
 dikeUtilitySuit:look(['堤防整備の仕切り作業服','Dike crew panel suit','ていぼうせいびの さぎょうふく'],'utility','panels',7,46),
 weatherUtilitySuit:look(['野外気象係の防風つなぎ','Weather station storm suit','やがいきしょうがかりの つなぎ'],'utility','storm',4,48),
 duneCargoJacket:look(['砂丘調査の斜めポケット服','Dune cargo field jacket','さきゅうちょうさの ジャケット'],'field','cargo',5,44),
 peatSamplerJacket:look(['土壌調査の胸当てジャケット','Peat sampler bib jacket','どじょうちょうさの ジャケット'],'field','bib',2,44),
 birdSurveyJacket:look(['渡り鳥調査の肩帯ジャケット','Migratory bird strap jacket','わたりどりちょうさの ジャケット'],'field','straps',4,46),
 cliffTrailsJacket:look(['崖道見回りの畝入りジャケット','Cliff patrol rib jacket','がけみちみまわりの ジャケット'],'field','ribs',7,48),
 stoneWorkshopJacket:look(['石工の交差留めジャケット','Stoneworker cross jacket','いしくの ジャケット'],'field','cross',1,45),
} as const;
export type IslandTailoredWaveFourId=keyof typeof ISLAND_TAILORED_WAVE_FOUR;
export const ISLAND_TAILORED_WAVE_FOUR_IDS=Object.keys(ISLAND_TAILORED_WAVE_FOUR) as IslandTailoredWaveFourId[];
export const tailoredWaveFour=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_FOUR,id)?ISLAND_TAILORED_WAVE_FOUR[id as IslandTailoredWaveFourId]:undefined;
