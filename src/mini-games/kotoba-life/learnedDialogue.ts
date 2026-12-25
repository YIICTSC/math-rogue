import {words, type CharacterId, type Localized, type NpcId, type RoomId, type WordCategory} from './data';
import type {DialogueLine, LearnedWord} from './model';
import type {ReplyId} from './dialogueCorpus';

const kana = (s:string) => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
/** Keep the wordbook intact on migration, but never put unsuitable legacy input into speech.
 * Categories are chosen by the player, not inferred by a remote service. */
export function suitableWord(value:string, reading=''):boolean {
 if(!/^[\p{L}\p{M}\p{N}ー・ '’\-]+$/u.test(value) || !value.trim()) return false;
 const compact=(s:string)=>kana(s).replace(/[\s・'’\-]/g,'');
 const blocked=/死ね|しねよ|ころすぞ|殺すぞ|きえろ|消えろ|くそったれ|ばかやろう|ぶっころ|ちんこ|まんこ|せっくす|ぽるの|れいぷ|自殺しろ|じさつしろ|強姦|ちんちん|おっぱい|(^|[^a-z])(fuck|shit|bitch|cunt|porn|rape|nigger|faggot)([^a-z]|$)/iu;
 const exact=/^(しね|ばか|あほ|くそ|きもい|ちんぽ|くたばれ|fuck|shit|bitch|cunt|porn|rape)$/iu;
 return ![value,reading].some(s=>blocked.test(kana(s)) || blocked.test(compact(s)) || exact.test(compact(s)));
}
type Pair = readonly [ja:string,en:string];
type Recipe = {id:string; slots:readonly WordCategory[]; lines:readonly [Pair,Pair]; reply:Pair; mood:'plan'|'recall'|'wonder'|'feel'};
const r=(id:string,slots:readonly WordCategory[],mood:Recipe['mood'],a:Pair,b:Pair,reply:Pair):Recipe=>({id,slots,mood,lines:[a,b],reply});
type Single = readonly [id:string,mood:Recipe['mood'],a:Pair,b:Pair,reply:Pair];
const single=(cat:WordCategory,rows:readonly Single[]):Recipe[]=>rows.map(([id,mood,a,b,p])=>r(cat+'-'+id,[cat],mood,a,b,p));
/** Every template is an independent little scene. Values are substituted only into
 * slots matching the category taught by the player. Quoted activities and feelings
 * need no unreliable automatic Japanese conjugation. */
export const LEARNED_RECIPES:Recipe[]=[
 ...single('food',[
 ['picnic','plan',['こんどの おべんとうに「{0}」を いれてみたいな。','I would love to pack “{0}” in our next picnic lunch.'],['おそとで たべたら「{0}」の あじも ちがって かんじるかな。','Might “{0}” taste a little different outdoors?'],['ちいさな おべんとうばこを えらぼう。','Let’s pick a little lunchbox.']],
 ['share','plan',['「{0}」を ふたりぶん よういしたら、いっしょに たべられるね。','If we prepare enough “{0}” for two, we can eat together.'],['おおきさが ちがったら、すきなほうを えらんでね。','If the portions differ, choose whichever you like.'],['ひとりぶん ずつ、おさらを ならべよう。','Let’s set out a plate for each of us.']],
 ['menu','wonder',['ちいさな おみせの メニューを かいてるよ。「{0}」を のせていい？','I’m drawing a menu for a little café. Can I put “{0}” on it?'],['「{0}」を しらない おきゃくさんにも、わかる えを そえたいな。','I’d like a picture so guests unfamiliar with “{0}” can understand.'],['てがきの メニューに しよう。','Let’s make a handwritten menu.']],
 ['rain','recall',['あめのひは、おやつの はなしを するのが たのしいね。','Rainy days are wonderful for talking about snacks.'],['まえに おしえてくれた「{0}」を おもいだしたよ。','I remembered “{0}”, the food you taught me about.'],['あめが やんだら、みせを のぞこうか。','After the rain stops, shall we peek at the shops?']],
 ['taste','wonder',['「{0}」を たべる まえに、どんな かおに なるか そうぞうしたよ。','Before tasting “{0}”, I imagined what face I might make.'],['ほんとうの あじは、たべてみないと わからないね。','We won’t know the real taste until we try.'],['はじめての あじは、すこしずつね。','Let’s try new flavors a little at a time.']],
 ['gift','feel',['「{0}」が すきな ひとに、ちいさな カードを おくりたいな。','I’d like to send a little card to someone who likes “{0}”.'],['たべものの はなしだけでも、にっこり するかもね。','Even talking about their favorite food might make them smile.'],['カードの すみに えを かこう。','Let’s draw a picture in the corner.']],
 ['market','plan',['おかいものの メモに「{0}」って かいてみたよ。','I put “{0}” on a shopping list.'],['みつからなかったら、また こんどの たのしみに しようね。','If we can’t find it, we can look forward to another day.'],['メモを わすれないように しよう。','Let’s remember our list.']],
 ['table','feel',['「{0}」の はなしを しながら、おさらを ならべたら たのしそう。','Setting the table while we talk about “{0}” sounds fun.'],['ひとくちずつ ゆっくり。たべる じかんも おはなしの じかんだね。','Take little bites slowly. Mealtimes can also be storytime.'],['「いただきます」の じゅんびだね。','Time to get ready to say thanks for the meal.']],
 ]),
 ...single('place',[
 ['map','plan',['ちずに「{0}」の なまえを かいてみたよ。','I wrote “{0}” on our map.'],['「{0}」までの みちに なにが あるか、そうぞうすると わくわくする。','I wonder what we might find on the way to “{0}”.'],['みちしるべも かきたそう。','Let’s add some landmarks.']],
 ['postcard','wonder',['「{0}」から はがきを だせたら、どんな えが いいかな。','If we sent a postcard from “{0}”, what picture should it have?'],['いったことが なくても、ゆめの はがきなら つくれるね。','Even if we’ve never been, we can make an imaginary postcard.'],['あてなも ていねいに かこう。','Let’s write the address carefully.']],
 ['morning','plan',['あさ はやく「{0}」へ むかう ところを そうぞうしたよ。','I imagined setting off for “{0}” early in the morning.'],['あわてないで、そらの いろも みていきたいな。','I’d like to take my time and look at the sky along the way.'],['おでかけの じゅんびは ゆっくりね。','Let’s get ready without hurrying.']],
 ['memory','recall',['きみが おしえてくれた「{0}」、まだ おぼえてるよ。','I still remember “{0}”, the place you taught me about.'],['いつか「{0}」の はなしを もっと きかせてね。','Tell me more about “{0}” someday.'],['なまえを おぼえたら、せかいが すこし ひろがるね。','Learning a place’s name makes the world a little bigger.']],
 ['sound','wonder',['「{0}」って、どんな おとが する ところかな。','What might it sound like at “{0}”?'],['しずかな おとかな。にぎやかな おとかな。','Quiet sounds, or lively ones?'],['みみで みつける たびも いいね。','A journey of listening sounds lovely.']],
 ['guide','plan',['「{0}」を ちいさな たびの ガイドに いれたいな。','I’d like to include “{0}” in a little travel guide.'],['はじめての ひとにも やさしく、ゆっくり あんないできたら いいね。','It would be nice to guide first-time visitors gently.'],['むりのない よていを たてよう。','Let’s make a plan without rushing.']],
 ['colors','wonder',['「{0}」を えに するなら、どんな いろを つかう？','What colors would you use to draw “{0}”?'],['わたしの そうぞうと きみの そうぞう、ちがっても おもしろいね。','It’s fun if our imagined pictures look different.'],['かみを ならべて くらべよう。','Let’s put our drawings side by side.']],
 ['return','feel',['おでかけの はなしを すると「{0}」を おもいだすよ。','Whenever we talk about trips, I remember “{0}”.'],['どこへ いくときも、かえれる おうちが あると ほっとするね。','Wherever we go, it’s comforting to have a home to return to.'],['ただいま、って いう じかんも すき。','I like the moment when we say we’re home.']],
 ]),
 ...single('activity',[
 ['practice','plan',['「{0}」の じかんを、こんど つくってみようか。','Shall we make time for “{0}” soon?'],['はじめは すこしだけ。うまく いかなくても いいよね。','Just a little at first. It’s okay if it doesn’t go perfectly.'],['できた ところを いっしょに みつけよう。','Let’s notice what went well together.']],
 ['calendar','plan',['あしたの カレンダーに「{0}」って かいてみたいな。','I’d like to put “{0}” on tomorrow’s calendar.'],['できる じかんが あったら、ゆっくり たのしもう。','If we have time, let’s enjoy it at our own pace.'],['おやすみの じかんも わすれずに。','Let’s remember to leave time to rest, too.']],
 ['diary','recall',['まえに「{0}」っていう することを おしえてくれたね。','You taught me about “{0}” before.'],['どんな ところが すきか、もっと きいてみたいな。','I wonder which part you like best.'],['きみの はなしを きくのも たのしいよ。','Hearing your stories is fun, too.']],
 ['steps','wonder',['「{0}」を はじめての ひとに おしえるなら、さいしょに なにを つたえる？','What would you tell someone trying “{0}” for the first time?'],['ちいさな ひとつから はじめたら、できそうな きがするね。','Starting with a little step might make it feel possible.'],['いっぺんに おぼえなくても だいじょうぶ。','We don’t have to learn everything at once.']],
 ['club','plan',['そうぞうの クラブに「{0}」の じかんを つくりたいな。','I’d like an imaginary club with time for “{0}”.'],['みんな じぶんの ペースで さんかできる クラブだよ。','A club where everyone can join at their own pace.'],['みんなの いけんを きいてみよう。','Let’s hear everyone’s ideas.']],
 ['weather','wonder',['あめのひと はれのひでは、「{0}」の たのしみかたも ちがうかな。','Might enjoying “{0}” be different on rainy and sunny days?'],['できる ほうほうを さがすのも、ひとつの あそびだね。','Finding a way to enjoy it can be a game itself.'],['むりなら また べつの ひにしよう。','If not, we can try another day.']],
 ['team','feel',['「{0}」の はなしを したら、いっしょに なにかを するって いいなと おもった。','Talking about “{0}” made me think how nice it is to do things together.'],['ひとりが すきな ときも、ふたりが すきな ときも あるね。','Sometimes we want time alone, and sometimes together.'],['きょうは どんな じかんに しようかな。','What sort of day shall we make today?']],
 ['celebrate','feel',['「{0}」を がんばる ひとを、そっと おうえんしたいな。','I’d like to quietly cheer on someone working at “{0}”.'],['できた ことだけじゃなく、やってみた ことも すてきだね。','Trying is wonderful, not just succeeding.'],['ちいさな はくしゅを おくろう。','Let’s give a little round of applause.']],
 ]),
 ...single('feeling',[
 ['face','wonder',['「{0}」っていう きもちを、かおの えに してみようか。','Shall we draw a face for the feeling “{0}”?'],['おなじ きもちでも、いろんな かおが あるんだね。','The same feeling can have lots of different faces.'],['どんな かおでも いいよ。','Any face is okay.']],
 ['weather','wonder',['きもちの てんきよほうに「{0}」っていう ことばが あったら？','What if a feelings forecast included “{0}”?'],['てんきみたいに、きもちも ゆっくり かわるのかもしれないね。','Perhaps feelings change slowly, like the weather.'],['そのままの きもちに みみを かたむけよう。','Let’s listen to the feelings just as they are.']],
 ['listen','feel',['「{0}」っていう きもちを おしえてくれて、ありがとう。','Thank you for teaching me the feeling “{0}”.'],['ことばに しにくい ときは、むりに はなさなくても いいね。','When feelings are hard to put into words, we don’t have to force them.'],['ここで ゆっくり していこう。','We can take our time here.']],
 ['journal','recall',['こころの ノートに「{0}」の ことばを おぼえているよ。','I remember the word “{0}” in my heart’s notebook.'],['きもちを おぼえると、だれかの はなしも ききやすくなるかな。','Learning feelings may help us listen to other people.'],['はなしを きく ことを たいせつに したいな。','I want to cherish listening.']],
 ['colors','wonder',['「{0}」という きもちに、いろを つけるなら なにいろ？','If you gave “{0}” a color, what would it be?'],['きみと ちがう いろでも、ふたりの えになるのが いいね。','Different colors can make one picture together.'],['いろを まぜてみても おもしろそう。','Mixing colors could be interesting too.']],
 ['letter','plan',['「{0}」っていう きもちを、てがみに かけたら いいな。','I wish we could write the feeling “{0}” in a letter.'],['みじかい ことばでも、きもちが とどく ときが あるよね。','Sometimes even a short message conveys a feeling.'],['あいての ことを おもいながら かこう。','Let’s write while thinking of the other person.']],
 ['pause','feel',['「{0}」の ことを かんがえる じかんが あっても いいね。','It’s okay to take time to think about “{0}”.'],['きもちに すぐ こたえを ださなくても だいじょうぶ。','We don’t have to find an answer to every feeling right away.'],['ゆっくり ひといきを いれよう。','Let’s take a breath.']],
 ['story','wonder',['ものがたりの しゅじんこうが「{0}」っていう きもちに なったら？','What if a story’s hero felt “{0}”?'],['どんな ことが あったのか、そうぞうしてみたいな。','I’d like to imagine what happened to them.'],['つづきは いっしょに かんがえよう。','Let’s imagine the next part together.']],
 ]),
 ...single('thing',[
 ['draw','plan',['「{0}」の えを かいて、かべに かざってみたいな。','I’d like to draw “{0}” and put the picture on the wall.'],['ちいさく かいても おおきく かいても、きみの えだね。','Small or large, the drawing would be yours.'],['すきな いろから はじめよう。','Let’s start with a favorite color.']],
 ['museum','wonder',['そうぞうの はくぶつかんに「{0}」の てんじを つくろうか。','Shall we make an imaginary museum exhibit for “{0}”?'],['はじめて みる ひとの ために、なまえを かいておこう。','Let’s write its name for first-time visitors.'],['どんな かんばんが いいかな。','What sort of sign should we make?']],
 ['riddle','wonder',['なぞなぞの こたえが「{0}」だったら、どんな ヒントが いい？','If the answer to a riddle were “{0}”, what clue would you give?'],['かたちや つかいかた、いろんな ヒントが ありそうだね。','Shape or purpose, there might be so many clues.'],['ちょっとずつ ヒントを だしてね。','Let’s give clues a little at a time.']],
 ['memory','recall',['まえに おしえてくれた「{0}」の なまえを おぼえてるよ。','I remember the name “{0}” that you taught me.'],['なまえを しると、もっと しりたい ことが でてくるね。','Knowing a name makes me want to learn more.'],['どんな ところが おもしろい？','What do you find interesting about it?']],
 ['story','wonder',['「{0}」が でてくる おはなしを つくったら、どうなるかな。','I wonder what kind of story could involve “{0}”.'],['ほんとうの ことと そうぞうの ことを、わけて たのしもうね。','Let’s enjoy real facts and imaginary ideas separately.'],['さいしょの ばめんを かんがえよう。','Let’s think of the first scene.']],
 ['card','plan',['ことばカードに「{0}」って かいたら、うらに なにを かこう？','If we write “{0}” on a word card, what could go on the back?'],['えや せつめいが あると、おぼえやすく なりそう。','A picture or explanation could make it easier to remember.'],['きみの せつめいを ききたいな。','I’d love to hear your explanation.']],
 ['trip','wonder',['「{0}」を みつける たびを、あたまの なかで してみよう。','Let’s imagine a journey to find “{0}”.'],['みつけられなくても、みちの とちゅうに はっけんが あるかも。','Even if we don’t find it, there might be discoveries along the way.'],['どこから さがすか そうだんしよう。','Let’s discuss where to look first.']],
 ['notice','feel',['「{0}」の ことを きみに おしえてもらって、しらない ことが ひとつ へったよ。','You taught me about “{0}”, so there’s one fewer thing I don’t know.'],['でも まだ しらない ことも たくさん。いっしょに みつけようね。','There is still so much I don’t know. Let’s discover it together.'],['わからないって いうのも だいじだね。','It’s important to say when we don’t know.']],
 ]),
 ...single('person',[
 ['greet','plan',['「{0}」に あえたら、まず あいさつしたいな。','If I met “{0}”, I’d like to say hello first.'],['どんな あいさつが いいか、きみに きいてもいい？','Could you tell me what kind of greeting would be nice?'],['にこっと えしゃくするのも いいね。','A little smile and nod could be nice.']],
 ['letter','plan',['「{0}」へ ちいさな てがみを かくとしたら、どんな ことばが いい？','What might we write in a little letter to “{0}”?'],['あいてが よんだときに、ほっとできる てがみが いいな。','I’d like a letter that feels comforting to read.'],['おもいやりを こめて かこう。','Let’s write with care.']],
 ['memory','recall',['きみが おしえてくれた「{0}」の なまえ、まだ おぼえているよ。','I still remember the name “{0}” you taught me.'],['どんな ことが すきな ひとなのか、いつか きかせてね。','Tell me sometime what they like.'],['なまえを おぼえるって、すてきだね。','Remembering someone’s name is lovely.']],
 ['invite','plan',['「{0}」と おはなしする じかんが あったら、なにを はなそう。','If we had time to chat with “{0}”, what would we talk about?'],['あいての すきな ことも きいてみたいな。','I’d like to ask what they enjoy, too.'],['きく じゅんばんも たいせつにね。','Let’s take turns listening.']],
 ['card','wonder',['「{0}」に おくる カードを そうぞうしたよ。','I imagined a card to send to “{0}”.'],['どんな えなら うれしいか、きみに そうだんしたいな。','I’d like your thoughts on what picture might make them happy.'],['きれいな かみを えらびたいな。','I want to pick some pretty paper.']],
 ['story','wonder',['もし「{0}」が ものがたりに でてきたら、どんな ばめんが いい？','If “{0}” appeared in a story, what sort of scene might be nice?'],['ほんとうの ことじゃなくて、ゆめの おはなしとして かんがえよう。','Let’s keep it an imaginary story, not something that really happened.'],['やさしい ものがたりに しようね。','Let’s make it a gentle story.']],
 ['help','feel',['「{0}」が こまっていたら、まず どうしたいか きいてみたいね。','If “{0}” needed help, I’d first ask what they would like.'],['すぐに こたえが でなくても、はなしを きけるよね。','Even without an immediate answer, we can listen.'],['ひとりで きめないで そうだんしよう。','Let’s ask, rather than decide alone.']],
 ['friend','feel',['「{0}」の なまえを きくと、きみの ことばちょうを おもいだすよ。','The name “{0}” reminds me of your wordbook.'],['いろんな ひとの なまえって、せかいを すこし ひろげるね。','Learning people’s names makes the world a little bigger.'],['ひとりひとりを たいせつに したいな。','I want to treasure each person.']],
 ]),
 // Cross-category plans and recollections: only pair or triple categories with a real relation.
 r('picnic',['food','place'],'plan',['「{1}」へ おでかけするなら「{0}」を おべんとうに いれたいな。','If we go to “{1}”, I’d like to pack “{0}” for lunch.'],['「{1}」で ひとやすみできたら、ゆっくり たべよう。','If we find a place to rest at “{1}”, let’s eat slowly.'],['おべんとうの メモを つくろう。','Let’s make a lunchbox list.']),
 r('snack-after',['food','activity'],'plan',['「{1}」の あとに「{0}」で おやつじかん、という よていは どう？','How about “{0}” for snack time after “{1}”?'],['「{1}」を たのしんだら、ゆっくり ひといき いれようね。','After enjoying “{1}”, we can take a little break.'],['どちらも あわてず たのしもう。','Let’s enjoy both without rushing.']),
 r('food-friend',['food','person'],'plan',['「{0}」が すきか、「{1}」に きいてみたいな。','I’d like to ask “{1}” if they like “{0}”.'],['すきなら いっしょに、ちがうものが すきなら そちらも おぼえたいね。','If they do, we can share some; if they like something else, we can remember that too.'],['すきなものは ひとりひとり ちがうね。','Everyone’s favorites are different.']),
 r('food-feelings',['food','feeling'],'wonder',['「{0}」の はなしを きいていると、「{1}」っていう きもちを おもいだすかな？','Does hearing about “{0}” remind you of the feeling “{1}”?'],['たべものと きもちの おもいでは、ひとりずつ ちがいそうだね。','Memories of food and feelings can differ for each person.'],['そういう はなしも きいてみたいな。','I’d love to hear those stories.']),
 r('food-card',['food','thing'],'plan',['おえかきカードに「{0}」と「{1}」の えを かこうか。','Shall we draw “{0}” and “{1}” on a picture card?'],['なまえを そえたら、えを みて ことばを おもいだせるね。','If we label them, the pictures can help us remember their names.'],['いろも かたちも じゆうに えらぼう。','Let’s choose colors and shapes freely.']),
 r('trip-activity',['place','activity'],'plan',['「{0}」へ いったら「{1}」の はなしを したいな。','When we go to “{0}”, I’d like to talk about “{1}”.'],['もし「{1}」が できる ところなら、ためしてみるのも たのしそう。','If “{0}” is a suitable place to try “{1}”, that might be fun.'],['むりのない おでかけに しよう。','Let’s make it an easygoing outing.']),
 r('trip-friend',['place','person'],'plan',['「{1}」に「{0}」の ことを きいてみたいな。','I’d like to ask “{1}” about “{0}”.'],['しっていたら はなしを きいて、しらなかったら いっしょに かんがえよう。','If they know it, we can listen; if not, we can wonder together.'],['おはなしの たねが ひとつ ふえたね。','One more seed for conversation.']),
 r('trip-feeling',['place','feeling'],'wonder',['「{0}」を そうぞうすると、「{1}」っていう きもちに なることも あるかな。','Might imagining “{0}” sometimes bring the feeling “{1}”?'],['どんな ばしょで どんな きもちに なるか、ひとによって ちがうね。','Different places can bring different feelings to different people.'],['きみの そうぞうを ききたいな。','I’d like to hear what you imagine.']),
 r('trip-object',['place','thing'],'wonder',['「{0}」で「{1}」を みつける そうぞうの たびに でようか。','Let’s imagine a journey to find “{1}” at “{0}”.'],['ほんとうに あるかは わからないから、まずは ゆめの ちずを つくろう。','We don’t know if it’s really there, so let’s make an imaginary map first.'],['ちずに まるい しるしを つけよう。','Let’s mark the map with little circles.']),
 r('activity-friend',['activity','person'],'plan',['「{0}」の ことを「{1}」と はなせたら いいな。','It would be nice to talk with “{1}” about “{0}”.'],['しっている ところは おしえあって、わからない ところは いっしょに かんがえようね。','We can explain what we know and think together about what we don’t.'],['おたがいの ことばを きいてみよう。','Let’s listen to each other.']),
 r('activity-feeling',['activity','feeling'],'feel',['「{0}」の ときに「{1}」っていう きもちに なることも あるかな。','Might the feeling “{1}” come up during “{0}”?'],['はじめる まえと おわった あとで、きもちが かわることも あるね。','Feelings sometimes change from before to after an activity.'],['むりに がまんしなくても いいよ。','You don’t have to hide your feelings.']),
 r('activity-picture',['activity','thing'],'wonder',['「{0}」を しょうかいする えに「{1}」も かいてみたら どうなるかな。','What if we included “{1}” in a picture introducing “{0}”?'],['ほんとうに かんけいが あるか、きみに きいてから かきたいな。','I’d ask you whether they really belong together before drawing.'],['よく そうぞうしてから はじめよう。','Let’s think about it before we start.']),
 r('feeling-friend',['feeling','person'],'feel',['「{1}」が「{0}」っていう きもちの とき、どう したいか きけたら いいね。','If “{1}” felt “{0}”, I’d like to ask what they wanted.'],['ひとの きもちを かってに きめないように したいな。','I don’t want to decide another person’s feelings for them.'],['やさしく みまもろう。','Let’s be gentle and supportive.']),
 r('feeling-object',['feeling','thing'],'wonder',['「{0}」っていう きもちと「{1}」を つかった えを かんがえたよ。','I imagined a picture using “{1}” and the feeling “{0}”.'],['どんな えに なるかは、きみの そうぞうに まかせたいな。','I’d love to leave what it looks like to your imagination.'],['じゆうに えを かこう。','Let’s draw freely.']),
 r('object-friend',['thing','person'],'plan',['「{1}」が「{0}」を しっているか、きいてみたいな。','I’d like to ask “{1}” whether they know “{0}”.'],['しらなかったら ことばを つたえて、しっていたら はなしを きこう。','If they don’t, we can share the word; if they do, we can listen to their story.'],['おしえあうと たのしいね。','It’s fun to teach each other.']),
 r('trip-three',['place','activity','food'],'plan',['「{0}」へ おでかけする そうぞうの よていを たてたよ。','I planned an imaginary outing to “{0}”.'],['「{1}」の はなしを して、「{2}」で ひとやすみ。どうかな？','We could talk about “{1}”, then take a break for “{2}”. How does that sound?'],['じっさいに いけるかは、また そうだんしよう。','We can discuss later whether the trip is possible.']),
 r('friend-three',['person','place','food'],'plan',['「{0}」と「{1}」で あえたら、どんな おはなしを するかな。','If we met “{0}” at “{1}”, what might we talk about?'],['「{2}」が すきか きいて、すきなものを おしえあいたいな。','We could ask if they like “{2}” and share our favorites.'],['おあいての よていも きこうね。','Let’s ask about their plans, too.']),
 r('story-three',['thing','place','feeling'],'wonder',['「{1}」で「{0}」を みつける、そうぞうの ものがたりを つくろう。','Let’s make an imaginary story about finding “{0}” at “{1}”.'],['しゅじんこうは「{2}」という きもちに なる ばめんが あるんだ。','There’s a scene where the hero feels “{2}”.'],['つづきは きみの そうぞうで いいよ。','You can imagine what happens next.']),
 r('letter-three',['person','feeling','thing'],'plan',['「{0}」に「{1}」っていう きもちを てがみで つたえるなら？','How might we tell “{0}” about the feeling “{1}” in a letter?'],['「{2}」の えを そえたら どんな てがみに なるかな。','What might the letter look like with a picture of “{2}”?'],['あいてを おもって、やさしく かこう。','Let’s write kindly, thinking of them.']),
 // A second and third independent setting for each usable category pairing.
 // Words stay in natural grammatical slots; hypothetical language is explicit.
 r('food-place-shop',['food','place'],'wonder',['「{1}」で「{0}」を みかけたら、どんな おみせか きになるね。','If we saw “{0}” at “{1}”, I’d wonder what kind of shop it was.'],['その ばしょならではの たべものも あるのかな。いつか しりたいな。','I wonder what special local foods there might be.'],['おみやげの はなしも きいてみたい。','I’d love to hear about souvenirs, too.']),
 r('food-place-postcard',['food','place'],'wonder',['「{1}」の えはがきに「{0}」の えも そえたら たのしそう。','A postcard of “{1}” with a picture of “{0}” could be fun.'],['ほんとうに その ばしょに あるかは、あとで しらべてみようね。','We can check later whether the food is really found there.'],['ゆめの はがきと たびの きろくは わけようね。','Let’s keep imaginary postcards separate from real travel records.']),
 r('food-activity-party',['food','activity'],'plan',['「{1}」を たのしんだ ひに、「{0}」の はなしで おちゃかいを したいな。','After a day enjoying “{1}”, let’s have a tea-time chat about “{0}”.'],['きょうの たのしかったことを、ちいさく ひとつずつ はなそう。','We can each share one little good thing from the day.'],['どんな はなしが でるか たのしみ。','I’m looking forward to hearing our stories.']),
 r('food-activity-list',['food','activity'],'plan',['きょうの カードに「{1}」と「{0}」の おやつを かいたら、よていが できそう。','Writing “{1}” and a snack of “{0}” on a card could make a little plan.'],['おなかが すく じかんも、やすむ じかんも わすれないでね。','Let’s leave time to eat and rest as well.'],['できることを ひとつずつ えらぼう。','Let’s choose what we can do one thing at a time.']),
 r('food-person-recipe',['food','person'],'wonder',['「{1}」が「{0}」を たべるとしたら、どんな たべかたが すきかな。','If “{1}” ate “{0}”, I wonder how they might like it.'],['かってに きめずに、すきなものを きいてから よういしたいね。','Let’s ask their preferences before preparing anything.'],['たべられない ものも きいておこう。','Let’s also ask about anything they cannot eat.']),
 r('food-person-invite',['food','person'],'plan',['「{1}」と おやつの そうだんを したら、「{0}」の はなしも したいね。','When chatting with “{1}” about snacks, I’d like to mention “{0}”.'],['それぞれの おすすめを きいて、こんどの たのしみに しよう。','Let’s hear each other’s suggestions and look forward to another day.'],['みんなが たのしい おやつじかんが いいね。','A snack time everyone enjoys would be lovely.']),
 r('food-feeling-note',['food','feeling'],'recall',['「{0}」の ことと「{1}」っていう きもち、どちらも おしえてくれたね。','You taught me both “{0}” and the feeling “{1}”.'],['すきな あじと、そのときの きもちを てちょうに かくのも いいね。','It might be nice to note a taste and the feelings around it in a notebook.'],['ちいさな おもいでが ふえるね。','Little memories will grow.']),
 r('food-feeling-table',['food','feeling'],'feel',['「{1}」っていう きもちの とき、「{0}」の はなしを したら どう かんじるかな。','How might talking about “{0}” feel when someone feels “{1}”?'],['きもちに よって、たべたい ときも、そうでない ときも あるね。','Depending on how we feel, sometimes we want food and sometimes we don’t.'],['そのひの きもちを たいせつにしよう。','Let’s respect how we feel that day.']),
 r('food-object-shop',['food','thing'],'wonder',['そうぞうの おみせで「{0}」の かんばんと「{1}」の えを かざろうか。','Shall we decorate an imaginary shop with a “{0}” sign and a picture of “{1}”?'],['どんな おみせに なるか、ふたりで えを かいてみたいな。','I’d like to draw what sort of shop it might become.'],['ほんとうの おみせとは ちがっても いいね。','It doesn’t need to be like a real shop.']),
 r('food-object-riddle',['food','thing'],'wonder',['こたえが「{0}」の なぞなぞと、「{1}」の なぞなぞを つくろう。','Let’s make riddles whose answers are “{0}” and “{1}”.'],['たべものと もの、それぞれ どんな ヒントに なるかな。','What clues would suit the food and the object?'],['すこしずつ ヒントを だすね。','We can give clues little by little.']),
 r('place-activity-guide',['place','activity'],'plan',['「{0}」の おでかけメモに、「{1}」について きいてみる、と かこうか。','Shall we put “ask about {1}” in our outing notes for “{0}”?'],['できる ばしょか どうか、しっている ひとに きけると いいね。','It would be nice to ask somebody whether it’s a suitable place.'],['あんぜんに たのしめる ほうほうを さがそう。','Let’s find a safe way to enjoy it.']),
 r('place-activity-weather',['place','activity'],'wonder',['「{0}」へ いく ひに あめが ふったら、「{1}」の よていは どうしよう。','If it rains on the day we visit “{0}”, what shall we do about our “{1}” plan?'],['できない ときは また べつの ひに すれば いいね。','If we can’t do it, we can choose another day.'],['よていが かわるのも、たびの ひとつだね。','Changes of plan are part of a trip.']),
 r('place-person-card',['place','person'],'plan',['「{0}」の けしきを かいた カードを「{1}」に おくる そうぞうを したよ。','I imagined sending “{1}” a card with a picture of “{0}”.'],['「{0}」を しっているか、てがみに かいて きいてみたいな。','I’d like to ask in the letter whether they know “{0}”.'],['かえってくる おへんじが たのしみ。','I’d look forward to their reply.']),
 r('place-person-guide',['place','person'],'wonder',['「{1}」が「{0}」へ いくなら、どんな あんないが できるかな。','If “{1}” visited “{0}”, what sort of guide could we give them?'],['ばしょを よく しってから、わかりやすく つたえたいね。','We’d want to know the place well before explaining it.'],['まちがえたら、しらべなおせば いいね。','If we’re mistaken, we can look it up again.']),
 r('place-feeling-postcard',['place','feeling'],'wonder',['「{0}」の えはがきに「{1}」という きもちを えで そえたら？','What if a postcard of “{0}” had a picture of the feeling “{1}”?'],['どんな いろに なるか、きみの そうぞうを ききたいな。','I’d like to hear what colors you imagine.'],['おなじ けしきでも、ひとりずつ みかたが ちがうね。','People can see the same view differently.']),
 r('place-feeling-welcome',['place','feeling'],'feel',['はじめて「{0}」へ いくとき、「{1}」の ような きもちに なることも あるかな。','Might visiting “{0}” for the first time bring a feeling like “{1}”?'],['どんな きもちでも、はなしたくなったら きくよ。','Whatever the feeling, I’ll listen if you want to talk.'],['じぶんの ペースで いこうね。','Go at your own pace.']),
 r('place-thing-exhibit',['place','thing'],'wonder',['「{0}」の そうぞうの はくぶつかんに「{1}」の えを てんじしようか。','Shall we display a picture of “{1}” in an imaginary museum at “{0}”?'],['なまえの かんばんを つくって、どんな せつめいか きめたいね。','Let’s make a label and think about the explanation.'],['ほんとうの てんじとは わけて かんがえようね。','Let’s keep it separate from a real museum exhibit.']),
 r('place-thing-notebook',['place','thing'],'recall',['「{0}」という ばしょと「{1}」という ことば、ふたつ とも おぼえているよ。','I remember the place “{0}” and the word “{1}”.'],['ちずの ページと、はっけんの ページに かいてみたいな。','I’d like to put them on the map page and discovery page.'],['なまえを おぼえるのが たのしいね。','Learning names is fun.']),
 r('activity-person-listen',['activity','person'],'feel',['「{1}」が「{0}」を たのしんでいたら、どんな ところが すきか ききたい。','If “{1}” enjoyed “{0}”, I’d ask what they liked about it.'],['じぶんと ちがう たのしみかたを、まねしてみても いいね。','Trying a different way to enjoy it could be fun.'],['あいての はなしを まず きいてみよう。','Let’s listen to them first.']),
 r('activity-person-invite',['activity','person'],'plan',['「{1}」と「{0}」の じかんを つくるなら、まず よていを きこうね。','If we make time for “{0}” with “{1}”, let’s ask about their schedule first.'],['ひとりでも ふたりでも、たのしめる ほうほうを かんがえよう。','Let’s think of ways to enjoy it alone or together.'],['どちらも じぶんの ペースでね。','Both at their own pace.']),
 r('activity-feeling-diary',['activity','feeling'],'recall',['「{0}」の はなしと「{1}」っていう きもち、てちょうに のこしたいな。','I’d like to note our talk about “{0}” and the feeling “{1}” in our notebook.'],['ほんとうに どんな きもちに なったら、それも かいておこう。','Whatever we actually feel, let’s note that as well.'],['きもちの きろくに、せいかいは ないね。','There’s no one correct feeling.']),
 r('activity-feeling-support',['activity','feeling'],'feel',['「{0}」の さいちゅうに「{1}」っていう きもちが でてきたら、どうしよう。','What if the feeling “{1}” comes up during “{0}”?'],['すこし やすんだり、はなしたり。むりに つづけなくて いいね。','We can rest or talk. We don’t have to force ourselves to continue.'],['じぶんの きもちも たいせつに。','Take care of your own feelings.']),
 r('activity-thing-show',['activity','thing'],'wonder',['「{0}」と「{1}」の ことばを、えの しりとりみたいに つなげられるかな。','Could we connect “{0}” and “{1}” like a chain of drawings?'],['かんけいが なければ、そうぞうの なかで つないでみよう。','If they aren’t related, we can connect them in an imaginary picture.'],['きみの そうぞうを きかせてね。','Tell me what you imagine.']),
 r('activity-thing-notebook',['activity','thing'],'recall',['「{0}」は することの ページ、「{1}」は ものの ページに かこう。','Let’s write “{0}” on the activities page and “{1}” on the things page.'],['ことばの なかまを みつけると、おぼえやすく なりそうだね。','Grouping words might help us remember them.'],['じぶんの ことばちょうを つくろう。','Let’s make our own wordbook.']),
 r('feeling-person-story',['feeling','person'],'wonder',['「{1}」が でてくる ゆめの ものがたりで、「{0}」っていう きもちの ばめんを つくろうか。','In an imaginary story with “{1}”, shall we include a scene with the feeling “{0}”?'],['ほんとうの きもちと おはなしは べつだからね。ゆめの ばめんだよ。','The invented story is separate from their real feelings. It’s make-believe.'],['ものがたりの つづきは じゆうだね。','We can imagine any next part.']),
 r('feeling-person-letter',['feeling','person'],'feel',['「{1}」へ「{0}」という きもちを つたえるなら、どんな ことばが いいかな。','How might we tell “{1}” about the feeling “{0}”?'],['すぐに うまく いえなくても、ちいさな てがみから はじめられるね。','Even if saying it is hard, we could start with a little letter.'],['おもいやりを わすれずにね。','Let’s remember kindness.']),
 r('feeling-thing-draw',['feeling','thing'],'wonder',['「{1}」の えに、「{0}」の きもちを あらわす いろを つけたら？','What if a drawing of “{1}” used colors for the feeling “{0}”?'],['あかでも あおでも、きみが そう かんじる いろなら いいね。','Red or blue, whatever color feels right to you is fine.'],['いろに せいかいは ないよ。','There’s no one correct color.']),
 r('feeling-thing-notebook',['feeling','thing'],'recall',['「{1}」は ものの なまえ、「{0}」は きもちの ことばだったね。','“{1}” was a thing’s name and “{0}” a feeling word.'],['おなじ ことばちょうに、いろんな なかまが いるね。','So many kinds of words belong in our notebook.'],['ことばを だいじに おぼえよう。','Let’s remember them carefully.']),
 r('thing-person-card',['thing','person'],'plan',['「{0}」の えを かいた カードを「{1}」に みせてみたいな。','I’d like to show “{1}” a card with a picture of “{0}”.'],['どんな ことを おもいつくか、はなしを きいてみようね。','Let’s listen to whatever it makes them think of.'],['きみと ちがう かんがえも たのしいね。','Ideas different from yours can be fun too.']),
 r('thing-person-question',['thing','person'],'wonder',['「{1}」に「{0}」の なぞなぞを だしたら、わかるかな。','If we gave “{1}” a riddle about “{0}”, might they figure it out?'],['むずかしかったら、もう ひとつ ヒントを だそう。','If it’s difficult, we can give another clue.'],['こたえを まってあげたいね。','Let’s give them time to answer.']),
 r('museum-three',['thing','place','person'],'wonder',['「{0}」の えを てんじする そうぞうの はくぶつかんを「{1}」に つくったよ。','Imagine a museum at “{1}” displaying a picture of “{0}”.'],['「{2}」に あそびに きてもらうなら、どんな あんないカードが いいかな。','What little guide card could we make if “{2}” visited?'],['ゆめの はくぶつかん、いっしょに かいてみよう。','Let’s draw our make-believe museum together.']),
 r('lesson-three',['activity','person','feeling'],'feel',['「{1}」と「{0}」の はなしを するとしたら、どんな ところから はじめる？','If we talked with “{1}” about “{0}”, where might we start?'],['「{2}」っていう きもちに なることが あったら、おたがいに きけたら いいね。','If the feeling “{2}” ever came up, it would be nice to listen to each other.'],['あいても じぶんも たいせつに しよう。','Let’s care for ourselves and each other.']),
 r('party-three',['food','person','activity'],'plan',['「{2}」を たのしむ じかんを「{1}」と そうだんしたいな。','I’d like to discuss some time for “{2}” with “{1}”.'],['おやつに「{0}」は どうかな。すきか きいてから きめたいね。','How about “{0}” for a snack? Let’s ask whether they like it.'],['むりなく、みんなで たのしめる よていを つくろう。','Let’s make a plan everyone can enjoy.']),
 r('picture-three',['food','thing','feeling'],'wonder',['「{0}」と「{1}」の えに、「{2}」という きもちを あらわす いろを つけよう。','Let’s color pictures of “{0}” and “{1}” to express the feeling “{2}”.'],['おなじ ことばでも、きみと ぼくの えは ちがって いいね。','Even with the same words, our pictures can look different.'],['それぞれの えを ならべてみよう。','Let’s put our pictures side by side.']),
 r('walk-three',['place','thing','activity'],'plan',['「{0}」の ちずを かいて、「{1}」を みつける そうぞうの たびに でよう。','Let’s draw a map of “{0}” and imagine a journey to find “{1}”.'],['とちゅうで「{2}」の はなしも したいな。ほんとうに できるかは しらべてからね。','We might talk about “{2}” on the way. We can check first whether it’s really possible.'],['ゆめの ちずに、あんぜんの しるしも つけよう。','Let’s add safe-route marks to our imaginary map.']),
 r('market-three',['food','place','feeling'],'wonder',['「{1}」で「{0}」の はなしを する ものがたりを そうぞうしたよ。','I imagined a story about talking of “{0}” at “{1}”.'],['しゅじんこうは「{2}」っていう きもちを どんな ことばで つたえるかな。','How might the hero express the feeling “{2}”?'],['ゆめの ものがたりの つづきを かんがえよう。','Let’s imagine the next part of the story.']),
 r('diary-three',['activity','thing','feeling'],'recall',['「{0}」は すること、「{1}」は もの、「{2}」は きもちだったね。','“{0}” was an activity, “{1}” a thing, and “{2}” a feeling.'],['てちょうの みっつの ページに かいて、おぼえておきたいな。','I want to remember them on three pages of our notebook.'],['じぶんの ことばで せつめいできるかな。','Can we explain them in our own words?']),
 r('greeting-three',['place','person','feeling'],'feel',['「{0}」で「{1}」に あう そうぞうを したよ。','I imagined meeting “{1}” at “{0}”.'],['「{2}」という きもちが あるとき、むりをせずに はなせる ばしょが いいね。','When there’s a feeling like “{2}”, somewhere to talk without pressure would be nice.'],['おもいやりのある おはなしに しよう。','Let’s make it a caring conversation.']),
 ...(['food','place','activity','feeling','thing','person'] as const).map((cat,i)=>r(cat+'-compare',[cat,cat],'wonder',
  ([
   ['「{0}」と「{1}」、どちらも おぼえているよ。','I remember both “{0}” and “{1}”.'],
   ['そうぞうの ちずに「{0}」と「{1}」を かいたよ。','I put “{0}” and “{1}” on our imaginary map.'],
   ['「{0}」と「{1}」の じかん、どちらも カレンダーに かけそう。','We could put time for both “{0}” and “{1}” on our calendar.'],
   ['「{0}」っていう きもちと「{1}」っていう きもち、どちらも おぼえたよ。','I remember both the feelings “{0}” and “{1}”.'],
   ['「{0}」と「{1}」の えを ならべてみたいな。','I’d like to put pictures of “{0}” and “{1}” side by side.'],
   ['「{0}」と「{1}」、ふたりの なまえを おぼえているよ。','I remember both names, “{0}” and “{1}”.'],
  ] as Pair[])[i],
  ([
   ['どんな ときに たべたいか、きみに きいてみたいな。','I’d like to hear when you enjoy eating each one.'],
   ['それぞれ どんな ところか はなしが ききたいな。','I would love to hear what each place is like.'],
   ['どちらも じぶんの ペースで できたら いいね。','It would be nice to do both at our own pace.'],
   ['どちらの きもちも、だいじに していいんだね。','It’s okay to treasure both feelings.'],
   ['にているところ、ちがうところ、あるかな。','What might be similar, or different?'],
   ['ひとりひとり、すきなことを きいてみたいな。','I would like to ask what each person enjoys.'],
  ] as Pair[])[i],['きみの はなしを もっと ききたいな。','I’d like to hear more from you.'])),
];
export interface LearnedUse { uses:Record<string,number>; recipes:Record<string,number>; recent:string[] }
export interface LearnedScene {id:string; lines:DialogueLine[]; wordIds:string[]; choices:{id:ReplyId;label:Localized}[]; replies:Record<ReplyId,Localized>}
const stamp=(p:Pair,selected:LearnedWord[])=>words(...p.map(s=>s.replace(/\{(\d)\}/g,(_,i)=>selected[Number(i)].value)) as [string,string]);
const asLine=(v:Localized,speaker:DialogueLine['speaker']='pet',reaction:DialogueLine['reaction']='think'):DialogueLine=>({speaker,text:v,reaction});
const signatures:Record<CharacterId,Record<Recipe['mood'],Pair>>={
 mugi:{plan:['じゅんびの あいだに、ひとやすみも したいな。','I hope preparation includes a little rest.'],recall:['ゆっくり おもいだすと、こころが ぽかぽかする。','Remembering slowly makes me feel warm.'],wonder:['そうぞうするのも、のんびり たのしもう。','Let’s take our time imagining.'],feel:['いっしょに すわって、ちょっと ゆっくりしよう。','Let’s sit and take it easy.']},
 momo:{plan:['よていが ちいさな ものがたりの はじまり みたい！','That plan feels like the start of a little story!'],recall:['おもいでに、ちいさな えを そえたいな。','I’d like to add a little picture to that memory.'],wonder:['あたまの なかに、えが うかんできたよ。','A picture just popped into my head.'],feel:['きもちも いろんな ものがたりに なるね。','Feelings can become all sorts of stories.']},
 sora:{plan:['じゅんびも たのしい はっけんに なりそう！','Getting ready could be a fun discovery too!'],recall:['おぼえた ことから、また はっけんが ふえたよ。','Something I remembered led to another discovery.'],wonder:['じっさいは どうかな。いつか たしかめたいな。','I wonder what it’s really like. Let’s find out someday.'],feel:['きみの はなしを きいたら、また ひとつ わかったよ。','Listening to you helped me understand a little more.']},
 kohaku:{plan:['きみと いっしょなら、すこし ゆうきが でるね。','With you here, I feel a little braver.'],recall:['ちいさな おもいでだけど、たいせつに してる。','It’s a little memory, but I treasure it.'],wonder:['……きみの そうぞうも、きかせて。','…Tell me what you imagine, too.'],feel:['はなさなくても、ここに いてくれると ほっとする。','Even in silence, I’m glad you’re here.']},
 pico:{plan:['では、よていちょうに ちいさな まるを つけます。','I shall mark a little circle in our planner.'],recall:['おもいで、しっかり きろくしてあります。','Memory safely recorded.'],wonder:['はっけんノートに、はてなマークを つけました。','A question mark goes in my discovery journal.'],feel:['こころの ノートに、たいせつな しるしを つけます。','I shall place an important mark in my heart’s notebook.']},
};
// The closing follows the scene's intent rather than reusing a single generic
// affirmation. Per-primary exposure rotation combines these distinct responses
// without claiming that hypothetical plans or memories happened in real life.
const closings:Record<Recipe['mood'],Pair[]>={
 plan:[
 ['よていは、できる ひに すこしずつで いいね。','We can do our plans a little at a time on days that work.'],
 ['そのひの てんきも みながら、きめようか。','Let’s decide once we see the weather that day.'],
 ['ひつような ものは、まえのひに そうだんしよう。','Let’s discuss what we need the day before.'],
 ['ちいさな おたのしみを、ひとつ つくっておこう。','Let’s make one little thing to look forward to.'],
 ['ほかの よていが あったら、あとでも だいじょうぶ。','If we have other plans, later is fine.'],
 ['あしたの じぶんにも、ゆとりを のこしておこう。','Let’s leave some room for tomorrow’s selves.'],
 ['いちばん たのしみな ところから かんがえよう。','Let’s start by thinking of what we look forward to most.'],
 ['ひとりでは きめずに、そうだんして きめようね。','Let’s decide together rather than on our own.'],
 ['よていちょうに ちいさな しるしを つけようかな。','Maybe we can put a little mark in our calendar.'],
 ['とちゅうで かえても いい よていに しよう。','Let’s make a plan we can change along the way.'],
 ['いそがない じかんを、ちゃんと とっておきたいな。','I want to make room for time without rushing.'],
 ['はじめてなら、ちいさな いっぽからで いいね。','For a first try, a little step is enough.'],
 ['たのしみは、まっている あいだも たのしいね。','Looking forward to things is fun in itself.'],
 ['ちがう あんを おもいついたら、きかせてね。','Tell me if you think of another idea.'],
 ['どこで ひとやすみするかも きめておこう。','Let’s also decide where to take a break.'],
 ['むりをせず、ふたりが たのしめる ほうほうに しよう。','Let’s find a way we can both enjoy without pressure.']],
 recall:[
 ['おぼえた ことを、ゆっくり ことばに してみたよ。','I tried putting what I remember into words slowly.'],
 ['もういちど はなすと、ちがう はなしに つながるね。','Talking about it again can lead to another story.'],
 ['なつかしい ことばを、てちょうに かきたいな。','I’d like to write familiar words in our notebook.'],
 ['おぼえている ことと、まだ しらない ことが あるね。','There are things we remember and things we don’t yet know.'],
 ['きみが おしえてくれた じかんも、たいせつに したい。','I treasure the time you spent teaching me.'],
 ['もうすこし しりたい ことが でてきたよ。','Now there’s a little more I want to learn.'],
 ['わすれたら、また ゆっくり おもいだそう。','If we forget, we can slowly remember again.'],
 ['ことばを つかうと、おぼえやすく なるかもね。','Using words might help us remember them.'],
 ['なまえから えが うかぶと、おもしろいね。','It’s fun when a name brings a picture to mind.'],
 ['きょうの はなしも、おもいでに しておこう。','Let’s make today’s conversation a little memory.'],
 ['きみに おしえてもらった ことばは、ぼくの たからもの。','The words you teach me are little treasures.'],
 ['おぼえた ことを ただしく つたえたいな。','I want to share what I remember accurately.'],
 ['なんどでも、ちがう はなしの なかで つかいたいね。','I’d like to use these words in many different conversations.'],
 ['ひとつの ことばから、いろいろ かんがえられるね。','One word can lead to many thoughts.'],
 ['きみの おぼえている ことも、きいてみたいな。','I’d like to hear what you remember, too.'],
 ['もういちど ことばを つかえたのが うれしい。','I’m happy I could use the word again.']],
 wonder:[
 ['ほんとうの ことかは、いつか しらべてみたいな。','Someday I’d like to find out what is really true.'],
 ['こたえが ひとつじゃなくても おもしろいね。','It’s interesting even if there is more than one answer.'],
 ['えに してみたら、また べつの そうぞうが わくかも。','Drawing it might give us another idea.'],
 ['そうぞうの なかなら、ちいさな ぼうけんも できるね。','In imagination, we can go on little adventures.'],
 ['きみは どう かんがえる？ ちがう こたえも いいね。','What do you think? Different answers are welcome.'],
 ['わからない ところが、つぎの はっけんに なるね。','What we don’t know can become our next discovery.'],
 ['ちいさな はてなを ひとつ、てちょうに のこそう。','Let’s leave a little question mark in our notebook.'],
 ['まえから しっている ことでも、べつの みかたが ありそう。','Even familiar things can be seen in another way.'],
 ['ゆめの なかの ことと、ほんとうの ことを わけて たのしもう。','Let’s enjoy imaginary and real things separately.'],
 ['まどを ながめていたら、つづきが うかぶかな。','Maybe looking out the window will give us another idea.'],
 ['あしたになったら、ちがう こたえが うかぶかも。','Tomorrow we may think of a different answer.'],
 ['まずは そうぞうして、むりなら べつの ほうほうを かんがえよう。','Let’s imagine it first and consider another approach if needed.'],
 ['みじかい おはなしに すると、おもしろそう。','It might make a fun little story.'],
 ['しらない ことは、しらないって いっていいね。','It’s okay to say we don’t know something.'],
 ['おたがいの そうぞうを くらべてみたいな。','I’d like to compare what each of us imagines.'],
 ['こんな ちいさな はっけんも、わくわくするね。','Even a little discovery like this feels exciting.']],
 feel:[
 ['ことばだけじゃなく、きもちも たいせつに しようね。','Let’s take care of feelings as well as words.'],
 ['みんながおなじ きもちじゃなくても いいんだよ。','It’s okay if everyone feels differently.'],
 ['おはなしする じかんを、すこし とっておこう。','Let’s save a little time for talking.'],
 ['きもちを はなすのに、じょうずじゃなくても いいね。','We don’t have to be good at talking about feelings.'],
 ['きみの ぺースで、ゆっくり きかせて。','Tell me at your own pace.'],
 ['こころの いろは、そのひごとに かわっても いいね。','The colors of our feelings can change from day to day.'],
 ['ことばを えらぶとき、あいての ことも おもいたいな。','I want to think of the other person as I choose my words.'],
 ['なんでも ひとりで きめなくて いいよ。','We don’t have to decide everything alone.'],
 ['はなしがおわったら、ひとやすみしようか。','Shall we rest a little after chatting?'],
 ['にっこりできる ときも、そうじゃない ときも あるね。','Some days we can smile, and some we cannot.'],
 ['だれかと はなすと、きもちが すこし ほどけることもある。','Sometimes talking to someone gently untangles our feelings.'],
 ['おたがいの はなしを、さいごまで きいてみよう。','Let’s listen to each other all the way through.'],
 ['ちいさな ありがとうも、だいじに したいな。','I want to cherish little thank-yous.'],
 ['おなじ おへやで ゆっくり するだけでも いいね。','It’s lovely even just relaxing together in the same room.'],
 ['おもいやりは、あわてない ことから はじまるかもね。','Perhaps kindness begins with not rushing.'],
 ['また はなしたい ときには、いつでも きかせてね。','Whenever you want to talk again, I’m here.']],
};
const npcLines:Record<NpcId,Record<Recipe['mood'],Pair>>={
 bakery:{plan:['おみせでも じゅんびは たいせつだよ。たのしみだね。','Preparation matters at the bakery too. That sounds lovely.'],recall:['おぼえた ことを はなしてくれて ありがとう。','Thank you for sharing what you remembered.'],wonder:['そうぞうする じかんも たのしいね。','It is fun to imagine, isn’t it?'],feel:['おはなししながら、ひとやすみしていってね。','Take a little rest here while we talk.']},
 florist:{plan:['おでかけの よていに、ちいさな おはなも いいね。','A little flower might be nice for your plans.'],recall:['おぼえていて くれたんだね。すてきだ。','You remembered! That’s lovely.'],wonder:['いろんな そうぞうが、はなたばみたいに まとまりそうだね。','Our ideas might come together like a bouquet.'],feel:['おはなを ながめながら、ゆっくり はなそう。','Let’s talk slowly while we look at the flowers.']},
 station:{plan:['よていを たてるのは たのしいね。むりのない たびに しよう。','Planning is fun. Take your time on your travels.'],recall:['おぼえた ことばを もって、また あそびに おいで。','Bring those remembered words and visit again.'],wonder:['おもしろい そうぞうだね。まちにも いろんな はっけんが あるよ。','Interesting idea. Our town has many discoveries, too.'],feel:['そういう はなしを きけて うれしいよ。ここで ひとやすみね。','I’m glad to hear you talk about that. Rest here a while.']},
};
/** Select the least-used vocabulary first, use 2–3 matching slots when available,
 * and rotate recipes independently from words. History remains bounded. */
export function learnedScene(vocabulary:LearnedWord[], history:LearnedUse, hero:CharacterId, turn:number, room:RoomId, npc?:NpcId):LearnedScene|undefined {
 const available=vocabulary.filter(w=>suitableWord(w.value,w.reading||''));
 if(!available.length)return;
 const rank=(w:LearnedWord)=>Object.hasOwn(history.uses,w.id)?history.uses[w.id]:0;
 const ordered=available.map((w,i)=>({w,i:(i+available.length-(turn%available.length))%available.length})).sort((a,b)=>rank(a.w)-rank(b.w)||a.i-b.i).map(x=>x.w);
 const primary=ordered[0];
 const targetSlots=[3,2,3,2,1][rank(primary)%5];
 const roomBias=['sunroom','tatami','loft','seaside','forest','atelier','rainy','attic'].indexOf(room);
 const candidates=LEARNED_RECIPES.flatMap((recipe,index)=>{
  const at=recipe.slots.indexOf(primary.category);if(at<0)return [];
  const chosen:LearnedWord[]=[];chosen[at]=primary;
  for(let i=0;i<recipe.slots.length;i++){
   if(i===at)continue;const word=ordered.find(w=>w.category===recipe.slots[i]&&!chosen.some(c=>c?.id===w.id));if(!word)return [];chosen[i]=word;
  }
  const recentWindow=history.recent.slice(-24);const recent=recentWindow.lastIndexOf(recipe.id);
  // Variety first; larger scenes are favored when all matching slots exist.
  const weight=(recent<0?1000:100-recentWindow.length+recent*-1)+(3-Math.abs(recipe.slots.length-targetSlots))*75+recipe.slots.length*5 -(history.recipes[recipe.id]||0)*20 -(chosen.reduce((n,w)=>n+rank(w),0)/chosen.length)*3;
  return [{recipe,chosen,weight,tie:(index+LEARNED_RECIPES.length-(turn*13+roomBias*7+(npc?['bakery','florist','station'].indexOf(npc)*9:0))%LEARNED_RECIPES.length)%LEARNED_RECIPES.length}];
 }).sort((a,b)=>b.weight-a.weight||a.tie-b.tie);
 const pick=candidates[0];if(!pick)return;
 const {recipe,chosen}=pick;
 const lines=[asLine(stamp(recipe.lines[0],chosen)),...(npc?[asLine(words(...npcLines[npc][recipe.mood]),'npc','happy')]:[]),
 asLine(stamp(recipe.lines[1],chosen),'pet','happy'),asLine(words(...closings[recipe.mood][(Math.floor(rank(primary)/7)+turn+roomBias*3)%closings[recipe.mood].length]),'pet','happy'),asLine(words(...signatures[hero][recipe.mood]),'pet','happy')];
 const replyText=stamp(recipe.reply,chosen);
 const kind:Record<Recipe['mood'],Pair>={plan:['よていが かわっても、たのしめる ほうほうを さがそうね。','If the plan changes, we can find another way to enjoy it.'],recall:['また おもいだせるように、てちょうに のこしておこうかな。','Maybe I’ll leave a note so we can remember it again.'],wonder:['そういう かんがえも あるね。きみの そうぞうを きけて うれしい。','That’s another way to think about it. I’m glad to hear your imagination.'],feel:['うん。きもちを わかろうと してくれるのが うれしい。','Mm. Thank you for trying to understand those feelings.']};
 const playful:Record<Recipe['mood'],Pair>={plan:['よていの さいごに、ちいさな おたのしみを つけたそうか。','Shall we add one little surprise to the end of our plans?'],recall:['おもいでの ページに へんてこな えも つけちゃおう。','Let’s add a funny little drawing to our memory page.'],wonder:['そうぞうの なかなら、へんてこな こたえも ありだね！','In our imaginations, silly answers are welcome too!'],feel:['じゃあ、きもちの えに ちいさな ほしを つけてみよう。','Let’s draw little stars on our picture of feelings.']};
 return {id:recipe.id,wordIds:chosen.map(w=>w.id),lines,
  choices:[{id:'curious',label:words('もっと ききたい','Tell me more')},{id:'kind',label:words('うん、いいね','That sounds nice')},{id:'playful',label:words('いっしょに かんがえよう','Let’s imagine it together')}],
  replies:{curious:replyText,kind:words(...kind[recipe.mood]),playful:words(...playful[recipe.mood])}};
}
export function recordScene(history:LearnedUse, scene:LearnedScene):LearnedUse {
 const uses=Object.fromEntries([...Object.entries(history.uses),...scene.wordIds.map(id=>[id,Math.min(1000000,(Object.hasOwn(history.uses,id)?history.uses[id]:0)+1)])]);
 return {uses,recipes:{...history.recipes,[scene.id]:Math.min(1000000,(history.recipes[scene.id]||0)+1)},recent:[...history.recent,scene.id].slice(-96)};
}

