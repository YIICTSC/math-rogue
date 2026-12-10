export const UNASSESSED_FOSSIL='fossil-unassessed-lump';
export const FOSSIL_CATALOG={
  'fossil-ammonite':{names:['アンモナイト','Ammonite','アンモナイト'],price:75,color:'#d59c66'},
  'fossil-trilobite':{names:['三葉虫','Trilobite','さんようちゅう'],price:80,color:'#8a9079'},
  'fossil-shark-tooth':{names:['古代ザメの歯','Ancient shark tooth','こだいザメの は'],price:92,color:'#e3cfa7'},
  'fossil-fern-imprint':{names:['シダの葉の化石','Fern imprint','シダの はの かせき'],price:68,color:'#9ea57a'},
  'fossil-vertebra':{names:['古代生物の背骨','Ancient vertebra','こだいせいぶつの せぼね'],price:110,color:'#baa084'},
  'fossil-belemnite':{names:['ベレムナイトの化石','Belemnite guard','ベレムナイトの かせき'],price:82,color:'#ae805b'},
  'fossil-crinoid':{names:['ウミユリの茎の化石','Crinoid stem fossil','ウミユリの くきの かせき'],price:85,color:'#bc9e7e'},
  'fossil-coral':{names:['サンゴの群体化石','Colonial coral fossil','サンゴの あつまりの かせき'],price:91,color:'#cb9474'},
  'fossil-mammoth-molar':{names:['マンモスの奥歯','Mammoth molar','マンモスの おくば'],price:126,color:'#c4a791'},
  'fossil-dinosaur-track':{names:['恐竜の足跡の化石','Dinosaur track fossil','きょうりゅうの あしあとの かせき'],price:116,color:'#b08f6f'},
  'fossil-bivalve':{names:['二枚貝の化石','Bivalve fossil','にまいがいの かせき'],price:79,color:'#c49370'},
  'fossil-fish-imprint':{names:['魚の骨格化石','Fossil fish skeleton','さかなの ほねの かせき'],price:103,color:'#9fa49c'},
  'fossil-ginkgo':{names:['イチョウの葉の化石','Ginkgo leaf imprint','イチョウの はの かせき'],price:88,color:'#b5a76b'},
} as const;
export type FossilId=keyof typeof FOSSIL_CATALOG;
export const FOSSIL_IDS=Object.keys(FOSSIL_CATALOG) as FossilId[];
