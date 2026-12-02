export const INSECTS={
 pillbug:{names:['ダンゴムシ','Pill bug','ダンゴムシ'],habitat:'rock',rule:'all',price:12,color:'#607581',winged:false},
 cricket:{names:['コオロギ','Cricket','コオロギ'],habitat:'rock',rule:'autumn-night',price:32,color:'#807459',winged:false},
 ladybird:{names:['テントウムシ','Ladybird','テントウムシ'],habitat:'flower',rule:'mild',price:20,color:'#dd6655',winged:false},
 butterfly:{names:['モンシロチョウ','Cabbage white','モンシロチョウ'],habitat:'flower',rule:'mild-day',price:28,color:'#fff1a6',winged:true},
 swallowtail:{names:['アゲハチョウ','Swallowtail','アゲハチョウ'],habitat:'flower',rule:'summer-day',price:45,color:'#edac55',winged:true},
 beetle:{names:['カブトムシ','Rhinoceros beetle','カブトムシ'],habitat:'tree',rule:'summer-night',price:68,color:'#7d4d60',winged:false},
 cicada:{names:['アブラゼミ','Large brown cicada','アブラゼミ'],habitat:'tree',rule:'summer-day',price:31,color:'#c58654',winged:true},
 mantis:{names:['カマキリ','Mantis','カマキリ'],habitat:'tree',rule:'autumn',price:36,color:'#9fc15c',winged:false}
} as const;
export type InsectId=keyof typeof INSECTS;
export type InsectHabitat=(typeof INSECTS)[InsectId]['habitat'];
export const INSECT_IDS=Object.keys(INSECTS) as InsectId[];
