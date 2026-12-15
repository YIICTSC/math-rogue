import React,{useRef,useState} from 'react'
import {prepareStudy,subjects,topics,type Problem,type Subject} from './studyTopics'

type Props={t:(ja:string,en:string)=>string;onBack:()=>void;reward:()=>void;feedback:(cue:'correct'|'incorrect')=>void;count:number}
export default function StudyPanel({t,onBack,reward,feedback,count}:Props){
 const [pool,set]=useState<Problem[]>([]),[round,next]=useState(0)
 const [answer,pick]=useState<string|null>(null)
 const [grade,setGrade]=useState(0),[subject,setSubject]=useState<Subject|''>('')
 const [status,show]=useState('')
 const lock=useRef(false),request=useRef(0),panel=useRef<HTMLDivElement>(null)
 const q=pool[round]
 const available=topics.filter(u=>!grade||u.grade===grade)
 const top=()=>{if(panel.current)panel.current.scrollTop=0}
 const clear=()=>{request.current++;show('');lock.current=false;pick(null);set([]);next(0);top()}
 async function open(topic:typeof topics[number]){
  const id=++request.current
  show(t('問題を準備中…','Loading…'))
  try{
   const deck=prepareStudy(await topic.load())
   if(request.current!==id)return
   if(!deck.length){show(t('出題できる問題がありません。ほかの単元を選んでね。','No questions. Choose another topic.'));return}
   show('');set(deck);next(0);top()
  }catch{
   if(request.current===id)show(t('読み込めませんでした。もう一度選ぶか、冒険に戻れます。','Could not load. Try again or go back.'))
  }
 }
 return <div ref={panel} className="gm-study" role="dialog" aria-label={t('学習','Study')}>
 <div className="gm-strip"><button onClick={()=>{request.current++;onBack()}}>{t('冒険に戻る','Back')}</button><span>{t('正解で経験値＋3・資金＋5','Correct: +3 XP, +5 coins')} · {count}</span></div>
 <div className="gm-page" style={{minHeight:0,flexShrink:0,overflowWrap:'anywhere'}}>
 {!q?<>
 <div className="gm-actions">
 <select aria-label={t('学年','Grade')} style={selector} value={grade} onChange={e=>{clear();setGrade(Number(e.target.value));setSubject('')}}>
 <option value={0}>{t('全学年','All grades')}</option>
 {[1,2,3,4,5,6].map(n=><option key={n} value={n}>{t('小'+n,'Grade '+n)}</option>)}
 </select>
 <select aria-label={t('教科','Subject')} style={selector} value={subject} onChange={e=>{clear();setSubject(e.target.value as Subject|'')}}>
 <option value="">{t('全教科','All subjects')}</option>
 {Array.from(new Set(available.map(u=>u.subject))).map(s=><option key={s} value={s}>{t(subjects[s][0],subjects[s][1])}</option>)}
 </select>
 </div>
 {status&&<p role="status">{status}</p>}
 <div className="gm-grid">{available.filter(u=>!subject||u.subject===subject).map(u=><button key={u.title[0]} onClick={()=>open(u)}>
 {t('小'+u.grade,'Grade '+u.grade)} {t(subjects[u.subject][0],subjects[u.subject][1])} · {t(...u.title)}
 </button>)}</div>
 </>:<>
 {q.passage&&<article style={{background:'#fff8e4',color:'#173c37',padding:'1em',borderRadius:16,lineHeight:1.8,whiteSpace:'pre-wrap'}}><strong>{q.passageTitle||t('本文','Text')}</strong><div>{q.passage}</div></article>}
 <h2 style={{lineHeight:1.5,fontSize:'1.18em',margin:0}}>{q.question}</h2>
 <div className="gm-grid">{q.options.map(value=><button key={value} disabled={answer!==null} className={answer!==null&&q.answer===value?'gm-cta':''} onClick={()=>{
  if(lock.current)return
  lock.current=true;pick(value);if(value===q.answer)reward()
  feedback(value===q.answer?'correct':'incorrect')
 }}>{value}</button>)}</div>
 {answer!==null&&<><p role="status">{answer===q.answer?t('正解！','Correct!'):t('答えは ','Answer: ')+q.answer}{q.hint&&<><br/>{q.hint}</>}</p>
 <button className="gm-cta" onClick={()=>{
  lock.current=false;pick(null);top()
  if(round+1<pool.length)next(round+1)
  else{set(prepareStudy(pool,q.question));next(0)}
 }}>{t('次の問題','Next')}</button></>}
 <button onClick={clear}>{t('単元を変更','Change topic')}</button>
 </>}
 </div></div>
}
const selector={font:'inherit',minHeight:44,padding:'0 1em',borderRadius:12,background:'#e1f6ec',color:'#163933'}
