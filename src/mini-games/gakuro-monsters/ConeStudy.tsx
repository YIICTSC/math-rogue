import React,{useState} from 'react'
import * as bio from './biology'
import Stage from './MonstersStage3D'
import './coneStudy.css'

type Props={
 s:bio.Save;t:(ja:string,en:string)=>string;low:boolean;english:boolean
 save:(edit:(d:bio.Save)=>boolean)=>boolean;fight:()=>void
}
type Climate='dry'|'wet'

function PineCone({open}:{open:boolean}){
 return <svg aria-hidden="true" viewBox="0 0 120 88" width="112" height="84">
  <rect width="120" height="88" rx="16" fill={open?'#fbe0a2':'#ade1ef'}/>
  {open?<circle cx="95" cy="18" r="10" fill="#ee9b19"/>:
   [14,38,68,93,108].map(x=><path key={x} d={'M'+x+' 9l-5 12'} stroke="#377d98" strokeWidth="3"/>)}
  <path d="M60 79V18" stroke="#553026" strokeWidth="6" strokeLinecap="round"/>
  {[0,1,2,3].map(i=><g key={i} transform={'translate(60 '+(32+13*i)+')'}>
   {[-1,1].map(sign=><path key={sign} transform={'scale('+sign+' 1) rotate('+(open?55:8)+')'}
    d="M0 0Q-4 -9 10 -25Q24 -6 0 0Z" fill={i%2?'#ce8442':'#e5ac66'} stroke="#693827" strokeWidth="2"/>)}
  </g>)}
  {open&&<path d="M17 61q7 4 1 10q-6 -5 -1 -10M95 52q7 4 1 10q-6 -5 -1 -10" fill="#5a3025"/>}
 </svg>
}

export default function ConeStudy({s,t,low,english,save,fight}:Props){
 const [opened,setOpened]=useState(false)
 const [picked,collect]=useState(false)
 const [samples,mark]=useState<Climate[]>([])
 const [message,say]=useState('')
 const found=s.seen.includes('conelet')
 function answer(weather:Climate){
  if(weather==='wet'){say(t('湿ったかさは閉じているよ。種が出られるのは？','Wet scales close. When can seeds escape?'));return}
  if(!save(d=>bio.noteCone(d,samples,weather)))
   say(t('発見を保存できません。空き容量を確認してもう一度。','Could not save. Check storage and retry.'))
  else say('')
 }
 return <details className="gm-cone" onToggle={e=>setOpened(e.currentTarget.open)}>
  <summary>{t('松かさの飛行調査','Pine cone flight survey')}{found?' ✓':''}</summary>
  {opened&&<section>
   <p>{t('紅蓮の林で、落ちた松かさを見つけた。','A fallen pine cone in the Guren woods.')}</p>
   {!picked&&!found?<button type="button" onClick={()=>collect(true)}>{t('松かさを拾う','Pick it up')}</button>:<>
    <p>{t('早送り観察 · 同じ松かさを湿った場所と乾いた場所で比べよう。','Time lapse · Compare the same cone in damp and dry air.')}</p>
    <div className="gm-cone-pair">{(['wet','dry'] as const).map(k=>{
     const seen=found||samples.includes(k)
     return <button key={k} type="button" aria-pressed={seen} onClick={()=>{if(!seen)mark(prev=>prev.includes(k)?prev:[...prev,k])}}>
      {k==='wet'?t('湿った場所','Damp'):t('乾いた場所','Dry')}
      {seen?<><PineCone open={k==='dry'}/>{k==='wet'?t('閉じた','Closed'):t('開いた','Open')}</>:<span>{t('調べる','Inspect')}</span>}
     </button>
    })}</div>
    {found?<div className="gm-cone-discovery">
     <p>{t('自然の観察：松の仲間には、乾くとかさが開いて種を放つものがあるよ。','In nature, some pines release seeds when their cone scales open in dry air.')}</p>
     <div className="gm-cone-model"><Stage monsterId="conelet" name={bio.name('conelet')} volcano mode="partner" lowPower={low} english={english}/></div>
     <strong>{t('ゲームの生き物 · ハネボックリ','Game creature · Hanebokkuri')}</strong>
     <p>{t('乾くと自分も飛ぶ！ 種をためて「晴れ間の羽種」で攻撃と弱体。Lv3・絆２で進化できるよ。','It can fly too! Stock seeds, then scatter them to hit and weaken. Evolve at Lv 3 and bond 2.')}</p>
     <button type="button" data-cone-fight="" className="gm-cta" onClick={fight}>{t('戦う・捕獲網OK','Battle · net OK')}</button>
    </div>:samples.length===2?<div>
     <p>{t('かさの間から種が飛び出せるのはどっち？','When can seeds slip out between the scales?')}</p>
     <div className="gm-cone-pair">
      <button type="button" onClick={()=>answer('dry')}>{t('乾いた日','Dry day')}</button>
      <button type="button" onClick={()=>answer('wet')}>{t('湿った日','Damp day')}</button>
     </div>
     <p role="status">{message}</p>
    </div>:<p role="status">{samples.length} / 2</p>}
   </>}
  </section>}
 </details>
}
