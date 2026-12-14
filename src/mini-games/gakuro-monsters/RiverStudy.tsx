import React,{useState} from 'react'
import {name,riverPair,type RiverId,type Save} from './biology'
import Stage from './MonstersStage3D'
import './river.css'
import RiverBench from './RiverBench'
import {completed,experiments,labOpen} from './riverExperiment'

type Tr=(ja:string,en:string)=>string
type Props={saveTrial:(edit:(copy:Save)=>boolean)=>boolean;s:Save;t:Tr;low:boolean;english:boolean;fight:(id:RiverId)=>void;submit:(choice:'roots'|'nest')=>boolean}

// Three hand-stepped plates. No timer, sound cue, colour test or moving target.
function Plate({frame,t}:{frame:number;t:Tr}){
 const label=[
  t('速い流れと根のかげ。小石のつぶが右へ流れる。','Grains move to the right, towards the roots.'),
  t('根のかげで流れがゆるみ、小石がたまった。','The current slows behind the roots. Grains collect there.'),
  t('糸でつないだ石の巣が、根もとをおおう。','The nest of stones joined by silk shelters the roots.')
 ][frame]
 return <figure>
  <svg viewBox="0 0 420 160" role="img" aria-label={label}>
   <rect width="420" height="160" fill="#58b5b8"/>
   <path fill="#bce9d3" d="M0 0H420V27Q360 7 310 22T202 19T90 18T0 19Z"/>
   <path fill="#317f89" d="M0 106Q130 68 273 82T420 69V150H0Z"/>
   <path fill="#c49e6c" d="M0 128L115 118Q240 154 297 125T420 109V160H0Z"/>
   <g stroke="#e8ffff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round">
    {[34,69,104].map((y,i)=><path key={y} transform={'translate('+(23+18*i)+' '+y+')'} d="M0 0H119M105 -7L119 0L105 7"/>)}
    <path d="M283 48h46l-9 -6m9 6l-9 6M354 87h24l-8 -6m8 6l-8 6"/>
   </g>
   <g fill="#b0da61" stroke="#285f45" strokeWidth="4">
    <path d="M217 52Q148 37 169 3Q208 12 217 52ZM217 52Q207 2 262 5Q264 34 217 52Z"/>
    <path strokeWidth="7" strokeLinecap="round" fill="none" d="M217 47Q198 74 182 125M212 60Q237 76 251 116L277 122M212 53Q209 94 225 132M205 82L183 91L171 112"/>
   </g>
   {Array.from({length:8},(_,i)=>{
    const x=frame===0?58+i*24:frame===1?236+13*i:187+14*i
    const y=frame===0?56+27*(i%2):frame===1?119-i%3*4:122-25*Math.sin(i*Math.PI/7)
    return <ellipse key={i} cx={x} cy={y} rx={frame===2?11:7} ry={frame===2?10:6} fill={i%2?'#ffe697':'#ffba69'} stroke="#714534" strokeWidth="3"/>
   })}
   {frame===2&&<path d="M177 126Q227 67 296 125M186 130Q227 79 287 129" stroke="white" strokeWidth="2" fill="none"/>}
  </svg>
  <figcaption>{frame+1} / 3 · {label}</figcaption>
 </figure>
}
export default function RiverStudy({s,t,low,english,fight,submit,saveTrial}:Props){
 const [lab,open]=useState(false)
 const [id,select]=useState<RiverId>('caddis')
 const [watch,show]=useState(false)
 const [hint,say]=useState('')
 const [replay,step]=useState<number|null>(null)
 const frame=replay??s.river??0
 function answer(choice:'roots'|'nest'){
  if(replay===null&&!submit(choice)){say(t('記録できなかったよ。もう一度試してね。','Not saved. Try again.'));return}
  if(replay!==null)step(frame+1)
  say('')
 }
 if(lab&&labOpen(s))return <RiverBench s={s} t={t} save={saveTrial} close={()=>open(false)}/>
 return <section className="gm-river">
  <h2>{t('川底の小さな建築家','Little river architects')}</h2>
  {!watch?<><div className="gm-actions">
   {riverPair.map(k=><button key={k} aria-pressed={id===k} onClick={()=>select(k)}>{name(k)}</button>)}
  </div>
  <div className="gm-view"><Stage key={id} english={english} water monsterId={id} name={name(id)} mode="partner" lowPower={low}/></div>
  <p>{id==='caddis'?t('虫 · 糸で小石をつないで、何を作るのかな？','Bug · What is it making with silk and stones?'):t('草 · 広げた根の間で、何が起こるのかな？','Grass · What happens between the roots?')}</p>
  <div className="gm-actions">
   <button onClick={()=>{say('');step(null);show(true)}}>{s.river===2?t('✓ 共生の記録','✓ Shared field note'):s.river===1?t('観察を続ける','Resume study'):t('ようすを見る','Observe together')}</button>
   <button className="gm-cta" onClick={()=>fight(id)}>{name(id)+t('と戦う',' · Battle')}</button>
  </div>
  {labOpen(s)&&<button data-river-lab="" onClick={()=>open(true)}>{t('実験対戦 · 貸出の２匹','Practice · Loan pair')} {experiments.filter(k=>completed(s,k)).length}/3</button>}
  <small>{t('観察は自由。戦闘中に捕獲網を使えるよ。','Observation is optional. Use your net in battle.')}</small></>:<>
   <Plate frame={frame} t={t}/>
   <p>{frame===0?t('小石のつぶは、どこにたまりそう？','Where will the grains collect?'):frame===1?t('石を集めたイシツヅリは、根をどう守れる？','How can the stone collector shelter the roots?'):t('ネツナギの根が小石を集め、イシツヅリの石の巣が根を守る。おたがいに助かる「共生」だね。','The roots collect stones for the insect. Its stone nest protects the roots. Both benefit!')}</p>
   <div className="gm-actions">
    {frame===0?<><button onClick={()=>say(t('長い矢印の先では、つぶは流れ続けるよ。','A long arrow means the grains keep moving.'))}>{t('流れが速いところ','In the fast current')}</button><button onClick={()=>answer('roots')}>{t('根のかげ','Behind the roots')}</button></>
    :frame===1?<><button onClick={()=>answer('nest')}>{t('根もとに石の巣を作る','Build a nest at the roots')}</button><button onClick={()=>say(t('根からはなれたら、流れをさえぎれないね。','The nest can only shelter roots close by.'))}>{t('遠くの岸に石をはこぶ','Move stones far away')}</button></>
    :<button onClick={()=>step(0)}>{t('もう一度見比べる','Compare again')}</button>}
   </div>
   <small role="status">{hint||(frame===2?t('✓ ２種の図鑑に共生を記録','✓ Recorded for both species'):t('同じ場所で、水の矢印と小石に注目。','Compare the arrows and stones.'))}</small>
   <button onClick={()=>show(false)}>{t('２種のところへ戻る','Back to both species')}</button>
  </>}
 </section>
}
