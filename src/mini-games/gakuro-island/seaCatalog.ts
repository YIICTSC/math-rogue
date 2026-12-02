export const SEA_CATALOG={
  manilaClam:{names:['アサリ','Manila clam','アサリ'],price:18,color:'#ceb395',rule:'always'},
  seaLettuce:{names:['アオサ','Sea lettuce','アオサ'],price:21,color:'#74ae51',rule:'always'},
  seaStar:{names:['ヒトデ','Sea star','ヒトデ'],price:33,color:'#e08373',rule:'day'},
  seaUrchin:{names:['ウニ','Sea urchin','ウニ'],price:45,color:'#a08fc7',rule:'night'},
  scallop:{names:['ホタテ','Scallop','ホタテ'],price:62,color:'#edb68c',rule:'cold'},
  abalone:{names:['アワビ','Abalone','アワビ'],price:73,color:'#8bc0b4',rule:'warm'},
  seaCucumber:{names:['ナマコ','Sea cucumber','ナマコ'],price:54,color:'#89749e',rule:'cold'},
  octopus:{names:['タコ','Octopus','タコ'],price:76,color:'#ef8d93',rule:'night'},
} as const;
export type SeaId=keyof typeof SEA_CATALOG;
export const SEA_IDS=Object.keys(SEA_CATALOG) as SeaId[];
