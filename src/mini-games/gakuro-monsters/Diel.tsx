import React,{useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Save,DielId,DielTime,DielSky} from './biology'
import DielStage from './DielStage'

type Tr=(ja:string,en:string)=>string
type Page={s:Save;t:Tr}
function labels(t:Tr){
 return {
  dawn:t('朝','Morning'),day:t('昼','Noon'),dusk:t('夕方','Evening'),night:t('夜','Night'),
  clear:t('晴れ','Clear'),rain:t('雨','Rain'),fog:t('霧','Fog'),
  school:t('若葉','Wakaba'),forest:t('森','Forest'),water:t('水鏡','Mikagami'),
 }
}
export function skyText(s:Save,t:Tr){
 const sky=labels(t)
 return sky[s.diel?.time||'day']+' · '+sky[s.diel?.sky||'clear']
}
function details(t:Tr){
 return {
  wing:{
   clue:t('朝日が羽を温めている。近づくとどうするかな？','The sun warms its wings. What if you move closer?'),
   alert:t('羽を閉じて、葉にかくれた。','It folded its wings and hid.'),
   actions:[t('一歩下がる','Step back'),t('走って追う','Chase it')],
   evidence:[t('横じま','Stripes'),t('目のような模様','Eye spots')],
   cue:t('左右の羽に、こちらを見つめる丸が並んでいる。','Round marks on both wings seem to stare back.'),
   question:t('羽に現れたのは？','What appeared?'),
   finding:t('晴れた朝、羽を広げると、目のような模様が現れた。','Eye spots appeared in the morning sun.'),
  },
  lantern:{
   clue:t('霧の中、光が木の間を動いている。','A light moves through the mist.'),
   alert:t('まぶしそう！ 灯りを羽の中にかくしたよ。','It tucked its glow behind its wings.'),
   actions:[t('光を当てる','Shine a light'),t('明かりを消す','Switch off the light')],
   evidence:[t('点いたり消えたり','Blinking'),t('ずっと光る','Steady glow')],
   cue:t('金の灯りが暗くなり、また明るくなった。','A golden light dims, then brightens again.'),
   question:t('灯りの変化は？','What did its light do?'),
   finding:t('夜霧の中、金色の光をくり返して道を知らせた。','It flashed a path through the night mist.'),
  },
  chime:{
   clue:t('雨の夕方、水面に小さな鈴が浮いている。','A bell floats on the evening rain.'),
   alert:t('人の足音に気づいて、水の中にかくれたよ。','Footsteps sent it under the surface.'),
   actions:[t('岸でじっと待つ','Wait on the bank'),t('水面を揺らす','Stir the water')],
   evidence:[t('輪が１つ','One ring'),t('輪が２つ','Two rings')],
   cue:t('小さな輪を、大きな輪が囲んでいる。','A large ring surrounds a smaller ring.'),
   question:t('鈴のまわりには？','Around the bell?'),
   finding:t('夕方の雨の中、鈴の音とともに水面に二重の輪が広がった。','Its chime sent a double ring through the evening rain.'),
  }
 }
}

export function DayPlan({s,t,save}:Page&{save:(time:DielTime,sky:DielSky)=>void}){
 const [time,hour]=useState<DielTime>(s.diel?.time||'day')
 const [sky,weather]=useState<DielSky>(s.diel?.sky||'clear')
 const l=labels(t)
 const here=bio.dielSpecies.find(id=>bio.dielOrders[id].region===s.region)
 const prospect=bio.dielVisitor({...s,diel:{time,sky,logs:[]}})
 return <div className="gm-diel-plan">
  <div className="gm-almanac">
   <img src={assetUrl('sprites/gakuro-monsters/diel.webp')} alt=""/>
   <div>{bio.dielSpecies.map(id=>{
    const rule=bio.dielOrders[id]
    return <p key={id} data-current={id===here||undefined}>
     <span>{(s.diel?.logs.includes(id)?'✓ ':'◇ ')+l[rule.region]+' · '+l[rule.time]+' / '+l[rule.sky]}</span>
     <b>{bio.name(id)}</b>
    </p>
   })}</div>
   <small>{t('行動記録 ','Notes ')+(s.diel?.logs.length??0)+'/3 · '+t('全部で「網を構える」成功率＋5（上限100%）','All three: aimed net +5 pts (max 100%)')}</small>
  </div>
  <div className="gm-diel-options">
   <p>{t('ゲームの中で休憩。時刻と空を選ぼう。','Rest in the game. Choose the time and sky.')}</p>
   <div>{bio.dielTimes.map(x=><button key={x} aria-label={l[x]} aria-pressed={time===x} onClick={()=>hour(x)}>{l[x]}</button>)}</div>
   <div>{bio.dielSkies.map(x=><button key={x} aria-label={l[x]} aria-pressed={sky===x} onClick={()=>weather(x)}>{l[x]}</button>)}</div>
   <p role="status">{here?l[bio.dielOrders[here].region]+' · '+(prospect?'✧ '+bio.name(prospect)+t('が来る！',' visits!'):t('特別な姿はお休み','No special visitor')):t('若葉・森・水鏡で調べよう','Visit Wakaba, forest or Mikagami.')}</p>
   <button className="gm-cta" onClick={()=>save(time,sky)}>{t('この空で出発','Set out')}</button>
  </div>
 </div>
}
export function DielEntry({id,s,t}:Page&{id:DielId}){
 const rule=bio.dielOrders[id],l=labels(t)
 return <aside className="gm-diel-entry">
  <strong>{t('生き物の一日 · ','Wildlife clock · ')+l[rule.region]+' / '+l[rule.time]+' / '+l[rule.sky]}</strong>
  <p>{s.diel?.logs.includes(id)?'✓ '+details(t)[id].finding:t('手帳で空を変え、✧の行動を調べよう。','Set the sky in your journal, then examine ✧.')}</p>
 </aside>
}
export function DielVisit({id,s,t,low,update,close,guide,echo}:Page&{echo:()=>void;id:DielId;low:boolean;update:(fn:(d:Save)=>void)=>void;close:()=>void;guide:()=>void}){
 const [step,set]=useState<0|1|2>(0)
 const [miss,wrong]=useState(false)
 const [report,show]=useState(false)
 const [choice,pick]=useState(-1)
 const q=details(t)[id],rule=bio.dielOrders[id]
 function answer(i:number){
  if(step===1){
   if(i!==rule.approach){wrong(true);return}
   wrong(false);pick(i);set(2);return
  }
  if(step===2){
   if(i!==rule.evidence){wrong(true);return}
   if(!s.diel?.logs.includes(id))update(d=>{bio.noteDiel(d,id,choice,i)})
   wrong(false);show(true)
  }
 }
 return <div className="gm-diel-study" data-watch-step={report?'done':step}>
  <div className="gm-view"><DielStage id={id} step={step} lowPower={low}/></div>
  <div className="gm-diel-options">
   {report?<><strong>{t('行動記録 ','Notes ')+(s.diel?.logs.length??0)+'/3'+(bio.dielBoost(s)?t(' · 網＋5',' · Net +5'):'')}</strong>
    <p role="status">{q.finding}</p>
    {id==='lantern'&&bio.echoOpen(s)&&<button onClick={echo}>{t('森の光を追う','Forest signals')}</button>}
    <button onClick={guide}>{t('図鑑で見る','Field guide')}</button>
    <button className="gm-cta" onClick={close}>{t('フィールドへ','Back to field')}</button></>:
    <><small>{t('特別観察 · 捕獲なし','Research only · No capture')}</small>
     <p aria-live="polite">{step===0?q.clue:step===1?q.alert:q.cue+' '+q.question}</p>
     {step===0?<button className="gm-cta" onClick={()=>set(1)}>{t('そっと近づく','Approach quietly')}</button>:
     <div>{(step===1?q.actions:q.evidence).map((label,i)=><button key={label} onClick={()=>answer(i)}>{label}</button>)}</div>}
     {miss&&<strong role="status">{step===1?t('静かに見守ってみよう。','Try watching quietly.'):t('動きのメモを読み返そう。','Read the observation again.')}</strong>}
    </>}
  </div>
 </div>
}
