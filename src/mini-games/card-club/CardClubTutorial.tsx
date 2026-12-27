import {useEffect,useLayoutEffect,useMemo,useRef,useState,type KeyboardEvent,type CSSProperties} from 'react';
import {assetUrl} from '../../utils/assetPaths';
import type {TutorialText} from './tutorialContent';
import {allTutorialStories as tutorialStories,allTutorialVisuals as tutorialVisuals,allTutorialPairs as tutorialPairs} from './tutorialAll';
import {tutorialCurriculum} from './tutorialCurriculum';
import {beginnerLessonsFor,genreTerms} from './recommendedBeginnerLessons';
import {visualItem,type VisualItem,type VisualScene,type VisualTone} from './tutorialVisualModel';
import {planDiagram,type MotionItem,type MotionRow} from './tutorialVisualMotion';
import {RECOMMENDED_CURRICULUM_IDS,recommendedGenrePosition} from './recommendedModel';
import {tutorialHosts,withPersonality,type TutorialHostId} from './tutorialHosts';
import {primeTutorialVoice,useTutorialVoice} from './useTutorialVoice';
import './cardClubTutorial.css';
const labels={
 guide:['会話で覚える','Learn through conversation','かいわで おぼえる'],close:['閉じる','Close','とじる'],skip:['説明を終わる','End tutorial','せつめいを おわる'],previous:['前へ','Previous','まえへ'],next:['次へ','Next','つぎへ'],finish:['遊び方を確認した','Ready to play','あそびかたを かくにんした'],repeat:['最初から','Start over','さいしょから'],replay:['聞き直す','Replay line','ききなおす'],soundOn:['音声あり','Voice on','おんせい あり'],soundOff:['音声なし','Voice off','おんせい なし'],preparing:['音声を準備中','Preparing voice','おんせいを じゅんびちゅう'],speaking:['お話し中','Speaking','おはなしちゅう'],unavailable:['音声を再生できませんでした。文字で確認できます。','Voice is unavailable. Read the text instead.','おんせいを さいせいできませんでした。もじで かくにんできます。'],muted:['音声停止中','Voice paused','おんせい ていしちゅう'],refs:['ルールと豆知識の参考資料','Rule and trivia references','ルールと まめちしきの さんこうしりょう'],quiz:['ミニクイズ','Quick quiz','ミニクイズ'],correct:['正解！','Correct!','せいかい！'],retry:['もう一度！','Try again!','もういちど！'],scenario:['カードの例','Example cards','カードの れい'],spoken:['音声は日本語です','Spoken in Japanese','おんせいは にほんごです'],steps:['会話の進み具合','Tutorial progress','かいわの すすみぐあい'],board:['練習用のカード例。対戦中の札ではありません。','These are demonstration cards, not an actual match.','れんしゅうようの カードの れい。たいせんちゅうの ふだでは ありません。'],backCard:['裏向きの札','Face-down card','うらむきの ふだ'],joker:['ジョーカー','Joker','ジョーカー'],goPlay:['説明を閉じてゲーム選択へ','Close the tutorial and return to the game setup','せつめいを とじて ゲームせんたくへ'],
} as const satisfies Record<string,TutorialText>;
const stepNames=[['はじめに','Introduction','はじめに'],['目的','Goal','もくてき'],['進め方','Turns','すすめかた'],['カードの例','Example','カードの れい'],['挑戦！','Challenge','ちょうせん！'],['コツ','Tips','コツ'],['豆知識','Trivia','まめちしき']] as const;
const originalKinds=['intro','goal','turn','example','quiz','tip','trivia'] as const;
const originalSteps=originalKinds.map((kind,i)=>({kind,id:kind,side:i%2 as 0|1,name:stepNames[i]}));
const termsName=['新しい用語と復習','Card terms','あたらしい ようごと ふくしゅう'] as const;
const basicsName=['基本の用語','Basics','きほんの ようご'] as const;
const firstTermsName=['新しい用語','New terms','あたらしい ようご'] as const;
const reviewName=['用語の確認','Review terms','ようごの かくにん'] as const;
const recommendedName=['おすすめ','Recommended','おすすめ'] as const;
const visualLabels={
 title:['会話の図解','Conversation diagram','かいわの ずかい'],
 board:['解説用の図です。対戦中の札や情報ではありません。','A teaching diagram, not live match information.','せつめいようの ずです。たいせんちゅうの ふだや じょうほうでは ありません。'],
 focus:['注目','Focus','ちゅうもく'],good:['有効・有利・成功例','Valid, favourable or successful','ゆうこう ゆうり または せいこう'],
 blocked:['注意・不利・不可','Caution, unfavourable or not allowed','ちゅうい ふり または できない'],
 forward:['次へ','Then','つぎへ'],equal:['等しい','Equals','ひとしい'],
 plus:['足す','Plus','たす'],minus:['引く','Minus','ひく'],
 showAll:['図をすぐ表示','Show all diagram','ずを すぐ ひょうじ'],replay:['図をもう一度','Replay diagram','ずを もういちど'],
 hintSkip:['タップで全表示','Tap to show all','タップで ぜんひょうじ'],hintReplay:['タップで再生','Tap to replay','タップで さいせい'],
} as const satisfies Record<string,TutorialText>;
const toneMark={focus:'◆',good:'✓',blocked:'×'} as const;
const toneText=(tone:VisualTone,index:number)=>tone==='normal'?'':'・'+visualLabels[tone][index];
const suits={S:['♠','スペード','Spades'],H:['♥','ハート','Hearts'],C:['♣','クラブ','Clubs'],D:['♦','ダイヤ','Diamonds']} as const;
function Card({token,index,tone='normal'}:{token:string;index:number;tone?:VisualTone}){
 const styled=tone!=='normal'?' cc-tutorial-tone-'+tone:'';
 const mark=tone==='normal'?null:<small className="cc-tutorial-mark" aria-hidden="true">{toneMark[tone]}</small>;
 if(token==='BACK')return <span className={"cc-tutorial-card cc-tutorial-back-card"+styled} role="img" aria-label={labels.backCard[index]+toneText(tone,index)} data-card={token}><span aria-hidden="true">✦</span>{mark}</span>;
 if(token==='JK')return <span className={"cc-tutorial-card cc-tutorial-joker"+styled} role="img" aria-label={labels.joker[index]+toneText(tone,index)} data-card={token}><b>JK</b><strong>★</strong>{mark}</span>;
 const suit=suits[token[0] as keyof typeof suits];const rank=token.slice(1);
 return <span className={'cc-tutorial-card '+('HD'.includes(token[0])?'cc-tutorial-red':'')+styled} role="img" aria-label={rank+' '+suit[index===1?2:1]+toneText(tone,index)} data-card={token}><b>{rank}</b><strong>{suit[0]}</strong>{mark}</span>
}
function useReducedDiagramMotion(){
 const [reduced,setReduced]=useState(()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{
  if(typeof matchMedia!=='function')return;
  const media=matchMedia('(prefers-reduced-motion: reduce)'),change=()=>setReduced(media.matches);
  change();media.addEventListener?.('change',change);return ()=>media.removeEventListener?.('change',change);
 },[]);
 return reduced;
}
function useDiagramMotion(scene:VisualScene,replay:number,animated:boolean){
 const reduced=useReducedDiagramMotion();
 const plan=useMemo(()=>planDiagram(scene,animated),[scene,animated]);
 const [frame,setFrame]=useState(()=>reduced?plan.last:0),[restart,setRestart]=useState(0);
 const cancelRef=useRef<(()=>void)|null>(null);
 useLayoutEffect(()=>{
  cancelRef.current?.();cancelRef.current=null;
  if(reduced||!animated||!plan.last){setFrame(plan.last);return;}
  let cancelled=false,raf=0;
  const cancel=()=>{cancelled=true;cancelAnimationFrame(raf);};
  cancelRef.current=cancel;setFrame(0);
  const start=performance.now();
  const tick=(now:number)=>{
   if(cancelled)return;
   // Absolute elapsed time prevents cumulative delays under a busy browser,
   // and a resumed hidden tab jumps safely to its correct teaching stage.
   const next=Math.min(plan.last,Math.max(0,Math.floor((now-start)/plan.interval)));
   setFrame(old=>old===next?old:next);
   if(next<plan.last)raf=requestAnimationFrame(tick);
   else if(cancelRef.current===cancel)cancelRef.current=null;
  };
  raf=requestAnimationFrame(tick);
  return ()=>{cancel();if(cancelRef.current===cancel)cancelRef.current=null;};
 },[plan,reduced,replay,restart,animated]);
 const shownFrame=reduced?plan.last:frame;
 const playing=shownFrame<plan.last;
 const control=()=>{
  if(reduced||!animated)return;
  if(playing){cancelRef.current?.();cancelRef.current=null;setFrame(plan.last);}
  else setRestart(x=>x+1);
 };
 return {plan,frame:shownFrame,playing,reduced,control,state:reduced?'reduced':playing?'playing':'complete'};
}
const motionAttrs=(m:MotionItem,frame:number)=>({
 'data-motion-effect':m.effect,'data-motion-reveal':m.beat<=frame?'shown':'waiting',
 'data-motion-current':m.beat===frame?'true':undefined,'data-motion-order':m.order,
});
const rowAttrs=(m:MotionRow,frame:number)=>({
 'data-motion-row-ready':m.ready<=frame?'true':'false','data-motion-group':m.group?'true':undefined,
 'data-motion-result':m.result?'true':undefined,
});
function DiagramItem({item,index,motion,frame}:{item:VisualItem;index:number;motion:MotionItem;frame:number}){
 const attrs={'data-visual-token':item.raw,'data-visual-tone':item.tone,...motionAttrs(motion,frame)};
 if(item.type==='card')return <span className="cc-tutorial-visual-card cc-tutorial-motion-item" {...attrs}><Card token={item.card} index={index} tone={item.tone}/></span>;
 if(item.type==='glyph'){
  const label=item.glyph==='>'?visualLabels.forward:item.glyph==='='?visualLabels.equal:item.glyph==='+'?visualLabels.plus:visualLabels.minus;
  return <span className="cc-tutorial-visual-glyph cc-tutorial-motion-item" role="img" aria-label={label[index]} {...attrs}>{item.glyph==='>'?'→':item.glyph==='-'?'−':item.glyph}</span>;
 }
 return <span className={'cc-tutorial-visual-chip cc-tutorial-motion-item cc-tutorial-chip-'+item.tone} {...attrs}>{item.tone!=='normal'&&<span aria-hidden="true" className="cc-tutorial-chip-mark">{toneMark[item.tone]} </span>}{item.text[index]}{item.tone!=='normal'&&<span className="cc-tutorial-sr-only">{toneText(item.tone,index)}</span>}</span>;
}
type VisualAnimation=ReturnType<typeof useDiagramMotion>;
function DiagramHeading({title,original,index,animation,enabled}:{title:TutorialText;original:boolean;index:number;animation:VisualAnimation;enabled:boolean}){
 const hint=enabled&&!animation.reduced?(animation.playing?visualLabels.hintSkip:visualLabels.hintReplay)[index]:null;
 return <div className="cc-tutorial-table-heading"><span>{(original?labels.scenario:visualLabels.title)[index]}{hint&&<span className="cc-tutorial-motion-hint"> · {hint}</span>}</span><strong>{title[index]}</strong></div>;
}
function DiagramControl({animation,enabled,index}:{animation:VisualAnimation;enabled:boolean;index:number}){
 if(!enabled||animation.reduced)return null;
 const label=(animation.playing?visualLabels.showAll:visualLabels.replay)[index];
 return <button type="button" className="cc-tutorial-diagram-control" data-tutorial-visual-control aria-label={label} title={label} onClick={animation.control}/>;
}
function StepDiagram({scene,index,stepId,replay}:{scene:VisualScene;index:number;stepId:string;replay:number}){
 const animation=useDiagramMotion(scene,replay,true);
 return <div className={'cc-tutorial-table cc-tutorial-scene cc-tutorial-scene-'+scene.kind} aria-label={visualLabels.board[index]} data-tutorial-diagram data-tutorial-visual={stepId} data-tutorial-visual-kind={scene.kind} data-visual-motion-state={animation.state} data-visual-motion-frame={animation.frame} data-visual-motion-last={animation.plan.last}>
  <div className="cc-tutorial-felt"><DiagramHeading title={scene.title} original={false} index={index} animation={animation} enabled/>
   <div className="cc-tutorial-rows cc-tutorial-visual-rows" style={{'--cc-board-rows':scene.rows.length} as CSSProperties}>
    {scene.rows.map((row,i)=><div className="cc-tutorial-visual-row cc-tutorial-motion-row" key={i} data-visual-row={i} {...rowAttrs(animation.plan.rows[i],animation.frame)}><span className="cc-tutorial-visual-label">{row.label[index]}</span>
     <div className="cc-tutorial-visual-items">{row.items.map((item,j)=><DiagramItem key={j} item={item} index={index} motion={animation.plan.rows[i].items[j]} frame={animation.frame}/>)}</div></div>)}
   </div>
   <DiagramControl animation={animation} enabled index={index}/>
  </div>
 </div>;
}
function OriginalDiagram({diagram,index,stepId,replay,animated}:{diagram:(typeof tutorialStories)[string]['diagram'];index:number;stepId:string;replay:number;animated:boolean}){
 // The old demonstration and quiz keep exactly the same labels and cards.
 // Only the example conversation is animated; a quiz never reveals or cues an answer.
 const scene=useMemo<VisualScene>(()=>({kind:'cards',title:diagram.label,rows:diagram.rows.map(r=>({label:r.label,items:r.cards.map(visualItem)}))}),[diagram]);
 const animation=useDiagramMotion(scene,replay,animated);
 return <div className="cc-tutorial-table" aria-label={labels.board[index]} data-tutorial-diagram data-tutorial-visual={stepId} data-tutorial-visual-kind="original" data-visual-motion-state={animation.state} data-visual-motion-frame={animation.frame} data-visual-motion-last={animation.plan.last}>
  <div className="cc-tutorial-felt"><DiagramHeading title={diagram.label} original index={index} animation={animation} enabled={animated}/>
   <div className="cc-tutorial-rows" style={{'--cc-board-rows':diagram.rows.length} as CSSProperties}>
    {diagram.rows.map((row,i)=><div className="cc-tutorial-row cc-tutorial-motion-row" key={i} data-card-count={row.cards.length} {...rowAttrs(animation.plan.rows[i],animation.frame)}><span>{row.label[index]}</span><div className="cc-tutorial-cards">{row.cards.map((card,j)=><span key={j} className="cc-tutorial-visual-card cc-tutorial-motion-item" {...motionAttrs(animation.plan.rows[i].items[j],animation.frame)}><Card token={card} index={index}/></span>)}</div></div>)}
   </div>
   <DiagramControl animation={animation} enabled={animated} index={index}/>
  </div>
 </div>;
}
function HostPortrait({id,active,index}:{id:TutorialHostId;active:boolean;index:number}){
 const host=tutorialHosts[id];
 return <div className={`cc-tutorial-host cc-tutorial-host-${host.side} ${active?'cc-tutorial-active':''}`} data-tutorial-host={id}>
  <div className="cc-tutorial-figure"><img src={assetUrl('sprites/card-club/tutorial/host-'+id+'.webp')} alt="" draggable={false}/></div>
  <div className="cc-tutorial-host-name"><b>{host.name[index]}</b><small>{host.role[index]}</small></div>
 </div>
}
export function CardClubTutorial({game,title,languageMode,onClose}:{game:string;title:string;languageMode:string;onClose:()=>void}){
 const story=tutorialStories[game];const pair=tutorialPairs[game];
 if(!story||!pair)return null;
 return <TutorialDialog key={game} game={game} title={title} languageMode={languageMode} onClose={onClose} story={story} pair={pair}/>;
}
function TutorialDialog({game,title,languageMode,onClose,story,pair}:{game:string;title:string;languageMode:string;onClose:()=>void;story:(typeof tutorialStories)[string];pair:readonly [TutorialHostId,TutorialHostId]}){
 const idx=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const t=(a:TutorialText)=>a[idx];
 const [step,setStep]=useState(0),[answer,setAnswer]=useState<number|null>(null),[diagramReplay,setDiagramReplay]=useState(0);
 const lesson=tutorialCurriculum[game];
 const curriculumNumber=RECOMMENDED_CURRICULUM_IDS.findIndex(id=>id===game)+1;
 const genrePosition=recommendedGenrePosition(game);
 const terms=genreTerms(game);
 const termLabel=(text:TutorialText)=>{const first=terms.introduced.some(word=>text[0].includes(word));const review=terms.review.some(word=>text[0].includes(word));return first&&review?termsName:first?firstTermsName:reviewName;};
 const termsSteps=lesson?.lines.map((text,i)=>({kind:'terms' as const,id:'terms-'+(i+1),text,side:i%2 as 0|1,name:termLabel(text)}))??[];
 const basicsSteps=beginnerLessonsFor(game).map((row,i)=>({kind:'basics' as const,id:row.id,text:row.text,visual:row.visual,side:i%2 as 0|1,name:row.id.startsWith('basics-')?basicsName:reviewName}));
 const steps=[originalSteps[0],...basicsSteps,...termsSteps,...originalSteps.slice(1)];
 const current=steps[step];
 const kind=current.kind;
 const visual=current.kind==='basics'?current.visual:tutorialVisuals[game]?.[current.id];
 const selectedHost=pair[current.side];
 const spokenHost=kind==='quiz'&&answer!==null?pair[1]:selectedHost;
 const host=tutorialHosts[spokenHost];
 const line=current.kind==='terms'||current.kind==='basics'?current.text:current.kind==='quiz'?(answer===null?story.quiz.prompt:answer===story.quiz.correct?story.quiz.success:story.quiz.retry):withPersonality(selectedHost,current.kind,story[current.kind]);
 // The visible genre order is not the historic voice scope. Only the new authored
 // teaching lines use the independent beginner accent table.
 const voice=useTutorialVoice(spokenHost,line[2],line[0],current.kind==='basics'?'card-club-beginner':curriculumNumber>0?undefined:'card-club-all');
 const dialog=useRef<HTMLDialogElement>(null);
 const initial=useRef<HTMLButtonElement>(null);
 const scroll=useRef<HTMLDivElement>(null);
 const closeRef=useRef(onClose);closeRef.current=onClose;
 useLayoutEffect(()=>{
  const d=dialog.current;if(!d)return;
  const prior=document.activeElement instanceof HTMLElement?document.activeElement:null;
  if(!d.open)d.showModal();
  initial.current?.focus({preventScroll:true});
  return ()=>{voice.stop();if(d.open)d.close();if(prior?.isConnected)prior.focus({preventScroll:true});};
 },[]); // the top-layer dialog owns focus only while this tutorial is mounted
 useLayoutEffect(()=>{if(scroll.current)scroll.current.scrollTop=0;const d=dialog.current;if(d&&!d.contains(document.activeElement))d.querySelector<HTMLButtonElement>('[data-tutorial-next]')?.focus({preventScroll:true});},[step]);
 useLayoutEffect(()=>{const box=scroll.current,feedback=box?.querySelector('[data-tutorial-correct]');if(answer!==null&&box&&feedback){const delta=feedback.getBoundingClientRect().bottom-box.getBoundingClientRect().bottom;if(delta>0)box.scrollTop+=delta+4;}},[answer]);
 const close=()=>{voice.stop();closeRef.current();};
 const move=(next:number)=>{primeTutorialVoice();voice.stop();setAnswer(null);setStep(Math.max(0,Math.min(steps.length-1,next)));};
 const chooseAnswer=(i:number)=>{if(i===answer){voice.replayLine();return;}primeTutorialVoice();voice.stop();setAnswer(i);};
 const handleKeys=(event:KeyboardEvent<HTMLDialogElement>)=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.target instanceof HTMLAnchorElement)return;
  if(event.key==='ArrowLeft'&&step>0){event.preventDefault();event.stopPropagation();move(step-1);}
  if(event.key==='ArrowRight'&&step<steps.length-1){event.preventDefault();event.stopPropagation();move(step+1);}
 };
 const end=step===steps.length-1;
 const feedbackLabel=answer===story.quiz.correct?t(labels.correct):t(labels.retry);
 const feedbackText=t(line).startsWith(feedbackLabel)?t(line).slice(feedbackLabel.length).trimStart():t(line);
 return <dialog className="cc-tutorial" ref={dialog} aria-label={title+'・'+t(labels.guide)} aria-modal="true" data-tutorial-game={game} data-tutorial-step={current.id} data-tutorial-curriculum-index={curriculumNumber||undefined} data-tutorial-recommended-index={genrePosition?.recommendedIndex} data-tutorial-genre={genrePosition?.group.category} data-tutorial-genre-index={genrePosition?.index} data-tutorial-genre-count={genrePosition?.count} data-voice-state={voice.state} onCancel={e=>{e.preventDefault();close();}} onKeyDown={handleKeys}>
  <div className="cc-tutorial-shell" data-gamepad-navigation-root>
   <header className="cc-tutorial-top"><div className="cc-tutorial-title"><span>{t(labels.guide)}{genrePosition?' · '+t(recommendedName)+' '+genrePosition.group.label[idx]+' '+genrePosition.index+'/'+genrePosition.count:''}</span><h1>{title}</h1></div><div className="cc-tutorial-actions">
    <button type="button" aria-label={t(labels.replay)} title={t(labels.replay)} onClick={()=>{voice.replayLine();setDiagramReplay(n=>n+1);}} disabled={!voice.enabled} data-tutorial-replay>↻ <span>{t(labels.replay)}</span></button>
    <button type="button" aria-pressed={voice.enabled} aria-label={t(voice.enabled?labels.soundOn:labels.soundOff)} onClick={voice.toggle} data-tutorial-voice>{voice.enabled?'♪':'×♪'} <span>{t(voice.enabled?labels.soundOn:labels.soundOff)}</span></button>
    <button ref={initial} type="button" data-gamepad-back data-tutorial-close aria-label={t(labels.skip)} onClick={close}>× <span>{t(labels.close)}</span></button>
   </div></header>
   <div className="cc-tutorial-progress" aria-label={t(labels.steps)}><span>{step+1}/{steps.length} · {t(current.name)}</span><div role="progressbar" aria-label={t(labels.steps)} aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step+1}>{steps.map((s,i)=><i key={s.id} className={i<=step?'cc-tutorial-progress-on':''}/>)}</div></div>
   <div className="cc-tutorial-stage">
    <HostPortrait id={pair[0]} active={spokenHost===pair[0]} index={idx}/>
    {visual?<StepDiagram key={current.id} scene={visual} index={idx} stepId={game+'/'+current.id} replay={diagramReplay}/>:<OriginalDiagram key={current.id} diagram={story.diagram} index={idx} stepId={game+'/'+current.id} replay={diagramReplay} animated={kind==='example'}/>}
    <HostPortrait id={pair[1]} active={spokenHost===pair[1]} index={idx}/>
    <section className="cc-tutorial-dialogue" aria-label={host.name[idx]} data-tutorial-speaker={spokenHost}>
     <div className="cc-tutorial-speaker"><b>{t(host.name)}</b><small role="status">{voice.state==='preparing'?'◌ '+t(labels.preparing):voice.state==='speaking'?'♪ '+t(labels.speaking):voice.state==='unavailable'?t(labels.unavailable):voice.state==='muted'?t(labels.muted):idx===1?t(labels.spoken):''}</small></div>
     <div className="cc-tutorial-scroll" ref={scroll}>
      {kind==='quiz'?<><h2>{t(labels.quiz)}</h2><p>{t(story.quiz.prompt)}</p><div className="cc-tutorial-quiz" role="group" aria-label={t(labels.quiz)}>{story.quiz.options.map((option,i)=><button key={i} type="button" data-tutorial-answer={i} aria-pressed={answer===i} className={answer===i?(i===story.quiz.correct?'cc-tutorial-answer-correct':'cc-tutorial-answer-wrong'):''} onClick={()=>chooseAnswer(i)}>{t(option)}</button>)}</div>{answer!==null&&<p className="cc-tutorial-feedback" role="status" data-tutorial-correct={answer===story.quiz.correct}><b>{feedbackLabel}</b> {feedbackText}</p>}</>:<p className="cc-tutorial-line" aria-live="polite">{t(line)}</p>}
      {end&&<details className="cc-tutorial-references"><summary>{t(labels.refs)}</summary><ul>{story.sources.map((source,i)=><li key={i}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label} ↗</a></li>)}</ul></details>}
     </div>
    </section>
   </div>
   <footer className="cc-tutorial-footer"><button type="button" onClick={()=>move(step-1)} disabled={step===0} data-tutorial-prev>‹ {t(labels.previous)}</button>{end?<button type="button" onClick={()=>move(0)} data-tutorial-repeat>{t(labels.repeat)}</button>:null}<button type="button" className="cc-tutorial-next" onClick={end?close:()=>move(step+1)} data-tutorial-next aria-label={end?t(labels.goPlay):t(labels.next)}>{t(end?labels.finish:labels.next)} ›</button></footer>
  </div>
 </dialog>;
}
