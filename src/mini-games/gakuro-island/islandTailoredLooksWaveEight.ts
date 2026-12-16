export type IslandWaveEightCut='ranchDuster'|'wrapSweater'|'rescueShell'|'skaterBlazer'|'springPinafore'|'stargazerAnorak';
export type IslandWaveEightDecoration='mapFlap'|'wovenDiamond'|'claspBar'|'sprigBrooch';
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
const look=<C extends IslandWaveEightCut,D extends IslandWaveEightDecoration>(names:readonly[string,string,string],cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_EIGHT={
 ranchDusterMapFlap:look(['乾いた牧場の地図ポケット乗馬ダスター','Dry ranch map pocket ranch duster','まきばの ちずポケット じょうばダスター'],'ranchDuster','mapFlap','moss',51),
 ranchDusterWovenDiamond:look(['秋の散歩道の菱織り乗馬ダスター','Autumn trail woven diamond ranch duster','あきの さんぽみちの ひしおり じょうばダスター'],'ranchDuster','wovenDiamond','slate',52),
 ranchDusterClaspBar:look(['遠乗り峠の棒留め乗馬ダスター','Longride pass bar clasp ranch duster','とおのりとうげの ぼうどめ じょうばダスター'],'ranchDuster','claspBar','marine',53),
 ranchDusterSprigBrooch:look(['夕霧の枝飾り乗馬ダスター','Dusk mist sprig brooch ranch duster','ゆうぎりの えだかざり じょうばダスター'],'ranchDuster','sprigBrooch','apricot',54),
 wrapSweaterMapFlap:look(['朝市の地図ポケット巻きニット','Morning market map pocket wrap sweater','あさいちの ちずポケット まきニット'],'wrapSweater','mapFlap','apricot',54),
 wrapSweaterWovenDiamond:look(['春の散歩の菱織り巻きニット','Spring walk woven diamond wrap sweater','はるの さんぽの ひしおり まきニット'],'wrapSweater','wovenDiamond','ink',55),
 wrapSweaterClaspBar:look(['窓辺の雪の棒留め巻きニット','Window snow bar clasp wrap sweater','まどべの ゆきの ぼうどめ まきニット'],'wrapSweater','claspBar','plum',56),
 wrapSweaterSprigBrooch:look(['木漏れ日の枝飾り巻きニット','Dappled light sprig brooch wrap sweater','こもれびの えだかざり まきニット'],'wrapSweater','sprigBrooch','bark',57),
 rescueShellMapFlap:look(['高波救助の地図ポケット探検シェル','Surf rescue map pocket expedition shell','たかなみきゅうじょの ちずポケット たんけんシェル'],'rescueShell','mapFlap','bark',57),
 rescueShellWovenDiamond:look(['雪原救助の菱織り探検シェル','Snow rescue woven diamond expedition shell','せつげんきゅうじょの ひしおり たんけんシェル'],'rescueShell','wovenDiamond','rust',58),
 rescueShellClaspBar:look(['洞窟探検の棒留め探検シェル','Cavern trek bar clasp expedition shell','どうくつたんけんの ぼうどめ たんけんシェル'],'rescueShell','claspBar','moss',59),
 rescueShellSprigBrooch:look(['急流調査の枝飾り探検シェル','Rapids survey sprig brooch expedition shell','きゅうりゅうちょうさの えだかざり たんけんシェル'],'rescueShell','sprigBrooch','slate',60),
 skaterBlazerMapFlap:look(['街角カフェの地図ポケット街歩きブレザー','Corner cafe map pocket street blazer','まちかどカフェの ちずポケット まちあるきブレザー'],'skaterBlazer','mapFlap','slate',60),
 skaterBlazerWovenDiamond:look(['スケート広場の菱織り街歩きブレザー','Skate plaza woven diamond street blazer','スケートひろばの ひしおり まちあるきブレザー'],'skaterBlazer','wovenDiamond','marine',61),
 skaterBlazerClaspBar:look(['学園の帰り道の棒留め街歩きブレザー','Schoolbound street bar clasp street blazer','がくえんの かえりみちの ぼうどめ まちあるきブレザー'],'skaterBlazer','claspBar','apricot',62),
 skaterBlazerSprigBrooch:look(['冬の街路灯の枝飾り街歩きブレザー','Winter streetlamp sprig brooch street blazer','ふゆの がいろとうの えだかざり まちあるきブレザー'],'skaterBlazer','sprigBrooch','ink',63),
 springPinaforeMapFlap:look(['苺畑の地図ポケット春エプロンドレス','Strawberry field map pocket spring apron dress','いちごばたけの ちずポケット はるの エプロンドレス'],'springPinafore','mapFlap','ink',63),
 springPinaforeWovenDiamond:look(['園芸会の菱織り春エプロンドレス','Gardening show woven diamond spring apron dress','えんげいかいの ひしおり はるの エプロンドレス'],'springPinafore','wovenDiamond','plum',64),
 springPinaforeClaspBar:look(['菜の花の小道の棒留め春エプロンドレス','Canola lane bar clasp spring apron dress','なのはなの こみちの ぼうどめ はるの エプロンドレス'],'springPinafore','claspBar','bark',65),
 springPinaforeSprigBrooch:look(['春休みの枝飾り春エプロンドレス','Spring break sprig brooch spring apron dress','はるやすみの えだかざり はるの エプロンドレス'],'springPinafore','sprigBrooch','rust',66),
 stargazerAnorakMapFlap:look(['星見台の地図ポケット星見アノラック','Stargazing deck map pocket stargazer anorak','ほしみだいの ちずポケット ほしみアノラック'],'stargazerAnorak','mapFlap','rust',66),
 stargazerAnorakWovenDiamond:look(['雪の天文台の菱織り星見アノラック','Snow observatory woven diamond stargazer anorak','ゆきの てんもんだいの ひしおり ほしみアノラック'],'stargazerAnorak','wovenDiamond','moss',67),
 stargazerAnorakClaspBar:look(['夏の流星群の棒留め星見アノラック','Summer meteors bar clasp stargazer anorak','なつの りゅうせいぐんの ぼうどめ ほしみアノラック'],'stargazerAnorak','claspBar','slate',68),
 stargazerAnorakSprigBrooch:look(['北極光の枝飾り星見アノラック','Northern lights sprig brooch stargazer anorak','ほっきょくこうの えだかざり ほしみアノラック'],'stargazerAnorak','sprigBrooch','marine',69),
} as const;
export type IslandTailoredWaveEightId=keyof typeof ISLAND_TAILORED_WAVE_EIGHT;
export const ISLAND_TAILORED_WAVE_EIGHT_IDS=Object.keys(ISLAND_TAILORED_WAVE_EIGHT) as IslandTailoredWaveEightId[];
export const tailoredWaveEight=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_EIGHT,id)?ISLAND_TAILORED_WAVE_EIGHT[id as IslandTailoredWaveEightId]:undefined;
