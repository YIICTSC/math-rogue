import React,{useEffect,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Battle,Save} from './biology'
import Stage from './MonstersStage3D'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;t:Tr}

function Mirror({t,solve}:{t:Tr;solve:(rows:number[])=>void}){
 const [rows,put]=useState([0,0,0]),[hint,say]=useState('')
 function mark(i:number,n:number){
  put(old=>old.map((d,j)=>i===j?n===d?0:n:d));say('')
 }
 function compare(){
  const i=bio.chalkMarks.findIndex((n,j)=>rows[j]!==n)
  if(i===-1){solve(rows);return}
  say(t((i+1)+'行目。線から左の白い点まで、何マスかな？','Row '+(i+1)+': count from the mirror to the white dot.'))
 }
 return <div className="gm-mirror">
  <h2>{t('消えかけのちょうの羽','The fading butterfly')}</h2>
  <p>{t('左の白い点をお手本に、線から同じだけ離れた右のマスに印をつけよう。','Reflect each white dot across the middle line. Select one square per row on the right.')}</p>
  <div className="gm-slate" role="group" aria-label={t('まんなかの線が鏡','The middle line is a mirror')}>
   {bio.chalkMarks.map((n,i)=><div className="gm-row" key={i}>
    <span role="img" aria-label={t((i+1)+'行目、線から左に'+n+'マス','Row '+(i+1)+', '+n+' left of center')}><i>{n===2?'●':''}</i><i>{n===1?'●':''}</i></span>
    {[1,2].map(d=><button key={d} data-chalk={(i+1)+'-'+d} aria-pressed={rows[i]===d}
     aria-label={t((i+1)+'行目、線から右に'+d+'マス','Row '+(i+1)+', '+d+' right of center')}
     onClick={()=>mark(i,d)}>{rows[i]===d?'✦':d}</button>)}
   </div>)}
  </div>
  <p role="status">{hint||t('右の数字は、線から数えたマスの数。','The numbers count squares from the line.')}</p>
  <button className="gm-cta" onClick={compare}>{t('鏡合わせを確かめる','Check the reflection')}</button>
 </div>
}
export default function Classroom({s,t,update,duel,low,english,guide,deck}:Props&{
 update:(fn:(d:Save)=>void)=>void;duel:()=>void;low:boolean;english:boolean;guide:()=>void;deck:()=>void
}){
 const [cue,show]=useState<'idle'|'capture'|'evolve'>('idle')
 useEffect(()=>{
  if(cue==='idle')return
  const timer=setTimeout(()=>show('idle'),2800)
  return ()=>clearTimeout(timer)
 },[cue])
 if(!s.classroom)return <section className="gm-night">
  <div className="gm-night-art">
   <img src={assetUrl('sprites/gakuro-monsters/classroom.webp')} alt={t('月明かりの教室。白い点が黒板まで続いている。','Moonlight and a trail of chalk lead to the board.')}/>
   <p>{t('月の出るころ　コツ、コツ、コツ。','As the moon rises, tap, tap, tap.')}<br/>
    {t('片羽消えた　ちょうちょがひとり。','A butterfly has lost a wing.')}<br/>
    {t('線を鏡に　もう一度、空へ。','Mirror the dots and let it fly.')}</p>
  </div>
  <Mirror t={t} solve={rows=>update(d=>{bio.traceChalk(d,rows)})}/>
 </section>
 const idx=bio.chalkIndex(s),p=s.roster[idx],id=p?.id??'chalk',first=s.squad[0]===idx
 const full=s.squad.length===6&&!s.squad.includes(idx),cleared=s.classroom===4
 return <section className="gm-night">
  <div className="gm-night-art">
   <div className="gm-view"><Stage english={english} lowPower={low} classroom
    mode={cue==='capture'?'capture':cue==='evolve'?'evolution':p?'partner':'dex'} action={cue}
    monsterId={id} name={bio.name(id)}/></div>
   <h2>{bio.name(id)} · {bio.species[id][1]}</h2>
   {p&&<p>Lv.{bio.level(p)} · ♥ {p.bond} · {first?t('先頭','Lead'):s.squad.includes(idx)?t('仲間','Party'):t('保護センター','Reserve')}</p>}
  </div>
  <div className="gm-mirror">
   <p role="status">{cue==='capture'?t('捕獲成功！ 新しい仲間が加わった。','Caught! You made a friend.'):
    cue==='evolve'?t('進化成功！ 白い粉が集まって、石灰の城を覚えた。','Evolved! Chalk dust gathers into a fortress.'):
    cleared?t('朝。羽を広げたちょうの下に、「ありがとう」の白い文字。','Morning. Under two wings, a chalk message: “Thank you.”'):
    !p?t('羽がそろうと、小さな精が姿を見せた。安心している今なら、網に入ってくれるよ。','The wings match! A spirit appears, ready to join you.'):
    id==='golem'?t('仕上げはアヤバネと腕くらべ。粉の壁で守って、風をはね返そう。','Face Wing. Counter its gusts with the chalk wall.'):
    bio.canEvolve(p)?t('仲間とのきずなに応えて、黒板の粉が光っている。','The chalk dust glows in response to your bond.'):
    t('糸が黒板にかかりそう。イトマユと練習して、絵を守る力をつけよう。','Practice with Silk to keep its threads away from the drawing.')}</p>
   {!p?<button className="gm-cta" onClick={()=>{update(d=>{bio.netChalk(d)});show('capture')}}>{t('そっと捕獲網をかける','Gently lower the net')}</button>:<>
    {!first&&!cleared&&<button className="gm-cta" onClick={()=>update(d=>{bio.chalkLead(d)})}>{full?t('６番目と交代して先頭へ','Replace #6 and lead'):t('先頭にする','Make leader')}</button>}
    {bio.canEvolve(p)&&<button className="gm-cta" onClick={()=>{update(d=>bio.evolve(d.roster[idx],d));show('evolve')}}>{t('進化させる','Evolve')}</button>}
    {bio.canPractice(s)&&first&&<><p>{bio.name(id)+t('の技を１枚以上使って勝とう。',' must play at least one card. Win to finish.')}</p>
     <button className="gm-cta" onClick={duel}>{t('絵を守る','Guard the drawing')}</button></>}
    <div className="gm-actions"><button onClick={guide}>{t('図鑑で見る','Field guide')}</button><button onClick={deck}>{t('デッキ編集','Edit deck')}</button></div>
   </>}
  </div>
 </section>
}
export function ClassResult({b,t,back,field}:{b:Battle;t:Tr;back:()=>void;field:()=>void}){
 if(!b.lesson)return null
 return <section className="gm-review">
  <h2>{b.outcome!=='victory'?t('ひと休みして、もう一度','Rest and retry'):!b.lesson.played?t('次はこの子の技を使おう','Try a move from your new friend'):
   b.lesson.species==='chalk'?t('絵を守った！ 経験値＋20 · ♥＋2','Safe! XP +20 · ♥ +2'):t('夜の黒板 · 調査完了！ 研究資金＋30','Case closed! Coins +30')}</h2>
  <p>{b.lesson.played&&b.outcome==='victory'?t('黒板のちょうが、羽をぱたぱたさせた。','The chalk butterfly flaps its wings.'):
  t('粉の壁で守りを固めて、白い線につなげよう。','Guard with the chalk wall, then strike using that guard.')}</p>
  <button className="gm-cta" onClick={back}>{t('夜の黒板へ','Back to the blackboard')}</button>
  <button onClick={field}>{t('フィールドへ','Back to field')}</button>
 </section>
}
