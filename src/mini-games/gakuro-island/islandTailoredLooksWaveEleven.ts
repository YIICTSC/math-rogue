export type IslandWaveElevenCut='marqueeHarlequin'|'lanternMummer'|'cityPeaCape'|'marketTrench'|'springKagura'|'petalProcession'|'packetSteward'|'sailCableJersey';
export type IslandWaveElevenDecoration='stageBanner'|'ceramicButtons'|'signalPennants'|'wovenPetals';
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
const look=<C extends IslandWaveElevenCut,D extends IslandWaveElevenDecoration>(names:readonly[string,string,string],cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_ELEVEN={
 marqueeHarlequinStageBanner:look(['幕開けの旗飾り道化舞台服','Curtain call little banner harlequin stage tunic','まくあけの はたかざり どうけぶたいふく'],'marqueeHarlequin','stageBanner','moss',57),
 marqueeHarlequinCeramicButtons:look(['喜劇一座の陶の釦道化舞台服','Comedy troupe ceramic buttons harlequin stage tunic','きげきいちざの とうの ボタン どうけぶたいふく'],'marqueeHarlequin','ceramicButtons','slate',58),
 marqueeHarlequinSignalPennants:look(['回転舞台の三角標道化舞台服','Turntable stage signal pennants harlequin stage tunic','かいてんぶたいの さんかくひょう どうけぶたいふく'],'marqueeHarlequin','signalPennants','marine',59),
 marqueeHarlequinWovenPetals:look(['星降る劇場の花編み道化舞台服','Starlit theatre woven petals harlequin stage tunic','ほしふる げきじょうの はなあみ どうけぶたいふく'],'marqueeHarlequin','wovenPetals','apricot',60),
 lanternMummerStageBanner:look(['手影芝居の旗飾り灯り芝居服','Shadow play little banner lantern mummer outfit','てかげしばいの はたかざり あかりしばいふく'],'lanternMummer','stageBanner','apricot',59),
 lanternMummerCeramicButtons:look(['夜の演目の陶の釦灯り芝居服','Evening act ceramic buttons lantern mummer outfit','よるの えんもくの とうの ボタン あかりしばいふく'],'lanternMummer','ceramicButtons','ink',60),
 lanternMummerSignalPennants:look(['旅芸人の三角標灯り芝居服','Travelling players signal pennants lantern mummer outfit','たびげいにんの さんかくひょう あかりしばいふく'],'lanternMummer','signalPennants','plum',61),
 lanternMummerWovenPetals:look(['小道具部の花編み灯り芝居服','Props workshop woven petals lantern mummer outfit','こどうぐぶの はなあみ あかりしばいふく'],'lanternMummer','wovenPetals','bark',62),
 cityPeaCapeStageBanner:look(['冬の停留所の旗飾り街角肩掛けコート','Winter stop little banner town shoulder coat','ふゆの ていりゅうじょの はたかざり まちかどかたかけコート'],'cityPeaCape','stageBanner','bark',62),
 cityPeaCapeCeramicButtons:look(['商店街の陶の釦街角肩掛けコート','Shopping arcade ceramic buttons town shoulder coat','しょうてんがいの とうの ボタン まちかどかたかけコート'],'cityPeaCape','ceramicButtons','rust',63),
 cityPeaCapeSignalPennants:look(['夜回りの三角標街角肩掛けコート','Evening rounds signal pennants town shoulder coat','よまわりの さんかくひょう まちかどかたかけコート'],'cityPeaCape','signalPennants','moss',64),
 cityPeaCapeWovenPetals:look(['雪解け通りの花編み街角肩掛けコート','Thawing street woven petals town shoulder coat','ゆきどけどおりの はなあみ まちかどかたかけコート'],'cityPeaCape','wovenPetals','slate',65),
 marketTrenchStageBanner:look(['小雨の市場の旗飾り雨市トレンチ','Drizzle market little banner rain market trench','こさめの いちばの はたかざり あめいちトレンチ'],'marketTrench','stageBanner','slate',60),
 marketTrenchCeramicButtons:look(['灰色の路地の陶の釦雨市トレンチ','Grey alley ceramic buttons rain market trench','はいいろの ろじの とうの ボタン あめいちトレンチ'],'marketTrench','ceramicButtons','marine',61),
 marketTrenchSignalPennants:look(['雨の石橋の三角標雨市トレンチ','Rainy stone bridge signal pennants rain market trench','あめの いしばしの さんかくひょう あめいちトレンチ'],'marketTrench','signalPennants','apricot',62),
 marketTrenchWovenPetals:look(['朝の水たまりの花編み雨市トレンチ','Morning puddles woven petals rain market trench','あさの みずたまりの はなあみ あめいちトレンチ'],'marketTrench','wovenPetals','ink',63),
 springKaguraStageBanner:look(['花の里祭りの旗飾り春神楽服','Village blossom festival little banner spring kagura costume','はなの さとまつりの はたかざり はるかぐらふく'],'springKagura','stageBanner','ink',61),
 springKaguraCeramicButtons:look(['笛の舞の陶の釦春神楽服','Flute dance ceramic buttons spring kagura costume','ふえの まいの とうの ボタン はるかぐらふく'],'springKagura','ceramicButtons','plum',62),
 springKaguraSignalPennants:look(['春の奉納舞の三角標春神楽服','Spring offering dance signal pennants spring kagura costume','はるの ほうのうまいの さんかくひょう はるかぐらふく'],'springKagura','signalPennants','bark',63),
 springKaguraWovenPetals:look(['宵桜の花編み春神楽服','Evening blossom woven petals spring kagura costume','よいざくらの はなあみ はるかぐらふく'],'springKagura','wovenPetals','rust',64),
 petalProcessionStageBanner:look(['花車の旗飾り花行列服','Flower float little banner petal procession wear','はなぐるまの はたかざり はなぎょうれつふく'],'petalProcession','stageBanner','rust',57),
 petalProcessionCeramicButtons:look(['春市の花屋の陶の釦花行列服','Spring florist ceramic buttons petal procession wear','はるいちの はなやの とうの ボタン はなぎょうれつふく'],'petalProcession','ceramicButtons','moss',58),
 petalProcessionSignalPennants:look(['野原の行列の三角標花行列服','Meadow procession signal pennants petal procession wear','のはらの ぎょうれつの さんかくひょう はなぎょうれつふく'],'petalProcession','signalPennants','slate',59),
 petalProcessionWovenPetals:look(['チューリップ回廊の花編み花行列服','Tulip gallery woven petals petal procession wear','チューリップかいろうの はなあみ はなぎょうれつふく'],'petalProcession','wovenPetals','marine',60),
 packetStewardStageBanner:look(['連絡船の旗飾り船旅案内服','Packet ferry little banner packet steward uniform','れんらくせんの はたかざり ふなたびあんないふく'],'packetSteward','stageBanner','marine',63),
 packetStewardCeramicButtons:look(['船内食堂の陶の釦船旅案内服','Ship dining room ceramic buttons packet steward uniform','せんないしょくどうの とうの ボタン ふなたびあんないふく'],'packetSteward','ceramicButtons','apricot',64),
 packetStewardSignalPennants:look(['手旗教室の三角標船旅案内服','Semaphore school signal pennants packet steward uniform','てばたきょうしつの さんかくひょう ふなたびあんないふく'],'packetSteward','signalPennants','ink',65),
 packetStewardWovenPetals:look(['夜明けの出航の花編み船旅案内服','Dawn departure woven petals packet steward uniform','よあけの しゅっこうの はなあみ ふなたびあんないふく'],'packetSteward','wovenPetals','plum',66),
 sailCableJerseyStageBanner:look(['朝の船室の旗飾り航海縄編み服','Morning cabin little banner sailing cable jersey','あさの せんしつの はたかざり こうかいなわあみふく'],'sailCableJersey','stageBanner','plum',56),
 sailCableJerseyCeramicButtons:look(['暖炉付き船室の陶の釦航海縄編み服','Heated cabin ceramic buttons sailing cable jersey','だんろつきせんしつの とうの ボタン こうかいなわあみふく'],'sailCableJersey','ceramicButtons','bark',57),
 sailCableJerseySignalPennants:look(['島めぐりの三角標航海縄編み服','Island circuit signal pennants sailing cable jersey','しまめぐりの さんかくひょう こうかいなわあみふく'],'sailCableJersey','signalPennants','rust',58),
 sailCableJerseyWovenPetals:look(['海峡の星の花編み航海縄編み服','Strait stars woven petals sailing cable jersey','かいきょうの ほしの はなあみ こうかいなわあみふく'],'sailCableJersey','wovenPetals','moss',59),
} as const;
export type IslandTailoredWaveElevenId=keyof typeof ISLAND_TAILORED_WAVE_ELEVEN;
export const ISLAND_TAILORED_WAVE_ELEVEN_IDS=Object.keys(ISLAND_TAILORED_WAVE_ELEVEN) as IslandTailoredWaveElevenId[];
export const tailoredWaveEleven=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_ELEVEN,id)?ISLAND_TAILORED_WAVE_ELEVEN[id as IslandTailoredWaveElevenId]:undefined;
