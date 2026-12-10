/** Permanent neighbors added after all previous resident cohorts. */
export const ISLAND_RESIDENT_WAVE_EIGHT=[
 {id:"isana",name:"いさな",english:"Isana",kind:"cormorant",home:"house-2",start:"dock",end:"hall",shift:48,hours:[373,681,1037,1230],
  morning:"桟橋で風と波の向きを見る",afternoon:"案内所で羽の形を描く",
  schedule:["Watches wind and waves at the pier","Sketches feather shapes at the hall","さんばしで かぜと なみの むきを みる","あんないじょで はねの かたちを かく"],
  greet:"風と波の向きが、いつも同じとは限らないんだ。",chat:"風が弱い朝に、羽を広げて乾かすよ。",lines:[["かぜと なみの むきが、いつも おなじとは かぎらないんだ。","The wind and waves don’t always move the same way."],["かぜが よわい あさに、はねを ひろげて かわかすよ。","I spread my feathers to dry on mornings with little wind."]],
  likes:["shell","bench","bouquet"],requests:["shell","wood","stone"],activity:"morningPierWind"},
 {id:"hiyori",name:"ひより",english:"Hiyori",kind:"dik-dik",home:"house-1",start:"house-3",end:"shop",shift:49,hours:[414,751,1107,1290],
  morning:"家のそばで若葉の位置を覚える",afternoon:"商店で小さなかごを整える",
  schedule:["Remembers where new leaves grow near home","Tidies small baskets at the shop","いえの そばで わかばの いちを おぼえる","しょうてんで ちいさな かごを ととのえる"],
  greet:"低い枝の若葉なら、背伸びしなくても届くよ。",chat:"小さなかごだと、拾った葉が重なりにくいね。",lines:[["ひくい えだの わかばなら、せのび しなくても とどくよ。","I can reach new leaves on low branches without stretching."],["ちいさな かごだと、ひろった はが かさなりにくいね。","Leaves don’t stack up as much if I split them among small baskets."]],
  likes:["flower","charm","tomato"],requests:["flower","wood","stone"],activity:"springLowLeaves"},
 {id:"nobara",name:"のばら",english:"Nobara",kind:"prairie-dog",home:"house-3",start:"shop",end:"house-2",shift:50,hours:[435,768,1119,1305],
  morning:"商店で糸の色を色順に並べる",afternoon:"家の近くで旗の向きを見る",
  schedule:["Arranges thread by color at the shop","Checks which way the flags point near home","しょうてんで いとの いろを いろじゅんに ならべる","いえの ちかくで はたの むきを みる"],
  greet:"濃い糸と薄い糸を並べると、どっちも目立つね。",chat:"遠くからでも見えるように、旗に太い線を入れたよ。",lines:[["こい いとと うすい いとを ならべると、どっちも めだつね。","Light and dark thread both stand out when you put them together."],["とおくからでも みえる ように、はたに ふとい せんを いれたよ。","I drew a bold line on the flag so you can see it from farther away."]],
  likes:["charm","wood","bench"],requests:["wood","stone","shell"],activity:"flagContrast"},
 {id:"susuki",name:"すすき",english:"Susuki",kind:"lynx",home:"house-4",start:"house-2",end:"dock",shift:51,hours:[465,790,1151,1370],
  morning:"家の近くで朝の足音を聞く",afternoon:"桟橋で夕方の影を見比べる",
  schedule:["Listens to morning footsteps near home","Compares twilight shadows at the pier","いえの ちかくで あさの あしおとを きく","さんばしで ゆうがたの かげを みくらべる"],
  greet:"歩く速さを変えると、足音の並び方も変わるね。",chat:"長い影の先に、小さな枝の形まで見えてる。",lines:[["あるく はやさを かえると、あしおとの ならびかたも かわるね。","Change your pace and the pattern of footsteps changes too."],["ながい かげの さきに、ちいさな えだの かたちまで みえてる。","I can see the shape of a tiny twig at the end of that long shadow."]],
  likes:["stone","wood","watermelonSorbet"],requests:["stone","wood","shell"],activity:"snowTrackBeats"},
 {id:"tsukushi",name:"つくし",english:"Tsukushi",kind:"kakapo",home:"house-2",start:"hall",end:"house-1",shift:52,hours:[487,820,1172,1357],
  morning:"案内所で葉の色を紙に記す",afternoon:"木陰で葉の向きを比べる",
  schedule:["Records leaf colors at the hall","Looks at the way leaves face under a tree","あんないじょで はの いろを かみに しるす","こかげで はの むきを くらべる"],
  greet:"ひっくり返した葉っぱを見たら、少し白っぽかった。",chat:"葉っぱに光があたると、すじまでよく見えるね。",lines:[["ひっくり かえした はっぱを みたら、すこし しろっぽかった。","I turned the leaf over and its underside looked a little lighter."],["はっぱに ひかりが あたると、すじまで よく みえるね。","Light makes it easier to see all the veins in a leaf."]],
  likes:["flower","tomatoSalad","stone"],requests:["flower","wood","stone"],activity:"autumnLeafFaces"},
 {id:"hibiki",name:"ひびき",english:"Hibiki",kind:"jerboa",home:"house-1",start:"house-4",end:"hall",shift:53,hours:[403,734,1100,1274],
  morning:"家のそばで小さな段差を調べる",afternoon:"案内所で歩幅の印を並べる",
  schedule:["Looks for small steps near home","Lays out stride markers at the hall","いえの そばで ちいさな だんさを しらべる","あんないじょで ほはばの しるしを ならべる"],
  greet:"ぴょんと跳ぶ前に、着く場所をしっかり見るよ。",chat:"小さな石を並べたら、一歩の長さがよく分かった。",lines:[["ぴょんと とぶ まえに、つく ばしょを しっかり みるよ。","I look at my landing spot before I hop."],["ちいさな いしを ならべたら、いっぽの ながさが よく わかった。","A row of small stones showed how long a step really is."]],
  likes:["stone","flower","shell"],requests:["stone","wood","shell"],activity:"stepSpacingDay"},
 {id:"aoba",name:"あおば",english:"Aoba",kind:"wombat",home:"house-3",start:"house-1",end:"shop",shift:54,hours:[395,727,1058,1258],
  morning:"家のそばで小さな石の形を比べる",afternoon:"商店で木の箱を積み直す",
  schedule:["Compares small stone shapes near home","Restacks wooden crates at the shop","いえの そばで ちいさな いしの かたちを くらべる","しょうてんで きの はこを つみなおす"],
  greet:"下が平らな石は、上に物を置きやすいぞ。",chat:"重い箱を下にすると、ぐらつきが小さくなった。",lines:[["したが たいらな いしは、うえに ものを おきやすいぞ。","It’s easier to set an object on a stone that has a flat base."],["おもい はこを したに すると、ぐらつきが ちいさく なった。","The stack wobbled less when I put the heavy box at the bottom."]],
  likes:["wood","stone","wood"],requests:["wood","stone","shell"],activity:"rainCrateRest"},
 {id:"amane",name:"あまね",english:"Amane",kind:"toucan",home:"house-4",start:"shop",end:"dock",shift:55,hours:[456,785,1136,1326],
  morning:"商店で果物の色を比べる",afternoon:"桟橋の帰り道で実を数える",
  schedule:["Compares fruit colors at the shop","Counts fruit along the way back from the pier","しょうてんで くだものの いろを くらべる","さんばしの かえりみちで みを かぞえる"],
  greet:"明るい色の実は、葉っぱの間でも見つけやすいね。",chat:"色が違っても同じ木の実かもしれないよ。",lines:[["あかるい いろの みは、はっぱの あいだでも みつけやすいね。","Bright fruit is easier to spot between the leaves."],["いろが ちがっても おなじ きの みかも しれないよ。","Fruit of different colors might still come from the same tree."]],
  likes:["tomisatoWatermelon","flower","flower"],requests:["flower","wood","stone"],activity:"summerFruitColors"}
] as const;
export type IslandWaveEightResidentKind=(typeof ISLAND_RESIDENT_WAVE_EIGHT)[number]['kind'];
export function islandWaveEightResidentName(id:string,fallback:string,lang:number){
 return lang===1?(ISLAND_RESIDENT_WAVE_EIGHT.find(npc=>npc.id===id)?.english??fallback):fallback;
}
export function islandWaveEightSchedule(value:string,lang:number){
 if(lang===0)return;
 for(const npc of ISLAND_RESIDENT_WAVE_EIGHT){
  if(value===npc.morning)return npc.schedule[lang===1?0:2];
  if(value===npc.afternoon)return npc.schedule[lang===1?1:3];
 }
}

/** Pronunciation only; captions preserve the written subject particles. */
export const islandWaveEightReadSubject=(kana:string)=>
 kana.replace(/(たいらな いし|あかるい いろの み)は、/g,'$1わ、')
     .replace(/そこから さきは /g,'そこから さきわ ');
