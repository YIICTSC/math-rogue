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
export type OriginalFishId=keyof typeof ORIGINAL_FISH;
export const ORIGINAL_FISH_IDS=Object.keys(ORIGINAL_FISH) as OriginalFishId[];
export const isOriginalFish=(id:string):id is OriginalFishId=>Object.hasOwn(ORIGINAL_FISH,id);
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
} as const;
export type FishId=keyof typeof FISH_CATALOG;
export type Water='sea'|'river';
export const FISH_IDS=Object.keys(FISH_CATALOG) as FishId[];
