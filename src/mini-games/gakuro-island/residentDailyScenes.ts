import type {ResidentId} from './friendshipCatalog';
import {residentLifeHash,type ResidentLifeContext} from './residentLifeContext';

/** Orthographic Japanese, kana caption, English caption and optional exact phonetic override. */
type SceneLine=readonly [ja:string,kana:string,en:string,reading?:string];
type Conditions=Partial<Pick<ResidentLifeContext,'season'|'weather'|'time'|'mood'>>;
type Scene={when:Conditions;line:SceneLine};
const scene=(when:Conditions,line:SceneLine):Scene=>({when,line});

/** Small observations in the same residents' voices; these never grant items or alter game state. */
export const RESIDENT_DAILY_SCENES:Readonly<Partial<Record<ResidentId,readonly Scene[]>>>={
 komugi:[
  scene({season:'spring',time:'morning'},['朝露が残った花を横から見たら、小さなガラス玉みたい！','あさつゆが のこった はなを よこから みたら、ちいさな がらすだまみたい！','From the side, dew on a flower looks like a tiny glass bead!']),
  scene({weather:'cloudy',mood:'quiet'},['今日は花を一輪だけ置いたよ。影が薄くて、花びらの線がよく見えるの。','きょうは はなを いちりんだけ おいたよ。かげが うすくて、はなびらの せんが よく みえるの。','I set out just one flower today. The soft shadows make its petal lines easy to see.']),
 ],
 yuzuha:[
  scene({weather:'rain',time:'afternoon'},['橋板の水が、短いすき間をつたって川に戻っていくよ。','はしいたの みずが、みじかい すきまを つたって かわに もどっていくよ。','Water on the bridge boards slips through the little gaps and back into the river.']),
  scene({season:'autumn',time:'evening'},['夕方に橋を渡ったら、落ち葉の影だけ先に向こう岸へ着いてたよ。','ゆうがたに はしを わたったら、おちばの かげだけ さきに むこうぎしへ ついてたよ。','Crossing at dusk, the leaves’ shadows reached the far bank before I did.','ゆうがたに はしお わたったら、おちばの かげだけ さきに むこうぎしえ ついてたよ。']),
 ],
 mameta:[
  scene({weather:'clear',time:'afternoon'},['短い板に細い溝を彫った。水をこぼしても一か所に集まるぞ。','みじかい いたに ほそい みぞを ほった。みずを こぼしても いっかしょに あつまるぞ。','I cut a little channel into this plank. Any spilled water gathers in one spot.']),
  scene({season:'winter',mood:'tired'},['手が冷たいとねじを落とす。こんな日は部品を小皿に分けてから始めるんだ。','てが つめたいと ねじを おとす。こんな ひは ぶひんを こざらに わけてから はじめるんだ。','Cold hands drop screws. On days like this I sort the parts into dishes before I start.','てが つめたいと ねじお おとす。こんな ひわ ぶひんお こざらに わけてから はじめるんだ。']),
 ],
 shion:[
  scene({season:'summer',time:'evening'},['夕方の波打ちぎわに、昼間の光がまだ残ってるみたいだったよ。','ゆうがたの なみうちぎわに、ひるまの ひかりが まだ のこってるみたいだったよ。','The evening surf looked like it was still holding on to the sunlight from noon.']),
  scene({weather:'cloudy',mood:'curious'},['雲の下で貝をひっくり返したら、裏だけ薄い紫だった！','くもの したで かいを ひっくりかえしたら、うらだけ うすい むらさきだった！','I turned a shell over under the clouds and found pale purple on just the underside!']),
 ],
 shizuku:[
  scene({weather:'rain',mood:'quiet'},['流木のくぼみで、小さな雨水の池ができたよ。木の形がそのまま岸になってる。','りゅうぼくの くぼみで、ちいさな あまみずの いけが できたよ。きの かたちが そのまま きしに なってる。','Rain made a tiny pool in this driftwood hollow. The wood itself became the shore.']),
  scene({season:'winter',time:'morning'},['朝の浜辺で、砂の上に残った木の筋だけ白く見えたんだ。','あさの はまべで、すなの うえに のこった きの すじだけ しろく みえたんだ。','On the morning beach, the grain of the driftwood looked white against the sand.']),
 ],
 natsume:[
  scene({season:'autumn',time:'afternoon'},['木の実を三つ転がしたら、一番丸くないものが先にゴールした！','きのみを みっつ ころがしたら、いちばん まるくない ものが さきに ごおるした！','I rolled three nuts, and the least round one reached the finish first!']),
  scene({weather:'snow',mood:'bright'},['雪の上で木の実を転がすと、くねくねした道が残ったよ。','ゆきの うえで きのみを ころがすと、くねくねした みちが のこったよ。','Rolling a nut over the snow left a wiggly little track.']),
 ],
 kokage:[
  scene({weather:'clear',time:'night'},['ひとつ星を見つけると、その近くの暗い星も見えてくるね。','ひとつ ほしを みつけると、その ちかくの くらい ほしも みえてくるね。','Once you find one star, the fainter ones beside it start to appear.']),
  scene({season:'summer',mood:'tired'},['木陰に座ると、昼の道ももう少し歩けそうな気がするよ。','こかげに すわると、ひるの みちも もうすこし あるけそうな きが するよ。','After a rest in the shade, the noon walk feels a little more possible.']),
 ],
 azuki:[
  scene({season:'spring',weather:'rain'},['濡れた花びらを一枚だけ瓶の横に置いたら、水の色まで春みたい。','ぬれた はなびらを いちまいだけ びんの よこに おいたら、みずの いろまで はるみたい。','I put one wet petal beside the jar. Even the water looks like spring now.']),
  scene({season:'winter',time:'evening'},['窓の白い景色の前に、小さな花を置くと色がくっきり見えるよ。','まどの しろい けしきの まえに、ちいさな はなを おくと いろが くっきり みえるよ。','Against the white view from the window, even a tiny flower’s color stands out.']),
 ],
};
/** Context scenes for the eight neighbors arriving on played days 4–16. */
export const RESIDENT_EARLY_NEIGHBOR_SCENES:Readonly<Partial<Record<ResidentId,readonly Scene[]>>>={
 takumi:[
  scene({"weather":"rain","time":"morning"},["軒下で板を合わせたら、湿った木だけ少しきつかった。削らず、風に当てておくぞ。","のきしたで いたを あわせたら、しめった きだけ すこし きつかった。けずらず、かぜに あてて おくぞ。","The damp board was a tight fit under the eaves. I’ll let it air out rather than trim it.","のきしたで いたお あわせたら、しめった きだけ すこし きつかった。けずらず、かぜに あてて おくぞ。"]),
  scene({"season":"winter","mood":"quiet"},["静かな日は、仕上げた板を指でなぞる。目で見えない段差も分かるんだ。","しずかな ひは、しあげた いたを ゆびで なぞる。めで みえない だんさも わかるんだ。","On quiet days I run a finger over finished boards. I can feel little steps my eyes miss.","しずかな ひわ、しあげた いたお ゆびで なぞる。めで みえない だんさも わかるんだ。"]),
 ],
 mizuame:[
  scene({"weather":"rain","mood":"curious"},["小さな水たまりと大きな水たまりで、雨粒の輪っかを見くらべてたよ！","ちいさな みずたまりと おおきな みずたまりで、あまつぶの わっかを みくらべてたよ！","I’ve been comparing raindrop ripples in a little puddle and a big one!","ちいさな みずたまりと おおきな みずたまりで、あまつぶの わっかお みくらべてたよ！"]),
  scene({"season":"summer","time":"evening"},["昼にあった水たまり、夕方には端っこだけになってた。明日は何が映るかな？","ひるに あった みずたまり、ゆうがたには はしっこだけに なってた。あしたは なにが うつるかな？","The noon puddle shrank to just an edge by evening. I wonder what it’ll reflect tomorrow?","ひるに あった みずたまり、ゆうがたにわ はしっこだけに なってた。あしたわ なにが うつるかな？"]),
 ],
 komore:[
  scene({"season":"spring","weather":"cloudy"},["雲が出たら木の影がうすくなって、その下の若い草が見つけやすくなったよ。","くもが でたら きの かげが うすく なって、その したの わかい くさが みつけやすく なったよ。","When clouds came over, softer tree shadows made the young grass easier to spot.","くもが でたら きの かげが うすく なって、その したの わかい くさが みつけやすく なったよ。"]),
  scene({"time":"night","mood":"quiet"},["聞こえる葉の音をたどると、同じ木でも風が通る側が分かる気がする。","きこえる はの おとを たどると、おなじ きでも かぜが とおる がわが わかる きが する。","Listening for rustling leaves, I feel I can tell which side of a tree the wind passes through.","きこえる はの おとお たどると、おなじ きでも かぜが とおる がわが わかる きが する。"]),
 ],
 chokora:[
  scene({"weather":"snow","time":"night"},["窓に小さな明かりを一つ置いたら、夜の雪にも杏色がのったよ！","まどに ちいさな あかりを ひとつ おいたら、よるの ゆきにも あんずいろが のったよ！","A little light by the window brushed the night snow with apricot color!","まどに ちいさな あかりお ひとつ おいたら、よるの ゆきにも あんずいろが のったよ！"]),
  scene({"weather":"cloudy","mood":"bright"},["今日は白い紙をそばに立てたよ。明かりが跳ね返って、机のすみにも届くんだ。","きょうは しろい かみを そばに たてたよ。あかりが はねかえって、つくえの すみにも とどくんだ。","I stood a white sheet nearby today. The light bounced off it and reached the corner of my desk.","きょうわ しろい かみお そばに たてたよ。あかりが はねかえって、つくえの すみにも とどくんだ。"]),
 ],
 sango:[
  scene({"season":"summer","time":"morning"},["朝の浜で、濡れた貝がらと乾いた貝がらを並べた。濡れた方のしまがずっと濃い。","あさの はまで、ぬれた かいがらと かわいた かいがらを ならべた。ぬれた ほうの しまが ずっと こい。","On the beach this morning I lined up a wet shell and a dry one. The wet shell’s stripes were much darker.","あさの はまで、ぬれた かいがらと かわいた かいがらお ならべた。ぬれた ほうの しまが ずっと こい。"]),
  scene({"weather":"cloudy","mood":"quiet"},["波のあとに残った細い線、次の波が来るまで砂の上の楽譜みたいだった。","なみの あとに のこった ほそい せん、つぎの なみが くるまで すなの うえの がくふみたいだった。","The fine lines left by a wave looked like music written on the sand until the next wave came.","なみの あとに のこった ほそい せん、つぎの なみが くるまで すなの うえの がくふみたいだった。"]),
 ],
 kinari:[
  scene({"season":"autumn","time":"afternoon"},["落ち葉と同じ色の糸を探したら、赤だけでも四つも違う色に分かれたの。","おちばと おなじ いろの いとを さがしたら、あかだけでも よっつも ちがう いろに わかれたの。","I looked for threads the color of fallen leaves. Just the reds sorted into four shades.","おちばと おなじ いろの いとお さがしたら、あかだけでも よっつも ちがう いろに わかれたの。"]),
  scene({"weather":"rain","mood":"curious"},["雨の光で糸を二本合わせたら、晴れた日に合うと思った組み合わせと違ったよ。","あめの ひかりで いとを にほん あわせたら、はれた ひに あうと おもった くみあわせと ちがったよ。","Two threads I liked together in sunlight looked like an entirely different pair in the rain.","あめの ひかりで いとお にほん あわせたら、はれた ひに あうと おもった くみあわせと ちがったよ。"]),
 ],
 suzuna:[
  scene({"season":"spring","time":"evening"},["夕方、鳥が鳴きやんだあとに一拍待ったら、遠くの木から返事が聞こえたよ。","ゆうがた、とりが なきやんだ あとに いっぱく まったら、とおくの きから へんじが きこえたよ。","I waited a beat after a bird fell quiet at dusk. Then another tree answered.","ゆうがた、とりが なきやんだ あとに いっぱく まったら、とおくの きから へんじが きこえたよ。"]),
  scene({"weather":"clear","mood":"bright"},["晴れた日の林で、鳥の声を一音だけまねしたよ。向こうの枝から、もっと高い音が返ってきた！","はれた ひの はやしで、とりの こえを いちおんだけ まねしたよ。むこうの えだから、もっと たかい おとが かえってきた！","I copied one note from a bird in the sunny woods. A higher note came back from a branch across the way!","はれた ひの はやしで、とりの こえお いちおんだけ まねしたよ。むこうの えだから、もっと たかい おとが かえってきた！"]),
 ],
 tsumugi:[
  scene({"season":"winter","time":"morning"},["朝の光が横から当たったら、きのう直した木箱の継ぎ目がすぐ見つかったよ。","あさの ひかりが よこから あたったら、きのう なおした きばこの つぎめが すぐ みつかったよ。","When the morning light slanted in, I could spot where I’d joined the repaired wooden box yesterday.","あさの ひかりが よこから あたったら、きのう なおした きばこの つぎめが すぐ みつかったよ。"]),
  scene({"weather":"rain","mood":"tired"},["小箱のふたを直していたよ。ねじを大きい順に並べたら、続きは明日でも迷わないね。","こばこの ふたを なおして いたよ。ねじを おおきい じゅんに ならべたら、つづきは あしたでも まよわないね。","I was fixing a little box lid. With the screws sorted by size, I can pick it up again tomorrow.","こばこの ふたお なおして いたよ。ねじお おおきい じゅんに ならべたら、つづきわ あしたでも まよわないね。"]),
 ],
};
/** Discovered conversations for eight neighbors arriving on played days 22–48. */
export const RESIDENT_ESTABLISHED_NEIGHBOR_SCENES:Readonly<Partial<Record<ResidentId,readonly Scene[]>>>={
 akane:[
  scene({"season":"winter","weather":"clear","time":"morning"},["晴れた朝、値札を窓ぎわに並べたら、うすい青だけ雪にまぎれたよ。ふちを濃くしてみた！","はれた あさ、ねふだを まどぎわに ならべたら、うすい あおだけ ゆきに まぎれたよ。ふちを こくして みた！","In the clear morning light, the pale blue price tag disappeared against the snow. I gave it a darker border!","はれた あさ、ねふだお まどぎわに ならべたら、うすい あおだけ ゆきに まぎれたよ。ふちお こくして みた！"]),
  scene({"weather":"cloudy","time":"afternoon","mood":"curious"},["曇り空の下で色見本を回したら、昨日とは違う色の組み合わせがしっくりきたよ。","くもりぞらの したで いろみほんを まわしたら、きのうとは ちがう いろの くみあわせが しっくり きたよ。","I turned my paint swatches under the cloudy sky. A different pair of colors clicked today.","くもりぞらの したで いろみほんお まわしたら、きのうとわ ちがう いろの くみあわせが しっくり きたよ。"]),
 ],
 rakka:[
  scene({"weather":"rain","time":"afternoon"},["小道を歩いていたら、雨がたまったところだけ足音がぱしゃっと鳴ったよ。地図に水の印を足そう。","こみちを あるいて いたら、あめが たまった ところだけ あしおとが ぱしゃっと なったよ。ちずに みずの しるしを たそう。","Only the puddles went splash as I walked the lane. I’ll mark the wet spots on my map.","こみちお あるいて いたら、あめが たまった ところだけ あしおとが ぱしゃっと なったよ。ちずに みずの しるしお たそう。"]),
  scene({"season":"autumn","time":"morning","mood":"quiet"},["朝の小道、落ち葉を踏むと大きな音がするね。葉のない端っこを歩いたら、とても静かだったよ。","あさの こみち、おちばを ふむと おおきな おとが するね。はの ない はしっこを あるいたら、とても しずかだったよ。","The leaves crunched on the morning lane. Walking along the bare edge was much quieter.","あさの こみち、おちばお ふむと おおきな おとが するね。はの ない はしっこお あるいたら、とても しずかだったよ。"]),
 ],
 kirari:[
  scene({"season":"summer","weather":"clear","time":"morning"},["桟橋の柱を見たら、水の線が昨日の印より下だったよ。乾いたところまで、指二本ぶん！","さんばしの はしらを みたら、みずの せんが きのうの しるしより しただったよ。かわいた ところまで、ゆび にほんぶん！","The waterline on the pier post was lower than yesterday’s mark. Two finger widths of the post were dry!","さんばしの はしらお みたら、みずの せんが きのうの しるしより しただったよ。かわいた ところまで、ゆび にほんぶん！"]),
  scene({"time":"evening","weather":"cloudy"},["帰り道で水面を見たら、風の向きが変わったところだけ、波の筋が交わってた。","かえりみちで すいめんを みたら、かぜの むきが かわった ところだけ、なみの すじが まじわってた。","On my way home, the ripples crossed only where the wind changed direction.","かえりみちで すいめんお みたら、かぜの むきが かわった ところだけ、なみの すじが まじわってた。"]),
 ],
 kohaku:[
  scene({"season":"spring","time":"morning","mood":"bright"},["春の散歩で道しるべを拭いたよ。下の矢印を隠していた若葉も、そっと横によけた。","はるの さんぽで みちしるべを ふいたよ。したの やじるしを かくして いた わかばも、そっと よこに よけた。","On my spring walk I wiped the trail signs clean and gently moved a leaf away from the low arrow.","はるの さんぽで みちしるべお ふいたよ。したの やじるしお かくして いた わかばも、そっと よこに よけた。"]),
  scene({"weather":"snow","time":"afternoon","mood":"tired"},["雪の日は近い道しるべから手入れしよう。今日は入口から最初の曲がり角までで、ひと休み。","ゆきの ひは ちかい みちしるべから ていれ しよう。きょうは いりぐちから さいしょの まがりかどまでで、ひとやすみ。","On snowy days, I start with the nearest signs. A rest after the first turn sounds good today.","ゆきの ひわ ちかい みちしるべから ていれ しよう。きょうわ いりぐちから さいしょの まがりかどまでで、ひとやすみ。"]),
 ],
 tsubame:[
  scene({"season":"spring","weather":"clear","time":"morning"},["家の前で短く鳴いて、一拍あけたら、木の向こうの返事がよく聞こえたよ。","いえの まえで みじかく ないて、いっぱく あけたら、きの むこうの へんじが よく きこえたよ。","I gave a short call by the house and left a beat of silence. Then I could hear the reply from beyond the tree.","いえの まえで みじかく ないて、いっぱく あけたら、きの むこうの へんじが よく きこえたよ。"]),
  scene({"season":"summer","time":"afternoon","mood":"curious"},["桟橋で同じ合図を二度試したよ。海に向けたときだけ、風が声を遠くへ運んでいった。","さんばしで おなじ あいずを にど ためしたよ。うみに むけた ときだけ、かぜが こえを とおくへ はこんで いった。","I tried the same call twice on the pier. The wind carried it farther only when I faced the sea.","さんばしで おなじ あいずお にど ためしたよ。うみに むけた ときだけ、かぜが こえお とおくえ はこんで いった。"]),
 ],
 sumire:[
  scene({"weather":"rain","time":"morning","mood":"quiet"},["木陰の土が雨を吸って、ふるいの上で小さな団子になったよ。乾いたら、もう一度試そう。","こかげの つちが あめを すって、ふるいの うえで ちいさな だんごに なったよ。かわいたら、もう いちど ためそう。","Rain made the soil from the shade clump into little balls in my sieve. I’ll try it again after it dries.","こかげの つちが あめお すって、ふるいの うえで ちいさな だんごに なったよ。かわいたら、もう いちど ためそう。"]),
  scene({"season":"autumn","weather":"clear","time":"afternoon"},["小道の土を見てきたよ。落ち葉の下だけ湿っていて、どかしたところが地図みたいに残った。","こみちの つちを みてきたよ。おちばの しただけ しめって いて、どかした ところが ちずみたいに のこった。","I checked the lane. Only the ground beneath the leaves was damp, so the spots I cleared looked like a little map.","こみちの つちお みてきたよ。おちばの しただけ しめって いて、どかした ところが ちずみたいに のこった。"]),
 ],
 hotaru:[
  scene({"season":"winter","weather":"snow","time":"evening"},["雪の帰り道、灯りの下だけ足あとが見えたよ。次の光まで、歩幅を小さくして帰った。","ゆきの かえりみち、あかりの しただけ あしあとが みえたよ。つぎの ひかりまで、ほはばを ちいさくして かえった。","On the snowy walk home, I could see tracks only beneath each light. I took short steps to the next one.","ゆきの かえりみち、あかりの しただけ あしあとが みえたよ。つぎの ひかりまで、ほはばお ちいさくして かえった。"]),
  scene({"season":"summer","weather":"clear","time":"evening"},["夕方の桟橋で灯りを横から見たら、海の上に細く長い道ができてた。","ゆうがたの さんばしで あかりを よこから みたら、うみの うえに ほそく ながい みちが できてた。","I looked at a pier light from the side at dusk. Its reflection made a long, thin path on the water.","ゆうがたの さんばしで あかりお よこから みたら、うみの うえに ほそく ながい みちが できてた。"]),
 ],
 ito:[
  scene({"weather":"clear","time":"morning","mood":"bright"},["朝の桟橋で結び目を引いたら、しめた側だけぴくりとも動かなかったよ。","あさの さんばしで むすびめを ひいたら、しめた がわだけ ぴくりとも うごかなかったよ。","I pulled on a knot at the pier this morning. The side I’d tightened didn’t move an inch.","あさの さんばしで むすびめお ひいたら、しめた がわだけ ぴくりとも うごかなかったよ。"]),
  scene({"weather":"rain","time":"afternoon","mood":"quiet"},["雨の日は屋根の下でひもを巻くんだ。端を外に出しておくと、明日すぐにほどけるよ。","あめの ひは やねの したで ひもを まくんだ。はしを そとに だして おくと、あした すぐに ほどけるよ。","I coil rope under cover on rainy days. Leaving the end out makes it easy to uncoil tomorrow.","あめの ひわ やねの したで ひもお まくんだ。はしお そとに だして おくと、あした すぐに ほどけるよ。"]),
 ],
};
/** Take a walk with the neighbors arriving from played days 60–105. */
export const RESIDENT_ROUTINE_NEIGHBOR_SCENES:Readonly<Partial<Record<ResidentId,readonly Scene[]>>>={
 kanata:[
  scene({"season":"winter","weather":"cloudy","time":"morning"},["朝の散歩で二つの雲を見比べたよ。低い方が、目印の木を先に通りすぎた。","あさの さんぽで ふたつの くもを みくらべたよ。ひくい ほうが、めじるしの きを さきに とおりすぎた。","On my morning walk I watched two clouds. The lower one passed my landmark tree first.","あさの さんぽで ふたつの くもお みくらべたよ。ひくい ほうが、めじるしの きお さきに とおりすぎた。"]),
  scene({"weather":"clear","time":"afternoon","mood":"curious"},["空の記録に、小さな矢印を二つ描いたよ。高い雲と低い雲、同じ向きに動いていなかった。","そらの きろくに、ちいさな やじるしを ふたつ かいたよ。たかい くもと ひくい くも、おなじ むきに うごいて いなかった。","I drew two little arrows in my sky notebook. The high clouds and low clouds were moving in different directions.","そらの きろくに、ちいさな やじるしお ふたつ かいたよ。たかい くもと ひくい くも、おなじ むきに うごいて いなかった。"]),
 ],
 wakaba:[
  scene({"season":"spring","time":"morning","mood":"bright"},["商店の花の水を替えたら、窓辺のつぼみが一つ開いてたよ。きのうより明るく見えるね。","しょうてんの はなの みずを かえたら、まどべの つぼみが ひとつ ひらいてたよ。きのうより あかるく みえるね。","When I changed the shop flowers’ water, one bud had opened by the window. It looks brighter than yesterday.","しょうてんの はなの みずお かえたら、まどべの つぼみが ひとつ ひらいてたよ。きのうより あかるく みえるね。"]),
  scene({"season":"summer","weather":"clear","time":"afternoon"},["午後の小道を歩いたら、鉢の半分だけ日なた。暑さが苦手な葉を、日陰のほうへ向けてみたよ。","ごごの こみちを あるいたら、はちの はんぶんだけ ひなた。あつさが にがてな はを、ひかげの ほうへ むけてみたよ。","On my afternoon walk, just half the pot was in the sun. I turned the leaves that dislike heat toward the shade.","ごごの こみちお あるいたら、はちの はんぶんだけ ひなた。あつさが にがてな はお、ひかげの ほうえ むけてみたよ。"]),
 ],
 koyomi:[
  scene({"season":"autumn","weather":"clear","time":"morning"},["今朝の影を札に写したら、昨日の線より一歩ぶん長かった。秋が進んだ印をつけよう。","けさの かげを ふだに うつしたら、きのうの せんより いっぽぶん ながかった。あきが すすんだ しるしを つけよう。","The morning shadow was a step longer than my mark from yesterday. I’ll note how autumn is moving along.","けさの かげお ふだに うつしたら、きのうの せんより いっぽぶん ながかった。あきが すすんだ しるしお つけよう。"]),
  scene({"season":"spring","weather":"rain","mood":"quiet"},["雨の日の暦に、小さな芽を一つ描いたよ。帰り道の植え込みで見つけた、今日だけの印。","あめの ひの こよみに、ちいさな めを ひとつ かいたよ。かえりみちの うえこみで みつけた、きょうだけの しるし。","I drew one little bud on today’s rainy calendar page. It’s my own marker for the bud I found on the way home.","あめの ひの こよみに、ちいさな めお ひとつ かいたよ。かえりみちの うえこみで みつけた、きょうだけの しるし。"]),
 ],
 tsugumi:[
  scene({"weather":"rain","time":"afternoon","mood":"curious"},["小道の湿った土で、前と後ろの足あとを見比べた。先に踏んだ方だけ、ふちに水がにじんでたよ。","こみちの しめった つちで、まえと うしろの あしあとを みくらべた。さきに ふんだ ほうだけ、ふちに みずが にじんでたよ。","I compared two footprints in the damp lane. Only the older print had water seeping into its rim.","こみちの しめった つちで、まえと うしろの あしあとお みくらべた。さきに ふんだ ほうだけ、ふちに みずが にじんでたよ。"]),
  scene({"season":"winter","weather":"cloudy","time":"afternoon"},["商店に持ってきた紙の下に、でこぼこの石を置いたよ。こする向きを変えたら、別の道みたいな模様になった！","しょうてんに もってきた かみの したに、でこぼこの いしを おいたよ。こする むきを かえたら、べつの みちみたいな もように なった！","At the shop, I rubbed paper over a bumpy stone. Changing direction made the pattern look like a new trail!","しょうてんに もってきた かみの したに、でこぼこの いしお おいたよ。こする むきお かえたら、べつの みちみたいな もように なった！"]),
 ],
 iroha:[
  scene({"season":"summer","weather":"clear","time":"morning"},["日なたと木陰の布を真ん中で合わせたら、同じ布なのに境目がくっきり見えたよ。","ひなたと こかげの ぬのを まんなかで あわせたら、おなじ ぬのなのに さかいめが くっきり みえたよ。","I met two pieces of the same fabric between sun and shade. A crisp line appeared where they touched.","ひなたと こかげの ぬのお まんなかで あわせたら、おなじ ぬのなのに さかいめが くっきり みえたよ。"]),
  scene({"weather":"cloudy","time":"afternoon","mood":"curious"},["今日は雲の下で、白い見本を灰色の隣に置いたよ。目を移したとき、白が少し明るく見えた。","きょうは くもの したで、しろい みほんを はいいろの となりに おいたよ。めを うつした とき、しろが すこし あかるく みえた。","Under the clouds I set a white swatch beside a gray one. When I looked across, the white seemed a little brighter.","きょうわ くもの したで、しろい みほんお はいいろの となりに おいたよ。めお うつした とき、しろが すこし あかるく みえた。"]),
 ],
 uzune:[
  scene({"weather":"rain","time":"morning","mood":"quiet"},["朝の水たまりをのぞいたら、雨の輪が二つぶつかって、小さな波の道ができていたよ。","あさの みずたまりを のぞいたら、あめの わが ふたつ ぶつかって、ちいさな なみの みちが できていたよ。","Two rings met in the morning puddle and made a tiny path of ripples.","あさの みずたまりお のぞいたら、あめの わが ふたつ ぶつかって、ちいさな なみの みちが できていたよ。"]),
  scene({"season":"autumn","time":"afternoon","mood":"curious"},["丸い石を落ち葉の上に並べたよ。一つだけ転がらない石があって、底に平らな面を見つけた。","まるい いしを おちばの うえに ならべたよ。ひとつだけ ころがらない いしが あって、そこに たいらな めんを みつけた。","I lined round stones on a fallen leaf. One wouldn’t roll, and I found a flat spot underneath it.","まるい いしお おちばの うえに ならべたよ。ひとつだけ ころがらない いしが あって、そこに たいらな めんお みつけた。"]),
 ],
 minamo:[
  scene({"season":"spring","weather":"clear","time":"morning"},["桟橋でかごを裏返して、すき間に小さな貝を見つけたよ。朝の光が底まで届いたおかげ。","さんばしで かごを うらがえして、すきまに ちいさな かいを みつけたよ。あさの ひかりが そこまで とどいた おかげ。","I tipped my basket over on the pier. Morning light reached the bottom and showed a tiny shell caught in a gap.","さんばしで かごお うらがえして、すきまに ちいさな かいお みつけたよ。あさの ひかりが そこまで とどいた おかげ。"]),
  scene({"weather":"cloudy","time":"afternoon","mood":"tired"},["今日は拾い物を小さいかごから片づけるよ。貝がらを同じ大きさで分けたら、数えやすくなった。","きょうは ひろいものを ちいさい かごから かたづけるよ。かいがらを おなじ おおきさで わけたら、かぞえやすく なった。","I’m sorting my finds from the smallest basket first. Grouping shells by size made them easier to count.","きょうわ ひろいものお ちいさい かごから かたづけるよ。かいがらお おなじ おおきさで わけたら、かぞえやすく なった。"]),
 ],
 ibuki:[
  scene({"season":"winter","time":"morning","weather":"clear"},["朝の案内所で風よけを点検したぞ。板の間から風が抜けると、音が低くなった。","あさの あんないじょで かぜよけを てんけん したぞ。いたの あいだから かぜが ぬけると、おとが ひくく なった。","I checked the windbreak at the hall this morning. The sound went lower as wind slipped between the boards.","あさの あんないじょで かぜよけお てんけん したぞ。いたの あいだから かぜが ぬけると、おとが ひくく なった。"]),
  scene({"season":"autumn","time":"afternoon","mood":"bright"},["小道の腰掛けを少し回したぞ。落ち葉が足元を通るだけで、ひざに乗らなくなった。","こみちの こしかけを すこし まわしたぞ。おちばが あしもとを とおるだけで、ひざに のらなく なった。","I turned the bench a little. The leaves blow past my feet now instead of landing on my knees.","こみちの こしかけお すこし まわしたぞ。おちばが あしもとお とおるだけで、ひざに のらなく なった。"]),
 ],
};
/** Shore and trail anecdotes for eight neighbors arriving on played days 123–196. */
export const RESIDENT_SHORE_NEIGHBOR_SCENES:Readonly<Partial<Record<ResidentId,readonly Scene[]>>>={
 kasane:[
  scene({"season":"spring","weather":"clear","time":"morning"},["商店の窓で短いリボンを色順に並べたら、明るい色だけ床にうつったよ。","しょうてんの まどで みじかい りぼんを いろじゅんに ならべたら、あかるい いろだけ ゆかに うつったよ。","I arranged short ribbons by color at the shop window. Only the bright colors showed up on the floor.","しょうてんの まどで みじかい りぼんお いろじゅんに ならべたら、あかるい いろだけ ゆかに うつったよ。"]),
  scene({"season":"summer","weather":"cloudy","time":"afternoon"},["桟橋で三本のリボンを結んだよ。短いのから順に揺れて、曇り空の下で合図みたいだった！","さんばしで さんぼんの りぼんを むすんだよ。みじかいのから じゅんに ゆれて、くもりぞらの したで あいずみたいだった！","I tied three ribbons at the pier. They fluttered shortest first, like a signal under the cloudy sky!","さんばしで さんぼんの りぼんお むすんだよ。みじかいのから じゅんに ゆれて、くもりぞらの したで あいずみたいだった！"]),
 ],
 tsuzura:[
  scene({"season":"summer","weather":"clear","time":"morning"},["朝の浜で波のあとを追ったら、最後の線だけ小さな坂で途切れていたよ。","あさの はまで なみの あとを おったら、さいごの せんだけ ちいさな さかで とぎれていたよ。","I followed the wave marks on the morning beach. The last trace stopped at a tiny rise.","あさの はまで なみの あとお おったら、さいごの せんだけ ちいさな さかで とぎれていたよ。"]),
  scene({"season":"autumn","weather":"rain","time":"afternoon"},["午後の小道で、雨が流れた筋を見つけた。朝より外側に細い砂の帯ができていたよ。","ごごの こみちで、あめが ながれた すじを みつけた。あさより そとがわに ほそい すなの おびが できていたよ。","I found a line of runoff on the lane this afternoon. A thin band of sand had formed beyond the morning mark.","ごごの こみちで、あめが ながれた すじお みつけた。あさより そとがわに ほそい すなの おびが できていたよ。"]),
 ],
 tsunogi:[
  scene({"season":"winter","weather":"clear","time":"morning"},["家の前で木の札を拭いたぞ。霜がとけたあとも、支えの跡だけ四角く残っていた。","いえの まえで きの ふだを ふいたぞ。しもが とけた あとも、ささえの あとだけ しかくく のこっていた。","I wiped the wooden sign outside the house. Even after the frost melted, the bracket left a square outline.","いえの まえで きの ふだお ふいたぞ。しもが とけた あとも、ささえの あとだけ しかくく のこっていた。"]),
  scene({"weather":"rain","time":"afternoon","mood":"tired"},["案内所で脚を一つずつ調べたぞ。雨でぬれた足元から先に、木のかけらを当てておいた。","あんないじょで あしを ひとつずつ しらべたぞ。あめで ぬれた あしもとから さきに、きの かけらを あてておいた。","I checked the sign legs at the hall one by one. The wet foot was the first one I propped with a scrap of wood.","あんないじょで あしお ひとつずつ しらべたぞ。あめで ぬれた あしもとから さきに、きの かけらお あてておいた。"]),
 ],
 mashiro:[
  scene({"season":"summer","weather":"cloudy","time":"evening"},["夕方の桟橋で雲を描いたよ。灰色の中で、一つだけ桃色の縁がほどけていった。","ゆうがたの さんばしで くもを かいたよ。はいいろの なかで、ひとつだけ ももいろの ふちが ほどけていった。","I sketched clouds at the pier near dusk. Against the gray, one pink edge seemed to unravel.","ゆうがたの さんばしで くもお かいたよ。はいいろの なかで、ひとつだけ ももいろの ふちが ほどけていった。"]),
  scene({"season":"winter","weather":"clear","time":"morning"},["木陰でしま模様を写してたら、朝日が動いて紙の上に別のしまが増えたよ。","こかげで しまもようを うつしてたら、あさひが うごいて かみの うえに べつの しまが ふえたよ。","While I copied stripes in the shade, the moving morning sun put another stripe on my paper.","こかげで しまもようお うつしてたら、あさひが うごいて かみの うえに べつの しまが ふえたよ。"]),
 ],
 ayame:[
  scene({"season":"spring","weather":"clear","time":"morning"},["朝の桟橋では、水面に緑と青が並んで見えたよ。波が来ると緑だけ先にほどけた。","あさの さんばしでは、すいめんに みどりと あおが ならんで みえたよ。なみが くると みどりだけ さきに ほどけた。","From the pier this morning I saw green beside blue on the water. A wave broke the green apart first.","あさの さんばしでわ、すいめんに みどりと あおが ならんで みえたよ。なみが くると みどりだけ さきに ほどけた。"]),
  scene({"weather":"cloudy","time":"afternoon","mood":"curious"},["商店で色紙を並べたら、雲が通った瞬間に青と灰色が同じに見えたよ。","しょうてんで いろがみを ならべたら、くもが とおった しゅんかんに あおと はいいろが おなじに みえたよ。","I laid out colored paper at the shop. As a cloud passed, the blue and gray looked the same for a moment.","しょうてんで いろがみお ならべたら、くもが とおった しゅんかんに あおと はいいろが おなじに みえたよ。"]),
 ],
 kaede:[
  scene({"season":"autumn","weather":"clear","time":"morning"},["案内所で落ち葉を並べたぞ。とがった葉だけ、机のすき間にすっと入ったんだ。","あんないじょで おちばを ならべたぞ。とがった はだけ、つくえの すきまに すっと はいったんだ。","I lined up fallen leaves at the hall. Only the pointed leaf slipped into the gap in the desk.","あんないじょで おちばお ならべたぞ。とがった はだけ、つくえの すきまに すっと はいったんだ。"]),
  scene({"season":"winter","weather":"snow","time":"afternoon"},["雪の上に枝を二本並べたぞ。影が消えても、端っこなら白い地面で見比べやすかった。","ゆきの うえに えだを にほん ならべたぞ。かげが きえても、はしっこなら しろい じめんで みくらべやすかった。","I laid two branches on the snow. Even without shadows, their ends were easy to compare on the white ground.","ゆきの うえに えだお にほん ならべたぞ。かげが きえても、はしっこなら しろい じめんで みくらべやすかった。"]),
 ],
 oribe:[
  scene({"weather":"rain","time":"morning","mood":"quiet"},["家のそばの小石をひっくり返したら、雨が当たらなかった面だけしま模様がぼんやりしてた。","いえの そばの こいしを ひっくりかえしたら、あめが あたらなかった めんだけ しまもようが ぼんやりしてた。","I turned over a pebble near home. The stripes were faint only on the side the rain hadn’t touched.","いえの そばの こいしお ひっくりかえしたら、あめが あたらなかった めんだけ しまもようが ぼんやりしてた。"]),
  scene({"season":"autumn","weather":"cloudy","time":"afternoon"},["案内所で石を立てて並べたら、曇りの日でも線がつながって、川の地図みたいになった。","あんないじょで いしを たてて ならべたら、くもりの ひでも せんが つながって、かわの ちずみたいに なった。","I set the stones upright at the hall. Even in cloudy light, their lines joined into something like a river map.","あんないじょで いしお たてて ならべたら、くもりの ひでも せんが つながって、かわの ちずみたいに なった。"]),
 ],
 miharu:[
  scene({"season":"summer","weather":"clear","time":"morning"},["桟橋から浅瀬を見たら、岸から離れるほど水の色が少しずつ濃かったよ。","さんばしから あさせを みたら、きしから はなれるほど みずの いろが すこしずつ こかったよ。","Looking into the shallows from the pier, I saw the water darken a little farther out from shore.","さんばしから あさせお みたら、きしから はなれるほど みずの いろが すこしずつ こかったよ。"]),
  scene({"weather":"cloudy","time":"afternoon","mood":"quiet"},["潮のノートに線を二本引いたよ。曇りでも、濡れた砂の端を見れば朝と今を比べられる。","しおの のうとに せんを にほん ひいたよ。くもりでも、ぬれた すなの はしを みれば あさと いまを くらべられる。","I drew two lines in my tide notebook. Even under clouds, the edge of the damp sand lets me compare now with morning.","しおの のうとに せんお にほん ひいたよ。くもりでも、ぬれた すなの はしお みれば あさと いまお くらべられる。"]),
 ],
};
/** Daily observations for the twelve remaining residents (played days 224–386). */
export const RESIDENT_LATE_NEIGHBOR_SCENES:Readonly<Partial<Record<ResidentId,readonly Scene[]>>>={
 nagiha:[
  scene({"season":"summer","weather":"cloudy","time":"morning"},["曇りの朝、商店でひもを二本つるしたよ。結び目を一つ作った方だけ、棚の下に届かなかった。","くもりの あさ、しょうてんで ひもを にほん つるしたよ。むすびめを ひとつ つくった ほうだけ、たなの したに とどかなかった。","I hung two lengths of cord at the shop on a cloudy morning. The one with a knot no longer reached the shelf below.","くもりの あさ、しょうてんで ひもお にほん つるしたよ。むすびめお ひとつ つくった ほうだけ、たなの したに とどかなかった。"]),
  scene({"season":"autumn","weather":"rain","time":"afternoon"},["家のそばで結んだひもが雨でしまったよ。端を長く残しておいたから、ぬれていてもほどけた。","いえの そばで むすんだ ひもが あめで しまったよ。はしを ながく のこしておいたから、ぬれていても ほどけた。","The rain tightened the knot I tied near home. I left a long tail, so I could still untie it wet.","いえの そばで むすんだ ひもが あめで しまったよ。はしお ながく のこしておいたから、ぬれていても ほどけた。"]),
 ],
 hirune:[
  scene({"season":"winter","weather":"clear","time":"morning"},["朝の日なたを見つけて座ったら、ちょうど木の影が足元から離れた。今日は急がなくて正解。","あさの ひなたを みつけて すわったら、ちょうど きの かげが あしもとから はなれた。きょうは いそがなくて せいかい。","I sat in a patch of morning sun just as the tree shadow crossed away from my feet. I’m glad I didn’t hurry.","あさの ひなたお みつけて すわったら、ちょうど きの かげが あしもとから はなれた。きょうわ いそがなくて せいかい。"]),
  scene({"season":"summer","time":"afternoon","mood":"tired"},["商店の入口でひと休み。棚と棚のすき間を通る風が、顔に当たる場所を見つけたよ。","しょうてんの いりぐちで ひとやすみ。たなと たなの すきまを とおる かぜが、かおに あたる ばしょを みつけたよ。","I rested by the shop entrance and found a spot where the breeze between the shelves reached my face.","しょうてんの いりぐちで ひとやすみ。たなと たなの すきまお とおる かぜが、かおに あたる ばしょお みつけたよ。"]),
 ],
 asabo:[
  scene({"season":"spring","weather":"rain","time":"morning"},["朝の土を指でつまんだら、雨が届いたところだけ小さなかたまりになったぞ。","あさの つちを ゆびで つまんだら、あめが とどいた ところだけ ちいさな かたまりに なったぞ。","I pinched the morning soil and found it clumped only where the rain had reached.","あさの つちお ゆびで つまんだら、あめが とどいた ところだけ ちいさな かたまりに なったぞ。"]),
  scene({"season":"summer","weather":"clear","time":"afternoon"},["桟橋から砂をひとつまみずつ取ったよ。日の当たる方だけ、手のひらからさらさら落ちた。","さんばしから すなを ひとつまみずつ とったよ。ひの あたる ほうだけ、てのひらから さらさら おちた。","I took pinches of sand by the pier. Only the sunny patch ran straight through my fingers.","さんばしから すなお ひとつまみずつ とったよ。ひの あたる ほうだけ、てのひらから さらさら おちた。"]),
 ],
 tomoru:[
  scene({"season":"winter","weather":"cloudy","time":"morning"},["案内所の看板の影を写したよ。雲でふちがぼやけても、脚の先だけは分かった。","あんないじょの かんばんの かげを うつしたよ。くもで ふちが ぼやけても、あしの さきだけは わかった。","I traced the hall sign’s shadow. Clouds blurred its edges, but I could still pick out the feet.","あんないじょの かんばんの かげお うつしたよ。くもで ふちが ぼやけても、あしの さきだけわ わかった。"]),
  scene({"season":"autumn","weather":"clear","time":"evening"},["夕方の桟橋で影を測ったよ。板二枚ぶん伸びる間に、向きも海側へ少しずれた。","ゆうがたの さんばしで かげを はかったよ。いた にまいぶん のびる あいだに、むきも うみがわへ すこし ずれた。","At dusk I measured a shadow on the pier. It grew two boards longer and shifted a little toward the sea.","ゆうがたの さんばしで かげお はかったよ。いた にまいぶん のびる あいだに、むきも うみがわえ すこし ずれた。"]),
 ],
 chisato:[
  scene({"season":"summer","weather":"clear","time":"morning"},["桟橋で光を数えたら、同じ場所で三つ続いたよ。波が来るたび別のところが光ると思ってた！","さんばしで ひかりを かぞえたら、おなじ ばしょで みっつ つづいたよ。なみが くるたび べつの ところが ひかると おもってた！","I counted three glints in one spot at the pier. I thought each wave would light up a different place!","さんばしで ひかりお かぞえたら、おなじ ばしょで みっつ つづいたよ。なみが くるたび べつの ところが ひかると おもってた！"]),
  scene({"weather":"cloudy","time":"afternoon","mood":"quiet"},["商店で白と黒の貝を並べたよ。雲でつやが消えると、しまの細さまで見えた。","しょうてんで しろと くろの かいを ならべたよ。くもで つやが きえると、しまの ほそさまで みえた。","I lined up white and black shells at the shop. When the clouds dulled the shine, I could see the thinnest stripes.","しょうてんで しろと くろの かいお ならべたよ。くもで つやが きえると、しまの ほそさまで みえた。"]),
 ],
 fuuta:[
  scene({"season":"winter","weather":"snow","time":"morning"},["案内所の囲いを見にいったぞ。雪が積もる向きで、どのすき間から風が通ったか分かった。","あんないじょの かこいを みに いったぞ。ゆきが つもる むきで、どの すきまから かぜが とおったか わかった。","I checked the hall’s windbreak. The way the snow piled up showed which gaps let the wind through.","あんないじょの かこいお みに いったぞ。ゆきが つもる むきで、どの すきまから かぜが とおったか わかった。"]),
  scene({"season":"summer","weather":"clear","time":"afternoon"},["家のそばの日よけを少し広げたぞ。午後の影が階段の一段目まで届くようになった。","いえの そばの ひよけを すこし ひろげたぞ。ごごの かげが かいだんの いちだんめまで とどく ように なった。","I widened the awning beside the house. Its afternoon shadow reaches the first step now.","いえの そばの ひよけお すこし ひろげたぞ。ごごの かげが かいだんの いちだんめまで とどく ように なった。"]),
 ],
 itsuha:[
  scene({"season":"autumn","weather":"cloudy","time":"morning"},["家の前に重なった葉を一枚めくったよ。下にあった葉だけ雨の跡が半分に切れてた。","いえの まえに かさなった はを いちまい めくったよ。したに あった はだけ あめの あとが はんぶんに きれてた。","I lifted one leaf from the pile by the house. The one underneath had a rain mark cut in half.","いえの まえに かさなった はお いちまい めくったよ。したに あった はだけ あめの あとが はんぶんに きれてた。"]),
  scene({"weather":"rain","time":"afternoon","mood":"curious"},["案内所で葉の模様を写したよ。ぬれたところだけ色が濃くて、紙にも別の島みたいに見えた。","あんないじょで はの もようを うつしたよ。ぬれた ところだけ いろが こくて、かみにも べつの しまみたいに みえた。","I copied a leaf pattern at the hall. The wet patch looked darker, like a little island on my paper.","あんないじょで はの もようお うつしたよ。ぬれた ところだけ いろが こくて、かみにも べつの しまみたいに みえた。"]),
 ],
 kureha:[
  scene({"season":"spring","weather":"clear","time":"morning"},["案内所の前に二つ目印を置いたよ。歩幅の小さな子も、自分の一歩でくらべられるように。","あんないじょの まえに ふたつ めじるしを おいたよ。ほはばの ちいさな こも、じぶんの いっぽで くらべられる ように。","I put two markers outside the hall so even kids with short strides can make the comparison in their own steps.","あんないじょの まえに ふたつ めじるしお おいたよ。ほはばの ちいさな こも、じぶんの いっぽで くらべられる ように。"]),
  scene({"season":"autumn","time":"afternoon","mood":"bright"},["桟橋からの帰り道、上り坂だけ歩数が増えたよ。同じ長さの平らな道でもう一度数えてみよう。","さんばしからの かえりみち、のぼりざかだけ ほすうが ふえたよ。おなじ ながさの たいらな みちで もう いちど かぞえて みよう。","On the way back from the pier, only the uphill part took more steps. I’ll count again on a flat stretch of the same length.","さんばしからの かえりみち、のぼりざかだけ ほすうが ふえたよ。おなじ ながさの たいらな みちで もう いちど かぞえて みよう。"]),
 ],
 naoru:[
  scene({"season":"winter","weather":"clear","time":"morning"},["商店の小箱を朝の光でのぞいたら、ふたの細いみぞにだけ細長い影ができてたよ。","しょうてんの こばこを あさの ひかりで のぞいたら、ふたの ほそい みぞにだけ ほそながい かげが できてたよ。","I peered into a little box in the shop. In the morning light, only the groove in the lid cast a long, thin shadow.","しょうてんの こばこお あさの ひかりで のぞいたら、ふたの ほそい みぞにだけ ほそながい かげが できてたよ。"]),
  scene({"season":"summer","weather":"clear","time":"afternoon"},["木陰で小物の影を写したよ。枝の影がちょうど取っ手に重なって、絵の上で二重になった。","こかげで こものの かげを うつしたよ。えだの かげが ちょうど とってに かさなって、えの うえで にじゅうに なった。","I traced an object’s shadow beneath a tree. A branch shadow landed right on the handle and doubled its outline.","こかげで こものの かげお うつしたよ。えだの かげが ちょうど とってに かさなって、えの うえで にじゅうに なった。"]),
 ],
 makina:[
  scene({"season":"spring","weather":"rain","time":"morning"},["家のそばで目を閉じたよ。葉のしずくと屋根のしずく、間をあけて聞くと区別できた。","いえの そばで めを とじたよ。はの しずくと やねの しずく、まを あけて きくと くべつできた。","I closed my eyes near home. Listening between drips, I could tell the leaves from the roof.","いえの そばで めお とじたよ。はの しずくと やねの しずく、まお あけて きくと くべつできた。"]),
  scene({"weather":"cloudy","time":"afternoon","mood":"curious"},["商店で同じ木箱を二度たたいたよ。底に布を敷いたときだけ、音がすぐに消えた。","しょうてんで おなじ きばこを にど たたいたよ。そこに ぬのを しいた ときだけ、おとが すぐに きえた。","I tapped the same wooden box twice in the shop. The sound died out quickly only when I lined the bottom with cloth.","しょうてんで おなじ きばこお にど たたいたよ。そこに ぬのお しいた ときだけ、おとが すぐに きえた。"]),
 ],
 shigure:[
  scene({"season":"summer","weather":"clear","time":"morning"},["朝、家の近くで木陰の端まで歩いたら、昨日と違う木のところで日なたになった。","あさ、いえの ちかくで こかげの はしまで あるいたら、きのうと ちがう きの ところで ひなたに なった。","This morning I walked to the edge of the shade near home. The sun began at a different tree than yesterday.","あさ、いえの ちかくで こかげの はしまで あるいたら、きのうと ちがう きの ところで ひなたに なった。"]),
  scene({"season":"summer","time":"afternoon","mood":"tired"},["桟橋の暑さを記録したよ。板の上が熱くても、柵の影に足を移すだけで少し楽だった。","さんばしの あつさを きろくしたよ。いたの うえが あつくても、さくの かげに あしを うつすだけで すこし らくだった。","I recorded the heat at the pier. Even when the boards were hot, moving my feet into the railing’s shade helped.","さんばしの あつさお きろくしたよ。いたの うえが あつくても、さくの かげに あしお うつすだけで すこし らくだった。"]),
 ],
 chidori:[
  scene({"season":"spring","weather":"cloudy","time":"morning"},["桟橋の泡が一つだけ岸と逆に流れたよ。柱の向こうで、小さな流れが折り返してたみたい。","さんばしの あわが ひとつだけ きしと ぎゃくに ながれたよ。はしらの むこうで、ちいさな ながれが おりかえしてたみたい。","One bubble at the pier drifted away from the shore. A tiny current seemed to curl back behind a post.","さんばしの あわが ひとつだけ きしと ぎゃくに ながれたよ。はしらの むこうで、ちいさな ながれが おりかえしてたみたい。"]),
  scene({"weather":"rain","time":"afternoon","mood":"bright"},["案内所で雨粒の輪を二つ描いたら、重なったところだけ花びらみたいになったよ！","あんないじょで あまつぶの わを ふたつ かいたら、かさなった ところだけ はなびらみたいに なったよ！","I drew two raindrop rings at the hall. Their overlap looked just like a petal!","あんないじょで あまつぶの わお ふたつ かいたら、かさなった ところだけ はなびらみたいに なったよ！"]),
 ],
};
export function residentDailyScene(seed:string,id:ResidentId,context:ResidentLifeContext):SceneLine|undefined{
 const lines=Object.hasOwn(RESIDENT_DAILY_SCENES,id)?RESIDENT_DAILY_SCENES[id]
  :Object.hasOwn(RESIDENT_EARLY_NEIGHBOR_SCENES,id)?RESIDENT_EARLY_NEIGHBOR_SCENES[id]
  :Object.hasOwn(RESIDENT_ESTABLISHED_NEIGHBOR_SCENES,id)?RESIDENT_ESTABLISHED_NEIGHBOR_SCENES[id]
  :Object.hasOwn(RESIDENT_ROUTINE_NEIGHBOR_SCENES,id)?RESIDENT_ROUTINE_NEIGHBOR_SCENES[id]
  :Object.hasOwn(RESIDENT_SHORE_NEIGHBOR_SCENES,id)?RESIDENT_SHORE_NEIGHBOR_SCENES[id]
  :Object.hasOwn(RESIDENT_LATE_NEIGHBOR_SCENES,id)?RESIDENT_LATE_NEIGHBOR_SCENES[id]:undefined;
 const options=lines?.filter(({when})=>Object.entries(when).every(([k,v])=>context[k as keyof Conditions]===v));
 if(!options?.length)return;
 const i=residentLifeHash([seed,id,context.day,context.time,context.season,context.weather,context.mood].join('|'))%options.length;
 return options[i].line;
}
