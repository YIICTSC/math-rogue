import type {ResidentLifeContext} from './residentLifeContext';

type Copy=readonly [ja:string,en:string,kana:string];
type ActivityItem='flower'|'wood'|'stone'|'shell';
interface Activity {
  kind:'request'|'event'; item:ActivityItem; quantity:1|2|3; coins:number;
  title:Copy; description:Copy;
  when:Partial<Pick<ResidentLifeContext,'season'|'weather'|'time'|'mood'>>;
}

// All activities use ordinary island pickups and the in-person handover; none
// assumes a facility has been unlocked or another resident has moved in.
const ACTIVITIES={
  blossomWelcome:{kind:'event',item:'flower',quantity:2,coins:36,when:{season:'spring',time:'morning'},
    title:['春の花かざり会','Spring flower gathering','はるの はなかざりかい'],
    description:['春のお祝いに、花を持ち寄って入口を飾ろう。','Bring flowers to decorate the entrance for spring.','はるの おいわいに、はなを もちよって いりぐちを かざろう。']},
  fireflyLanterns:{kind:'event',item:'wood',quantity:2,coins:34,when:{season:'summer',time:'evening',weather:'clear'},
    title:['夏のホタル散歩の支度','Firefly walk preparations','なつの ホタルさんぽの したく'],
    description:['夏の散歩に持っていく手提げ灯を作りたいな。木材を分けてくれる？','Let’s get lanterns ready for our summer walk. Can you spare some wood?','なつの さんぽに もっていく あかりを つくるよ。きざいを わけてくれる？']},
  autumnExhibit:{kind:'event',item:'stone',quantity:3,coins:38,when:{season:'autumn',time:'afternoon'},
    title:['秋の小石展の準備','Autumn pebble exhibit preparations','あきの こいしてんの じゅんび'],
    description:['秋の小石展に並べる石を集めているんだ。','I’m collecting stones for the autumn pebble exhibit.','あきの こいしてんに ならべる いしを あつめているよ。']},
  winterMobile:{kind:'event',item:'shell',quantity:2,coins:38,when:{season:'winter',time:'evening'},
    title:['冬の貝がら飾り会','Winter shell decorating','ふゆの かいがらかざりかい'],
    description:['冬の窓辺に、貝がらをつないだ飾りを下げたいな。','Help me make a string of shells for the winter window.','ふゆの まどべに、かいがらを つないだ かざりを さげたいな。']},
  rainyCraft:{kind:'event',item:'wood',quantity:2,coins:33,when:{weather:'rain'},
    title:['雨の日の木工会','Rainy-day woodcraft','あめの ひの もっこうかい'],
    description:['雨が止むまで木工をしよう。材料を集めているんだ。','Let’s do woodcraft until the rain passes. I’m gathering supplies.','あめが やむまで もっこうを しよう。ざいりょうを あつめているよ。']},
  snowMarker:{kind:'request',item:'wood',quantity:1,coins:24,when:{weather:'snow'},
    title:['雪道の目じるし','Snowy trail marker','ゆきみちの めじるし'],
    description:['積もった雪でも小道がわかるように、目じるしを作ろう。','Let’s make a trail marker so the path is visible in the snow.','ゆきが つもっても こみちが わかるように、めじるしを つくろう。']},
  morningBeach:{kind:'event',item:'shell',quantity:2,coins:35,when:{time:'morning',mood:'bright'},
    title:['朝の浜辺ひろい','Morning beach collection','あさの はまべひろい'],
    description:['朝の浜辺で流れ着いた貝がらを集めよう。模様を見比べたいな。','Collect washed-up shells on the beach. I want to compare their patterns.','あさの はまべで かいがらを ひろおう。もようを みくらべたいな。']},
  middayDelivery:{kind:'request',item:'flower',quantity:1,coins:25,when:{time:'afternoon',mood:'bright'},
    title:['お昼の花のお届け','Lunchtime flower delivery','おひるの はなのおとどけ'],
    description:['お昼の机に花を飾りたいな。一本届けてもらえる？','A flower would brighten the lunch table. Could you bring me one?','おひるの つくえに はなを かざりたいな。いっぽん とどけてくれる？']},
  cloudPebbles:{kind:'request',item:'stone',quantity:2,coins:30,when:{weather:'cloudy',mood:'curious'},
    title:['小石の模様くらべ','Comparing pebble patterns','こいしの もようくらべ'],
    description:['曇りの日は小石の模様がよく見えるよ。二つ見比べたいな。','Pebble patterns are easy to see under clouds. Bring me two to compare.','くもりの ひは こいしの もようが よく みえるよ。ふたつ くらべよう。']},
  quietShell:{kind:'request',item:'shell',quantity:1,coins:28,when:{mood:'quiet'},
    title:['静かな貝がら探し','A quiet shell search','しずかな かいがらさがし'],
    description:['今日はゆっくりしたい気分。浜辺の貝がらを一つ持ってきてくれる？','I’m taking it slow today. Could you bring me a shell from the shore?','きょうは ゆっくりしたいな。はまべの かいがらを ひとつ もってきて くれる？']},
  tiredWood:{kind:'request',item:'wood',quantity:1,coins:22,when:{mood:'tired'},
    title:['休憩ベンチの手直し','A bench repair','きゅうけい ベンチの てなおし'],
    description:['ひと休みできるベンチを直したいな。木材があと一つ必要なんだ。','I want to fix our resting bench. I need just one more piece of wood.','ひとやすみする ベンチを なおしたいな。きざいが あと ひとつ いるよ。']},
  moonlightStones:{kind:'event',item:'stone',quantity:2,coins:31,when:{time:'night',mood:'curious'},
    title:['月夜の小石観察会','Moonlit stone observation','つきよの こいし かんさつかい'],
    description:['今夜は月明かりで小石の色を見比べよう。石を二つ持ってきてね。','Let’s compare the colors of two stones in the moonlight tonight.','こんやは つきあかりで こいしの いろを くらべよう。いしを ふたつ もってきてね。']},
} as const satisfies Record<string,Activity>;

export type ResidentActivityId=keyof typeof ACTIVITIES;
export interface ResidentErrandRecord {day:number;completed:boolean;activity?:ResidentActivityId}
export function parseResidentErrandRecord(day:number,entry:{completed:boolean;activity?:unknown}):ResidentErrandRecord {
  const activity=entry.activity;
  return {day,completed:entry.completed,...(typeof activity==='string'&&Object.hasOwn(ACTIVITIES,activity)?{activity:activity as ResidentActivityId}:{})};
}
export const getResidentActivity=(id:ResidentActivityId):Activity=>ACTIVITIES[id];
export function selectResidentActivity(context:ResidentLifeContext,residentHash:number):ResidentActivityId|undefined {
  // Some old personal favorites stay in rotation; other offers depend on the
  // encounter. A player can ignore any offer without affecting friendship.
  const jitter=(context.day+residentHash)%5;
  if(jitter===0)return;
  const matches=(Object.entries(ACTIVITIES) as [ResidentActivityId,Activity][])
    .filter(([,a])=>(Object.keys(a.when) as (keyof Activity['when'])[]).every(key=>a.when[key]===context[key]));
  if(!matches.length)return;
  const specificity=Math.max(...matches.map(([,a])=>Object.keys(a.when).length));
  const pool=matches.filter(([,a])=>Object.keys(a.when).length===specificity);
  return pool[(context.day+residentHash)%pool.length][0];
}
