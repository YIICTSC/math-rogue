/** Permanent neighbors added after all previous resident cohorts. */
export const ISLAND_RESIDENT_WAVE_SEVEN=[
 {id:"chisato",name:"ちさと",english:"Chisato",kind:"puffin",home:"house-1",start:"dock",end:"shop",shift:40,hours:[391,698,1070,1240],
  morning:"桟橋で水面の光を数える",afternoon:"商店で白と黒の貝を並べる",
  schedule:["Counts light flecks at the pier","Sorts white and black shells at the shop","さんばしで すいめんの ひかりを かぞえる","しょうてんで しろと くろの かいを ならべる"],
  greet:"水面で光が短く見えたり長く見えたりするよ。",chat:"貝がらを白と黒で交互に並べたら、道みたい。",lines:[["すいめんで ひかりが みじかく みえたり ながく みえたり するよ。","Flecks of light look longer and shorter on the water."],["かいがらを しろと くろで こうごに ならべたら、みちみたい。","A row of alternating white and black shells looks like a little path."]],
  likes:["shell","flower","bouquet"],requests:["shell","wood","stone"],activity:"springPierGlints"},
 {id:"fuuta",name:"ふうた",english:"Fuuta",kind:"yak",home:"house-2",start:"hall",end:"house-4",shift:41,hours:[408,749,1100,1294],
  morning:"案内所で風をよける囲いを考える",afternoon:"家の近くで日よけの影を調べる",
  schedule:["Plans a wind shelter at the hall","Checks the shade from awnings near home","あんないじょで かぜを よける かこいを かんがえる","いえの ちかくで ひよけの かげを しらべる"],
  greet:"風よけのそばで、葉っぱが飛ぶ向きが変わった。",chat:"時間が変わると、日よけの影がずれていくぞ。",lines:[["かぜよけの そばで、はっぱが とぶ むきが かわった。","The windbreak changed where the leaves were blown."],["じかんが かわると、ひよけの かげが ずれて いくぞ。","As the day moves on, the awning’s shadow moves too."]],
  likes:["wood","bench","tomato"],requests:["wood","stone","shell"],activity:"winterWindRibbon"},
 {id:"itsuha",name:"いつは",english:"Itsuha",kind:"pangolin",home:"house-3",start:"house-1",end:"hall",shift:42,hours:[452,786,1134,1286],
  morning:"家の近くで葉の重なり方を観察",afternoon:"案内所で模様をうつす",
  schedule:["Studies overlapping leaves near home","Copies repeating patterns at the hall","いえの ちかくで はの かさなりかたを かんさつ","あんないじょで もようを うつす"],
  greet:"葉っぱを少しだけずらすと、すき間が同じ形になる。",chat:"うろこのような模様を紙に写してみようかな。",lines:[["はっぱを すこしだけ ずらすと、すきまが おなじ かたちに なる。","Offset the leaves a little and the gaps all take the same shape."],["うろこの ような もようを かみに うつして みようかな。","I might try drawing a pattern that looks like scales."]],
  likes:["flower","stone","bench"],requests:["flower","wood","stone"],activity:"leafScaleRubbings"},
 {id:"kureha",name:"くれは",english:"Kureha",kind:"secretarybird",home:"house-4",start:"hall",end:"dock",shift:43,hours:[377,682,1047,1228],
  morning:"案内所で歩幅の目印をつける",afternoon:"桟橋の帰り道で歩数を数える",
  schedule:["Marks step lengths at the hall","Counts steps back from the pier","あんないじょで ほはばの めじるしを つける","さんばしの かえりみちで ほすうを かぞえる"],
  greet:"同じ道をゆっくり歩くと、歩数が増えることもあるね。",chat:"大きな一歩と小さな一歩、地面に目印を置いてみよう。",lines:[["おなじ みちを ゆっくり あるくと、ほすうが ふえる ことも あるね。","You might take more steps along the same path when you walk slowly."],["おおきな いっぽと ちいさな いっぽ、じめんに めじるしを おいて みよう。","Let’s mark a long step and a short step on the ground."]],
  likes:["stone","shell","watermelonSorbet"],requests:["stone","wood","shell"],activity:"longShortSteps"},
 {id:"naoru",name:"なおる",english:"Naoru",kind:"tarsier",home:"house-1",start:"shop",end:"house-2",shift:44,hours:[478,810,1150,1345],
  morning:"商店で小さな入れ物を調べる",afternoon:"木陰で小物の影を写す",
  schedule:["Inspects small containers at the shop","Traces shadows of tiny objects under a tree","しょうてんで ちいさな いれものを しらべる","こかげで こものの かげを うつす"],
  greet:"入れ物の口が広いと、底まで明るく見えるね。",chat:"夕方になると、小さな物の影も長く伸びるよ。",lines:[["いれものの くちが ひろいと、そこまで あかるく みえるね。","A wide opening lets more light reach the bottom."],["ゆうがたに なると、ちいさな ものの かげも ながく のびるよ。","Small objects cast long shadows in the evening too."]],
  likes:["charm","stone","stone"],requests:["shell","wood","stone"],activity:"tinyContainerShadows"},
 {id:"makina",name:"まきな",english:"Makina",kind:"fennec",home:"house-2",start:"house-4",end:"shop",shift:45,hours:[495,823,1175,1364],
  morning:"家の近くで朝の音を聞く",afternoon:"商店で木箱の音を比べる",
  schedule:["Listens for morning sounds near home","Compares the sound of crates at the shop","いえの ちかくで あさの おとを きく","しょうてんで きばこの おとを くらべる"],
  greet:"角をたたいた音と、まんなかをたたいた音、違うよ。",chat:"木箱を開けると、ひびきが変わるんだ。",lines:[["かどを たたいた おとと、まんなかを たたいた おと、ちがうよ。","A tap on the corner sounds different from a tap in the middle."],["きばこを あけると、ひびきが かわるんだ。","Open the crate and the echo changes."]],
  likes:["flower","wood","shell"],requests:["wood","stone","shell"],activity:"rainWoodSound"},
 {id:"shigure",name:"しぐれ",english:"Shigure",kind:"tapir",home:"house-3",start:"house-2",end:"dock",shift:46,hours:[398,719,1038,1254],
  morning:"家の近くで木陰の広さを調べる",afternoon:"桟橋のそばで暑い場所を記録する",
  schedule:["Checks the width of shade near home","Notes warm spots near the pier","いえの ちかくで こかげの ひろさを しらべる","さんばしの そばで あつい ばしょを きろく する"],
  greet:"同じ場所でも、地面と木のそばで涼しさが違うよ。",chat:"ひと休みするなら、風が通るところを探そう。",lines:[["おなじ ばしょでも、じめんと きの そばで すずしさが ちがうよ。","The ground and the spot beside the tree feel different, even here."],["ひとやすみ するなら、かぜが とおる ところを さがそう。","Look for a place with a breeze if you want a break."]],
  likes:["stone","carrotSoup","wood"],requests:["flower","wood","stone"],activity:"summerCoolBreeze"},
 {id:"chidori",name:"ちどり",english:"Chidori",kind:"axolotl",home:"house-4",start:"dock",end:"hall",shift:47,hours:[455,777,1142,1334],
  morning:"桟橋で流れる泡の向きを観察",afternoon:"案内所で水の輪を描く",
  schedule:["Watches drifting bubbles by the pier","Draws ripples at the hall","さんばしで ながれる あわの むきを かんさつ","あんないじょで みずの わを かく"],
  greet:"泡に目を向けると、水が動いているのが分かるね。",chat:"しずくが二つ落ちると、輪がぶつかって面白い形になる。",lines:[["あわに めを むけると、みずが うごいて いるのが わかるね。","Watch a bubble and you can see which way the water moves."],["しずくが ふたつ おちると、わが ぶつかって おもしろい かたちに なる。","Two falling drops make ripples that meet in interesting shapes."]],
  likes:["wood","shell","flower"],requests:["stone","wood","shell"],activity:"waterRingSketch"}
] as const;
export type IslandWaveSevenResidentKind=(typeof ISLAND_RESIDENT_WAVE_SEVEN)[number]['kind'];
export function islandWaveSevenResidentName(id:string,fallback:string,lang:number){
 return lang===1?(ISLAND_RESIDENT_WAVE_SEVEN.find(npc=>npc.id===id)?.english??fallback):fallback;
}
export function islandWaveSevenSchedule(value:string,lang:number){
 if(lang===0)return;
 for(const npc of ISLAND_RESIDENT_WAVE_SEVEN){
  if(value===npc.morning)return npc.schedule[lang===1?0:2];
  if(value===npc.afternoon)return npc.schedule[lang===1?1:3];
 }
}
