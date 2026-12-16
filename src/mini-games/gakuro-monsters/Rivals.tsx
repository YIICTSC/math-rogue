import React,{useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Battle,Rival,Save} from './biology'
import RivalStage from './RivalStage'

type Tr=(ja:string,en:string)=>string
const names=(t:Tr)=>({
 mio:[t('朝葉 澪','Mio Asaba'),t('若葉学園 · 朝露の研究','Wakaba · Morning dew'),t('幼なじみのきみと、全国に行けたらな。','Imagine two childhood friends reaching nationals!')],
 saku:[t('岩戸 朔','Saku Iwato'),t('岩峰工科学園 · 足跡の研究','Iwamine · Animal tracks'),t('ぼくの網は保護のため。道をふさがないのがコツさ。','This net is for rescue. Never block an animal trail.')],
 ritsu:[t('星崎 律','Ritsu Hoshizaki'),t('星詠み魔法学園 · 幻影の研究','Hoshiyomi · Mirage tactics'),t('札の強さより、順番に注目してごらん。','Try changing the order of your moves.')]
})
const position={mio:'left',saku:'center',ritsu:'right'}
function Portrait({id,mode,low}:{id:Rival;mode:'meet'|'vs'|'win'|'lose';low:boolean}){
 return <div className={'gm-portrait gm-'+id} aria-hidden="true"><RivalStage id={id} mode={mode} lowPower={low}/></div>
}
function Project({id,t,submit}:{id:Rival;t:Tr;submit:(path:number[])=>void}){
 const [path,set]=useState<number[]>([]),[note,say]=useState('')
 const dew=id==='mio',trail=id==='saku',full=path.length===(trail?4:2)
 const labels=dew?[t('葉Ａ ６時 · 露あり','Leaf A, 6 · dew'),t('葉Ｂ ６時 · 露なし','Leaf B, 6 · dry'),t('葉Ａ ６時 · 露なし','Leaf A, 6 · dry'),t('葉Ａ ８時 · 露あり','Leaf A, 8 · dew')]:
 trail?[t('← 左','← Left'),t('右 →','Right →'),t('↑ 上','↑ Up')]:
 [t('⚡2 大技 10','⚡2 Big hit 10'),t('⚡1 防御','⚡1 Guard'),t('⚡1 小技 3','⚡1 Jab 3')]
 const cells=[7]
 for(const n of path)cells.push(cells[cells.length-1]+[-1,1,-3][n])
 const here=cells[cells.length-1]
 function step(n:number){
  say('')
  if(full||(!trail&&path.includes(n)))return
  if(trail){
   const next=here+[-1,1,-3][n]
   if((n===0&&here%3===0)||(n===1&&here%3===2)||next<0){say(t('地図の外だよ。','Outside the trail.'));return}
   if([0,3,4,6].includes(next)){say(t('足跡と草むらをよけて、右側を通ろう。','Leave the tracks and grass alone. Try the right.'));return}
  }
  set([...path,n])
 }
 function check(){
  if(dew){if(!path.includes(0)||!path.includes(2)){say(t('葉と時刻は同じで、露だけ違う記録を探そう。','Match leaf and time. Only the dew changes.'));return}}
  else if(trail){if(here!==1){say(t('右の小道を通って、上の旗を目指そう。','Go up the path on the right to the flag.'));return}}
  else if(path[0]!==2||path[1]!==0){say(t('幻影は最初の攻撃だけ。小技で消してから大技だ。','A mirage blocks the first hit only. Jab first.'));return}
  submit(path)
 }
 const damage=path.reduce(([sum,veil],i)=>{
  if(i===1)return [sum,veil]
  return [sum+Math.max(0,(i===2?3:10)-veil),0]
 },[0,6])[0]
 return <section className="gm-project">
  <strong>{dew?t('２日分の写真を比べよう','Compare two mornings'):trail?t('足あとを守る道','Protect the tracks'):t('幻影を見破れ','Read the mirage')}</strong>
  <p>{dew?t('澪「同じ葉を同じ時刻に撮ったよ。露のある日とない日の２枚を選んでね。」','Mio: Find two pictures of the same leaf at the same hour, with and without dew.'):
   trail?t('朔「草と足跡はそっとしておいて。４歩で旗までの道を教えて！」','Saku: Avoid grass and tracks. Guide me to the flag in four steps.'):
   t('律「幻影は初撃を６まで防ぐ。⚡３で２枚使って、10ダメージ出せる？」','Ritsu: Mirage blocks up to 6 on the first attack. Deal 10 with two cards for ⚡3.')}</p>
  {trail&&<div className="gm-tracks" role="img" aria-label={t('下の中央から上の中央へ。左列と中央は通れず、右列は小道。現在地は'+(Math.floor(here/3)+1)+'行'+(here%3+1)+'列。','Bottom center to top center. Avoid the left and middle. You are on row '+(Math.floor(here/3)+1)+', column '+(here%3+1))}>
   {['♧','⚑','·','♧','🐾','·','♧','S','·'].map((k,i)=><i key={i}>{i===here?'◉':cells.includes(i)?'●':k}</i>)}
  </div>}
  <div className={'gm-vote'+(dew?' gm-days':'')}>{labels.map((label,n)=><button key={n} data-choice={n} disabled={full||!trail&&path.includes(n)} onClick={()=>step(n)}>{!trail&&path.includes(n)?(path.indexOf(n)+1)+' ✓ ':''}{label}</button>)}</div>
  <p role="status">{note||(trail?path.map(k=>labels[k][k===1?labels[k].length-1:0]).join(' '):dew?path.length+'/2':t('ダメージ ','Damage ')+damage+'/10')}</p>
  <div className="gm-actions"><button disabled={!path.length} onClick={()=>{set(path.slice(0,-1));say('')}}>{t('１手戻る','Undo')}</button>
   <button className="gm-cta" disabled={!full} onClick={check}>{t('ふたりで記録する','File together')}</button></div>
 </section>
}
function tip(id:Rival,t:Tr,foe:bio.Id){
 if(foe==='chime'||foe==='basalt')return t('反撃の予告が出たら、攻撃の前に守りを固めよう。','When you see Counter, guard before striking.')
 if(foe==='wisp')return t('精霊を呼んだら次の攻撃が強くなる。守りを残そう。','A spirit boosts the next attack. Save a guard.')

 return id==='mio'?t('攻撃の予告が出たら、守りの札も使ってね。','Play a guard card when you see an attack.'):
  id==='saku'?t('毒や弱体には、ひらめきか仲間の交代だ。','Against poison and weakness, cleanse or swap.'):
  t('小さな攻撃で幻影を消し、大技を残そう。','Clear the mirage with a jab. Save your finisher.')
}
export function RivalBook({s,id,choose,t,low,submit,start,edit}:{s:Save;id:Rival;choose:(k:Rival)=>void;t:Tr;low:boolean;submit:(path:number[])=>void;start:()=>void;edit:()=>void}){
 const phase=bio.rivalPhase(s,id),h=bio.rivalHistory(s,id),[name,school,greet]=names(t)[id]
 const [first,next]=bio.milestones[id],offer=['first','second','post'].includes(phase)
 const plan=bio.rivalPlan(s,id)
 const message=phase==='locked'||phase==='wait'?t('研究認定証をあと','Collect ')+((phase==='locked'?first:next)-bio.badgeCount(s))+t('枚集めたら、また会おう！',' more certificates.'):
  phase==='done'?t('全国で優勝したら、いつでも再戦しよう！','Win nationals and we can spar any time.'):
  h.last==='lost'?tip(id,t,plan.id):h.last==='left'?t('おかえり。作戦を見直してからでもいいよ。','Welcome back. You can revise your plan.'):
  phase==='post'?t('王者に挑戦！ 今回はこの子と行くよ。','A friendly match against the champion!'):
  phase==='second'?(id==='mio'?t('同じ条件で比べると、違いが見えたね。','Matched conditions made the difference clear.'):
   id==='saku'?t('足跡を消さずに観測できたよ。ありがとう！','Thanks! We observed them without disturbing the tracks.'):t('幻影の弱点、よく見抜いたね。','Good work breaking the mirage.')):greet
 return <div className="gm-club">
  <div className="gm-roll">{bio.rivals.map(k=><button key={k} data-rival={k} aria-pressed={id===k} onClick={()=>choose(k)}>
   <img src={assetUrl('sprites/gakuro-monsters/rivals.webp')} alt="" style={{objectPosition:position[k]}}/>{names(t)[k][0]}</button>)}</div>
  <div className="gm-meet">
   <div><Portrait id={id} mode={offer?'vs':'meet'} low={low}/><h2>{name}</h2><p>{school}</p>
    <small>{h.wins+t('勝 · ',' W · ')+h.losses+t('敗 · 退却 ',' L · Left ')+h.left}</small></div>
   {phase==='project'?<Project key={id} id={id} t={t} submit={submit}/>:<div className="gm-project">
    <p role="status">{message}</p>
    {offer&&<>
     <strong>{phase==='first'?t('初対戦','First match'):phase==='second'?t('共同研究完了 · 再戦','Research done · Rematch'):t('交流試合 · 報酬なし','Friendly · No reward')}</strong>
     <p>{bio.name(s.roster[s.squad[0]].id)} VS {bio.name(plan.id)} · HP {plan.hp}</p>
     <small>{t('相手の初手：','Opens with: ')+bio.catalog({id:plan.id,xp:0,bond:0,nature:0,pick:0})[plan.order[0]].name}</small>
     <button className="gm-cta" onClick={start}>{t('対戦を始める','Start match')}</button>
     <button onClick={edit}>{t('先頭のデッキ編集','Edit lead deck')}</button>
    </>}
   </div>}
  </div>
 </div>
}
export function RivalIntro({b,t}:{b:Battle;t:Tr}){
 if(!b.rival)return null
 const id=b.rival.key
 return <div className="gm-cup-intro" aria-hidden="true">
  <small>{names(t)[id][1]}</small><strong><img className="gm-face" src={assetUrl('sprites/gakuro-monsters/rivals.webp')} alt="" style={{objectPosition:position[id]}}/> VS {names(t)[id][0]}</strong>
 </div>
}
export function RivalResult({b,t,low,back,field}:{b:Battle;t:Tr;low:boolean;back:()=>void;field:()=>void}){
 if(!b.rival)return null
 const id=b.rival.key,won=b.outcome==='victory',stage=b.rival.phase
 return <div className="gm-review">
  <Portrait id={id} mode={won?'win':'lose'} low={low}/>
  <h2>{won?t('勝利！','Victory!'):t('次はどんな作戦にする？','Try a new plan')}</h2>
  <p>{names(t)[id][0]+' · '}{!won?tip(id,t,b.id):stage==='first'?t('認定証が','Let’s do research together at ')+bio.milestones[id][1]+t('枚あれば一緒に研究できるよ！',' certificates.'):
  stage==='second'?t('一緒に研究できてよかった！','Glad we worked together!'):t('また挑戦するね！','See you for another match!')}</p>
  {won&&stage!=='post'&&<strong>{t('研究資金＋','Coins +')+(stage==='first'?15:30)+' · ♥＋1'}</strong>}
  <button className="gm-cta" onClick={back}>{t('共同研究ノートへ','Back to partners')}</button>
  <button onClick={field}>{t('フィールドへ','Back to field')}</button>
 </div>
}

export function rivalComment(b:Battle,t:Tr){
 if(!b.rival||b.foe.hp*4>b.foe.max)return b.log
 switch(b.rival.key){
  case 'mio':return t('澪「まだ芽は出るよ！」','Mio: We can bloom again!')
  case 'saku':return t('朔「足もとを確かめよう！」','Saku: Check your footing!')
  case 'ritsu':return t('律「残りの札で勝負だ！」','Ritsu: My last cards count!')
 }
}

export const battleRivalName=(id:Rival,t:Tr)=>names(t)[id][0]
