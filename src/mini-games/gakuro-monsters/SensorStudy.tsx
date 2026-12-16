import React,{useState} from 'react'
import * as bio from './biology'
import type {Save,SensorId} from './biology'
import Stage from './MonstersStage3D'
import './raimeiDesk.css'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;t:Tr;low:boolean;english:boolean;save:(edit:(d:Save)=>boolean)=>boolean;fight:(id:SensorId)=>void}
const patterns=[0,1,2,3] as const

// One observation tests both specimens. Switches select inputs only; the
// neutral pose is different from a recorded control with both inputs off.
export default function SensorStudy({s,t,low,english,save,fight}:Props){
 const [index,setIndex]=useState(0)
 const [focus,inspect]=useState<SensorId>('twinfin')
 const [failed,fail]=useState(false)
 if(!bio.atSensors(s)||!bio.sensorKnown(s))return null
 const mask=s.senses??0
 const recorded=(i:number)=>!!(mask&(1<<i))
 const count=patterns.filter(recorded).length
 const on=(lit:boolean)=>lit?t('入','On'):t('切','Off')
 const reaction=(k:SensorId,i:number)=>{
  if(!recorded(i))return '？'
  if(k==='twinfin')return bio.reacts('both',i)?t('羽を重ねる','Wings meet'):t('開いたまま','Stay apart')
  return bio.reacts('one',i)?(i===1?t('左が開く','Left opens'):t('右が開く','Right opens')):t('閉じたまま','Stay shut')
 }
 function toggle(bit:1|2){
  fail(false);setIndex(i=>i^bit)
 }
 return <section className="gm-senses">
  <div className="gm-sense-pair">
   {bio.sensorPair.map(id=><article key={id}>
    {low?<h2>{bio.name(id)}</h2>:<button data-inspect={id} aria-pressed={focus===id} onClick={()=>inspect(id)}>
     {bio.name(id)} · 3D
    </button>}
    <div className="gm-view" data-pose={recorded(index)?index:'idle'}>
     <Stage key={String(low||focus!==id)} monsterId={id} name={bio.name(id)} mode="partner" motionFrame={recorded(index)?index:undefined} city lowPower={low||focus!==id} english={english}/>
    </div>
    <strong>{reaction(id,index)}</strong>
    <button data-sensor-fight={id} aria-label={bio.name(id)+' · '+t('戦う・網OK','Battle · net OK')} onClick={()=>fight(id)}>{t('戦う・網OK','Battle · net OK')}</button>
   </article>)}
  </div>
  <div className="gm-sense-controls">
   <p>{t('光と振動を切り替えて、羽と角の変化を比べよう。両方「切」も試してね。','Compare wings and horns with light and vibration. Try both off, too.')}</p>
   <div className="gm-sense-switches">
    <button data-light="" aria-pressed={!!(index&1)} onClick={()=>toggle(1)}>{t('光','Light')} · {on(!!(index&1))}</button>
    <button data-vibration="" aria-pressed={!!(index&2)} onClick={()=>toggle(2)}>{t('振動','Buzz')} · {on(!!(index&2))}</button>
    <button className="gm-cta" data-sample={index} disabled={recorded(index)} onClick={()=>fail(!save(d=>bio.noteSensors(d,index)))}>
     {recorded(index)?t('記録済み','Noted'):failed?t('再試行','Retry'):t('観察する','Observe')}
    </button>
   </div>
   <div role="status" data-error={failed} aria-live="polite">
    {failed?t('保存できません。前の記録はそのままです。','Save failed. Prior observations kept.'):
     recorded(index)?bio.name('twinfin')+' · '+reaction('twinfin',index)+' / '+bio.name('pendhorn')+' · '+reaction('pendhorn',index):
     t('まだ試していない組み合わせ','Untried combination')}
   </div>
   <table>
    <caption>{t('架空の感覚器 · 観察記録','Fictional senses · log')} {count}/4</caption>
    <thead><tr><th>{t('光','Light')}</th><th>{t('振動','Buzz')}</th>{bio.sensorPair.map(id=><th key={id}>{bio.name(id)}</th>)}</tr></thead>
    <tbody>{patterns.map(i=><tr key={i} aria-current={index===i?'true':undefined}>
     <td>{on(!!(i&1))}</td><td>{on(!!(i&2))}</td>
     {bio.sensorPair.map(id=><td key={id}>{reaction(id,i)}</td>)}
    </tr>)}</tbody>
   </table>
   {mask===15&&<p className="gm-sense-summary">{t('✓ 羽は両方、角は片方だけで反応！ 戦闘では充電が光、防御か振動印が振動だよ。','✓ Wings need both, horns just one. In battle, charge is light and guard or a pulse mark is vibration.')}</p>}
  </div>
 </section>
}
