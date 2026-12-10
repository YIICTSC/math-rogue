export const SEA_CATALOG={
  manilaClam:{names:['アサリ','Manila clam','アサリ'],price:18,color:'#ceb395',rule:'always'},
  seaLettuce:{names:['アオサ','Sea lettuce','アオサ'],price:21,color:'#74ae51',rule:'always'},
  seaStar:{names:['ヒトデ','Sea star','ヒトデ'],price:33,color:'#e08373',rule:'day'},
  seaUrchin:{names:['ウニ','Sea urchin','ウニ'],price:45,color:'#a08fc7',rule:'night'},
  scallop:{names:['ホタテ','Scallop','ホタテ'],price:62,color:'#edb68c',rule:'cold'},
  abalone:{names:['アワビ','Abalone','アワビ'],price:73,color:'#8bc0b4',rule:'warm'},
  seaCucumber:{names:['ナマコ','Sea cucumber','ナマコ'],price:54,color:'#89749e',rule:'cold'},
  octopus:{names:['タコ','Octopus','タコ'],price:76,color:'#ef8d93',rule:'night'},
  islandGhostCrab:{names:['スナガニ','Ghost crab','スナガニ'],price:37,color:'#e8bc83',rule:'warm-night'},
  islandHermitCrab:{names:['ヤドカリ','Hermit crab','ヤドカリ'],price:34,color:'#c88c65',rule:'always'},
  islandMantisShrimp:{names:['シャコ','Mantis shrimp','シャコ'],price:52,color:'#84ac8c',rule:'night'},
  islandCuttlefish:{names:['コウイカ','Cuttlefish','コウイカ'],price:73,color:'#be9080',rule:'cold-day'},
  islandMoonJelly:{names:['ミズクラゲ','Moon jelly','ミズクラゲ'],price:43,color:'#b2d8ee',rule:'warm-day'},
  islandSeaAnemone:{names:['イソギンチャク','Sea anemone','イソギンチャク'],price:36,color:'#e59bb6',rule:'day'},
  islandConch:{names:['ホラガイ','Triton shell','ホラガイ'],price:61,color:'#dca96c',rule:'warm'},
  islandBlueMussel:{names:['ムラサキイガイ','Blue mussel','ムラサキイガイ'],price:32,color:'#535e87',rule:'cold'},
  islandLimpet:{names:['カサガイ','Limpet','カサガイ'],price:26,color:'#baa285',rule:'always'},
  islandRockBarnacle:{names:['フジツボ','Rock barnacle','フジツボ'],price:29,color:'#d5c6a7',rule:'cold-day'},
  islandRazorClam:{names:['マテガイ','Razor clam','マテガイ'],price:38,color:'#c4a376',rule:'warm-day'},
  islandSandDollar:{names:['スカシカシパン','Keyhole sand dollar','スカシカシパン'],price:45,color:'#e3cba4',rule:'warm'},
  islandKelp:{names:['コンブ','Kelp','コンブ'],price:34,color:'#93713c',rule:'cold'},
  islandSeaGrapes:{names:['ウミブドウ','Sea grapes','ウミブドウ'],price:48,color:'#6d9c52',rule:'warm-day'},
  islandSeaSlug:{names:['アオウミウシ','Blue dorid nudibranch','アオウミウシ'],price:56,color:'#628db7',rule:'night'},
  islandSeaFan:{names:['ウミウチワ','Sea fan','ウミウチワ'],price:64,color:'#d27b75',rule:'warm-night'},
  islandTurbanShell:{names:['サザエ','Japanese turban shell','サザエ'],price:56,color:'#778474',rule:'always'},
  islandPaddleCrab:{names:['ヒラツメガニ','Ovalipes swimming crab','ヒラツメガニ'],price:49,color:'#c28363',rule:'warm-day'},
  islandSeaHare:{names:['タツナミガイ','Wedge sea hare','タツナミガイ'],price:52,color:'#766064',rule:'warm-night'},
  islandGiantIsopod:{names:['オオグソクムシ','Giant isopod','オオグソクムシ'],price:81,color:'#998d83',rule:'cold'},
  islandFeatherStar:{names:['ウミシダ','Feather star','ウミシダ'],price:62,color:'#bf714f',rule:'night'},
  islandSeaPen:{names:['ウミサボテン','Club sea pen','ウミサボテン'],price:55,color:'#d99483',rule:'cold-day'},
  islandCowrie:{names:['タカラガイ','Cowrie','タカラガイ'],price:58,color:'#bd8669',rule:'warm'},
  islandPeanutWorm:{names:['ホシムシ','Peanut worm','ホシムシ'],price:33,color:'#ae8571',rule:'cold-night'},
  islandSlipperLobster:{names:['ヒメセミエビ','Slipper lobster','ヒメセミエビ'],price:72,color:'#ac6862',rule:'warm-night'},
  islandSeaFirefly:{names:['ウミホタル','Sea firefly','ウミホタル'],price:41,color:'#80b6ba',rule:'night'},
  islandWakame:{names:['ワカメ','Wakame','ワカメ'],price:36,color:'#7e883e',rule:'cold-day'},
  islandEelgrass:{names:['アマモ','Eelgrass','アマモ'],price:29,color:'#739b59',rule:'day'},
  islandNautilus:{names:['オウムガイ','Chambered nautilus','オウムガイ'],price:89,color:'#d9b38a',rule:'warm-night'},
  islandBrittleStar:{names:['クモヒトデ','Brittle star','クモヒトデ'],price:53,color:'#ad7586',rule:'cold'},
} as const;
export type SeaId=keyof typeof SEA_CATALOG;
export const SEA_IDS=Object.keys(SEA_CATALOG) as SeaId[];

export const ORIGINAL_SEA_SHORE=['islandGhostCrab','islandHermitCrab','islandConch','islandBlueMussel'] as const satisfies readonly SeaId[];
export const ORIGINAL_SEA_REEF=['islandMantisShrimp','islandCuttlefish','islandMoonJelly','islandSeaAnemone'] as const satisfies readonly SeaId[];
export const ORIGINAL_SEA_IDS=[...ORIGINAL_SEA_SHORE,...ORIGINAL_SEA_REEF] as const;
export type OriginalSeaId=typeof ORIGINAL_SEA_IDS[number];
export const isOriginalSea=(id:string):id is OriginalSeaId=>ORIGINAL_SEA_IDS.some(candidate=>candidate===id);

// Two additions per existing display: no new obstacles or shared save fields.
export const SEA_WAVE8_SHORE=['islandLimpet','islandRockBarnacle'] as const;
export const SEA_WAVE8_SEABED=['islandRazorClam','islandSandDollar'] as const;
export const SEA_WAVE8_TIDAL=['islandKelp','islandSeaGrapes'] as const;
export const SEA_WAVE8_REEF=['islandSeaSlug','islandSeaFan'] as const;
export const SEA_WAVE8_IDS=[...SEA_WAVE8_SHORE,...SEA_WAVE8_SEABED,...SEA_WAVE8_TIDAL,...SEA_WAVE8_REEF] as const satisfies readonly SeaId[];
export type SeaWave8Id=(typeof SEA_WAVE8_IDS)[number];
export const isSeaWave8=(id:string):id is SeaWave8Id=>SEA_WAVE8_IDS.some(candidate=>candidate===id);

// Separate display cases preserve the original and Wave 8 exhibits byte for byte.
export const SEA_WAVE9_TIDAL=['islandTurbanShell','islandPaddleCrab','islandSeaHare'] as const;
export const SEA_WAVE9_DEEP=['islandGiantIsopod','islandFeatherStar','islandSeaPen'] as const;
export const SEA_WAVE9_IDS=[...SEA_WAVE9_TIDAL,...SEA_WAVE9_DEEP] as const satisfies readonly SeaId[];
export type SeaWave9Id=(typeof SEA_WAVE9_IDS)[number];
export const isSeaWave9=(id:string):id is SeaWave9Id=>SEA_WAVE9_IDS.some(candidate=>candidate===id);

export const SEA_WAVE10_SHORE=['islandCowrie','islandPeanutWorm','islandSlipperLobster','islandSeaFirefly'] as const;
export const SEA_WAVE10_OPEN=['islandWakame','islandEelgrass','islandNautilus','islandBrittleStar'] as const;
export const SEA_WAVE10_IDS=[...SEA_WAVE10_SHORE,...SEA_WAVE10_OPEN] as const satisfies readonly SeaId[];
export type SeaWave10Id=(typeof SEA_WAVE10_IDS)[number];
export const isSeaWave10=(id:string):id is SeaWave10Id=>SEA_WAVE10_IDS.some(candidate=>candidate===id);
