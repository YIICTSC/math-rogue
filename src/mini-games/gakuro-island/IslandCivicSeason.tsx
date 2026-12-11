import {useState} from 'react';
import {CalendarDays} from 'lucide-react';
import type {Season} from './engine';
import {FARM_SEASON_NAMES} from './islandFarmSeasons';
import {GUIDE_HALL_KEEPER} from './islandGuideHallSeason';

type Words=readonly [string,string,string];
export const civicStaff={
 guideHall:GUIDE_HALL_KEEPER,
 cinema:{x:5.92,z:.36,color:'#965d88'},
 weatherLab:{x:.43,z:.36,color:'#4b8c83'},
 windHall:{x:5.18,z:.04,color:'#956791'},
 park:{x:4.85,z:.16,color:'#5b9b79'},
 school:{x:5.24,z:.16,color:'#477c66'},
 gym:{x:7.7,z:.56,color:'#475f99'},
 library:{x:3,z:.18,color:'#aa7354'},
 sky:{x:4.37,z:.46,color:'#6668a6'},
} as const;
export type CivicSeasonKind=Exclude<keyof typeof civicStaff,'guideHall'>|'cafe'|'lunch';
const names:Record<CivicSeasonKind,Words>={
 cafe:['ノワの四季のメニュー便り','Noa’s seasonal menu board','ノワの しきの メニューだより'],
 lunch:['季節の配膳リハーサル','Seasonal serving practice','きせつの はいぜん れんしゅう'],
 cinema:['四季の絵コンテ練習','Seasonal storyboard practice','しきの えコンテれんしゅう'],
 weatherLab:['季節の観測準備','Seasonal weather practice','きせつの かんそくじゅんび'],
 windHall:['季節の音色くらべ','Seasonal sound workshop','きせつの おとくらべ'],
 park:['四季の公園お手入れ','Seasonal park care','しきの こうえんおていれ'],
 school:['季節の地図探検','Seasonal map challenge','きせつの ちずたんけん'],
 gym:['季節のリレー作戦','Seasonal relay strategy','きせつの リレーさくせん'],
 library:['季節の本棚めぐり','Seasonal bookshelf trail','きせつの ほんだなめぐり'],
 sky:['季節の星空案内','Seasonal sky guide','きせつの ほしぞらあんない'],
};
const questions:Record<CivicSeasonKind,Record<Season,readonly[Words,0|1|2]>>={
 cafe:{
  spring:[['春の新メニュー。木いちごを炭酸水で割ると、どの一品？','Spring special: Which drink mixes berries and sparkling water?','はるの メニュー。きいちごに たんさんすいを まぜたら どれ？'],0],
  summer:[['夏の冷たい一杯。果物入りでしゅわっとするのは？','Which chilled summer drink is fruity and fizzy?','なつの つめたい のみもの。くだものが はいって しゅわっとするのは？'],0],
  autumn:[['秋のメニュー。オーブンを使う果物のおやつは？','Which autumn fruit snack is made in an oven?','あきの メニュー。オーブンで やく くだものの おやつは？'],1],
  winter:[['冬のメニュー。カップから湯気の立つ、果物を使わない飲み物は？','Which winter drink is served steaming and contains no fruit?','ふゆの メニュー。ゆげが たち、くだものを つかわない のみものは？'],2],
 },
 lunch:{
  spring:[['春の試食会。2卓に2皿ずつ並べると、全部で何皿？','Spring tasting: How many plates for 2 tables with 2 plates each?','はるの ししょくかい。2つの テーブルに 2さらずつ。ぜんぶで？'],0],
  summer:[['夏の給食。3卓に2皿ずつ並べると、全部で何皿？','Summer lunch: How many plates for 3 tables with 2 plates each?','なつの きゅうしょく。3つの テーブルに 2さらずつ。ぜんぶで？'],1],
  autumn:[['秋の収穫会。2卓に4皿ずつ並べると、全部で何皿？','Autumn harvest lunch: How many plates for 2 tables with 4 plates each?','あきの しゅうかくかい。2つの テーブルに 4さらずつ。ぜんぶで？'],2],
  winter:[['冬の給食。2卓に3皿ずつ並べると、全部で何皿？','Winter lunch: How many plates for 2 tables with 3 plates each?','ふゆの きゅうしょく。2つの テーブルに 3さらずつ。ぜんぶで？'],1],
 },
 cinema:{
  spring:[['種をまき、芽が出て、花が咲く。種をまく場面はどこに置く？','A seed is planted, sprouts, and blooms. Where does planting go?','たねを まき、めが でて、はなが さく。たねを まくのは どこ？'],0],
  summer:[['船を見送り、沖へ進み、やがて港に着く。沖へ進む場面は？','A boat leaves, crosses the water, then docks. Where does the crossing go?','ふねが でて、うみを すすみ、みなとに つく。うみを すすむのは どこ？'],1],
  autumn:[['凧を作り、飛ばして、片づける。片づける場面は？','A kite is built, flown, then packed away. Where does packing go?','たこを つくり、あげて、かたづける。かたづけるのは どこ？'],2],
  winter:[['灯りを用意し、火をともして、広場が明るくなる。灯りを用意する場面は？','Lanterns are set out, lit, and brighten the square. Where does setting them out go?','あかりを ならべ、ひを つけて、ひろばが あかるく なる。ならべるのは どこ？'],0],
 },
 weatherLab:{
  spring:[['春の雲が空をどれだけ覆っているか、何を見て調べる？','What do you observe to tell how much of the spring sky is covered by clouds?','はるの くもが そらを どれくらい おおうか、なにを みる？'],0],
  summer:[['夕立で降った雨の量をミリメートルで調べる道具は？','Which instrument measures the summer shower in millimetres?','ゆうだちで ふった あめの りょうを ミリメートルで はかる どうぐは？'],2],
  autumn:[['秋風が北から吹いているか、何で方角を確認する？','Which tool helps you tell whether the autumn wind is coming from the north?','あきの かぜが きたから ふくか、どの どうぐで たしかめる？'],1],
  winter:[['まず雪が降っているかを観察したい。何を見て確かめる？','What do you look at first to see whether it is snowing?','ゆきが ふっているか、まず なにを みて たしかめる？'],0],
 },
 windHall:{
  spring:[['春の小鳥の声に近いのは、低い音と高い音のどちら？','Which is more like a spring bird call: a low or a high note?','はるの とりの こえに にているのは どんな おと？'],2],
  summer:[['3つの風鈴で、まん中の高さを鳴らすのはどれ？','Which of the three chimes has the middle pitch?','3つの ふうりんで まんなかの たかさは どれ？'],1],
  autumn:[['遠くの大きな太鼓をまねるなら、どの高さ？','Which pitch best imitates a big drum in the distance?','とおくの おおきな たいこに にている おとは？'],0],
  winter:[['小さな鈴の、明るく高い響きをまねるなら？','Which note imitates a small bell with a bright, high ring?','ちいさな すずの たかい おとに にているのは？'],2],
 },
 park:{
  spring:[['花壇に落ちた紙を拾ったら、ゲームではどの箱へ？','A paper wrapper landed in the flower bed. Which game bin takes it?','はなだんに おちた かみは どの はこ？'],0],
  summer:[['夏のベンチに空き缶があったら、ゲームではどの箱へ？','You find an empty can on a summer bench. Which game bin takes it?','なつの ベンチの あきかんは どの はこ？'],1],
  autumn:[['落ち葉に混じった空きボトルは、ゲームではどの箱へ？','An empty bottle is mixed in with the leaves. Which game bin takes it?','おちばの なかの ボトルは どの はこ？'],2],
  winter:[['冬の広場で紙の包みを見つけた。ゲームではどの箱へ？','You find a paper wrapper in the winter square. Which game bin takes it?','ふゆの ひろばの かみの つつみは どの はこ？'],0],
 },
 school:{
  spring:[['花壇の位置を友だちに伝えるなら、何を使う？','What would help a friend find the flower bed?','はなだんの ばしょを ともだちに つたえるには？'],0],
  summer:[['校外見学で長く歩く日、何を持っていく？','What should you bring on a long summer field trip?','なつの けんがくで ながく あるくひ、なにを もつ？'],1],
  autumn:[['落ち葉で滑りやすい坂を避けるには？','How can you avoid a slope made slippery by fallen leaves?','おちばで すべりやすい さかを さけるには？'],2],
  winter:[['雪で目印が隠れたとき、道順を確かめるには？','What helps you check your route when snow hides landmarks?','ゆきで めじるしが かくれたら、みちを たしかめるには？'],0],
 },
 gym:{
  spring:[['リレーの前、まず何をする？','What comes first before a relay?','リレーの まえに、まず なにを する？'],0],
  summer:[['暑い日の練習の合間、何をする？','What should you do between runs on a hot day?','あついひの れんしゅうの あいだに、なにを する？'],1],
  autumn:[['走る前にコーンの順番を忘れない工夫は？','How do you remember the cone order before running?','はしるまえに コーンの じゅんばんを わすれない くふうは？'],2],
  winter:[['冷えた体でいきなり全力疾走する前に？','What should you do before sprinting with cold muscles?','さむいひ、いきなり ぜんりょくで はしる まえに？'],0],
 },
 library:{
  spring:[['春の種まきについて調べるなら、どの本棚？','Which shelf would you browse for spring planting?','はるの たねまきを しらべる ほんだなは？'],1],
  summer:[['貝がらの見分け方を調べるなら？','Where would you look up how to identify seashells?','かいがらの みわけかたを しらべるなら？'],0],
  autumn:[['島の昔のお祭りを調べたい。どの本棚？','Which shelf could explain the island’s old festivals?','しまの むかしの おまつりを しらべるには？'],2],
  winter:[['冬の畑の手入れについて調べるなら？','Which shelf covers winter garden care?','ふゆの はたけの ていれを しらべるなら？'],1],
 },
 sky:{
  spring:[['春の観察会。月全体が丸く光って見えるのは？','Spring watch: When does the Moon look like a bright circle?','はるの かんさつ。つきが まるく ひかって みえるのは？'],2],
  summer:[['夏の観察会。月の明るい側がほぼ見えないのは？','Summer watch: When is the Moon’s lit side nearly invisible?','なつの かんさつ。つきの あかるい がわが ほとんど みえないのは？'],0],
  autumn:[['秋の観察会。お月見の丸い月はどれ？','Autumn watch: Which phase is the round moon for moon-viewing?','あきの おつきみ。まるい つきは どれ？'],2],
  winter:[['冬の観察会。新月から満月へ向かう途中、半分が明るいのは？','Winter watch: Which half-lit phase comes between new and full?','ふゆの かんさつ。しんげつから まんげつに なる とちゅうの はんぶんの つきは？'],1],
 },
};
const choices:Record<CivicSeasonKind,readonly[Words,Words,Words]>={
 cafe:[['木いちごソーダ','Berry soda','きいちご ソーダ'],['焼きりんご','Baked apple','やきりんご'],['ホットミルク','Hot milk','ホットミルク']],
 lunch:[['4皿','4 plates','4さら'],['6皿','6 plates','6さら'],['8皿','8 plates','8さら']],
 cinema:[['はじめ','Beginning','はじめ'],['まんなか','Middle','まんなか'],['おわり','Ending','おわり']],
 weatherLab:[['空の様子','The sky','そらの ようす'],['風向計','Wind vane','ふうこうけい'],['雨量計','Rain gauge','うりょうけい']],
 windHall:[['低い音','Low note','ひくい おと'],['まん中の音','Middle note','まんなかの おと'],['高い音','High note','たかい おと']],
 park:[['紙の箱','Paper bin','かみの はこ'],['缶の箱','Can bin','かんの はこ'],['ボトルの箱','Bottle bin','ボトルの はこ']],
 school:[['地図で確かめる','Check a map','ちずで たしかめる'],['水筒を持っていく','Bring a water bottle','すいとうを もつ'],['別の安全な道を選ぶ','Choose a safer route','あんぜんな みちに かえる']],
 gym:[['準備運動','Warm up','じゅんびうんどう'],['水分補給','Drink water','みずを のむ'],['コースを下見','Preview the course','コースを みておく']],
 library:[['浜辺','Shore','はまべ'],['庭と畑','Garden','にわと はたけ'],['島のくらし','Island life','しまの くらし']],
 sky:[['新月','New moon','しんげつ'],['上弦の月','First quarter','じょうげんの つき'],['満月','Full moon','まんげつ']],
};
export function IslandCivicSeason({kind,season,lang}:{kind:CivicSeasonKind;season:Season;lang:0|1|2}){
 return <ActivityCard key={kind+':'+season} kind={kind} season={season} lang={lang}/>;
}
function ActivityCard({kind,season,lang}:{kind:CivicSeasonKind;season:Season;lang:0|1|2}){
 const [answer,setAnswer]=useState<number>();
 const [prompt,correct]=questions[kind][season];
 return <details className="island-shop-season" data-civic-season={kind} data-civic-season-name={season}>
  <summary><CalendarDays size={16} aria-hidden="true"/><strong>{names[kind][lang]}</strong> · {FARM_SEASON_NAMES[season][lang]}</summary>
  <p>{prompt[lang]}</p>
  <div className="island-path-tools">{choices[kind].map((option,i)=><button type="button" key={i} data-civic-answer={i} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{option[lang]}</button>)}</div>
  {answer!==undefined&&<p role="status" data-civic-answer-result={answer===correct?'correct':'retry'}>{answer===correct?['正解！','Correct!','せいかい！'][lang]:['もう一度見比べてみよう。','Look again and try another answer.','もういちど くらべて みよう。'][lang]}</p>}
 </details>;
}
export function CivicStaffMarker({kind,tile}:{kind:keyof typeof civicStaff;tile:number}){
 const {x,z,color}=civicStaff[kind];
 return <g transform={`translate(${(x+.5)*tile} ${(z+.5)*tile})`} data-civic-staff-map={kind} aria-hidden="true">
  <ellipse cy="12" rx="10" ry="4" fill="#382d30" opacity=".24"/>
  <rect x="-8" y="1" width="16" height="13" rx="6" fill={color}/>
  <circle cy="-2" r="8" fill="#e9b894"/>
  <path d="M-8-3c0-11 16-11 16 0Q0-7-8-3" fill="#654b3f"/>
  <path d="M-3 7h6" stroke="#ffedc7" strokeWidth="2" strokeLinecap="round"/>
 </g>;
}
