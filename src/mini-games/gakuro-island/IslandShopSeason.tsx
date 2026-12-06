import {useState} from 'react';
import {CalendarDays} from 'lucide-react';
import type {Season} from './engine';
import {FARM_SEASON_NAMES} from './islandFarmSeasons';

type Text=readonly [string,string,string];
type Quiz={prompt:Text;answers:readonly [Text,Text,Text];correct:0|1|2};
export type ShopSeasonKind='tailor'|'furniture'|'market';
const patterns:readonly [Text,Text,Text]=[['花びら','Petals','はなびら'],['波','Waves','なみ'],['格子','Checks','こうし']];
const pieces:readonly [Text,Text,Text]=[['ベンチ','Bench','ベンチ'],['机','Desk','つくえ'],['ベッド','Bed','ベッド']];
const crops:readonly [Text,Text,Text]=[['富里のスイカ','Tomisato watermelon','とみさとの スイカ'],['ニンジン','Carrot','ニンジン'],['キャベツ','Cabbage','キャベツ']];
const entries:Record<ShopSeasonKind,Record<Season,Quiz>>={
 tailor:{
  spring:{prompt:['春の花びらに合わせる柄は？','Which pattern matches the petals of spring?','はるの はなびらに あう がらは？'],answers:patterns,correct:0},
  summer:{prompt:['浜を行き来する水の動きを表す柄は？','Which pattern shows water rolling onto the beach?','はまの みずの うごきを あらわす がらは？'],answers:patterns,correct:1},
  autumn:{prompt:['縦と横の糸が交差する柄は？','Which pattern is made by crossing lines?','たてと よこの いとが まじわる がらは？'],answers:patterns,correct:2},
  winter:{prompt:['雪の日の準備。正方形が連なる織り柄は？','Which weave repeats little squares for a winter look?','ふゆの おでかけに。しかくが ならぶ がらは？'],answers:patterns,correct:2},
 },
 furniture:{
  spring:{prompt:['春の昼下がり、横並びに座る家具は？','Which piece lets two people sit side by side?','ふたりで ならんで すわる かぐは？'],answers:pieces,correct:0},
  summer:{prompt:['夏の観察ノートを広げるなら？','Where could you spread out your summer field notes?','なつの かんさつノートを ひろげる かぐは？'],answers:pieces,correct:1},
  autumn:{prompt:['秋の長い夜、眠るのに使う家具は？','Which piece is made for sleeping on an autumn night?','あきの よるに ねむる かぐは？'],answers:pieces,correct:2},
  winter:{prompt:['冬の星のスケッチを描く台にするなら？','Which piece is best for sketching the winter stars?','ふゆの ほしの えを かく だいは？'],answers:pieces,correct:1},
 },
 market:{
  spring:{prompt:['緑の葉が何枚も重なる野菜は？','Which vegetable has layers of green leaves?','みどりの はが なんまいも かさなる やさいは？'],answers:crops,correct:2},
  summer:{prompt:['夏の富里を代表するしま模様の果実は？','Which striped fruit is a summer specialty of Tomisato?','なつの とみさとで ゆうめいな しまもようの くだものは？'],answers:crops,correct:0},
  autumn:{prompt:['秋の島の畑で旬を迎える、橙色の根菜は？','Which orange root crop is in season in the island’s autumn?','あきの しまの はたけで しゅんに なる オレンジいろの やさいは？'],answers:crops,correct:1},
  winter:{prompt:['冬の島で旬になる葉ものは？','Which leafy crop is in season in the island’s winter?','ふゆの しまで しゅんに なる はの やさいは？'],answers:crops,correct:2},
 },
};
const names:Record<ShopSeasonKind,Text>={
 tailor:['季節の柄合わせ','Seasonal pattern match','きせつの がらあわせ'],
 furniture:['季節の部屋づくり','Seasonal room challenge','きせつの へやづくり'],
 market:['季節の食材クイズ','Seasonal produce quiz','きせつの しょくざいクイズ'],
};
export function IslandShopSeason({kind,season,lang}:{kind:ShopSeasonKind;season:Season;lang:0|1|2}){
 return <SeasonCard key={kind+':'+season} kind={kind} season={season} lang={lang}/>;
}
function SeasonCard({kind,season,lang}:{kind:ShopSeasonKind;season:Season;lang:0|1|2}){
 const [answer,setAnswer]=useState<number>();
 const quiz=entries[kind][season],right=answer===quiz.correct;
 return <details className="island-shop-season" data-island-shop-season={kind} data-shop-season={season}>
  <summary><CalendarDays size={16} aria-hidden="true"/><strong>{names[kind][lang]}</strong> · {FARM_SEASON_NAMES[season][lang]}</summary>
  <p>{quiz.prompt[lang]}</p>
  <div className="island-path-tools">{quiz.answers.map((label,i)=><button type="button" key={i} data-shop-season-answer={i} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{label[lang]}</button>)}</div>
  {answer!==undefined&&<p role="status" data-shop-season-result={right?'correct':'retry'}>{right?['正解！','Correct!','せいかい！'][lang]:['もう一度見比べてみよう。','Look again and try another answer.','もういちど くらべて みよう。'][lang]}</p>}
 </details>;
}
