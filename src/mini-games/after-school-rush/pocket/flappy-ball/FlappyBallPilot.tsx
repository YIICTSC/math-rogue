import { nativeDestination, usePocketNativeAudio } from '../nativeAudio';
import {useEffect,useRef,useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {FB,flappyBallAssetUrl,loadFlappyBall,type FlappyFrame,type FlappyPort} from './flappyBallPort';
import type {LanguageMode} from '../../../../types';
import {lcdKanaPath,lcdKanaWidth} from '../lcdKana';
import './flappy-ball.css';

export type FlappyBallProps={
  onBack?:()=>void; coreBytes?:BufferSource; language?:'ja'|'en'; languageMode?:LanguageMode;
  palette?:'original'|'pocket';
  embedded?:boolean;paused?:boolean;seed?:number;
  onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
const ORDER=['up','left','down','right'] as const;
const LABELS={up:['上・羽ばたく','Up · flap','うえ・はばたく'],down:['下・羽ばたく','Down · flap','した・はばたく'],left:['左・サウンド切替','Left · toggle sound','ひだり・おとを きりかえる'],right:['右','Right','みぎ']} as const;
const KBD:Record<string,number>={ArrowUp:FB.up,ArrowDown:FB.down,ArrowLeft:FB.left,w:FB.up,s:FB.down,z:FB.a,x:FB.b,' ':FB.a};
const nativeSource='https://github.com/MLXXXp/FlappyBall/blob/263e70f240a6811541c3794d2d27bf8323d347a6/FlappyBall.ino';
type Palette=NonNullable<FlappyBallProps['palette']>;
const panel=(lang:'ja'|'en',j:string,e:string)=>lang==='ja'?j:e;

function Sky({frame,palette}:{frame:FlappyFrame|null;palette:Palette}){
 const mono=palette==='original', ink=mono?'#fff':'#ecf4ff', bg=mono?'#000':'#111f33';
 const aura=mono?'#fff':'#ffe6a2', pipe=mono?'#fff':'#78ccb2', dark=mono?'#000':'#234951';
 const veil=mono?'#000':'#233541', star=mono?'#fff':'#adc8be';
 const [y,x]=[frame?.y??31,frame?.x??32];
 return <svg viewBox="0 0 128 64" shapeRendering="crispEdges" role="img" aria-label="128 × 64" data-fb-lcd={palette}>
  <path fill={bg} d="M0 0h128v64H0z"/>
  <path fill={veil} d="M0 51h128v12H0z M0 42h14v9H0z M40 47h26v8H40z M93 44h14v8H93z"/>
  <path fill={star} d="M17 9h1v1h-1z M41 12h1v1h-1z M56 6h1v1h-1z M78 20h1v1h-1z M89 10h1v1h-1z M119 23h1v1h-1z M109 14h1v1h-1z"/>
  <path stroke={star} opacity={mono?0:.45} d="M0 56h128"/>
  {frame?.pipes.map((g,i)=><g key={i} data-fb-pipe={g.x} data-fb-gap-top={g.y}>
   <path d={`M${g.x} 0h12v${g.y}h-12z M${g.x} ${g.y+frame.gap}h12V63h-12z`} fill={dark} stroke={pipe} strokeWidth=".65"/>
   <path d={`M${g.x-2} ${g.y-3}h16v3h-16z M${g.x-2} ${g.y+frame.gap}h16v3h-16z`} fill={pipe}/>
   <path d={`M${g.x+2} 0V${Math.max(0,g.y-5)} M${g.x+9} ${g.y+frame.gap+5}V62`} fill="none" stroke={pipe} strokeWidth=".55"/>
  </g>)}
  <path stroke={ink} d="M0 63h128"/>
  <g data-fb-avatar={y} transform={`translate(${x} ${y})`}>
   {/* Original Spellwing design: satchel, pointed hood, wing and delivery seal. */}
   <path fill={aura} d={`M-7 ${-(frame?.wing??2)}l5 1 1 3-3 1z`}/>
   <path fill={ink} d="M-2-3h2L3-5v3l2 2-1 3H-3l-2-2v-2z"/>
   <path fill={bg} d="M1-1h1v1H1z M-2 2h3v1h-3z"/>
   <path fill={aura} d="M-4 1h2v2h-2z"/>
  </g>
  {!!frame?.rise&&frame.riseY>=0&&<text x={frame.riseX} y={Math.max(5,frame.riseY)} fill={ink} fontSize="6" fontWeight="bold">+{frame.score}</text>}
 </svg>;
}
const LCD_KANA={loading:'よみこみ',error:'よみこめない',paused:'いちじていし',complete:'クリア',ready:'スタート',over:'おしまい'} as const;
function LcdWord({word}:{word:string}) {
 const w=lcdKanaWidth(word)+2;
 return <svg className="fb-lcd-word" viewBox={`0 0 ${w} 9`} role="img" aria-label={word} data-fb-kana={word}>
  <path fill="currentColor" d={lcdKanaPath(word,1,1)} shapeRendering="crispEdges"/>
 </svg>;
}
export default function FlappyBallPilot({
 onBack,coreBytes,language='ja',languageMode,palette='original',embedded=false,paused:hostPause=false,
 seed,onPlayable,onTrialEnd,onScore,
}:FlappyBallProps){
 const pocketAudio=usePocketNativeAudio();
 const [frame,showFrame]=useState<FlappyFrame|null>(null),[error,setError]=useState(false),[reload,retry]=useState(0);
 const [menuPaused,setMenuPaused]=useState(false),[won,setWon]=useState<boolean|null>(null),[touchHints,setTouchHints]=useState(0);
 const paused=hostPause||(!embedded&&menuPaused);
 const live=useRef({paused,embedded,onPlayable,onTrialEnd,onScore});
 live.current={paused,embedded,onPlayable,onTrialEnd,onScore};
 const state=useRef<FlappyFrame|null>(null),port=useRef<FlappyPort|null>(null),terminal=useRef<boolean|null>(null),played=useRef(false);
 const keys=useRef(new Map<string,number>()), touch=useRef(new Map<number,number>()), latch=useRef(0);
 const audio=useRef<AudioContext|null>(null), randomSeed=useRef(1+Math.floor(Math.random()*2147483645));
 const clear=()=>{keys.current.clear();touch.current.clear();latch.current=0;setTouchHints(0);};
 const update=(f:FlappyFrame)=>{state.current=f;showFrame(f);};
 const lng=languageMode?(languageMode==='ENGLISH'?'en':'ja'):language;
 const t=(j:string,e:string,h=j)=>languageMode==='HIRAGANA'?h:panel(lng,j,e);
 const kana=lng!=='en';

 function unlock(){
   if(live.current.embedded||typeof AudioContext==='undefined')return;
   try {audio.current??=new AudioContext();void audio.current.resume().catch(()=>{});}catch{/* optional */}
 }
 function chime(cue:number){
   if(!cue||live.current.embedded)return;
   const context=audio.current;
   if(!context||context.state!=='running')return;
   try{
    if(cue&1 && !(cue&~1))return; // rapid flap feedback is visual only
    const o=context.createOscillator(), g=context.createGain(),at=context.currentTime;
    const fail=Boolean(cue&4);
    o.type='sine';o.frequency.setValueAtTime(fail?217:523,at);
    o.frequency.exponentialRampToValueAtTime(fail?130:880,at+.15);
    g.gain.setValueAtTime(.045,at);g.gain.exponentialRampToValueAtTime(.0001,at+.17);
    o.connect(g).connect(nativeDestination(pocketAudio, context));o.start(at);o.stop(at+.18);
   }catch{/* optional */}
 }
 useEffect(()=>{
   let valid=true;
   terminal.current=null;played.current=false;state.current=null;port.current=null;showFrame(null);setError(false);setWon(null);setMenuPaused(false);
   loadFlappyBall({bytes:coreBytes,seed:seed??(embedded?3:randomSeed.current),silent:embedded}).then(p=>{
     if(!valid)return;port.current=p;update(p.snapshot());
   },()=>{if(valid)setError(true);});
   return()=>{valid=false;port.current=null;keys.current.clear();touch.current.clear();latch.current=0;};
 },[coreBytes,seed,embedded,reload]);
 useEffect(()=>{if(paused)clear();},[paused]);

 useEffect(()=>{
   let handle=0,last=0,budget=0;
   const play=(now:number)=>{
     const p=port.current;
     if(p&&!live.current.paused&&!document.hidden&&terminal.current===null){
       budget+=last?Math.max(0,Math.min(now-last,90)):0;
       while(budget>=1000/30&&terminal.current===null){
         budget-=1000/30;
         let mask=latch.current;latch.current=0;
         keys.current.forEach(key=>{mask|=key;});touch.current.forEach(key=>{mask|=key;});
         for(const pad of navigator.getGamepads?.()??[]){
           if(!pad)continue;
           if((pad.axes[1]??0)<-.25||pad.buttons[12]?.pressed)mask|=FB.up;
           if((pad.axes[1]??0)>.25||pad.buttons[13]?.pressed)mask|=FB.down;
           if(!live.current.embedded&&((pad.axes[0]??0)<-.25||pad.buttons[14]?.pressed))mask|=FB.left;
           if(pad.buttons[0]?.pressed)mask|=FB.a;
           if(pad.buttons[1]?.pressed)mask|=FB.b;
           break;
         }
         const before=state.current,next=p.tick(mask);
         update(next);chime(next.cue);
         if(live.current.embedded&&!played.current&&next.status===1){played.current=true;live.current.onPlayable?.();}
         if(next.score!==(before?.score??0))live.current.onScore?.(next.score);
         if(live.current.embedded){
           if(next.status===2||(next.status===1&&next.score>=1)){
             terminal.current=next.status===1;setWon(terminal.current);clear();
             live.current.onTrialEnd?.(terminal.current);
           }
         }
       }
     }else budget=0;
     last=now;handle=requestAnimationFrame(play);
   };
   handle=requestAnimationFrame(play);
   const keydown=(e:KeyboardEvent)=>{
     if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||!port.current||live.current.paused||terminal.current!==null)return;
     const key=e.key.length===1?e.key.toLowerCase():e.key, bit=KBD[key];
     if(!bit||(live.current.embedded&&bit===FB.left))return;
     if(key===' '&&e.target instanceof HTMLElement&&e.target.closest('button,a,input'))return;
     e.preventDefault();if(e.repeat)return;unlock();keys.current.set(key,bit);latch.current|=bit;
   };
   const keyup=(e:KeyboardEvent)=>{keys.current.delete(e.key.length===1?e.key.toLowerCase():e.key);};
   const hidden=()=>{if(document.hidden)clear();};
   window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clear);
   document.addEventListener('visibilitychange',hidden);
   return()=>{cancelAnimationFrame(handle);window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clear);
     document.removeEventListener('visibilitychange',hidden);void audio.current?.close().catch(()=>{});audio.current=null;};
 },[]);
 const stateName=error?'error':!frame?'loading':won===true?'complete':won===false?'over':paused?'paused':frame.status===1?'active':frame.status===2?'over':'ready';
 const can=(bit:number)=>!!frame&&!paused&&terminal.current===null&&bit!==FB.right&&(!embedded||bit!==FB.left);
 const hold=(bit:number,e:ReactPointerEvent<HTMLButtonElement>)=>{
   if(e.button!==0||!can(bit))return;
   unlock();try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* still accept edge */}
   touch.current.set(e.pointerId,bit);latch.current|=bit;
   setTouchHints([...touch.current.values()].reduce((m,k)=>m|k,0));
 };
 const release=(e:ReactPointerEvent<HTMLButtonElement>)=>{
   touch.current.delete(e.pointerId);setTouchHints([...touch.current.values()].reduce((m,k)=>m|k,0));
 };
 const input=(bit:number,name:string,text?:string)=><button key={bit} type="button" className="arduboy-control"
   aria-label={name} data-fb-button={bit} data-held={(touchHints&bit)?true:undefined}
   disabled={!can(bit)} onPointerDown={e=>hold(bit,e)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
   onClick={e=>{if(e.detail===0&&can(bit)){unlock();latch.current|=bit;}}}>{text}</button>;
 return <section className="fb-pilot arduboy-device" lang={lng==='en'?'en':'ja'} aria-label={t('魔法科の風渡り','Spellwing Courier','まほうかの かぜわたり')}
    data-fb={stateName} data-fb-palette={palette} data-fb-embedded={embedded||undefined} data-fb-frame={frame?.frame}>
   {!embedded&&<header><div><small>{t('学習ローグ · 学園アーケード','LEARNING ROGUE · CAMPUS ARCADE','がくしゅうローグ · がくえんアーケード')}</small>
    <h1>{t('魔法科の風渡り','Spellwing Courier','まほうかの かぜわたり')}</h1></div>
    {onBack&&<button type="button" className="fb-option" onClick={onBack}>{t('もどる','Back')}</button>}
   </header>}
   <div className="fb-stats">
    <span>{t('通過','Gates','つうか')} <strong data-fb-score>{frame?.score??0}</strong>{embedded?' / 1':''}</span>
    {!embedded&&<span>{t('最高','Best','さいこう')} <strong data-fb-best>{frame?.best??0}</strong></span>}
    {!embedded&&<span data-fb-mute={frame?.silent||false}>{frame?.silent?t('音なし','Muted','おとなし'):t('音あり','Sound on','おとあり')}</span>}
   </div>
   <PocketDeviceFrame native compact={embedded} state={stateName==='active'?'play':stateName}
     controlsLabel={t('ポケット筐体の操作','Pocket hardware controls','ポケットゲームの そうさ')}
     menu={!embedded&&<button type="button" className="arduboy-case-reset" aria-label={paused?t('つづける','Resume'):t('一時停止','Pause','いちじていし')}
       disabled={!frame||hostPause} onClick={()=>{clear();setMenuPaused(p=>!p);}}>MENU</button>}
     directions={ORDER.map(name=>input(FB[name],t(LABELS[name][0],LABELS[name][1],LABELS[name][2])))}
     actions={<>{input(FB.a,t('A 羽ばたく','A · flap','A はばたく'),'A')}{input(FB.b,t('B 羽ばたく','B · flap','B はばたく'),'B')}</>}
     lcd={<div className="fb-screen">
      <Sky frame={frame} palette={palette}/>
      {stateName!=='active'&&<div className="fb-message" data-fb-message={stateName}>
       {kana?<><LcdWord word={LCD_KANA[stateName]}/>
        {stateName==='over'&&frame&&frame.ending>=3&&<>
         <small className="fb-lcd-results"><LcdWord word="スコア"/> {frame.score} · <LcdWord word="ベスト"/> {frame.best}</small>
         {!embedded&&<small className="fb-lcd-results">A / B <LcdWord word="もういちど"/></small>}
        </>}
       </>:stateName==='loading'?t('準備中…','Loading…'):stateName==='error'?t('読み込めませんでした','Could not load the game')
       :stateName==='paused'?t('一時停止','Paused'):stateName==='complete'?t('門をくぐった！','Gate cleared!')
       :stateName==='ready'?t('羽ばたいて出発','Flap to start')
       :frame&&frame.ending>=3?<>{t('ゲーム終了','Game over')}
          <small>{t('通過','Gates','つうか')} {frame.score} ・ {t('最高','Best','さいこう')} {frame.best}</small>
          {!embedded&&<small>{t('A / B でやり直す','A / B to return')}</small>}</>:t('ゲーム終了','Game over')}
      </div>}
     </div>}
   />
   {error&&<button type="button" className="fb-option" onClick={()=>retry(n=>n+1)}>{t('読み込みなおす','Retry loading','よみこみなおす')}</button>}
   <p className="fb-help">{embedded?t('A・B・上下で羽ばたき、門を1つくぐろう。','Flap with A, B, Up or Down and clear one gate.'):
      t('A・B・上下で羽ばたく。←で音切替。PC：Z・X・↑・↓。','A/B/Up/Down flap. Left toggles sound. Keyboard: Z, X, Up and Down.')}</p>
   {!embedded&&<p className="fb-credit">{t('原作ロジック','Original logic','げんさくロジック')}: <a href={nativeSource}>Flappy Ball · Chris Martinez / Scott Allen</a> ·
    {' '}<a href={flappyBallAssetUrl('licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt')}>BSD-3-Clause</a></p>}
 </section>;
}
