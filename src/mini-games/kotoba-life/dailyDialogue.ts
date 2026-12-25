import {words, type CharacterId, type Localized, type RoomId} from './data';
import type {DialogueLine} from './model';

type Pair=readonly[string,string];
type Theme='morning'|'day'|'evening'|'night'|'spring'|'summer'|'autumn'|'winter'|'home'|'bond'|'memory'|'town';
interface Moment {id:string;theme:Theme;first:Pair;second:Pair;room?:RoomId;affinity?:number}
const m=(id:string,theme:Theme,first:Pair,second:Pair,room?:RoomId,affinity?:number):Moment=>({id,theme,first,second,room,affinity});
/** Small situations, not randomly joined openings and unrelated replies.
 * Seasonal stories are imaginary unless explicitly selected in that season. */
export const DAILY_MOMENTS:Moment[]=[
 m('curtain','morning',['あさの カーテンを すこし あけてみたよ。','I opened the curtain a little this morning.'],['ひかりが ゆっくり はいってくる。きょうも いそがなくて いいね。','The light comes in slowly. There’s no hurry today.'],'sunroom'),
 m('breakfast','morning',['あさごはんの まえに、コップを ふたつ ならべようかな。','Shall I set out two cups before breakfast?'],['ちいさな じゅんびから、いちにちが はじまるね。','A day begins with little preparations.']),
 m('window','morning',['まどの むこうの くもを ひとつ えらんでみよう。','Let’s pick one cloud outside the window.'],['おひるに もういちど みたら、かたちが かわっているかな？','Will it look different at lunchtime?'],'loft'),
 m('shoe','morning',['くつを はく まえに、きょうの たのしみを ひとつ かんがえよう。','Before putting on our shoes, let’s think of one thing to enjoy today.'],['ちいさな たのしみで いいんだよ。','It can be something very small.']),
 m('paper','day',['しろい かみに ちいさな まるを かいたら、なにに みえる？','If we draw a little circle on white paper, what does it look like?'],['めだまやきかな。ほしの たまごかな。つづきも かいてみよう。','A fried egg? A star’s egg? Let’s keep drawing.'],'atelier'),
 m('fold','day',['かみを はんぶんに おったら、ちいさな とびらみたい。','Paper folded in half looks like a little door.'],['あけた さきに どんな えを かこうかな。','What picture should we put behind it?'],'atelier'),
 m('tea','day',['おちゃを いれる じかんだけ、なにも しないことに しよう。','While tea is steeping, let’s do absolutely nothing.'],['まっている じかんも、なんだか ごほうびだね。','Waiting can feel like a little reward.'],'tatami'),
 m('shadow','day',['つくえの かげが、さっきより すこし のびたみたい。','The table’s shadow seems a little longer.'],['とけいを みなくても、じかんは うごいているんだね。','Time moves even when we don’t look at a clock.']),
 m('seashell','day',['うみべで かいがらを ひろう そうぞうを したよ。','I imagined collecting shells by the sea.'],['その ひとつひとつに、なみの おとが はいっていたら すてき。','Wouldn’t it be lovely if each held the sound of a wave?'],'seaside'),
 m('forest-path','day',['もりの ちいさな みちを みつける ものがたりを かんがえたよ。','I imagined a story about discovering a little woodland path.'],['まよったら むりに すすまず、ひとやすみする しゅじんこうだよ。','When lost, the hero takes a rest instead of rushing ahead.'],'forest'),
 m('dusk','evening',['ゆうがたの そらって、えのぐを まぜたみたい。','The evening sky looks like mixed paint.'],['おなじ いろは、あしたも みられるかな。','I wonder if we can see exactly the same colors tomorrow.'],'loft'),
 m('dinner','evening',['きょうの ごはんの じかんを、ゆっくり たのしみたいな。','I’d like to enjoy dinner slowly today.'],['おはなしが とぎれても、おいしい じかんは つづくね。','Even when conversation quiets down, the lovely mealtime continues.']),
 m('lamp','evening',['あかりを つけると、おへやが ちいさな まちに みえるね。','With the lights on, this room looks like a tiny town.'],['つくえが ひろばで、いすが おうち。だれが すむんだろう？','The desk is a square, the chair a house. Who lives there?']),
 m('stars','night',['よるの そらの おほしさまを かぞえたら、ねむくなっちゃいそう。','Counting stars in the night sky might make me sleepy.'],['かぞえきれなくても、きれいだって ことは わかるね。','We don’t have to count them all to know they’re beautiful.'],'attic'),
 m('dream','night',['ゆめに でてくる ちいさな まちを つくってみたいな。','I’d like to invent a little town from a dream.'],['おみせの いろも、みちの なまえも、じぶんで きめられるね。','We could choose the shop colors and street names ourselves.']),
 m('pillow','night',['まくらに きょうの はなしを ひとつ おいておこうかな。','Maybe I’ll leave one story from today by my pillow.'],['あした おきたら、おもいだせたら うれしいね。','It would be nice to remember it in the morning.']),
 m('spring-leaves','spring',['はるの やわらかい はっぱを みつける おさんぽを そうぞうしたよ。','I imagined a walk to find soft spring leaves.'],['ちいさな みどりから、きせつが かわるんだね。','The season changes with little touches of green.']),
 m('spring-bird','spring',['はるの とりは、まいにち どんな うたを うたうんだろう。','What might birds sing each day in spring?'],['おなじ うたに きこえても、すこし ちがうかもね。','Even if the songs sound alike, they might differ a little.']),
 m('spring-note','spring',['はるの てがみに、はなの えを かきたいな。','I’d like to draw a flower on a spring letter.'],['よんだ ひとの こころも、すこし あたたかく なるかな。','Perhaps it would warm the reader’s heart a little.']),
 m('summer-ice','summer',['なつの あつい ひは、つめたい のみものを ゆっくり たのしもう。','On a hot summer day, let’s slowly enjoy a cool drink.'],['ひかげで ひとやすみ。そんな おでかけも すてき。','A little rest in the shade makes a lovely outing.']),
 m('summer-wave','summer',['なつの うみの おとを そうぞうして いたよ。','I imagined the sound of the summer sea.'],['なみの リズムを ききながら、おえかきも してみたいな。','I’d like to draw while listening to the rhythm of the waves.'],'seaside'),
 m('summer-cloud','summer',['なつの おおきな くもって、やまみたいに みえることが あるね。','Big summer clouds sometimes look like mountains.'],['もし のぼれたら、どんな けしきが みえるかな。','If we could climb one, what would we see?']),
 m('autumn-leaf','autumn',['あきの はっぱの いろって、いろいろ あるね。','Autumn leaves have so many colors.'],['あしもとで みつけた いろを、えのぐで つくってみたい。','I’d like to mix paint to match colors we find underfoot.'],'forest'),
 m('autumn-book','autumn',['あきの よながに、えほんを いっさつ よめたら いいな。','On a long autumn evening, I’d like to read a picture book.'],['ゆっくり よめば、ひとつの えも たくさん たのしめるね。','Reading slowly lets us enjoy every picture.']),
 m('autumn-market','autumn',['あきの おみせには、どんな たべものが ならぶかな。','What foods might shops have in autumn?'],['はじめて みるものが あったら、なまえを きいてみたいな。','If I saw something new, I would like to ask its name.']),
 m('winter-window','winter',['さむい ひに まどが くもったら、ちいさな えが かけそう。','On a cold day, a foggy window might be a place to draw.'],['きえちゃう えも、その ときだけの たからものだね。','A picture that disappears can still be a little treasure.']),
 m('winter-blanket','winter',['ふゆは、あたたかい けいとの いろが きになるな。','In winter, I think about the colors of cozy yarn.'],['どんな いろなら、こころまで あたたまりそう？','What color might warm your heart, too?']),
 m('winter-light','winter',['ふゆの ひかりは、すこし いいことを したくなる いろだね。','Winter light makes me want to do something kind.'],['あたたかい おへやを、だれかと わけあいたいな。','I’d like to share a warm room with someone.']),
 m('rain-music','home',['あめが まどを たたく おと、ちいさな おんがく みたい。','Rain tapping the window sounds like little music.'],['まねして てを たたいたら、どんな リズムに なるかな。','What rhythm would we clap if we copied it?'],'rainy'),
 m('rain-letters','home',['あめの しずくに てがみが はいっている そうぞうを したよ。','I imagined letters tucked into raindrops.'],['どこから きたのか、ひとつずつ きいてみたい。','I’d like to ask where each came from.'],'rainy'),
 m('tatami','home',['たたみの めを じっと みていたら、ちいさな みちが たくさん。','Looking closely at tatami, I can see lots of tiny paths.'],['ちいさい ぼうけんのおはなしに できそう。','They could become a tiny adventure.'],'tatami'),
 m('attic','home',['やねうらの まどに、くもが たびに きたみたい。','A cloud seems to be visiting the attic window.'],['きょうの おきゃくさんは、そらから きたんだね。','Today’s visitor came from the sky.'],'attic'),
 m('shelf','home',['ほんを ならべる じゅんばんを、いろで きめたら きれいかな。','Would books look pretty arranged by color?'],['でも よみたい ほんは、すぐ みつけられるようにね。','But let’s keep them easy to find when we want to read.']),
 m('room-map','home',['おへやの おきにいりの ばしょに、ちいさな まるを つける ちずを つくろう。','Let’s draw a map marking favorite corners of our room.'],['きみの おきにいりと おなじ ばしょかな？','I wonder whether our favorite spots are the same.']),
 m('help','bond',['きょうは、きみの はなしも たくさん ききたいな。','Today, I’d love to hear your stories too.'],['すぐに こたえなくても いいよ。ゆっくり きくからね。','No need to answer quickly. I’ll listen at your pace.'],undefined,8),
 m('thanks','bond',['ちいさな おてつだいでも、ありがとうを いうと うれしいね。','Even for tiny acts of help, saying thanks feels good.'],['きょうも いっしょに いてくれて ありがとう。','Thank you for spending today together.'],undefined,8),
 m('different','bond',['すきなものが ちがっても、いっしょに いるのは たのしいね。','Even when we like different things, being together is fun.'],['おたがいに しらなかった たのしみが ふえるからかな。','Maybe we learn about joys we didn’t know before.'],undefined,24),
 m('quiet','bond',['おはなしを しない じかんも、いっしょに いられるね。','We can be together even without talking.'],['ときどき、まどの そとを ながめるだけでも いいな。','Sometimes it’s nice just to look out the window.'],undefined,30),
 m('wordbook','memory',['ふたりの てちょう、すこしずつ ページが ふえていくね。','Our notebook grows little by little.'],['どんな ちいさな いちにちも、たいせつに したいな。','I want to treasure even the smallest days.'],undefined,8),
 m('storytime','memory',['まえに はなしたことを おもいだすと、つづきが うかぶことが あるよ。','Sometimes remembering a conversation gives me another idea.'],['いっしょに はなすと、ものがたりが すこしずつ ふえるね。','Talking together makes our stories grow.'],undefined,24),
 m('tomorrow','memory',['きょうの じかんも、あしたは おもいでに なるね。','Today’s moments will be memories tomorrow.'],['また あえたら、あたらしい はなしを ひとつ ふやそう。','When we meet again, let’s add another story.'],undefined,30),
 m('bakery-window','town',['パンやさんの まどを のぞく おさんぽを そうぞうしたよ。','I imagined a stroll past the bakery window.'],['パンの かたちが いろいろ あったら、なまえが きになるね。','If the bread had different shapes, we could ask their names.']),
 m('flower-card','town',['はなやさんで、おはなの なまえを きいてみたいな。','I’d like to ask the florist the names of the flowers.'],['しった なまえを、あとで えに そえても いいね。','We could later write the names beside our drawings.']),
 m('station-clock','town',['えきの とけいは、たくさんの ひとが みているね。','Many people look at the station clock.'],['いろんな ひとの よていが、ひとつの とけいに あつまっているみたい。','It’s like so many different plans meet at one clock.']),
 m('detour','town',['いつもと ちがう みちを ちょっと たびしてみたいね。','I’d like to explore a slightly different route.'],['はじめての みちは、むりをせず、わかる ところを あるこう。','On an unfamiliar street, we can stick to places we know.']),
];
export function dailyMoment(hero:CharacterId,room:RoomId,turn:number,affinity:number,recent:string[],now=new Date()):{id:string;lines:DialogueLine[]}|undefined {
 const hour=now.getHours(),time=hour<5||hour>=21?'night':hour<11?'morning':hour<17?'day':'evening';
 const month=now.getMonth()+1,season=month>=3&&month<=5?'spring':month<=8&&month>=6?'summer':month<=11&&month>=9?'autumn':'winter';
 const options=DAILY_MOMENTS.filter(v=>(!v.affinity||affinity>=v.affinity)&&(!v.room||v.room===room)&&(!['spring','summer','autumn','winter'].includes(v.theme)||v.theme===season)&&(!['morning','day','evening','night'].includes(v.theme)||v.theme===time));
 const unseen=options.filter(v=>!recent.includes('daily-'+v.id)),pool=unseen;if(!pool.length)return;
 const index=['mugi','momo','sora','kohaku','pico'].indexOf(hero),item=pool[(turn*17+index*7+month)%pool.length];
 if(!item)return;
 return {id:'daily-'+item.id,lines:[item.first,item.second].map((p,i)=>({speaker:'pet',text:words(...p),reaction:i===0?'think':'happy'}))};
}

