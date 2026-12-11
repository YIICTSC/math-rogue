const ORIGINAL_FISH={
  islandYamame:{names:['ヤマメ','Masu salmon (stream form)','ヤマメ'],water:'river',price:49,color:'#839893',rule:'cold'},
  islandPaleChub:{names:['オイカワ','Pale chub','オイカワ'],water:'river',price:47,color:'#66ad9a',rule:'warm'},
  islandDarkSleeper:{names:['ドンコ','Dark sleeper','ドンコ'],water:'river',price:62,color:'#918367',rule:'night'},
  islandPondSmelt:{names:['ワカサギ','Pond smelt','ワカサギ'],water:'river',price:51,color:'#a8bac1',rule:'cold'},
  islandFilefish:{names:['カワハギ','Filefish','カワハギ'],water:'sea',price:64,color:'#9e9a76',rule:'day'},
  islandGurnard:{names:['ホウボウ','Bluefin gurnard','ホウボウ'],water:'sea',price:78,color:'#cb7765',rule:'cold'},
  islandBoxfish:{names:['ハコフグ','Boxfish','ハコフグ'],water:'sea',price:70,color:'#d5aa58',rule:'warm'},
  islandCutlassfish:{names:['タチウオ','Largehead hairtail','タチウオ'],water:'sea',price:84,color:'#b7ced5',rule:'night'},
} as const;
const WAVE7_FISH={
  islandBarbel:{names:['ニゴイ','Barbel steed','ニゴイ'],water:'river',price:54,color:'#8f9675',rule:'day'},
  islandBitterling:{names:['タナゴ','Bitterling','タナゴ'],water:'river',price:48,color:'#7a9faf',rule:'warm'},
  islandStickleback:{names:['イトヨ','Three-spined stickleback','イトヨ'],water:'river',price:63,color:'#829981',rule:'cold'},
  islandRiverSculpin:{names:['カジカ','River sculpin','カジカ'],water:'river',price:72,color:'#8c826e',rule:'wet'},
  islandStripedBeakfish:{names:['イシダイ','Striped beakfish','イシダイ'],water:'sea',price:76,color:'#aba99b',rule:'day'},
  islandBarracuda:{names:['カマス','Barracuda','カマス'],water:'sea',price:82,color:'#8eaaa6',rule:'night'},
  islandStingray:{names:['ホシエイ','Stingray','ホシエイ'],water:'sea',price:91,color:'#8c7d72',rule:'warm'},
  islandSunfish:{names:['マンボウ','Ocean sunfish','マンボウ'],water:'sea',price:96,color:'#9fadad',rule:'warm'},
} as const;
const WAVE8_FISH={
  islandOyanirami:{names:['オヤニラミ','Oyanirami perch','オヤニラミ'],water:'river',price:67,color:'#9b8464',rule:'warm'},
  islandSnakehead:{names:['ライギョ','Snakehead','ライギョ'],water:'river',price:91,color:'#87875a',rule:'day'},
  islandFreshwaterGoby:{names:['カワヨシノボリ','Freshwater goby','カワヨシノボリ'],water:'river',price:62,color:'#a49373',rule:'wet'},
  islandBrookLamprey:{names:['スナヤツメ','Brook lamprey','スナヤツメ'],water:'river',price:84,color:'#a08669',rule:'cold'},
  islandButterflyfish:{names:['チョウチョウウオ','Butterflyfish','チョウチョウウオ'],water:'sea',price:72,color:'#dec07c',rule:'warm'},
  islandLionfish:{names:['ミノカサゴ','Lionfish','ミノカサゴ'],water:'sea',price:102,color:'#b86b5e',rule:'night'},
  islandFrogfish:{names:['カエルアンコウ','Frogfish','カエルアンコウ'],water:'sea',price:101,color:'#9e945f',rule:'warm'},
  islandSawfish:{names:['ノコギリエイ','Sawfish','ノコギリエイ'],water:'sea',price:113,color:'#938672',rule:'night'},
} as const;
const WAVE9_FISH={
  islandRainbowTrout:{names:['ニジマス','Rainbow trout','ニジマス'],water:'river',price:79,color:'#84a496',rule:'cold'},
  islandArowana:{names:['アジアアロワナ','Asian arowana','アジアアロワナ'],water:'river',price:111,color:'#be8457',rule:'warm'},
  islandAngelfish:{names:['エンゼルフィッシュ','Freshwater angelfish','エンゼルフィッシュ'],water:'river',price:82,color:'#b7b5a7',rule:'day'},
  islandPuffer:{names:['アベニーパファー','Pea puffer','アベニーパファー'],water:'river',price:77,color:'#c0a85e',rule:'warm'},
  islandHammerhead:{names:['アカシュモクザメ','Scalloped hammerhead','アカシュモクザメ'],water:'sea',price:119,color:'#798d93',rule:'night'},
  islandMoray:{names:['ウツボ','Japanese moray','ウツボ'],water:'sea',price:102,color:'#9e8664',rule:'night'},
  islandSnipefish:{names:['サギフエ','Longspine snipefish','サギフエ'],water:'sea',price:86,color:'#c18469',rule:'cold'},
  islandGoatfish:{names:['ホウライヒメジ','Whitesaddle goatfish','ホウライヒメジ'],water:'sea',price:90,color:'#c47f6f',rule:'day'},
} as const;
export type Wave9FishId=keyof typeof WAVE9_FISH;
export const WAVE9_FISH_IDS=Object.keys(WAVE9_FISH) as Wave9FishId[];
export const FISH_WAVE9_STATIONS=[
 {id:'river-adaptations',x:1.18,z:1.1,span:.91,label:['川魚のくらしと形','River fish adaptations','かわざかなの くらしと かたち'],ids:['islandPuffer','islandArowana','islandAngelfish','islandRainbowTrout']},
 {id:'ocean-adaptations',x:6.82,z:1.1,span:.91,label:['海の魚のくらしと形','Ocean fish adaptations','うみの さかなの くらしと かたち'],ids:['islandSnipefish','islandHammerhead','islandGoatfish','islandMoray']},
] as const satisfies readonly {id:string;x:number;z:number;span:number;label:readonly [string,string,string];ids:readonly Wave9FishId[]}[];
export const isWave9Fish=(id:string):id is Wave9FishId=>Object.hasOwn(WAVE9_FISH,id);
const WAVE10_FISH={
  islandDiscus:{names:['ディスカス','Discus','ディスカス'],water:'river',price:92,color:'#64a5a6',rule:'warm'},
  islandAfricanButterfly:{names:['バタフライフィッシュ','African butterflyfish','バタフライフィッシュ'],water:'river',price:105,color:'#998a66',rule:'night'},
  islandPaddlefish:{names:['ヘラチョウザメ','American paddlefish','ヘラチョウザメ'],water:'river',price:124,color:'#778b91',rule:'cold'},
  islandElephantnose:{names:['エレファントノーズ','Peters’ elephantnose fish','エレファントノーズ'],water:'river',price:103,color:'#7e7988',rule:'wet'},
  islandClownfish:{names:['カクレクマノミ','Ocellaris clownfish','カクレクマノミ'],water:'sea',price:87,color:'#e3935c',rule:'warm'},
  islandMudskipper:{names:['トビハゼ','Japanese mudskipper','トビハゼ'],water:'sea',price:93,color:'#a18b63',rule:'day'},
  islandSandLance:{names:['イカナゴ','Japanese sand lance','イカナゴ'],water:'sea',price:66,color:'#94a998',rule:'cold'},
  islandBlueTang:{names:['ナンヨウハギ','Palette surgeonfish','ナンヨウハギ'],water:'sea',price:106,color:'#5d86c6',rule:'warm'},
} as const;
export type Wave10FishId=keyof typeof WAVE10_FISH;
export const WAVE10_FISH_IDS=Object.keys(WAVE10_FISH) as Wave10FishId[];
export const isWave10Fish=(id:string):id is Wave10FishId=>Object.hasOwn(WAVE10_FISH,id);
export const FISH_WAVE10_STATIONS=[
 {id:'river-surface-and-depth',x:1.7,z:3.21,span:.91,label:['川の水面と水底','Freshwater surface and depths','かわの すいめんと みずぞこ'],ids:['islandElephantnose','islandPaddlefish','islandDiscus','islandAfricanButterfly']},
 {id:'coastal-reef-and-tidal',x:6.3,z:3.21,span:.91,label:['浅瀬と潮だまり','Coastal shallows and tide pools','あさせと しおだまり'],ids:['islandClownfish','islandSandLance','islandBlueTang','islandMudskipper']},
] as const satisfies readonly {id:string;x:number;z:number;span:number;label:readonly [string,string,string];ids:readonly Wave10FishId[]}[];
const WAVE11_FISH={
  islandRanchu:{names:['ランチュウ','Ranchu goldfish','ランチュウ'],water:'river',price:72,color:'#dc8866',rule:'always'},
  islandPumpkinseed:{names:['パンプキンシード','Pumpkinseed sunfish','パンプキンシード'],water:'river',price:89,color:'#8a9d69',rule:'day'},
  islandBetta:{names:['ベタ','Siamese fighting fish','ベタ'],water:'river',price:98,color:'#996e9d',rule:'warm'},
  islandBristlenose:{names:['ブッシープレコ','Bristlenose pleco','ブッシープレコ'],water:'river',price:108,color:'#8e8069',rule:'night'},
  islandGhostKnife:{names:['ブラックゴースト','Black ghost knifefish','ブラックゴースト'],water:'river',price:114,color:'#635b71',rule:'night'},
  islandPearlGourami:{names:['パールグラミー','Pearl gourami','パールグラミー'],water:'river',price:94,color:'#aa9a89',rule:'warm'},
  islandReedfish:{names:['ロープフィッシュ','Reedfish','ロープフィッシュ'],water:'river',price:105,color:'#929a70',rule:'wet'},
  islandArapaima:{names:['ピラルクー','Arapaima','ピラルクー'],water:'river',price:129,color:'#7c8b81',rule:'day'},
} as const;
export type Wave11FishId=keyof typeof WAVE11_FISH;
export const WAVE11_FISH_IDS=Object.keys(WAVE11_FISH) as Wave11FishId[];
export const isWave11Fish=(id:string):id is Wave11FishId=>Object.hasOwn(WAVE11_FISH,id);
export const FISH_WAVE11_STATIONS=[
 {id:'pond-fins-and-color',x:1.05,z:5.05,span:.68,label:['池の魚のひれと色','Pond fish fins and colors','いけの さかなの ひれと いろ'],ids:['islandRanchu','islandPumpkinseed','islandBetta','islandPearlGourami']},
 {id:'pond-bodies-and-depth',x:6.95,z:5.05,span:.68,label:['池の魚の体と泳ぎ方','Pond fish bodies and movement','いけの さかなの からだと およぎかた'],ids:['islandBristlenose','islandGhostKnife','islandArapaima','islandReedfish']},
] as const satisfies readonly {id:string;x:number;z:number;span:number;label:readonly [string,string,string];ids:readonly Wave11FishId[]}[];
const WAVE12_FISH={
  islandJapaneseDace:{names:['ウグイ','Japanese dace','ウグイ'],water:'river',price:78,color:'#9fa993',rule:'day'},
  islandHuchen:{names:['イトウ','Sakhalin taimen','イトウ'],water:'river',price:127,color:'#7d8d7a',rule:'cold'},
  islandSpottedGar:{names:['スポッテッドガー','Spotted gar','スポッテッドガー'],water:'river',price:112,color:'#849586',rule:'warm'},
  islandMarbledHatchet:{names:['マーブルハチェット','Marbled hatchetfish','マーブルハチェット'],water:'river',price:97,color:'#aaa69b',rule:'wet'},
  islandCleanerWrasse:{names:['ホンソメワケベラ','Bluestreak cleaner wrasse','ホンソメワケベラ'],water:'sea',price:94,color:'#74acca',rule:'day'},
  islandAmberjack:{names:['カンパチ','Greater amberjack','カンパチ'],water:'sea',price:118,color:'#a7af93',rule:'warm'},
  islandMandarinfish:{names:['ニシキテグリ','Mandarinfish','ニシキテグリ'],water:'sea',price:116,color:'#7f9da8',rule:'night'},
  islandWolffish:{names:['オオカミウオ','Bering wolffish','オオカミウオ'],water:'sea',price:133,color:'#92938d',rule:'cold'},
} as const;
export type Wave12FishId=keyof typeof WAVE12_FISH;
export const WAVE12_FISH_IDS=Object.keys(WAVE12_FISH) as Wave12FishId[];
export const isWave12Fish=(id:string):id is Wave12FishId=>Object.hasOwn(WAVE12_FISH,id);
export const FISH_WAVE12_STATIONS=[
 {id:'connected-river',x:2.79,z:4.05,span:.58,label:['流れの続く川の魚','Fish of connected rivers','ながれの つづく かわの さかな'],ids:['islandMarbledHatchet','islandHuchen','islandSpottedGar','islandJapaneseDace']},
 {id:'connected-coast',x:5.21,z:4.05,span:.58,label:['海が広がる岸の魚','Fish of the open coast','うみが ひろがる きしの さかな'],ids:['islandCleanerWrasse','islandAmberjack','islandWolffish','islandMandarinfish']},
] as const satisfies readonly {id:string;x:number;z:number;span:number;label:readonly [string,string,string];ids:readonly Wave12FishId[]}[];
const WAVE13_FISH={
  islandCorydoras:{names:['コリドラス・パレアタス','Peppered corydoras','コリドラス'],water:'river',price:93,color:'#988b6e',rule:'cold'},
  islandRummynose:{names:['ラミーノーズテトラ','Rummy-nose tetra','ラミーノーズテトラ'],water:'river',price:95,color:'#a7b3ab',rule:'day'},
  islandSilverDollar:{names:['メチニス','Silver dollar fish','メチニス'],water:'river',price:104,color:'#aebbbb',rule:'warm'},
  islandLungfish:{names:['プロトプテルス','West African lungfish','プロトプテルス'],water:'river',price:132,color:'#8e8771',rule:'wet'},
  islandFourEyedFish:{names:['ヨツメウオ','Four-eyed fish','ヨツメウオ'],water:'sea',price:99,color:'#8e9b7c',rule:'day'},
  islandRabbitfish:{names:['アイゴ','Mottled rabbitfish','アイゴ'],water:'sea',price:98,color:'#94a079',rule:'warm'},
  islandEelCatfish:{names:['ゴンズイ','Striped eel catfish','ゴンズイ'],water:'sea',price:111,color:'#776e59',rule:'night'},
  islandPorcupinefish:{names:['ハリセンボン','Porcupinefish','ハリセンボン'],water:'sea',price:121,color:'#bb9c73',rule:'warm'},
} as const;
export type Wave13FishId=keyof typeof WAVE13_FISH;
export const WAVE13_FISH_IDS=Object.keys(WAVE13_FISH) as Wave13FishId[];
export const isWave13Fish=(id:string):id is Wave13FishId=>Object.hasOwn(WAVE13_FISH,id);
export const FISH_WAVE13_STATIONS=[
 {id:'sheltered-river',x:2.67,z:6.68,span:.58,label:['岸辺にひそむ川魚','Fish of sheltered riverbanks','きしべに ひそむ かわざかな'],ids:['islandCorydoras','islandLungfish','islandRummynose','islandSilverDollar']},
 {id:'sheltered-coast',x:5.33,z:6.68,span:.58,label:['入り江と浅瀬の魚','Fish of coves and shoals','いりえと あさせの さかな'],ids:['islandFourEyedFish','islandRabbitfish','islandEelCatfish','islandPorcupinefish']},
] as const satisfies readonly {id:string;x:number;z:number;span:number;label:readonly [string,string,string];ids:readonly Wave13FishId[]}[];
const WAVE14_FISH={
  islandGlassCatfish:{names:['グラスキャット','Glass catfish','グラスキャット'],water:'river',price:112,color:'#aebcbf',rule:'day'},
  islandRainbowShiner:{names:['レインボーシャイナー','Rainbow shiner','レインボーシャイナー'],water:'river',price:98,color:'#b28799',rule:'warm'},
  islandKuhliLoach:{names:['クーリーローチ','Kuhli loach','クーリーローチ'],water:'river',price:96,color:'#c79662',rule:'night'},
  islandParadiseFish:{names:['タイワンキンギョ','Paradise fish','タイワンキンギョ'],water:'river',price:104,color:'#88a7a1',rule:'always'},
  islandArcherfish:{names:['テッポウウオ','Banded archerfish','テッポウウオ'],water:'sea',price:119,color:'#b1bba1',rule:'day'},
  islandGreenPuffer:{names:['ミドリフグ','Green spotted puffer','ミドリフグ'],water:'sea',price:112,color:'#a0ac65',rule:'warm'},
  islandPearlspot:{names:['パールスポット','Pearlspot cichlid','パールスポット'],water:'sea',price:105,color:'#839582',rule:'wet'},
  islandSilverScat:{names:['シルバースキャット','Silver scat','シルバースキャット'],water:'sea',price:120,color:'#a3aca6',rule:'always'},
} as const;
export type Wave14FishId=keyof typeof WAVE14_FISH;
export const WAVE14_FISH_IDS=Object.keys(WAVE14_FISH) as Wave14FishId[];
export const isWave14Fish=(id:string):id is Wave14FishId=>Object.hasOwn(WAVE14_FISH,id);
export const FISH_WAVE14_STATIONS=[
 {id:'survey-channel',x:3.08,z:.20,span:.58,label:['水路の観察水槽','Channel survey tank','すいろの かんさつ すいそう'],ids:['islandGlassCatfish','islandParadiseFish','islandKuhliLoach','islandRainbowShiner']},
 {id:'survey-estuary',x:4.92,z:.20,span:.58,label:['河口の観察水槽','Estuary survey tank','かこうの かんさつ すいそう'],ids:['islandArcherfish','islandGreenPuffer','islandPearlspot','islandSilverScat']},
] as const satisfies readonly {id:string;x:number;z:number;span:number;label:readonly [string,string,string];ids:readonly Wave14FishId[]}[];
const WAVE15_FISH={
  islandWhiteSturgeon:{names:['シロチョウザメ','White sturgeon','シロチョウザメ'],water:'river',price:137,color:'#92988a',rule:'cold'},
  islandRainbowDarter:{names:['レインボーダーター','Rainbow darter','レインボーダーター'],water:'river',price:99,color:'#8c9c83',rule:'day'},
  islandHillstreamLoach:{names:['ヒルストリームローチ','Chinese hillstream loach','ヒルストリームローチ'],water:'river',price:108,color:'#ac9c7f',rule:'always'},
  islandHighFinSucker:{names:['エンツユイ','Chinese high-fin sucker','エンツユイ'],water:'river',price:122,color:'#b6a48a',rule:'warm'},
  islandReefTriggerfish:{names:['ムラサメモンガラ','Picasso triggerfish','ムラサメモンガラ'],water:'sea',price:115,color:'#bfae86',rule:'warm'},
  islandOrbicularBatfish:{names:['ナンヨウツバメウオ','Orbicular batfish','ナンヨウツバメウオ'],water:'sea',price:121,color:'#91a6a3',rule:'day'},
  islandJapaneseRockfish:{names:['クロメバル','Black rockfish','クロメバル'],water:'sea',price:110,color:'#8b7c71',rule:'night'},
  islandStripedGrunt:{names:['イサキ','Striped grunt','イサキ'],water:'sea',price:105,color:'#b3a181',rule:'always'},
} as const;
export type Wave15FishId=keyof typeof WAVE15_FISH;
export const WAVE15_FISH_IDS=Object.keys(WAVE15_FISH) as Wave15FishId[];
export const isWave15Fish=(id:string):id is Wave15FishId=>Object.hasOwn(WAVE15_FISH,id);
export const FISH_WAVE15_STATIONS=[
 {id:'platform-bridge',x:4,z:-.55,span:.58,label:['橋から見る川の魚','River fish from the bridge','はしから みる かわの さかな'],ids:['islandWhiteSturgeon','islandRainbowDarter','islandHillstreamLoach','islandHighFinSucker']},
 {id:'platform-pier',x:4,z:7.40,span:.58,label:['桟橋から見る海の魚','Sea fish from the pier','さんばしから みる うみの さかな'],ids:['islandReefTriggerfish','islandOrbicularBatfish','islandJapaneseRockfish','islandStripedGrunt']},
] as const satisfies readonly {id:string;x:number;z:number;span:number;label:readonly [string,string,string];ids:readonly Wave15FishId[]}[];
// Completion set: three species at each of the distinct bankside habitats.
const WAVE20_FISH={
  islandTorrentCatfish:{names:['アカザ','Japanese torrent catfish','アカザ'],water:'river',price:118,color:'#a77c65',rule:'night'},
  islandClingingGoby:{names:['ボウズハゼ','Waterfall-climbing goby','ボウズハゼ'],water:'river',price:112,color:'#8e9a77',rule:'always'},
  islandGoldenMahseer:{names:['ゴールデンマシール','Golden mahseer','ゴールデンマシール'],water:'river',price:132,color:'#b3a26d',rule:'warm'},
  islandLumpsucker:{names:['ダンゴウオ','Lumpsucker','ダンゴウオ'],water:'sea',price:115,color:'#a69278',rule:'cold'},
  islandDevilStinger:{names:['オニオコゼ','Devil stinger','オニオコゼ'],water:'sea',price:127,color:'#917864',rule:'night'},
  islandRockpoolBlenny:{names:['カエルウオ','Rockpool blenny','カエルウオ'],water:'sea',price:105,color:'#a2a182',rule:'always'},
} as const;
export type Wave20FishId=keyof typeof WAVE20_FISH;
export const WAVE20_FISH_IDS=Object.keys(WAVE20_FISH) as Wave20FishId[];
export const isWave20Fish=(id:string):id is Wave20FishId=>Object.hasOwn(WAVE20_FISH,id);
export const FISH_WAVE20_STATIONS=[
 {id:'waterline-waterfall',x:-.63,z:2.38,span:.58,label:['滝つぼの魚','Waterfall pool fish','たきつぼの さかな'],ids:['islandTorrentCatfish','islandClingingGoby','islandGoldenMahseer']},
 {id:'waterline-rockpool',x:8.63,z:2.38,span:.58,label:['磯の魚','Rocky shore fish','いその さかな'],ids:['islandLumpsucker','islandDevilStinger','islandRockpoolBlenny']},
] as const satisfies readonly {id:string;x:number;z:number;span:number;label:readonly [string,string,string];ids:readonly Wave20FishId[]}[];
export type OriginalFishId=keyof typeof ORIGINAL_FISH;
export type Wave7FishId=keyof typeof WAVE7_FISH;
export const isWave7Fish=(id:string):id is Wave7FishId=>Object.hasOwn(WAVE7_FISH,id);
export type Wave8FishId=keyof typeof WAVE8_FISH;
export const isWave8Fish=(id:string):id is Wave8FishId=>Object.hasOwn(WAVE8_FISH,id);
export const ORIGINAL_FISH_IDS=Object.keys({...ORIGINAL_FISH,...WAVE7_FISH,...WAVE8_FISH,...WAVE9_FISH,...WAVE10_FISH,...WAVE11_FISH,...WAVE12_FISH,...WAVE13_FISH,...WAVE14_FISH,...WAVE15_FISH,...WAVE20_FISH}) as (OriginalFishId|Wave7FishId|Wave8FishId|Wave9FishId|Wave10FishId|Wave11FishId|Wave12FishId|Wave13FishId|Wave14FishId|Wave15FishId|Wave20FishId)[];
export const isOriginalFish=(id:string):id is OriginalFishId|Wave7FishId|Wave8FishId|Wave9FishId|Wave10FishId|Wave11FishId|Wave12FishId|Wave13FishId|Wave14FishId|Wave15FishId|Wave20FishId=>Object.hasOwn(ORIGINAL_FISH,id)||isWave7Fish(id)||isWave8Fish(id)||isWave9Fish(id)||isWave10Fish(id)||isWave11Fish(id)||isWave12Fish(id)||isWave13Fish(id)||isWave14Fish(id)||isWave15Fish(id)||isWave20Fish(id);
export const FISH_CATALOG={
  aji:{names:['アジ','Horse mackerel','アジ'],water:'sea',price:22,color:'#7ba8bd',rule:'always'},
  saba:{names:['サバ','Mackerel','サバ'],water:'sea',price:36,color:'#58aab3',rule:'warm'},
  suzuki:{names:['スズキ','Sea bass','スズキ'],water:'sea',price:48,color:'#6298a6',rule:'night'},
  hirame:{names:['ヒラメ','Flounder','ヒラメ'],water:'sea',price:56,color:'#b89b82',rule:'cold'},
  funa:{names:['フナ','Crucian carp','フナ'],water:'river',price:19,color:'#b29e63',rule:'always'},
  medaka:{names:['メダカ','Ricefish','メダカ'],water:'river',price:29,color:'#dfa55f',rule:'warm'},
  ayu:{names:['アユ','Sweetfish','アユ'],water:'river',price:43,color:'#79b17c',rule:'day'},
  dojo:{names:['ドジョウ','Loach','ドジョウ'],water:'river',price:57,color:'#af7d63',rule:'wet'},
  islandKoi:{names:['コイ','Common carp','コイ'],water:'river',price:35,color:'#ac854e',rule:'day'},
  islandCatfish:{names:['ナマズ','Japanese catfish','ナマズ'],water:'river',price:58,color:'#6b7462',rule:'night'},
  islandEel:{names:['ウナギ','Japanese eel','ウナギ'],water:'river',price:71,color:'#63734f',rule:'wet'},
  islandFlyingFish:{names:['トビウオ','Flying fish','トビウオ'],water:'sea',price:54,color:'#648da6',rule:'warm'},
  islandRedSeaBream:{names:['マダイ','Red sea bream','マダイ'],water:'sea',price:59,color:'#db7b73',rule:'day'},
  islandSeahorse:{names:['タツノオトシゴ','Seahorse','タツノオトシゴ'],water:'sea',price:65,color:'#dfa85b',rule:'warm'},
  ...ORIGINAL_FISH,
  ...WAVE7_FISH,
  ...WAVE8_FISH,
  ...WAVE9_FISH,
  ...WAVE10_FISH,
  ...WAVE11_FISH,
  ...WAVE12_FISH,
  ...WAVE13_FISH,
  ...WAVE14_FISH,
  ...WAVE15_FISH,
  ...WAVE20_FISH,
} as const;
export type FishId=keyof typeof FISH_CATALOG;
export type Water='sea'|'river';
export const FISH_IDS=Object.keys(FISH_CATALOG) as FishId[];
