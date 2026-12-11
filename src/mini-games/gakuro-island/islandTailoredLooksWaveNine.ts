export type IslandWaveNineCut='workSamue'|'warmupTrack'|'reefHoodie'|'dinnerTailcoat'|'resortWrap'|'sprintVest';
export type IslandWaveNineDecoration='knotTab'|'speedChevron'|'shellFan'|'enamelPins';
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
const look=<C extends IslandWaveNineCut,D extends IslandWaveNineDecoration>(names:readonly[string,string,string],cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_NINE={
 workSamueKnotTab:look(['陶芸舎の結び留め作務衣','Pottery house woven knot samue work set','とうげいしゃの むすびどめ さむえ'],'workSamue','knotTab','moss',51),
 workSamueSpeedChevron:look(['藍染め工房の双角縫い作務衣','Indigo atelier double chevron samue work set','あいぞめこうぼうの そうかくぬい さむえ'],'workSamue','speedChevron','slate',52),
 workSamueShellFan:look(['竹細工の庭の貝扇作務衣','Bamboo craft yard shell fan samue work set','たけざいくの にわの かいおうぎ さむえ'],'workSamue','shellFan','marine',53),
 workSamueEnamelPins:look(['夕庵の七宝留め作務衣','Evening retreat enamel pins samue work set','ゆうあんの しっぽうどめ さむえ'],'workSamue','enamelPins','apricot',54),
 warmupTrackKnotTab:look(['朝の競技場の結び留めトラック上着','Dawn track woven knot track warmup','あさの きょうぎじょうの むすびどめ トラックうわぎ'],'warmupTrack','knotTab','apricot',54),
 warmupTrackSpeedChevron:look(['室内コートの双角縫いトラック上着','Indoor court double chevron track warmup','しつないコートの そうかくぬい トラックうわぎ'],'warmupTrack','speedChevron','ink',55),
 warmupTrackShellFan:look(['ナイトランの貝扇トラック上着','Night run shell fan track warmup','ナイトランの かいおうぎ トラックうわぎ'],'warmupTrack','shellFan','plum',56),
 warmupTrackEnamelPins:look(['秋の運動会の七宝留めトラック上着','Sports day enamel pins track warmup','あきの うんどうかいの しっぽうどめ トラックうわぎ'],'warmupTrack','enamelPins','bark',57),
 reefHoodieKnotTab:look(['珊瑚礁の結び留め砂浜パーカ','Coral reef woven knot reef hoodie','さんごしょうの むすびどめ すなはまパーカ'],'reefHoodie','knotTab','bark',57),
 reefHoodieSpeedChevron:look(['入り江の双角縫い砂浜パーカ','Sheltered inlet double chevron reef hoodie','いりえの そうかくぬい すなはまパーカ'],'reefHoodie','speedChevron','rust',58),
 reefHoodieShellFan:look(['浜風の貝扇砂浜パーカ','Sea breeze shell fan reef hoodie','はまかぜの かいおうぎ すなはまパーカ'],'reefHoodie','shellFan','moss',59),
 reefHoodieEnamelPins:look(['潮干狩りの七宝留め砂浜パーカ','Low tide enamel pins reef hoodie','しおひがりの しっぽうどめ すなはまパーカ'],'reefHoodie','enamelPins','slate',60),
 dinnerTailcoatKnotTab:look(['夜会の結び留め燕尾礼服','Gala night woven knot dinner tailcoat','やかいの むすびどめ えんびれいふく'],'dinnerTailcoat','knotTab','slate',60),
 dinnerTailcoatSpeedChevron:look(['祝賀式の双角縫い燕尾礼服','Award ceremony double chevron dinner tailcoat','しゅくがしきの そうかくぬい えんびれいふく'],'dinnerTailcoat','speedChevron','marine',61),
 dinnerTailcoatShellFan:look(['音楽劇の貝扇燕尾礼服','Music theatre shell fan dinner tailcoat','おんがくげきの かいおうぎ えんびれいふく'],'dinnerTailcoat','shellFan','apricot',62),
 dinnerTailcoatEnamelPins:look(['冬至晩餐の七宝留め燕尾礼服','Solstice dinner enamel pins dinner tailcoat','とうじばんさんの しっぽうどめ えんびれいふく'],'dinnerTailcoat','enamelPins','ink',63),
 resortWrapKnotTab:look(['椰子並木の結び留めリゾート巻き服','Palm avenue woven knot resort wrap','やしなみきの むすびどめ リゾートまきふく'],'resortWrap','knotTab','ink',63),
 resortWrapSpeedChevron:look(['海辺の朝食の双角縫いリゾート巻き服','Seaside breakfast double chevron resort wrap','うみべの ちょうしょくの そうかくぬい リゾートまきふく'],'resortWrap','speedChevron','plum',64),
 resortWrapShellFan:look(['夕景テラスの貝扇リゾート巻き服','Sunset terrace shell fan resort wrap','ゆうけいテラスの かいおうぎ リゾートまきふく'],'resortWrap','shellFan','bark',65),
 resortWrapEnamelPins:look(['南の散歩道の七宝留めリゾート巻き服','Southern promenade enamel pins resort wrap','みなみの さんぽみちの しっぽうどめ リゾートまきふく'],'resortWrap','enamelPins','rust',66),
 sprintVestKnotTab:look(['リレー予選の結び留め速走ベスト','Relay heats woven knot sprint vest','リレーよせんの むすびどめ そくそうベスト'],'sprintVest','knotTab','rust',66),
 sprintVestSpeedChevron:look(['山道レースの双角縫い速走ベスト','Hillside race double chevron sprint vest','やまみちレースの そうかくぬい そくそうベスト'],'sprintVest','speedChevron','moss',67),
 sprintVestShellFan:look(['街区マラソンの貝扇速走ベスト','City marathon shell fan sprint vest','がいくマラソンの かいおうぎ そくそうベスト'],'sprintVest','shellFan','slate',68),
 sprintVestEnamelPins:look(['夏の記録会の七宝留め速走ベスト','Summer track meet enamel pins sprint vest','なつの きろくかいの しっぽうどめ そくそうベスト'],'sprintVest','enamelPins','marine',69),
} as const;
export type IslandTailoredWaveNineId=keyof typeof ISLAND_TAILORED_WAVE_NINE;
export const ISLAND_TAILORED_WAVE_NINE_IDS=Object.keys(ISLAND_TAILORED_WAVE_NINE) as IslandTailoredWaveNineId[];
export const tailoredWaveNine=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_NINE,id)?ISLAND_TAILORED_WAVE_NINE[id as IslandTailoredWaveNineId]:undefined;
