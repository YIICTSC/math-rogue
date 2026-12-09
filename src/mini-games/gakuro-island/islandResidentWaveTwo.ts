/** Island neighbors: distinct roles, authored readings, and identities independent of the world seed. */
export const ISLAND_RESIDENT_WAVE_TWO=[
 {id:'takumi',name:'たくみ',english:'Takumi',kind:'beaver',home:'house-2',start:'hall',end:'dock',shift:4,
  morning:'案内所の木材を仕分け',afternoon:'桟橋の板を点検',
  schedule:['Sorts lumber at the hall','Inspects the pier decking','あんないじょの もくざいを しわけ','さんばしの いたを てんけん'],
  greet:'板をたたくと、ゆるんだ場所だけ音が違うよ。',chat:'木目に沿って削ると、板がすべすべになるんだ。',
  lines:[['いたを たたくと、ゆるんだ ばしょだけ おとが ちがうよ。','Tap a plank and loose spots will sound different.'],['もくめに そって けずると、いたが すべすべに なるんだ。','Plane along the grain to make a plank smooth.']]},
 {id:'mizuame',name:'みずあめ',english:'Mizuame',kind:'frog',home:'house-3',start:'dock',end:'house-2',shift:5,
  morning:'水辺で波紋を数える',afternoon:'小道で雨量ノートをつける',
  schedule:['Counts ripples by the water','Logs rainfall by the path','みずべで はもんを かぞえる','こみちで うりょうノートを つける'],
  greet:'水たまりに丸がひとつ、雨の音がひとつ。',chat:'昨日より一目盛り分、雨が多かったよ！',
  lines:[['みずたまりに まるが ひとつ、あめの おとが ひとつ。','One ring in the puddle, one sound of rain.'],['きのうより ひとめもりぶん、あめが おおかったよ！','We had one more mark of rain than yesterday!']]},
 {id:'komore',name:'こもれ',english:'Komore',kind:'deer',home:'house-4',start:'house-1',end:'hall',shift:6,
  morning:'林の木陰を見回る',afternoon:'案内所に落ち葉見本を届ける',
  schedule:['Checks the shade in the woods','Brings leaf samples to the hall','はやしの こかげを みまわる','あんないじょに おちばみほんを とどける'],
  greet:'朝の木陰はながいね。昨日の一歩より、ずっと先まで伸びてる。',chat:'葉っぱを裏返して、葉脈の模様を見てみて。',
  lines:[['あさの こかげは ながいね。きのうの いっぽより、ずっと さきまで のびてる。','Morning shadows are so long. They stretch well past yesterday’s step.'],['はっぱを うらがえして、ようみゃくの もようを みてみて。','Turn over a leaf and look at the pattern of its veins.']]},
 {id:'chokora',name:'ちょこら',english:'Chokora',kind:'bat',home:'house-1',start:'house-4',end:'shop',shift:7,
  morning:'木陰で翼のストレッチ',afternoon:'商店でランタンを磨く',
  schedule:['Stretches her wings in the shade','Polishes lanterns at the shop','こかげで つばさの ストレッチ','しょうてんで ランタンを みがく'],
  greet:'羽をいっぱい広げると、朝でも目が覚めるよ。',chat:'ランタンを磨くと、夜が少しやさしくなるね。',
  lines:[['はねを いっぱい ひろげると、あさでも めが さめるよ。','Stretching my wings wakes me up, even in the morning.'],['ランタンを みがくと、よるが すこし やさしく なるね。','Polishing a lantern makes the night a little kinder.']]},
 {id:'sango',name:'さんご',english:'Sango',kind:'turtle',home:'house-3',start:'dock',end:'shop',shift:8,
  morning:'浜辺で貝の模様を記録',afternoon:'商店の前で見本を乾かす',
  schedule:['Records shell patterns on the shore','Dries samples by the shop','はまべで かいの もようを きろく','しょうてんの まえで みほんを かわかす'],
  greet:'ゆっくり歩くと、砂の上の小さな模様まで見えるんだ。',chat:'光にかざすと、貝のしま模様がよく見えるよ。',
  lines:[['ゆっくり あるくと、すなの うえの ちいさな もようまで みえるんだ。','Walk slowly and you’ll see even the tiny patterns in the sand.'],['ひかりに かざすと、かいの しまもようが よく みえるよ。','Hold a shell up to the light to see its stripes.']]},
 {id:'kinari',name:'きなり',english:'Kinari',kind:'alpaca',home:'house-2',start:'shop',end:'house-3',shift:9,
  morning:'商店で糸の見本を並べる',afternoon:'小道の木陰で糸を巻く',
  schedule:['Arranges yarn samples at the shop','Winds yarn in the shade','しょうてんで いとの みほんを ならべる','こみちの こかげで いとを まく'],
  greet:'やわらかい糸を見つけたよ。今日は何色と合わせようかな？',chat:'糸巻きはあわてず、指でそっと押さえるのがこつ。',
  lines:[['やわらかい いとを みつけたよ。きょうは なにいろと あわせようかな？','I found some soft yarn. What color should go with it today?'],['いとまきは あわてず、ゆびで そっと おさえるのが こつ。','Take your time and hold the yarn lightly as you wind it.']]},
 {id:'suzuna',name:'すずな',english:'Suzuna',kind:'mallard',home:'house-4',start:'hall',end:'house-1',shift:10,
  morning:'案内所で鳥の声を聞き分ける',afternoon:'林の入り口で歌の練習',
  schedule:['Identifies birdsong at the hall','Practices singing by the woods','あんないじょで とりの こえを ききわける','はやしの いりぐちで うたの れんしゅう'],
  greet:'三回鳴いて、一拍お休み。森の声にもリズムがあるよ。',chat:'きのう覚えた歌を、今日は一音だけ高くしてみよう。',
  lines:[['さんかい ないて、いっぱく おやすみ。もりの こえにも リズムが あるよ。','Three calls and a beat of rest. Even the woods have rhythm.'],['きのう おぼえた うたを、きょうは いちおんだけ たかくして みよう。','Let’s sing yesterday’s tune just one note higher today.']]},
 {id:'tsumugi',name:'つむぎ',english:'Tsumugi',kind:'raccoon',home:'house-1',start:'house-2',end:'hall',shift:11,
  morning:'小道で使えそうな小石を選ぶ',afternoon:'案内所で小物を直す',
  schedule:['Chooses useful pebbles by the path','Repairs little objects at the hall','こみちで つかえそうな こいしを えらぶ','あんないじょで こものを なおす'],
  greet:'欠けた石も、角度を変えたらぴったりはまるよ。',chat:'直す前に、外したものを順番通りに並べておくんだ。',
  lines:[['かけた いしも、かくどを かえたら ぴったり はまるよ。','Even a chipped stone can fit if you turn it around.'],['なおす まえに、はずした ものを じゅんばんどおりに ならべて おくんだ。','Before fixing something, line up the parts you took off in order.']]},
] as const;
export type IslandWaveTwoResidentKind=typeof ISLAND_RESIDENT_WAVE_TWO[number]['kind'];
export const islandWaveTwoResidentName=(id:string,fallback:string,lang:number)=>
 lang===1?(ISLAND_RESIDENT_WAVE_TWO.find(npc=>npc.id===id)?.english??fallback):fallback;
export function islandWaveTwoSchedule(value:string,lang:number){
 if(lang===0)return;
 for(const npc of ISLAND_RESIDENT_WAVE_TWO){
  if(value===npc.morning)return npc.schedule[lang===1?0:2];
  if(value===npc.afternoon)return npc.schedule[lang===1?1:3];
 }
}
