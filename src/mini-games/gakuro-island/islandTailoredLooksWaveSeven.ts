export type IslandWaveSevenCut='kimonoJacket'|'deckSlicker'|'choirSurcoat'|'apronCoat'|'visorParkCoat'|'scoutCapelet'|'shortFieldCoat'|'pleatedFestivalCoat';
export type IslandWaveSevenDecoration='toggleRing'|'sailRib'|'constellation';
const palettes={
 apricot:['#b87757','#795043','#f5ddac','#504447'],
 moss:['#6c8161','#42583e','#dfd89e','#3f5143'],
 slate:['#637889','#41546a','#dfe3e4','#3c4559'],
 ink:['#514e74','#35354f','#dcd1e6','#36374a'],
 rust:['#9e5547','#713e3e','#f5ceb0','#523d43'],
 marine:['#3f7d80','#335655','#d1e6cb','#375251'],
 bark:['#987b54','#62513b','#efd3a3','#5a4c40'],
 plum:['#8c617b','#603f57','#efcddf','#4c3b4c'],
} as const;
const look=<C extends IslandWaveSevenCut,D extends IslandWaveSevenDecoration>(names:readonly[string,string,string],cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_SEVEN={
 gardenGateHaori:look(['藤棚の輪飾り羽織','Wisteria loop haori','ふじだなの わかざりはおり'],'kimonoJacket','toggleRing','apricot',52),
 rainBellHaori:look(['雨鈴の竜骨羽織','Rain bell keel haori','あますずの りゅうこつはおり'],'kimonoJacket','sailRib','moss',53),
 lanternStreetHaori:look(['灯籠横丁の星綴じ羽織','Lantern lane star haori','とうろうよこちょうの ほしとじはおり'],'kimonoJacket','constellation','slate',54),
 pierRopeSlicker:look(['桟橋の輪飾り防水外套','Pier loop slicker','さんばしの わかざりがいとう'],'deckSlicker','toggleRing','ink',61),
 tideKeelSlicker:look(['潮番の竜骨防水外套','Tidewatch keel slicker','しおばんの りゅうこつがいとう'],'deckSlicker','sailRib','rust',62),
 dawnDockSlicker:look(['朝波の星綴じ防水外套','Dawn dock star slicker','あさなみの ほしとじがいとう'],'deckSlicker','constellation','marine',63),
 musicRoomSurcoat:look(['合唱室の輪飾りローブ','Music room loop surcoat','がっしょうしつの わかざりローブ'],'choirSurcoat','toggleRing','bark',65),
 hallKeelSurcoat:look(['大広間の竜骨ローブ','Great hall keel surcoat','おおひろまの りゅうこつローブ'],'choirSurcoat','sailRib','plum',66),
 courtyardStarSurcoat:look(['星庭の星綴じローブ','Star court stitched surcoat','ほしにわの ほしとじローブ'],'choirSurcoat','constellation','apricot',67),
 dyeVatApron:look(['染め桶の輪飾り前掛け服','Dye vat loop apron coat','そめおけの わかざりまえかけ'],'apronCoat','toggleRing','moss',51),
 bakeryKeelApron:look(['窯番の竜骨前掛け服','Oven keeper keel apron coat','かまばんの りゅうこつまえかけ'],'apronCoat','sailRib','slate',52),
 ceramicStarApron:look(['陶房の星綴じ前掛け服','Ceramic kiln star apron coat','とうぼうの ほしとじまえかけ'],'apronCoat','constellation','ink',53),
 orbitLoopParka:look(['軌道基地の輪飾りパーカ','Orbit base loop parka','きどうきちの わかざりパーカ'],'visorParkCoat','toggleRing','rust',69),
 signalKeelParka:look(['信号塔の竜骨パーカ','Signal tower keel parka','しんごうとうの りゅうこつパーカ'],'visorParkCoat','sailRib','marine',70),
 moonTransitParka:look(['月面駅の星綴じパーカ','Moon station star parka','げつめんえきの ほしとじパーカ'],'visorParkCoat','constellation','bark',71),
 fernLoopCapelet:look(['羊歯原の輪留めケープ','Fern field loop capelet','しだはらの わどめケープ'],'scoutCapelet','toggleRing','plum',55),
 abbeyKeelCapelet:look(['修道院の竜骨ケープ','Abbey keel capelet','しゅうどういんの りゅうこつケープ'],'scoutCapelet','sailRib','apricot',56),
 nightGuideCapelet:look(['星道案内の星綴じケープ','Night guide star capelet','ほしみちあんないの ケープ'],'scoutCapelet','constellation','moss',57),
 fairLoopCoat:look(['遊園地の輪飾り短丈服','Fairground loop blouson','ゆうえんちの わかざりやがいふく'],'shortFieldCoat','toggleRing','slate',54),
 stationKeelCoat:look(['駅前の竜骨短丈服','Station keel blouson','えきまえの りゅうこつやがいふく'],'shortFieldCoat','sailRib','ink',55),
 ruralStarCoat:look(['麦秋の星綴じ短丈服','Harvest star blouson','ばくしゅうの ほしとじやがいふく'],'shortFieldCoat','constellation','rust',56),
 winterLoopFestival:look(['北風祭の輪飾り祝祭服','Winter fair loop coat','きたかぜまつりの わかざりふく'],'pleatedFestivalCoat','toggleRing','marine',67),
 paradeKeelFestival:look(['行進楽隊の竜骨祝祭服','Marching band keel coat','こうしんがくたいの りゅうこつふく'],'pleatedFestivalCoat','sailRib','bark',68),
 magicStarFestival:look(['魔法祭の星綴じ祝祭服','Magic fair stitched coat','まほうまつりの ほしとじふく'],'pleatedFestivalCoat','constellation','plum',69),
} as const;
export type IslandTailoredWaveSevenId=keyof typeof ISLAND_TAILORED_WAVE_SEVEN;
export const ISLAND_TAILORED_WAVE_SEVEN_IDS=Object.keys(ISLAND_TAILORED_WAVE_SEVEN) as IslandTailoredWaveSevenId[];
export const tailoredWaveSeven=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_SEVEN,id)?ISLAND_TAILORED_WAVE_SEVEN[id as IslandTailoredWaveSevenId]:undefined;
