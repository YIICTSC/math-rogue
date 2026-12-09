import {useId,useLayoutEffect,useRef} from 'react';
import {Flag,Route,Target,Users} from 'lucide-react';
import {assetUrl} from '../../utils/assetPaths';
import {rpgProtagonist} from '../../three/protagonistCatalog';
import type {World} from '../engine';
import type {LabPosition} from './program';
import type {SharedLabCourse} from './sharedCourse';
import {toWorldXYZ} from './worldAxes';
import './courseOpening.css';

export type OpeningCourse=SharedLabCourse&{startsAt?:number;openingAt?:number};
type Translate=(ja:string,en:string,kana:string)=>string;
const readablePosition=(pos:LabPosition)=>{
 const at=toWorldXYZ(pos);
 return 'X '+at.x+' · Y '+at.y+' · Z '+at.z;
};

function OpeningPortrait({name,hero}:{name:string;hero?:NonNullable<ReturnType<typeof rpgProtagonist>>}) {
 const mark=Array.from(name.trim())[0]||'✦';
 return <span className="code-lab-opening-portrait" aria-hidden="true">
  <span>{mark}</span>
  {hero&&<img src={assetUrl('models/protagonists/'+hero+'.png')} alt="" decoding="async"
   onError={event=>{event.currentTarget.hidden=true;}}/>}
 </span>;
}

export default function CourseOpening({course,world,now,t,viewer}:{course:OpeningCourse;world:World;now:number;t:Translate;viewer:string}) {
 const dialog=useRef<HTMLDialogElement>(null),titleId=useId(),stageId=useId();
 useLayoutEffect(()=>{
  const el=dialog.current;if(!el)return;
  el.showModal();
  return ()=>{if(el.open)el.close();};
 },[]);
 const start=course.startsAt??now, opening=course.openingAt??now, span=Math.max(1,start-opening);
 const progress=Math.min(1,Math.max(0,(now-opening)/span)), frame=progress<.42?'cast':progress<.72?'targets':'goal';
 const roster=Object.keys(course.players), count=roster.length;
 const headings={
  cast:t('今回の参加者','Meet the players','こんかいの さんかしゃ'),
  targets:course.targets.length?t('目標物を集めよう','Your checkpoints','もくひょうを あつめよう'):t('目標物','Checkpoints','もくひょう'),
  goal:course.goal?t('ゴールを目指そう','Your finish','ゴールを めざそう'):t('クリア条件','How to clear','クリアの じょうけん'),
 };
 return <dialog ref={dialog} className="code-lab-opening" data-course-opening={frame} data-course-opening-mode={course.mode}
  aria-labelledby={titleId} aria-describedby={stageId} onCancel={e=>e.preventDefault()}>
  <div className="code-lab-opening-shell">
   <header className="code-lab-opening-header">
    <span className="code-lab-opening-kicker"><Route size={17}/> CODE LAB · {course.mode==='coop'?t('協力','Co-op','きょうりょく'):t('対戦','Race','たいせん')}</span>
    <h2 id={titleId} data-allow-japanese translate="no">{course.title}</h2>
   </header>
   <section className="code-lab-opening-stage" key={frame} aria-labelledby={stageId}>
    <h3 id={stageId}>
     {frame==='cast'?<Users/>:frame==='targets'?<Target/>:<Flag/>}{headings[frame]}
     {frame==='cast'&&<small>{count} {t('人','players','にん')}</small>}
    </h3>
    {frame==='cast'&&<ul className="code-lab-opening-cast" data-compact={count>16} data-featured={count>0&&count<=6} data-opening-count={count}>
     {roster.map(id=>{
      const p=world.players[id], name=p?.name??t('参加者','Player','さんかしゃ');
      const hero=rpgProtagonist(p?.profile,!!p?.hero);
      return <li key={id} data-opening-player data-viewer={id===viewer}>
       <OpeningPortrait name={name} hero={hero}/>
       <span data-allow-japanese translate="no" title={name}>{name}</span>
      </li>;
     })}
    </ul>}
    {frame==='targets'&&(course.targets.length
     ?<><p>{t('クリアに必要な数','Required to clear','クリアに ひつような かず')} <b>{course.required} / {course.targets.length}</b></p>
       <ol className="code-lab-opening-targets">{course.targets.map(({name,cell},i)=><li key={i} title={readablePosition(cell)}>
        <span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>
        <b data-allow-japanese translate="no">{name||t('目標物','Checkpoint','もくひょう')}</b>
       </li>)}</ol></>
     :<p className="code-lab-opening-feature"><Target size={30}/>{t('このコースには集める目標物がありません。','There are no checkpoints to collect on this course.','この コースには あつめる もくひょうは ないよ。')}</p>)}
    {frame==='goal'&&(course.goal
     ?<p className="code-lab-opening-feature code-lab-opening-finish"><span className="code-lab-opening-finish-flag" aria-hidden="true"><Flag/></span><span>{t('到着ゴール','Finish location','ゴールの ばしょ')}<b>{readablePosition(course.goal)}</b></span></p>
     :<p className="code-lab-opening-feature"><Target size={36}/>{course.required>0
      ?t('必要な数の目標物を集めたらクリア！','Collect the required checkpoints to finish!','ひつような もくひょうを あつめたら クリア！')
      :t('このコースには到着ゴールがありません。','This course does not have a finish location.','この コースには ゴールの ばしょは ないよ。')}</p>)}
   </section>
   <footer className="code-lab-opening-footer">
    <span>{t('まもなくスタート','Starting shortly','もうすぐ スタート')}</span>
    <div aria-hidden="true"><i style={{width:progress*100+'%'}}/></div>
   </footer>
  </div>
 </dialog>;
}
