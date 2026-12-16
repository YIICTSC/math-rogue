import React,{useEffect,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import {frames,labIds,labBackground,longest,name,logMotion,fileMotion,type Save,type LabId} from './biology'
import Stage from './MonstersStage3D'
type Tr=(ja:string,en:string)=>string
interface Props{
 s:Save;t:Tr;low:boolean;english:boolean;update:(fn:(d:Save)=>void)=>void
 partner:(index:number)=>void;guide:(id:LabId)=>void
}

export default function MotionLab({s,t,low,english,update,partner,guide}:Props){
 const [id,select]=useState<LabId>('hornet')
 const [mode,show]=useState<'choose'|'study'|'friend'>('choose')
 const [frame,setFrame]=useState(0),[running,play]=useState(false)
 const [hint,tell]=useState('')
 const index=s.roster.findIndex(p=>p.id===id),insect=id==='hornet'
 const title=(k:LabId)=>english?(k==='hornet'?'Hornet':'Aquarium Goldfish'):name(k)
 const phase=s.lab?.[id]
 const labels=insect?[t('羽を上に','Wings up'),t('羽を下に','Wings down'),t('横を向く','Turning'),t('前へ飛ぶ','Flying')]:
 [t('尾が左へ','Tail left'),t('尾が右へ','Tail right'),t('尾がまっすぐ','Tail straight'),t('尾がまっすぐ','Tail straight')]
 const numbers=frames[id]
 const seek=(at:number)=>{play(false);setFrame(at);tell('')}
 const home=()=>{seek(0);show('choose')}
 useEffect(()=>{
  if(!running)return
  if(frame===3){play(false);return}
  const timer=setTimeout(()=>setFrame(f=>Math.min(3,f+1)),1150)
  return ()=>clearTimeout(timer)
 },[running,frame])
 function measure(i:number){
  seek(i+1)
  const dist=numbers[i+1]-numbers[i]
  if(i!==longest(id)){
   tell(t('ここは'+dist+'目盛り。ほかの区間でも、後の数から前の数を引いてみよう。','That is '+dist+' marks. Compare the differences in the other pairs.'));return
  }
  update(d=>logMotion(d,id,i))
 }
 function answer(ok:boolean){
  play(false)
  if(!ok){
   setFrame(insect?0:2)
   tell(insect?t('１と２で、羽の向きと目盛りを見比べよう。','Compare wings and position in 1 and 2.'):t('３と４で、尾の形と目盛りを見比べよう。','Compare tail and position in 3 and 4.'));return
  }
  if(!phase) return
  if(phase===1)update(d=>fileMotion(d,id,insect?'stay':'glide'))
  tell('');show('friend')
 }
 const stamp=(k:LabId)=>s.lab?.[k]===2?'★ ':s.lab?.[k]===1?'✓ ':''
 if(mode==='choose')return <div className="gm-yard">
  <img className="gm-yard-art" src={assetUrl('sprites/gakuro-monsters/motion.webp')} alt={t('羽と尾びれを映す２台のモニター','Two monitors showing wings and fins')}/>
  <div><p>{t('顧問のシミュレーションを研究し、ゲームの仲間を復元しよう。実物のハチには近づかないでね。','Study simulated motion to restore digital partners. Stay away from real hornets.')}</p>
  {labIds.map(k=><button key={k} onClick={()=>{select(k);seek(0);show(s.lab?.[k]===2?'friend':'study')}}>{stamp(k)+title(k)}</button>)}
  </div></div>
 if(mode==='friend'&&index>=0)return <div className="gm-pair">
  <div className="gm-view"><Stage lowPower={low} english={english} habitat={labBackground(id)} monsterId={id} name={title(id)} mode="partner" action="win"/></div>
  <div className="gm-copy"><h2>{title(id)}</h2>
   <p>{insect?t('羽を動かしても、この記録の最初の２コマでは位置は同じだね。','The wings moved but the first two frames showed the same position.'):t('尾がまっすぐな最後の２コマでも、１目盛り進んでいるね。','It moved one mark between the last two frames, even with a straight tail.')}</p>
   <p>{s.squad.includes(index)?t('データから復元して仲間に！','Digital partner on your team!'):t('復元した仲間は保護センターにいるよ。','Your digital partner is in the reserve.')}</p>
   <div className="gm-actions"><button onClick={()=>partner(index)}>{t('仲間のようす','Partner')}</button><button onClick={()=>guide(id)}>{t('生物図鑑','Field guide')}</button>
    <button onClick={()=>{seek(0);show('study')}}>{t('見直す','Review')}</button><button className="gm-cta" onClick={home}>{t('別の動きを見る','Other subject')}</button></div>
  </div></div>
 const best=longest(id)
 return <div className="gm-yard gm-motion">
  <div>
   <div className="gm-lens"><Stage lowPower={low} english={english} habitat={labBackground(id)} motionFrame={frame} monsterId={id} name={title(id)} mode="partner"/></div>
   <strong role="status">{title(id)+' · '+(frame+1)+' / 4 · '+labels[frame]}</strong>
   <div className="gm-motion-scale" aria-hidden="true">{[0,1,2,3,4,5,6].map(n=><span key={n} data-mark={n===numbers[frame]}>{n}</span>)}</div>
   <div className="gm-motion-strip">
    {numbers.map((v,i)=><button key={i} aria-pressed={i===frame} onClick={()=>seek(i)}
      aria-label={t((i+1)+'コマ目、'+labels[i]+'、目盛り'+v,'Frame '+(i+1)+', '+labels[i]+', position '+v)}>
     <span>{(i+1)+' · '+labels[i]}</span><b>{t('目盛り ','Pos. ')+v}</b>
    </button>)}
   </div>
  </div>
  <div>
   <div className="gm-motion-nav">
    <button onClick={()=>{tell('');if(frame===3)setFrame(0);play(!running)}}>{running?t('一時停止','Pause'):frame===3?t('もう一度','Replay'):t('再生','Play')}</button>
    <button onClick={home}>{t('別の動きを見る','Other subject')}</button>
   </div>
   {!phase?<>
    <p>{t('同じ時間ずつ区切った４コマ。いちばん遠くへ進んだのはどの間？','Equal time between frames. In which pair did it move the farthest?')}</p>
    <div className="gm-motion-pairs">{[0,1,2].map(i=><button key={i} onClick={()=>measure(i)}>{(i+1)+' → '+(i+2)}</button>)}</div>
   </>:<>
    <p>{'✓ '+numbers[best+1]+' − '+numbers[best]+' = '+(numbers[best+1]-numbers[best])+t('目盛り。この映像でわかることは？',' marks. What did you observe?')}</p>
    {insect?<><button onClick={()=>answer(false)}>{t('羽を止めて浮いていた','It hovered with still wings')}</button>
    <button onClick={()=>answer(true)}>{t('同じ位置で羽を動かした','Wings moved in place')}</button></>:<>
    <button onClick={()=>answer(true)}>{t('尾がまっすぐでも進んだ','It moved with a straight tail')}</button>
    <button onClick={()=>answer(false)}>{t('尾がのびたら止まった','When the tail straightened it stopped')}</button></>}
   </>}
   {hint&&<p role="status">{hint}</p>}
  </div>
 </div>
}
