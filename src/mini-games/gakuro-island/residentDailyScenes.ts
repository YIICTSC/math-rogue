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
export function residentDailyScene(seed:string,id:ResidentId,context:ResidentLifeContext):SceneLine|undefined{
 if(!Object.hasOwn(RESIDENT_DAILY_SCENES,id))return;
 const options=RESIDENT_DAILY_SCENES[id]?.filter(({when})=>Object.entries(when).every(([k,v])=>context[k as keyof Conditions]===v));
 if(!options?.length)return;
 const i=residentLifeHash([seed,id,context.day,context.time,context.season,context.weather,context.mood].join('|'))%options.length;
 return options[i].line;
}
