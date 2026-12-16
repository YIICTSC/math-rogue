import React,{useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import Stage from './MonstersStage3D'
import * as bio from './biology'
import type {Habitat,Id,Save} from './biology'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;t:Tr;low:boolean;english:boolean;area:Habitat;choose:(k:Habitat)=>void;update:(fn:(s:Save)=>void)=>void;meet:(i:number)=>void;walk:(i:number)=>void}
export const markings=(id:Id,t:Tr)=>id==='silk'||id==='wing'?t('月しずく','Moondrop'):t('虹の波紋','Rainbow rings')
const labels=(k:Habitat,t:Tr)=>k==='forest'?t('森のたまご','Forest egg'):t('川のしずく','River drop')

export default function Sanctuary(props:Props){
 const {s,area,choose,t}=props
 return <div className="gm-haven">
  <div className="gm-signs">{(['forest','water'] as const).map(k=><button key={k} data-habitat={k}
   aria-pressed={k===area} onClick={()=>choose(k)}>{labels(k,t)}</button>)}</div>
  <Care key={area+'-'+s.nursery?.[area]?.step} {...props}/>
 </div>
}

function Care({s,area:k,update,t,low,english,meet,walk}:Props){
 const [dew,count]=useState(0),[song,write]=useState<number[]>([]),[error,warn]=useState(false)
 const n=s.nursery?.[k],forest=k==='forest'
 if(n?.step===3){
  const i=n.index,p=s.roster[i]
  return <section className="gm-body">
   <div className="gm-note">
    <div className="gm-view"><Stage mode="partner" action="walk" nursery={k} variant name={bio.name(p.id)} monsterId={p.id} english={english} lowPower={low}/></div>
    <h2>{bio.name(p.id)+' · '+markings(p.id,t)}</h2>
   </div>
   <div className="gm-note gm-paper">
    <p>{forest?t('葉のかげに守られ、三日月の卵から生まれた仲間。','A friend hatched from a moonlit egg in the shade.'):t('ふたつの波の合図にこたえ、しずくから姿を現した仲間。','The drop responded to the waves and took a new form.')}</p>
    <strong>{t('特別なのは色と模様。強さは同じだよ。','Rare markings do not boost stats.')}</strong>
    <p role="status">{s.squad.includes(i)?t('手持ちにいるよ。','In your party.'):t('保護センターにいるよ。控えのまま散歩もできるよ。','In the reserve. You can still walk together.')}</p>
    <button className="gm-cta" onClick={()=>walk(i)}>{t('いっしょに歩く','Walk together')}</button>
    <button onClick={()=>meet(i)}>{t('仲間の画面へ','View partner')}</button>
   </div>
  </section>
 }
 const phase=n?.step??0
 const words=[t('左','Left'),t('右','Right')]
 const ok=forest?dew===2:[0,1,1,0].every((side,i)=>song[i]===side)
 const tryHome=(where:'shade'|'sun'|'still'|'rush')=>{
  if(where==='shade'||where==='still')update(d=>{bio.prepareNest(d,k,where)})
  else warn(true)
 }
 return <section className="gm-body">
  <div className="gm-note">
   <img className="gm-ridge" src={assetUrl('sprites/gakuro-monsters/sanctuary.webp')} alt={t('大きな葉の下の卵と、静かな浅瀬のしずく。','An egg sheltered by a leaf and a drop in shallow still water.')}/>
   <h2>{phase+'/3 · '+[t('発見','Found'),t('すみか選び','Habitat'),t('お世話','Care')][phase]}</h2>
   <p>{!n?(forest?t('森で保護した三日月の卵。どんな場所が好きかな？','A forest egg with a crescent. Where will it feel safe?'):t('虹の輪が光るしずく。水の中で何かが動いているよ。','A rainbow drop. Something is moving inside.')):
    phase===1?(forest?t('直射日光で殻が乾く。大きな葉の下では、殻がしっとり。','The shell dries in direct sun and stays moist under a leaf.'):t('急流で散った輪が、静かな水面で丸くつながった！','Rings broken by the rapids join in calm water.')):
    forest?t('葉には露のくぼみが３つ。１つは空気の通り道に残そう。','Leave one of the three hollows empty for air.'):t('岩に伝わる波を、同じ順で水面に返そう。','Echo the waves in the same order.')}</p>
  </div>
  <div className="gm-note gm-paper">
   {!n?<><p>{t('見つけたものを観察して、安心できる環境を整えよう。待ち時間はないよ。','Observe first, then make a safe home. No timers.')}</p>
    <button className="gm-cta" onClick={()=>update(d=>{bio.inspectNest(d,k)})}>{t('観察する','Observe')}</button></>:
   phase===1?<><strong>{t('どちらで保護する？','Where should it go?')}</strong>
    <div className="gm-signs">
     <button onClick={()=>tryHome(forest?'shade':'rush')}>{forest?t('葉のかげ','Leaf shade'):t('速い流れ','Rapids')}</button>
     <button onClick={()=>tryHome(forest?'sun':'still')}>{forest?t('日なた','Full sun'):t('おだやかな池','Quiet pond')}</button>
    </div>
    <p role="status">{error?(forest?t('殻が乾かない場所を選ぼう。','Keep the shell moist.'):t('輪がこわれない場所を選ぼう。','Find unbroken rings.')):t('観察した変化がヒントだよ。','Use what you observed.')}</p></>:
   <>{forest?<><div className="gm-dew" aria-hidden="true">{[1,2,3].map(x=><i className={x<=dew?'full':''} key={x}/>)}</div>
     <strong role="status">{t('露 ','Drops ')+dew+'/3'}</strong>
     <div className="gm-signs"><button disabled={dew===0} onClick={()=>{count(dew-1);warn(false)}}>{t('露を引く','Remove')}</button>
     <button disabled={dew===3} onClick={()=>{count(dew+1);warn(false)}}>{t('露を足す','Add dew')}</button></div></>:
     <><strong>{t('見本 · 左 右 右 左','Echo · Left Right Right Left')}</strong>
     <div className="gm-wave" role="status">{[0,1,2,3].map(i=><span key={i}>{words[song[i]]??'·'}</span>)}</div>
     <div className="gm-signs">{words.map((w,i)=><button key={w} disabled={song.length>=4} onClick={()=>{write([...song,i]);warn(false)}}>{w}</button>)}
     <button disabled={!song.length} onClick={()=>{write(song.slice(0,-1));warn(false)}}>{t('１つ戻す','Undo')}</button></div></>}
    {error&&<p role="status">{forest?t('空いているくぼみは１つかな？','Is exactly one hollow empty?'):t('左から始めて、右は２回。','Start left, then twice on the right.')}</p>}
    <button className="gm-cta" disabled={!forest&&song.length<4} onClick={()=>{
     if(!ok){warn(true);return}
     update(d=>{bio.raiseNest(d,k,forest?[dew]:song)})
    }}>{t('見守る','Watch closely')}</button></>}
  </div>
 </section>
}
