import React,{useRef,useState} from 'react'
import {GameMode} from '../../types'
import {arithmeticPool} from '../gakuro-kart/arithmetic'
import {SCIENCE_G3_DATA} from '../../data/subjects/science_g3'
import {SCIENCE_G4_DATA} from '../../data/subjects/science_g4'
import {SCIENCE_G5_DATA} from '../../data/subjects/science_g5'
import {SCIENCE_G6_DATA} from '../../data/subjects/science_g6'

// Pure question sources only: debug study does not read the active assignment
// or emit grade, mastery, reward, session or shared ranking updates.
type Problem={question:string;answer:string;options:string[]}
type Props={t:(ja:string,en:string)=>string;onBack:()=>void;reward:()=>void;feedback:(cue:'correct'|'incorrect')=>void;count:number}
function randomize<T>(pool:T[]){
 const copy=pool.slice()
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor((i+1)*Math.random());[copy[i],copy[j]]=[copy[j],copy[i]]
 }
 return copy
}
function math(mode:GameMode):Problem[]{
 return arithmeticPool(mode,null).map(p=>({question:p.question,options:p.options.map(String),answer:String(p.answer)}))
}
function science(pool:Problem[]):Problem[]{
 return pool.filter(p=>p.options.length===4&&new Set(p.options).size===4&&p.options.includes(p.answer))
}
export default function StudyPanel({t,onBack,reward,feedback,count}:Props){
 const [pool,set]=useState<Problem[]>([]),[round,next]=useState(0)
 const [answer,pick]=useState<string|null>(null)
 const lock=useRef(false)
 const q=pool[round]
 const units:[string,()=>Problem[]][]=[
  [t('小1 算数 · たしざん','Grade 1 · Add'),()=>math(GameMode.ADD_1DIGIT)],
  [t('小1 算数 · ひきざん','Grade 1 · Subtract'),()=>math(GameMode.SUB_1DIGIT)],
  [t('小2 算数 · 九九','Grade 2 · Multiply'),()=>math(GameMode.MULTIPLICATION)],
  [t('小3 算数 · わり算','Grade 3 · Divide'),()=>math(GameMode.DIVISION)],
  [t('小3 理科 · 生き物','Grade 3 · Living things'),()=>science(SCIENCE_G3_DATA.SCIENCE_3_1)],
  [t('小4 理科 · 季節と体','Grade 4 · Seasons'),()=>science(SCIENCE_G4_DATA.SCIENCE_4_1)],
  [t('小5 理科 · 植物','Grade 5 · Plants'),()=>science(SCIENCE_G5_DATA.SCIENCE_5_1)],
  [t('小6 理科 · 生き物と環境ほか','Grade 6 · Ecology & more'),()=>science(SCIENCE_G6_DATA.SCIENCE_6_2)],
 ]
 return <div className="gm-study" role="dialog"><div className="gm-page">
 <div className="gm-strip"><button onClick={onBack}>{t('冒険に戻る','Back')}</button><span>{t('正解で経験値＋3・資金＋5','Correct: +3 XP, +5 coins')} · {count}</span></div>
 {!q?<div className="gm-grid">{units.map(([title,get])=><button key={title} onClick={()=>{set(randomize(get()).map(p=>({...p,options:randomize(p.options)})));next(0)}}>{title}</button>)}</div>:
 <>
 <h2>{q.question}</h2>
 <div className="gm-grid">{q.options.map(value=><button key={value} disabled={answer!==null} className={answer!==null&&q.answer===value?'gm-cta':''} onClick={()=>{
  if(lock.current)return
  lock.current=true;pick(value);if(value===q.answer)reward()
  feedback(value===q.answer?'correct':'incorrect')
 }}>{value}</button>)}</div>
 {answer!==null&&<><p role="status">{answer===q.answer?t('正解！','Correct!'):t('答えは ','Answer: ')+q.answer}</p>
 <button className="gm-cta" onClick={()=>{lock.current=false;pick(null);next((round+1)%pool.length)}}>{t('次の問題','Next')}</button></>}
 <button onClick={()=>{lock.current=false;pick(null);set([])}}>{t('単元を変更','Change topic')}</button>
 </>}
 </div></div>
}
