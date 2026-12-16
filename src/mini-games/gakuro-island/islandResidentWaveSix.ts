/** Permanent neighbors added after all previous resident cohorts. */
export const ISLAND_RESIDENT_WAVE_SIX=[
 {id:"ayame",name:"あやめ",english:"Ayame",kind:"kingfisher",home:"house-1",start:"dock",end:"shop",shift:32,hours:[383,704,1080,1235],
  morning:"桟橋で水面の色を観察",afternoon:"商店で色紙を並べる",
  schedule:["Watches reflections by the pier","Sorts colored paper at the shop","さんばしで すいめんの いろを かんさつ","しょうてんで いろがみを ならべる"],
  greet:"水面の青は、空の色だけじゃないよ。",chat:"風が止むと、色の境目も静かになるね。",lines:[["すいめんの あおは、そらの いろだけじゃ ないよ。","The blue on the water isn’t only from the sky."],["かぜが やむと、いろの さかいめも しずかに なるね。","When the wind drops, the borders between colors settle too."]],
  likes:["shell","flower","bouquet"],requests:["shell","wood","stone"],activity:"springReflection"},
 {id:"kaede",name:"かえで",english:"Kaede",kind:"moose",home:"house-2",start:"hall",end:"house-4",shift:33,hours:[415,756,1110,1310],
  morning:"案内所で落ち葉の形を調べる",afternoon:"家の近くで枝の長さを測る",
  schedule:["Studies leaf shapes at the hall","Measures fallen branches near home","あんないじょで おちばの かたちを しらべる","いえの ちかくで えだの ながさを はかる"],
  greet:"丸い葉ととがった葉、くふうが違うんだ。",chat:"枝は端をそろえると比べやすいぞ。",lines:[["まるい はと とがった は、くふうが ちがうんだ。","Round leaves and pointed leaves solve things differently."],["えだは はしを そろえると くらべやすいぞ。","Line up the ends to make branches easier to compare."]],
  likes:["wood","stone","tomato"],requests:["wood","stone","shell"],activity:"fallLeafPress"},
 {id:"oribe",name:"おりべ",english:"Oribe",kind:"armadillo-lizard",home:"house-3",start:"house-1",end:"hall",shift:34,hours:[447,783,1140,1280],
  morning:"家の近くで小石の模様を見る",afternoon:"案内所で石の見本を整理",
  schedule:["Examines pebble patterns near home","Sorts the hall’s stone samples","いえの ちかくで こいしの もようを みる","あんないじょで いしの みほんを せいり"],
  greet:"しま模様は、石をぬらすとはっきりする。",chat:"似た石も、置き方を変えると面白いね。",lines:[["しまもようは、いしを ぬらすと はっきり する。","Stripes show up more clearly when you wet a stone."],["にた いしも、おきかたを かえると おもしろいね。","Even similar stones look interesting from another side."]],
  likes:["stone","wood","bench"],requests:["stone","wood","shell"],activity:"wetStonePatterns"},
 {id:"miharu",name:"みはる",english:"Miharu",kind:"flamingo",home:"house-4",start:"dock",end:"hall",shift:35,hours:[373,675,1005,1215],
  morning:"桟橋で浅瀬を見張る",afternoon:"案内所で潮の記録をつける",
  schedule:["Watches the shallows from the pier","Keeps tide notes at the hall","さんばしで あさせを みはる","あんないじょで しおの きろくを つける"],
  greet:"水の深さは波の色で見当がつくよ。",chat:"きのうより岸に近くまで水が来てたね。",lines:[["みずの ふかさは なみの いろで けんとうが つくよ。","The color of the waves gives a clue about depth."],["きのうより きしに ちかくまで みずが きてたね。","The water came closer to the shore than yesterday."]],
  likes:["shell","stone","watermelonSorbet"],requests:["stone","wood","shell"],activity:"tideMarkStones"},
 {id:"nagiha",name:"なぎは",english:"Nagiha",kind:"capuchin",home:"house-1",start:"shop",end:"house-2",shift:36,hours:[466,805,1145,1335],
  morning:"商店で長さの違うひもを比べる",afternoon:"家の近くで結び目を練習",
  schedule:["Compares cord lengths at the shop","Practices knots near home","しょうてんで ながさの ちがう ひもを くらべる","いえの ちかくで むすびめを れんしゅう"],
  greet:"同じひもでも結び目を作ると短くなるよ。",chat:"ほどくときのために、端を残しておくんだ。",lines:[["おなじ ひもでも むすびめを つくると みじかく なるよ。","A knot makes even the same piece of string shorter."],["ほどく ときの ために、はしを のこして おくんだ。","Leave a little tail so a knot is easier to undo."]],
  likes:["charm","wood","stone"],requests:["wood","stone","shell"],activity:"brightKnotPractice"},
 {id:"hirune",name:"ひるね",english:"Hirune",kind:"sloth",home:"house-2",start:"house-4",end:"shop",shift:37,hours:[490,820,1180,1360],
  morning:"家の近くで日なたを探す",afternoon:"商店で風の通り道を考える",
  schedule:["Looks for a sun patch near home","Finds the path of a breeze past the shop","いえの ちかくで ひなたを さがす","しょうてんで かぜの とおりみちを かんがえる"],
  greet:"日なたを追いかけると、島を一周しそうだ。",chat:"急がないと、風の音がよく聞こえるね。",lines:[["ひなたを おいかけると、しまを いっしゅう しそうだ。","If I follow every sun patch, I might circle the whole island."],["いそがないと、かぜの おとが よく きこえるね。","The wind sounds clearer when you don’t rush."]],
  likes:["bench","flower","shell"],requests:["flower","wood","stone"],activity:"winterSunSpot"},
 {id:"asabo",name:"あさぼ",english:"Asabo",kind:"aardvark",home:"house-3",start:"house-2",end:"dock",shift:38,hours:[397,717,1035,1265],
  morning:"家の近くで土の手ざわりを調べる",afternoon:"桟橋で砂の乾き方を比べる",
  schedule:["Feels different soils near home","Compares how sand dries by the pier","いえの ちかくで つちの てざわりを しらべる","さんばしで すなの かわきかたを くらべる"],
  greet:"手でさわると、土のつぶの大きさが分かるよ。",chat:"ぱらぱらの砂と湿った砂は、形の残り方が違う。",lines:[["てで さわると、つちの つぶの おおきさが わかるよ。","You can feel the size of soil grains with your fingers."],["ぱらぱらの すなと しめった すなは、かたちの のこりかたが ちがう。","Loose and damp sand hold shapes differently."]],
  likes:["stone","carrotSoup","wood"],requests:["shell","wood","stone"],activity:"cloudySandMolds"},
 {id:"tomoru",name:"ともる",english:"Tomoru",kind:"glider",home:"house-4",start:"hall",end:"dock",shift:39,hours:[458,780,1150,1345],
  morning:"案内所で看板の影を写す",afternoon:"桟橋で夕方の影を測る",
  schedule:["Traces sign shadows at the hall","Measures evening shadows at the pier","あんないじょで かんばんの かげを うつす","さんばしで ゆうがたの かげを はかる"],
  greet:"看板の影は、朝と昼でずいぶん違うね。",chat:"夕方の影なら、手を伸ばすとずっと長く見える。",lines:[["かんばんの かげは、あさと ひるで ずいぶん ちがうね。","A sign’s shadow is very different at dawn and at noon."],["ゆうがたの かげなら、てを のばすと ずっと ながく みえる。","Stretch out your arm at dusk to see a much longer shadow."]],
  likes:["wood","charm","flower"],requests:["wood","stone","shell"],activity:"eveningShadowMap"}
] as const;
export type IslandWaveSixResidentKind=(typeof ISLAND_RESIDENT_WAVE_SIX)[number]['kind'];
export function islandWaveSixResidentName(id:string,fallback:string,lang:number){
 return lang===1?(ISLAND_RESIDENT_WAVE_SIX.find(npc=>npc.id===id)?.english??fallback):fallback;
}
export function islandWaveSixSchedule(value:string,lang:number){
 if(lang===0)return;
 for(const npc of ISLAND_RESIDENT_WAVE_SIX){
  if(value===npc.morning)return npc.schedule[lang===1?0:2];
  if(value===npc.afternoon)return npc.schedule[lang===1?1:3];
 }
}

/** Voice-only subject particles, not subtitle spelling. */
export const islandWaveSixReadSubject=(kana:string)=>
 kana.replace(/(すいめんの あお|えだ|しまもよう|みずの ふかさ|しめった すな|かんばんの かげ|ゆうがたの かげ)は[、 ]/g,
  match=>match.slice(0,-2)+'わ'+match.at(-1));
