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
  scene({"season":"spring","time":"evening"},["夕風で花が揺れるたびに、閉じかけの花びらから香りがちょこんと出てきたよ。","ゆうかぜで はなが ゆれる たびに、とじかけの はなびらから かおりが ちょこんと でてきたよ。","Every time the evening breeze rocked the flowers, a tiny puff of scent escaped the closing petals.","ゆうかぜで はなが ゆれる たびに、とじかけの はなびらから かおりが ちょこんと でてきたよ。"]),
  scene({"weather":"clear","mood":"bright"},["細い枝と丸い石で、花のそばに目印を作ったよ。明日も同じ花を見に来るんだ！","ほそい えだと まるい いしで、はなの そばに めじるしを つくったよ。あしたも おなじ はなを みに くるんだ！","I marked a flower with a twig and a round stone. I’m coming back to see that same flower tomorrow!","ほそい えだと まるい いしで、はなの そばに めじるしお つくったよ。あしたも おなじ はなお みに くるんだ！"]),
 ],
 tsumugi:[
  scene({"season":"winter","time":"morning"},["朝の光が低いと、結び目の影が長くのびるね。布の裏から見ても向きが分かったよ。","あさの ひかりが ひくいと、むすびめの かげが ながく のびるね。ぬのの うらから みても むきが わかったよ。","Low morning light stretches a knot’s shadow. I could tell which way it faced even from the back of the cloth.","あさの ひかりが ひくいと、むすびめの かげが ながく のびるね。ぬのの うらから みても むきが わかったよ。"]),
  scene({"weather":"rain","mood":"tired"},["布の端を一段ずつ縫っていたよ。きりのいいところまで進んだら、今日はここまで。","ぬのの はしを いちだんずつ ぬっていたよ。きりの いい ところまで すすんだら、きょうは ここまで。","I’ve been stitching the hem one row at a time. I’ll reach a good stopping point and call it a day.","ぬのの はしお いちだんずつ ぬっていたよ。きりの いい ところまで すすんだら、きょうわ ここまで。"]),
 ],
};
export function residentDailyScene(seed:string,id:ResidentId,context:ResidentLifeContext):SceneLine|undefined{
 const lines=Object.hasOwn(RESIDENT_DAILY_SCENES,id)?RESIDENT_DAILY_SCENES[id]
  :Object.hasOwn(RESIDENT_EARLY_NEIGHBOR_SCENES,id)?RESIDENT_EARLY_NEIGHBOR_SCENES[id]:undefined;
 const options=lines?.filter(({when})=>Object.entries(when).every(([k,v])=>context[k as keyof Conditions]===v));
 if(!options?.length)return;
 const i=residentLifeHash([seed,id,context.day,context.time,context.season,context.weather,context.mood].join('|'))%options.length;
 return options[i].line;
}
