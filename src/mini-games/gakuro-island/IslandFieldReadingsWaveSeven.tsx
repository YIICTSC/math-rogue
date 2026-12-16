import type {IslandState,IslandWorld} from './engine';
import type {FIELD_TOOL_WAVE_SEVEN} from './islandFieldToolCatalog';
import {LAB_LABELS} from './islandWeatherLabData';
import {readAirPostcardCase,readCafeOrderPad,readCampStampRoll,readLabArchive,readLanternPatrol,readRoomGrid} from './islandFieldSurveyWaveSeven';

type Props={id:keyof typeof FIELD_TOOL_WAVE_SEVEN;state:IslandState;world:IslandWorld;lang:0|1|2;itemName:(id:string)=>string};
export function IslandFieldReadingsWaveSeven({id,state,world,lang,itemName}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const seasons={spring:L('春','Spring','はる'),summer:L('夏','Summer','なつ'),autumn:L('秋','Autumn','あき'),winter:L('冬','Winter','ふゆ')};
 const coords=(x:number,z:number)=>`(${x}, ${z})`;
 const hour=(n:number)=>String(n).padStart(2,'0')+':00';
 const opening=(open:boolean)=>open?L('受付中','Open','あいている'):L('受付時間外','Closed','しまっている');
 if(id==='fieldLanternPatrol'){
  const r=readLanternPatrol(state);
  if(r.away)return <p>{L('自分の島に戻ってから使います。','Use this back on your own island.','じぶんの しまに もどってから つかおう。')}</p>;
  return <>
   <p>{L('設置済み','Installed','おいた あかり')}: {r.total} · {L('点灯中','Lit','ついている')}: {r.lit}</p>
   {r.nearby.length>0?<ul>{r.nearby.map(lamp=><li key={coords(lamp.x,lamp.z)}>{coords(lamp.x,lamp.z)} · {lamp.distance} {L('マス','tiles','マス')} · {lamp.lit?L('点灯中','Lit','ついている'):L('消灯中','Off','きえている')}</li>)}</ul>
    :<p>{L(`近く（上下左右 ${r.range} マス以内）にランタンはありません。`,`No lanterns within ${r.range} grid steps.`,`ちかく（たてよこ ${r.range} マス）に あかりは ないよ。`)}</p>}
   <small>{L('地図上の距離です。点灯の切り替えはランタンのそばで行います。','Distances are on the map. Go beside a lantern to switch it.','ちずの きょりだよ。あかりを かえるには そばへ いこう。')}</small>
  </>;
 }
 if(id==='fieldRoomGrid'){
  const r=readRoomGrid(state),label=L('家具のあるマスと出入口の見取り図','Room grid showing furniture and the door','かぐの ばしょと でいりぐちの ず');
  return <>
   <p>{L('部屋の広さ','Room size','へやの ひろさ')}: {r.room.width} × {r.room.depth} · {L('家具のマス','Occupied tiles','かぐの マス')}: {r.occupied} · {L('空きマス','Open tiles','あき マス')}: {r.free}</p>
   <svg role="img" aria-label={label} viewBox={`-0.25 -0.25 ${r.room.width+.5} ${r.room.depth+.5}`} style={{width:'min(100%, 12rem)',height:'auto'}}>
    <rect x={0} y={0} width={r.room.width} height={r.room.depth} fill="#e7edd8" stroke="#455958" strokeWidth=".08"/>
    {Array.from({length:r.room.width-1},(_,i)=><path key={'x'+i} d={`M${i+1} 0v${r.room.depth}`} stroke="#a7b1a2" strokeWidth=".035"/>)}
    {Array.from({length:r.room.depth-1},(_,i)=><path key={'z'+i} d={`M0 ${i+1}h${r.room.width}`} stroke="#a7b1a2" strokeWidth=".035"/>)}
    {r.pieces.flatMap((piece,index)=>piece.tiles.map(tile=><rect key={index+coords(tile.x,tile.z)} x={tile.x+.08} y={tile.z+.08} width=".84" height=".84" rx=".10" fill="#467473"/>))}
    <rect x={r.room.door.x+.075} y={r.room.door.z+.075} width=".85" height=".85" rx=".1" fill="#cead6e" stroke="#756247" strokeWidth=".065"/>
   </svg>
   <p>{L('出入口','Door','でいりぐち')}: {coords(r.room.door.x,r.room.door.z)} · {r.issue?L('配置を確認','Check layout','ばしょを たしかめよう'):L('出入口から空きマスへ通れます','Open tiles are reachable from the door','でいりぐちから あき マスへ いけるよ')}</p>
   {r.pieces.length>0&&<ul>{r.pieces.map(f=><li key={coords(f.x,f.z)}>{itemName(f.item)} · {coords(f.x,f.z)} · {f.degrees}°</li>)}</ul>}
  </>;
 }
 if(id==='fieldLabArchive'){
  const r=readLabArchive(state,world);
  const wind=[L('北','North','きた'),L('東','East','ひがし'),L('南','South','みなみ'),L('西','West','にし')];
  return <>
   <p>{r.built?opening(r.open):L('気象研究所は未建設です。','The weather lab is not built.','きしょう けんきゅうじょは まだ ないよ。')} · {L('観測済み','Saved observations','かんそく ずみ')}: {r.recent.length}</p>
   {r.recent.length>0&&<ul>{r.recent.map(sample=><li key={sample.day}>{L('日','Day','ひ')} {sample.day} · {LAB_LABELS[sample.weather][lang]} · {L('風向','Wind','かぜ')} {wind[sample.wind]} · {L('雨量','Rain gauge','あめの りょう')} {sample.rain} mm</li>)}</ul>}
   <small>{L('研究所で記録した値だけを表示します。','Only previously submitted lab observations are shown.','けんきゅうじょで きろくした ものだけ でるよ。')}</small>
  </>;
 }
 if(id==='fieldCafeOrderPad'){
  const r=readCafeOrderPad(state,world);
  if(!r.available)return <p>{L('自分の島の喫茶で使います。','Use this at the café on your own island.','じぶんの しまの きっさで つかおう。')}</p>;
  if(r.rollback)return <p>{L('島の時刻を確認してください。','Check the island clock.','しまの じかんを たしかめてね。')}</p>;
  return <>
   <p>{L('今日の喫茶の依頼','Today’s café orders','きょうの きっさの おねがい')} · {opening(r.open)} {hour(r.hours.open)}–{hour(r.hours.close)}</p>
   <ul>{r.rows.map(row=><li key={row.order}>{itemName(row.dish)} × {row.servings} · {row.done?L('納品済み','Served','おとどけ ずみ'):row.missing>0?L('不足','Short','たりない')+' '+row.missing:!row.walletRoom?L('受取分の空きなし','Wallet full','さいふに あきなし'):L('手持ちで用意できます','Enough in your pockets','もちもので じゅんび できる')}</li>)}</ul>
   <small>{L('納品は喫茶のカウンターで行います。','Deliver meals at the café counter.','りょうりは きっさの うけつけへ。')}</small>
  </>;
 }
 const camp=id==='fieldCampStampRoll';
 const r=camp?readCampStampRoll(state,world):readAirPostcardCase(state,world);
 return <>
  <p>{camp?L('キャンプの季節スタンプ','Camp seasonal stamps','キャンプの きせつ スタンプ'):L('空の旅の季節絵はがき','Seasonal flight postcards','そらの たびの きせつ えはがき')} · {r.marks.filter(m=>m.earned).length}/{r.marks.length}</p>
  <p>{r.built?opening(r.open)+' '+hour(r.hours[0])+'–'+hour(r.hours[1]):L('施設は未建設です。','Facility not built.','しせつは まだ ないよ。')}</p>
  <ul>{r.marks.map(mark=><li key={mark.season}>{seasons[mark.season]} · {mark.earned?L('記録済み','Recorded','きろく ずみ'):L('未記録','Unrecorded','まだ')} {mark.season===r.season?' · '+L('今の季節','Current season','いまの きせつ'):''}</li>)}</ul>
  <small>{camp?L('新しいスタンプはキャンプ場で集めます。','Earn new stamps at the campground.','あたらしい スタンプは キャンプじょうへ。'):L('新しい絵はがきは飛行場で受け取ります。','Collect new postcards at the airfield.','あたらしい えはがきは ひこうじょうへ。')}</small>
 </>;
}
