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
 islandSilkMoth:{names:['ヤママユ','Japanese silk moth','ヤママユ'],habitat:'tree',rule:'autumn-night',price:62,color:'#c49a68',winged:true},
 islandAnt:{names:['クロオオアリ','Japanese carpenter ant','クロオオアリ'],habitat:'rock',rule:'warm-morning',price:23,color:'#554348',winged:false},
 islandTigerBeetle:{names:['ハンミョウ','Japanese tiger beetle','ハンミョウ'],habitat:'rock',rule:'sunny-afternoon',price:58,color:'#406d69',winged:false},
 islandSilverfish:{names:['シミ','Silverfish','シミ'],habitat:'rock',rule:'damp-night',price:34,color:'#8d9da8',winged:false},
 islandLacewing:{names:['クサカゲロウ','Green lacewing','クサカゲロウ'],habitat:'flower',rule:'mild-twilight',price:44,color:'#8dad61',winged:true},
 islandPlumeMoth:{names:['トリバガ','Plume moth','トリバガ'],habitat:'flower',rule:'summer-evening',price:49,color:'#ad7457',winged:true},
 islandWeevil:{names:['ツバキシギゾウムシ','Camellia weevil','ツバキシギゾウムシ'],habitat:'tree',rule:'autumn-morning',price:47,color:'#966a4c',winged:false},
 islandJewelBeetle:{names:['ヤマトタマムシ','Japanese jewel beetle','ヤマトタマムシ'],habitat:'tree',rule:'sunny-midday',price:79,color:'#3d9461',winged:false},
 islandWalkingStick:{names:['ナナフシモドキ','Japanese walking stick','ナナフシモドキ'],habitat:'tree',rule:'mild-evening',price:55,color:'#88795c',winged:false}
} as const;
export type InsectId=keyof typeof INSECTS;
export type InsectHabitat=(typeof INSECTS)[InsectId]['habitat'];
export const INSECT_IDS=Object.keys(INSECTS) as InsectId[];

export const INSECT_WAVE_SIX_IDS=['islandAnt','islandTigerBeetle','islandSilverfish','islandLacewing','islandPlumeMoth','islandWeevil','islandJewelBeetle','islandWalkingStick'] as const satisfies readonly InsectId[];

export const ORIGINAL_INSECT_IDS=['islandGrasshopper','islandEarwig','islandHoneybee','islandHoverfly','islandDragonfly','islandStagBeetle','islandLonghorn','islandSilkMoth',...INSECT_WAVE_SIX_IDS] as const satisfies readonly InsectId[];
export type OriginalInsectId=typeof ORIGINAL_INSECT_IDS[number];
export const isOriginalInsect=(id:string):id is OriginalInsectId=>ORIGINAL_INSECT_IDS.some(v=>v===id);
