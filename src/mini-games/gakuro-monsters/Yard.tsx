import React,{useEffect,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import {tracks,atFence,yardIds,name,markTrack,helpYard,type Save,type YardId} from './biology'
import {companionArt} from './studioCanvas'
import Stage from './MonstersStage3D'
type Tr=(ja:string,en:string)=>string
interface Props{
 s:Save;t:Tr;low:boolean;english:boolean;update:(fn:(d:Save)=>void)=>void
 partner:(index:number)=>void;guide:(id:YardId)=>void
}
function Diagram({t,frame,playing}:{t:Tr;frame:number;playing:boolean}){
 const where=atFence(frame)?t('肉球の跡は塀の切れ目へ。羽音と影は塀の上。','Paw prints at the gap. Wings and a shadow over the wall.'):
 frame<2?t('塀の手前。足音と羽音が近づく。','Footsteps and wings approach the wall.'):t('塀の先。羽が落ち、足あとが木かげへ続く。','A feather drops. Tracks lead into the shade.')
 return <>
 <div className="gm-yard-map" aria-hidden="true" data-playing={playing}>
 <div className="gm-yard-wall">{t('塀','Wall')}</div>
 <div className="gm-yard-gap">{t('切れ目','Gap')}</div>
 {yardIds.map(id=>{
  const [x,y]=tracks[id][frame]
  return <React.Fragment key={id}>
   {tracks[id].slice(0,frame).map(([a,b],i)=><i key={i} style={{left:a+'%',top:b+'%'}}>{id==='stray'?'●':'✦'}</i>)}
   <img className={'gm-track-'+id} alt="" style={{left:x+'%',top:y+'%'}} src={companionArt(id)}/>
  </React.Fragment>
 })}
 </div>
 <p role="status">{frame+1} / 7 · {where}</p></>
}
export default function Yard({s,t,low,english,update,partner,guide}:Props){
 const [page,show]=useState<'intro'|'watch'|'choice'|'care'|'friend'>('intro')
 const [id,select]=useState<YardId>('stray')
 const [frame,setFrame]=useState(0),[playing,play]=useState(false)
 const [hint,tell]=useState('')
 const dog=id==='stray'
 useEffect(()=>{
  if(!playing)return
  if(frame>=6){play(false);return}
  const timer=setTimeout(()=>setFrame(f=>Math.min(6,f+1)),1100)
  return ()=>clearTimeout(timer)
 },[playing,frame])
 function seek(n:number){play(false);setFrame(n);tell('')}
 function open(k:YardId){
  play(false);select(k);tell('')
  const state=s.yard?.[k]
  if(state){if(state===1&&!atFence(frame))setFrame(3);show(state===2?'friend':'care');return}
  if(!atFence(frame)){tell(t('塀のそばで見比べよう。「前へ」「次へ」で１コマずつ動かせるよ。','Compare them at the wall. Use Back or Next to step.'));return}
  show('choice')
 }
 const watch=()=>{show('watch');tell('')}
 function route(path:'gate'|'above'){
  if(path!==(dog?'gate':'above')){tell(dog?t('地面の丸い跡をたどろう。','Trace the round prints on the ground.'):t('羽音の位置を見てみよう。','Look for the sound of wings.'));return}
  update(d=>markTrack(d,id,frame,path));tell('');show('care')
 }
 function care(answer:Parameters<typeof helpYard>[2]){
  if(answer!==(dog?'shade':'tag')){tell(t('近寄らず、顧問といっしょに安全を守る方法を選ぼう。','Keep your distance. Let the teacher help.'));return}
  update(d=>helpYard(d,id,answer));tell('');show('friend')
 }
 const who=(k:YardId)=>english?(k==='stray'?'Stray Dog':'Mean Crow'):name(k)
 const stamp=(k:YardId)=>s.yard?.[k]===2?'★ ':s.yard?.[k]===1?'✓ ':''
 if(page==='intro')return <div className="gm-yard">
  <img className="gm-yard-art" src={assetUrl('sprites/gakuro-monsters/yard.webp')} alt={t('校庭に残る肉球の跡と羽','Paw prints and a feather in the yard')}/>
  <div><p>{t('顧問と離れた場所から観察しよう。同じ塀に近づく２体は、どこを通るかな？','Watch from a distance with your teacher. How do the two animals get past the wall?')}</p>
  <button className="gm-cta" onClick={watch}>{t('足あとと羽音を追う','Study the tracks')}</button>
  {yardIds.map(k=>s.yard?.[k]?<button key={k} onClick={()=>open(k)}>{stamp(k)+who(k)}</button>:null)}
  </div></div>
 const index=s.roster.findIndex(p=>p.id===id)
 if(page==='friend'&&index>=0)return <div className="gm-pair">
  <div className="gm-view"><Stage lowPower={low} english={english} yard monsterId={id} name={who(id)} mode="partner" action="win"/></div>
  <div className="gm-copy"><h2>{who(id)}</h2>
   <p>{dog?t('先生が保護先に連絡し、犬は木かげでひと休み。','The teacher called for help. The dog rests in the shade.'):t('名札をしまうと、カラスは木の上で翼を休めた。','With the tag put away, the crow rests in the tree.')}</p>
   <p>{s.squad.includes(index)?t('パーティーに参加！','On the team!'):t('保護センターで待っているよ。','Waiting in the reserve.')}</p>
   <div className="gm-actions"><button onClick={()=>partner(index)}>{t('仲間のようす','Partner')}</button><button onClick={()=>guide(id)}>{t('生物図鑑','Field guide')}</button>
   <button className="gm-cta" onClick={watch}>{t('観察に戻る','Back to the yard')}</button></div>
  </div></div>
 return <div className="gm-yard">
 <div><Diagram t={t} frame={frame} playing={playing}/></div>
 <div>
 {page==='watch'?<>
  <div className="gm-yard-timeline">
   <button onClick={()=>seek(Math.max(0,frame-1))} disabled={!frame}>{t('前へ','Back')}</button>
   <button onClick={()=>{tell('');if(frame===6)setFrame(0);play(!playing)}}>{playing?t('一時停止','Pause'):frame===6?t('もう一度','Replay'):t('再生','Play')}</button>
   <button onClick={()=>seek(Math.min(6,frame+1))} disabled={frame===6}>{t('次へ','Next')}</button>
  </div>
  <p>{t('塀のそばで記録しよう。● は足あと、✦ は羽音。','Record by the wall. ● prints, ✦ wing beats.')}</p>
  {yardIds.map(k=><button key={k} onClick={()=>open(k)}>{s.yard?.[k]?stamp(k)+who(k):k==='stray'?t('肉球のあとを記録','Record paw prints'):t('羽音を記録','Record wings')}</button>)}
 </>:<>
  {page==='choice'?<>
   <p>{who(id)+t('は、塀のどこを通った？',' · Which way?')}</p>
   <button onClick={()=>route('gate')}>{t('塀の切れ目をぬけた','Through the gap')}</button>
   <button onClick={()=>route('above')}>{t('塀の上を飛び越えた','Over the wall')}</button>
  </>:dog?<>
   <p>{t('野良犬が木かげへ向かっている。どうしよう？','A stray dog heads for the shade. What should you do?')}</p>
   <button onClick={()=>care('chase')}>{t('後ろから追いかける','Chase after it')}</button>
   <button onClick={()=>care('shade')}>{t('道をあけて先生に知らせる','Clear the path and tell the teacher')}</button>
  </>:<>
   <p>{t('カラスが光る名札を見ている。どうしよう？','A crow is watching a shiny name tag. What should you do?')}</p>
   <button onClick={()=>care('tag')}>{t('名札をしまい、離れて見守る','Put the tag away and keep back')}</button>
   <button onClick={()=>care('lure')}>{t('名札をふって呼びよせる','Wave the tag to call it')}</button>
  </>}
  <button onClick={watch}>{t('観察に戻る','Back to the yard')}</button>
 </>}
 {hint&&<p role="status">{hint}</p>}
 </div></div>
}