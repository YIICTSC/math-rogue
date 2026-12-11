import React,{useEffect,useState} from 'react';
import './earthCourseSamples.css';
import type {World} from '../engine';
import type {LabAction} from './authority';
import {buildEarthCourseSample,EARTH_COURSE_SAMPLES,hasEarthCourseSamples,type EarthCourseSample} from './earthCourseSamples';

export function EarthCourseSamplePanel({world,selfId,online,materials,t,send,onClose}:{
 world:World;selfId:string;online:boolean;materials:'gather'|'infinite';t:(ja:string,en:string,kana:string)=>string;
 send:(action:LabAction)=>void;onClose:()=>void;
}){
 const [pending,setPending]=useState<{previous?:string;time:number}>();
 const [failed,setFailed]=useState(false);
 const course=world.codeLabCourse;
 useEffect(()=>{
  if(!pending)return;
  if(course&&course.owner===selfId&&course.id!==pending.previous){setPending(undefined);onClose();return;}
  const timer=setTimeout(()=>{setPending(undefined);setFailed(true);},Math.max(0,pending.time+5000-Date.now()));
  return ()=>clearTimeout(timer);
 },[pending,course?.id,course?.owner,selfId,onClose]);
 if(!hasEarthCourseSamples(world))return null;
 const player=world.players[selfId];
 const busy=!!course&&course.phase!=='finished';
 const language=Number(t('0','1','2')) as 0|1|2;
 const tReady=!!player&&!!buildEarthCourseSample(world,player,'coop',0,language);
 const start=(sample:EarthCourseSample)=>{
  setFailed(false);setPending({previous:course?.id,time:Date.now()});
  send({type:'code-lab',command:'course-sample',sample,solo:!online,language,materials});
 };
 return <fieldset className="code-lab-earth-samples">
  <legend>{t('地球ワールドの見本ゲーム','Earth World sample games','ちきゅうワールドの みほんゲーム')}</legend>
  <p>{online?t('現在地の近くでコースを作り、仲間の参加を待ちます。','Make a course nearby and wait for friends to join.','いま いる ばしょの ちかくで、なかまを まつよ。'):
   t('現在地の近くで一人でお試し。開始時に地形や持ち物は変わりません。','Try it solo nearby without resetting the terrain or your items.','ひとりで おためし。はじめる ときに じめんや もちものは かわらないよ。')}</p>
  {(['race','coop'] as const).map(id=><button key={id} type="button" disabled={busy||!tReady||!!pending} onClick={()=>start(id)}>
   {EARTH_COURSE_SAMPLES[id].title[language]} · {online?t('仲間を募集','Invite the room','なかまを ぼしゅう'):t('一人で試す','Try solo','ひとりで ためす')}
  </button>)}
  {!busy&&!tReady&&<p>{t('車や飛行から降り、近くに歩ける広い陸地がある場所で試してください。','Get out of your vehicle or land, then try near an open area you can walk on.','くるまや そらから おりて、ひろい りくで ためしてね。')}</p>}
  {failed&&<p role="status">{t('見本を始められませんでした。場所と接続を確認してください。','Could not start the sample. Check your location and connection.','はじめられなかったよ。ばしょと つうしんを たしかめてね。')}</p>}
 </fieldset>;
}
