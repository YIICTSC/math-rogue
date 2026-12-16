import {residentLifeHash,type ResidentLifeContext} from './residentLifeContext';
import type {ISLAND_RESIDENT_WAVE_EIGHT} from './islandResidentWaveEight';

type NewResident=(typeof ISLAND_RESIDENT_WAVE_EIGHT)[number]['id'];
type ContextKey='season'|'weather'|'time'|'mood';
type RequiredContext=Readonly<Partial<Pick<ResidentLifeContext,ContextKey>>>;
/** Caption, phonetic caption, translation, and optional explicit spoken Japanese. */
export type ResidentSeasonalLine=readonly [ja:string,kana:string,en:string,reading?:string];
type Moment=Readonly<{when:RequiredContext;variants:readonly [ResidentSeasonalLine,ResidentSeasonalLine]}>;
const moment=(when:RequiredContext,...variants:Moment['variants']):Moment=>({when,variants});

/** Local observations only: this catalogue has no state, rewards or quest triggers.
 * Each resident's first applicable context takes precedence if seasons and weather overlap.
 */
const moments={
 isana:[
  moment({season:'summer',time:'morning'},
   ['桟橋の下まで光が届いて、波が網の模様に見えた。','さんばしの したまで ひかりが とどいて、なみが あみの もように みえた。','Light reached under the pier and made the waves look like a net.'],
   ['波の間に一瞬だけ、水底の小石が見えたよ。','なみの あいだに いっしゅんだけ、みずぞこの こいしが みえたよ。','For a moment between waves, I could see the pebbles on the bottom.']),
  moment({weather:'rain',mood:'quiet'},
   ['くいの影に入った波だけ、丸い輪をつくらなかった。','くいの かげに はいった なみだけ、まるい わを つくらなかった。','Only the waves behind the piling failed to form round ripples.'],
   ['桟橋に立つより、軒下からのほうが雨の筋が見えた。','さんばしに たつより、のきしたからの ほうが あめの すじが みえた。','The streaks of rain were clearer from under the eaves than out on the pier.']),
 ],
 hiyori:[
  moment({season:'spring',time:'morning'},
   ['低い枝に朝露が残ってる。上の枝は先に乾いたみたい。','ひくい えだに あさつゆが のこってる。うえの えだは さきに かわいた みたい。','Dew is still on the low branches. The upper ones seem to have dried first.','ひくい えだに あさつゆが のこってる。うえの えだわ さきに かわいた みたい。'],
   ['昨日は丸まっていた葉っぱが、今朝は手のひらみたいに開いた。','きのうは まるまって いた はっぱが、けさは てのひらみたいに ひらいた。','A leaf that was curled up yesterday opened like a palm this morning.','きのうわ まるまって いた はっぱが、けさわ てのひらみたいに ひらいた。']),
  moment({weather:'cloudy',mood:'curious'},
   ['からっぽのかごを二つ重ねたら、底で影が交差していた。','からっぽの かごを ふたつ かさねたら、そこで かげが こうさ していた。','I stacked two empty baskets and their shadows crossed at the bottom.'],
   ['雲で影がうすいと、葉っぱの細いすじがよく見える。','くもで かげが うすいと、はっぱの ほそい すじが よく みえる。','Cloud-softened shadows make the tiny leaf veins easier to see.']),
 ],
 nobara:[
  moment({season:'autumn',time:'afternoon'},
   ['落ち葉の色をまねして、旗に三色の糸を通したよ。','おちばの いろを まねして、はたに さんしょくの いとを とおしたよ。','I threaded three leaf colors through the flag.'],
   ['橙色の糸に茶色を一本足すと、ぐっと秋らしく見えた。','だいだいいろの いとに ちゃいろを いっぽん たすと、ぐっと あきらしく みえた。','One brown thread against the orange made it look much more like autumn.']),
  moment({weather:'rain',mood:'curious'},
   ['濡れた旗を干したら、乾いた端だけ先に色が明るくなった。','ぬれた はたを ほしたら、かわいた はしだけ さきに いろが あかるく なった。','I hung up the wet flag and saw the edge brighten as it dried.'],
   ['雨粒が縫い目を伝って、下の角から一粒ずつ落ちてるよ。','あまつぶが ぬいめを つたって、したの かどから ひとつぶずつ おちてるよ。','Raindrops follow the seam and fall one by one from the lower corner.']),
 ],
 susuki:[
  moment({season:'winter',weather:'snow'},
   ['雪のふかいところだけ、歩いた音がぼそっと聞こえた。','ゆきの ふかい ところだけ、あるいた おとが ぼそっと きこえた。','Only the deeper snow muffled the sound of my steps.'],
   ['足跡のへこみに新しい雪が落ちて、角から少しずつ消えていった。','あしあとの へこみに あたらしい ゆきが おちて、かどから すこしずつ きえて いった。','New snow fell into the footprints and softened the corners first.']),
  moment({weather:'clear',time:'evening'},
   ['桟橋の板の線を横切って、長い影が海まで伸びていた。','さんばしの いたの せんを よこぎって、ながい かげが うみまで のびて いた。','A long shadow crossed the pier boards and stretched to the sea.'],
   ['先が丸い枝なのに、桟橋に落ちた影は細くとがっていた。','さきが まるい えだなのに、さんばしに おちた かげは ほそく とがって いた。','That branch has a rounded tip, but its shadow on the pier came to a point.','さきが まるい えだなのに、さんばしに おちた かげわ ほそく とがって いた。']),
 ],
 tsukushi:[
  moment({season:'autumn',time:'evening'},
   ['透かして見ると、葉っぱの赤いところだけ光がにじんだ。','すかして みると、はっぱの あかい ところだけ ひかりが にじんだ。','Holding the leaf up to the light, only the red parts seemed to glow.'],
   ['明るい窓辺から木陰に戻ると、同じ葉が別の色に見えた。','あかるい まどべから こかげに もどると、おなじ はが べつの いろに みえた。','Back in the shade, the leaf looked like a different color than by the window.']),
  moment({weather:'rain',mood:'quiet'},
   ['葉を傾けたら、雨粒がすじの間をするっとすべった。','はを かたむけたら、あまつぶが すじの あいだを するっと すべった。','When I tilted a leaf, a raindrop slipped between its veins.'],
   ['大きな葉の下に立つと、落ちるしずくが一つずつ聞こえた。','おおきな はの したに たつと、おちる しずくが ひとつずつ きこえた。','Standing beneath a big leaf, I heard the drops one at a time.']),
 ],
 hibiki:[
  moment({weather:'clear',time:'afternoon'},
   ['短い影を目印にしたら、小石を踏まずに渡れた。','みじかい かげを めじるしに したら、こいしを ふまずに わたれた。','By aiming for the short shadows, I got across without treading on the pebbles.'],
   ['段の上と下から同じ石を見てみた。思ったより高さがあったよ。','だんの うえと したから おなじ いしを みて みた。おもったより たかさが あったよ。','I looked at the same stone from above and below. It sat higher than I expected.']),
  moment({season:'spring',mood:'bright'},
   ['やわらかい地面に着地したら、足の形がくっきり残った。','やわらかい じめんに ちゃくち したら、あしの かたちが くっきり のこった。','Landing on soft ground left a clear outline of my feet.'],
   ['最初の一歩を小さくすると、次の一歩のねらいが決めやすいよ。','さいしょの いっぽを ちいさく すると、つぎの いっぽの ねらいが きめやすいよ。','A smaller first step makes the next step easier to aim.']),
 ],
 aoba:[
  moment({weather:'rain',time:'afternoon'},
   ['軒下に箱を移したら、床の低い側だけ水が集まっていた。','のきしたに はこを うつしたら、ゆかの ひくい がわだけ みずが あつまって いた。','I moved the boxes under the eaves and found water pooled on the lower side.'],
   ['木箱を裏返したら、底に雨が細い線になって流れていた。','きばこを うらがえしたら、そこに あめが ほそい せんに なって ながれて いた。','I turned a crate over and saw thin lines of rainwater running across its base.']),
  moment({season:'winter',mood:'tired'},
   ['冷えて手が動きにくい。今日は小さな箱から運ぶことにした。','ひえて てが うごきにくい。きょうは ちいさな はこから はこぶ ことに した。','My hands are stiff from the cold, so I’ll start with the smaller boxes.','ひえて てが うごきにくい。きょうわ ちいさな はこから はこぶ ことに した。'],
   ['板を持ち上げる前に、手をこすったら少し温かくなった。','いたを もちあげる まえに、てを こすったら すこし あたたかく なった。','I rubbed my hands together to warm them up before lifting the board.']),
 ],
 amane:[
  moment({season:'summer',time:'morning'},
   ['日が当たった側だけ、実が一段と赤く見えたよ。','ひが あたった がわだけ、みが いちだんと あかく みえたよ。','The fruit looked redder on the side facing the sun.'],
   ['熟れた実は枝の奥にもあった。色を探すなら木の反対側も見るね。','うれた みは えだの おくにも あった。いろを さがすなら きの はんたいがわも みるね。','Some ripe fruit was hidden deep in the branches, so I check the other side of the tree too.','うれた みわ えだの おくにも あった。いろお さがすなら きの はんたいがわも みるね。']),
  moment({weather:'cloudy',mood:'curious'},
   ['白い布に実を置くと、皮の黄色い点が急に目立った。','しろい ぬのに みを おくと、かわの きいろい てんが きゅうに めだった。','The yellow specks on the fruit stood out against a white cloth.'],
   ['半分だけ布の影に入れたら、同じ色なのに二色に見えた。','はんぶんだけ ぬのの かげに いれたら、おなじ いろなのに にしょくに みえた。','With half the fruit under a cloth, one color looked like two.']),
 ],
} as const satisfies Readonly<Record<NewResident,readonly Moment[]>>;

export function residentSeasonalLine(seed:string,id:string,context:ResidentLifeContext):ResidentSeasonalLine|undefined{
 if(!Object.hasOwn(moments,id))return;
 const selected=moments[id as NewResident].find(({when})=>
  (Object.entries(when) as [ContextKey,string][]).every(([key,value])=>context[key]===value));
 if(!selected)return;
 const hash=residentLifeHash(['seasonal-scene',seed,id,context.day,context.time,context.season,context.weather,context.mood].join('|'));
 return selected.variants[hash%selected.variants.length];
}
