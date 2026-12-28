import React,{useState} from 'react';
import {ArrowRight,BookOpen,Check,Compass,Sparkles} from 'lucide-react';
import type {Local} from './ui';
import {GUIDE_PHASES,priorityGoals,type Goal,type GuideRoute} from './oneBlockGuide';

type Props={goals:Goal[];t:Local;go:(route:GuideRoute)=>void};
function GoalCard({goal,t,go,compact=false}:{goal:Goal;t:Local;go:(route:GuideRoute)=>void;compact?:boolean}){
 const missing=goal.checks.filter(c=>c.actual<c.target);
 return <article className={'ob-guide-card '+(goal.done?'ob-guide-done':goal.ready?'ob-guide-ready':'ob-guide-locked')} data-ob-guide-card={compact?undefined:goal.id}>
  <header><span className="ob-guide-number">{goal.done?<Check size={16}/>:goal.id+1}</span><div><b>{t(goal.label)}</b><small>{goal.done?t(['達成済み','Complete','たっせいずみ']):goal.ready?t(['今進められる','Next action available','いま できる']):t(['準備が必要','Preparation needed','じゅんびが ひつよう'])}</small></div></header>
  {!goal.done&&<>
   <p>{t(goal.hint)}</p>
   {missing.length>0&&<div className="ob-guide-requirements">{(compact?missing.slice(0,2):missing).map((c,i)=><span key={i} data-ob-need><b>{t(c.label)}</b><strong>{c.actual}/{c.target} <small>−{Math.max(0,c.target-c.actual)}</small></strong></span>)}</div>}
   {goal.route&&<button type="button" data-ob-guide-go={compact?undefined:goal.id} data-ob-guide-priority={compact?goal.id:undefined} onClick={()=>go(goal.route!)}>{goal.ready?t(['作業へ進む','Go to task','さぎょうへ']):t(['準備へ進む','Go to preparation','じゅんびへ'])}<ArrowRight size={14}/></button>}
  </>}
 </article>;
}
export function OneBlockGuide({goals,t,go}:Props){
 const recommended=priorityGoals(goals),done=goals.filter(g=>g.done).length;
 const [phase,setPhase]=useState<'priority'|typeof GUIDE_PHASES[number]['id']>('priority');
 return <section className="ob-control-body ob-goals ob-guide" data-ob-guide>
  <header className="ob-guide-heading"><div><h2><BookOpen size={19}/>{t(['開拓手帳','Settlement journal','かいたく てちょう'])}</h2><p>{t(['島の進み具合に合わせて必要な作業を案内します。','Find the next real task for your island’s progress.','しまの すすみぐあいに あわせて さぎょうを あんない。'])}</p></div><strong>{done}/{goals.length}</strong></header>
  <progress value={done} max={goals.length}/>
  <div className="ob-guide-phase-tabs" role="group" aria-label={t(['分野','Categories','ぶんや'])}>
   <button type="button" data-ob-guide-phase="priority" aria-pressed={phase==='priority'} onClick={()=>setPhase('priority')}><Compass size={14}/>{t(['優先','Priority','ゆうせん'])}</button>
   {GUIDE_PHASES.map(p=><button key={p.id} type="button" data-ob-guide-phase={p.id} aria-pressed={phase===p.id} onClick={()=>setPhase(p.id)}><span>{t(p.label)}</span><b>{p.goals.filter(id=>goals[id]?.done).length}/{p.goals.length}</b></button>)}
  </div>
  <section className="ob-guide-priorities" hidden={phase!=='priority'}>
   {recommended.length===0?<p className="ob-guide-complete"><Sparkles size={18}/>{t(['すべての開拓目標を達成しました！','All settlement milestones completed!','ぜんぶの もくひょうを クリア！'])}</p>:<><h3><Compass size={17}/>{t(['これから進めること','What to do next','つぎに すること'])}</h3>{recommended.map(goal=><GoalCard compact key={goal.id} goal={goal} t={t} go={go}/>)}</>}
  </section>
  {GUIDE_PHASES.map(p=><section key={p.id} hidden={p.id!==phase} className="ob-guide-phase-cards"><h3>{t(p.label)} · {p.goals.filter(id=>goals[id]?.done).length}/{p.goals.length}</h3>{p.goals.map(id=><div key={id} data-ob-goal={id} data-done={goals[id]?.done||undefined}><GoalCard goal={goals[id]!} t={t} go={go}/></div>)}</section>)}
 </section>;
}
export function GuideShortcut({goals,t,go,open}:{goals:Goal[];t:Local;go:(route:GuideRoute)=>void;open:()=>void}){
 const next=priorityGoals(goals)[0];
 return <div className="ob-guide-shortcut" data-ob-guide-shortcut>
  <button type="button" data-ob-open-guide onClick={open}><BookOpen size={16}/>{t(['開拓手帳','Journal','てちょう'])}</button>
  {next?.route&&<button type="button" className="ob-guide-next" data-ob-guide-next={next.id} onClick={()=>go(next.route!)}><span>{t(['次の作業','Next task','つぎの さぎょう'])}: {t(next.label)}</span><ArrowRight size={14}/></button>}
 </div>;
}
