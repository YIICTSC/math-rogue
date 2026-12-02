export const FISH_CATALOG={
  aji:{names:['アジ','Horse mackerel','アジ'],water:'sea',price:22,color:'#7ba8bd',rule:'always'},
  saba:{names:['サバ','Mackerel','サバ'],water:'sea',price:36,color:'#58aab3',rule:'warm'},
  suzuki:{names:['スズキ','Sea bass','スズキ'],water:'sea',price:48,color:'#6298a6',rule:'night'},
  hirame:{names:['ヒラメ','Flounder','ヒラメ'],water:'sea',price:56,color:'#b89b82',rule:'cold'},
  funa:{names:['フナ','Crucian carp','フナ'],water:'river',price:19,color:'#b29e63',rule:'always'},
  medaka:{names:['メダカ','Ricefish','メダカ'],water:'river',price:29,color:'#dfa55f',rule:'warm'},
  ayu:{names:['アユ','Sweetfish','アユ'],water:'river',price:43,color:'#79b17c',rule:'day'},
  dojo:{names:['ドジョウ','Loach','ドジョウ'],water:'river',price:57,color:'#af7d63',rule:'wet'},
} as const;
export type FishId=keyof typeof FISH_CATALOG;
export type Water='sea'|'river';
export const FISH_IDS=Object.keys(FISH_CATALOG) as FishId[];
