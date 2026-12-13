import React,{useState} from 'react'
import * as bio from './biology'
import type {Save} from './biology'
import Stage from './MonstersStage3D'
import ChalkEvolution from './ChalkEvolution'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;t:Tr;english:boolean;low:boolean;leave:()=>void;confirm:()=>void;duel?:()=>void}
type Demo=NonNullable<ReturnType<typeof bio.chalkDemo>>

// The trial has no persistence callback. Even a close during a counter
// discards only the isolated pair; the adventure save is never touched.
function Castle({demo,t,low,english,close}:{demo:Demo;t:Tr;low:boolean;english:boolean;close:()=>void}){
 const [b,show]=useState(demo.b)
 const local=demo.local,a=bio.ally(b),p=local.roster[local.squad[0]]
 const step=b.turn>1?2:b.played
 const foe=bio.enemyPreview(local,b)
 function next(index?:number){
  const copy=structuredClone(b)
  if(index===undefined)bio.endTurn(local,copy)
  else bio.playCard(local,copy,index)
  show(copy)
 }
 const loss=a.max-a.hp,returned=b.actualDeltas?.retaliation??0
 return <section className="gm-chalk-panes" data-castle={step}>
  <div>
   <div className="gm-view">
    <Stage monsterId="wing" name={bio.name('wing')} allyId={p.id} allyName={bio.name(p.id)} mode="battle"
     lowPower={low} english={english} classroom action={b.action} actionKey={b.serial}
     cardName={b.cardName} cardEffect={b.cardEffect} actualDeltas={b.actualDeltas}/>
   </div>
   <div className="gm-chalk-labels"><span>{bio.name('golem')}<br/>{'HP '+a.hp+'/'+a.max}</span><span>{bio.name('wing')}<br/>{'HP '+b.foe.hp+'/'+b.foe.max}</span></div>
  </div>
  <div className="gm-chalk-body" aria-live="polite">
   <strong>{t('試し打ち · 記録や報酬なし','Practice · No progress or rewards')}</strong>
   {step===0?<><p>{t('森の奇襲が来る！ 技を１枚選び、守りと反撃のちがいを見よう。','An ambush! Try one move, then compare guard and counter.')}</p>
    <div className="gm-chalk-cards">{a.hand.map((n,i)=>{
     const m=a.cards[n],hit=bio.preview(local,b,i)
     return <button className={n===5?'gm-cta':''} key={n} aria-label={m.name} onClick={()=>next(i)}>
      <b>{m.name+' ⚡'+bio.cost(m,b)}</b><small>{'HP−'+hit.loss+' ◆'+hit.block+' ↩'+(m.counter||0)}</small>
     </button>
    })}</div>
   </>:step===1?<><p>{b.cardName+t('を使った。',' played.')+' ◆'+a.guard+' ↩'+a.counter}</p>
    <div className="gm-chalk-readout">{t('予告 · ','Forecast · ')+bio.intent(b).name}<br/>{t('受けるダメージ ','Incoming ')+foe.loss+t('　反撃 ',' · Counter ')+foe.counter}</div>
    <button className="gm-cta" onClick={()=>next()}>{t('相手の手番へ','Let the opponent act')}</button>
   </>:<><div className="gm-chalk-readout">{t('受けたダメージ ','Damage taken ')+loss+t('　反撃 ',' · Counter ')+returned}</div>
    <p>{returned?t('城が攻撃を防ぎ、反撃！ 石灰の城は１戦で１回だけ。','The castle blocked the hit and struck back! Use it once per battle.'):t('白い線は少ない力で使えるけれど、反撃はないね。','White Line costs less, but it cannot counter.')}</p>
    <button className="gm-cta" onClick={()=>show(demo.b)}>{t('もう一度試す','Try again')}</button>
   </>}
   <button onClick={close}>{t('比較に戻る','Back to comparison')}</button>
  </div>
 </section>
}

export default function ChalkStory({s,t,low,english,leave,confirm,duel}:Props){
 const [demo,trial]=useState<Demo>()
 const [reel,replay]=useState(0),[skip,finish]=useState(false)
 const [done,ready]=useState(false),[loading,load]=useState(true)
 const [reduced]=useState(()=>low||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
 const [first]=useState(!s.caught.includes('golem'))
 const member=s.roster[bio.chalkIndex(s)]
 if(!member)return null
 const evolved=member.id==='golem'
 const old={...member,id:'chalk' as const},now={...member,id:'golem' as const}
 const before=bio.life(old),after=bio.life(now),card=bio.catalog(now)[5]
 const immediate=reduced||skip
 const complete=done||immediate
 if(demo)return <Castle demo={demo} t={t} english={english} low={low} close={()=>{finish(true);trial(undefined)}}/>
 return <section className="gm-chalk-panes" data-chalk-phase={!evolved?'ask':complete?'compare':'playing'}>
  <div>
   <div className="gm-view">
    {evolved?<ChalkEvolution reel={reel} onLoading={load} lowPower={low} skip={immediate} onReady={()=>ready(true)}/>:
     <Stage english={english} lowPower={low} name={bio.name('chalk')} monsterId="chalk" mode="partner" classroom/>}
   </div>
   <div className="gm-chalk-labels"><span>{bio.name('chalk')}<br/>{t('光 · HP ','Light · HP ')+before}</span>
    <span>{bio.name('golem')}<br/>{t('岩 · HP ','Rock · HP ')+after}</span></div>
  </div>
  <div className="gm-chalk-body" aria-live="polite">
   <h2>{!evolved?t('黒板の粉が光っている','The chalk dust glows'):!first||reel?t('進化の記録','Evolution record'):complete?t('進化成功！','Evolved!'):t('白い粉が集まっていく…','The dust gathers…')}</h2>
   <p>{'Lv.'+bio.level(member)+' · ♥'+member.bond+t(' · 技と絆を引き継ぐ',' · Skills and bond carry over')}</p>
   <div className="gm-chalk-readout">{t('切り札 · 石灰の城','Ace · Chalk Castle')+' ⚡'+card.cost}<br/>{t('防御','Guard ')+((card.block??0)+Number(member.nature===1))+t('・反撃',' · Counter ')+card.counter+t('。１戦に１回。','. Once per battle.')}</div>
   {!evolved?<><button className="gm-cta" disabled={!bio.canEvolve(member)} onClick={confirm}>{t('進化させる','Evolve')}</button>
    <button onClick={leave}>{t('今はやめる','Not now')}</button></>:
   <>
    {!complete?<button onClick={()=>finish(true)}>{t('スキップ','Skip')}</button>:
      <button className="gm-cta" onClick={()=>trial(bio.chalkDemo(s))}>{t('石灰の城を試す','Try Chalk Castle')}</button>}
    <div className="gm-actions">
     {complete&&!reduced&&<button disabled={loading} onClick={()=>{ready(false);finish(false);replay(n=>n+1)}}>{loading?t('3Dを準備中…','Preparing 3D…'):t('再生','Replay')}</button>}
     {duel&&<button onClick={duel}>{t('絵を守る','Guard the drawing')}</button>}
    </div>
   </>}
  </div>
 </section>
}
