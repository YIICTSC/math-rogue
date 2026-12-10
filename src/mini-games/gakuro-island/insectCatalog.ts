export const INSECTS={
 pillbug:{names:['ダンゴムシ','Pill bug','ダンゴムシ'],habitat:'rock',rule:'all',price:12,color:'#607581',winged:false},
 cricket:{names:['コオロギ','Cricket','コオロギ'],habitat:'rock',rule:'autumn-night',price:32,color:'#807459',winged:false},
 ladybird:{names:['テントウムシ','Ladybird','テントウムシ'],habitat:'flower',rule:'mild',price:20,color:'#dd6655',winged:false},
 butterfly:{names:['モンシロチョウ','Cabbage white','モンシロチョウ'],habitat:'flower',rule:'mild-day',price:28,color:'#fff1a6',winged:true},
 swallowtail:{names:['アゲハチョウ','Swallowtail','アゲハチョウ'],habitat:'flower',rule:'summer-day',price:45,color:'#edac55',winged:true},
 beetle:{names:['カブトムシ','Rhinoceros beetle','カブトムシ'],habitat:'tree',rule:'summer-night',price:68,color:'#7d4d60',winged:false},
 cicada:{names:['アブラゼミ','Large brown cicada','アブラゼミ'],habitat:'tree',rule:'summer-day',price:31,color:'#c58654',winged:true},
 mantis:{names:['カマキリ','Mantis','カマキリ'],habitat:'tree',rule:'autumn',price:36,color:'#9fc15c',winged:false},
 islandGrasshopper:{names:['ショウリョウバッタ','Oriental long-headed grasshopper','ショウリョウバッタ'],habitat:'rock',rule:'late-day',price:28,color:'#a4b669',winged:false},
 islandEarwig:{names:['ハサミムシ','Earwig','ハサミムシ'],habitat:'rock',rule:'mild-night',price:24,color:'#945139',winged:false},
 islandHoneybee:{names:['ミツバチ','Honey bee','ミツバチ'],habitat:'flower',rule:'mild-day',price:35,color:'#e9b450',winged:true},
 islandHoverfly:{names:['ハナアブ','Hoverfly','ハナアブ'],habitat:'flower',rule:'spring-day',price:39,color:'#e29b49',winged:true},
 islandDragonfly:{names:['アキアカネ','Autumn darter','アキアカネ'],habitat:'flower',rule:'late-day',price:52,color:'#ce694e',winged:true},
 islandStagBeetle:{names:['クワガタムシ','Stag beetle','クワガタムシ'],habitat:'tree',rule:'summer-night',price:74,color:'#664a49',winged:false},
 islandLonghorn:{names:['ゴマダラカミキリ','Longhorn beetle','ゴマダラカミキリ'],habitat:'tree',rule:'summer-day',price:57,color:'#4a556c',winged:false},
 islandSilkMoth:{names:['ヤママユ','Japanese silk moth','ヤママユ'],habitat:'tree',rule:'autumn-night',price:62,color:'#c49a68',winged:true}
} as const;
export type InsectId=keyof typeof INSECTS;
export type InsectHabitat=(typeof INSECTS)[InsectId]['habitat'];
export const INSECT_IDS=Object.keys(INSECTS) as InsectId[];

export const ORIGINAL_INSECT_IDS=['islandGrasshopper','islandEarwig','islandHoneybee','islandHoverfly','islandDragonfly','islandStagBeetle','islandLonghorn','islandSilkMoth'] as const satisfies readonly InsectId[];
export type OriginalInsectId=typeof ORIGINAL_INSECT_IDS[number];
export const isOriginalInsect=(id:string):id is OriginalInsectId=>ORIGINAL_INSECT_IDS.some(v=>v===id);
