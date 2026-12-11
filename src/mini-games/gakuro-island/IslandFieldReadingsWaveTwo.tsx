import {useState} from 'react';
import type {IslandPoint,IslandState,IslandWorld} from './engine';
import type {FIELD_TOOL_WAVE_TWO} from './islandFieldToolCatalog';
import {readFieldAbacus,readFieldBinoculars,readFieldCropCalendar,readFieldLevel,readFieldLoupe,readFieldRoute,type FieldCardinal,type FieldDestination} from './islandFieldSurveyWaveTwo';

type Props={id:keyof typeof FIELD_TOOL_WAVE_TWO;state:IslandState;world:IslandWorld;lang:0|1|2;directions:(x:number,z:number)=>string;itemName:(id:string)=>string};
export function IslandFieldReadingsWaveTwo({id,state,world,lang,directions,itemName}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [destination,setDestination]=useState<FieldDestination>('home');
 const [requested,setRequested]=useState(6);
 const dirs:Record<FieldCardinal,string>={N:L('北','North','きた'),E:L('東','East','ひがし'),S:L('南','South','みなみ'),W:L('西','West','にし')};
 const here=state.position, coord=(p:IslandPoint)=>`(${p.x}, ${p.z})`;
 if(id==='fieldRouteBoard'){
  const route=readFieldRoute(state,world,destination);
  return <><label>{L('行き先','Destination','いきさき')} <select value={destination} onChange={e=>setDestination(e.target.value as FieldDestination)}>
   <option value="home">{L('わが家','Home','わがや')}</option><option value="hall">{L('案内所','Guide hall','あんないじょ')}</option><option value="shop">{L('商店','Shop','しょうてん')}</option>
  </select></label>{route?<p data-field-route-steps={route.total}>{route.total?
   <>{L('歩ける道','Walking route','あるける みち')} · {route.total} {L('マス','tiles','マス')}<br/>{route.legs.slice(0,5).map(leg=>dirs[leg.dir]+' '+leg.steps).join(' → ')}{route.legs.length>5?' …':''}</>:
   L('行き先に着いています。','You are at the destination.','もう ついて いるよ。')}</p>:<p>{L('今の地形では歩いて行けません。','No walking route on this terrain.','いまの ちけいでは あるいて いけないよ。')}</p>}
  {route&&route.legs.length>5&&<details><summary>{L('すべての道順','Show all turns','すべての みちじゅん')}</summary>
   <ol>{route.legs.map((leg,i)=><li key={i}>{dirs[leg.dir]} {leg.steps} {L('マス','tiles','マス')}</li>)}</ol>
  </details>}
  <small>{L('常設の地形と建築で計算します。','Based on terrain and permanent construction.','ちけいと たてものから しらべるよ。')}</small></>;
 }
 if(id==='fieldLevel'){
  const {now,edges}=readFieldLevel(state);
  return <><p>{L('現在地の高さ','Current elevation','いまの たかさ')}: {now.toFixed(2)}</p>
   <ul>{edges.map(({dir,rise,walk,access})=><li key={dir}>{dirs[dir]} · {walk?(rise>0?L('上り','Up','のぼり'):rise<0?L('下り','Down','くだり'):L('平ら','Level','たいら')):L('通れない','Blocked','とおれない')}{walk&&rise!==0?' '+Math.abs(rise).toFixed(2):''}{walk&&access?' · '+L('坂・階段','Ramp or steps','さか・かいだん'):''}</li>)}</ul></>;
 }
 if(id==='fieldLoupe'){
  const values=readFieldLoupe(state,world);
  return <>{values.length?<ul>{values.map(({value})=><li key={value.id}>{itemName(value.item)} · {directions(value.x-here.x,value.z-here.z)}</li>)}</ul>:
   <p>{L('5マス以内に今日採れる天然素材はありません。','No available natural materials within five tiles.','5マス いないに きょう とれる そざいは ないよ。')}</p>}
   <small>{L('地図上の方角です。道順ではありません。','Map bearing, not a walking route.','ちずの ほうがくだよ。あるく みちでは ないよ。')}</small></>;
 }
 if(id==='fieldCropLedger'){
  const values=readFieldCropCalendar(state);
  return <>{values.length?<ul>{values.map(plot=><li key={plot.id}>{coord(plot)} {itemName(plot.crop!)} · {plot.remaining?
    L(`水やりあと${plot.remaining}回、最短${plot.harvestIn}日後`,`${plot.remaining} waterings left, ${plot.harvestIn} days at the earliest`,`みずやり あと ${plot.remaining}かい、いちばん はやくて ${plot.harvestIn}にちご`):
    L('収穫できます','Ready to harvest','しゅうかく できるよ')}</li>)}</ul>:<p>{L('育てている畑の作物がありません。','No crops are growing in field beds.','はたけに そだてている さくもつが ないよ。')}</p>}</>;
 }
 if(id==='fieldBinoculars'){
  const values=readFieldBinoculars(state);
  return <>{values.length?<ul>{values.map(({value})=><li key={value.id}>{value.name} · {directions(value.x-here.x,value.z-here.z)}</li>)}</ul>:
   <p>{L('6マス以内に住人は見つかりません。','No residents within six tiles.','6マス いないに じゅうにんは みつからないよ。')}</p>}</>;
 }
 const {actions,answers,remaining}=readFieldAbacus(state.energy,requested);
 return <><label>{L('計画する標準作業の回数','Number of planned standard actions','よていの さぎょう かいすう')} <input type="number" min="1" max="50" step="1" value={actions} onChange={e=>setRequested(Number(e.target.value))}/></label>
  <p data-field-needed-answers={answers}>{L('不足エネルギー','Energy still needed','たりない エネルギー')}: {remaining} · {L('必要な正解','Correct answers needed','ひつような せいかい')}: {answers}</p>
  <small>{L('道づくりなど、消費1の作業を基準にします。','Uses one-energy work such as laying a path tile.','エネルギー1の みちづくり などが きじゅんだよ。')}</small></>;
}
