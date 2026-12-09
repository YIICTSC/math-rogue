import {createPortal} from 'react-dom';
import {Flag,Route,Target,Users} from 'lucide-react';
import type {World} from '../engine';
import type {LabPosition} from './program';
import type {SharedLabCourse} from './sharedCourse';
import {toWorldXYZ} from './worldAxes';
import './courseOpening.css';

export const COURSE_GO_FLASH_MS=700;
export type OpeningCourse=SharedLabCourse;
type Translate=(ja:string,en:string,kana:string)=>string;
const readablePosition=(pos:LabPosition)=>{
 const at=toWorldXYZ(pos);
 return 'X '+at.x+' · Y '+at.y+' · Z '+at.z;
};

export default function CourseOpening({course,world,now,t,viewer}:{course:OpeningCourse;world:World;now:number;t:Translate;viewer:string}) {
 if(typeof course.startsAt!=='number'||typeof course.openingAt!=='number')return null;
 const ratio=(now-course.openingAt)/Math.max(1,course.startsAt-course.openingAt);
 const shot=ratio<.25?'aerial':ratio<.51?'cast':ratio<.70?'targets':ratio<.85?'goal':ratio<1?'ready':'go';
 const roster=Object.keys(course.players);
 const shownPlayers=[viewer,...roster.filter(id=>id!==viewer)].slice(0,3);
 const extra=Math.max(0,roster.length-shownPlayers.length);
 const mode=course.mode==='coop'?t('協力','Co-op','きょうりょく'):t('対戦','Race','たいせん');
 const frame={
  aerial:{icon:Route,title:t('コース全景','Course overview','コースの ぜんけい')},
  cast:{icon:Users,title:t('参加者','Players','さんかしゃ')},
  targets:{icon:Target,title:course.building?t('建築のお題','Build challenge','けんちくの おだい'):t('目標物','Checkpoints','もくひょう')},
  goal:{icon:Flag,title:course.goal?t('ゴール','Finish','ゴール'):t('クリア条件','How to clear','クリアの じょうけん')},
  ready:null,go:null,
 }[shot];
 const Icon=frame?.icon;
 const building=course.building;
 return createPortal(<div className="code-lab-opening" data-course-opening={shot} data-course-opening-mode={course.mode} onContextMenu={event=>{if(shot!=='go')event.preventDefault();}}>
  {shot!=='go'&&<div aria-hidden="true" className="code-lab-opening-top"><Route size={14}/> CODE LAB <span>· {mode}</span></div>}
  {frame&&Icon&&<div className="code-lab-opening-bottom" key={shot}>
   <div className="code-lab-opening-label"><Icon size={16}/><b>{frame.title}</b>{shot==='cast'&&<span>{roster.length} {t('人','players','にん')}</span>}</div>
   {shot==='aerial'&&<strong translate="no" data-allow-japanese>{course.title}</strong>}
   {shot==='cast'&&<div className="code-lab-opening-strip">
    {shownPlayers.map(id=><span key={id} data-opening-player title={world.players[id]?.name} translate="no" data-allow-japanese>
     {world.players[id]?.name??t('参加者','Player','さんかしゃ')}</span>)}
    {extra>0&&<b aria-label={t('ほか','More','ほか')+' '+extra}>+{extra}</b>}
   </div>}
   {shot==='targets'&&building&&<strong>{building.width} × {building.depth} × {building.height} {t('ブロックの建物を建てよう','Build a structure','ブロックの たてものを たてよう')}</strong>}
   {shot==='targets'&&(course.targets.length?<div className="code-lab-opening-strip">
    <b>{course.required}/{course.targets.length}</b>
    {course.targets.slice(0,3).map(({name},i)=><span key={i} title={name} translate="no" data-allow-japanese>{name||t('目標物','Checkpoint','もくひょう')}</span>)}
    {course.targets.length>3&&<b>+{course.targets.length-3}</b>}
   </div>:!building&&<span>{t('目標物なし','No checkpoints','もくひょう なし')}</span>)}
   {shot==='goal'&&<span>{course.goal?readablePosition(course.goal):building
    ?t('指定どおりに建築を完成させよう','Complete the building to clear','おだいの たてものを つくろう！')
    :course.required>0
    ?t('必要な目標物を集めればクリア','Collect the required checkpoints','ひつような もくひょうを あつめる')
    :t('到着ゴールなし','No finish location','ゴール なし')}</span>}
  </div>}
  {shot==='ready'&&<div className="code-lab-opening-bottom" aria-hidden="true"/>}
  {(shot==='ready'||shot==='go')&&<div key={shot} className="code-lab-opening-start" role="status"
   aria-label={shot==='ready'?t('まもなくスタート','Ready','もうすぐ スタート'):t('スタート！','Go!','スタート！')}>
   {shot==='ready'?'READY':'GO!'}</div>}
 </div>,document.body);
}
