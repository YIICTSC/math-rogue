import {residentSeasonalLine} from './residentSeasonalLines';
import {ISLAND_RESIDENT_WAVE_EIGHT,islandWaveEightReadSubject} from './islandResidentWaveEight';
import {ISLAND_RESIDENT_WAVE_SEVEN} from './islandResidentWaveSeven';
import {ISLAND_RESIDENT_WAVE_SIX,islandWaveSixReadSubject} from './islandResidentWaveSix';
import {ISLAND_RESIDENT_WAVE_FIVE} from './islandResidentWaveFive';
import {ISLAND_RESIDENT_WAVE_FOUR} from './islandResidentWaveFour';
import {residentLifeHash,type ResidentLifeContext} from './residentLifeContext';
import type { ResidentId } from './friendshipCatalog';
import {residentDailyScene} from './residentDailyScenes';

// Japanese subtitle, kana subtitle with normal spelling, English subtitle.
type Line = readonly [ja:string,kana:string,en:string];
const personalTopics=(npc:(typeof ISLAND_RESIDENT_WAVE_FOUR|typeof ISLAND_RESIDENT_WAVE_FIVE|typeof ISLAND_RESIDENT_WAVE_SIX|typeof ISLAND_RESIDENT_WAVE_SEVEN|typeof ISLAND_RESIDENT_WAVE_EIGHT)[number]):readonly [Line,Line]=>
 [[npc.greet,npc.lines[0][0],npc.lines[0][1]],[npc.chat,npc.lines[1][0],npc.lines[1][1]]];
const topics = {

  komugi:[
    ['花びらの形、島の地図みたいに見えてきた！','はなびらの かたち、しまの ちずみたいに みえてきた！','This petal is starting to look like a map of the island!'],
    ['曲がった茎も好き。花束にすると、みんな違う方を向くでしょ？','まがった くきも すき。はなたばに すると、みんな ちがう ほうを むくでしょ？','I like crooked stems. In a bouquet they all point different ways!']],
  yuzuha:[
    ['橋を渡る足音って、ひとりずつ違うんだよ。','はしを わたる あしおとって、ひとりずつ ちがうんだよ。','Everyone sounds a little different crossing the bridge.'],
    ['橋の真ん中で止まると、水の音が両側から聞こえるよ。','はしの まんなかで とまると、みずの おとが りょうがわから きこえるよ。','Stop halfway across the bridge and you can hear water on both sides.']],
  mameta:[
    ['小さい石があると、工作台のぐらつきが止まるんだ。','ちいさい いしが あると、こうさくだいの ぐらつきが とまるんだ。','A tiny stone can stop a workbench from wobbling.'],
    ['切れ端も取っておく。次の工作でそいつが主役かもな。','きれはしも とっておく。つぎの こうさくで そいつが しゅやくかもな。','I keep the offcuts. One might be the star of the next build.']],
  shion:[
    ['浜の貝がらで海の顔を作ったよ。口だけ波に持っていかれた！','はまの かいがらで うみの かおを つくったよ。くちだけ なみに もっていかれた！','I made a face out of shells. The waves stole its mouth!'],
    ['どの波が一番大きいか、音だけで当てっこしよう！','どの なみが いちばん おおきいか、おとだけで あてっこしよう！','Let’s guess the biggest wave by sound alone!']],
  shizuku:[
    ['濡れた流木も、乾くと少し明るい色になるよ。','ぬれた りゅうぼくも、かわくと すこし あかるい いろに なるよ。','Wet driftwood gets a little lighter as it dries.'],
    ['ふたまたの流木を見つけたよ。島に帰ってきた鳥みたい。','ふたまたの りゅうぼくを みつけたよ。しまに かえってきた とりみたい。','I found a forked bit of driftwood. It looks like a bird returning home.']],
  natsume:[
    ['木の実を机に並べたら、ちっちゃな楽隊ができた！','きのみを つくえに ならべたら、ちっちゃな がくたいが できた！','I lined up nuts on my desk and made a tiny marching band!'],
    ['転がる向きで木の実の形が分かるよ。まっすぐ行くか、見てて！','ころがる むきで きのみの かたちが わかるよ。まっすぐ いくか、みてて！','How a nut rolls tells you its shape. Watch if this one goes straight!']],
  kokage:[
    ['夜にも見つけやすい形を、帰り道の目印にするといい。','よるにも みつけやすい かたちを、かえりみちの めじるしに すると いい。','For a landmark on the way home, choose a shape you can spot at night.'],
    ['地図の余白に、見つけた音を書いたらどうだろう。','ちずの よはくに、みつけた おとを かいたら どうだろう。','What if we wrote the sounds we found in the margins of the map?']],
  azuki:[
    ['短い花も、背の低い瓶に入れると顔がよく見えるよ。','みじかい はなも、せの ひくい びんに いれると かおが よく みえるよ。','You can see a short flower’s face better in a low jar.'],
    ['花を色の順に並べたら、小さな虹みたいになったの。','はなを いろの じゅんに ならべたら、ちいさな にじみたいに なったの。','I arranged the flowers by color and made a tiny rainbow.']],
  takumi:[
    ['小さな板でも、二枚ずらせば丈夫な継ぎ目ができるぞ。','ちいさな いたでも、にまい ずらせば じょうぶな つぎめが できるぞ。','Even short planks make a sturdy joint if you stagger them.'],
    ['作った棚を揺すってみた。音がしないのが一番いい音だ。','つくった たなを ゆすって みた。おとが しないのが いちばん いい おとだ。','I shook the shelf I built. No sound was the best sound.']],
  mizuame:[
    ['水たまりのしずく、輪っかが壁まで届いたよ！','みずたまりの しずく、わっかが かべまで とどいたよ！','A drop hit the puddle and its ripple reached the wall!'],
    ['水に映る丸い雲、なんだかぼくに似てる気がする。','みずに うつる まるい くも、なんだか ぼくに にてる きが する。','I think the round clouds in the reflection look like me.']],
  komore:[
    ['木の影ばかり見ていたら、影の先にも草があると気づいたよ。','きの かげばかり みていたら、かげの さきにも くさが あると きづいたよ。','I watched a tree shadow long enough to notice the grass past its tip.'],
    ['葉の裏をよく見ると、小さな道がいくつも分かれてるね。','はの うらを よく みると、ちいさな みちが いくつも わかれてるね。','Look under a leaf and you’ll find little roads branching off.']],
  chokora:[
    ['小さな明かりを集めたら、島から星に手紙が出せそう！','ちいさな あかりを あつめたら、しまから ほしに てがみが だせそう！','If we gather enough little lights, maybe we can send the stars a letter!'],
    ['薄い布越しに見ると、明かりが綿あめみたいに広がるよ。','うすい ぬのごしに みると、あかりが わたあめみたいに ひろがるよ。','Through a thin cloth the light spreads out like cotton candy.']],
  sango:[
    ['砂についた足あとも、波が消す前に眺めると面白いよ。','すなに ついた あしあとも、なみが けす まえに ながめると おもしろいよ。','Footprints are worth a look before the waves wipe them away.'],
    ['貝のしまを数えていたら、ひと息つくのを忘れていたよ。','かいの しまを かぞえていたら、ひといき つくのを わすれていたよ。','I was so busy counting stripes on the shell I forgot to rest.']],
  kinari:[
    ['明るい糸を一本だけ入れると、布がぱっと目を覚ますよ。','あかるい いとを いっぽんだけ いれると、ぬのが ぱっと めを さますよ。','One bright thread can wake up the whole cloth.'],
    ['ほどいた糸も、色ごとに巻くと次の模様が浮かんでくるの。','ほどいた いとも、いろごとに まくと つぎの もようが うかんでくるの。','Wind unraveled threads by color and the next pattern comes to mind.']],
  suzuna:[
    ['二音だけで島の歌を作れるかな。ほら、今のところ歌って！','におんだけで しまの うたを つくれるかな。ほら、いまの ところ うたって！','Could we write an island song with only two notes? Sing that part back!'],
    ['音を止めたところに、島の音が入ってくるんだ。','おとを とめた ところに、しまの おとが はいってくるんだ。','The island’s own sounds sneak in wherever we leave a pause.']],
  tsumugi:[
    ['外した部品を並べて絵を描くと、戻す順番が分かるぞ。','はずした ぶひんを ならべて えを かくと、もどす じゅんばんが わかるぞ。','Draw the parts you take out so you know how to put them back.'],
    ['直した跡も残そう。次に直すときの目印になるから。','なおした あとも のこそう。つぎに なおす ときの めじるしに なるから。','Leave the repair visible. It’ll be a clue for whoever fixes it next.']],
  akane:[
    ['同じ赤でも、白い紙と茶色い紙で違って見えるんだ！','おなじ あかでも、しろい かみと ちゃいろい かみで ちがって みえるんだ！','The same red looks different on white paper and brown paper!'],
    ['絵の具を洗った水が、今日いちばん好きな色になっちゃった。','えのぐを あらった みずが、きょう いちばん すきな いろに なっちゃった。','The water I rinsed my brushes in turned my favorite color of the day.']],
  rakka:[
    ['砂の上だと、足音が先に眠るみたいに静かになるね。','すなの うえだと、あしおとが さきに ねむるみたいに しずかに なるね。','Footsteps get so quiet on sand it’s like they fall asleep first.'],
    ['道の広さを、歩幅じゃなくて腕を広げて比べてみたよ。','みちの ひろさを、ほはばじゃなくて うでを ひろげて くらべてみたよ。','I tried comparing paths with outstretched arms instead of counting steps.']],
  kirari:[
    ['水位の線を引いたら、波が消してまた書いての繰り返し！','すいいの せんを ひいたら、なみが けして また かいての くりかえし！','I mark the waterline; the waves erase it; we start all over!'],
    ['桟橋の旗と水面の模様、どっちが先に風向きを教えてくれるかな？','さんばしの はたと すいめんの もよう、どっちが さきに かざむきを おしえてくれるかな？','Which tells us the wind turned first: the pier flag or the ripples?']],
  kohaku:[
    ['先に使う荷物を一番上に。旅の途中で迷ったとき助かるぞ。','さきに つかう にもつを いちばん うえに。たびの とちゅうで まよった とき たすかるぞ。','Pack what you need first at the top. You’ll be glad if you get lost.'],
    ['道しるべを置くなら、地図より旅人の目で見ないとな。','みちしるべを おくなら、ちずより たびびとの めで みないとな。','When placing a sign, look through a traveler’s eyes, not at your map.']],
  tsubame:[
    ['同じ合図でも風上と風下で届き方が違ったよ！','おなじ あいずでも かざかみと かざしもで とどきかたが ちがったよ！','The same call carried differently upwind and downwind!'],
    ['いち、にで声を出そう。ずらすと遠くで聞こえるかも。','いち、にで こえを だそう。ずらすと とおくで きこえるかも。','Let’s call on one and two. Maybe taking turns will carry farther.']],
  sumire:[
    ['指で土をつまむと、同じ色でも乾き方の違いが分かるね。','ゆびで つちを つまむと、おなじ いろでも かわきかたの ちがいが わかるね。','Pinch the soil and you can feel differences in moisture even when the colors match.'],
    ['石の下の土だけ、ずっと冷たかった。小さな日陰ってすごい。','いしの したの つちだけ、ずっと つめたかった。ちいさな ひかげって すごい。','The soil under a stone stayed cool. Amazing what a little shade can do.']],
  hotaru:personalTopics(ISLAND_RESIDENT_WAVE_FOUR[0]),
  ito:personalTopics(ISLAND_RESIDENT_WAVE_FOUR[1]),
  kanata:personalTopics(ISLAND_RESIDENT_WAVE_FOUR[2]),
  wakaba:personalTopics(ISLAND_RESIDENT_WAVE_FOUR[3]),
  koyomi:personalTopics(ISLAND_RESIDENT_WAVE_FOUR[4]),
  tsugumi:personalTopics(ISLAND_RESIDENT_WAVE_FOUR[5]),
  iroha:personalTopics(ISLAND_RESIDENT_WAVE_FIVE[0]),
  uzune:personalTopics(ISLAND_RESIDENT_WAVE_FIVE[1]),
  minamo:personalTopics(ISLAND_RESIDENT_WAVE_FIVE[2]),
  ibuki:personalTopics(ISLAND_RESIDENT_WAVE_FIVE[3]),
  kasane:personalTopics(ISLAND_RESIDENT_WAVE_FIVE[4]),
  tsuzura:personalTopics(ISLAND_RESIDENT_WAVE_FIVE[5]),
  tsunogi:personalTopics(ISLAND_RESIDENT_WAVE_FIVE[6]),
  mashiro:personalTopics(ISLAND_RESIDENT_WAVE_FIVE[7]),
  ayame:personalTopics(ISLAND_RESIDENT_WAVE_SIX[0]),
  kaede:personalTopics(ISLAND_RESIDENT_WAVE_SIX[1]),
  oribe:personalTopics(ISLAND_RESIDENT_WAVE_SIX[2]),
  miharu:personalTopics(ISLAND_RESIDENT_WAVE_SIX[3]),
  nagiha:personalTopics(ISLAND_RESIDENT_WAVE_SIX[4]),
  hirune:personalTopics(ISLAND_RESIDENT_WAVE_SIX[5]),
  asabo:personalTopics(ISLAND_RESIDENT_WAVE_SIX[6]),
  tomoru:personalTopics(ISLAND_RESIDENT_WAVE_SIX[7]),
  chisato:personalTopics(ISLAND_RESIDENT_WAVE_SEVEN[0]),
  fuuta:personalTopics(ISLAND_RESIDENT_WAVE_SEVEN[1]),
  itsuha:personalTopics(ISLAND_RESIDENT_WAVE_SEVEN[2]),
  kureha:personalTopics(ISLAND_RESIDENT_WAVE_SEVEN[3]),
  naoru:personalTopics(ISLAND_RESIDENT_WAVE_SEVEN[4]),
  makina:personalTopics(ISLAND_RESIDENT_WAVE_SEVEN[5]),
  shigure:personalTopics(ISLAND_RESIDENT_WAVE_SEVEN[6]),
  chidori:personalTopics(ISLAND_RESIDENT_WAVE_SEVEN[7]),
  isana:personalTopics(ISLAND_RESIDENT_WAVE_EIGHT[0]),
  hiyori:personalTopics(ISLAND_RESIDENT_WAVE_EIGHT[1]),
  nobara:personalTopics(ISLAND_RESIDENT_WAVE_EIGHT[2]),
  susuki:personalTopics(ISLAND_RESIDENT_WAVE_EIGHT[3]),
  tsukushi:personalTopics(ISLAND_RESIDENT_WAVE_EIGHT[4]),
  hibiki:personalTopics(ISLAND_RESIDENT_WAVE_EIGHT[5]),
  aoba:personalTopics(ISLAND_RESIDENT_WAVE_EIGHT[6]),
  amane:personalTopics(ISLAND_RESIDENT_WAVE_EIGHT[7]),
} satisfies Record<ResidentId,readonly [Line,Line]>;

const seasons = {
  spring:[
    ['春の芽がふくらんできたね。','はるの めが ふくらんできたね。','The spring buds are swelling.'],
    ['春って、昨日の景色に新しい色が増えるね。','はるって、きのうの けしきに あたらしい いろが ふえるね。','Spring adds a new color to yesterday’s view.']],
  summer:[
    ['夏の島、日なたと木陰で別の世界みたい。','なつの しま、ひなたと こかげで べつの せかいみたい。','In summer, sun and shade feel like different islands.'],
    ['夏の風、海の方から来ると涼しいね。','なつの かぜ、うみの ほうから くると すずしいね。','Summer breezes are cool when they come from the sea.']],
  autumn:[
    ['秋の色が一日ずつ濃くなるね。','あきの いろが いちにちずつ こくなるね。','The autumn colors deepen a little each day.'],
    ['秋の落ち葉、踏むたび音が違うね。','あきの おちば、ふむたび おとが ちがうね。','In autumn, every leaf makes a different sound underfoot.']],
  winter:[
    ['冬の風が通ると、島の音が澄んで聞こえるね。','ふゆの かぜが とおると、しまの おとが すんで きこえるね。','When a winter wind passes, the island sounds clearer.'],
    ['冬の朝晩、手をこすると少しほっとするね。','ふゆの あさばん、てを こすると すこし ほっとするね。','Rubbing your hands warms them up on winter mornings and evenings.']],
} satisfies Record<ResidentLifeContext['season'],readonly [Line,Line]>;

const weather = {
  clear: [
    ['空が澄んでいて、遠くまで見えるね。','そらが すんでいて、とおくまで みえるね。','The clear sky lets you see a long way.'],
    ['雲の切れ間が広いと、島がのびのびして見えるね。','くもの きれまが ひろいと、しまが のびのびして みえるね。','The island feels wide open under a clear sky.']],
  cloudy: [
    ['雲が光をやわらかくしてくれてるね。','くもが ひかりを やわらかく してくれてるね。','The clouds make the light soft.'],
    ['雲がゆっくり流れてるね。','くもが ゆっくり ながれてるね。','The clouds are drifting along slowly.']],
  rain: [
    ['雨粒の音、場所によって違うね。','あまつぶの おと、ばしょに よって ちがうね。','Raindrops sound different from one spot to the next.'],
    ['雨の日って、島の色がひときわ濃く見えるね。','あめの ひって、しまの いろが ひときわ こく みえるね。','The island’s colors look richer in the rain.']],
  snow: [
    ['雪の粒、手の上だとすぐ水に戻るね。','ゆきの つぶ、ての うえだと すぐ みずに もどるね。','Snowflakes turn right back to water in your palm.'],
    ['雪が降ると、少し離れた足音が急に遠くなるね。','ゆきが ふると、すこし はなれた あしおとが きゅうに とおくなるね。','When it snows, even nearby footsteps sound distant.']],
} satisfies Record<ResidentLifeContext['weather'],readonly [Line,Line]>;

const times = {
  morning:['おはよう。','おはよう。','Morning.'],
  afternoon:['こんにちは。','こんにちは。','Hello.'],
  evening:['そろそろ日が暮れるね。','そろそろ ひが くれるね。','It’s getting toward sunset.'],
  night:['こんばんは。','こんばんは。','Good evening.'],
} satisfies Record<ResidentLifeContext['time'],Line>;

const moods = {
  bright:['今日はなんだかいい気分。','きょうは なんだか いい きぶん。','I’m in a good mood today.'],
  curious:['今日は新しい発見がありそう。','きょうは あたらしい はっけんが ありそう。','I have a feeling I’ll discover something new today.'],
  quiet:['今日はちょっと静かに過ごしたいな。','きょうは ちょっと しずかに すごしたいな。','I feel like having a quiet day.'],
  tired:['今日はのんびりいこう。','きょうは のんびり いこう。','Let’s take it easy today.'],
} satisfies Record<ResidentLifeContext['mood'],Line>;

export type ResidentLifeUtterance = Readonly<{ja:string;kana:string;english:string;reading:string}>;
export type ResidentLifeDialogue = ResidentLifeUtterance & Readonly<{turns:readonly ResidentLifeUtterance[]}>;
export function islandResidentLifeDialogue(seed:string,id:string,context:ResidentLifeContext):ResidentLifeDialogue|undefined {
  if(!Object.hasOwn(topics,id))return;
  const personality=residentLifeHash(seed+'|'+id);
  const dayVariant=(context.day+personality)%2;
  const phaseOffset=context.time==='morning'||context.time==='evening'?0:1;
  const topic=topics[id as ResidentId][(dayVariant+phaseOffset)%2];
  const scene=residentDailyScene(seed,id as ResidentId,context)??residentSeasonalLine(seed,id,context);
  const parts=[times[context.time],seasons[context.season][dayVariant],weather[context.weather][dayVariant],moods[context.mood]];
  const all=[...parts,scene??topic];
  // Preserve the authored units across languages; translations may contain
  // different punctuation, so do not align them by splitting a display string.
  const pronounce=(line:string)=>line.replace(/(こんにちは|こんばんは|きょうは)/g,word=>word.slice(0,-1)+'わ').replace(/(ひも|はち|なか|ひに)は、/g,'$1わ、').replace(/を/g,'お');
  const waveReading=(reading:string)=>ISLAND_RESIDENT_WAVE_EIGHT.some(npc=>npc.id===id)?islandWaveEightReadSubject(reading):ISLAND_RESIDENT_WAVE_SIX.some(npc=>npc.id===id)?islandWaveSixReadSubject(reading):reading;
  const turns=all.map((part,index)=>({ja:part[0],kana:part[1],english:part[2],reading:waveReading(index===parts.length&&scene?.[3]?scene[3]:pronounce(part[1]))}));
  return {ja:turns.map(line=>line.ja).join(''),kana:turns.map(line=>line.kana).join(''),english:turns.map(line=>line.english).join(' '),reading:turns.map(line=>line.reading).join(''),turns};
}
