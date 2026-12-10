export type IslandWaveEighteenCut='relayClubTabard'|'courtRallyTop'|'tidelineScoutVest'|'beachPicnicShirt'|'snowShovelParka';
export type IslandWaveEighteenDecoration='splitBuckle'|'beachTag'|'practiceStrap'|'snowPocketPin';
const palettes={
 moss:['#789075','#56704e','#e2e6c0','#4e5d51'],
 slate:['#708aa7','#4a627e','#dceafa','#49576a'],
 marine:['#468995','#346773','#c4ebea','#415e69'],
 apricot:['#bd866c','#7d5147','#fbe1b0','#58504f'],
 ink:['#655d82','#483d61','#e2d8ef','#474150'],
 plum:['#9b718a','#6a4862','#f3d7e5','#594657'],
 bark:['#9c805c','#6a543a','#f1dcb5','#5d4d3f'],
 rust:['#aa6251','#764843','#f4cfb4','#584746'],
} as const;
const look=<C extends IslandWaveEighteenCut,D extends IslandWaveEighteenDecoration>(names:readonly [string,string,string],cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];
 return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_EIGHTEEN={
 relayClubTabardSplitBuckle:look(['朝の合同練習の二股留め陸上部たすきベスト','Morning practice split buckle relay club tabard','あさの ごうどうれんしゅうの ふたまたどめ りくじょうぶたすきベスト'],'relayClubTabard','splitBuckle','moss',56),
 relayClubTabardBeachTag:look(['夕方の競技場の浜の札陸上部たすきベスト','Dusk athletics field beach tag relay club tabard','ゆうがたの きょうぎじょうの はまの ふだ りくじょうぶたすきベスト'],'relayClubTabard','beachTag','slate',57),
 relayClubTabardPracticeStrap:look(['校庭リレーの練習帯陸上部たすきベスト','Schoolyard relay practice strap relay club tabard','こうていリレーの れんしゅうおび りくじょうぶたすきベスト'],'relayClubTabard','practiceStrap','marine',58),
 relayClubTabardSnowPocketPin:look(['秋の記録会の雪章陸上部たすきベスト','Autumn meet snow pocket pin relay club tabard','あきの きろくかいの ゆきしょう りくじょうぶたすきベスト'],'relayClubTabard','snowPocketPin','apricot',59),
 courtRallyTopSplitBuckle:look(['体育館の早朝の二股留め球技部ラリー上着','Early sports hall split buckle court rally warmup','たいいくかんの そうちょうの ふたまたどめ きゅうぎぶラリーうわぎ'],'courtRallyTop','splitBuckle','apricot',57),
 courtRallyTopBeachTag:look(['ネット前の自主練の浜の札球技部ラリー上着','Net drills beach tag court rally warmup','ネットまえの じしゅれんの はまの ふだ きゅうぎぶラリーうわぎ'],'courtRallyTop','beachTag','ink',58),
 courtRallyTopPracticeStrap:look(['夕立後のコートの練習帯球技部ラリー上着','Court after showers practice strap court rally warmup','ゆうだちごの コートの れんしゅうおび きゅうぎぶラリーうわぎ'],'courtRallyTop','practiceStrap','plum',59),
 courtRallyTopSnowPocketPin:look(['冬の部室の雪章球技部ラリー上着','Winter clubroom snow pocket pin court rally warmup','ふゆの ぶしつの ゆきしょう きゅうぎぶラリーうわぎ'],'courtRallyTop','snowPocketPin','bark',60),
 tidelineScoutVestSplitBuckle:look(['波打ち際の点呼の二股留め浜の遠足リュックベスト','Waterline roll call split buckle tideline excursion vest','なみうちぎわの てんこの ふたまたどめ はまのえんそくリュックベスト'],'tidelineScoutVest','splitBuckle','bark',58),
 tidelineScoutVestBeachTag:look(['浜辺集合の浜の札浜の遠足リュックベスト','Beach meetup beach tag tideline excursion vest','はまべしゅうごうの はまの ふだ はまのえんそくリュックベスト'],'tidelineScoutVest','beachTag','rust',59),
 tidelineScoutVestPracticeStrap:look(['磯観察の練習帯浜の遠足リュックベスト','Rockpool survey practice strap tideline excursion vest','いそかんさつの れんしゅうおび はまのえんそくリュックベスト'],'tidelineScoutVest','practiceStrap','moss',60),
 tidelineScoutVestSnowPocketPin:look(['午後の砂浜の雪章浜の遠足リュックベスト','Afternoon sands snow pocket pin tideline excursion vest','ごごの すなはまの ゆきしょう はまのえんそくリュックベスト'],'tidelineScoutVest','snowPocketPin','slate',61),
 beachPicnicShirtSplitBuckle:look(['浜弁当の二股留め浜の遠足ピクニック服','Beach lunch split buckle beach picnic overshirt','はまべんとうの ふたまたどめ はまのえんそくピクニックふく'],'beachPicnicShirt','splitBuckle','slate',54),
 beachPicnicShirtBeachTag:look(['水筒休憩の浜の札浜の遠足ピクニック服','Water bottle break beach tag beach picnic overshirt','すいとうきゅうけいの はまの ふだ はまのえんそくピクニックふく'],'beachPicnicShirt','beachTag','marine',55),
 beachPicnicShirtPracticeStrap:look(['貝殻ながめの練習帯浜の遠足ピクニック服','Shell watching practice strap beach picnic overshirt','かいがらながめの れんしゅうおび はまのえんそくピクニックふく'],'beachPicnicShirt','practiceStrap','apricot',56),
 beachPicnicShirtSnowPocketPin:look(['遠足の帰り道の雪章浜の遠足ピクニック服','Excursion homeward snow pocket pin beach picnic overshirt','えんそくの かえりみちの ゆきしょう はまのえんそくピクニックふく'],'beachPicnicShirt','snowPocketPin','ink',57),
 snowShovelParkaSplitBuckle:look(['雪かき当番の二股留め雪かき厚手パーカ','Shoveling duty split buckle snow clearing work parka','ゆきかきとうばんの ふたまたどめ ゆきかきあつでパーカ'],'snowShovelParka','splitBuckle','ink',66),
 snowShovelParkaBeachTag:look(['雪の日の玄関の浜の札雪かき厚手パーカ','Snowy doorstep beach tag snow clearing work parka','ゆきのひの げんかんの はまの ふだ ゆきかきあつでパーカ'],'snowShovelParka','beachTag','plum',67),
 snowShovelParkaPracticeStrap:look(['朝の通学路の練習帯雪かき厚手パーカ','Morning school path practice strap snow clearing work parka','あさの つうがくろの れんしゅうおび ゆきかきあつでパーカ'],'snowShovelParka','practiceStrap','bark',68),
 snowShovelParkaSnowPocketPin:look(['門前の雪置き場の雪章雪かき厚手パーカ','Gate snowbank snow pocket pin snow clearing work parka','もんぜんの ゆきおきばの ゆきしょう ゆきかきあつでパーカ'],'snowShovelParka','snowPocketPin','rust',69),
} as const;
export type IslandTailoredWaveEighteenId=keyof typeof ISLAND_TAILORED_WAVE_EIGHTEEN;
export const ISLAND_TAILORED_WAVE_EIGHTEEN_IDS=Object.keys(ISLAND_TAILORED_WAVE_EIGHTEEN) as IslandTailoredWaveEighteenId[];
export const tailoredWaveEighteen=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_EIGHTEEN,id)?ISLAND_TAILORED_WAVE_EIGHTEEN[id as IslandTailoredWaveEighteenId]:undefined;
