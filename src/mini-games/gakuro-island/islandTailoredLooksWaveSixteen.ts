export type IslandWaveSixteenCut='harborSignalSmock'|'beachRegattaTunic'|'rockpoolRangerBib'|'astronomyClubAnorak'|'modelClubCoverall'|'badmintonClubBlazer'|'sceneShiftVest'|'followspotHalfCoat';
export type IslandWaveSixteenDecoration='semaphoreClip'|'lanyardWhistle'|'cueCardCase'|'gafferRoll';
const palettes={
 seafoam:['#629291','#3f636b','#e2ce9f','#44565c'],
 coral:['#aa6c63','#744b56','#ead1a6','#503f4d'],
 navy:['#526481','#343e5c','#d4c6a9','#414755'],
 celery:['#879663','#596648','#e7d4a0','#4d5642'],
 plum:['#89677f','#5c465e','#e6c9d9','#584b55'],
 oat:['#aa9168','#766149','#efe0b4','#594c45'],
 violet:['#767ba1','#515675','#e8d3e6','#504e63'],
 cloud:['#a4a9ab','#6f8992','#f3d6a7','#4b5762'],
} as const;
const label={
 harborSignalSmock:['港の信号係スモック','Harbor signal-keeper smock','みなとの しんごうがかり スモック'],
 beachRegattaTunic:['浜の帆走会チュニック','Beach regatta tunic','はまの はんそうかい チュニック'],
 rockpoolRangerBib:['潮だまり観察係ビブ服','Rock-pool ranger bib outfit','しおだまり かんさつがかり ビブふく'],
 astronomyClubAnorak:['天文部の観察アノラック','Astronomy-club observation anorak','てんもんぶの かんさつ アノラック'],
 modelClubCoverall:['模型部の作業つなぎ','Model-club workshop coverall','もけいぶの さぎょうつなぎ'],
 badmintonClubBlazer:['バドミントン部の遠征ブレザー','Badminton-club travel blazer','バドミントンぶの えんせい ブレザー'],
 sceneShiftVest:['大道具転換係のベスト','Scenery-shift crew vest','おおどうぐ てんかんがかりの ベスト'],
 followspotHalfCoat:['舞台照明係のハーフコート','Followspot crew half coat','ぶたい しょうめいがかりの ハーフコート'],
} as const satisfies Record<IslandWaveSixteenCut,readonly [string,string,string]>;
const accents={
 semaphoreClip:['信号旗留め','semaphore clip','しんごうきどめ'],
 lanyardWhistle:['ひも笛','lanyard whistle','ひもつきの ふえ'],
 cueCardCase:['進行札入れ','cue-card case','しんこうふだいれ'],
 gafferRoll:['布テープ巻き','cloth tape roll','ぬのテープの まき'],
} as const satisfies Record<IslandWaveSixteenDecoration,readonly [string,string,string]>;
const look=<C extends IslandWaveSixteenCut,D extends IslandWaveSixteenDecoration>(cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette],a=label[cut],b=accents[feature];
 const names=[a[0]+'・'+b[0],a[1]+' with '+b[1],a[2]+'（'+b[2]+'）'] as const;
 return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_SIXTEEN={
 harborSignalSmockSemaphoreClip:look('harborSignalSmock','semaphoreClip','seafoam',64),
 harborSignalSmockLanyardWhistle:look('harborSignalSmock','lanyardWhistle','cloud',65),
 harborSignalSmockCueCardCase:look('harborSignalSmock','cueCardCase','navy',66),
 harborSignalSmockGafferRoll:look('harborSignalSmock','gafferRoll','coral',67),
 beachRegattaTunicSemaphoreClip:look('beachRegattaTunic','semaphoreClip','cloud',63),
 beachRegattaTunicLanyardWhistle:look('beachRegattaTunic','lanyardWhistle','celery',64),
 beachRegattaTunicCueCardCase:look('beachRegattaTunic','cueCardCase','seafoam',65),
 beachRegattaTunicGafferRoll:look('beachRegattaTunic','gafferRoll','oat',66),
 rockpoolRangerBibSemaphoreClip:look('rockpoolRangerBib','semaphoreClip','oat',65),
 rockpoolRangerBibLanyardWhistle:look('rockpoolRangerBib','lanyardWhistle','navy',66),
 rockpoolRangerBibCueCardCase:look('rockpoolRangerBib','cueCardCase','plum',67),
 rockpoolRangerBibGafferRoll:look('rockpoolRangerBib','gafferRoll','seafoam',68),
 astronomyClubAnorakSemaphoreClip:look('astronomyClubAnorak','semaphoreClip','navy',66),
 astronomyClubAnorakLanyardWhistle:look('astronomyClubAnorak','lanyardWhistle','violet',67),
 astronomyClubAnorakCueCardCase:look('astronomyClubAnorak','cueCardCase','cloud',68),
 astronomyClubAnorakGafferRoll:look('astronomyClubAnorak','gafferRoll','plum',69),
 modelClubCoverallSemaphoreClip:look('modelClubCoverall','semaphoreClip','celery',64),
 modelClubCoverallLanyardWhistle:look('modelClubCoverall','lanyardWhistle','coral',65),
 modelClubCoverallCueCardCase:look('modelClubCoverall','cueCardCase','oat',66),
 modelClubCoverallGafferRoll:look('modelClubCoverall','gafferRoll','cloud',67),
 badmintonClubBlazerSemaphoreClip:look('badmintonClubBlazer','semaphoreClip','plum',65),
 badmintonClubBlazerLanyardWhistle:look('badmintonClubBlazer','lanyardWhistle','seafoam',66),
 badmintonClubBlazerCueCardCase:look('badmintonClubBlazer','cueCardCase','violet',67),
 badmintonClubBlazerGafferRoll:look('badmintonClubBlazer','gafferRoll','celery',68),
 sceneShiftVestSemaphoreClip:look('sceneShiftVest','semaphoreClip','violet',65),
 sceneShiftVestLanyardWhistle:look('sceneShiftVest','lanyardWhistle','oat',66),
 sceneShiftVestCueCardCase:look('sceneShiftVest','cueCardCase','coral',67),
 sceneShiftVestGafferRoll:look('sceneShiftVest','gafferRoll','navy',68),
 followspotHalfCoatSemaphoreClip:look('followspotHalfCoat','semaphoreClip','coral',67),
 followspotHalfCoatLanyardWhistle:look('followspotHalfCoat','lanyardWhistle','plum',68),
 followspotHalfCoatCueCardCase:look('followspotHalfCoat','cueCardCase','celery',69),
 followspotHalfCoatGafferRoll:look('followspotHalfCoat','gafferRoll','violet',70),
} as const;
export type IslandTailoredWaveSixteenId=keyof typeof ISLAND_TAILORED_WAVE_SIXTEEN;
export const ISLAND_TAILORED_WAVE_SIXTEEN_IDS=Object.keys(ISLAND_TAILORED_WAVE_SIXTEEN) as IslandTailoredWaveSixteenId[];
export const tailoredWaveSixteen=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_SIXTEEN,id)?ISLAND_TAILORED_WAVE_SIXTEEN[id as IslandTailoredWaveSixteenId]:undefined;
