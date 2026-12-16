export type IslandWaveTwentyCut="streetTailorGussetCoat"|"needleCircleWrapBib"|"patchworkFoldCardigan"|"glassStudioBeadPocketShirt"|"leadlightWindowLongVest";
export type IslandWaveTwentyDecoration="selvedgeRoll"|"petalHoopPin"|"foldingGaugeTab"|"fusedGlassFlake"|"tripleWindowPin";
const names={"streetTailorGussetCoat":["街の仕立て屋の脇まちコート","Street tailor gusset coat","まちの したてやの わきまちコート"],"needleCircleWrapBib":["刺しゅう会の巻き掛け服","Embroidery-circle wrap bib","ししゅうかいの まきかけふく"],"patchworkFoldCardigan":["手芸工房の折り返しキルトカーデ","Quilting-workshop fold cardigan","しゅげいこうぼうの おりかえし キルトカーデ"],"glassStudioBeadPocketShirt":["ガラス工房の珠ポケットシャツ","Glass-studio bead-pocket shirt","ガラスこうぼうの たまポケットシャツ"],"leadlightWindowLongVest":["色ガラス工房の窓格子ロングベスト","Stained-glass studio window-grid long vest","いろガラスこうぼうの まどこうし ロングベスト"]} as const;
const accents={"selvedgeRoll":["布端の巻き留め","selvedge-roll keeper","ぬのはしの まきどめ"],"petalHoopPin":["花刺しゅう枠留め","petal hoop pin","はなししゅう わくどめ"],"foldingGaugeTab":["折りものさし留め","folding gauge tab","おりものさしどめ"],"fusedGlassFlake":["溶けガラス片の留め具","fused-glass flake clasp","とけガラスへんの とめぐ"],"tripleWindowPin":["三つ窓の色ガラス留め","triple window-glass pin","みっつまどの いろガラスどめ"]} as const;
const palettes=[["#7698a0","#526d7b","#edca9f","#43525e"],["#ab878f","#825c73","#eac7af","#584f5d"],["#a29270","#6a6356","#ecdbbb","#57554c"],["#728b82","#4c6d65","#d5c7a4","#475956"],["#6e80a4","#4c5d81","#d6d2b9","#48546b"]] as const;
const look=<C extends IslandWaveTwentyCut,D extends IslandWaveTwentyDecoration>(cut:C,feature:D,palette:0|1|2|3|4,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette],a=names[cut],b=accents[feature];
 return {names:[a[0]+'・'+b[0],a[1]+' with '+b[1],a[2]+'（'+b[2]+'）'] as const,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_TWENTY={
 streetTailorGussetCoatSelvedgeRoll:look('streetTailorGussetCoat','selvedgeRoll',0,65),
 streetTailorGussetCoatPetalHoopPin:look('streetTailorGussetCoat','petalHoopPin',1,66),
 streetTailorGussetCoatFoldingGaugeTab:look('streetTailorGussetCoat','foldingGaugeTab',2,67),
 streetTailorGussetCoatFusedGlassFlake:look('streetTailorGussetCoat','fusedGlassFlake',3,68),
 needleCircleWrapBibSelvedgeRoll:look('needleCircleWrapBib','selvedgeRoll',1,66),
 needleCircleWrapBibPetalHoopPin:look('needleCircleWrapBib','petalHoopPin',2,67),
 needleCircleWrapBibFoldingGaugeTab:look('needleCircleWrapBib','foldingGaugeTab',3,68),
 needleCircleWrapBibFusedGlassFlake:look('needleCircleWrapBib','fusedGlassFlake',4,69),
 patchworkFoldCardiganSelvedgeRoll:look('patchworkFoldCardigan','selvedgeRoll',2,67),
 patchworkFoldCardiganPetalHoopPin:look('patchworkFoldCardigan','petalHoopPin',3,68),
 patchworkFoldCardiganFoldingGaugeTab:look('patchworkFoldCardigan','foldingGaugeTab',4,69),
 patchworkFoldCardiganFusedGlassFlake:look('patchworkFoldCardigan','fusedGlassFlake',0,70),
 glassStudioBeadPocketShirtSelvedgeRoll:look('glassStudioBeadPocketShirt','selvedgeRoll',3,68),
 glassStudioBeadPocketShirtPetalHoopPin:look('glassStudioBeadPocketShirt','petalHoopPin',4,69),
 glassStudioBeadPocketShirtFoldingGaugeTab:look('glassStudioBeadPocketShirt','foldingGaugeTab',0,70),
 glassStudioBeadPocketShirtFusedGlassFlake:look('glassStudioBeadPocketShirt','fusedGlassFlake',1,71),
 leadlightWindowLongVestTripleWindowPin:look('leadlightWindowLongVest','tripleWindowPin',4,69),
} as const;
export type IslandTailoredWaveTwentyId=keyof typeof ISLAND_TAILORED_WAVE_TWENTY;
export const ISLAND_TAILORED_WAVE_TWENTY_IDS=Object.keys(ISLAND_TAILORED_WAVE_TWENTY) as IslandTailoredWaveTwentyId[];
export const tailoredWaveTwenty=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_TWENTY,id)?ISLAND_TAILORED_WAVE_TWENTY[id as IslandTailoredWaveTwentyId]:undefined;
