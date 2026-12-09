import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {answerIslandLearningBoard,islandLearningBoardKey,ISLAND_LEARNING_QUESTIONS,ISLAND_LEARNING_TOPICS,loadIslandLearningBoard,
 type IslandLearningIdentity,type IslandLearningTopic,type LearningBoardAnswerResult} from './islandLearningBoardData';
import {IslandBoardDesign} from './IslandBoardDesign';
import './islandLearningBoard.css';

type Props={identity:IslandLearningIdentity;lang:0|1|2;visual?:ReactNode;onClose?:()=>void};
const read=(identity:IslandLearningIdentity)=>{
 try{return loadIslandLearningBoard(window.localStorage,identity);}
 catch{return {code:'unavailable',raw:null,completed:[]} as const;}
};
export function IslandLearningBoard(props:Props){
 return <LearningBoardBody key={islandLearningBoardKey(props.identity)} {...props}/>;
}
function LearningBoardBody({identity,lang,visual,onClose}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const id=useId(),heading=useRef<HTMLHeadingElement>(null),question=useRef<HTMLLegendElement>(null);
 const firstRender=useRef(true);
 const [progress,setProgress]=useState(()=>read(identity));
 const [topic,setTopic]=useState<IslandLearningTopic>('math'),[choice,setChoice]=useState<number|null>(null);
 const [result,setResult]=useState<LearningBoardAnswerResult['code']|null>(null);
 const item=ISLAND_LEARNING_QUESTIONS[topic];
 useEffect(()=>{heading.current?.focus();},[]);
 useEffect(()=>{if(firstRender.current){firstRender.current=false;return;}question.current?.focus();},[topic]);
 const choose=(next:IslandLearningTopic)=>{
  if(next!==topic){setTopic(next);setChoice(null);setResult(null);}
 };
 const retry=()=>{
  if(result==='stale')setProgress(read(identity));
  if(result!=='save-failed'&&result!=='stale')setChoice(null);
  setResult(null);question.current?.focus();
 };
 const submit=()=>{
  if(choice===null||result)return;
  if(choice!==item.correct){setResult('incorrect');return;}
  try{
   const response=answerIslandLearningBoard(window.localStorage,identity,topic,choice,progress.raw);
   if('progress' in response)setProgress(response.progress);
   setResult(response.code);
  }catch{setResult('save-failed');}
 };
 const reason=result==='incorrect'?item.hint[lang]:result&&result!=='invalid'?item.reason[lang]:'';
 return <section className="island-learning-board" data-island-learning-board aria-labelledby={id}>
  <header className="island-learning-heading">
   <h3 id={id} ref={heading} tabIndex={-1}>{L('島のまなび掲示板','Island learning board','しまの まなび けいじばん')}</h3>
   {onClose&&<button type="button" data-island-learning-close onClick={onClose}>{L('閉じる','Close','とじる')}</button>}
  </header>
  <p>{L('島の暮らしにちなんだ5問。ここでの正解は島にだけ残ります。エネルギーを補充するには、外の「問題」ボタンを使ってください。',
   'Try five questions about island life. Correct answers are recorded only on this island. To recharge energy, use Study outside this board.',
   'しまの くらしに ちなんだ 5もん。せいかいは この しまだけに のこるよ。エネルギーを もどすには、そとの「もんだい」ボタンを つかってね。')}</p>
  {visual&&<div className="island-learning-visual">{visual}</div>}
  <IslandBoardDesign identity={identity} lang={lang}/>
  <div role="group" className="island-learning-topics" aria-label={L('教科','Subjects','きょうか')}>
   {ISLAND_LEARNING_TOPICS.map(t=><button type="button" key={t} data-island-learning-topic={t}
    data-island-learning-complete={progress.completed.includes(t)} aria-pressed={topic===t} onClick={()=>choose(t)}>
    {ISLAND_LEARNING_QUESTIONS[t].label[lang]}{progress.completed.includes(t)&&
     <span aria-label={L('正解済み','Completed','せいかいずみ')}> ✓</span>}
   </button>)}
  </div>
  <p data-island-learning-progress={progress.completed.length}>{L('正解した教科','Subjects completed','せいかいした きょうか')} {progress.completed.length} / {ISLAND_LEARNING_TOPICS.length}</p>
  {progress.code==='damaged'&&<p role="status" data-island-learning-storage="damaged">{L('前の記録を読み込めません。元の記録は上書きしません。',
   'The previous record could not be read. It will not be overwritten.','まえの きろくを よめないよ。もとの きろくは うわがき しないよ。')}</p>}
  <fieldset className="island-learning-choices" disabled={Boolean(result)}>
   <legend ref={question} tabIndex={-1}>{item.prompt[lang]}</legend>
   {item.choices.map((label,index)=><label key={index}><input type="radio" name={id+'-choice'} data-island-learning-choice={index}
    checked={choice===index} onChange={()=>setChoice(index)}/>{label[lang]}</label>)}
  </fieldset>
  {!result&&<button type="button" data-island-learning-submit disabled={choice===null}
   onClick={submit}>{L('答え合わせ','Check answer','こたえあわせ')}</button>}
  {result&&<section className="island-learning-feedback" data-island-learning-result={result} role="status">
   <strong>{result==='correct'?L('正解！ この島に記録しました。','Correct! Saved on this island.','せいかい！ この しまに きろくしたよ。'):
    result==='incorrect'?L('もう一度考えてみよう。','Give it another try.','もういちど かんがえてみよう。'):
    result==='stale'?L('正解ですが、別の画面で記録が更新されました。最新の記録を読み直してから保存できます。',
     'Correct, but another tab updated the record. Reload the latest progress and try saving again.','せいかいだけど、べつの がめんで きろくが かわったよ。いまの きろくを よみなおしてね。'):
    result==='damaged'?L('正解ですが、古い記録は壊れています。元の記録は変えていません。',
     'Correct, but the old record is damaged. It has not been changed.','せいかいだけど、まえの きろくが こわれているよ。もとの きろくは かえていないよ。'):
    L('正解ですが、保存できませんでした。','Correct, but it could not be saved.','せいかいだけど、ほぞん できなかったよ。')}</strong>
   {reason&&<p>{reason}</p>}
  </section>}
  {result&&<button type="button" data-island-learning-retry onClick={retry}>{result==='stale'?
   L('記録を読み直す','Reload progress','きろくを よみなおす'):result==='save-failed'?L('保存を試し直す','Try saving again','もういちど ほぞんする'):
   L('もう一度','Try again','もういちど')}</button>}
 </section>;
}
