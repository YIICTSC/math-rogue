import React from 'react';
import {Anchor,Crosshair,Eye,Swords,AlertTriangle} from 'lucide-react';
import {FOES,INTENTS,creatureArt} from './content';
import {damageNames} from './delve';
import {foeIntel} from './foeIntel';
import type {Adventure} from './state';
import type {Floor} from './world';
import {art,type Local} from './ui';

export function FoeIntentLine({s,index,t,floor,distance}:{s:Adventure;index:number;t:Local;floor?:Floor;distance?:number}){
 const info=foeIntel(s,index,floor);if(!info)return null;
 return <small className="sa-foe-intent-line" data-foe-intel={index} data-current-intent={info.intent}
  data-next-intent={info.next} data-stagger={info.stagger||undefined} data-linked={info.linked||undefined}
  data-pinned={info.pinned||undefined} data-marked={info.marked||undefined}>
  <span data-intent-current>{info.linked?t(['操作中','Controlled','そうさちゅう']):info.stagger?t(['ひるみ・行動なし','Staggered · skips action','ひるみ・うごかない']):t(INTENTS[info.intent])}</span>
  {info.next&&!info.linked&&<span data-intent-next> → {t(INTENTS[info.next])}</span>}
  {info.pinned>0&&<span data-intel-status="pinned"><Anchor size={10}/>{t(['足止め','Pinned','あしどめ'])} {info.pinned}</span>}
  {distance!==undefined&&<span className="sa-tactical-distance">{t(['距離','Distance','きょり'])} {distance}</span>}
  {info.marked>0&&<span data-intel-status="marked"><Crosshair size={10}/>{t(['目印','Marked','めじるし'])} {info.marked}</span>}
 </small>;
}
export function FoeIntelPanel({s,t,floor}:{s:Adventure;t:Local;floor?:Floor}){
 const b=s.delve?.encounter;if(!b)return null;
 return <section className="sa-stack" data-foe-intel-panel>
 <h3><Eye size={17}/> {t(['敵の行動を読む','Read enemy actions','てきの こうどうを よむ'])}</h3>
 <small>{t(['弱点を見抜くと次の構えがわかる。予告は現在の状況に基づき、敵の移動やひるみで変わります。','Study a foe to reveal its next intent. Forecasts depend on the current situation; movement or stagger may change the outcome.','じゃくてんを みぬくと つぎの かまえが わかる。いどうや ひるみで かわる。'])}</small>
 {b.enemies.map((enemy,index)=>{
 const info=foeIntel(s,index,floor);if(!info)return null;
 const foe=FOES[enemy.template];
 return <article key={index} className="sa-panel sa-foe-intel-card" data-foe-intel-card={index}>
 <img alt="" src={art(creatureArt(foe))}/>
 <div><strong>{t(enemy.epithets??foe.name)} · HP {enemy.hp}/{enemy.max}</strong>
 <FoeIntentLine s={s} index={index} t={t} floor={floor}/>
 {info.known?<small><Eye size={12}/> {t(['弱点','Weak','じゃくてん'])} {t(damageNames[foe.weak])} · {t(['耐性','Resist','たいせい'])} {t(damageNames[foe.resist])}</small>:<small>{t(['観察が必要','Study to reveal weakness','かんさつが ひつよう'])}</small>}
 {info.reach!==null&&!info.linked&&!info.stagger&&floor&&<small data-hero-in-reach={info.heroInReach}>
 <Swords size={12}/> {t(['射程','Reach','しゃてい'])} {info.reach} · {t(info.heroInReach?['主人公に届く','Hero in reach','しゅじんこうに とどく']:['主人公に届かない','Hero out of reach','しゅじんこうに とどかない'])}</small>}
 {info.stagger&&<small><AlertTriangle size={12}/> {t(['この反撃を中断','Skips this response','この はんげきは なし'])}</small>}
 {info.pinned>0&&<small>{t(['足止め中も射程内への攻撃は可能','Pinned foes can still attack in reach','あしどめでも とどく こうげきは できる'])}</small>}
 {info.marked>0&&<small>{t(['印がある間、次の攻撃命中＋3ダメージ','Next landed attack adds 3 damage while marked','めじるしの あいだ つぎの めいちゅう＋3'])}</small>}
 </div></article>})}
 </section>;
}
