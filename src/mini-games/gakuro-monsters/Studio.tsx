import React,{lazy,Suspense,useCallback,useEffect,useState} from 'react'
import {choices,readAlbum,savePhoto,type Album,type Picture,type Frame} from './album'
import {compose,heroArt,companionArt} from './studioCanvas'
import type {Save} from './biology'

function Unavailable({onFrame}:React.ComponentProps<typeof import('./PhotoStage').default>){
 useEffect(()=>onFrame(null),[onFrame])
 return null
}
const PhotoStage=lazy(()=>import('./PhotoStage').catch(()=>({default:Unavailable})))
type Tr=(ja:string,en:string)=>string
type Mode='shoot'|'review'|'replace'|'album'|'detail'|'erase'
type Props={s:Save;t:Tr;low:boolean;close:()=>void}
const words:Record<string,[string,string]>={
 gremlin:['グレムリン','Mischief Gremlin'],hornet:['スズメバチ','Hornet'],goldfish:['水槽の金魚','Aquarium Goldfish'],stray:['野良犬','Stray Dog'],crow:['意地悪なカラス','Mean Crow'],schoolwyrm:['校舎の古龍','Ancient Schoolhouse Dragon'],senior:['先輩','Senior'],chalk:['チョークの精','Chalk spirit'],golem:['チョーク・ゴーレム','Chalk golem'],
 stand:['立つ','Stand'],wave:['手を振る','Wave'],study:['調査','Inspect'],
 front:['正面','Front'],three:['斜め','3/4'],side:['横','Side'],back:['背面','Back'],
 full:['全身','Full'],close:['アップ','Close'],
 room:['生物室','Clubroom'],mint:['ミント','Mint'],night:['星空','Night']
}
const initial:Frame={subject:'senior',backdrop:'room',pose:'stand',angle:'front',framing:'full'}
function load(){try{return readAlbum()}catch{return null}}
export default function Studio({s,t,low,close}:Props){
 const [book,refresh]=useState<Album|null>(load)
 const [at,choose]=useState(0),[mode,go]=useState<Mode>('shoot')
 const [message,notice]=useState(''),[compare,split]=useState(false)
 const [settings,change]=useState(initial)
 const [render,ready]=useState<string|null>(null),[fallback,degrade]=useState(false)
 const [photo,setPhoto]=useState<Picture|null>(null),[error,warn]=useState(false)
 const [shot,expose]=useState<Picture|null>(null)
 const flat=low||fallback
 const onFrame=useCallback((result:string|null)=>{
  if(!result)degrade(true)
  ready(result)
 },[])
 const label=(v:string)=>t(...words[v])
 const who=(k:Frame['subject'])=>label('senior')+(k==='senior'?'':' ＋ '+label(k))
 const caption=(p:Picture)=>who(p.subject)+' · '+label(p.backdrop)+' · '+(p.flat?'2D':label(p.angle)+' · '+label(p.pose))+' · '+label(p.framing)
 const stale=t('アルバムを読み込めません。上書きはしません。','Album unavailable. No changes made.')
 useEffect(()=>{
  if(mode!=='shoot'||(!flat&&!render))return
  let cancelled=false
  const frame:Frame=flat?{...settings,pose:'stand',angle:'front'}:settings
  compose(frame,flat?null:render).then(image=>{
   if(!cancelled){setPhoto({...frame,flat,image});warn(false)}
  }).catch(()=>{if(!cancelled)warn(true)})
  return ()=>{cancelled=true}
 },[flat,settings,render,mode])
 function adjust(k:keyof Frame,value:string){
  if(value===settings[k]&&!error)return
  setPhoto(null);warn(false)
  if(k!=='backdrop'&&!flat)ready(null)
  change(prev=>({...prev,[k]:value}))
 }
 function menu(k:keyof Frame,title:string){
  if(k==='subject'&&(s.caught.includes('stray')||s.caught.includes('crow')||s.caught.includes('hornet')||s.caught.includes('goldfish')||s.caught.includes('gremlin'))){
   return <select aria-label={title} value={settings.subject} onChange={e=>adjust(k,e.currentTarget.value)}>
    {choices.subject.map(v=>v==='senior'||s.caught.includes(v)?<option key={v} value={v}>{who(v)}</option>:null)}
   </select>
  }
  return <div className={'gm-choices gm-opt-'+k} role="group" aria-label={title}>
   {choices[k].map(v=>{
    if(v==='stray'||v==='crow'||v==='hornet'||v==='goldfish'||v==='gremlin')return null
    if(v==='schoolwyrm'){
     if(!s.caught.includes(v))return null
     return <button key={v} aria-label={label(v)} aria-pressed={v===settings[k]} onClick={()=>adjust(k,v)}>{t('古龍','Dragon')}</button>
    }
    const disabled=(v==='golem'||v==='chalk')&&!s.caught.includes(v)
    return <button key={v} disabled={disabled} aria-pressed={v===settings[k]} onClick={()=>adjust(k,v)}>{disabled?'◇ ':''}{label(v)}</button>
   })}
  </div>
 }
 function reset(){
  expose(null);setPhoto(null);ready(null);notice('');split(false);warn(false);go('shoot')
 }
 function view(){refresh(load());notice('');go('album')}
 function exit(){
  if(mode==='shoot')close()
  else if(mode==='replace')go('review')
  else if(mode==='erase')go('detail')
  else if(mode==='detail')view()
  else reset()
 }
 function store(i:number,p:Picture|null){
  if(!book)return
  try{
   refresh(savePhoto(book,i,p))
   notice(p?t('この端末に保存しました','Saved on this device'):t('写真を削除しました','Photo deleted'))
   expose(null);go('album')
  }catch{
   notice(t('保存できません。空き容量や、ほかの画面での変更を確認してください。','Check free space or another tab for changes.'))
  }
 }
 const slot=(i:number)=>t('写真 ','Photo ')+(i+1)
 const buttons=(writing:boolean)=>book&&<div className="gm-slots-photo">{book.slots.map((p,i)=><button key={i} disabled={!p&&!writing} onClick={()=>{
  choose(i);notice('')
  if(!writing)go('detail')
  else if(p)go('replace')
  else if(shot)store(i,shot)
 }}>{p&&<img src={p.image} alt={caption(p)}/>}<span>{slot(i)}</span><small>{p?label(p.subject):t('空き','Empty')}</small></button>)}</div>
 const selected=book?.slots[at]
 const display=mode==='erase'||mode==='detail'?selected:shot
 const review=mode==='review'||mode==='replace'
 const subject=settings.subject
 const saved=mode==='album'||mode==='detail'||mode==='erase'
 const title=saved?t('記念アルバム','Local album'):review?t('撮影した写真','Your photo'):t('生物部の撮影室','Biology studio')
 return <section className="gm-page gm-studio" data-studio={mode}>
 <header className="gm-strip">
  <button onClick={exit}>{mode==='shoot'?t('‹ 戻る','‹ Back'):mode==='review'?t('撮り直す','Retake'):mode==='album'?t('撮影に戻る','Camera'):t('取消','Cancel')}</button>
  <strong>{title}</strong>
  {mode==='shoot'&&<button onClick={view}>{t('アルバム','Album')}</button>}
 </header>
 <div className={'gm-photo-body'+(mode==='album'?' gm-photo-album':'')}>
 {mode==='shoot'?<>
  {!flat&&<Suspense fallback={null}><PhotoStage companion={subject==='senior'?undefined:subject} pose={settings.pose} angle={settings.angle} framing={settings.framing} lowPower={low} onFrame={onFrame}/></Suspense>}
  <div className="gm-glass">
   <div className="gm-frame">
    {photo?<img src={photo.image} alt={caption(photo)}/>:<span role="status">{error?t('画像を表示できません。背景を変えてください。','Image unavailable. Change the background.'):t('準備中…','Setting up…')}</span>}
    {!compare&&photo&&<small>{photo.flat?'2D':'3D'}</small>}
   </div>
   {compare&&<div className="gm-reference"><strong>{t('本編イラスト','Original artwork')}</strong>
    <img src={heroArt()} alt={t('生物部の先輩','Biology club senior')}/>
    {subject==='hornet'||subject==='goldfish'?<span className="gm-lab-art" data-name={subject}><img src={companionArt(subject)} alt={label(subject)}/></span>:subject!=='senior'&&<img src={companionArt(subject)} alt={label(subject)}/>}
   </div>}
  </div>
  <div className="gm-cameras">
   {menu('subject',t('いっしょに写る仲間','Companion'))}
   {!s.caught.includes('golem')&&<small>{t('夜の黒板・校庭・動きラボで仲間を増やそう。','Try Night classroom, the yard or the Motion lab.')}</small>}
   {menu('backdrop',t('背景','Backdrop'))}
   {!flat?<>{menu('pose',t('ポーズ','Pose'))}{menu('angle',t('向き','Angle'))}</>:<small>{t('2D撮影 · 向きとポーズは3Dのみ','2D portrait · pose and angle are 3D only')}</small>}
   <div className="gm-photo-row">{menu('framing',t('構図','Framing'))}
    <button aria-pressed={compare} onClick={()=>split(!compare)}>{compare?t('比較を閉じる','Hide art'):t('原画と比較','Compare')}</button>
   </div>
   <button className="gm-cta" disabled={!photo} onClick={()=>{if(photo){expose(photo);go('review')}}}>{t('写真を撮る','Take photo')}</button>
  </div>
 </>:<>
  {display&&<div className="gm-glass"><div className="gm-frame"><img src={display.image} alt={caption(display)}/></div><small>{caption(display)}</small></div>}
  <div className="gm-cameras">
   {mode==='album'&&<><p>{t('この端末だけの３枚。写真を選んで見よう。','Three local slots. Select a photo to view.')}</p>{buttons(false)}</>}
   {mode==='review'&&<><p>{t('この端末に保存する場所を選ぼう。','Choose a local slot.')}</p>{buttons(true)}</>}
   {mode==='detail'&&<><b>{slot(at)}</b><button onClick={view}>{t('一覧へ','All photos')}</button><button onClick={()=>go('erase')}>{t('写真を削除','Delete photo')}</button></>}
   {mode==='erase'&&<><p>{t('この写真だけを削除しますか？','Delete just this photo?')}</p><button onClick={()=>store(at,null)}>{t('削除する','Delete')}</button></>}
   {mode==='replace'&&shot&&selected&&<>
    <p>{slot(at)+t('を上書きしますか？ いまの写真は消えます。',' will be replaced. Continue?')}</p>
    <img className="gm-before" src={selected.image} alt={t('いまの写真','Current photo')}/>
    <button onClick={()=>store(at,shot)}>{t('上書きする','Replace')}</button></>}
   {(!book||message)&&<p role="status">{book?message:stale}</p>}
   {(!book||message&&mode!=='album')&&<button onClick={()=>{refresh(load());notice('');go(review?'review':'album')}}>{t('保存先を再読込','Reload slots')}</button>}
  </div>
 </>}
 </div>
 </section>
}
