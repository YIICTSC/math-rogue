import React from 'react';
import { AlertTriangle, Shield, Swords, Heart, Wind, Wheat, Hammer, Sparkles } from 'lucide-react';
import type { Local } from './ui';
import { art } from './ui';
import {actorMask,creatureProfile} from './quarterActors';
import { FOES,creatureArt } from './content';
import { CORE,islandDay,MATERIALS,MATERIAL_NAMES,type OneBlock,type IslandAction } from './oneBlockState';
import { DEFENSE_FOES,DEFENSE_HP,DEFENSE_CORE_HP,DEFENSE_REWARD,DEFENSE_LIMIT,defenseDistance } from './oneBlockDefense';

type Props={s:OneBlock;t:Local;act:(a:IslandAction)=>boolean;allowed:(a:IslandAction)=>boolean};
export function DefenseDesk({s,t,act,allowed}:Props){
 const r=s.lastDefense,ready=Object.values(s.tiles).some(tile=>tile.fixture==='lookout');
 const help=t(['任意の防衛戦。敵が星核に接近し、毎ターン攻撃します。敗北しても島・住人・設備は失われません。','Optional defense. Creatures advance towards the core each turn. Your island, residents and facilities are safe even after defeat.','じゆうに ぼうえいせん。てきは ほしの かくへ すすむ。まけても しまや じゅうにんは ぶじ。']);
 return <section className="ob-task ob-defense-desk" data-ob-defense-desk>
  <h2><AlertTriangle size={18}/>{t(['島の防衛警報','Island defense alert','しまの ぼうえい けいほう'])}</h2>
  {!ready?<small>{t(['地上遠征で資材を持ち帰ったら警戒灯を建設できます。','After bringing back expedition cargo, build a watch beacon.','えんせいで ざいりょうを もってきたら けいかいとうを つくれる。'])}</small>:<>
   <div className="ob-defense-warning"><AlertTriangle size={16}/><span>{t(['星核に迫る風の魔物を迎撃','Repel the wind creatures approaching the core','ほしの かくに せまる かぜの まもの'])}</span></div>
   <small>{help}</small>
   <small>{t(['体力3以上・星核で開始・1日1回。報酬','Start at core, 3+ energy, once per day. Reward','ほしの かくで たいりょく3いじょう、1にち1かい。ほうしゅう'])} · {MATERIALS.filter(k=>DEFENSE_REWARD[k]).map(k=>t(MATERIAL_NAMES[k])+' '+DEFENSE_REWARD[k]).join(' / ')}</small>
   {s.player!==CORE&&<button type="button" data-ob-defense-home onClick={()=>act({type:'walk',cell:CORE})} disabled={!allowed({type:'walk',cell:CORE})}>{t(['星核へ移動','Go to the core','ほしの かくへ いどう'])}</button>}
   <button type="button" className="sa-primary" data-ob-defense-start disabled={!allowed({type:'defense-start'})} onClick={()=>act({type:'defense-start'})}><Swords size={16}/>{islandDay(s)<s.defenseNextDay?t(['次の日まで休息','Available next day','つぎの ひまで やすむ']):t(['防衛戦を始める','Begin defense','ぼうえいせんを はじめる'])}</button>
  </>}
  {r&&<div className={'ob-defense-receipt '+(r.won?'ob-defense-success':'')} data-ob-defense-receipt><b>{r.won?t(['防衛成功','Defense successful','ぼうえい せいこう']):t(['避難・防衛終了','Sheltered · defense ended','ひなん・ぼうえい しゅうりょう'])} · #{r.serial}</b><small>{t(['ターン','Turns','ターン'])} {r.turns} · {t(['勝利数','Wins','しょうりすう'])} {s.defenseWins}</small>{r.won&&<strong>{t(['保管した報酬','Stored reward','ほかんした ほうしゅう'])} · {MATERIALS.filter(k=>r.delivered[k]).map(k=>t(MATERIAL_NAMES[k])+' '+r.delivered[k]).join(' / ')||t(['上限につきなし','None (capacity reached)','じょうげんで なし'])}</strong>}</div>}
 </section>;
}
export function DefensePanel({s,t,act,allowed,saveText}:Props&{saveText:string}){
 const d=s.activeDefense!,enemy=FOES[DEFENSE_FOES[d.wave]],distance=defenseDistance(s).get(d.enemy)??0;
 const maskImage=actorMask(creatureProfile(creatureArt(enemy)));
 const actions=[{id:'defense-strike',icon:Swords,text:['攻撃','Strike','こうげき'],help:['隣接 / 体力1','Adjacent / 1 energy','となり / たいりょく1']},{id:'defense-ward',icon:Shield,text:['護りの石','Ward','まもりの いし'],help:['星核の隣 / 石材1','Near core / 1 stone','ほしの かくの となり / いし1']},{id:'defense-breathe',icon:Wind,text:['息を整える','Breathe','いきを ととのえる'],help:['体力+1','Energy +1','たいりょく+1']},{id:'defense-meal',icon:Wheat,text:['軽食','Snack','けいしょく'],help:['穀物1 / 体力+4','1 grain / energy +4','こくもつ1 / たいりょく+4']}] as const;
 return <aside className="ob-controls ob-defense-controls" data-ob-defense-panel>
  <div className="ob-control-body"><section className="ob-task ob-defense-stats">
  <h2><Shield size={18}/>{t(['星核を防衛','Defend the core','ほしの かくを まもる'])} · {d.wave+1}/2</h2>
  <div className="ob-defense-monster"><img src={art(creatureArt(enemy))} alt="" style={maskImage?{maskImage,WebkitMaskImage:maskImage}:undefined}/><div><b>{t(enemy.name)}</b><small>HP {d.hp}/{DEFENSE_HP[d.wave]}</small><progress value={d.hp} max={DEFENSE_HP[d.wave]}/><small>{t(['星核まで','To core','ほしの かくまで'])} {distance} {t(['マス','tiles','マス'])}</small></div></div>
  <b><Heart size={15}/> {t(['星核耐久','Core integrity','ほしの かくの たいきゅう'])} <span data-ob-core-hp>{d.coreHp}</span>/{DEFENSE_CORE_HP}</b><progress value={d.coreHp} max={DEFENSE_CORE_HP}/>
  <small>{d.ward?t(['護りの石：術が発動中','Ward: active','まもりの いし：はつどうちゅう']):t(['護りなし','No active ward','まもりなし'])} · {t(['ターン','Turn','ターン'])} {d.turns}/{DEFENSE_LIMIT}</small>
  </section></div><section className="ob-task ob-defense-commandbar"><h2><Hammer size={17}/>{t(['作戦','Tactics','さくせん'])}</h2>
  <div className="ob-defense-actions">{actions.map(a=><button type="button" key={a.id} data-ob-defense-action={a.id} disabled={!allowed({type:a.id})} onClick={()=>act({type:a.id})}><a.icon size={17}/><span><b>{t([...a.text])}</b><small>{t([...a.help])}</small></span></button>)}</div>
  <small>{t(['移動・行動を1回行うごとに敵が動きます。道を塞いで時間を稼げます。','Each move or action gives the creature a turn. Block its path to buy time.','うごくか こうどうすると てきも うごく。みちを ふさいで じかんを かせごう。'])}</small>
  </section>
  <div className="ob-defense-retreat"><button type="button" data-ob-defense-retreat onClick={()=>act({type:'defense-retreat'})}><AlertTriangle size={15}/>{t(['避難して終了','Shelter & end defense','ひなんして おわる'])}</button><small>{t(['使用した資材は戻りません。島は無事。報酬なし。','Used resources are not refunded. Island safe; no reward.','つかった ざいりょうは もどらない。しまは ぶじ。'])}</small></div>
  <footer className="ob-save"><Sparkles size={12}/>{saveText}</footer>
 </aside>;
}
