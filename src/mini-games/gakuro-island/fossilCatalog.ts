export const UNASSESSED_FOSSIL='fossil-unassessed-lump';
export const FOSSIL_CATALOG={
  'fossil-ammonite':{names:['アンモナイト','Ammonite','アンモナイト'],price:75,color:'#d59c66'},
  'fossil-trilobite':{names:['三葉虫','Trilobite','さんようちゅう'],price:80,color:'#8a9079'},
  'fossil-shark-tooth':{names:['古代ザメの歯','Ancient shark tooth','こだいザメの は'],price:92,color:'#e3cfa7'},
  'fossil-fern-imprint':{names:['シダの葉の化石','Fern imprint','シダの はの かせき'],price:68,color:'#9ea57a'},
  'fossil-vertebra':{names:['古代生物の背骨','Ancient vertebra','こだいせいぶつの せぼね'],price:110,color:'#baa084'},
} as const;
export type FossilId=keyof typeof FOSSIL_CATALOG;
export const FOSSIL_IDS=Object.keys(FOSSIL_CATALOG) as FossilId[];
