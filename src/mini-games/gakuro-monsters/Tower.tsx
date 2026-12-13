import React,{useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Save,Id,Battle} from './biology'
type Tr=(ja:string,en:string)=>string
type Controls={s:Save;t:Tr;update:(mutate:(save:Save)=>void)=>void;fight:(door:number,lead:number,revision:number)=>void}

function tactic(id:Id,t:Tr){
 switch(id){
  case 'wing':return t('毒と弱体。ひらめきで浄化。','Poison and weakness. Try Insight.')
  case 'miner':return t('弱体の次に青い爪。交代が有効。','Swap before Blue Claw exploits weakness.')
  case 'dynamo':return t('充電の次は放電。守りを残そう。','Keep guard for the discharge.')
  case 'chime':return t('反撃の前に自分の守りを固める。','Guard before hitting a counter.')
  case 'eclipse':return t('幻影は軽い一撃で消せるよ。','Break its mirage with a small hit.')
  case 'caldera':return t('火傷と噴火。反動で相手も弱るよ。','Block eruptions. Recoil hurts the foe too.')
  case 'basalt':return t('守りが続く。岩石反撃に注意。','Guard carries over. Avoid counters.')
  case 'berg':return t('凍結で最初の攻撃が⚡＋1。','Frost increases the first attack cost by 1.')
  default:return t('相手は手札から岩か水の技を選ぶ。予告を見てから交代できるよ。','It chooses rock or water from its hand. Swap after seeing its intent.')
 }
}
const crest=(t:Tr)=>t('称号「空の研究員」','Sky Researcher')
export function Tower({s,t,update,fight}:Controls){
 const [members,pick]=useState(()=>s.squad.slice(0,3)),[door,choose]=useState(0),[confirm,retire]=useState(false)
 const tower=s.tower,r=tower?.run,rev=bio.towerRevision(s)
 const [lead,select]=useState(()=>r?r.hp.findIndex(h=>h>0):0)
 if(!bio.towerOpen(s))return null
 if(!r)return <div className="gm-body gm-tower">
  <div className="gm-note">
   <img className="gm-ridge" src={assetUrl('sprites/gakuro-monsters/tower.webp')} alt=""/>
   <h2>{tower?.best===5?crest(t):t('最高記録 ','Best ')+(tower?.best||0)+'/5'}</h2>
   <p>{t('手持ちから１〜３体の分身を選ぼう。HPを引き継いで５連勝！','Pick 1–3 copies. Win five floors carrying HP over.')}</p>
   <p>{t('網・薬は使えないよ。元の仲間には影響しません。','No nets or potions. Your own team stays safe.')}</p>
  </div>
  <div className="gm-note gm-paper">
   <div className="gm-roster">{s.squad.map(i=>{
    const p=s.roster[i],num=members.indexOf(i)
    return <button key={i} data-tower-member={i} aria-pressed={num>=0} disabled={num<0&&members.length===3}
     onClick={()=>pick(num<0?[...members,i]:members.filter(j=>i!==j))}>{(num>=0?(num+1)+' · ':'')+(p.variant?'✧ ':'')+bio.name(p.id)}<small>{'Lv.'+bio.level(p)+' · HP '+bio.life(p)}</small></button>
   })}</div>
   <p>{t('３階か５階の前に１回だけ休息できるよ。','Rest once, before floor 3 or 5.')}</p>
   <button className="gm-cta" disabled={!members.length} onClick={()=>update(d=>{bio.openTower(d,members,rev)})}>{t('挑戦を始める','Start challenge')}</button>
  </div>
 </div>
 if(confirm)return <section className="gm-review" role="group">
   <h2>{t('挑戦を終える？','End the climb?')}</h2>
   <p>{t('今の階と分身の記録が消えます。最高記録と称号は残るよ。','This run and its copies will be lost. Your record and title stay.')}</p>
   <div className="gm-actions"><button onClick={()=>retire(false)}>{t('続ける','Keep climbing')}</button>
   <button onClick={()=>update(d=>{bio.retireTower(d,rev)})}>{t('挑戦を終える','End run')}</button></div>
 </section>
 const options=bio.towerFloors[r.floor-1]
 return <div className="gm-body gm-tower">
  <div className="gm-note">
   <div className="gm-steps">{[1,2,3,4,5].map(n=><span key={n} aria-current={r.floor===n?'step':undefined}>{n<r.floor?'✓':n+'F'}</span>)}</div>
   <strong>{t('先頭を選ぶ · HPは持ち越し','Choose lead · HP carries over')}</strong>
   <div className="gm-signs">{r.team.map((p,i)=><button key={i} disabled={!r.hp[i]} aria-pressed={lead===i}
    onClick={()=>select(i)} data-tower-lead={i}>{p.variant?'✧ ':''}{bio.name(p.id)}<small>{'HP '+r.hp[i]+'/'+bio.life(p)}</small></button>)}</div>
   {r.rested?<p role="status">{t('休息は使用済み','Rest used')}</p>:r.floor===3||r.floor===5?
     <button disabled={!bio.canRest(s)} onClick={()=>update(d=>{bio.restTower(d,rev)})}>{t('休息する','Rest')}<small>{t('１回限り · HPがある分身全員＋18','Once · +18 HP for each survivor')}</small></button>
     :<p>{t('休息は３階か５階の前に１回。','Rest once before floor 3 or 5.')}</p>}
  </div>
  <div className="gm-note gm-paper">
   <div className="gm-signs">{options.map(({id},i)=><button key={id} data-tower-door={i} aria-pressed={door===i}
    onClick={()=>choose(i)}>{bio.name(id)}<small>{bio.species[id][1]+' · HP '+options[i].hp}</small></button>)}</div>
   <p role="status">{tactic(options[door].id,t)}</p>
   <button className="gm-cta" onClick={()=>fight(door,lead,rev)}>{t('この扉に進む','Enter door')}</button>
   <div className="gm-actions"><small>{t('階ごとに自動保存','Saves each floor')}</small><button onClick={()=>retire(true)}>{t('リタイア','Retire')}</button></div>
  </div>
 </div>
}
export function TowerResult({b,t,back}:{b:Battle;t:Tr;back:()=>void}){
 const trial=b.tower!,won=b.outcome==='victory',done=won&&trial.floor===5
 return <section className="gm-review gm-note">
  <h2>{done?t('研究塔・第一棟を踏破！','First tower cleared!'):trial.floor+'F · '+(won?t('突破！','Cleared!'):t('挑戦終了','Run ended'))}</h2>
  <p>{done?crest(t):won?t('次の階に引き継ぐHP','HP on the next floor'):t('元の仲間は元気だよ。１階から再挑戦しよう。','Your partners are safe. Try again from floor 1.')}</p>
  {won&&!done?<p>{trial.team.map((p,i)=>bio.name(p.id)+' '+b.allies[i].hp+'/'+bio.life(p)).join(' · ')}</p>:!won&&<p>{tactic(b.id,t)}</p>}
  <button className="gm-cta" onClick={back}>{won&&!done?t('次の階へ','Next floor'):t('研究塔へ','Back to tower')}</button>
 </section>
}
