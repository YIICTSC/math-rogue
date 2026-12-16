import {useState} from 'react';
import type {LanternBlock,LanternPreview} from './islandLanternProgram';
import './islandCodeWorkshop.css';
export function IslandLanternProgramPanel({lang,preview,apply}:{lang:0|1|2;preview:(program:readonly LanternBlock[])=>LanternPreview;apply:(program:readonly LanternBlock[],token:string)=>boolean}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [program,setProgram]=useState<LanternBlock[]>([]),[plan,setPlan]=useState<LanternPreview>(),[result,setResult]=useState<boolean>();
 const label=(id:LanternBlock)=>id==='ifNight'?L('もし夜なら','If it is night','もし よるなら'):L('点灯する','Turn on','あかりを つける');
 const reset=(list:LanternBlock[])=>{setProgram(list);setPlan(undefined);setResult(undefined);};
 return <details className="island-code-workshop" data-lantern-program>
  <summary>{L('ランタンの条件プログラム','Lantern condition program','ランタンの じょうけん プログラム')}</summary>
  <p>{L('島が夜（20時〜翌朝5時前）なら、このランタンを点灯します。予約ではなく、確認したときだけ判定します。','Turn on this lantern at night (8 pm to before 5 am). The condition is checked only when you confirm, not on a schedule.','よる（20じから あさ5じの まえ）なら、この ランタンが ひかるよ。かくにんした ときだけ しらべるよ。')}</p>
  <div className="island-code-buttons">
   {(['ifNight','turnOn'] as const).map(id=><button type="button" key={id} data-lantern-add={id} disabled={program.includes(id)} onClick={()=>reset([...program,id])}>{label(id)}</button>)}
  </div>
  <p>{program.map(label).join(' → ')}</p>
  <div className="island-code-buttons">
   <button type="button" data-lantern-preview disabled={program.length!==2} onClick={()=>{setPlan(preview(program));setResult(undefined);}}>{L('実行内容を見る','Preview the action','うごきを みる')}</button>
   <button type="button" disabled={!program.length} onClick={()=>reset([])}>{L('やり直す','Reset','やりなおす')}</button>
  </div>
  {plan?.code==='ready'&&<div data-lantern-confirm>
   <p>{L('夜なので、選んだランタン1つを点灯します。エネルギー消費はありません。','It is night. Only the selected lantern will turn on. No energy is spent.','よるなので、えらんだ ランタン ひとつを つけるよ。エネルギーは へらないよ。')}</p>
   <div className="island-code-buttons">
    <button type="button" data-lantern-apply onClick={()=>{setResult(apply(program,plan.token));setPlan(undefined);}}>{L('点灯して保存','Turn on and save','つけて ほぞん')}</button>
    <button type="button" data-lantern-cancel onClick={()=>setPlan(undefined)}>{L('キャンセル','Cancel','やめる')}</button>
   </div>
  </div>}
  {plan&&plan.code!=='ready'&&<p role="status" data-lantern-program-result={plan.code}>{plan.code==='daylight'?L('まだ明るいので点灯しません。','It is daytime, so nothing will turn on.','まだ あかるいので つけないよ。'):plan.code==='lit'?L('すでに点灯しています。','It is already on.','もう ついているよ。'):L('条件を先に置き、近くのランタンを選んでください。','Put the condition first and select a nearby lantern.','じょうけんを さきに おいて、ちかくの ランタンを えらぼう。')}</p>}
  {result!==undefined&&<p role="status" data-lantern-program-result={result?'saved':'failed'}>{result?L('点灯して保存しました。','Lantern turned on and saved.','つけて ほぞんしたよ。'):L('点灯できませんでした。状態を確認して、もう一度試してください。','Nothing changed. Recheck the conditions and try again.','あかりは そのまま。ようすを たしかめて もういちど ためしてね。')}</p>}
 </details>;
}
