import React from 'react'
import {canEvolve,catalog,evolutionRequirements,isChalk,isCrab,knowsTrainingTechnique,level,trainingTechnique,trainingTechniqueLevel,trainingTechniqueWins,trainingWins,type Save} from './biology'

type Props={compact?:boolean;s:Save;index:number;t:(ja:string,en:string)=>string}

export function growthGoal(s:Save,index:number){
 if(!Number.isSafeInteger(index)||index<0||index>=s.roster.length)return
 const p=s.roster[index]
 if(p.id==='crab')return {kind:'shore' as const}
 const rule=evolutionRequirements(p.id)
 if(!rule)return
 const xp=(rule.level-1)*10,bond=rule.bond,wins=rule.wins,completedWins=trainingWins(p)
 return {
  kind:'growth' as const,ready:canEvolve(p),slot:s.squad.indexOf(index),
  currentLevel:level(p),targetLevel:rule.level,xp,bond,wins,completedWins,
  xpLeft:Math.max(0,xp-p.xp),bondLeft:Math.max(0,bond-p.bond),winsLeft:Math.max(0,wins-completedWins)
 }
}

export function TechniqueGoal({s,index,t}:Props){
 const p=s.roster[index]
 if(!p||isCrab(p.id)||isChalk(p.id))return null
 const cards=catalog(p)
 const milestones=[{slot:4,lvl:2,wins:0,ready:level(p)>=2},{slot:trainingTechnique,lvl:trainingTechniqueLevel,wins:trainingTechniqueWins,ready:knowsTrainingTechnique(p)}]
 return <section className="gm-sheet-note" aria-label={t('育成で覚える技','Techniques learned by training')}>
  <strong>{t('育成で覚える技','Techniques learned by training')}</strong>
  {milestones.map(m=><div key={m.slot} data-training-technique={m.ready?'learned':'next'}>
   {cards[m.slot].name}{' · Lv.'+m.lvl}{m.wins>0&&' · '+t('バトル'+m.wins+'勝',m.wins+' battle wins')}{m.ready?' ✓':''}
  </div>)}
 </section>
}

export default function EvolutionGoal({s,index,t,compact=false}:Props){
 const g=growthGoal(s,index)
 if(!g)return null
 if(g.kind==='shore')return <p data-evolution-goal="shore">
  {compact?t('潮石で分岐進化 · 干潟へ','Branch evolution · Tide stone on the flats'):t('潮石で分岐進化。レベルや絆ではなく、干潟で進む道を選ぼう。','Choose a tide stone path on the flats. Level and bond are not required.')}
 </p>
 if(compact)return <p data-evolution-goal={g.ready?'ready':'raising'}>
  <strong>{g.ready?t('進化できるよ！','Ready to evolve!'):t('進化まで','To evolve')}</strong>
  {' · '+(g.xpLeft?t('あと '+g.xpLeft+' XP',g.xpLeft+' XP left'):'XP ✓')+' · '+t('絆 ','Bond ')+(g.bondLeft?t('あと ♥'+g.bondLeft,g.bondLeft+' left'):'✓')+(g.wins?' · '+t('バトル '+Math.min(g.completedWins,g.wins)+' / '+g.wins+'勝','Wins '+Math.min(g.completedWins,g.wins)+' / '+g.wins):'')}
 </p>
 const p=s.roster[index]
 const lead=g.slot===0?'':g.slot>0?t('「先頭にする」を選ぼう。','Choose Lead. '):
  s.squad.length===6?t('６番目と交代して先頭へ。','Replace #6 and lead. '):t('パーティーに加えて先頭へ。','Join the team as leader. ')
 return <section className="gm-sheet-note" data-evolution-goal={g.ready?'ready':'raising'} aria-label={t('進化の目標','Evolution goal')}>
  <strong>{g.ready?t('進化できるよ！ 仲間の画面で「進化」を選ぼう。','Ready! Choose Evolve on the partner screen.'):t('進化まで','Evolution goal')}</strong>
  <div>{'Lv.'+g.currentLevel+' · '+t('目標 ','Goal ')+'Lv.'+g.targetLevel+' · XP '+Math.min(g.xp,p.xp)+' / '+g.xp+' · '+(g.xpLeft?t('あと '+g.xpLeft+' XP',g.xpLeft+' XP left'):'✓ '+t('達成','Done'))}</div>
  <progress style={{width:'100%'}} aria-label="XP" value={Math.min(g.xp,p.xp)} max={g.xp}/>
  {g.xpLeft>0&&<p>{lead+t('野生戦で勝つか捕まえると、最後に戦った仲間に＋10 XP。戦闘後の3問に全問正解すると、その経験値が1.2倍になるよ。','The active partner earns 10 XP for a regular wild win or capture. Get all three post-battle questions right for ×1.2 XP.')}</p>}
  {g.wins>0&&<>
   <div>{t('バトルで勝利','Battle wins')} {Math.min(g.completedWins,g.wins)} / {g.wins}</div>
   <progress style={{width:'100%'}} aria-label={t('バトルで勝利','Battle wins')} value={Math.min(g.completedWins,g.wins)} max={g.wins}/>
   {g.winsLeft>0&&<p>{t('最後まで戦って勝った仲間に１勝。捕獲やクイズでは勝利数は増えないよ。','A win counts for the partner that finishes the fight. Captures and quizzes do not count as wins.')}</p>}
  </>}
  <div>{t('絆','Bond')+' ♥ '+Math.min(g.bond,p.bond)+' / '+g.bond+' · '+(g.bondLeft?t('あと ♥'+g.bondLeft,g.bondLeft+' left'):'✓ '+t('達成','Done'))}</div>
  <progress style={{width:'100%'}} aria-label={t('絆','Bond')} value={Math.min(g.bond,p.bond)} max={g.bond}/>
  {g.bondLeft>0&&<p>{t('仲間の画面で「なでる」と１回につき絆が１増えるよ。','Choose Pet on the partner screen for +1 bond each time.')}</p>}
 </section>
}
