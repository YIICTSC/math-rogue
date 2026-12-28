import { GOODS, type Good, type Text } from './content';
import { FACTIONS, JOINT_PROJECT, mediationQuote, standing } from './factions';
import type { Action, Adventure } from './state';

type Props={s:Adventure;id:string;t:(value:Text)=>string;send:(action:Action)=>void};
export function FactionMediationView({s,id,t,send}:Props) {
  const quote=mediationQuote(s,id);
  if(!quote)return null;
  const {local,rival,costs}=quote;
  return <section data-faction-mediation className="sa-panel" style={{minWidth:0,display:'grid',gap:6}}>
    <strong>{t(['両組織の仲裁','Mediate between factions','りょうそしきの ちゅうさい'])} · {t(JOINT_PROJECT[local])}</strong>
    <p className="sa-hint">{t(['片方だけへの支援と異なり、双方の物資を出し合い関係を整えます。友好3で商店が値引き、盟友7で道案内や古代装置の協力を利用できます。','Instead of a one-sided favor, supply both groups. Friendly standing (3) earns shop discounts; allied standing (7) earns travel and ancient-machine assistance.','かたほうだけでなく、りょうほうに しなものを わたします。ゆうこう3で ねびき、めいゆう7で みちや しかけの てだすけ。'])}</p>
    <div className="sa-inline" style={{flexWrap:'wrap'}}>{[local,rival].map(f=><small key={f}>{t(FACTIONS[f].name)} · {standing(s,f)} → {Math.min(12,standing(s,f)+1)}</small>)}</div>
    <div className="sa-inline" style={{flexWrap:'wrap'}}>{Object.entries(costs).map(([g,n])=><small key={g}>{t(GOODS[g as Good].name)} {s.goods[g as Good]}/{n}</small>)}</div>
    {!quote.visited&&<small>{t(['相手の組織の地域を訪ねる必要があります。','Visit the rival region first.','あいての ちいきを さきに たずねよう。'])}</small>}
    {!quote.trust&&<small>{t(['商人との親しさ2が必要です。','Requires trader trust 2.','しょうにんとの したしさ2が ひつよう。'])}</small>}
    {!quote.working&&<small>{t(['商人の仕事時間に相談してください。','Consult the trader during working hours.','しょうにんの しごとじかんに そうだんしよう。'])}</small>}
    {!quote.daily&&<small>{t(['今日はどちらかの組織への支援枠を使用済みです。','At least one group has already used its favor today.','きょうは どちらかの そしきに てつだいずみ。'])}</small>}
    {!quote.room&&<small>{t(['両組織とも評判が上限に達しています。','Both groups have reached maximum standing.','りょうほうの ひょうばんが じょうげんです。'])}</small>}
    {!quote.ready&&<small>{t(['不足している物資を用意してください。','Gather the missing supplies.','たりない しなものを そろえよう。'])}</small>}
    {!quote.inTown&&<small>{t(['探索を終えて町に戻ってください。','Finish exploring and return to town.','たんさくを おえて まちに もどろう。'])}</small>}
    <button type="button" data-mediate-factions disabled={!quote.allowed} onClick={()=>send({type:'faction-mediation',resident:id,revision:s.revision})}>{t(['共同計画に協力する','Support the joint project','きょうどうけいかくに きょうりょくする'])} · 2h · +{Number(standing(s,local)<12)} / +{Number(standing(s,rival)<12)}</button>
  </section>;
}
