import React,{useLayoutEffect,useRef,useState} from 'react';
import {GameMode,type LanguageMode} from '../../types';
import {IslandProblemPicker,type IslandProblemChoice} from './IslandLearning';
import {ISLAND_MISSIONS, ISLAND_MISSION_IDS, MISSION_BONUS_ENERGY, islandMissionsForLocation, modeMatchesIslandMission,
 type IslandMissionId, type IslandMissionLedger} from './islandLearningMissionRules';
import './islandLearningMissions.css';

const subjects={
 math:['算数','Math','さんすう'],language:['国語','Language arts','こくご'],
 science:['生活・理科','Science','せいかつ・りか'],social:['社会','Social studies','しゃかい'],
 english:['英語','English','えいご'],
} as const;
type MissionSubject=keyof typeof subjects;
const subjectOrder=['math','language','science','social','english'] as const;

export function IslandLearningMissions({lang,ledger,enabled,onSelect,location}:{lang:0|1|2;ledger?:IslandMissionLedger;enabled:boolean;location?:string;onSelect:(id:IslandMissionId)=>void}) {
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const done=ledger?.completed??[];
 const [subject,selectSubject]=useState<MissionSubject>('math');
 const available=location?islandMissionsForLocation(location):ISLAND_MISSION_IDS;
 if(!available.length)return null;
 const shown=location?available:available.filter(id=>ISLAND_MISSIONS[id].subject===subject);
 return <details className="island-missions" data-island-missions>
  <summary>{(location?L('この場所の学び','Learn about this place','この ばしょの まなび'):L('島の学びミッション','Island learning missions','しまの まなび ミッション'))} · {available.filter(id=>done.includes(id)).length}/{available.length}</summary>
  <p>{L('好きなテーマを選んで、学習ローグの問題に挑戦。初回の正解には島のエネルギーボーナスがあります。','Choose a theme and answer a Learning Rogue question. The first correct answer earns bonus island energy.','すきな テーマで もんだいに ちょうせん。さいしょの せいかいで しまの エネルギーが ふえるよ。')}</p>
  {!enabled&&<p>{L('配信課題の途中では、課題の問題を優先します。','Finish your assigned work before starting a mission.','くばられた かだいが おわったら ミッションを あそべるよ。')}</p>}
  {!location&&<div className="island-mission-subjects" role="group" aria-label={L('教科で切り替え','Choose subject','きょうかを きりかえ')}>
   {subjectOrder.map(id=><button key={id} type="button" aria-pressed={subject===id} onClick={()=>selectSubject(id)}>{subjects[id][lang]}</button>)}
  </div>}
  <ul>
   {shown.map(id=>{const item=ISLAND_MISSIONS[id],completed=done.includes(id);return <li key={id} data-island-mission={id} data-complete={completed}>
    <strong>{subjects[item.subject][lang]} · {item.title[lang]}</strong>
    <p>{item.clue[lang]}</p>
    <button disabled={!enabled} type="button" onClick={()=>onSelect(id)}>{completed?L('もう一度','Play again','もういちど'):L('問題を選ぶ','Choose a unit','もんだいを えらぶ')}</button>
    <small>{completed?L('達成済み','Completed','たっせいずみ'):L(`初回 +${MISSION_BONUS_ENERGY} エネルギー`,`First clear +${MISSION_BONUS_ENERGY} energy`,`はじめて +${MISSION_BONUS_ENERGY} エネルギー`)}</small>
   </li>;})}
  </ul>
 </details>;
}

export function IslandLearningShowcase({lang,ledger}:{lang:0|1|2;ledger?:IslandMissionLedger}) {
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang],done=ledger?.completed??[];
 return <details className="island-missions island-mission-showcase" data-island-mission-showcase>
  <summary>{L('島の学びギャラリー','Island learning gallery','しまの まなび ギャラリー')} · {done.length}/{ISLAND_MISSION_IDS.length}</summary>
  <p>{L('自分の島にだけ残る学びの展示です。','This exhibit is saved on your island only.','じぶんの しまだけに のこる てんじです。')}</p>
  {done.length===0?<p>{L('島の掲示板で学びミッションを達成すると、ここに記録が並びます。','Complete missions at the island board to fill the gallery.','しまの けいじばんで ミッションを クリアすると、ここに ならぶよ。')}</p>:
   <ul>{done.map(id=>{const mission=ISLAND_MISSIONS[id];return <li key={id} data-showcase-mission={id} data-complete>
    <small>{subjects[mission.subject][lang]}</small><strong> ✓ {mission.title[lang]}</strong><p>{mission.clue[lang]}</p>
   </li>;})}</ul>}
 </details>;
}

export function IslandMissionPicker({id,lang,languageMode,modeCorrectCounts,modeMasteryMap,onChoose,onClose}:{
 id:IslandMissionId;lang:0|1|2;languageMode:LanguageMode;modeCorrectCounts?:Record<string,number>;modeMasteryMap?:Record<string,boolean>;
 onChoose:(choice:IslandProblemChoice)=>void;onClose:()=>void;
}) {
 const ref=useRef<HTMLDialogElement>(null),[mismatch,setMismatch]=useState(false);
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang],item=ISLAND_MISSIONS[id];
 useLayoutEffect(()=>{const el=ref.current;if(!el)return;el.showModal();return()=>{if(el.open)el.close();};},[]);
 return <dialog ref={ref} className="island-study island-mission-picker" data-island-mission-picker aria-label={item.title[lang]} onCancel={event=>{event.preventDefault();onClose();}}>
  <header><button type="button" autoFocus onClick={onClose}>{L('戻る','Back','もどる')}</button><strong>{item.title[lang]}</strong></header>
  <p>{L('教科を選んでください：','Choose this subject: ','きょうかを えらんでね：')}{subjects[item.subject][lang]}</p>
  {mismatch&&<p role="status">{L('このミッションに合う教科の単元を選んでください。','Choose a unit from this mission’s subject.','この ミッションに あう きょうかの たんげんを えらぼう。')}</p>}
  {lang===1&&item.subject==='english'?<div className="island-mission-direct"><p>Choose an English practice level.</p>
    {([GameMode.ENGLISH_G3_1,GameMode.ENGLISH_G4_1,GameMode.ENGLISH_G5_1,GameMode.ENGLISH_G6_1,GameMode.ENGLISH_G7_1,GameMode.ENGLISH_G8_1,GameMode.ENGLISH_G9_1]).map((mode,i)=>
     <button key={mode} type="button" onClick={()=>onChoose({mode})}>Grade {i+3}</button>)}
   </div>:<IslandProblemPicker languageMode={languageMode} modeCorrectCounts={modeCorrectCounts} modeMasteryMap={modeMasteryMap} onBack={onClose}
   onChoose={choice=>{
    if(!modeMatchesIslandMission(id,choice.mode)||choice.modePool?.some(mode=>!modeMatchesIslandMission(id,mode))){setMismatch(true);return;}
    onChoose(choice);
   }}/>}
 </dialog>;
}
