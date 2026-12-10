import {useState} from 'react';
import {ISLAND_FACILITY_NAMES,type IslandState,type IslandWorld} from './engine';
import {CONSTRUCTIBLE_FACILITIES} from './islandFacilityConstructionData';
import type {IslandFacilityId} from './islandDistrictLayout';
import type {FIELD_TOOL_WAVE_SIX} from './islandFieldToolCatalog';
import {PATH_STYLES} from './islandPathCatalog';
import {readBankPassbook,readConstructionPermit,readFossilCase,readGreenhouseRack,readPavingSwatches,readShippingSlip} from './islandFieldSurveyWaveSix';

type Props={id:keyof typeof FIELD_TOOL_WAVE_SIX;state:IslandState;world:IslandWorld;lang:0|1|2;itemName:(id:string)=>string};
export function IslandFieldReadingsWaveSix({id,state,world,lang,itemName}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [facility,setFacility]=useState<IslandFacilityId>(CONSTRUCTIBLE_FACILITIES[0]);
 const position=(x:number,z:number)=>`(${x}, ${z})`;
 const day=L('日目','Day','にちめ');
 const hour=(value:number)=>String(value).padStart(2,'0')+':00';
 if(id==='fieldPavingSwatches'){
  const r=readPavingSwatches(state);
  const inlay=L('マイデザインあり','Custom inlay','マイデザイン あり');
  return <>
   <p>{L('足元','Underfoot','あしもと')}: {r.here?PATH_STYLES[r.here.style].names[lang]+(r.here.inlay?' · '+inlay:''):L('敷いた道はありません','No laid paving','しいた みちは ないよ')}</p>
   {r.nearby.length>0&&<ul aria-label={L('周囲3×3マス','Nearby 3×3 tiles','まわりの 3×3マス')}>{r.nearby.map(t=>
    <li key={position(t.x,t.z)}>{position(t.x,t.z)} {PATH_STYLES[t.style].names[lang]}{t.inlay?' · '+inlay:''}</li>)}</ul>}
   <p>{L('島に敷いた道の内訳','Paving across the island','しまに しいた みち')}: {r.styles.filter(t=>t.tiles>0).map(t=>PATH_STYLES[t.style].names[lang]+' '+t.tiles).join(' / ')||'0'}<br/>{L('マイデザイン入りのマス','Tiles with custom inlays','マイデザイン いりの マス')}: {r.inlays}</p>
  </>;
 }
 if(id==='fieldGreenhouseRack'){
  const r=readGreenhouseRack(state);
  if(!r.built)return <p>{L('温室はまだありません。工作台で温室を建てられます。','No greenhouse yet. Build one at the workshop.','おんしつは まだ ないよ。こうさくだいで つくれるよ。')}</p>;
  return <>
   <p>{L('収穫できる区画','Ready to harvest','しゅうかく できる')}: {r.ripe} · {L('水やり前','Needs water','みずやり まえ')}: {r.dry} · {L('空き区画','Empty beds','あいている くかく')}: {r.empty}</p>
   <ul>{r.plots.map((p,i)=><li key={p.id}>{L('区画','Bed','くかく')} {i+1} {position(p.x,p.z)}: {!p.crop?L('空き','Empty','あき'):itemName(p.crop)+' · '+(p.stage==='ripe'?L('収穫できます','Harvest ready','しゅうかく できるよ'):p.wet?L('水やり済み','Watered today','みずやり ずみ'):L('水やり前','Needs water','みずやり まえ'))}</li>)}</ul>
  </>;
 }
 if(id==='fieldFossilCase'){
  const r=readFossilCase(state);
  return <>
   <p>{L('鑑定待ち','Awaiting appraisal','かんてい まち')}: {r.pending} · {L('発見済みの種類','Known species','みつけた しゅるい')}: {r.known}/{r.total} · {L('寄贈済み','Donated','きぞう ずみ')}: {r.donated}/{r.total}</p>
   <p>{L('持ち物にある寄贈候補','Donation candidates in your pockets','もちものの きぞう こうほ')}: {r.candidates.length}</p>
   {r.candidates.length>0&&<ul>{r.candidates.map(f=><li key={f.id}>{itemName(f.id)} × {f.quantity}</li>)}</ul>}
   <small>{L('未鑑定品の種類は案内所で調べます。寄贈は博物館へ。','Appraise unknown finds at the guide hall; donate at the museum.','まだ なまえが わからない かせきは あんないじょへ。きぞうは はくぶつかんへ。')}</small>
  </>;
 }
 if(id==='fieldConstructionPermit'){
  const r=readConstructionPermit(state,world,facility);
  const status={built:L('建設済み','Built','たてた'),ready:L('建設を計画できます','Ready to plan','けいかく できる'),
   locked:L('未解禁','Locked','まだ たてられない'),tutorial:L('住人の依頼が必要','Resident request needed','じゅうみんの おねがいが ひつよう')};
  const tutorial={locked:L('達成度待ち','Milestone not reached','たっせいど まち'),offered:L('依頼を受けられます','Request available','おねがいを うけられる'),accepted:L('依頼を引き受け済み','Request accepted','おねがい ひきうけ ずみ')};
  return <>
   <label>{L('施設','Facility','しせつ')} <select value={facility} onChange={e=>setFacility(e.target.value as IslandFacilityId)}>
    {CONSTRUCTIBLE_FACILITIES.map(f=><option key={f} value={f}>{ISLAND_FACILITY_NAMES[f][lang]}</option>)}
   </select></label>
   <p>{status[r.status]}{r.entrance?' · '+L('入口','Entrance','いりぐち')+' '+position(r.entrance.x,r.entrance.z):''}<br/>{L('島の達成度','Island milestone','しまの たっせいど')}: {r.score} · {L('解禁の目安','Unlock target','たてる めやす')}: {r.target}</p>
   {r.tutorial&&<p>{L('次の建設依頼','Next building request','つぎの けんせつの おねがい')}: {tutorial[r.tutorial.status]} ({r.tutorial.progress}/{r.tutorial.target})</p>}
   <small>{r.canOpenPlanner?L('ここから工作台の建設計画を開けます。','The workshop planner can be opened here.','ここで こうさくだいの けいかくを ひらけるよ。'):L('建設や移設の決定は案内所の工作台で行います。','Use the guide hall workshop to choose a site and build or move.','たてる ばしょは あんないじょの こうさくだいで きめよう。')}</small>
  </>;
 }
 if(id==='fieldShippingSlip'){
  const r=readShippingSlip(state);
  if(r.status==='none')return <p>{L('まだ出荷記録はありません。','No shipment on record.','まだ にもつは だして いないよ。')}</p>;
  const status={pending:L('今日出荷・翌日以降に受取','Shipped today; collect from tomorrow','きょう だした・あしたから うけとり'),
   ready:L('代金を受け取れます','Payment ready','おかねを うけとれる'),paid:L('受取済み','Paid','うけとり ずみ'),
   recalled:L('引き戻し済み','Recalled','とりもどし ずみ'),rollback:L('時刻を確認してください','Check the island clock','しまの とけいを たしかめてね')};
  return <>
   <p>{itemName(r.parcel.crop)} · {L('出荷日','Shipping day','だした ひ')}: {r.parcel.day} {day}<br/>{status[r.status]} · {L('代金','Value','だいきん')}: {r.amount}</p>
   {r.status==='ready'&&<small>{!r.coinRoom?L('財布に受取分の空きがありません。','Your wallet has no room for the payment.','さいふに あきが ないよ。'):r.atShop?L('商店の出荷受付で受け取れます。','Collect at this shop’s shipping counter.','しょうてんの うけつけで うけとれるよ。'):L('受取は商店の出荷受付へ。','Visit the shop’s shipping counter to collect.','うけとりは しょうてんの うけつけへ。')}</small>}
  </>;
 }
 const r=readBankPassbook(state);
 return <>
  <p>{L('財布','Wallet','さいふ')}: {r.wallet}/{r.walletCap} · {L('預金','Savings','よきん')}: {r.balance}/{r.bankCap}</p>
  <p>{L('窓口の時間','Bank hours','まどぐちの じかん')} {hour(r.hours.open)}–{hour(r.hours.close)} · {r.open?L('受付中','Open','うけつけちゅう'):L('受付時間外','Closed','しまっているよ')}</p>
  <p>{L('残高から計算した上限','Limits based on balances','のこりから わかる じょうげん')}: {L('預け入れ','Deposit','あずける')} {r.depositLimit} / {L('引き出し','Withdrawal','ひきだす')} {r.withdrawLimit}</p>
  {r.receipt&&<p>{L('最新の取引','Latest transaction','いちばん あたらしい とりひき')}: {r.receipt.day} {day} · {r.receipt.action==='deposit'?'+':'−'}{r.receipt.amount} · {L('残高','Balance','のこり')} {r.receipt.balance}</p>}
  <small>{r.atCounter&&r.open?L('取引は窓口から行います。この手帳は表示専用です。','Use the bank counter to transfer coins. This passbook is view-only.','とりひきは まどぐちへ。この てちょうは みるだけだよ。'):L('取引は受付中に銀行か案内所の窓口へ。','Visit the bank or guide hall counter during opening hours.','あいている じかんに ぎんこうか あんないじょへ。')}</small>
 </>;
}
