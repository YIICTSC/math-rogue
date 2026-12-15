import React from 'react'
import {canEvolve,level,nextForm,type Save,type Friend} from './biology'

type Props={compact?:boolean;s:Save;index:number;t:(ja:string,en:string)=>string}

// Ask the engine rather than restating the level curve. Probe a copy only.
// A future form with extra conditions must not receive a guessed requirement.
function threshold(p:Friend,stat:'xp'|'bond'){
 const probe={...p,xp:100,bond:100}
 for(let n=0;n<=100;n++){
  probe[stat]=n
  if(canEvolve(probe))return n
 }
}

export function growthGoal(s:Save,index:number){
 if(!Number.isSafeInteger(index)||index<0||index>=s.roster.length)return
 const p=s.roster[index]
 if(p.id==='crab')return {kind:'shore' as const}
 if(!nextForm(p.id))return
 const xp=threshold(p,'xp'),bond=threshold(p,'bond')
 if(xp===undefined||bond===undefined||!canEvolve({...p,xp,bond}))return
 return {
  kind:'growth' as const,ready:canEvolve(p),slot:s.squad.indexOf(index),
  currentLevel:level(p),targetLevel:level({...p,xp}),xp,bond,
  xpLeft:Math.max(0,xp-p.xp),bondLeft:Math.max(0,bond-p.bond)
 }
}

export default function EvolutionGoal({s,index,t,compact=false}:Props){
 const g=growthGoal(s,index)
 if(!g)return null
 if(g.kind==='shore')return <p data-evolution-goal="shore">
  {compact?t('潮石で分岐進化 · 干潟へ','Branch evolution · Tide stone on the flats'):t('潮石で分岐進化。レベルや絆ではなく、干潟で進む道を選ぼう。','Choose a tide stone path on the flats. Level and bond are not required.')}
 </p>
 if(compact)return <p data-evolution-goal={g.ready?'ready':'raising'}>
  <strong>{g.ready?t('進化できるよ！','Ready to evolve!'):t('進化まで','To evolve')}</strong>
  {' · '+(g.xpLeft?t('あと '+g.xpLeft+' XP',g.xpLeft+' XP left'):'XP ✓')+' · '+t('絆 ','Bond ')+(g.bondLeft?t('あと ♥'+g.bondLeft,g.bondLeft+' left'):'✓')}
 </p>
 const p=s.roster[index]
 const lead=g.slot===0?'':g.slot>0?t('「先頭にする」を選ぼう。','Choose Lead. '):
  s.squad.length===6?t('６番目と交代して先頭へ。','Replace #6 and lead. '):t('パーティーに加えて先頭へ。','Join the team as leader. ')
 return <section className="gm-sheet-note" data-evolution-goal={g.ready?'ready':'raising'} aria-label={t('進化の目標','Evolution goal')}>
  <strong>{g.ready?t('進化できるよ！ 仲間の画面で「進化」を選ぼう。','Ready! Choose Evolve on the partner screen.'):t('進化まで','Evolution goal')}</strong>
  <div>{'Lv.'+g.currentLevel+' · '+t('目標 ','Goal ')+'Lv.'+g.targetLevel+' · XP '+Math.min(g.xp,p.xp)+' / '+g.xp+' · '+(g.xpLeft?t('あと '+g.xpLeft+' XP',g.xpLeft+' XP left'):'✓ '+t('達成','Done'))}</div>
  <progress style={{width:'100%'}} aria-label="XP" value={Math.min(g.xp,p.xp)} max={g.xp}/>
  {g.xpLeft>0&&<p>{lead+t('野外で先頭にして「学習」に正解すると＋3 XP。野生戦で勝つか捕まえると、最後に戦った仲間に＋10 XP。','Study in the field as leader: +3 XP per correct answer. In ordinary wild battles, the active partner gets +10 XP for a win or catch.')}</p>}
  <div>{t('絆','Bond')+' ♥ '+Math.min(g.bond,p.bond)+' / '+g.bond+' · '+(g.bondLeft?t('あと ♥'+g.bondLeft,g.bondLeft+' left'):'✓ '+t('達成','Done'))}</div>
  <progress style={{width:'100%'}} aria-label={t('絆','Bond')} value={Math.min(g.bond,p.bond)} max={g.bond}/>
  {g.bondLeft>0&&<p>{t('仲間の画面で「なでる」と１回につき絆が１増えるよ。','Choose Pet on the partner screen for +1 bond each time.')}</p>}
 </section>
}
