import React,{useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import {oldPhoto,cellarOpen,lightSchool,holdSchool,type Save} from './biology'
import Stage from './MonstersStage3D'
import {companionArt} from './studioCanvas'
type Tr=(ja:string,en:string)=>string
interface Props{
 s:Save;t:Tr;low:boolean;english:boolean;update:(fn:(d:Save)=>void)=>void
 chalk:()=>void;fight:()=>void;partner:(index:number)=>void;guide:()=>void
}
function Windows({s,t,update}:Pick<Props,'s'|'t'|'update'>){
 const [lamps,toggle]=useState<boolean[]>([false,false,false,false,false])
 const [feedback,set]=useState('')
 const night=s.cellar===1
 const submit=()=>{
  // A repeated daytime submit must not write the nighttime entry.
  update(d=>{if(d.cellar===s.cellar&&!lightSchool(d,lamps))set(night?
    t('左と右が入れかわるよ。昼の１番が夜の５番になるね。','Left and right switch. Day 1 becomes night 5.'):
    t('昼の左はしから、光る窓と暗い窓を見比べよう。','Start at the left. Match both lit and dark windows.'))})
 }
 return <div className="gm-cellar">
 <img src={assetUrl('sprites/gakuro-monsters/cellar.webp')} alt={t('開校当時の校舎とチョークの精','Chalk spirit and the old school')}/>
 <div>
 <h2>{night?t('２ / ２　夜の写し絵','2 / 2 · Night reflection'):t('１ / ２　昼の写真','1 / 2 · Day photo')}</h2>
 <p>{night?t('精が透明な写真を裏返した！ 左右が入れかわった窓を再現しよう。','Chalk turned the clear photo over! Mirror the lights from left to right.'):
  t('地下から、大きなねいきが聞こえる。下の昼の記録を見て、模型の同じ窓を光らせよう。','Breathing below the school! Match the windows in Chalk’s log.')}</p>
 <div className="gm-cellar-trace" role="img" aria-label={t('昼の記録。左から明、暗、明、明、暗','Day: lit, dark, lit, lit, dark')}>
  {oldPhoto.map((lit,i)=><span key={i}>{lit?'☀':'―'} {lit?t('明','On'):t('暗','Off')}</span>)}
 </div>
 <div className="gm-cellar-lamps">
  {lamps.map((lit,i)=><button key={i} aria-pressed={lit} aria-label={t('窓 ','Window ')+(i+1)}
   onClick={()=>{set('');toggle(list=>list.map((v,j)=>i===j?!v:v))}}>{i+1}<br/>{lit?t('☀ 明','☀ On'):t('― 暗','― Off')}</button>)}
 </div>
 <p role="status">{feedback||t('窓を押すと光がついたり消えたりするよ。','Tap a window to switch it on or off.')}</p>
 <button className="gm-cta" onClick={submit}>{t('窓を照らす','Check windows')}</button>
 </div></div>
}
export default function Cellar({s,t,low,english,update,chalk,fight,partner,guide}:Props){
 if(!cellarOpen(s))return <><p>{t('「夜の黒板」でチョークの精を仲間にしよう。','Befriend the Chalk spirit in Night classroom first.')}</p><button onClick={chalk}>{t('夜の黒板へ','Night classroom')}</button></>
 if(!s.cellar||s.cellar===1)return <Windows key={s.cellar||0} s={s} t={t} update={update}/>
 const index=s.roster.findIndex(p=>p.id==='schoolwyrm')
 const joined=index>=0
 return <div className="gm-pair">
 <div className="gm-view"><Stage monsterId="schoolwyrm" name={t('校舎の古龍','Ancient Schoolhouse Dragon')} english={english} cellar mode={joined?'capture':'partner'} lowPower={low}/></div>
 <div className="gm-copy">
 <h2>{t('校舎の古龍','Ancient Schoolhouse Dragon')}</h2>
 <p>{s.cellar===2?t('開校以来、地下に眠っていたドラゴンだ！ 目覚めの合図は「校舎の強振」。予告が出たターンに防御を４以上にすると、威力が19から６に下がるよ。','It has slept here since opening day. When Quake is announced, reach 4 guard to cut its power from 19 to 6.'):
  joined?t('赤い屋根は背びれ、五つの窓は光るうろこ。ねいきの主は今日から生物部の仲間だ！','The red roof is a fin; the windows are glowing scales. A new friend has joined the club!'):
  t('ねいきが静かになった。開校のころから校舎を見守っていたんだね。','The breathing is soft again. It has watched over the school from the very start.')}</p>
 {joined?<><p>{s.squad.includes(index)?t('パーティーで活動中','On the team'):t('保護センターにいるよ','In the reserve')}</p>
 <div className="gm-actions"><button onClick={()=>partner(index)}>{t('古龍のようす','Meet the dragon')}</button><button onClick={guide}>{t('生物図鑑','Field guide')}</button></div></>:
 s.cellar===2?<button className="gm-cta" onClick={fight}>{t('古龍の試練','Dragon trial')}</button>:
 <button className="gm-cta" onClick={()=>update(holdSchool)}>{t('古龍を仲間に','Befriend the dragon')}</button>}
 <details><summary>{t('本編の原画と比較','Compare with the original')}</summary>
 <img width="240" style={{maxWidth:'100%'}} src={companionArt('schoolwyrm')} alt={t('小学生編の校舎の古龍','Original school dragon')}/></details>
 </div></div>
}