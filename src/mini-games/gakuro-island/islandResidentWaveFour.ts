/** These six append-only residents have their own schedules, gifts, and original shapes. */
export const ISLAND_RESIDENT_WAVE_FOUR=[
 {id:'hotaru',name:'ほたる',english:'Hotaru',kind:'red-panda',home:'house-3',start:'hall',end:'dock',shift:18,hours:[415,710,1085,1255],
  morning:'案内所で灯りの位置を記録',afternoon:'桟橋で灯りの見え方を比べる',
  schedule:['Maps lanterns at the hall','Compares how lanterns look from the pier','あんないじょで あかりの ばしょを きろく','さんばしで あかりの みえかたを くらべる'],
  greet:'遠くの灯りって、近づくと色が違って見えるよ。',chat:'まぶしくなくても、帰り道の目印にはなるよ。',
  lines:[['とおくの あかりって、ちかづくと いろが ちがって みえるよ。','A lantern can look like a different color up close.'],['まぶしく なくても、かえりみちの めじるしには なるよ。','A lantern needn’t be dazzling to guide you home.']],
  likes:['charm','shell','carrotSoup'],requests:['wood','shell','flower'],activity:'lanternShadeTest'},
 {id:'ito',name:'いと',english:'Ito',kind:'walrus',home:'house-4',start:'dock',end:'shop',shift:19,hours:[365,670,1000,1190],
  morning:'桟橋で風に強い結び目を試す',afternoon:'商店で巻き方を教える',
  schedule:['Tests sturdy knots at the pier','Shows how to wind rope at the shop','さんばしで かぜに つよい むすびめを ためす','しょうてんで まきかたを おしえる'],
  greet:'ほどきやすい結び目でも、引く方向を変えると強くなる。',chat:'長いひもは、丸める前に端っこを見つけとこう。',
  lines:[['ほどきやすい むすびめでも、ひく ほうこうを かえると つよく なる。','Even an easy-release knot can hold under a pull in the right direction.'],['ながい ひもは、まるめる まえに はしっこを みつけとこう。','Find the ends before you wind a long rope.']],
  likes:['wood','shell','tomisatoWatermelon'],requests:['shell','wood','stone'],activity:'pierKnotPractice'},
 {id:'kanata',name:'かなた',english:'Kanata',kind:'koala',home:'house-2',start:'house-1',end:'hall',shift:20,hours:[465,730,1120,1325],
  morning:'木の下で雲の速さを調べる',afternoon:'案内所で空の記録をつける',
  schedule:['Watches cloud speed from under the trees','Logs sky observations at the hall','きの したで くもの はやさを しらべる','あんないじょで そらの きろくを つける'],
  greet:'同じ木を目印にすると、雲の動きが見えてくるよ。',chat:'空の絵なら、白く残したところも雲にできるよ。',
  lines:[['おなじ きを めじるしに すると、くもの うごきが みえて くるよ。','Watch by the same tree and you can see how the clouds move.'],['そらの えなら、しろく のこした ところも くもに できるよ。','Leave blank space in a sky painting and it can become clouds.']],
  likes:['flower','charm','carrotSoup'],requests:['stone','flower','shell'],activity:'cloudPageWeights'},
 {id:'wakaba',name:'わかば',english:'Wakaba',kind:'capybara',home:'house-1',start:'shop',end:'house-4',shift:21,hours:[430,695,1115,1310],
  morning:'商店で花の水を取り替える',afternoon:'小道の鉢の日当たりを見る',
  schedule:['Changes water for flowers at the shop','Checks sun on pots along the lane','しょうてんで はなの みずを とりかえる','こみちの はちの ひあたりを みる'],
  greet:'午後の日陰が長い鉢には、日陰の好きな草を。',chat:'切り花の茎を斜めに切ると、水に触れるところが広がるよ。',
  lines:[['ごごの ひかげが ながい はちには、ひかげの すきな くさを。','A pot that’s shaded all afternoon needs a plant that likes shade.'],['きりばなの くきを ななめに きると、みずに ふれる ところが ひろがるよ。','Cut a flower stem at a slant and it has more surface touching water.']],
  likes:['bouquet','carrot','tomatoSalad'],requests:['flower','wood','stone'],activity:'seedTrayMarkers'},
 {id:'koyomi',name:'こよみ',english:'Koyomi',kind:'crane',home:'house-3',start:'hall',end:'house-2',shift:22,hours:[395,752,1060,1245],
  morning:'案内所で日にちの札を書く',afternoon:'小道で次の季節のしるしを探す',
  schedule:['Writes date cards at the hall','Looks for signs of the next season','あんないじょで ひにちの ふだを かく','こみちで つぎの きせつの しるしを さがす'],
  greet:'朝の影を毎日描くと、季節の進み方が見えるよ。',chat:'予定のない日には、小さな発見を一つ書くんだ。',
  lines:[['あさの かげを まいにち かくと、きせつの すすみかたが みえるよ。','Draw the morning shadow each day and you can see the season changing.'],['よていの ない ひには、ちいさな はっけんを ひとつ かくんだ。','On an empty day in the calendar, I write down one little discovery.']],
  likes:['bench','flower','tomato'],requests:['wood','flower','shell'],activity:'winterDateCards'},
 {id:'tsugumi',name:'つぐみ',english:'Tsugumi',kind:'armadillo',home:'house-1',start:'house-3',end:'shop',shift:23,hours:[448,790,1155,1345],
  morning:'小道の土に残る跡を調べる',afternoon:'商店で土の模様の紙を並べる',
  schedule:['Examines marks left in trail soil','Sets out soil rubbings at the shop','こみちの つちに のこる あとを しらべる','しょうてんで つちの もようの かみを ならべる'],
  greet:'同じ足あとでも、湿った土だと縁がくっきりするよ。',chat:'石を紙の下に置いて、上からこすると模様が出た！',
  lines:[['おなじ あしあとでも、しめった つちだと ふちが くっきり するよ。','The same footprint has a crisper edge in damp soil.'],['いしを かみの したに おいて、うえから こすると もようが でた！','I rubbed paper over a stone and its pattern appeared!']],
  likes:['stone','bench','watermelonSorbet'],requests:['stone','shell','wood'],activity:'rainTrackRubbings'},
] as const;
export type IslandWaveFourResidentKind=(typeof ISLAND_RESIDENT_WAVE_FOUR)[number]['kind'];
export function islandWaveFourResidentName(id:string,fallback:string,lang:number){
 return lang===1?(ISLAND_RESIDENT_WAVE_FOUR.find(npc=>npc.id===id)?.english??fallback):fallback;
}
export function islandWaveFourSchedule(value:string,lang:number){
 if(lang===0)return;
 for(const npc of ISLAND_RESIDENT_WAVE_FOUR){
  if(value===npc.morning)return npc.schedule[lang===1?0:2];
  if(value===npc.afternoon)return npc.schedule[lang===1?1:3];
 }
}
