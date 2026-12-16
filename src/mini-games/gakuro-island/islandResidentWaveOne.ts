/** The first four original neighbors after the founding residents. Keep IDs in save order. */
export const ISLAND_RESIDENT_WAVE_ONE=[
 {id:'shizuku',name:'しずく',english:'Shizuku',kind:'otter',home:'dock',start:'dock',end:'shop',shift:0,
   morning:'桟橋で流れを観察',afternoon:'浜で漂着物を仕分け',
   schedule:['Checks the current at the pier','Sorts driftwood on the shore','さんばしで ながれを かんさつ','はまで ひょうちゃくぶつを しわけ'],
   greet:'波が引いた先に、小さな流木が見えるよ。',chat:'流木の形をノートに写すと、海からの手紙みたい。',
   lines:[['なみが ひいた さきに、ちいさな りゅうぼくが みえるよ。','As the water pulls back, you can see a little piece of driftwood.'],['りゅうぼくの かたちを ノートに うつすと、うみからの てがみみたい。','Tracing a piece of driftwood feels like saving a letter from the sea.']]},
 {id:'natsume',name:'なつめ',english:'Natsume',kind:'squirrel',home:'house-2',start:'shop',end:'hall',shift:2,
   morning:'商店に木の実を届ける',afternoon:'作業場で木の実を調べる',
   schedule:['Delivers nuts to the shop','Studies nuts at the workbench','しょうてんに きのみを とどける','さぎょうばで きのみを しらべる'],
   greet:'木の実を振ったら、からんと音がしたよ。',chat:'この木の実の帽子、ちょっとだけ大きいね。',
   lines:[['きのみを ふったら、からんと おとが したよ。','This nut rattled when I shook it.'],['この きのみの ぼうし、ちょっとだけ おおきいね。','The little cap on this nut is a bit too big, isn’t it?']]},
 {id:'kokage',name:'こかげ',english:'Kokage',kind:'owl',home:'house-3',start:'hall',end:'house-1',shift:1,
   morning:'案内所で道しるべを写す',afternoon:'林のそばで地図を直す',
   schedule:['Copies trail signs at the island hall','Edits maps by the woods','あんないじょで みちしるべを うつす','はやしの そばで ちずを なおす'],
   greet:'目じるしを一つ書くと、地図がぐっと読みやすいよ。',chat:'帰り道の目じるしに、好きな木を選んでみて。',
   lines:[['めじるしを ひとつ かくと、ちずが ぐっと よみやすいよ。','Draw one landmark and the whole map becomes easier to read.'],['かえりみちの めじるしに、すきな きを えらんでみて。','Try choosing your favorite tree as a landmark on the way home.']]},
 {id:'azuki',name:'あずき',english:'Azuki',kind:'hedgehog',home:'house-4',start:'house-3',end:'shop',shift:3,
   morning:'小道の草花を手入れ',afternoon:'商店の前を花で飾る',
   schedule:['Tends wildflowers along the path','Decorates the shop with flowers','こみちの くさばなを ていれ','しょうてんの まえを はなで かざる'],
   greet:'花を一輪残すと、帰り道も楽しみになるよ。',chat:'小さな花でも、ならべるとお店が明るくなるね。',
   lines:[['はなを いちりん のこすと、かえりみちも たのしみに なるよ。','Leave a single flower so you have something to look forward to on the way back.'],['ちいさな はなでも、ならべると おみせが あかるく なるね。','Even little flowers can brighten the shop when you line them up.']]},
] as const;
export type IslandWaveOneResidentKind=typeof ISLAND_RESIDENT_WAVE_ONE[number]['kind'];
export const islandWaveOneResidentName=(id:string,fallback:string,lang:number)=>
 lang===1?(ISLAND_RESIDENT_WAVE_ONE.find(npc=>npc.id===id)?.english??fallback):fallback;
export function islandWaveOneSchedule(value:string,lang:number){
 for(const npc of ISLAND_RESIDENT_WAVE_ONE){
  if(value===npc.morning)return npc.schedule[lang===1?0:2];
  if(value===npc.afternoon)return npc.schedule[lang===1?1:3];
 }
}
