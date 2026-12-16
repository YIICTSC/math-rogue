import type {ResidentLifeContext} from './residentLifeContext';

type Text=readonly [ja:string,en:string,kana:string];
type Definition={
 kind:'request'|'event';item:'flower'|'wood'|'stone'|'shell';quantity:1|2|3;coins:number;
 when:Partial<Pick<ResidentLifeContext,'season'|'weather'|'time'|'mood'>>;
 title:Text;description:Text;reading?:string;
};
/** Preparation, comparison and delivery tasks using legal ordinary pickups, not locked facilities. */
export const RESIDENT_DAILY_ERRANDS={
 dewPetalBookmark:{kind:'request',item:'flower',quantity:2,coins:31,when:{season:'spring',time:'morning'},
  title:['春の花でしおり作り','Spring petal bookmarks','はるの はなで しおりづくり'],
  description:['しおりにするよ。大きさを比べるため、花を二つ持ってきてね。','For my bookmarks, bring two flowers so I can compare their sizes.','しおりに するよ。おおきさを くらべる ため、はなを ふたつ もってきてね。']},
 beachShadePress:{kind:'request',item:'wood',quantity:3,coins:43,when:{season:'summer',time:'afternoon'},
  title:['日よけ板の材料','Materials for a shade screen','ひよけいたの ざいりょう'],
  description:['浜辺で日陰を作る板を組みたいんだ。木材を三つ分けてもらえる？','I’d like to make a shade screen at the beach. Could you spare three pieces of wood?','はまべで ひかげを つくる いたを くみたいんだ。もくざいを みっつ わけて もらえる？']},
 twilightShellScale:{kind:'event',item:'shell',quantity:3,coins:44,when:{season:'summer',time:'evening'},
  title:['夕浜の貝がら比べ','Dusk shell comparison','ゆうはまの かいがらくらべ'],
  description:['軽い順に並べてみたいな。貝がらを三つ持ってきてくれる？','I’d like to try ordering shells by weight. Could you bring three?','かるい じゅんに ならべて みたいな。かいがらを みっつ もってきて くれる？']},
 autumnPaintWeights:{kind:'request',item:'stone',quantity:2,coins:34,when:{season:'autumn',weather:'clear'},
  title:['秋の外絵の重し','Weights for an autumn sketch','あきの そとえの おもし'],
  description:['外で絵を描くと紙が飛んじゃう。両端の重しに石を二つお願い！','The sketch paper blows away outdoors. Could you bring two stones for the ends?','そとで えを かくと かみが とんじゃう。りょうはしの おもしに いしを ふたつ おねがい！']},
 winterCandleStand:{kind:'event',item:'wood',quantity:2,coins:37,when:{season:'winter',time:'night'},
  title:['冬の手元灯の台座','A stand for a winter reading light','ふゆの てもとあかりの だいざ'],
  description:['夜に使う灯りの台を作りたいな。木材を二つ持ってきてね。','I’d like to make a stand for my nighttime light. Please bring two pieces of wood.','よるに つかう あかりの だいを つくりたいな。もくざいを ふたつ もってきてね。']},
 snowFlowerLabel:{kind:'request',item:'wood',quantity:1,coins:27,when:{weather:'snow',mood:'curious'},
  title:['雪の下の鉢の名札','A label for a snow-covered pot','ゆきの したの はちの なふだ'],
  description:['雪で見えなくなった鉢に名札を付けたいな。木材を一つもらえる？','Can I have a piece of wood to label a pot hidden by snow?','ゆきで みえなくなった はちに なふだを つけたいな。もくざいを ひとつ もらえる？']},
 rainDropBowl:{kind:'request',item:'shell',quantity:2,coins:34,when:{weather:'rain',time:'morning'},
  title:['雨粒の小さな受け皿','Little rain-catching bowls','あまつぶの ちいさな うけざら'],
  description:['雨粒を受ける形を比べたいんだ。貝がらを二つ分けてくれる？','Could you bring two shells so I can compare how their shapes catch raindrops?','あまつぶを うける かたちを くらべたいんだ。かいがらを ふたつ わけてくれる？']},
 overcastColorCloth:{kind:'event',item:'flower',quantity:3,coins:43,when:{weather:'cloudy',time:'afternoon'},
  title:['くもり空の色見本','Color samples under clouds','くもりぞらの いろみほん'],
  description:['やわらかい光の下で色を並べたいな。花を三つ持ってきてね。','I’d like to arrange colors in soft light. Please bring three flowers.','やわらかい ひかりの したで いろを ならべたいな。はなを みっつ もってきてね。']},
 brightFirstMarker:{kind:'request',item:'shell',quantity:1,coins:26,when:{mood:'bright',time:'afternoon'},
  title:['浜辺のかけっこ札','A beach race marker','はまべの かけっこふだ'],
  description:['かけっこの折り返しに目印を置きたいな。貝がらを一つくれる？','Could you bring one shell to mark the turning point of our race?','かけっこの おりかえしに めじるしを おきたいな。かいがらを ひとつ くれる？']},
 curiousEchoSet:{kind:'event',item:'shell',quantity:2,coins:36,when:{mood:'curious',time:'evening'},
  title:['耳もとの貝の響き比べ','Comparing the sound inside shells','みみもとの かいの ひびきくらべ'],
  description:['形の違う響きを比べたいな。貝がらを二つ持ってきてね。','I’d like to compare the sound of different shapes. Please bring two shells.','かたちの ちがう ひびきを くらべたいな。かいがらを ふたつ もってきてね。']},
 quietPebbleSign:{kind:'request',item:'stone',quantity:1,coins:25,when:{mood:'quiet',time:'evening'},
  title:['静かな小道の道しるべ','A marker for the quiet path','しずかな こみちの みちしるべ'],
  description:['静かな小道への分かれ道に石を置きたいな。一つ届けてもらえる？','I’d like a stone at the turn for the quiet path. Could you bring one?','しずかな こみちへの わかれみちに いしを おきたいな。ひとつ とどけて もらえる？'],
  reading:'しずかな こみちえの わかれみちに いしお おきたいな。ひとつ とどけて もらえる？'},
 tiredTableLeg:{kind:'request',item:'wood',quantity:2,coins:31,when:{mood:'tired',time:'morning'},
  title:['朝休みの机の手直し','A repair for the morning table','あさやすみの つくえの てなおし'],
  description:['休憩の机がかたむいているんだ。脚を直す木材を二つお願い。','Our break table is leaning. Could you bring two pieces of wood for its legs?','きゅうけいの つくえが かたむいているんだ。あしを なおす もくざいを ふたつ おねがい。']},
} as const satisfies Record<string,Definition>;
export type DailyErrandId=keyof typeof RESIDENT_DAILY_ERRANDS;
export function getResidentDailyErrand(id:string):Definition|undefined{
 return Object.hasOwn(RESIDENT_DAILY_ERRANDS,id)?RESIDENT_DAILY_ERRANDS[id as DailyErrandId]:undefined;
}
