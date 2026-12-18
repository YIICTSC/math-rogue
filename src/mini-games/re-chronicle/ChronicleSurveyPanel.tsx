import {useEffect,useRef,useState} from 'react';
import type {Game} from './simulation';
import {maxChronicleHealth} from './simulation';
import {calibrateSurvey,cycleSurveyMode,loosenSurveyPanel,nearSurveyBench,newSurveySession,reachableSurveyPanel,surveyKit,
 SURVEY_BENCH,triggerSurvey,useSurveyReserve,visibleSurveyPanels} from './chronicleSurveyKit';
import './chronicleSurvey.css';
const labels={
 bench:['余白測量台','よはくそくりょうだい','Survey bench'], calibrate:['測量器を受け取る','そくりょうきを うけとる','Take surveyor'], refill:['予備電池を充電','よびでんちを じゅうでん','Refill cells'],
 ping:['周囲を測る','まわりを はかる','Scan nearby'],open:['封板を開ける','ふうばんを あける','Open loose panel'],
 empty:['近くに反応なし','ちかくに はんのうなし','No nearby response'],echo:['近くに反応あり','ちかくに はんのうあり','Response nearby'],cell:['予備電池を発見','よびでんちを はっけん','Reserve cell found'],kit:['余白測量器','よはくそくりょうき','Margin surveyor'],
 auto:['予備：自動','よび：じどう','Reserve: auto'],manual:['予備：手動','よび：しゅどう','Reserve: manual'],use:['電池で回復','でんちで かいふく','Use cell'],full:['充電完了','じゅうでん かんりょう','Cells charged'],taken:['測量器を獲得','そくりょうきを かくとく','Surveyor acquired'],
} as const;
type Label=keyof typeof labels;
export function ChronicleSurveyPanel({getGame,language='JAPANESE'}:{getGame:()=>Game|undefined;language?:string}){
 const session=useRef(newSurveySession());const [,bump]=useState(0);
 const [feedback,say]=useState<Label|null>(null);
 useEffect(()=>{const id=window.setInterval(()=>{if(!document.hidden)bump(i=>i+1)},130);return()=>window.clearInterval(id)},[]);
 useEffect(()=>{if(!feedback)return;const id=window.setTimeout(()=>say(null),1800);return()=>window.clearTimeout(id)},[feedback]);
 const game=getGame();if(!game)return null;
 const kit=surveyKit(game),bench=nearSurveyBench(game),s=session.current;
 const tr=(k:Label)=>labels[k][language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
 const active=bench||kit.calibrated;
 const pin=(x:number,y:number)=>'translate('+(x-game.camera)+' '+(y-game.cameraY-22)+')';
 const btn=(k:Label,f:()=>void)=> <button type="button" onClick={()=>{f();bump(i=>i+1)}}>{tr(k)}</button>;
 return <>
 <svg className="rc-survey-ink" aria-hidden="true" viewBox={'0 0 '+game.viewWidth+' 360'} preserveAspectRatio="xMidYMid meet">
 {game.progress.room===SURVEY_BENCH.room&&<g transform={pin(SURVEY_BENCH.x,SURVEY_BENCH.y)} stroke="#173847" strokeWidth="2" fill="#a5e3cf"><path d="M-13 12h26v5h-26z M-10 17v5m20-5v5"/><path fill="#ffcf81" d="M-6 11l6-11 6 11z"/><circle cy="7" r="2"/></g>}
 {visibleSurveyPanels(game,s).map(p=><g key={p.id} transform={pin(p.x,p.y)} fill="#293a48" stroke="#ffdf8e" strokeWidth="2"><path d="M-9 0l9-8 9 8-9 8z"/><circle r="2" fill="#ffdf8e"/></g>)}
 </svg>
 {active&&<details className="rc-survey-ui" open={bench?true:undefined}><summary>{tr(bench?'bench':'kit')}</summary><div>
 {bench&&(!kit.calibrated||kit.reserve<kit.opened.length)&&btn(!kit.calibrated?'calibrate':'refill',()=>{const had=kit.calibrated;if(calibrateSurvey(game))say(had?'full':'taken')})}
 {kit.calibrated&&btn('ping',()=>{triggerSurvey(game,s);say(visibleSurveyPanels(game,s).length?'echo':'empty')})}
 {reachableSurveyPanel(game,s)&&btn('open',()=>{if(loosenSurveyPanel(game,s))say('cell')})}
 {kit.opened.length>0&&<>{btn(kit.mode,()=>{cycleSurveyMode(game)})}<span className="rc-survey-count">{kit.reserve}/{kit.opened.length}</span>
 {kit.mode==='manual'&&kit.reserve>0&&game.player.hearts<maxChronicleHealth(game.progress)&&btn('use',()=>{useSurveyReserve(game,maxChronicleHealth(game.progress),'manual')})}</>}
 </div>{feedback&&<output aria-live="polite">{tr(feedback)}</output>}</details>}
 </>;
}
