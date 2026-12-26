import {useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import {assetUrl} from '../../utils/assetPaths';
import type {LanguageMode} from '../../types';
import {tutorialHosts,type TutorialHostId} from '../card-club/tutorialHosts';
import {primeTutorialVoice,useTutorialVoice} from '../card-club/useTutorialVoice';
import {TABLE_GAMES} from './catalog';
import {traditionalGuideStories,traditionalGuideSpoken,type GuideText,type GuideRow} from './guideContent';
import type {TableGame} from './model';
import {pipPositions} from './Pieces';
import '../card-club/cardClubTutorial.css';
import './traditionalConversationGuide.css';

const ui={
 label:['会話で遊び方を覚える','Learn through conversation','かいわで あそびかたを おぼえる'],
 close:['閉じる','Close','とじる'],
 prev:['前へ','Previous','まえへ'],next:['次へ','Next','つぎへ'],
 practice:['一手練習へ','Practice a move','ひとて れんしゅうへ'],again:['最初から','Start over','さいしょから'],
 quiz:['ミニクイズ','Quick quiz','ミニクイズ'],correct:['正解！','Correct!','せいかい！'],
 retry:['もう一度！','Try again!','もういちど！'],
 on:['音声あり','Voice on','おんせいあり'],off:['音声なし','Voice off','おんせいなし'],replay:['聞き直す','Replay line','ききなおす'],
 preparing:['音声を準備中','Preparing voice','おんせいを じゅんびちゅう'],
 speaking:['お話し中','Speaking','おはなしちゅう'],muted:['音声停止中','Voice paused','おんせい ていしちゅう'],
 unavailable:['音声を再生できませんでした。文字で確認できます。','Voice unavailable. Read the text instead.','おんせいを さいせいできませんでした。もじで かくにんできます。'],
 spoken:['音声は日本語です','Spoken in Japanese','おんせいは にほんごです'],
 diagram:['会話の図解','Conversation diagram','かいわの ずかい'],show:['図をすぐ表示','Show all diagram','ずを すぐ ひょうじ'],
 animate:['図をもう一度','Replay diagram','ずを もういちど'],
 refs:['ルール・豆知識の参考資料','Rule and trivia references','ルールと まめちしきの さんこうしりょう'],
 progress:['会話の進み具合','Tutorial progress','かいわの すすみぐあい'],backTile:['伏せ牌','Concealed tile','ふせはい'],
 valid:['有効・成功','Valid or successful','ゆうこう、せいこう'],blocked:['注意・不可','Caution or invalid','ちゅうい、ふか'],focus:['注目','Focus','ちゅうもく'],
 skip:['説明を閉じる','End conversation','せつめいを とじる'],
} as const satisfies Record<string,GuideText>;
const idx=(lang:LanguageMode)=>lang==='ENGLISH'?1:lang==='HIRAGANA'?2:0;
const tr=(s:string)=>s.split('|') as unknown as GuideText;
const goitaNames:Record<string,GuideText>={'し':['し','Shi','し'],'香':['香','Lance','きょう'],'馬':['馬','Knight','うま'],'銀':['銀','Silver','ぎん'],'金':['金','Gold','きん'],'角':['角','Bishop','かく'],'飛':['飛','Rook','ひ'],'王':['王','King','おう']};
function Dots({value}:{value:number}){
 return <span className={'tt-guide-pips'+(value>9?' tt-guide-wide':'')}>{Array.from({length:value>9?12:9},(_,i)=><i key={i} className={pipPositions(value).includes(i)?'on':''}/>)}</span>;
}
function Ring(){
 return <svg viewBox="0 0 100 100" className="tt-guide-ring" role="img" aria-label="20 / 15 / 10 / 5"><circle cx="50" cy="50" r="49" fill="#a96d3c" stroke="#684126"/><circle cx="50" cy="50" r="43" fill="#e8c392" stroke="#784c30"/><circle cx="50" cy="50" r="29" fill="none" stroke="#915728" strokeWidth="1.5"/><circle cx="50" cy="50" r="14.5" fill="none" stroke="#915728" strokeWidth="1.5"/><circle cx="50" cy="50" r="6" fill="#61402b"/>{Array.from({length:8},(_,i)=><circle key={i} cx={50+14.5*Math.cos(i*Math.PI/4)} cy={50+14.5*Math.sin(i*Math.PI/4)} r="1.8" fill="#5f422f"/>)}<g fill="#542b1c" fontSize="8" fontWeight="bold" textAnchor="middle"><text x="50" y="15">5</text><text x="50" y="29">10</text><text x="50" y="41">15</text><text x="50" y="53" fill="#fff1dc">20</text></g></svg>;
}
function Token({token,index}:{token:string;index:number}){
 const tone=token.length>1&&['+','-','*'].includes(token[0])?token[0]:'';
 const raw=tone?token.slice(1):token;
 const mark=tone==='+'?'✓':tone==='-'?'×':tone==='*'?'◆':'';
 const textTone=mark?' · '+(tone==='+'?ui.valid[index]:tone==='-'?ui.blocked[index]:ui.focus[index]):'';
 const m=/^([dv])(\d+)-(\d+)$/.exec(raw);let content:React.ReactNode,label=raw;
 if(m){const a=Number(m[2]),b=Number(m[3]);label=a+'–'+b;content=<span className={'tt-guide-domino'+(m[1]==='v'?' vertical':'')} aria-hidden="true"><Dots value={a}/><Dots value={b}/></span>;}
 else if(raw==='B'){label=ui.backTile[index];content=<span className="tt-guide-back" aria-hidden="true">✦</span>;}
 else if(/^n(?:[1-9]|1[0-5]|X)$/.test(raw)){label=raw.slice(1);content=<span className="tt-guide-number">{label}</span>;}
 else if(raw.startsWith('g')&&goitaNames[raw.slice(1)]){label=goitaNames[raw.slice(1)][index];content=<span className="tt-guide-goita">{raw.slice(1)}</span>;}
 else if(raw==='cblue'||raw==='cred'){label=raw==='cblue'?(['青円盤','Blue disc','あおえんばん'][index]):(['赤円盤','Red disc','あかえんばん'][index]);content=<span className={'tt-guide-disc '+raw} aria-hidden="true"/>;}
 else if(raw==='RING'){label=['得点盤','Scoring board','とくてんばん'][index];content=<Ring/>;}
 else if(raw.startsWith('@')){label=tr(raw.slice(1))[index];content=<span className="cc-tutorial-visual-chip">{label}</span>;}
 else {const glyph=raw==='>'?'→':raw==='<'?'＜':raw;const words:Record<string,GuideText>={'>':['次へ','Then','つぎへ'],'<':['より小さい','Less than','より ちいさい'],'=':['等しい','Equals','ひとしい'],'+':['足す','Plus','たす'],'-':['引く','Minus','ひく'],'÷':['割る','Divide','わる'],'×':['掛ける','Multiply','かける'],'↑':['上へ','Up','うえへ'],'↰':['左折','Turn left','させつ'],'↔':['交換','Exchange','こうかん'],'↕':['縦に隣接','Vertical contact','たてに りんせつ'],'←':['後ろへ','Pull back','うしろへ']};label=words[raw]?.[index]??raw;content=<span aria-hidden="true" className="cc-tutorial-visual-glyph">{glyph}</span>;}
 return <span className="tt-guide-token" data-guide-token={token} data-guide-tone={tone||'normal'} role="img" aria-label={label+textTone}>{content}{mark&&<i className="tt-guide-mark" aria-hidden="true">{mark}</i>}</span>;
}
type PlanItem={token:string;beat:number;effect:'fade'|'flow'|'score'|'deal'};
export function guideMotion(rows:readonly GuideRow[],mode:string){
 let beat=0;
 const plan=rows.map(row=>({row,items:row.tokens.map(token=>{
  const isSequence=mode==='sequence'||mode==='score'||row.tokens.some(t=>['>','<','=','↔','↑','↰','↕','←'].includes(t));
  const effect=mode==='score'?'score':isSequence?'flow':'fade';
  const item:PlanItem={token,beat,effect:effect as PlanItem['effect']};
  if(isSequence)beat++;
  return item;
 })})).map(r=>r);
 // Non-sequential facts and choices are never shown as if all were played.
 if(mode==='compare'||mode==='fact'){
  let n=0;
  for(const r of plan){const seq=r.row.tokens.some(t=>['>','<','=','↔','↑','↰','↕','←'].includes(t));
   r.items.forEach((item,i)=>{item.beat=n+(seq?i:0);});n+=seq?r.items.length:1;}
  beat=n;
 }
 return {rows:plan,last:Math.max(0,beat-1),interval:Math.max(90,Math.min(200,Math.floor(2000/Math.max(1,beat))))};
}
function Diagram({name,rows,mode,index,replay,stepId}:{name:GuideText;rows:readonly GuideRow[];mode:string;index:number;replay:number;stepId:string}){
 const plan=useMemo(()=>guideMotion(rows,mode),[rows,mode]);
 const [reduced,setReduced]=useState(()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [frame,setFrame]=useState(reduced?plan.last:0),[reset,setReset]=useState(0);
 const cancelRef=useRef<(()=>void)|null>(null);
 useEffect(()=>{if(typeof matchMedia!=='function')return;const m=matchMedia('(prefers-reduced-motion: reduce)'),f=()=>setReduced(m.matches);f();m.addEventListener?.('change',f);return()=>m.removeEventListener?.('change',f);},[]);
 useLayoutEffect(()=>{cancelRef.current?.();if(reduced||!plan.last){setFrame(plan.last);return;}
  let frameId=0,stopped=false;const start=performance.now();setFrame(0);const tick=(now:number)=>{if(stopped)return;const beat=Math.min(plan.last,Math.max(0,Math.floor((now-start)/plan.interval)));setFrame(beat);if(beat<plan.last)frameId=requestAnimationFrame(tick);};
  const cancel=()=>{stopped=true;cancelAnimationFrame(frameId);};cancelRef.current=cancel;frameId=requestAnimationFrame(tick);return cancel;
 },[reduced,plan,replay,reset]);
 const playing=!reduced&&frame<plan.last,shown=reduced?plan.last:frame;
 const action=()=>{if(playing){cancelRef.current?.();setFrame(plan.last);}else setReset(n=>n+1);};
 return <section className="cc-tutorial-table cc-tutorial-scene tt-guide-diagram" data-guide-diagram={stepId} data-guide-motion={reduced?'reduced':playing?'playing':'complete'} data-guide-frame={shown} data-guide-last={plan.last}>
  <div className="cc-tutorial-felt">
   <div className="cc-tutorial-table-heading"><span>{ui.diagram[index]}{!reduced&&<small className="cc-tutorial-motion-hint"> · {playing?ui.show[index]:ui.animate[index]}</small>}</span><strong>{name[index]}</strong></div>
   <div className="cc-tutorial-rows cc-tutorial-visual-rows tt-guide-rows" style={{'--cc-board-rows':rows.length} as CSSProperties}>
    {plan.rows.map(({row,items},i)=><div className="cc-tutorial-visual-row" data-guide-row key={i}><span className="cc-tutorial-visual-label">{row.label[index]}</span><div className="cc-tutorial-visual-items" style={{'--tt-guide-items':items.length} as CSSProperties}>{items.map((item,j)=><span key={j} className="cc-tutorial-motion-item" data-motion-effect={item.effect} data-motion-reveal={item.beat<=shown?'shown':'waiting'} data-motion-current={item.beat===shown?'true':undefined}><Token token={item.token} index={index}/></span>)}</div></div>)}
   </div>
   {!reduced&&<button type="button" className="cc-tutorial-diagram-control" aria-label={(playing?ui.show:ui.animate)[index]} onClick={action} data-guide-motion-control/>}
  </div>
 </section>;
}
function Portrait({id,active,index}:{id:TutorialHostId;active:boolean;index:number}){
 const host=tutorialHosts[id];
 return <div className={'cc-tutorial-host cc-tutorial-host-'+host.side+(active?' cc-tutorial-active':'')} data-guide-host={id}><div className="cc-tutorial-figure"><img src={assetUrl('sprites/card-club/tutorial/host-'+id+'.webp')} alt="" draggable={false}/></div><div className="cc-tutorial-host-name"><b>{host.name[index]}</b><small>{host.role[index]}</small></div></div>;
}
export function TraditionalConversationGuide({game,language,onClose,onPractice}:{game:TableGame;language:LanguageMode;onClose:()=>void;onPractice:()=>void}){
 const story=traditionalGuideStories[game],index=idx(language),t=(a:GuideText)=>a[index];
 const [step,setStep]=useState(0),[answer,setAnswer]=useState<number|null>(null),[replay,setReplay]=useState(0);
 const quiz=step===story.steps.length,current=story.steps[step],{host,line}=traditionalGuideSpoken(game,step,answer);
 const voice=useTutorialVoice(host,line[2],line[0],'traditional-table-guide');
 const dialog=useRef<HTMLDialogElement>(null),closeButton=useRef<HTMLButtonElement>(null),scroll=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{const d=dialog.current;if(!d)return;const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
  if(!d.open)d.showModal();closeButton.current?.focus({preventScroll:true});
  return()=>{voice.stop();if(d.open)d.close();if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[]);
 useLayoutEffect(()=>{if(scroll.current)scroll.current.scrollTop=0;},[step]);
 useLayoutEffect(()=>{const s=scroll.current,f=s?.querySelector('[data-guide-correct]');if(f&&s){const overflow=f.getBoundingClientRect().bottom-s.getBoundingClientRect().bottom;if(overflow>0)s.scrollTop+=overflow+4;}},[answer]);
 const close=(practice=false)=>{voice.stop();(practice?onPractice:onClose)();};
 const move=(n:number)=>{if(n<0||n>story.steps.length)return;primeTutorialVoice();voice.stop();setAnswer(null);setStep(n);};
 const choose=(n:number)=>{primeTutorialVoice();voice.stop();if(answer===n)voice.replayLine();setAnswer(n);setReplay(v=>v+1);};
 const title=index===2&&game==='skyscraper'?'まてんろう':index===2&&game==='shanghai'?'シャンハイ':TABLE_GAMES[game].title[index]??TABLE_GAMES[game].title[0];
 return <div className="card-club tt-guide-wrapper"><dialog ref={dialog} className="cc-tutorial tt-guide-dialog" aria-label={t(ui.label)+' '+title} data-guide-game={game} data-guide-step={quiz?'quiz':step} onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>{if(e.key==='ArrowRight'&&!quiz){e.preventDefault();move(step+1);}if(e.key==='ArrowLeft'&&step){e.preventDefault();move(step-1);}}}>
  <div className="cc-tutorial-shell">
   <header className="cc-tutorial-top"><div className="cc-tutorial-title"><span>{t(ui.label)}</span><h1>{title}</h1></div><div className="cc-tutorial-actions">
    <button type="button" onClick={()=>{voice.replayLine();setReplay(v=>v+1);}} aria-label={t(ui.replay)} disabled={!voice.enabled} data-guide-replay>↻ <span>{t(ui.replay)}</span></button>
    <button type="button" aria-pressed={voice.enabled} aria-label={t(voice.enabled?ui.on:ui.off)} onClick={voice.toggle} data-guide-voice>{voice.enabled?'♪':'×♪'} <span>{t(voice.enabled?ui.on:ui.off)}</span></button>
    <button ref={closeButton} type="button" aria-label={t(ui.skip)} onClick={()=>close()} data-guide-close data-gamepad-back>× <span>{t(ui.close)}</span></button>
   </div></header>
   <div className="cc-tutorial-progress"><span>{step+1}/{story.steps.length+1} · {t(quiz?ui.quiz:current.name)}</span><div role="progressbar" aria-label={t(ui.progress)} aria-valuenow={step+1} aria-valuemin={1} aria-valuemax={story.steps.length+1}>{Array.from({length:story.steps.length+1},(_,i)=><i key={i} className={i<=step?'cc-tutorial-progress-on':''}/>)}</div></div>
   <div className="cc-tutorial-stage">
    <Portrait id={story.pair[0]} index={index} active={host===story.pair[0]}/>
    <Diagram key={step} name={quiz?ui.quiz:current.name} rows={quiz?story.quiz.rows:current.rows} mode={quiz?'compare':current.mode} index={index} replay={replay} stepId={game+'/'+step}/>
    <Portrait id={story.pair[1]} index={index} active={host===story.pair[1]}/>
    <section className="cc-tutorial-dialogue" data-guide-speaker={host} aria-label={tutorialHosts[host].name[index]}>
     <div className="cc-tutorial-speaker"><b>{tutorialHosts[host].name[index]}</b><small role="status" data-guide-voice-state={voice.state}>{voice.state==='preparing'?t(ui.preparing):voice.state==='speaking'?t(ui.speaking):voice.state==='muted'?t(ui.muted):voice.state==='unavailable'?t(ui.unavailable):index===1?t(ui.spoken):''}</small></div>
     <div ref={scroll} className="cc-tutorial-scroll">
      {quiz?<><h2>{t(ui.quiz)}</h2><p>{t(story.quiz.prompt)}</p><div className="cc-tutorial-quiz">{story.quiz.options.map((opt,i)=><button key={i} type="button" data-guide-answer={i} aria-pressed={answer===i} className={answer===i?i===story.quiz.correct?'cc-tutorial-answer-correct':'cc-tutorial-answer-wrong':''} onClick={()=>choose(i)}>{t(opt)}</button>)}</div>{answer!==null&&<p className="cc-tutorial-feedback" role="status" data-guide-correct={answer===story.quiz.correct}><b>{t(answer===story.quiz.correct?ui.correct:ui.retry)}</b> {t(line)}</p>}<details className="cc-tutorial-references"><summary>{t(ui.refs)}</summary><ul>{story.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label} ↗</a></li>)}</ul></details></>:<p className="cc-tutorial-line" aria-live="polite" data-guide-line>{t(line)}</p>}
     </div>
    </section>
   </div>
   <footer className="cc-tutorial-footer"><button type="button" disabled={step===0} onClick={()=>move(step-1)} data-guide-prev>‹ {t(ui.prev)}</button>{quiz&&<button type="button" onClick={()=>move(0)} data-guide-repeat>{t(ui.again)}</button>}<button className="cc-tutorial-next" type="button" onClick={()=>quiz?close(true):move(step+1)} data-guide-next>{t(quiz?ui.practice:ui.next)} ›</button></footer>
  </div>
 </dialog></div>;
}
