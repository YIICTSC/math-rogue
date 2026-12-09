import React, {useEffect,useState} from 'react';
import CourseOpening,{type OpeningCourse} from './CourseOpening';
import type { Adventurer, World } from '../engine';
import { sandboxHost } from '../sandboxAccess';
import type { LabAction } from './authority';
import { courseHits, nearbyCourseNpc } from './sharedCourse';

export default function CourseHud({world,player,course,now,t,send}:{
  world:World;player:Adventurer;course:OpeningCourse;now:number;
  t:(ja:string,en:string,kana:string)=>string;send:(action:LabAction)=>void;
}) {
  const active=player.realm?.id===course.realm, id=player.id, entered=Object.hasOwn(course.players,id);
  const start=course.startsAt, opening=course.openingAt;
  const track=active&&entered&&course.phase==='running'&&typeof opening==='number'&&typeof start==='number'&&opening<start;
  const [tick,setTick]=useState(Date.now);
  useEffect(()=>{
    if(!track||!start||Date.now()>=start)return;
    const timer=window.setInterval(()=>{
      const time=Date.now();setTick(time);if(time>=start)window.clearInterval(timer);
    },50);
    return ()=>window.clearInterval(timer);
  },[track,start]);
  const wall=Math.max(now,tick,Date.now());
  if(track&&start!==undefined&&wall<start)return <CourseOpening course={course} world={world} now={wall} t={t} viewer={id}/>;
  const manage=course.owner===id||sandboxHost(world,id);
  const roster=Object.entries(course.players);
  const npcIndex=active?nearbyCourseNpc(world,player,course):-1;
  const npc=course.npcs?.[npcIndex], dialogue=npc&&course.players[id]?.dialogue===npcIndex;
  const seconds=Math.max(0,Math.ceil(((course.endsAt??now)-(track?wall:now))/1000));
  const score=courseHits(course,id).length;
  const mode=course.mode==='coop'?t('協力','Co-op','きょうりょく'):t('対戦','Race','たいせん');
  const results=roster.slice().sort(([,a],[,b])=>(a.finishedAt??Infinity)-(b.finishedAt??Infinity)||b.hits.length-a.hits.length);
  return <details className="rpg-code-lab-course" key={course.id}>
    <summary><span data-allow-japanese translate="no">{course.title}</span> · {mode} {course.phase==='running'?entered?('★ '+score+' · '+seconds+' s'):seconds+' s':
      course.phase==='lobby'?t('募集中','Open','ぼしゅうちゅう'):t('結果','Results','けっか')}</summary>
    <section>
      {course.phase==='lobby'&&<span>{roster.length} {t('人参加','joined','にん さんか')}</span>}
      {course.phase==='running'&&entered&&<span>★ {score} / {course.required} · {seconds} s</span>}
      {course.phase==='finished'&&course.mode==='coop'&&<strong>
        {course.won?t('全員でクリア！','Course cleared together!','みんなで クリア！'):t('時間切れ','Time ran out','じかんぎれ')}
      </strong>}
      {course.phase==='finished'&&course.mode==='race'&&<ol className="rpg-code-lab-course-results">
        {results.map(([id,row])=><li key={id}><span data-allow-japanese translate="no">
          {world.players[id]?.name??t('退室した参加者','Player left','へやを でた ひと')}
          </span> · ★ {row.hits.length}
          {row.finishedAt?(' · '+Math.max(0,Math.round((row.finishedAt-(start??course.endsAt!-course.duration*1000))/1000))+' s'):''}</li>)}
      </ol>}
      <div>
        {course.phase==='lobby'&&active&&!entered&&<button disabled={world.codeLabClass?.paused}
          onClick={()=>send({type:'code-lab',command:'course-join',course:course.id})}>{t('参加','Join','さんか')}</button>}
        {entered&&course.phase!=='finished'&&<button onClick={()=>send({type:'code-lab',command:'course-leave',course:course.id})}>
          {t('参加をやめる','Leave course','さんかを やめる')}</button>}
        {manage&&course.phase==='lobby'&&<button disabled={!active||!roster.length||world.codeLabClass?.paused}
          onClick={()=>send({type:'code-lab',command:'course-start',course:course.id})}>{t('全員で開始','Start course','みんなで はじめる')}</button>}
        {npc&&!dialogue&&<button onClick={()=>send({type:'code-lab',command:'course-talk',course:course.id,npc:npcIndex})}>
          {t('話す','Speak','はなす')} · <span data-allow-japanese translate="no">{npc.name}</span></button>}
        {manage&&<button onClick={()=>send({type:'code-lab',command:'course-close',course:course.id})}>
          {t('公開を終了','Close course','こうかいを おえる')}</button>}
      </div>
      {dialogue&&<p role="status" data-allow-japanese translate="no"><b>{npc.name}</b>　{npc.dialogue}</p>}
    </section>
  </details>;
}
