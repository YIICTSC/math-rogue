import {useState} from 'react';
import type {IslandState} from './engine';
import {DISH_BATCHES,DISH_CATALOG} from './farmCatalog';
import type {FIELD_TOOL_WAVE_FIVE} from './islandFieldToolCatalog';
import {ISLAND_MISSIONS} from './islandLearningMissionRules';
import {PATH_STYLES} from './islandPathCatalog';
import {FIELD_PORTION_DISHES,readBridgeLedger,readEnergyBeads,readMissionStamps,readPortionScale,readResidentClicker,readStepSampler,type FieldPortionDish} from './islandFieldSurveyWaveFive';

type Props={id:keyof typeof FIELD_TOOL_WAVE_FIVE;state:IslandState;lang:0|1|2;itemName:(id:string)=>string};
export function IslandFieldReadingsWaveFive({id,state,lang,itemName}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [dish,setDish]=useState<FieldPortionDish>(FIELD_PORTION_DISHES[0]);
 const [quantity,setQuantity]=useState<number>(DISH_BATCHES[0]);
 if(id==='fieldStepSampler'){
  const sides={north:L('北','North','きた'),east:L('東','East','ひがし'),south:L('南','South','みなみ'),west:L('西','West','にし')};
  const types={grass:L('草地','Grass','くさち'),sand:L('砂地','Sand','すなち'),sea:L('海','Sea','うみ'),river:L('川','River','かわ'),
   pond:L('池','Pond','いけ'),channel:L('水路','Channel','すいろ'),bridge:L('橋','Bridge','はし'),plaza:L('広場','Plaza','ひろば'),
   path:L('道','Path','みち'),edge:L('島の外','Outside the map','しまの そと')};
  const r=readStepSampler(state);
  return <><p>{L('足元','Surface underfoot','あしもと')}: {r.here.style?PATH_STYLES[r.here.style].names[lang]:types[r.here.terrain]}</p>
   <ul>{r.neighbors.map(row=><li key={row.side}>{sides[row.side]}: {row.style?PATH_STYLES[row.style].names[lang]:types[row.terrain]} · {row.canStep?L('一歩進める','Step possible','いっぽ すすむ'):L('進めない','Step blocked','すすめない')}</li>)}</ul></>;
 }
 if(id==='fieldBridgeLedger'){
  const r=readBridgeLedger(state);
  return <><p>{L('自分で架けた橋','Your built bridges','じぶんで かけた はし')}: {r.spans.length}/{r.limit}</p>
   {r.spans.length>0&&<ul>{r.spans.map(b=><li key={b.id}>({b.start.x}, {b.start.z}) – ({b.end.x}, {b.end.z}) · {L('橋桁','Deck tiles','はしげた')}: {b.deckTiles} · {b.open?L('通行可能','Passable','とおれる'):L('通行できません','Blocked','とおれない')}</li>)}</ul>}
   <small>{L('最初からある橋は別です。今いる場所に近い順です。','Original bridges are not counted. Ordered by map distance.','はじめから ある はしは べつ。ちかい じゅんだよ。')}</small></>;
 }
 if(id==='fieldEnergyBeads'){
  const r=readEnergyBeads(state);
  return <><p>{L('今の行動力','Current energy','いまの こうどうりょく')}: {r.energy} · {L('行動力を使う行動の回数','Standard energy actions','こうどうりょくを つかう かいすう')}: {r.actions}</p>
   <p>{L('標準の消費','Standard action cost','ふつうの しょうひ')}: {r.perAction} · {L('次の正解で増える分','Gain on next correct answer','つぎの せいかいで ふえる ぶん')}: +{r.nextGain}</p>
   <small>{L('正解1回の補充は通常 '+r.perAnswer+'。この道具は補充や消費をしません。','A correct answer normally gives '+r.perAnswer+'. This tool does not change the balance.','せいかい 1かいで ふつうは '+r.perAnswer+' ふえるよ。どうぐでは ふえないよ。')}</small></>;
 }
 if(id==='fieldPortionScale'){
  const r=readPortionScale(state,dish,quantity);
  return <><label>{L('料理','Dish','りょうり')} <select value={dish} onChange={e=>setDish(e.target.value as FieldPortionDish)}>
   {FIELD_PORTION_DISHES.map(k=><option key={k} value={k}>{DISH_CATALOG[k].names[lang]}</option>)}
   </select></label>{' '}<label>{L('皿数','Servings','さらの かず')} <select value={quantity} onChange={e=>setQuantity(Number(e.target.value))}>{DISH_BATCHES.map(n=><option key={n} value={n}>{n}</option>)}</select></label>
   <ul>{r.rows.map(row=><li key={row.ingredient}>{itemName(row.ingredient)} · {L('必要','Need','ひつよう')}: {row.needed} / {L('手持ち','Have','もっている')}: {row.held}{row.missing>0?' · '+L('不足','Short','たりない')+': '+row.missing:''}</li>)}</ul>
   <small>{r.room<r.servings?L('完成品の空きが不足しています。','Not enough room for the finished servings.','できた りょうりを もてる あきが たりないよ。'):r.made?L('作ったことのある料理です。','You have made this dish before.','つくった ことが あるよ。'):L('案内所で料理できます。','Cook at the guide hall.','あんないじょで つくれるよ。')}</small></>;
 }
 if(id==='fieldResidentClicker'){
  const r=readResidentClicker(state);
  return <><p>{L('島に住んでいる人数','Island residents','しまに すんでいる にんずう')}: {r.total} · {L('近くにいる人数','Nearby residents','ちかくの にんずう')}: {r.nearby.length}</p>
   {r.nearby.length>0&&<ul>{r.nearby.map(row=><li key={row.id}>{row.name} · {row.steps} {L('マス','tiles','マス')}</li>)}</ul>}
   <small>{L('現在地から上下左右で5マス以内。歩く道順ではありません。','Within five grid steps, not turn-by-turn directions.','いまいる ところから たてよこで 5マス いないだよ。')}</small></>;
 }
 const labels={math:L('算数・数学','Math','さんすう・すうがく'),science:L('理科','Science','りか'),
  social:L('社会','Social studies','しゃかい'),english:L('英語','English','えいご'),language:L('国語','Language','こくご')};
 return <><p>{L('教科ごとの達成印','Mission stamps by subject','きょうかごとの はんこ')}</p>
  <ul>{readMissionStamps(state).map(row=><li key={row.subject}>{labels[row.subject]} {row.completed}/{row.total}{row.next?' · '+ISLAND_MISSIONS[row.next].title[lang]:''}</li>)}</ul>
  <small>{L('未達成の例を表示。問題は掲示板や施設で始めます。','Shows an unfinished example; start missions at the board or facilities.','まだの ミッションを ひとつ ひょうじするよ。けいじばんや しせつから はじめよう。')}</small></>;
}
