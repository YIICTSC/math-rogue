import React, {useEffect,useState} from 'react';
import CourseOpening,{COURSE_GO_FLASH_MS,type OpeningCourse} from './CourseOpening';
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
    if(!track||start===undefined)return;
    const stop=start+COURSE_GO_FLASH_MS;
    if(Date.now()>=stop)return;
    const refresh=()=>setTick(Date.now());
    const interval=window.setInterval(refresh,45);
    const begin=window.setTimeout(refresh,Math.max(0,start-Date.now()));
    const finish=window.setTimeout(()=>{
      window.clearInterval(interval);refresh();
    },Math.max(0,stop-Date.now()));
    return ()=>{window.clearInterval(interval);window.clearTimeout(begin);window.clearTimeout(finish);};
  },[track,start]);
  const wall=Math.max(now,tick,Date.now());
  const showOpening=track&&start!==undefined&&wall<start+COURSE_GO_FLASH_MS;
  const openingView=showOpening?<CourseOpening course={course} world={world} now={wall} t={t} viewer={id}/>:null;
  if(showOpening&&wall<start)return openingView;
  const manage=course.owner===id||sandboxHost(world,id);
  const roster=Object.entries(course.players);
  const npcIndex=active?nearbyCourseNpc(world,player,course):-1;
  const npc=course.npcs?.[npcIndex], dialogue=npc&&course.players[id]?.dialogue===npcIndex;
  const seconds=Math.max(0,Math.ceil(((course.endsAt??now)-(track?wall:now))/1000));
  const score=courseHits(course,id).length;
  const building=course.building, progress=course.buildingProgress;
  const progressText=building?(progress
    ? t('建築','Build','けんちく')+' '+progress.placed+'/'+progress.required
    : t('建築','Build','けんちく')):'★ '+score;
  const mode=course.mode==='coop'?t('協力','Co-op','きょうりょく'):t('対戦','Race','たいせん');
  const results=roster.slice().sort(([,a],[,b])=>(a.finishedAt??Infinity)-(b.finishedAt??Infinity)||b.hits.length-a.hits.length);
  return <>{openingView}<details className="rpg-code-lab-course" key={course.id}>
    <summary><span data-allow-japanese translate="no">{course.title}</span> · {mode} {course.phase==='running'?entered?(progressText+' · '+seconds+' s'):seconds+' s':
      course.phase==='lobby'?t('募集中','Open','ぼしゅうちゅう'):t('結果','Results','けっか')}</summary>
    <section>
      {course.phase==='lobby'&&<span>{roster.length} {t('人参加','joined','にん さんか')}</span>}
      {course.phase==='lobby'&&manage&&active&&<label>{t('素材','Materials','そざい')}
        <select aria-label={t('共同ゲームの素材','Course materials','みんなの ゲームの そざい')} value={course.materials??''}
          disabled={world.codeLabClass?.paused} onChange={event=>{
            const materials=event.currentTarget.value;
            if(materials==='gather'||materials==='infinite')send({type:'code-lab',command:'course-materials',course:course.id,materials});
          }}>
          {course.materials===undefined&&<option value="" disabled>{t('ワールドの設定','World default','せかいの せってい')}</option>}
          <option value="gather">{t('現地調達','Gather on site','げんちで あつめる')}</option>
          <option value="infinite">{t('無限','Unlimited','むげん')}</option>
        </select>
      </label>}
      {course.materials&&<span data-course-materials={course.materials}>
        {course.materials==='gather'?t('素材は現地調達','Gather materials on site','そざいは げんちで あつめる'):t('このゲーム中は素材無限','Unlimited materials in this game','この ゲームでは そざいが むげん')}
      </span>}
      {building&&<p data-course-building-goal>
        <strong>{building.width} × {building.depth} × {building.height}</strong> {t('ブロックの建物','block building','ブロックの たてもの')} · {t('幅 × 奥行き × 高さ','width × depth × height','はば × おくゆき × たかさ')}<br/>
        {t('床と屋根をすべて作り、壁は各面を6割以上。扉や窓を作って、中を空けても大丈夫。','Build the full floor and roof and at least 60% of each wall. Doors, windows and a hollow interior are allowed.','ゆかと やねを ぜんぶ、かべは それぞれ 6わり いじょう。とびらや まどを つけて、なかは あけても いいよ。')}
      </p>}
      {course.phase==='running'&&entered&&<span>{building?progressText+' · ':''}
        {(!building||course.targets.length>0)&&<>★ {score} / {course.required} · </>}{seconds} s</span>}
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
  </details></>;
}
