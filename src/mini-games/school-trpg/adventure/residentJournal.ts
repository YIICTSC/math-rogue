// Authored everyday moments are tied to the resident's real timetable, not random lines.
import type { ResidentRole, Text } from './content';
import type { Adventure } from './state';
import { hourAt, residentRoutine, type Resident } from './world';

export const MOMENTS = ['work', 'meal', 'rest'] as const;
export type Moment = typeof MOMENTS[number];
export const MOMENT_NAMES: Record<Moment,Text> = {
  work: ['仕事の時間','At work','しごとの じかん'],
  meal: ['食事の時間','At a meal','しょくじの じかん'],
  rest: ['一息つく時間','At rest','ひといき つく じかん'],
};
export const momentBit = (moment:Moment) => 1 << MOMENTS.indexOf(moment);
export const ALL_MOMENTS = 7;
export function residentMoment(resident:Resident,time:number):Moment|undefined {
  const routine=residentRoutine(resident,time);
  if(!routine.present)return undefined;
  if(routine.working)return 'work';
  const hour=hourAt(time);
  return hour===12 || (resident.role==='reader' && hour===19)? 'meal':'rest';
}
type Voices=Record<Moment,readonly [Text,Text]>;
const LINES:Record<ResidentRole,Voices>={
  host:{
    work:[['窓辺の席は旅人のために空けてあるんだ。','I leave the window seat free for travelers.','まどべの せきは たびびとの ために あけてあるんだ。'],['あなたの足音だけは、戸が開く前からわかるよ。','I know your footsteps before the door even opens.','あなたの あしおとだけは、とが あく まえから わかるよ。']],
    meal:[['煮込みは冷めないうちが一番だよ。','Stew tastes best while it is hot.','にこみは さめない うちが いちばんだよ。'],['今日も帰ってきたね。温かい席を取っておいた。','Back again! I kept a warm seat for you.','きょうも かえってきたね。あたたかい せきを とっておいた。']],
    rest:[['旅の話を聞くと、自分も遠くへ行った気分になる。','Travel stories make me feel I have been far away.','たびの はなしを きくと、じぶんも とおくへ いった きぶんに なる。'],['いつか一緒に知らない町の朝を迎えたいね。','I hope we see the morning in a new town together someday.','いつか いっしょに しらない まちの あさを むかえたいね。']],
  },
  broker:{
    work:[['値札よりも、人の顔を覚えるほうが大事なんだ。','Remembering faces matters more than price tags.','ねふだよりも、ひとの かおを おぼえる ほうが だいじなんだ。'],['あなたなら、大切な品の本当の価値をわかってくれるね。','I know you understand the true worth of a treasured thing.','あなたなら、たいせつな しなの ほんとうの かちを わかってくれるね。']],
    meal:[['違う町の味を知るのも商売の勉強さ。','Learning other towns’ tastes is part of business.','ちがう まちの あじを しるのも しょうばいの べんきょうさ。'],['今日は商談抜きで、ただ一緒に食べよう。','No bargains today. Let us just eat together.','きょうは しょうだん ぬきで、ただ いっしょに たべよう。']],
    rest:[['帳簿を閉じるとやっと風の音が聞こえる。','Once I close my ledger I can finally hear the wind.','ちょうぼを とじると やっと かぜの おとが きこえる。'],['売り買いでは得られないものもあるんだね。','Some things really cannot be bought or sold.','うりかいでは えられない ものも あるんだね。']],
  },
  smith:{
    work:[['金づちの音が変われば、金属の機嫌もわかる。','A change in the hammer’s ring tells me how the metal feels.','かなづちの おとが かわれば、きんぞくの きげんも わかる。'],['きみの旅道具には、使い手の癖が刻まれているな。','Your tools carry the marks of their owner’s habits.','きみの たびどうぐには、つかいての くせが きざまれているな。']],
    meal:[['火の仕事ほど、水分を忘れちゃいけない。','Working by the fire, you must remember to drink.','ひの しごとほど、すいぶんを わすれちゃ いけない。'],['今日は刃の話はなし。どんな旅だった？','No talk of blades today. How was your journey?','きょうは やいばの はなしは なし。どんな たびだった？']],
    rest:[['手を休めるのも、良い道具を作る仕事のうちさ。','Resting your hands is part of making fine tools.','てを やすめるのも、よい どうぐを つくる しごとの うちさ。'],['きみも無理をするな。直せないものもあるからな。','Do not push yourself. Some things cannot be repaired.','きみも むりを するな。なおせない ものも あるからな。']],
  },
  keeper:{
    work:[['道しるべは迷った人にこそ役に立つ。','Signposts matter most to those who are lost.','みちしるべは まよった ひとにこそ やくに たつ。'],['きみが見た道のこと、次の旅人にも伝えておこう。','I will pass on what you saw to the next traveler.','きみが みた みちのこと、つぎの たびびとにも つたえておこう。']],
    meal:[['今日も無事に戻れたことに感謝しよう。','Let us be thankful we made it back safely today.','きょうも ぶじに もどれたことに かんしゃしよう。'],['旅の仲間と食べるごはんは、何よりのごちそうだ。','A meal with a traveling friend is the finest feast.','たびの なかまと たべる ごはんは、なによりの ごちそうだ。']],
    rest:[['遠くを見上げると、目の前の悩みが小さくなる。','Look to the horizon and troubles seem smaller.','とおくを みあげると、めのまえの なやみが ちいさくなる。'],['ここがきみの帰ってこられる場所であるといい。','I hope this can always be a place you return to.','ここが きみの かえってこられる ばしょで あるといい。']],
  },
  reader:{
    work:[['夜は文字の影まで見える気がするんだ。','At night I almost see the shadows of the letters.','よるは もじの かげまで みえる きが するんだ。'],['あなたの旅の続きを、余白に書き足してもいい？','May I write the next part of your journey in the margin?','あなたの たびの つづきを、よはくに かきたしても いい？']],
    meal:[['本を閉じる時間だね。しおりを忘れずに。','Time to close the book. Do not forget the bookmark.','ほんを とじる じかんだね。しおりを わすれずに。'],['今日の話はどんな本より面白そう。聞かせて。','Today’s story sounds more interesting than any book. Tell me.','きょうの はなしは どんな ほんより おもしろそう。きかせて。']],
    rest:[['答えのない問いを眺めるのも好きなんだ。','I like to ponder questions without answers.','こたえの ない といを ながめるのも すきなんだ。'],['わからないことを一緒に考える友達がいて嬉しい。','I am glad to have a friend to puzzle over things with.','わからない ことを いっしょに かんがえる ともだちが いて うれしい。']],
  },
  grower:{
    work:[['葉の色を見ると、昨日の風まで想像できるよ。','Leaf colors tell me about even yesterday’s wind.','はの いろを みると、きのうの かぜまで そうぞうできるよ。'],['きみが来ると庭にも春が来たみたいだ。','When you visit it feels like spring in the garden.','きみが くると にわにも はるが きた みたいだ。']],
    meal:[['お日さまを浴びた野菜は、ひと味違うよ。','Vegetables ripened in sunlight taste a little different.','おひさまを あびた やさいは、ひとあじ ちがうよ。'],['今日の実りを一緒に味わえて嬉しいな。','I am glad we can share today’s harvest.','きょうの みのりを いっしょに あじわえて うれしいな。']],
    rest:[['芽が出るのを待つ時間も好きなんだ。','I enjoy the time spent waiting for a sprout.','めが でるのを まつ じかんも すきなんだ。'],['次の季節にも、こうして庭で話ができるといいね。','I hope we can talk in the garden like this next season too.','つぎの きせつにも、こうして にわで はなしが できると いいね。']],
  },
};
export function residentDialogue(s:Adventure,resident:Resident):Text|undefined{
  const moment=residentMoment(resident,s.time);
  if(!moment)return undefined;
  return LINES[resident.role][moment][(s.friends[resident.id]?.trust??0)>=4?1:0];
}
