import {useState} from 'react';
import {CalendarDays} from 'lucide-react';
import type {Season} from './engine';
import {FARM_SEASON_NAMES} from './islandFarmSeasons';

type Words=readonly [string,string,string];
export const civicStaff={
 school:{x:5.24,z:.16,color:'#477c66'},
 gym:{x:7.7,z:.56,color:'#475f99'},
 library:{x:3,z:.18,color:'#aa7354'},
 sky:{x:4.37,z:.46,color:'#6668a6'},
} as const;
export type CivicSeasonKind=keyof typeof civicStaff;
const names:Record<CivicSeasonKind,Words>={
 school:['季節の地図探検','Seasonal map challenge','きせつの ちずたんけん'],
 gym:['季節のリレー作戦','Seasonal relay strategy','きせつの リレーさくせん'],
 library:['季節の本棚めぐり','Seasonal bookshelf trail','きせつの ほんだなめぐり'],
 sky:['季節の星空案内','Seasonal sky guide','きせつの ほしぞらあんない'],
};
const questions:Record<CivicSeasonKind,Record<Season,readonly[Words,0|1|2]>>={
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
export function CivicStaffMarker({kind,tile}:{kind:CivicSeasonKind;tile:number}){
 const {x,z,color}=civicStaff[kind];
 return <g transform={`translate(${(x+.5)*tile} ${(z+.5)*tile})`} data-civic-staff-map={kind} aria-hidden="true">
  <ellipse cy="12" rx="10" ry="4" fill="#382d30" opacity=".24"/>
  <rect x="-8" y="1" width="16" height="13" rx="6" fill={color}/>
  <circle cy="-2" r="8" fill="#e9b894"/>
  <path d="M-8-3c0-11 16-11 16 0Q0-7-8-3" fill="#654b3f"/>
  <path d="M-3 7h6" stroke="#ffedc7" strokeWidth="2" strokeLinecap="round"/>
 </g>;
}
