/** Permanent residents; append-only IDs preserve previous friendship, errands and mail. */
export const ISLAND_RESIDENT_WAVE_THREE=[
 {id:"akane",name:"あかね",english:"Akane",kind:"cat",
  home:"house-1",start:"shop",end:"hall",shift:12,hours:[390,660,1065,1230],
  morning:"商店で手描きの値札を作る",afternoon:"案内所で色の見本を並べる",schedule:["Makes hand-drawn price tags at the shop","Sets out paint samples at the hall","しょうてんで てがきの ねふだを つくる","あんないじょで いろの みほんを ならべる"],
  greet:"色をふたつ混ぜたら、夕焼けみたいな赤になった！",chat:"値札に絵をそえると、小さな子にも伝わるよ。",lines:[["いろを ふたつ まぜたら、ゆうやけみたいな あかに なった！","I mixed two paints and got a red just like the sunset!"],["ねふだに えを そえると、ちいさな こにも つたわるよ。","A little picture on a price tag helps younger kids read it."]]},
 {id:"rakka",name:"らっか",english:"Rakka",kind:"elephant",
  home:"house-2",start:"hall",end:"house-4",shift:13,hours:[435,750,1110,1290],
  morning:"案内所で道の幅を記録",afternoon:"小道で足音地図を作る",schedule:["Records path widths at the hall","Makes a map of footsteps on the lane","あんないじょで みちの はばを きろく","こみちで あしおとちずを つくる"],
  greet:"ぼくの三歩で、この道の幅を測れたよ。",chat:"砂の上と草の上で、足音の響きが違うんだ。",lines:[["ぼくの さんぽで、この みちの はばを はかれたよ。","I measured this path in three of my steps."],["すなの うえと くさの うえで、あしおとの ひびきが ちがうんだ。","Footsteps sound different on sand and grass."]]},
 {id:"kirari",name:"きらり",english:"Kirari",kind:"penguin",
  home:"house-3",start:"dock",end:"house-1",shift:14,hours:[405,690,1040,1215],
  morning:"桟橋で潮の高さを測る",afternoon:"小道の風向きを記録",schedule:["Measures the tide at the pier","Logs wind direction by the lane","さんばしで しおの たかさを はかる","こみちの かざむきを きろく"],
  greet:"昨日のしるしより、水が指一本ぶん高いよ。",chat:"風向きが変わると、水面の模様も変わるね。",lines:[["きのうの しるしより、みずが ゆび いっぽんぶん たかいよ。","The water is a finger-width higher than yesterday’s mark."],["かざむきが かわると、すいめんの もようも かわるね。","When the wind turns, the water’s pattern changes too."]]},
 {id:"kohaku",name:"こはく",english:"Kohaku",kind:"goat",
  home:"house-4",start:"house-3",end:"shop",shift:15,hours:[450,780,1140,1320],
  morning:"小道で道しるべを掃除",afternoon:"商店で旅の道具を点検",schedule:["Cleans trail markers by the lane","Checks travel supplies at the shop","こみちで みちしるべを そうじ","しょうてんで たびの どうぐを てんけん"],
  greet:"曲がり角のしるしを、低いところにも付けたよ。",chat:"長い道には、ひと息つける場所があると助かるね。",lines:[["まがりかどの しるしを、ひくい ところにも つけたよ。","I put another trail marker down low at the turn."],["ながい みちには、ひといき つける ばしょが あると たすかるね。","On a long walk, it helps to have a place to catch your breath."]]},
 {id:"tsubame",name:"つばめ",english:"Tsubame",kind:"parrot",
  home:"house-1",start:"house-4",end:"dock",shift:16,hours:[475,815,1170,1340],
  morning:"家の前で短い合図を練習",afternoon:"桟橋で風に乗る声を探す",schedule:["Practices short calls near home","Tests how far calls carry at the pier","いえの まえで みじかい あいずを れんしゅう","さんばしで かぜに のる こえを さがす"],
  greet:"長い声より、短い合図のほうが遠くで聞き分けやすいよ。",chat:"合図をまねするときは、音の間も聞いてみて。",lines:[["ながい こえより、みじかい あいずの ほうが とおくで ききわけやすいよ。","Short calls are easier to pick out from far away."],["あいずを まねするときは、おとの あいだも きいてみて。","When you copy a call, listen to the pauses as well."]]},
 {id:"sumire",name:"すみれ",english:"Sumire",kind:"mole",
  home:"house-2",start:"house-1",end:"house-3",shift:17,hours:[370,635,1020,1190],
  morning:"木陰で土をふるいにかける",afternoon:"小道で土の乾き方を比べる",schedule:["Sifts soil in the shade","Compares how soils dry along the lane","こかげで つちを ふるいに かける","こみちで つちの かわきかたを くらべる"],
  greet:"土をふるいにかけると、小石が上に残るよ。",chat:"こっちの土は、朝まいた水がまだ残ってる。",lines:[["つちを ふるいに かけると、こいしが うえに のこるよ。","A sieve leaves the little stones on top."],["こっちの つちは、あさ まいた みずが まだ のこってる。","This soil is still damp from the water I gave it this morning."]]},
] as const;
export type IslandWaveThreeResidentKind=typeof ISLAND_RESIDENT_WAVE_THREE[number]['kind'];
export const islandWaveThreeResidentName=(id:string,fallback:string,lang:number)=>
 lang===1?(ISLAND_RESIDENT_WAVE_THREE.find(npc=>npc.id===id)?.english??fallback):fallback;
export function islandWaveThreeSchedule(value:string,lang:number){
 if(lang===0)return;
 for(const npc of ISLAND_RESIDENT_WAVE_THREE){
  if(value===npc.morning)return npc.schedule[lang===1?0:2];
  if(value===npc.afternoon)return npc.schedule[lang===1?1:3];
 }
}
