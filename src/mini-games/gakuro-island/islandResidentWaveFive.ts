/** New append-only neighbors. The previous 28 keep their original route slots. */
export const ISLAND_RESIDENT_WAVE_FIVE=[
 {id:'iroha',name:'いろは',english:'Iroha',kind:'chameleon',home:'house-1',start:'shop',end:'hall',shift:24,hours:[390,700,1095,1250],
  morning:'商店で布を日なたと日陰に並べる',afternoon:'案内所で色見本を整理',
  schedule:['Compares fabric in sun and shade at the shop','Sorts fabric swatches at the hall','しょうてんで ぬのを ひなたと ひかげに ならべる','あんないじょで いろみほんを せいり'],
  greet:'同じ緑の布でも、日陰では少し青く見えるよ。',chat:'先にどの色を見るかで、次に見る色の印象が違ったんだ。',
  lines:[['おなじ みどりの ぬのでも、ひかげでは すこし あおく みえるよ。','The same green fabric looks a little bluer in the shade.'],['さきに どの いろを みるかで、つぎに みる いろの いんしょうが ちがったんだ。','The first color I look at changes how the next one feels.']],
  likes:['flower','tomatoSalad','charm'],requests:['flower','wood','shell'],activity:'shadeSwatchDay'},
 {id:'uzune',name:'うずね',english:'Uzune',kind:'snail',home:'house-4',start:'house-2',end:'house-3',shift:25,hours:[424,730,1050,1290],
  morning:'小道の端で水たまりを観察',afternoon:'家の近くで丸い小石を並べる',
  schedule:['Watches puddles from the path edge','Sorts round pebbles near home','こみちの はしで みずたまりを みる','いえの ちかくで まるい こいしを ならべる'],
  greet:'小さな水たまりは、風でできた輪がすぐ岸に着くね。',chat:'丸い小石にも、よく見ると少し平らなところがあるよ。',
  lines:[['ちいさな みずたまりは、かぜで できた わが すぐ きしに つくね。','Wind-made ripples reach the edge of a small puddle very quickly.'],['まるい こいしにも、よく みると すこし たいらな ところが あるよ。','Look closely and even a round pebble has a slightly flat spot.']],
  likes:['stone','carrotSoup','shell'],requests:['stone','shell','flower'],activity:'rainPebbleSketch'},
 {id:'minamo',name:'みなも',english:'Minamo',kind:'pelican',home:'house-2',start:'dock',end:'shop',shift:26,hours:[366,674,1015,1190],
  morning:'桟橋でかごを乾かす',afternoon:'商店で拾い物を大きさ別に並べる',
  schedule:['Dries baskets beside the pier','Sorts found treasures by size at the shop','さんばしで かごを かわかす','しょうてんで ひろいものを おおきさべつに ならべる'],
  greet:'かごは裏返すと、底にも風が通るよ。',chat:'拾った物を大きさの順に並べてみたら、小さい方もよく見えた。',
  lines:[['かごは うらがえすと、そこにも かぜが とおるよ。','Turn a basket over to let air reach the base.'],['ひろった ものを おおきさの じゅんに ならべて みたら、ちいさい ほうも よく みえた。','Sorting my finds by size made the little ones easier to see.']],
  likes:['shell','bench','tomisatoWatermelon'],requests:['shell','wood','stone'],activity:'summerShellSort'},
 {id:'ibuki',name:'いぶき',english:'Ibuki',kind:'bison',home:'house-3',start:'hall',end:'house-1',shift:27,hours:[405,755,1105,1305],
  morning:'案内所で風よけを点検',afternoon:'小道で腰掛けの向きを考える',
  schedule:['Checks windbreaks at the hall','Tests which way seats should face along the path','あんないじょで かぜよけを てんけん','こみちで こしかけの むきを かんがえる'],
  greet:'風よけのすき間があると、音が変わるぞ。',chat:'腰掛けをくるっと向け直したら、顔に風が当たらなかった。',
  lines:[['かぜよけの すきまが あると、おとが かわるぞ。','The wind sounds different when there’s a gap in the screen.'],['こしかけを くるっと むけなおしたら、かおに かぜが あたらなかった。','I turned the seat around and the wind stopped blowing in my face.']],
  likes:['bench','wood','carrotSoup'],requests:['wood','stone','shell'],activity:'winterWindbreakCheck'},
 {id:'kasane',name:'かさね',english:'Kasane',kind:'peacock',home:'house-1',start:'shop',end:'dock',shift:28,hours:[465,790,1140,1340],
  morning:'商店で短いリボンを色順に揃える',afternoon:'桟橋で飾りの結び方を試す',
  schedule:['Orders short ribbons by hue at the shop','Tries ribbon knots at the pier','しょうてんで みじかい リボンを いろじゅんに そろえる','さんばしで かざりの むすびかたを ためす'],
  greet:'違う色を一枚ずつ重ねると、端っこがしま模様になる！',chat:'リボンの長さをちょっとずつ変えると、そよぐ順番が見えるよ。',
  lines:[['ちがう いろを いちまいずつ かさねると、はしっこが しまもように なる！','Stack different colors one by one and you get stripes along the edges!'],['りぼんの ながさを ちょっとずつ かえると、そよぐ じゅんばんが みえるよ。','Changing the ribbon lengths lets you see the order they flutter.']],
  likes:['bouquet','charm','watermelonSorbet'],requests:['flower','shell','wood'],activity:'springRibbonPalette'},
 {id:'tsuzura',name:'つづら',english:'Tsuzura',kind:'platypus',home:'house-4',start:'dock',end:'house-2',shift:29,hours:[452,773,1130,1325],
  morning:'桟橋で波が届いた跡を探す',afternoon:'小道で朝と午後の砂を比べる',
  schedule:['Looks for water marks by the pier','Compares morning and afternoon sand along the path','さんばしで なみが とどいた あとを さがす','こみちで あさと ごごの すなを くらべる'],
  greet:'乾いた砂の端と、濡れた砂の端は同じ色じゃない。',chat:'水の通った跡をたどると、小さな坂が見つかったよ。',
  lines:[['かわいた すなの はしと、ぬれた すなの はしは おなじ いろじゃ ない。','Dry and wet sand don’t have quite the same color.'],['みずの とおった あとを たどると、ちいさな さかが みつかったよ。','Following a trickle mark led me to a tiny slope.']],
  likes:['shell','stone','tomato'],requests:['stone','shell','wood'],activity:'afternoonTrailMarks'},
 {id:'tsunogi',name:'つのぎ',english:'Tsunogi',kind:'rhino',home:'house-3',start:'house-4',end:'hall',shift:30,hours:[376,654,1040,1220],
  morning:'家のそばで木の札を拭く',afternoon:'案内所で道しるべの脚を点検',
  schedule:['Wipes wooden signs near home','Checks sign supports at the hall','いえの そばで きの ふだを ふく','あんないじょで みちしるべの あしを てんけん'],
  greet:'札を押しても動かなかったら、支えはちゃんと効いてる。',chat:'地面に置く脚は広げると倒れにくいんだ。',
  lines:[['ふだを おしても うごかなかったら、ささえは ちゃんと きいてる。','If the sign doesn’t move under a push, the brace is working.'],['じめんに おく あしは ひろげると たおれにくいんだ。','A wide stance helps keep a sign from falling over.']],
  likes:['wood','stone','tomatoSalad'],requests:['wood','stone','flower'],activity:'quietSignBraces'},
 {id:'mashiro',name:'ましろ',english:'Mashiro',kind:'lemur',home:'house-2',start:'house-3',end:'dock',shift:31,hours:[480,802,1160,1355],
  morning:'木陰でしま模様を紙に写す',afternoon:'桟橋で夕方の雲を描く',
  schedule:['Jots down stripe patterns in the shade','Sketches late clouds at the pier','こかげで しまもようを かみに うつす','さんばしで ゆうがたの くもを かく'],
  greet:'白と黒のしまも、影が横切ると違う模様になるね。',chat:'夕方の雲を一筆で描くなら、輪郭のどこから始めよう？',
  lines:[['しろと くろの しまも、かげが よこぎると ちがう もように なるね。','A shadow can change the pattern even on black and white stripes.'],['ゆうがたの くもを ひとふでで かくなら、りんかくの どこから はじめよう？','Where would you start if you drew an evening cloud with one stroke?']],
  likes:['flower','carrot','tomisatoWatermelon'],requests:['flower','stone','shell'],activity:'eveningCloudCards'},
] as const;
export type IslandWaveFiveResidentKind=(typeof ISLAND_RESIDENT_WAVE_FIVE)[number]['kind'];
export function islandWaveFiveResidentName(id:string,fallback:string,lang:number){
 return lang===1?(ISLAND_RESIDENT_WAVE_FIVE.find(npc=>npc.id===id)?.english??fallback):fallback;
}
export function islandWaveFiveSchedule(value:string,lang:number){
 if(lang===0)return;
 for(const npc of ISLAND_RESIDENT_WAVE_FIVE){
  if(value===npc.morning)return npc.schedule[lang===1?0:2];
  if(value===npc.afternoon)return npc.schedule[lang===1?1:3];
 }
}
