import { nativeDestination, usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { PocketDeviceFrame } from '../../../arduboy/PocketDeviceFrame';
import { lcdKanaPath, lcdKanaWidth } from '../lcdKana';
import { BALL_LOST, BV, GAME_OVER, GAME_PLAY, REFILL, breakoutAssetUrl, loadBreakoutV, type BreakoutFrame, type BreakoutPort } from './breakoutVPort';
import './breakout-v.css';

type Props = {
  onBack?: () => void;
  /** Optional audited WASM bytes for an offline host/isolated test. */
  coreBytes?: BufferSource;
  language?: 'ja'|'en';
  /** Rush uses the unaltered native board; solving it needs one real brick. */
  embedded?: boolean;
  /** Authoritative round pause; no WASM frames advance while true. */
  paused?: boolean;
  onPlayable?: () => void;
  onTrialEnd?: (won: boolean) => void;
  onScore?: (nativeScore: number) => void;
};
type Direction = 'up'|'left'|'down'|'right';
const DIRECTIONS: readonly Direction[] = ['up','left','down','right'];
type Orientation = 'cabinet'|'vertical';
type StartFlags = {fast:boolean;demo:boolean;muted:boolean};
const colors = ['#ffe4a3','#f77ea0','#b6a6ff','#69d7e4','#81e9af'];
const l=(lang:'ja'|'en',ja:string,en:string)=>lang==='ja'?ja:en;

// Only the LCD uses these short kana labels. Controls, accessibility names
// outside the cabinet and the original numeric score/life indicators stay put.
const lcdWords={
  error:['よみこめない','Could not load the game'],
  loading:['よみこみ','Loading…'],
  ready:['スタート','Break all 50 crystals'],
  paused:['いちじていし','Paused'],
  complete:['クリア','Crystal broken!'],
  over:['しゅうりょう','Game over'],
  next:['つぎのたま','Next ball…'],
  demo:['みほん','Demonstration'],
  clears:['クリア','Boards cleared'],
} as const;
type LcdWord=keyof typeof lcdWords;

function LcdLabel({language,label}:{language:'ja'|'en';label:LcdWord}){
  const [kana,en]=lcdWords[label];
  if(language==='en')return <span data-bv-lcd-word={label}>{en}</span>;
  // Hand-drawn shared kana outlines stand in for a Japanese font, so the
  // 128×64 LCD remains readable offline on a base-English computer.
  const width=lcdKanaWidth(kana)+2;
  return <svg className="bv-lcd-kana" data-bv-lcd-word={label} data-bv-kana={kana}
    viewBox={`0 0 ${width} 9`} style={{width:`min(100%, ${(width/9).toFixed(3)}em)`}}
    role="img" aria-label={kana} shapeRendering="crispEdges">
     <path fill="currentColor" d={lcdKanaPath(kana,1,1)}/>
  </svg>;
}

function Board({frame,mode}:{frame:BreakoutFrame|null;mode:Orientation}) {
  const physical=mode==='cabinet';
  const box=(x:number,y:number,width:number,height:number,spacing=0)=>{
    // Original museum proportions; projection only. Physics coordinates never rotate.
    return physical ? {x:(50-y)*2,y:x*2+2,width:height*2-spacing,height:width*2-spacing}
      : {x,y,width:width-spacing/2,height:height-spacing/2};
  };
  const score=(frame?.score??0).toString().padStart(5,'0'), active=frame?.status===GAME_PLAY||frame?.status===REFILL;
  return <svg className="bv-board" viewBox={physical?'0 0 128 64':'0 0 30 50'} preserveAspectRatio="xMidYMid meet"
     role="img" aria-label={physical?'128 × 64 arcade board':'30 × 50 vertical arcade board'} data-bv-board={mode}>
    <rect width={physical?128:30} height={physical?64:50} rx={physical?2:1} fill="#0a1025"/>
    <rect x={physical?.5:.16} y={physical?.6:.16} width={physical?103:29.65} height={physical?62.7:49.65}
      rx={physical?2:1} fill="none" stroke="#6583ab" strokeWidth={physical?.6:.25}/>
    {Array.from({length:5},(_,i)=><line key={i}
      {...(physical?{x1:12+i*16,y1:3,x2:12+i*16,y2:61}:{x1:.2,y1:10+i*8,x2:29.8,y2:10+i*8})}
      stroke="#273758" strokeWidth={physical?.28:.15} />)}
    {frame?.bricks.map((on,i)=>on&&<rect key={i} data-bv-brick={i}
      {...box((i%10)*3,3+2*Math.floor(i/10),3,2,1)}
      fill={colors[Math.floor(i/10)]} rx={physical?.6:.27} strokeWidth={physical?.2:.1} stroke="#edf7ff"/>
    )}
    {frame?.balls ? <rect data-bv-racket {...box(frame.racket,48,8,1,1)} fill="#a6e8ff" rx=".45"/> : null}
    {frame && active && <rect data-bv-ball {...box(frame.x,frame.y,1,1)} fill="#fff8da" rx={physical?.6:.28}/>}
    {physical&&<g aria-hidden="true">
      <text fill="#f8d693" fontSize="5" fontWeight="700" transform="translate(123 12) rotate(90)" letterSpacing="1">{score}</text>
      {Array.from({length:5},(_,i)=><circle key={i} cx="112" cy={20+i*6} r="1.8"
        fill={i<(frame?.balls??0)?'#c5f1fd':'#252c45'} stroke="#7494b8" strokeWidth=".28"/>)}
      <circle cx="114" cy="8" r="2.6" fill="none" stroke="#7191af" strokeWidth=".5"/>
      <path d="m114 4 1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#ffd38f"/>
    </g>}
  </svg>;
}

export default function BreakoutVPilot({
  onBack, coreBytes, language='ja', embedded=false, paused:hostPaused=false, onPlayable, onTrialEnd, onScore,
}:Props) {
  const pocketAudio=usePocketNativeAudio();
  const [orientation,setOrientation]=useState<Orientation>('cabinet');
  const [fast,setFast]=useState(false),[demo,setDemo]=useState(false),[muted,setMuted]=useState(false);
  const [frame,setFrame]=useState<BreakoutFrame|null>(null), [started,setStarted]=useState(false);
  const [menuPaused,setPaused]=useState(false), [error,setError]=useState(false),[loadKey,reload]=useState(0);
  const [trialResult,setTrialResult]=useState<boolean|null>(null);
  const [setup,setSetup]=useState(false),[heldTouch,setHeldTouch]=useState(0);
  const port=useRef<BreakoutPort|null>(null), pending=useRef(0), keys=useRef(new Set<string>());
  const touches=useRef(new Map<number,Direction>()), audio=useRef<AudioContext|null>(null);
  const focus=useRef<HTMLElement|null>(null), latest=useRef<BreakoutFrame|null>(null);
  const paused=hostPaused||(!embedded&&menuPaused), boardMode=embedded?'cabinet':orientation;
  const current=useRef({started,paused,orientation:boardMode,fast,demo,muted,embedded,onPlayable,onTrialEnd,onScore});
  current.current={started,paused,orientation:boardMode,fast,demo,muted,embedded,onPlayable,onTrialEnd,onScore};
  const result=useRef<boolean|null>(null);
  const nativeScore=useRef(0);
  const update=(next:BreakoutFrame)=>{latest.current=next;setFrame(next);};
  const clear=()=>{keys.current.clear();touches.current.clear();pending.current=0;};
  const captureTouches=()=>setHeldTouch(Array.from(touches.current.values()).reduce((value,dir)=>value|1<<DIRECTIONS.indexOf(dir),0));
  const tone=(cues:number)=>{
    try {
      const context=audio.current;
      if (!context||context.state!=='running'||!cues)return;
      const t=context.currentTime,g=context.createGain(),o=context.createOscillator();
      const lost=!!(cues&1),pierce=!!(cues&8);
      o.type='sine';o.frequency.setValueAtTime(lost?198:pierce?735:462,t);
      o.frequency.exponentialRampToValueAtTime(lost?98:pierce?1090:623,t+.058);
      g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.0005,t+.082);
      o.connect(g).connect(nativeDestination(pocketAudio, context));o.start(t);o.stop(t+.085);
    } catch { /* sound is optional */ }
  };

  function begin(forceMuted?:boolean){
    if(!port.current||latest.current?.status!==GAME_OVER)return;
    const modifiers=Array.from(touches.current.values());
    const opts:StartFlags={fast:current.current.fast||modifiers.includes('right')||keys.current.has('ArrowRight'),
      demo:current.current.demo||modifiers.includes('left')||keys.current.has('ArrowLeft'),muted:forceMuted??current.current.muted};
    if(!opts.muted)try{
      if(!audio.current&&typeof AudioContext!=='undefined')audio.current=new AudioContext();
      void audio.current?.resume().catch(()=>{});
    }catch{ /* browsers without audio can still play */ }
    clear();captureTouches();update(port.current.start(opts));setStarted(true);setPaused(false);
    requestAnimationFrame(()=>focusPocketCabinet(focus.current));
  }

  useEffect(()=>{
    let live=true;port.current=null;latest.current=null;result.current=null;nativeScore.current=0;
    setFrame(null);setStarted(false);setError(false);setTrialResult(null);
    loadBreakoutV(coreBytes).then(p=>{
      if(!live)return;
      port.current=p;
      if(!embedded){update(p.snapshot());return;}
      // The normal original start uses A/B release. Embedded only skips this
      // menu input, selecting original silent B; no ball/board state is injected.
      const boot=p.start({muted:true});
      // Original REFILL fills the 50 bricks on its next tick. It is not a
      // collision, and must not be reported to the host as a resolved round.
      const next=boot.status===REFILL?p.tick(0):boot;
      if(next.status!==GAME_PLAY||next.bricksLeft!==50){setError(true);return;}
      update(next);setStarted(true);current.current.onPlayable?.();
    },()=>{if(live)setError(true);});
    return()=>{live=false;clear();port.current=null;};
  },[coreBytes,loadKey,embedded]);

  useEffect(()=>{
    if(paused){clear();captureTouches();}
  },[paused]);

  useEffect(()=>{
    let req=0,last=0,budget=0;
    const pressed=(back:boolean)=>{
      const physical=current.current.orientation==='cabinet';
      const direction=back?(physical?'down':'right'):(physical?'up':'left');
      const map=back?(physical?['ArrowDown','s']:['ArrowRight','d']):(physical?['ArrowUp','w']:['ArrowLeft','a']);
      return map.some(k=>keys.current.has(k))||Array.from(touches.current.values()).includes(direction);
    };
    const frameTick=(now:number)=>{
      const p=port.current,f=latest.current;
      if (f&&p&&current.current.started&&!current.current.paused&&f.status!==GAME_OVER&&result.current===null
        &&(!current.current.embedded||!document.hidden)) {
        budget+=last ? Math.max(0,Math.min(85,now-last)) : 0;
        const rate=1000/f.fps;
        while(budget>=rate&&latest.current?.status!==GAME_OVER&&result.current===null){
          budget-=rate;
          const key=(pressed(false)?BV.up:0)|(pressed(true)?BV.down:0)|pending.current;
          pending.current=0;
          const next=p.tick(key);update(next);
          if(current.current.embedded){
            if(next.score!==nativeScore.current){
              nativeScore.current=next.score;
              current.current.onScore?.(next.score);
            }
            // Brick count (not time, score threshold, or paddle movement)
            // decides the challenge. Block the next native frame before calling
            // the host, which may swap out the component immediately.
            if(next.bricksLeft<50||next.status===GAME_OVER){
              result.current=next.bricksLeft<50;
              clear();captureTouches();setTrialResult(result.current);
              current.current.onTrialEnd?.(result.current);
            }
          }else tone(next.cues);
        }
      } else budget=0;
      last=now;req=requestAnimationFrame(frameTick);
    };
    req=requestAnimationFrame(frameTick);
    const down=(e:KeyboardEvent)=>{
      if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return;
      const k=e.key.length===1?e.key.toLowerCase():e.key;
      const physical=current.current.orientation==='cabinet';
      const move=physical?['ArrowUp','ArrowDown','w','s']:['ArrowLeft','ArrowRight','a','d'];
      if(current.current.started&&!current.current.paused&&result.current===null&&latest.current&&latest.current.status!==GAME_OVER&&move.includes(k)){
        e.preventDefault();keys.current.add(k);return;
      }
      if(current.current.embedded)return;
      if(latest.current?.status===GAME_OVER&&(k==='ArrowLeft'||k==='ArrowRight')&&e.target===focus.current){e.preventDefault();keys.current.add(k);return;}
      if(e.repeat)return;
      if(k==='Escape'&&current.current.started&&latest.current?.status!==GAME_OVER){
        e.preventDefault();clear();captureTouches();setPaused(!current.current.paused);
      }else if(k==='Enter'||k==='z'||k==='x'){
        if(latest.current?.status===GAME_OVER&&(k==='z'||k==='x'||e.target===focus.current)){e.preventDefault();begin(k==='x'?true:undefined);}
        else if(latest.current?.demo&&(k==='z'||k==='x')){e.preventDefault();pending.current|=k==='z'?BV.a:BV.b;}
      }
    };
    const up=(e:KeyboardEvent)=>keys.current.delete(e.key.length===1?e.key.toLowerCase():e.key);
    const hide=()=>{
      if(document.hidden&&current.current.started&&latest.current?.status!==GAME_OVER){
        clear();captureTouches();
        if(!current.current.embedded)setPaused(true);
      }
    };
    const blur=()=>{clear();captureTouches();};
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
    document.addEventListener('visibilitychange',hide);
    return()=>{cancelAnimationFrame(req);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',hide);clear();void audio.current?.close().catch(()=>{});};
  },[]);

  const hold=(direction:Direction,e:PointerEvent<HTMLButtonElement>)=>{
    if (e.button!==0||current.current.paused||result.current!==null)return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* still support the active button */ }
    touches.current.set(e.pointerId,direction);captureTouches();
  };
  const release=(e:PointerEvent<HTMLButtonElement>)=>{touches.current.delete(e.pointerId);captureTouches();};
  const done=frame?.status===GAME_OVER, running=Boolean(started&&frame&&!done&&trialResult===null);
  const isPhysical=boardMode==='cabinet';
  const word=(j:string,e:string)=>l(language,j,e);
  const menu=()=>{
    if(running){clear();captureTouches();setPaused(!paused);}
    else setSetup(!setup);
  };
  const gameAction=(b:boolean)=>{
    if(paused)return;
    if(done)begin(b ? true : muted);
    else if(frame?.demo)pending.current|=b?BV.b:BV.a;
  };
  const dirCopy:Record<Direction,[string,string]>={up:['上','Up'],left:['左','Left'],down:['下','Down'],right:['右','Right']};
  const controlTitle=(b:boolean)=>b?word('B 無音で開始・見本終了','B · start silent or leave demo'):word('A 開始・見本終了','A · start or leave demo');
  return <section ref={focus} tabIndex={-1} className="bv-pilot arduboy-device" data-bv={boardMode} data-bv-embedded={embedded||undefined}
      data-bv-fps={frame?.fps} data-bv-audio={frame?.sound?'on':'off'} data-bv-demo={frame?.demo ? 'yes' : undefined}
      data-bv-phase={error?'error':!frame?'loading':trialResult===true?'complete':trialResult===false?'over':paused?'paused':running?'active':started?'over':'ready'}
      aria-label={word('魔法科のクリスタルラリー','Crystal Rally')}>
   {!embedded&&<header className="bv-header">
     <div><small>{word('学習ローグ · 学園アーケード','LEARNING ROGUE · CAMPUS ARCADE')}</small>
     <h1>{word('魔法科のクリスタルラリー','Crystal Rally')}</h1></div>
     {onBack&&<button className="bv-setting" type="button" onClick={onBack}>{word('もどる','Back')}</button>}
   </header>}
   <div className="bv-stats">
     <span><small>{word('得点','SCORE')}</small> <strong data-bv-score>{frame?.score??0}</strong></span>
     <span><small>{word('残りの球','BALLS')}</small> <strong data-bv-lives>{started ? frame?.balls ?? 0 : 5} / 5</strong></span>
     <span><small>{embedded?word('割った結晶','CRYSTALS BROKEN'):word('結晶','BRICKS')}</small> <strong>{embedded?Math.min(1,50-(frame?.bricksLeft??50)):started?frame?.bricksLeft??50:50} / {embedded?1:50}</strong></span>
   </div>
   <PocketDeviceFrame native compact={embedded}
     state={error?'error':running?'play':'ready'}
     controlsLabel={word('ポケット筐体の操作','Pocket hardware controls')}
     menu={!embedded&&<button type="button" className="arduboy-case-reset"
       aria-label={running?(paused?word('つづける','Resume'):word('一時停止','Pause')):word('表示と速度の設定','Orientation and speed settings')}
       aria-expanded={!running?setup:undefined} onClick={menu}>MENU</button>}
     directions={DIRECTIONS.map((direction,i)=>{
       const active=isPhysical ? direction==='up'||direction==='down' : direction==='left'||direction==='right';
       return <button key={direction} type="button" className="arduboy-control"
        aria-label={word(...dirCopy[direction])} data-bv-dir={direction}
        data-bv-steer={active?(direction==='up'||direction==='left'?'forward':'back'):undefined}
        data-held={(heldTouch&(1<<i))?true:undefined} disabled={!frame||paused||trialResult!==null||(embedded&&!active)}
        onPointerDown={e=>hold(direction,e)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
        onClick={e=>{if(!e.detail&&active)pending.current|=direction==='up'||direction==='left'?BV.up:BV.down;}}
       />;
     })}
     actions={<>{[false,true].map(b=>embedded?<button key={String(b)} type="button" className="arduboy-control" disabled aria-hidden="true">{b?'B':'A'}</button>:<button key={String(b)} type="button" className="arduboy-control"
       aria-label={controlTitle(b)} title={controlTitle(b)} data-bv-start={!b||undefined} data-bv-button={b?'b':'a'}
       disabled={!frame||paused} onClick={()=>gameAction(b)}>{b?'B':'A'}</button>)}</>}
     lcd={<div className="bv-screen">
       <Board frame={frame} mode={boardMode}/>
       {(!running||paused)&&<div className="bv-screen-message" lang={language}>
         <LcdLabel language={language} label={error?'error':!frame?'loading':trialResult===true?'complete':paused?'paused':started?'over':'ready'}/>
         {!embedded&&started&&done&&<small className="bv-lcd-count">
           <LcdLabel language={language} label="clears"/>{language==='en'?': ': ' '}<span>{frame?.boardsCleared??0}</span>
         </small>}
       </div>}
       {running&&!paused&&frame?.status===BALL_LOST&&<p className="bv-drop" role="status" lang={language}><LcdLabel language={language} label="next"/></p>}
       {running&&!paused&&frame?.demo&&frame.status!==BALL_LOST&&<p className="bv-drop" lang={language}><LcdLabel language={language} label="demo"/></p>}
     </div>}
   />
   {error?<button type="button" className="bv-setting" onClick={()=>reload(n=>n+1)}>{word('読み込みなおす','Retry loading')}</button>
    : !embedded&&!running&&setup ? <div className="bv-setup">
     <fieldset><legend>{word('画面の向き','Orientation')}</legend>
       <button type="button" className="bv-setting" aria-pressed={isPhysical} onClick={()=>setOrientation('cabinet')}>{word('横向き（原版）','Original cabinet')}</button>
       <button type="button" className="bv-setting" aria-pressed={!isPhysical} onClick={()=>setOrientation('vertical')}>{word('縦向き','Upright')}</button>
     </fieldset>
     <fieldset><legend>{word('スピード','Speed')}</legend>
       <button type="button" className="bv-setting" aria-pressed={!fast} onClick={()=>setFast(false)}>{word('通常','Normal')}</button>
       <button type="button" className="bv-setting" aria-pressed={fast} onClick={()=>setFast(true)}>{word('2倍','2×')}</button>
     </fieldset>
     <div className="bv-start-row">
       <button type="button" className="bv-setting" aria-pressed={muted} onClick={()=>setMuted(!muted)}>{muted?word('音なし','Sound off'):word('音あり','Sound on')}</button>
       <button type="button" className="bv-setting" aria-pressed={demo} onClick={()=>setDemo(!demo)}>{word('見本プレイ','Demonstration')}</button>
     </div>
    </div> : null}
   <p className="bv-help">{embedded?word('上下でラケットを動かして、結晶を1個割ろう。','Move up and down to break one crystal.'):running?(isPhysical?word('上下を押したまま移動。キーボードは ↑ ↓。','Hold ↑/↓ to move.'):word('左右を押したまま移動。キーボードは ← →。','Hold ←/→ to move.'))
    : word('赤いボタンで開始。5球で50個。Z：有音、X：無音。','Start with a red button. Five balls, 50 crystals. Z: sound, X: silent.')}</p>
   {!embedded&&<p className="bv-credit">{word('原作ロジック','Original game logic')}: <a href="https://github.com/boochow/breakout-v/tree/ef2570848c8b49373d887a5f67f716003eacb56d">Breakout‑V · boochow</a> · <a href={breakoutAssetUrl('licenses/boochow-breakout-v-MIT.txt')}>MIT</a></p>}
  </section>;
}
