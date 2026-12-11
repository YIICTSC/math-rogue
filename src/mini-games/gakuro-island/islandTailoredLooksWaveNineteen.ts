export type IslandWaveNineteenCut='barreWrapJacket'|'rehearsalSplitTunic'|'storytellerSideCoat'|'ribbonBearerMantlet'|'receptionPleatJacket';
export type IslandWaveNineteenDecoration='mirrorPearl'|'foldRosette'|'cadenceFan'|'ceremonyCord';
const palettes={
 almond:['#c0987a','#875d66','#f2dcb0','#614e56'],
 peacock:['#416980','#335363','#bdd7d1','#404a56'],
 damson:['#8c587f','#583f65','#edc7dc','#55384d'],
 fern:['#788758','#4d6e57','#eddaa1','#4f5545'],
 ink:['#45495f','#686486','#ddd8be','#39384e'],
 ruby:['#a35968','#753a4b','#eecbac','#4d3e55'],
 sky:['#6b8da5','#486579','#e3d4bb','#3b4c5c'],
 biscuit:['#aa7a61','#744555','#ebceab','#634754'],
} as const;
const labels={
 barreWrapJacket:['バー練習の巻き上着','Barre warmup wrap jacket','バーれんしゅうの まきうわぎ'],
 rehearsalSplitTunic:['踊り稽古の割れすそチュニック','Dance rehearsal split hem tunic','おどりげいこの われすそチュニック'],
 storytellerSideCoat:['語り芝居の片側引きコート','Storyteller side sweep coat','かたりしばいの かたがわひきコート'],
 ribbonBearerMantlet:['式典のリボン係ケープ襟服','Ceremonial ribbon bearer cape collar','しきてんの リボンがかりケープえりふく'],
 receptionPleatJacket:['式典案内の折りひだ正装','Reception pleat jacket','しきてんあんないの おりひだせいそう'],
} as const satisfies Record<IslandWaveNineteenCut,readonly [string,string,string]>;
const accents={
 mirrorPearl:['片面の鏡玉','mirror pearl','かためんの かがみだま'],
 foldRosette:['紙折りの花結び','folded rosette','かみおりの はなむすび'],
 cadenceFan:['拍子の小さな扇','cadence fan','ひょうしの ちいさな おうぎ'],
 ceremonyCord:['房の式紐','ceremony tassel cord','ふさの しきひも'],
} as const satisfies Record<IslandWaveNineteenDecoration,readonly [string,string,string]>;
const look=<C extends IslandWaveNineteenCut,D extends IslandWaveNineteenDecoration>(cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette],a=labels[cut],b=accents[feature];
 return {names:[a[0]+'・'+b[0],a[1]+' with '+b[1],a[2]+'（'+b[2]+'）'] as const,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_NINETEEN={
 barreWrapJacketMirrorPearl:look('barreWrapJacket','mirrorPearl','almond',67),
 barreWrapJacketFoldRosette:look('barreWrapJacket','foldRosette','ruby',68),
 barreWrapJacketCadenceFan:look('barreWrapJacket','cadenceFan','sky',69),
 barreWrapJacketCeremonyCord:look('barreWrapJacket','ceremonyCord','fern',70),
 rehearsalSplitTunicMirrorPearl:look('rehearsalSplitTunic','mirrorPearl','sky',65),
 rehearsalSplitTunicFoldRosette:look('rehearsalSplitTunic','foldRosette','peacock',66),
 rehearsalSplitTunicCadenceFan:look('rehearsalSplitTunic','cadenceFan','almond',67),
 rehearsalSplitTunicCeremonyCord:look('rehearsalSplitTunic','ceremonyCord','damson',68),
 storytellerSideCoatMirrorPearl:look('storytellerSideCoat','mirrorPearl','ink',69),
 storytellerSideCoatFoldRosette:look('storytellerSideCoat','foldRosette','biscuit',70),
 storytellerSideCoatCadenceFan:look('storytellerSideCoat','cadenceFan','damson',71),
 storytellerSideCoatCeremonyCord:look('storytellerSideCoat','ceremonyCord','fern',72),
 ribbonBearerMantletMirrorPearl:look('ribbonBearerMantlet','mirrorPearl','damson',70),
 ribbonBearerMantletFoldRosette:look('ribbonBearerMantlet','foldRosette','ruby',71),
 ribbonBearerMantletCadenceFan:look('ribbonBearerMantlet','cadenceFan','peacock',72),
 ribbonBearerMantletCeremonyCord:look('ribbonBearerMantlet','ceremonyCord','ink',73),
 receptionPleatJacketMirrorPearl:look('receptionPleatJacket','mirrorPearl','peacock',69),
 receptionPleatJacketFoldRosette:look('receptionPleatJacket','foldRosette','biscuit',70),
 receptionPleatJacketCadenceFan:look('receptionPleatJacket','cadenceFan','ruby',71),
 receptionPleatJacketCeremonyCord:look('receptionPleatJacket','ceremonyCord','sky',72),
} as const;
export type IslandTailoredWaveNineteenId=keyof typeof ISLAND_TAILORED_WAVE_NINETEEN;
export const ISLAND_TAILORED_WAVE_NINETEEN_IDS=Object.keys(ISLAND_TAILORED_WAVE_NINETEEN) as IslandTailoredWaveNineteenId[];
export const tailoredWaveNineteen=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_NINETEEN,id)?ISLAND_TAILORED_WAVE_NINETEEN[id as IslandTailoredWaveNineteenId]:undefined;
