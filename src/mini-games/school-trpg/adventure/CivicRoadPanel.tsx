import React,{useState} from 'react';
import {GOODS} from './content';
import {civicRoadView,ROAD_FEE} from './civicRoad';
import type {Adventure} from './state';
import type {Local,Send} from './ui';
import {DIRECTIONS,residentsAt,townAt,type Resident} from './world';
export function CivicRoadPanel({s,resident,t,send,pick}:{s:Adventure;resident:Resident;t:Local;send:Send;pick:(id:string)=>void}){
 const [direction,setDirection]=useState(0),v=civicRoadView(s,resident,direction),keeper=residentsAt(s.location).find(x=>x.role==='keeper')!;
 if(v.p?.openedAt===undefined)return null;
 const closed=v.r&&s.time< (v.until!-1)*24;
 return <section className="sa-memory sa-public-works" data-civic-road>
  <h3>{t(['街道の共同整備','Community road care','かいどうの きょうどう せいび'])}</h3>
  <p>{t(['住民に街道の目印と足場の整備を頼もう。翌朝から3日間、選んだ街道を往復1時間短縮し、夜雨でも道に迷わない。','Commission the resident to mark and maintain a road. For three days from tomorrow, both directions take one less hour, with no lost landmarks in night rain.','みちの しるしを ていれしよう。あしたから 3にち、いきかえりが 1じかん はやくなり、よるの あめでも まよわない。'])}</p>
  {v.r&&<strong data-road-term={v.ready?'active':closed?'pending':'expired'}>{t(DIRECTIONS[v.r.direction])} · {v.ready?t(['整備済み','Maintained','ていれずみ']):closed?t(['明朝開通','Opens tomorrow','あす かいつう']):t(['期間終了','Term ended','きかん おわり'])} · {v.starts}–{v.until!-1}</strong>}
  <label className="sa-field">{t(['整備する街道','Road to maintain','ていれする かいどう'])}
   <select data-road-direction value={direction} disabled={!!closed} onChange={e=>setDirection(Number(e.target.value))}>{DIRECTIONS.map((d,i)=><option key={i} value={i}>{t(d)} · {t(townAt(civicRoadView(s,resident,i).target).name)}</option>)}</select>
  </label>
  <small>{ROAD_FEE} G · {t(GOODS.timber.name)} ×{v.material==='timber'?2:1}{v.material!=='timber'?' · '+t(GOODS[v.material].name)+' ×1':''} · 1h</small>
  {resident.id!==keeper.id?<button type="button" onClick={()=>pick(keeper.id)}>{t(['担当住民へ','Meet the keeper','たんとうへ'])} · {t(keeper.name)}</button>:<button data-road-fund type="button" disabled={!v.canFund} onClick={()=>send({type:'public-project',kind:v.p!.kind,id:resident.id,operation:'road-maintain',revision:s.revision,direction})}>{t(['整備を依頼する','Commission road care','ていれを たのむ'])}</button>}
  <small>{t(['担当者は勤務中・親しさ2以上。共同の依頼枠は1日1回。自動引落しなし。','Working keeper with Trust 2 or above; uses the shared daily work slot. No automatic payment.','しごとちゅう、したしさ2いじょう。いらいは 1にち 1かい。じどうの しはらいは ないよ。'])}</small>
 </section>
}
