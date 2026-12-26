import {useLayoutEffect,useRef,useState,type KeyboardEvent,type CSSProperties} from 'react';
import {assetUrl} from '../../utils/assetPaths';
import {tutorialStories,type TutorialText} from './tutorialContent';
import {tutorialCurriculum} from './tutorialCurriculum';
import {RECOMMENDED_CLUB_IDS} from './recommendedModel';
import {tutorialHosts,tutorialPairs,withPersonality,type TutorialHostId} from './tutorialHosts';
import {primeTutorialVoice,useTutorialVoice} from './useTutorialVoice';
import './cardClubTutorial.css';
const labels={
 guide:['会話で覚える','Learn through conversation','かいわで おぼえる'],close:['閉じる','Close','とじる'],skip:['説明を終わる','End tutorial','せつめいを おわる'],previous:['前へ','Previous','まえへ'],next:['次へ','Next','つぎへ'],finish:['遊び方を確認した','Ready to play','あそびかたを かくにんした'],repeat:['最初から','Start over','さいしょから'],replay:['聞き直す','Replay line','ききなおす'],soundOn:['音声あり','Voice on','おんせい あり'],soundOff:['音声なし','Voice off','おんせい なし'],preparing:['音声を準備中','Preparing voice','おんせいを じゅんびちゅう'],speaking:['お話し中','Speaking','おはなしちゅう'],unavailable:['音声を再生できませんでした。文字で確認できます。','Voice is unavailable. Read the text instead.','おんせいを さいせいできませんでした。もじで かくにんできます。'],muted:['音声停止中','Voice paused','おんせい ていしちゅう'],refs:['ルールと豆知識の参考資料','Rule and trivia references','ルールと まめちしきの さんこうしりょう'],quiz:['ミニクイズ','Quick quiz','ミニクイズ'],correct:['正解！','Correct!','せいかい！'],retry:['もう一度！','Try again!','もういちど！'],scenario:['カードの例','Example cards','カードの れい'],spoken:['音声は日本語です','Spoken in Japanese','おんせいは にほんごです'],steps:['会話の進み具合','Tutorial progress','かいわの すすみぐあい'],board:['練習用のカード例。対戦中の札ではありません。','These are demonstration cards, not an actual match.','れんしゅうようの カードの れい。たいせんちゅうの ふだでは ありません。'],backCard:['裏向きの札','Face-down card','うらむきの ふだ'],joker:['ジョーカー','Joker','ジョーカー'],goPlay:['説明を閉じてゲーム選択へ','Close the tutorial and return to the game setup','せつめいを とじて ゲームせんたくへ'],
} as const satisfies Record<string,TutorialText>;
const stepNames=[['はじめに','Introduction','はじめに'],['目的','Goal','もくてき'],['進め方','Turns','すすめかた'],['カードの例','Example','カードの れい'],['挑戦！','Challenge','ちょうせん！'],['コツ','Tips','コツ'],['豆知識','Trivia','まめちしき']] as const;
const originalKinds=['intro','goal','turn','example','quiz','tip','trivia'] as const;
const originalSteps=originalKinds.map((kind,i)=>({kind,id:kind,side:i%2 as 0|1,name:stepNames[i]}));
const termsName=['新しい用語と復習','Card terms','あたらしい ようごと ふくしゅう'] as const;
const recommendedName=['おすすめ','Recommended','おすすめ'] as const;
const suits={S:['♠','スペード','Spades'],H:['♥','ハート','Hearts'],C:['♣','クラブ','Clubs'],D:['♦','ダイヤ','Diamonds']} as const;
function Card({token,index}:{token:string;index:number}){
 if(token==='BACK')return <span className="cc-tutorial-card cc-tutorial-back-card" role="img" aria-label={labels.backCard[index]} data-card={token}><span aria-hidden="true">✦</span></span>;
 if(token==='JK')return <span className="cc-tutorial-card cc-tutorial-joker" role="img" aria-label={labels.joker[index]} data-card={token}><b>JK</b><strong>★</strong></span>;
 const suit=suits[token[0] as keyof typeof suits];const rank=token.slice(1);
 return <span className={'cc-tutorial-card '+('HD'.includes(token[0])?'cc-tutorial-red':'')} role="img" aria-label={rank+' '+suit[index===1?2:1]} data-card={token}><b>{rank}</b><strong>{suit[0]}</strong></span>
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
 const [step,setStep]=useState(0),[answer,setAnswer]=useState<number|null>(null);
 const lesson=tutorialCurriculum[game];
 const curriculumNumber=RECOMMENDED_CLUB_IDS.findIndex(id=>id===game)+1;
 const termsSteps=lesson?.lines.map((text,i)=>({kind:'terms' as const,id:'terms-'+(i+1),text,side:i%2 as 0|1,name:termsName}))??[];
 const steps=[originalSteps[0],...termsSteps,...originalSteps.slice(1)];
 const current=steps[step];
 const kind=current.kind;
 const selectedHost=pair[current.side];
 const spokenHost=kind==='quiz'&&answer!==null?pair[1]:selectedHost;
 const host=tutorialHosts[spokenHost];
 const line=current.kind==='terms'?current.text:current.kind==='quiz'?(answer===null?story.quiz.prompt:answer===story.quiz.correct?story.quiz.success:story.quiz.retry):withPersonality(selectedHost,current.kind,story[current.kind]);
 const voice=useTutorialVoice(spokenHost,line[2],line[0]);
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
 return <dialog className="cc-tutorial" ref={dialog} aria-label={title+'・'+t(labels.guide)} aria-modal="true" data-tutorial-game={game} data-tutorial-step={current.id} data-tutorial-curriculum-index={curriculumNumber||undefined} data-voice-state={voice.state} onCancel={e=>{e.preventDefault();close();}} onKeyDown={handleKeys}>
  <div className="cc-tutorial-shell" data-gamepad-navigation-root>
   <header className="cc-tutorial-top"><div className="cc-tutorial-title"><span>{t(labels.guide)}{curriculumNumber>0?' · '+t(recommendedName)+' '+curriculumNumber+'/'+RECOMMENDED_CLUB_IDS.length:''}</span><h1>{title}</h1></div><div className="cc-tutorial-actions">
    <button type="button" aria-label={t(labels.replay)} title={t(labels.replay)} onClick={voice.replayLine} disabled={!voice.enabled} data-tutorial-replay>↻ <span>{t(labels.replay)}</span></button>
    <button type="button" aria-pressed={voice.enabled} aria-label={t(voice.enabled?labels.soundOn:labels.soundOff)} onClick={voice.toggle} data-tutorial-voice>{voice.enabled?'♪':'×♪'} <span>{t(voice.enabled?labels.soundOn:labels.soundOff)}</span></button>
    <button ref={initial} type="button" data-gamepad-back data-tutorial-close aria-label={t(labels.skip)} onClick={close}>× <span>{t(labels.close)}</span></button>
   </div></header>
   <div className="cc-tutorial-progress" aria-label={t(labels.steps)}><span>{step+1}/{steps.length} · {t(current.name)}</span><div role="progressbar" aria-label={t(labels.steps)} aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step+1}>{steps.map((s,i)=><i key={s.id} className={i<=step?'cc-tutorial-progress-on':''}/>)}</div></div>
   <div className="cc-tutorial-stage">
    <HostPortrait id={pair[0]} active={spokenHost===pair[0]} index={idx}/>
    <div className="cc-tutorial-table" aria-label={t(labels.board)} data-tutorial-diagram><div className="cc-tutorial-felt"><div className="cc-tutorial-table-heading"><span>{t(labels.scenario)}</span><strong>{t(story.diagram.label)}</strong></div>
     <div className="cc-tutorial-rows" style={{'--cc-board-rows':story.diagram.rows.length} as CSSProperties}>{story.diagram.rows.map((row,i)=><div className="cc-tutorial-row" key={i} data-card-count={row.cards.length}><span>{t(row.label)}</span><div className="cc-tutorial-cards">{row.cards.map((card,j)=><Card key={j} token={card} index={idx}/>)}</div></div>)}</div>
    </div></div>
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
