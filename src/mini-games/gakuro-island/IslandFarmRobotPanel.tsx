import {useState} from 'react';
import type {FarmRobotBlock} from './islandFarmRobot';
import './islandCodeWorkshop.css';

type Preview={code:'ready';token:string;energy:number}|{code:'not-programmed'|'no-energy'|'unavailable'|'stale'};
export function IslandFarmRobotPanel({lang,crop,preview,apply}:{lang:0|1|2;crop:string;
 preview:(list:readonly FarmRobotBlock[])=>Preview;apply:(list:readonly FarmRobotBlock[],token:string)=>'saved'|'failed'|'stale'}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [program,setProgram]=useState<FarmRobotBlock[]>([]);
 const [plan,setPlan]=useState<Preview|null>(null);
 const [status,setStatus]=useState<'saved'|'failed'|'stale'>();
 const set=(next:FarmRobotBlock[])=>{setProgram(next);setPlan(null);setStatus(undefined);};
 const label=(id:FarmRobotBlock)=>id==='ifDry'?L('もし土が乾いていたら','If the soil is dry','もし つちが かわいていたら'):L('この区画に水をやる','Water this plot','この くかくに みずを やる');
 return <details className="island-code-workshop" data-island-farm-robot>
  <summary>{L('水やりロボット','Watering robot','みずやり ロボット')}</summary>
  <p>{L('条件と動作を順に組み、この区画だけに命令を出せます。確認するまで何も消費しません。','Put a condition before the action. Only this plot is affected, and nothing is spent until you confirm.','じょうけんを さきに おこう。うごくのは この くかくだけ。かくにんするまで なにも へらないよ。')}</p>
  <div className="island-code-buttons">
   {(['ifDry','water'] as const).map(id=><button type="button" key={id} data-farm-robot-add={id} disabled={program.length>=2||program.includes(id)} onClick={()=>set([...program,id])}>{label(id)}</button>)}
  </div>
  <p data-farm-robot-program>{program.map(label).join(' → ')}</p>
  <div className="island-code-buttons">
   <button type="button" data-farm-robot-preview disabled={program.length!==2} onClick={()=>{setPlan(preview(program));setStatus(undefined);}}>{L('実行内容を見る','Preview the action','うごきを みる')}</button>
   <button type="button" data-farm-robot-clear disabled={!program.length} onClick={()=>set([])}>{L('やり直す','Reset','やりなおす')}</button>
  </div>
  {plan?.code==='ready'&&<div data-farm-robot-confirm>
   <p>{L(`対象：${crop} 1区画。通常と同じエネルギー ${plan.energy} を使います。`,`Target: one ${crop} plot. Uses ${plan.energy} energy, the same as watering by hand.`,`たいしょう：${crop} 1くかく。いつもと おなじ エネルギー ${plan.energy} を つかうよ。`)}</p>
   <div className="island-code-buttons">
    <button type="button" data-farm-robot-apply onClick={()=>{const outcome=apply(program,plan.token);setStatus(outcome);if(outcome!=='failed')setPlan(null);}}>{L('実行して保存','Run and save','うごかして ほぞん')}</button>
    <button type="button" data-farm-robot-cancel onClick={()=>{setPlan(null);setStatus(undefined);}}>{L('キャンセル','Cancel','やめる')}</button>
   </div>
  </div>}
  {plan&&plan.code!=='ready'&&<p role="status" data-farm-robot-status={plan.code}>{plan.code==='not-programmed'
   ?L('「もし土が乾いていたら」を先に置こう。','Put “If the soil is dry” first.','「もし つちが かわいていたら」を さきに おこう。'):plan.code==='no-energy'
   ?L('エネルギーが足りません。','Not enough energy.','エネルギーが たりないよ。')
   :L('この区画は今、水やりできません。','This plot cannot be watered now.','いまは この くかくに みずを やれないよ。')}</p>}
  {status&&<p role="status" data-farm-robot-status={status}>{status==='saved'?L('ロボットが水をやり、保存しました。','The robot watered the crop. Saved.','ロボットが みずを やって ほぞんしたよ。'):status==='stale'?L('畑の状態が変わりました。もう一度確認してください。','The plot changed. Preview it again.','はたけが かわったよ。もういちど かくにんしてね。'):L('保存できなかったため、水やりも消費もしていません。','Saving failed. No water or energy was used.','ほぞんに しっぱいしたよ。みずも エネルギーも へっていないよ。')}</p>}
 </details>;
}
