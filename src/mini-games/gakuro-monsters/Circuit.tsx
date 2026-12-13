import React,{useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Save} from './biology'
type Tr=(ja:string,en:string)=>string

function Trace({ports,index,lit}:{ports:number;index:number;lit:boolean}){
 const ink=lit?'#ffdf58':'#a1edee'
 return <svg viewBox="0 0 72 72" width="100%" height="100%" aria-hidden="true">
 {['M36 36V0','M36 36H72','M36 36V72','M36 36H0'].map((d,i)=>ports&(1<<i)?
  <path key={i} d={d} stroke={ink} strokeWidth="8" strokeLinecap="round" fill="none"/>:null)}
 {index===4?<g>
   <rect x="20" y="17" width="32" height="39" rx="6" fill="#44cab6" stroke="#c4ffe7" strokeWidth="3"/>
   <rect x="28" y="11" width="16" height="6" rx="2" fill="#c4ffe7"/>
   <path d="M40 21L26 39H35L32 51L46 33H37Z" fill="#15384d"/>
 </g>:index===7?<g>
   <circle cx="36" cy="31" r="21" fill={lit?'#ffcb41':'#25374a'} stroke={lit?'#fff7b0':'#a6bdcc'} strokeWidth="4"/>
   <path d="M33 49L29 30L36 36L43 30L39 49M29 54H43M31 60H41" stroke="#fffcda" strokeLinecap="round" strokeWidth="3.5" fill="none"/>
 </g>:<circle cx="36" cy="36" r="7" fill="#243947" stroke={ink} strokeWidth="4"/>}
 </svg>
}
export default function Circuit({s,t,submit}:{s:Save;t:Tr;submit?:(turns:number[])=>void}){
 const [turns,set]=useState(bio.freshCircuit),[tested,show]=useState(false)
 const {path,status,ports}=bio.traceCircuit(s.circuit?[1,1,0,1,0,0,0,0,0]:turns)
 const ready=bio.cityNotes(s)
 const alert=t('電球を通らない近道だよ。向きを変えてみよう。','The loop bypasses the lamp. Change its path.')
 const gap=t('線がとぎれているよ。となりの線と向きを合わせよう。','Open path. Match neighboring wires.')
 const note=t('電池から電球を通って、電池にもどる道をつくろう。','Make a path from the battery through the lamp and back.')
 const done=t('点灯！ 電球を通って電池にもどる道ができたね。','It lights up! The loop goes through the lamp and back.')
 const hint=s.circuit?t('雷明科学学園生物部へ！ 電光の粒は０コスト。交代しても味方は１ターン１枚まで。使わない粒はターン終了で消えるよ。','Meet the Raimei club! Spark cards cost 0. Make one per turn across the team, and play it before the turn ends.'):ready?note:t('街でピカリスとコイラを観察しよう。','Observe both species in the city.')
 const directions=[t('上','up'),t('右','right'),t('下','down'),t('左','left')]
 return <section className={'gm-circuit'+(submit&&ready?' gm-powered':'')}>
  <div className="gm-survey gm-mine">
   <img src={assetUrl('sprites/gakuro-monsters/circuit.webp')} alt={t('光の輪の中に電池と電球。','A battery and a lamp on a ring of light.')}/>
   <div>
    <h2>{t('光の道をひとまわり','Complete a loop')}</h2>
    <p>{hint}</p>
    {submit&&ready&&!s.circuit&&<p>{t('線をタップして右回転。電池と電球は固定だよ。','Tap to rotate clockwise. The battery and lamp stay put.')}</p>}
    {!ready&&<p>{s.observed.includes('spark')?'✓ ':'○ '}{bio.name('spark')} · {s.observed.includes('coil')?'✓ ':'○ '}{bio.name('coil')}</p>}
    {(ready||s.circuit)&&<p>{t('雷の技：充電は３まで。放電で使い切り、１つにつき威力＋２。攻撃をつなぐと連鎖で最大＋４。','Electric: store 3 charges. Discharge spends all at +2 each. Chain attacks for up to +4.')}</p>}
   </div>
  </div>
  {submit&&ready&&<div className="gm-switches">
    <div className="gm-wires">{ports.map((mask,i)=><button key={i} data-tile={i} disabled={s.circuit||bio.terminal(i)}
      aria-label={(i===4?t('電池','Battery'):i===7?t('電球','Lamp'):t('配線','Wire')+' '+(i+1))+' · '+directions.filter((_,d)=>mask&(1<<d)).join(' ')}
      data-traced={(tested||s.circuit)&&path.includes(i)} onClick={()=>{set(bio.rotateWire(turns,i));show(false)}}>
     <Trace index={i} ports={mask} lit={(tested||s.circuit)&&path.includes(i)}/>
    </button>)}</div>
    <p role="status" data-connection={s.circuit||tested?status:'test'}>{s.circuit?done:tested?status==='short'?alert:gap:t('どこまでつながったかな？','How far does it go?')}</p>
    {!s.circuit&&<div className="gm-actions">
     <button onClick={()=>{set(bio.freshCircuit());show(false)}}>{t('やり直す','Reset')}</button>
     <button className="gm-cta" onClick={()=>{if(status==='lit')submit(turns);else show(true)}}>{t('通電テスト','Test circuit')}</button>
    </div>}
   </div>}
 </section>
}
