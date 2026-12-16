import {getConditions,type IslandState,type Season} from './engine';

type Text=readonly [string,string,string];
type Choice=0|1|2;
type Step={prompt:Text;options:readonly [Text,Text,Text];correct:Choice;hint:Text};
type Project={name:Text;steps:readonly [Step,Step]};
export const GUIDE_HALL_HOURS=[8,18] as const;
export const GUIDE_HALL_SEASON_ORDER=['spring','summer','autumn','winter'] as const;
export const GUIDE_HALL_KEEPER={x:2,z:.13,color:'#398675'} as const;
export function guideHallHours(state:IslandState){
 const t=getConditions(state);
 return {...t,hasKeeper:t.hour>=GUIDE_HALL_HOURS[0]&&t.hour<GUIDE_HALL_HOURS[1]};
}
export const GUIDE_HALL_PROJECTS={
 spring:{
  name:['春：道しるべの見本','Spring: Trail sign model','はる：みちしるべの みほん'],
  steps:[
   {prompt:['外で使う、かたい板の道しるべ。土台の材料は？','Which material makes a firm trail sign for outdoors?','そとで つかう かたい いた。なにで つくる？'],
    options:[['紙','Paper','かみ'],['木の板','Wooden board','きの いた'],['布','Cloth','ぬの']],correct:1,
    hint:['かたくて形を保てる材料を選ぼう。','Choose a rigid material that holds its shape.','かたくて かたちが くずれない ものを えらぼう。']},
   {prompt:['分かれ道で読む人のために、どこに立てる？','Where can walkers see the sign before choosing a path?','どこに おくと、みちを えらぶ まえに よめる？'],
    options:[['分かれ道の手前','Before the fork','わかれみちの てまえ'],['行き止まりの奥','Beyond the dead end','いきどまりの おく'],['収納箱の中','In a cupboard','はこの なか']],correct:0,
    hint:['道を選ぶ前に見える場所を考えよう。','Think where people can see it before choosing.','みちを えらぶ まえに みえる ところだよ。']},
  ],
 },
 summer:{
  name:['夏：日よけの見本','Summer: Shade canopy model','なつ：ひよけの みほん'],
  steps:[
   {prompt:['柱に張る、折りたためる日よけ。何を使う？','Which material can stretch over poles and fold away?','はしらに はって、たためる ひよけを つくるには？'],
    options:[['石の板','Stone slab','いしの いた'],['土','Soil','つち'],['厚手の布','Heavy cloth','あつい ぬの']],correct:2,
    hint:['柱に張れて、使わないときはたためる材料だよ。','Look for something you can stretch and later fold.','はってから たためる ものを えらぼう。']},
   {prompt:['暑い日にみんなが休める置き場所は？','Where would shade help people who want to rest?','あついひ、みんなが やすめる おきばしょは？'],
    options:[['休憩用ベンチの上','Above the rest bench','やすむ ベンチの うえ'],['橋の下の水中','Underwater beneath the bridge','はしの したの みずの なか'],['店の奥の棚','On a shelf at the back of the shop','おみせの おくの たな']],correct:0,
    hint:['人が座る場所に日陰を作ろう。','Make a shady spot where people can sit.','ひとが すわる ところに ひかげを つくろう。']},
  ],
 },
 autumn:{
  name:['秋：運び箱の見本','Autumn: Carrying crate model','あき：はこびばこの みほん'],
  steps:[
   {prompt:['果物をまとめて運ぶ箱。底に向くのは？','Which base can support a crate full of fruit?','くだものの はこ。そこには なにが いい？'],
    options:[['薄い紙','Thin paper','うすい かみ'],['丈夫な木の板','Sturdy wooden slats','じょうぶな きの いた'],['細い糸だけ','Only thin thread','ほそい いと だけ']],correct:1,
    hint:['重さを受け止められる材料を選ぼう。','Choose a base that can bear the weight.','おもさを ささえられる ものを えらぼう。']},
   {prompt:['箱を並べるとき、人の通り道を守れるのはどこ？','Where can crates be lined up without blocking people?','ひとの とおりみちを ふさがずに ならべるには？'],
    options:[['玄関の正面','Right in the entrance','げんかんの まえ'],['橋のまん中','In the middle of the bridge','はしの まんなか'],['作業場の奥の壁ぎわ','Along the workshop’s back wall','こうさくしつの おくの かべぎわ']],correct:2,
    hint:['入口と橋は空けておこう。','Leave the doorway and bridge clear.','いりぐちと はしは あけて おこう。']},
  ],
 },
 winter:{
  name:['冬：足元ランタンの見本','Winter: Low path lantern model','ふゆ：あしもとの ランタンの みほん'],
  steps:[
   {prompt:['ゲームのランタンに、倒れにくい重い台を付けるなら？','Which heavy base helps keep the game lantern from tipping?','ゲームの ランタンを たおれにくくする おもい だいは？'],
    options:[['石の台','Stone base','いしの だい'],['紙の台','Paper base','かみの だい'],['布の台','Cloth base','ぬのの だい']],correct:0,
    hint:['重さがあって安定する材料にしよう。','Pick a heavy, stable material.','おもくて ぐらぐらしない ものだよ。']},
   {prompt:['暗い帰り道を照らしながら、通る人のじゃまにならない場所は？','Where can it light the way without blocking people?','かえりみちを てらし、とおる ひとの じゃまに ならない ところは？'],
    options:[['扉のすぐ前','Directly in front of the door','とびらの すぐ まえ'],['道の端','At the edge of the path','みちの はし'],['道のまん中','In the middle of the path','みちの まんなか']],correct:1,
    hint:['道を空けたまま、足元が見える場所を選ぼう。','Keep the path clear while lighting the ground.','みちを あけたまま あしもとを てらそう。']},
  ],
 },
} as const satisfies Record<Season,Project>;

export function checkGuideHallProject(season:Season,stage:0|1,choice:number){
 return GUIDE_HALL_PROJECTS[season].steps[stage].correct===choice;
}
