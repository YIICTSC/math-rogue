import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import {HOLLOW_W,HOLLOW_H,HOLLOW_LEFT,HOLLOW_RIGHT,HOLLOW_A,HOLLOW_B,loadHollowCore,hollowSnapshot,type HollowCore} from './hollowCore';
import {renderHollow,type HollowPalette} from './hollowVisual';
import type { LanguageMode } from '../../../../types';
import { HOLLOW_KEY } from '../licensedEntries';
import { usePocketEffects } from '../pocketSound';
import { gameText } from '../../copy';
import './hollow.css';

const TEXT=[
  ['準備','Ready','じゅんび'],
  ['くぼみを探そう','Find a gap','くぼみを さがそう'],
  ['押しつぶされた','Crushed','おしつぶされた'],
  ['もう一度遊べる','Ready to retry','もういちど あそべる'],
] as const;
const COPY={
  title:['放課後の標本回廊','After-school Specimen Hollow','ほうかごの ひょうほんかいろう'],
  canvas:['伸び縮みする洞窟と生物部の先輩','A biology club student in a cavern with moving walls','のびちぢみする どうくつと せいぶつぶの せんぱい'],
  failed:['読み込めませんでした','Could not load the game','よみこめませんでした'],
  loading:['読み込み中…','Loading…','よみこみちゅう…'],
  paused:['一時停止','Paused','いちじていし'],
  clear:['クリア','Cleared','クリア'],
  left:['左','Left','ひだり'],
  right:['右','Right','みぎ'],
  retry:['もう一度','Retry','もういちど'],
  resume:['再開','Resume','さいかい'],
  pause:['休止','Pause','きゅうし'],
  back:['戻る','Back','もどる'],
  guide:['長押しで左右へ。岩壁が閉じる前に、くぼみへ。','Hold left or right. Reach a gap before the walls close.','ながおしで さゆうへ。いわかべが とじるまえに、くぼみへ。'],
  retryHint:['Z・Xでやり直す。','Press Z or X to retry.','Z・Xで やりなおす。'],
  controls:['移動と再挑戦','Move and retry','いどうと さいちょうせん'],
  original:['原作','Based on','げんさく'],
  record:['記録','Best','きろく'],
  source:['出典','Source','しゅってん'],
} as const;
const KEY:Readonly<Record<string,number>>={ArrowLeft:HOLLOW_LEFT,ArrowRight:HOLLOW_RIGHT,a:HOLLOW_LEFT,d:HOLLOW_RIGHT,z:HOLLOW_A,x:HOLLOW_B};
export type HollowDeviceSlots={lcd:ReactNode;directions:[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu:ReactNode;native:true;compact:boolean};
type Props={
  onBack?:()=>void;seed?:number;coreUrl?:string;embedded?:boolean;paused?:boolean;palette?:HollowPalette;languageMode?:LanguageMode;
  renderDevice?:(slots:HollowDeviceSlots)=>ReactNode;
  goalScore?:number;onPlayable?:()=>void;onScore?:(score:number)=>void;onEnd?:(success:boolean)=>void;onCue?:(mask:number)=>void;
};

export function HollowPilot({onBack,seed=1,coreUrl,embedded=false,paused=false,goalScore,onPlayable,onScore,onEnd,onCue,renderDevice,palette='original',languageMode='JAPANESE'}:Props){
  const l=(copy:Parameters<typeof gameText>[1])=>gameText(languageMode,copy);
  const title=l(COPY.title);
  const trialHint=goalScore===undefined?'':l([
    goalScore+'点を取り、最初の閉鎖をしのごう。',
    'Score '+goalScore+' points and survive the first squeeze.',
    goalScore+'てんを とり、さいしょに いわかべが とじるまで もちこたえよう。',
  ]);
  const panel=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<HollowCore|null>(null);
  const holding=useRef(new Map<string,number>()),pulse=useRef(0),phaseRef=useRef(0),trialResult=useRef<boolean|null>(null),seen=useRef(false);
  const [ready,setReady]=useState(false),[failed,setFailed]=useState(false),[phase,setPhase]=useState(0),[pause,setPause]=useState(false);
  const effects=usePocketEffects(HOLLOW_KEY,paused||pause);
  const [record,setRecord]=useState(0),[passed,setPassed]=useState(false);
  const [liveScore,setLiveScore]=useState(0),[cycle,setCycle]=useState(1);
  const local=useRef({paused:paused||pause,onPlayable,onScore,onEnd,onCue,palette,languageMode});local.current={paused:paused||pause,onPlayable,onScore,onEnd,onCue,palette,languageMode};
  const press=(name:string,mask:number)=>{holding.current.set(name,mask);pulse.current|=mask;};
  const release=(name:string)=>holding.current.delete(name);
  const toggle=()=>{holding.current.clear();pulse.current=0;setPause(v=>!v);};
  const isTrial=goalScore!==undefined;
  useEffect(()=>{
    let raf=0,last=0,budget=0,lastScore=0,lastBest=0,lastCycle=1;
    const controller=new AbortController();
    const clear=()=>{holding.current.clear();pulse.current=0;last=0;budget=0;};
    const paint=(t:number)=>{
      const c=core.current,g=canvas.current?.getContext('2d');
      if(!g||!c||controller.signal.aborted)return;
      if(document.hidden){clear();raf=requestAnimationFrame(paint);return;}
      if(local.current.paused){clear();}
      else if(last)budget+=Math.min(t-last,70);
      last=t;
      while(!local.current.paused&&trialResult.current===null&&budget>=1000/60){
        let keys=pulse.current;holding.current.forEach(mask=>keys|=mask);pulse.current=0;
        for(const pad of navigator.getGamepads?.()??[]){
          if(!pad)continue;
          if(pad.buttons[14]?.pressed||(pad.axes[0]??0)<-.25)keys|=HOLLOW_LEFT;
          if(pad.buttons[15]?.pressed||(pad.axes[0]??0)>.25)keys|=HOLLOW_RIGHT;
          if(pad.buttons[0]?.pressed)keys|=HOLLOW_A;
          if(pad.buttons[1]?.pressed)keys|=HOLLOW_B;
          break;
        }
        c.hollow_tick(isTrial?keys & (HOLLOW_LEFT|HOLLOW_RIGHT):keys);budget-=1000/60;
        const next=c.hollow_read(0),score=c.hollow_read(1),cue=c.hollow_read(11);
        if(next===1&&!seen.current){seen.current=true;local.current.onPlayable?.();}
        if(lastScore!==score){lastScore=score;setLiveScore(score);local.current.onScore?.(score);}
        if(cue){
          local.current.onCue?.(cue);
          // Synthesized for this port from the existing event bits; no upstream melody data.
          if(cue&2)effects.notes([268,113,.18,.055]); // collision
          else if(cue&4)effects.notes([392,233,.13,.051]); // squeeze warning
          else if(cue&8)effects.notes([664,883,.054,.028]); // successful step
          else if(cue&1)effects.notes([370,551,.075,.045]);
        }
        if(goalScore!==undefined){
          // A high score at a fatal squeeze is still a loss. A Rush audition
          // must survive one real source cycle as well as reaching the score.
          const outcome=next===2?false:next===1&&score>=goalScore&&(!embedded||c.hollow_read(2)>=2)?true:null;
          if(outcome!==null){trialResult.current=outcome;setPassed(outcome);local.current.onEnd?.(outcome);}
        }
      }
      if(trialResult.current!==null)budget=0;
      const state=hollowSnapshot(c);
      if(lastBest!==state.best){lastBest=state.best;setRecord(state.best);}
      if(lastCycle!==state.cycle){lastCycle=state.cycle;setCycle(state.cycle);}
      if(phaseRef.current!==state.phase){phaseRef.current=state.phase;setPhase(state.phase);}
      renderHollow(g,state,local.current.paused?'PAUSE':trialResult.current===true?'CLEAR':undefined,local.current.palette,local.current.languageMode==='ENGLISH'?'en':'kana');
      raf=requestAnimationFrame(paint);
    };
    setReady(false);setFailed(false);setPhase(0);setRecord(0);setPassed(false);setLiveScore(0);setCycle(1);
    phaseRef.current=0;seen.current=false;trialResult.current=null;clear();
    window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
    const path=coreUrl??new URL(import.meta.env.BASE_URL+'arcade/hollow-pilot/core.wasm',document.baseURI).href;
    void loadHollowCore(path,controller.signal).then(value=>{
      if(controller.signal.aborted)return;
      core.current=value;value.hollow_reset(seed);setReady(true);
      if(!embedded)focusPocketCabinet(panel.current);
      raf=requestAnimationFrame(paint);
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>{
      controller.abort();cancelAnimationFrame(raf);core.current=null;clear();
      window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);
    };
  },[seed,coreUrl,embedded,goalScore,isTrial]);
  useEffect(()=>{
    if(!embedded||!ready||paused)return;
    const el=panel.current;
    if(el&&!el.contains(document.activeElement))focusPocketCabinet(el);
  },[embedded,ready,paused]);
  const keyboard=(event:KeyboardEvent<HTMLElement>,down:boolean)=>{
    if(event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.key==='Escape'&&!embedded){
      event.preventDefault();if(down&&!event.repeat)toggle();return;
    }
    const mask=KEY[event.key.length===1?event.key.toLowerCase():event.key];if(!mask)return;
    event.preventDefault();
    if(down&&!event.repeat&&!local.current.paused&&trialResult.current===null)press(event.code,mask);
    if(!down)release(event.code);
  };
  const holdControl=(event:PointerEvent<HTMLButtonElement>,mask:number)=>{
    if(event.button!==0||local.current.paused||trialResult.current!==null)return;
    event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);press('p'+event.pointerId,mask);
  };
  const cabinet=Boolean(renderDevice);
  const frame=<canvas ref={canvas} width={HOLLOW_W} height={HOLLOW_H} aria-label={l(COPY.canvas)}/>;
  const summary=<figcaption aria-live="polite">{failed?l(COPY.failed):!ready?l(COPY.loading):local.current.paused?l(COPY.paused):passed?l(COPY.clear):l(TEXT[phase]??TEXT[0])}</figcaption>;
  const pad=([[l(COPY.left),HOLLOW_LEFT,'◀'],[l(COPY.right),HOLLOW_RIGHT,'▶']] as const).map(([text,mask,glyph])=>
    <button type="button" key={mask} aria-label={text} data-hollow-dir={mask}
      className={cabinet?'arduboy-control':undefined} disabled={!ready||local.current.paused}
      onPointerDown={e=>holdControl(e,mask)} onPointerUp={e=>release('p'+e.pointerId)}
      onPointerCancel={e=>release('p'+e.pointerId)} onLostPointerCapture={e=>release('p'+e.pointerId)}
      onClick={e=>{if(!e.detail&&!local.current.paused&&trialResult.current===null)pulse.current|=mask;}}>{cabinet?null:glyph}</button>);
  const retryAvailable=!isTrial&&phase>=2;
  const retry=<button type="button" data-hollow-retry
    className={cabinet?'arduboy-control':undefined} aria-label={l(COPY.retry)} aria-hidden={!retryAvailable||undefined}
    onClick={()=>{if(retryAvailable)pulse.current|=HOLLOW_A;}} disabled={!ready||local.current.paused||!retryAvailable}>
    {cabinet?null:l(COPY.retry)}
  </button>;
  const physicalActions=([['A',HOLLOW_A],['B',HOLLOW_B]] as const).map(([name,mask])=>
    <button key={name} type="button" className="arduboy-control" data-hollow-action={name}
      aria-label={retryAvailable?name+': '+l(COPY.retry):name} disabled={!ready||local.current.paused||isTrial}
      onPointerDown={e=>holdControl(e,mask)} onPointerUp={e=>release('p'+e.pointerId)}
      onPointerCancel={e=>release('p'+e.pointerId)} onLostPointerCapture={e=>release('p'+e.pointerId)}
      onClick={e=>{if(!e.detail&&!isTrial&&!local.current.paused)pulse.current|=mask;}}>{name}</button>);
  const menu=<button type="button" className={cabinet?'arduboy-case-reset':undefined}
    onClick={toggle} disabled={!ready}>{pause?l(COPY.resume):l(COPY.pause)}</button>;
  const inactive=(key:string)=><button key={key} type="button" aria-hidden="true" disabled tabIndex={-1} data-hollow-inert/>;
  return <section lang={languageMode==='ENGLISH'?'en':'ja'} tabIndex={0} ref={panel} className={cabinet?'pocket-hollow arduboy-device':'pocket-hollow'} aria-label={title}
    data-hollow-ready={ready} data-hollow-phase={passed?'clear':phase} data-hollow-paused={local.current.paused||undefined}
    data-hollow-embedded={embedded||undefined} data-hollow-device={cabinet||undefined}
    data-hollow-score={liveScore} data-hollow-cycle={cycle}
    onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){holding.current.clear();pulse.current=0;}}}>
    {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{l(COPY.back)}</button>}<h1>{title}</h1>
      {!cabinet&&menu}</header>}
    <figure>{renderDevice?renderDevice({lcd:frame,directions:[inactive('up'),pad[0],inactive('down'),pad[1]],actions:physicalActions,menu:embedded?null:menu,native:true,compact:embedded}):frame}
      {summary}</figure>
    <p>{l(COPY.guide)}{' '}{embedded&&goalScore!==undefined?trialHint:l(COPY.retryHint)}</p>
    {!cabinet&&<div className="hollow-io" aria-label={l(COPY.controls)}>{pad}{!isTrial&&retry}</div>}
    {!embedded&&<footer>
      {record>0&&<span>{l(COPY.record)} {record} · </span>}{l(COPY.original)}{' '}Hollow Seeker © OBONO ·{' '}
      <a href={import.meta.env.BASE_URL+'arcade/hollow-pilot/COPYING.txt'} target="_blank" rel="noopener noreferrer">MIT</a>
      {' · '}<a href={import.meta.env.BASE_URL+'arcade/hollow-pilot/SOURCE.txt'} target="_blank" rel="noopener noreferrer">{l(COPY.source)}</a>
    </footer>}
  </section>;
}
