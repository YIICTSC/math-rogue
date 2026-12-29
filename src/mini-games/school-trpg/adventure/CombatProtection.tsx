import React from 'react';
import { equipped,type Adventure } from './state';
import {SERVICE_NAME,SERVICE_EFFECT,serviceOutcomesForRevision} from './gearService';
import type { Local } from './ui';
import type { Text } from './content';
import { fieldCondition } from './frontierState';
import { Shield, AlertTriangle, CheckCircle2 } from 'lucide-react';

/** Only effects that the existing engine will actually use, never a predicted buff. */
export function CombatProtection({s,t}:{s:Adventure;t:Local}) {
 const b=s.delve?.encounter;if(!b)return null;
 const entries:{id:string;name:Text;benefit:Text;short:Text;duration?:number;hazard?:boolean}[]=[];
 if(b.tideWard)entries.push({id:'tideWard',name:['潮の守り','Tide ward','しおの まもり'],short:['防御+5','DEF +5','ぼうぎょ+5'],benefit:['敵の攻撃に防御+5','Defense +5 against enemy attacks','てきの こうげきに ぼうぎょ+5']});
 else if(b.guard)entries.push({id:'guard',name:['防御中','Guarding','ぼうぎょちゅう'],short:['防御+3','DEF +3','ぼうぎょ+3'],benefit:['敵の攻撃に防御+3','Defense +3 against enemy attacks','てきの こうげきに ぼうぎょ+3']});
 if(b.riposte)entries.push({id:'riposte',name:['反撃の構え','Riposte ready','はんげきの かまえ'],short:['被弾時','On hit','ひだんじ'],benefit:['敵の攻撃を受けると反撃','Counter after a surviving enemy hit','こうげきを うけたら はんげき']});
 if(fieldCondition(s,'ward'))entries.push({id:'ward',name:['結界','Warded','けっかい'],short:['防御+2','DEF +2','ぼうぎょ+2'],benefit:['主人公の防御+2','Hero defense +2','しゅじんこうの ぼうぎょ+2'],duration:s.frontier.conditions.ward!-s.time});
 if(fieldCondition(s,'spore'))entries.push({id:'spore',name:['胞子感染','Spore growth','ほうしかんせん'],short:['HP減少','HP loss','HPげんしょう'],benefit:['時間経過でHPを失う','Lose HP over time','じかんで HPが へる'],duration:s.frontier.conditions.spore!-s.time,hazard:true});
 const slots=['weapon','coat','charm'] as const;
 const serviceShort:Record<(typeof slots)[number],Text>={weapon:['与ダメ+2','DMG +2','ダメージ+2'],coat:['被ダメ−2','DMG −2','ひダメージ−2'],charm:['集中+1','Focus +1','しゅうちゅう+1']};
 for(const slot of slots)if(equipped(s,slot)?.serviced)entries.push({id:'service-'+slot,name:SERVICE_NAME[slot],short:serviceShort[slot],benefit:SERVICE_EFFECT[slot]});
 const used=serviceOutcomesForRevision(s);
 const usedLabel=(slot:(typeof slots)[number],amount:number)=>slot==='weapon'?t(['与ダメ','DMG','ダメージ'])+' +'+amount:slot==='coat'?t(['被ダメ','DMG','うける ダメージ'])+' −'+amount:t(['集中','Focus','しゅうちゅう'])+' +'+amount;
 if(!entries.length&&!used.length)return null;
 return <div className="sa-combat-protection" aria-label={t(['防御と危険状態','Protection and hazards','ぼうぎょと きけん'])}>
 {entries.map(e=><span key={e.id} data-combat-protection={e.id} data-danger={e.hazard||undefined} title={t(e.benefit)} aria-label={t(e.name)+' · '+t(e.benefit)+(e.duration!==undefined?' · '+e.duration+' '+t(['時間','hours','じかん']):'')}>
 {e.hazard?<AlertTriangle size={12}/>:<Shield size={12}/>}<b>{t(e.name)}</b><small>{t(e.short)}</small>{e.duration!==undefined&&<small>{e.duration}{t(['h','h','h'])}</small>}
 </span>)}
 {used.map(({slot,amount},i)=><span key={slot+i} data-service-used={slot} data-service-amount={amount} style={{background:"#59492b",color:"#f9e5a9",borderColor:"#bba067"}} aria-label={t(SERVICE_NAME[slot])+" · "+t(["使用済み","Used","つかった"])+" · "+usedLabel(slot,amount)}><CheckCircle2 size={12}/><b>{t(SERVICE_NAME[slot])} {t(["使用","Used","つかった"])}</b><small>{usedLabel(slot,amount)}</small></span>)}
 </div>;
}
