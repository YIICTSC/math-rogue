type LocalText=readonly [string,string,string];
export const ISLAND_LEARNING_TOPICS=['math','language','science','social','english'] as const;
export type IslandLearningTopic=typeof ISLAND_LEARNING_TOPICS[number];
export type IslandLearningIdentity=Readonly<{mode:'real'|'play';seed:string;createdAt:number}>;
type Question=Readonly<{label:LocalText;prompt:LocalText;choices:readonly [LocalText,LocalText,LocalText];correct:0|1|2;reason:LocalText;hint:LocalText}>;
export const ISLAND_LEARNING_QUESTIONS={
 math:{
  label:['算数','Math','さんすう'],
  prompt:['畑でトマトを3個、ニンジンを2本収穫しました。合わせていくつ？','You harvested 3 tomatoes and 2 carrots. How many did you harvest in all?','はたけで トマトを 3こ、ニンジンを 2ほん とりました。あわせて いくつ？'],
  choices:[['5つ','5','5つ'],['6つ','6','6つ'],['1つ','1','1つ']],correct:0,
  reason:['合わせた数は、3 + 2 = 5。どちらも1つずつ数えます。','Add the two groups: 3 + 2 = 5. Each tomato and carrot counts as one.','あわせた かずは、3 + 2 = 5。どちらも ひとつずつ かぞえるよ。'],
  hint:['「合わせて」は、2つのグループを1つにした数。どんな計算になるかな？','“In all” means putting the two groups together. What operation does that suggest?','「あわせて」は、ふたつの グループを ひとつに すること。どんな けいさんかな？'],
 },
 language:{
  label:['国語','Japanese','こくご'],
  prompt:['島の友だちに手紙を送ります。封筒に書く「宛名」は何を知らせるもの？','You are sending a letter to a friend on the island. What does the addressee’s name on the envelope tell us?','しまの ともだちに てがみを おくるよ。ふうとうに かく「あてな」は、なにを しらせるのかな？'],
  choices:[['手紙を書いた人','Who wrote the letter','てがみを かいた ひと'],['手紙を届ける相手','Who should receive the letter','てがみを とどける あいて'],['手紙の内容','What the letter says','てがみの なかみ']],correct:1,
  reason:['宛名は届ける相手の名前です。書いた人の名前は差出人です。','The addressee is the person who receives the letter. The writer is the sender.','あてなは、とどける あいての なまえ。かいた ひとの なまえは、さしだしにんだよ。'],
  hint:['封筒を配る人は、「誰から」と「誰へ」のどちらを見れば渡せるかな？','To deliver it, does the carrier need to know who it is from or who it is for?','てがみを わたす ひとは、「だれから」と「だれへ」の どちらを みるかな？'],
 },
 science:{
  label:['理科','Science','りか'],
  prompt:['畑の植物に水をあげました。土の中の水を主に吸うのはどこ？','You watered the garden. Which part of a plant mostly takes up water from the soil?','はたけの しょくぶつに みずを あげたよ。つちの なかの みずを おもに すうのは どこ？'],
  choices:[['花','Flowers','はな'],['葉','Leaves','は'],['根','Roots','ね']],correct:2,
  reason:['根が土の中の水を吸い、茎を通ってほかの部分へ運ばれます。','Roots take up water from the soil. It travels through the stem to the rest of the plant.','ねが つちの なかの みずを すうよ。みずは くきを とおって ほかの ところへ いくよ。'],
  hint:['土の中まで伸びていて、水がしみた土に触れる部分を考えよう。','Think of the part that grows into the soil and touches the wet ground.','つちの なかまで のびて、ぬれた つちに ふれる ところを かんがえよう。'],
 },
 social:{
  label:['社会','Social studies','しゃかい'],
  prompt:['川で島の東と西が分かれています。橋をかけると暮らしはどう変わる？','A river separates the east and west sides of the island. How would a bridge help people?','かわで しまの ひがしと にしが わかれているよ。はしを かけると、くらしは どう かわるかな？'],
  choices:[['川の水がなくなる','The river would disappear','かわの みずが なくなる'],['両岸の人が行き来しやすくなる','People could travel more easily between the banks','りょうがんの ひとが いきき しやすくなる'],['畑の作物がすぐに育つ','Crops would grow right away','はたけの さくもつが すぐに そだつ']],correct:1,
  reason:['橋は両岸をつなぎます。向こう岸へ買い物に行ったり、友だちに会ったりしやすくなります。','A bridge links the banks, making it easier to visit shops or friends across the river.','はしは かわの りょうがんを つなぐよ。むこうぎしへ かいものに いったり、ともだちに あったり しやすくなるよ。'],
  hint:['橋ができると、川の向こうに住む友だちの家へどうやって行けるかな？','Think about getting to a friend’s home on the other bank.','はしが できたら、かわの むこうの ともだちの いえに どうやって いけるかな？'],
 },
 english:{
  label:['英語','English','えいご'],
  prompt:['島のお店で「種を買ってもいいですか？」と英語でたずねます。どの文が合う？','At the island shop, which sentence politely asks whether you can buy seeds?','しまの おみせで「たねを かっても いいですか？」と えいごで たずねるよ。どの ぶんが あうかな？'],
  choices:[['Can I sell some seeds, please?','Can I sell some seeds, please?','Can I sell some seeds, please?'],['Where are my shoes?','Where are my shoes?','Where are my shoes?'],['Can I buy some seeds, please?','Can I buy some seeds, please?','Can I buy some seeds, please?']],correct:2,
  reason:['buy は「買う」、seeds は「種」です。Can I …, please? で丁寧にたずねられます。','“Buy” means get something by paying for it. “Can I …, please?” makes the request polite.','buy は「かう」、seeds は「たね」。Can I …, please? で ていねいに たずねられるよ。'],
  hint:['「買う」は buy、「売る」は sell。種を自分の手元にほしいときは、どちらかな？','Buying puts the seeds in your bag; selling gives them to the shop. Which action do you want?','「かう」は buy、「うる」は sell。たねを じぶんの もちものに いれたいときは、どちらかな？'],
 },
} as const satisfies Record<IslandLearningTopic,Question>;

const isTopic=(v:unknown):v is IslandLearningTopic=>ISLAND_LEARNING_TOPICS.some(id=>id===v);
const validIdentity=(id:IslandLearningIdentity)=>(id.mode==='real'||id.mode==='play')&&typeof id.seed==='string'&&id.seed.length>0&&id.seed.length<=128&&
 Number.isSafeInteger(id.createdAt)&&id.createdAt>=0;
type Store=Pick<Storage,'getItem'|'setItem'>;
export type IslandLearningBoardProgress=Readonly<{code:'loaded'|'empty'|'damaged'|'unavailable';completed:readonly IslandLearningTopic[];raw:string|null}>;
export function islandLearningBoardKey(identity:IslandLearningIdentity):string{
 return 'gakuro-island:learning-board:v1:'+encodeURIComponent(JSON.stringify([identity.mode,identity.seed,identity.createdAt]));
}
export function parseIslandLearningBoard(raw:string|null):readonly IslandLearningTopic[]|null{
 if(!raw||raw.length>160)return null;
 try{
  const d=JSON.parse(raw);
  if(d?.version!==1||!Array.isArray(d.completed)||d.completed.length>ISLAND_LEARNING_TOPICS.length||!d.completed.every(isTopic)||new Set(d.completed).size!==d.completed.length)return null;
  return ISLAND_LEARNING_TOPICS.filter(id=>d.completed.includes(id));
 }catch{return null;}
}
export function loadIslandLearningBoard(storage:Pick<Store,'getItem'>,id:IslandLearningIdentity):IslandLearningBoardProgress{
 try{
  if(!validIdentity(id))return {code:'unavailable',completed:[],raw:null};
  const raw=storage.getItem(islandLearningBoardKey(id)),completed=parseIslandLearningBoard(raw);
  return {code:completed?'loaded':raw===null?'empty':'damaged',completed:completed??[],raw};
 }catch{return {code:'unavailable',completed:[],raw:null};}
}
export type LearningBoardAnswerResult=
 Readonly<{code:'correct';progress:IslandLearningBoardProgress}>|
 Readonly<{code:'incorrect'|'save-failed'|'stale'|'damaged'|'invalid'}>;
export function answerIslandLearningBoard(storage:Store,id:IslandLearningIdentity,topic:IslandLearningTopic,choice:number,
 expected:string|null):LearningBoardAnswerResult{
 if(!isTopic(topic)||!Number.isInteger(choice)||choice<0||choice>2)return {code:'invalid'};
 if(choice!==ISLAND_LEARNING_QUESTIONS[topic].correct)return {code:'incorrect'};
 try{
  if(!validIdentity(id))return {code:'invalid'};
  const current=loadIslandLearningBoard(storage,id);
  if(current.code==='unavailable')return {code:'save-failed'};
  if(current.raw!==expected)return {code:'stale'};
  if(current.code==='damaged')return {code:'damaged'};
  if(current.completed.includes(topic))return {code:'correct',progress:current};
  const completed=ISLAND_LEARNING_TOPICS.filter(t=>current.completed.includes(t)||t===topic);
  const raw=JSON.stringify({version:1,completed});
  storage.setItem(islandLearningBoardKey(id),raw);
  return {code:'correct',progress:{code:'loaded',completed,raw}};
 }catch{return {code:'save-failed'};}
}
