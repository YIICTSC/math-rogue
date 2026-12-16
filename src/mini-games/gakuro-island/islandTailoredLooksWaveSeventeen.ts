export type IslandWaveSeventeenCut='lanternRigHanten'|'floatMarshalGilet'|'vernalSurveyKneeCoat'|'aquariumFeedingWrap'|'aquariumIntakeOvershirt';
export type IslandWaveSeventeenDecoration='ticketStampCase'|'foldingSampleCard'|'brassShutterTab'|'galleryTagHook';
const palettes={
 azuki:['#9f655f','#714952','#ebca9b','#553e45'],
 chalk:['#a9a691','#777d78','#ebd7b1','#565c5b'],
 ochre:['#a78950','#69523f','#ead19c','#594939'],
 harbor:['#547792','#3a546d','#c4dadd','#3f5261'],
 moss:['#718570','#4d6254','#decfa5','#455348'],
 mulberry:['#89667e','#60485b','#e4bece','#503f52'],
 indigo:['#666287','#48415f','#d4c6e4','#464559'],
 salt:['#658e94','#456a6b','#dbe4c5','#475d5d'],
} as const;
const labels={
 lanternRigHanten:['ちょうちん設営の半纏','Lantern-crew hanten coat','ちょうちんの じゅんびをする はんてん'],
 floatMarshalGilet:['山車の誘導係ベスト','Festival float marshal gilet','だしの あんないがかり ベスト'],
 vernalSurveyKneeCoat:['野外観察のひざ丈コート','Field observer knee coat','そとで かんさつする ひざたけ コート'],
 aquariumFeedingWrap:['水族館のえさ係の前合わせ服','Aquarium feeding-crew wrap','すいぞくかんの えさがかりの まえあわせふく'],
 aquariumIntakeOvershirt:['水族館の水路点検シャツ','Aquarium waterway inspection overshirt','すいぞくかんの みずの とおりみちを しらべる シャツ'],
} as const satisfies Record<IslandWaveSeventeenCut,readonly [string,string,string]>;
const accents={
 ticketStampCase:['押し印入れ','stamp case','はんこの いれもの'],
 foldingSampleCard:['折りたたみ観察札','folding sample card','おりたたみ かんさつふだ'],
 brassShutterTab:['真鍮のスライド留め','brass slide latch','しんちゅうの スライドどめ'],
 galleryTagHook:['展示札のかぎ留め','exhibit-tag hook','てんじふだの かぎどめ'],
} as const satisfies Record<IslandWaveSeventeenDecoration,readonly [string,string,string]>;
const look=<C extends IslandWaveSeventeenCut,D extends IslandWaveSeventeenDecoration>(cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette],a=labels[cut],b=accents[feature];
 const names=[a[0]+'・'+b[0],a[1]+' with '+b[1],a[2]+'（'+b[2]+'）'] as const;
 return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_SEVENTEEN={
 lanternRigHantenTicketStampCase:look('lanternRigHanten','ticketStampCase','azuki',63),
 lanternRigHantenFoldingSampleCard:look('lanternRigHanten','foldingSampleCard','indigo',64),
 lanternRigHantenBrassShutterTab:look('lanternRigHanten','brassShutterTab','ochre',65),
 lanternRigHantenGalleryTagHook:look('lanternRigHanten','galleryTagHook','mulberry',66),
 floatMarshalGiletTicketStampCase:look('floatMarshalGilet','ticketStampCase','chalk',64),
 floatMarshalGiletFoldingSampleCard:look('floatMarshalGilet','foldingSampleCard','harbor',65),
 floatMarshalGiletBrassShutterTab:look('floatMarshalGilet','brassShutterTab','azuki',66),
 floatMarshalGiletGalleryTagHook:look('floatMarshalGilet','galleryTagHook','indigo',67),
 vernalSurveyKneeCoatTicketStampCase:look('vernalSurveyKneeCoat','ticketStampCase','moss',66),
 vernalSurveyKneeCoatFoldingSampleCard:look('vernalSurveyKneeCoat','foldingSampleCard','salt',67),
 vernalSurveyKneeCoatBrassShutterTab:look('vernalSurveyKneeCoat','brassShutterTab','mulberry',68),
 vernalSurveyKneeCoatGalleryTagHook:look('vernalSurveyKneeCoat','galleryTagHook','chalk',69),
 aquariumFeedingWrapTicketStampCase:look('aquariumFeedingWrap','ticketStampCase','salt',62),
 aquariumFeedingWrapFoldingSampleCard:look('aquariumFeedingWrap','foldingSampleCard','chalk',63),
 aquariumFeedingWrapBrassShutterTab:look('aquariumFeedingWrap','brassShutterTab','harbor',64),
 aquariumFeedingWrapGalleryTagHook:look('aquariumFeedingWrap','galleryTagHook','moss',65),
 aquariumIntakeOvershirtTicketStampCase:look('aquariumIntakeOvershirt','ticketStampCase','harbor',64),
 aquariumIntakeOvershirtFoldingSampleCard:look('aquariumIntakeOvershirt','foldingSampleCard','ochre',65),
 aquariumIntakeOvershirtBrassShutterTab:look('aquariumIntakeOvershirt','brassShutterTab','salt',66),
 aquariumIntakeOvershirtGalleryTagHook:look('aquariumIntakeOvershirt','galleryTagHook','azuki',67),
} as const;
export type IslandTailoredWaveSeventeenId=keyof typeof ISLAND_TAILORED_WAVE_SEVENTEEN;
export const ISLAND_TAILORED_WAVE_SEVENTEEN_IDS=Object.keys(ISLAND_TAILORED_WAVE_SEVENTEEN) as IslandTailoredWaveSeventeenId[];
export const tailoredWaveSeventeen=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_SEVENTEEN,id)?ISLAND_TAILORED_WAVE_SEVENTEEN[id as IslandTailoredWaveSeventeenId]:undefined;
