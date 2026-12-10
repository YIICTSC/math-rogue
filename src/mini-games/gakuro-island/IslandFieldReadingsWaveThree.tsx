import {useState} from 'react';
import type {IslandState} from './engine';
import type {FIELD_TOOL_WAVE_THREE} from './islandFieldToolCatalog';
import {DONATION_GROUPS,WORKSHOP_PICKS,readAnglingGuide,readDeliveryBoard,readDiveBell,readDonationCrate,readExcavationBrush,readWorkshopBox,type FieldDonationGroup,type FieldWorkshopPick} from './islandFieldSurveyWaveThree';
type Props={id:keyof typeof FIELD_TOOL_WAVE_THREE;state:IslandState;lang:0|1|2;directions:(dx:number,dz:number)=>string;itemName:(id:string)=>string};
export function IslandFieldReadingsWaveThree({id,state,lang,directions,itemName}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [fishPage,setFishPage]=useState(0);
 const [group,setGroup]=useState<FieldDonationGroup>('fossil');
 const [recipe,setRecipe]=useState<FieldWorkshopPick>('lantern');
 const [quantity,setQuantity]=useState(1);
 const toward=(p:IslandState['position'])=>directions(p.x-state.position.x,p.z-state.position.z);
 if(id==='fieldAnglingGuide'){
  const {spot,hasRod,candidates}=readAnglingGuide(state),pageSize=6,maxPage=Math.max(0,Math.ceil(candidates.length/pageSize)-1),page=Math.min(fishPage,maxPage);
  return <>{!spot?<p>{L('魚を見るには水面のとなりに立ってね。','Stand beside water to list candidate fish.','みずの すぐとなりで つかってね。')}</p>:<>
   <p>{(spot.water==='sea'?L('海','Sea','うみ'):L('川・池','River or pond','かわ・いけ'))} · {toward(spot)} · {L('今の候補','Current candidates','いまの こうほ')}: {candidates.length}</p>
   <ul>{candidates.slice(page*pageSize,(page+1)*pageSize).map(fish=><li key={fish}>{itemName(fish)}</li>)}</ul>
   {maxPage>0&&<div><button type="button" onClick={()=>setFishPage(Math.max(0,page-1))} disabled={page===0}>{L('前の候補','Previous fish','まえの こうほ')}</button> {page+1}/{maxPage+1} <button type="button" onClick={()=>setFishPage(page+1)} disabled={page>=maxPage}>{L('次の候補','Next fish','つぎの こうほ')}</button></div>}
   {!hasRod&&<small>{L('釣るには、つりざおを工作します。','Craft a fishing rod before casting.','つるときは つりざおを つくろう。')}</small>}
  </>}</>;
 }
 if(id==='fieldFossilBrush'){
  const {hasShovel,finds}=readExcavationBrush(state);
  return <>{finds.length?<ul>{finds.map(f=> <li key={f.id}>{toward(f)} · {L('掘っていない穴','Undug site','ほっていない あな')}</li>)}</ul>:<p>{L('5マス以内に今日掘れる穴はありません。','No undug sites within five tiles.','5マス いないに ほれる あなは ないよ。')}</p>}
   <small>{hasShovel?L('ブラシは見つけるだけ。近づいてシャベルで掘ります。','The brush locates; approach and dig with the shovel.','ブラシは さがすだけ。ちかくで シャベルを つかおう。'):L('工作台でシャベルを作ると掘れます。','Craft a shovel at the workbench to dig.','こうさくだいで シャベルを つくると ほれるよ。')}</small></>;
 }
 if(id==='fieldDeliveryBoard'){
  const errands=readDeliveryBoard(state);
  return errands.length?<ul>{errands.map(e=><li key={e.residentId}>{e.name} · {itemName(e.item)} ×{e.quantity} · {e.missing?
   L(`あと ${e.missing}`,`Need ${e.missing} more`,`あと ${e.missing}`):L('渡せる分がある','Materials ready','わたせる ぶんが あるよ')}</li>)}</ul>:
   <p>{L('今日引き受けた未完了の依頼はありません。','No unfinished requests accepted today.','きょう ひきうけている たのみごとは ないよ。')}</p>;
 }
 if(id==='fieldDonationCrate'){
  const values=readDonationCrate(state,group),labels={fossil:L('化石','Fossils','かせき'),fish:L('魚','Fish','さかな'),insect:L('虫','Insects','むし'),sea:L('海の幸','Sea finds','うみの さち')};
  return <><label>{L('寄贈の種類','Donation group','きぞうの しゅるい')} <select value={group} onChange={e=>setGroup(e.target.value as FieldDonationGroup)}>{DONATION_GROUPS.map(k=><option key={k} value={k}>{labels[k]}</option>)}</select></label>
   {values.length?<details open><summary>{L('持ち物の未寄贈品','Undonated in your bag','まだ きぞうしていない もちもの')}: {values.length}</summary><ul>{values.map(v=><li key={v.id}>{itemName(v.id)} ×{v.count}</li>)}</ul></details>:
   <p>{L('持ち物に未寄贈品はありません。','No undonated items in your bag.','まだ きぞうしていない もちものは ないよ。')}</p>}</>;
 }
 if(id==='fieldWorkshopBox'){
  const result=readWorkshopBox(state,recipe,quantity);
  return <><label>{L('作るもの','Craft item','つくる もの')} <select value={recipe} onChange={e=>setRecipe(e.target.value as FieldWorkshopPick)}>{WORKSHOP_PICKS.map(p=><option key={p} value={p}>{itemName(p)}</option>)}</select></label>
   <label>{L('個数','Count','かず')} <input type="number" value={result.qty} min="1" max="12" onChange={e=>setQuantity(Number(e.target.value))}/></label>
   <p>{L('材料・エネルギー・持ち物枠の上限','Limit from stock, energy and bag space','そざい・エネルギー・もちものの じょうげん')}: {result.maxNow}</p>
   <ul>{result.requirements.map(row=><li key={row.id}>{itemName(row.id)} {row.have}/{row.need}{row.missing?' · '+L('不足','Missing','たりない')+' '+row.missing:''}</li>)}</ul>
   {result.missingEnergy>0&&<p>{L('不足エネルギー','Missing energy','たりない エネルギー')}: {result.missingEnergy}</p>}</>;
 }
 const {loc,available,submergeMs}=readDiveBell(state);
 return <>{loc?<p>{L('ここから入水できます。','You can enter the sea here.','ここから うみに はいれるよ。')} · {toward(loc)}<br/>{L('未採取の反応','Uncollected signals','まだ とっていない はんのう')}: {available} · {L('潜れる時間','Time underwater','もぐれる じかん')}: {(submergeMs/1000).toFixed(1)} {L('秒','seconds','びょう')}</p>:
 <p>{L('潜るには海のすぐ横の歩ける地面に立ちます。','To dive, stand on walkable ground next to the sea.','うみの すぐとなりの じめんに たってね。')}</p>}</>;
}
