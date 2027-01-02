import {Footprints,ShieldCheck} from 'lucide-react';
import {TRAP_CROSS_TIMBER,trapCrossChoices} from './dungeonTrapCross';
import type {Adventure} from './state';
import type {Text} from './content';
import type {Local,Send} from './ui';
const dirs:Text[]=[['北','North','きた'],['東','East','ひがし'],['南','South','みなみ'],['西','West','にし']];
const reasons:Record<'blocked'|'terrain'|'timber',Text>={
 blocked:['現在地の仕掛けを解く必要があります。','Clear the obstacle underfoot first.','あしもとの しかけを とこう。'],
 terrain:['両方の床が乾いている必要があります。','Both floors must be dry.','ふたつの ゆかが かわいている こと。'],
 timber:['木材が不足しています。','Not enough timber.','もくざいが たりない。']
};
export function DungeonTrapCrossPanel({s,t,send,onCross}:{s:Adventure;t:Local;send:Send;onCross:()=>void}){
 const d=s.delve,choices=trapCrossChoices(s);
 if(!d||!choices.length)return null;
 return <section className="sa-find sa-trap-cross" data-trap-cross-count={choices.length}>
   <h3><ShieldCheck size={18}/> {t(['罠の安全横断','Bridge a trap','わなを あんぜんに わたる'])}</h3>
   <p className="sa-hint">{t(['調べた隣の罠へ木材で足場を架け、一歩進んで罠を解除します。判定や罠のダメージは省けますが、獲得経験値・戦利品はありません。歩行の灯りと時間は消費します。','Lay a timber bridge over a known neighboring trap and take a real step to clear it. Avoid the trap roll and trap damage, but earn no XP or loot. Travel still spends lamp light and time.','しらべた となりの わなに もくざいで あしばを つくり、いっぽ すすむ。けいけんちや せんりひんは なし。あかりと じかんは つかう。'])}</p>
   {choices.map(q=><div key={q.cell} className="sa-trap-cross-row">
    <button type="button" data-trap-cross={q.cell} disabled={!q.ready} onClick={()=>{if(send({type:'dungeon-trap-cross',cell:q.cell,from:d.cell,depth:d.floor,revision:s.revision}))onCross()}}><Footprints size={16}/> {t(dirs[q.direction])} · {t(['足場を架けて渡る','Bridge and cross','あしばで わたる'])} · {t(['木材','Timber','もくざい'])} −{TRAP_CROSS_TIMBER}</button>
    {q.reason&&<small>{t(reasons[q.reason])}</small>}
   </div>)}
 </section>;
}
