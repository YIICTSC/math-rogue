import React from 'react'
import {GOODS} from './content'
import {coopAvailability,COOP_CAP,COOP_TARGET_DAYS,COOP_COST,type CoopOperation} from './communityCoop'
import type {Adventure} from './state'
import type {Resident} from './world'
import type {Local,Send} from './ui'
export default function CommunityCoopPanel({s,resident,t,send}:{s:Adventure;resident:Resident;t:Local;send:Send}){
 const v=coopAvailability(s,resident),r=v.record
 const act=(operation:CoopOperation)=>send({type:'community-coop',id:resident.id,operation,revision:s.revision})
 return <section className="sa-memory sa-coop" data-community-coop>
  <h3>{t(['町の互助会','Town mutual aid','まちの ごじょかい'])} · {t(v.role.name)}</h3>
  <div className="sa-coop-progress">
   <div><small>{t(['協力した日','Contribution days','きょうりょくした ひ'])}</small><b data-coop-days>{Math.min(r?.days??0,COOP_TARGET_DAYS)}/{COOP_TARGET_DAYS}</b></div>
   <div><small>{t(['協力した住民','Local partners','きょうりょくした じゅうみん'])}</small><b data-coop-members>{r?.members.length??0}{t(['人',' people','にん'])}</b></div>
   <div><small>{t(['互助券','Vouchers','ごじょけん'])}</small><b data-coop-credit>{v.credits}/{COOP_CAP}</b></div>
  </div>
  <p className="sa-hint">{v.unlocked?t(['互助施設が開きました。親しさ2以上の町の住民と券を使えます。','Mutual-aid facilities open. Exchange vouchers with locals at Trust 2 or above.','ごじょしせつが ひらきました。したしさ2 いじょうの じゅうみんと けんを つかえます。']):t(['別々の3日間、2人以上の住民と協力すると町の互助施設が開きます。','Help on three different days with at least two local residents to open the town’s facilities.','3にちかん、2にん いじょうの じゅうみんと きょうりょくすると しせつが ひらきます。'])}</p>
  <p>{t(['仕事中に手伝うか素材を渡すと、互助券1枚（町で1日1回）。','Help during work hours or donate to earn 1 voucher (once per town per day).','しごとを てつだうか、そざいを わたすと けん1まい（まちで 1にち 1かい）。'])}</p>
  <div className="sa-coop-actions">
   <button type="button" data-coop-action="work" disabled={!v.work} onClick={()=>act('work')}>{t(v.role.work)}<small>{t(['2時間・集中−2','2 hours · Focus −2','2じかん・しゅうちゅう−2'])}</small></button>
   <button type="button" data-coop-action="donate" disabled={!v.donate} onClick={()=>act('donate')}>{t(['素材で協力','Donate materials','そざいで きょうりょく'])}<small>{t(GOODS[v.role.donate].name)} ×1 ({s.goods[v.role.donate]}) · {t(['1時間','1 hour','1じかん'])}</small></button>
   <button type="button" data-coop-action="exchange" disabled={!v.exchange} onClick={()=>act('exchange')}>{t(['互助券を使う','Exchange vouchers','ごじょけんを つかう'])}<small>{COOP_COST} {t(['枚 →','vouchers →','まい →'])} {t(GOODS[v.role.reward].name)} ×1 · {t(['1時間','1 hour','1じかん'])}</small></button>
  </div>
  <small className="sa-hint" data-coop-status>{!v.trusted?t(['親しさ2から参加できます。','Requires Trust 2.','したしさ 2から さんかできます。']):!v.local?t(['同行中の住民は町の仕事に参加できません。','Traveling companions cannot cover town shifts.','どうこうちゅうの じゅうみんは しごとが できません。']):!v.routine.present?t(['起きている時間に会いましょう。','Visit during waking hours.','おきている じかんに あいましょう。']):r?.lastSupport===v.day?t(['今日は協力済み。券の交換は休憩中に1日1回。','Today’s contribution is complete. Exchange during breaks once a day.','きょうの きょうりょくは おわりました。けんは きゅうけいちゅうに 1にち 1かい こうかん。']):!v.roomForCredit?t(['券が満杯です。まだ協力していない住民のみ参加可能です。','Voucher pouch is full; only new partners may contribute.','けんが いっぱいです。まだ きょうりょくしていない じゅうみんだけ さんかできます。']):v.routine.working?t(['協力可能。券の交換は休憩中に1日1回。','Contributions available. Exchange during breaks once per day.','きょうりょく できます。けんの こうかんは きゅうけいちゅうに 1にち 1かい。']):t(['協力は仕事の時間、交換は休憩中にできます。','Contribute at work; exchange on breaks.','きょうりょくは しごと、こうかんは きゅうけいちゅう。'])}</small>
 </section>
}
