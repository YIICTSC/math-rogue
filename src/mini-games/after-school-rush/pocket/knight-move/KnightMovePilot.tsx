import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {loadKnight,readKnight,KnightPhase,type KnightCore,type KnightPalette,type KnightScreen} from './knightMoveCore';
import {renderKnight} from './knightMoveVisual';
import './knightMove.css';
const C={
 title:['ナイトムーブ（Knight Move）｜学ロとび石道場','Knight Move: Learning Rogue Stepping-Stone Dojo','ナイトムーブ（Knight Move）｜がくロ とびいし どうじょう'],
 brand:['ナイトムーブ（Knight Move）','Knight Move','ナイトムーブ（Knight Move）'],
 edition:['学ロとび石道場','Learning Rogue Stepping-Stone Dojo','がくロ とびいし どうじょう'],
 loading:['とび石の準備中…','Preparing the stepping stones…','とびいしの じゅんびちゅう…'],
 error:['とび石が読み込めませんでした','Could not load the stepping stones','とびいしが よみこめませんでした'],
 titleHelp:['AまたはBで道場に入る。','A or B enters the dojo.','Aか Bで どうじょうへ。'],
 select:['左右で課題を選び、Aで始める。','Select a route with Left/Right, then A to start.','さゆうで えらんで、Aで はじめる。'],
 ready:['着地候補を確認してスタート。','Check the landing spot and get ready.','とびさきを みて じゅんび。'],
 game:['自動でL字に跳ぶ。左右で向きを変え、Bで着地を早める。白いひし形を集めよう。','Jump automatically in an L. Steer with Left/Right and land sooner with B. Collect the diamonds.','じどうで Lじに とぶ。さゆうで むきを かえ、Bで はやく おりる。ひしがたを あつめよう。'],
 first:['最初のひし形へBで着地。着地の枠が出たら、右を1回押して次のひし形へ。','Land on the first diamond with B. When the landing frame reappears, tap Right once to aim at the next diamond.','Bで さいしょの ひしがたへ。わくが でたら、みぎを 1かい おして つぎの ひしがたへ。'],
 fast:['着地するまで向きは変わらない。','The direction is fixed until landing.','おりるまで むきは かわらない。'],
 pause:['Aで選ぶ、Bで再開。','A selects, B resumes.','Aで えらぶ、Bで さいかい。'],
 won:['すべてのひし形を集めた！ Aで次の面、Bで一覧。','Collected every diamond. A for the next route, B for the list.','ひしがたを ぜんぶ あつめた！ Aで つぎ、Bで いちらん。'],
 fail:['すでに穴のある床には着地できません。Bでやり直し。','An open hole cannot hold you. B retries.','あなには おりられない。Bで やりなおし。'],
 trialWin:['ひし形をすべて集めた！','Every diamond collected!','ひしがたを ぜんぶ あつめた！'],
 trialFail:['穴に落ちた！','You fell through a hole!','あなに おちた！'],
 done:['10の課題すべてクリア。','All ten routes complete.','10の かだいを ぜんぶ クリア。'],
 canvas:['ナイトがL字で跳ぶとび石の道場','Stepping-stone dojo with an L-jumping knight','Lじで とぶ ナイトの とびいし どうじょう'],
 back:['戻る','Back','もどる'], up:['上','Up','うえ'], left:['左','Left','ひだり'], down:['下','Down','した'], right:['右','Right','みぎ'],
 original:['原作','Based on','げんさく'],source:['出典','Source','しゅってん'],
}as const;
const SOURCE='https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/knightmove/game.cpp';
const SAVE='learning-rogue:knight-move:v1';
const asset=(name:string)=>new URL('arcade/knight-move-pilot/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16};
const fromPad=()=>{
 let m=0;
 try{for(const p of navigator.getGamepads?.()??[]){if(!p?.connected)continue;
  if(p.buttons[14]?.pressed||(p.axes[0]??0)<-.25)m|=1;
  if(p.buttons[15]?.pressed||(p.axes[0]??0)>.25)m|=2;
  if(p.buttons[12]?.pressed||(p.axes[1]??0)<-.25)m|=4;
  if(p.buttons[13]?.pressed||(p.axes[1]??0)>.25)m|=8;
  if(p.buttons[0]?.pressed)m|=16;if(p.buttons[1]?.pressed)m|=32;break;
 }}catch{}
 return m;
};

export type KnightMoveSlots={lcd:ReactNode;directions:[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu:ReactNode;native:true;compact:boolean};
type Props={languageMode?:LanguageMode;palette?:KnightPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;
 renderDevice?:(slots:KnightMoveSlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
export function KnightMovePilot({languageMode='JAPANESE',palette='original',paused=false,embedded=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,device=!!renderDevice;
 const frame=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<KnightCore|null>(null);
 const held=useRef(new Map<string,number>()),pulse=useRef(0),ended=useRef(false);
 const recent=useRef<{mask:number;at:number}|null>(null);
 const [screen,setScreen]=useState<KnightScreen>(),[error,setError]=useState(false);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const release=()=>{held.current.clear();pulse.current=0;core.current?.knight_release();};
 const press=(id:string,mask:number)=>{if(!core.current||live.current.paused||ended.current)return;held.current.set(id,mask);pulse.current|=mask;};
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,reported=false,wrote=1,published='',vis='',neutralFrame=false;
  release();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{last=budget=0;neutralFrame=true;release();};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  const update=(c:KnightCore,ms:number)=>{
    if(stop.signal.aborted)return;
    if(document.hidden){blur();raf=requestAnimationFrame(t=>update(c,t));return;}
    const st=live.current,r=c.knight_read;
    if(st.paused){release();budget=0;neutralFrame=true;}
    else if(last&&!ended.current)budget+=Math.min(60,ms-last);
    last=ms;
    while(budget>=1000/60&&!ended.current){
       let input=pulse.current;pulse.current=0;held.current.forEach(k=>{input|=k;});
       const pad=fromPad();if(!pad&&neutralFrame)neutralFrame=false;if(!neutralFrame)input|=pad;
       c.knight_tick(input);budget-=1000/60;
       if(r(0)===KnightPhase.Moving&&!reported){reported=true;st.onPlayable?.();}
       if(r(0)===KnightPhase.Result){
         if(trial){ended.current=true;if(r(17)>0)st.onScore?.(r(11));st.onTrialEnd?.(r(17)>0);}
         else if(r(2)>wrote){wrote=r(2);try{localStorage.setItem(SAVE,String(wrote));}catch{}st.onScore?.(wrote-1);}
       }
    }
    const k=[r(0),r(1),r(2),r(3),r(4),r(5),r(6),r(8),r(11),r(15),r(16),r(17)].join(),p=k+':'+[r(7),r(20),r(21),st.languageMode,st.palette].join();
    if(k!==published||p!==vis){
      const s=readKnight(c);
      if(k!==published){published=k;setScreen(s);}
      if(p!==vis){const ctx=canvas.current?.getContext('2d');if(ctx){vis=p;renderKnight(ctx,s,st.palette,st.languageMode!=='ENGLISH');}}
    }
    raf=requestAnimationFrame(t=>update(c,t));
  };
  void loadKnight(coreUrl??asset('core.wasm'),stop.signal).then(c=>{
    if(stop.signal.aborted)return;
    core.current=c;
    if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=11)wrote=n;}catch{}
    c.knight_reset(wrote,trial?1:0);if(trial)c.knight_open(0);
    if(!live.current.paused&&!frame.current?.contains(document.activeElement))focusPocketCabinet(frame.current);
    raf=requestAnimationFrame(t=>update(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{stop.abort();cancelAnimationFrame(raf);blur();core.current=null;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,trial,device]);
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const k=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!k)return;
  e.preventDefault();if(down){if(!e.repeat)press(e.code,k);}else held.current.delete(e.code);
 };
 const onTouch=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
  if(e.button!==0||!screen||paused||ended.current)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);recent.current={mask:m,at:performance.now()};press('p'+e.pointerId,m);
 };
 const l=(copy:Parameters<typeof gameText>[1])=>gameText(languageMode,copy);
 const button=(mask:number,aria:string,glyph:string)=><button type="button" key={mask} className={device?'arduboy-control':undefined}
    aria-label={aria} data-knight-button={mask} aria-disabled={paused||ended.current||undefined} disabled={!screen}
    onPointerDown={e=>onTouch(e,mask)} onPointerUp={e=>{held.current.delete('p'+e.pointerId);recent.current={mask,at:performance.now()};}}
    onPointerCancel={e=>{held.current.delete('p'+e.pointerId);pulse.current&=~mask;}} onLostPointerCapture={e=>held.current.delete('p'+e.pointerId)}
    onClick={e=>{
     if(paused||ended.current)return;
     const v=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}},last=recent.current;
     if(e.detail===0&&!v.pointerType&&!v.sourceCapabilities?.firesTouchEvents&&!(last?.mask===mask&&performance.now()-last.at<350))pulse.current|=mask;
    }}>{device&&mask<16?null:glyph}</button>;
 const directions:[ReactNode,ReactNode,ReactNode,ReactNode]=[button(4,l(C.up),'▲'),button(1,l(C.left),'◀'),button(8,l(C.down),'▼'),button(2,l(C.right),'▶')];
 const actions=[button(16,'A','A'),button(32,'B','B')];
 const lcd=<canvas ref={canvas} width={128} height={64} aria-label={l(C.canvas)}/>;

 const guide=error?C.error:!screen?C.loading:
  screen.phase===KnightPhase.Title?C.titleHelp:screen.phase===KnightPhase.Shelf?C.select:
  screen.phase===KnightPhase.Ready?C.ready:screen.phase===KnightPhase.Pause?C.pause:screen.phase===KnightPhase.Ending?C.done:
  screen.phase===KnightPhase.Result||screen.phase===KnightPhase.Falling?(screen.outcome===1?(trial?C.trialWin:C.won):(trial?C.trialFail:C.fail)):
  screen.fast?C.fast:screen.stage===0&&screen.beacons<2?C.first:C.game;
 return <section ref={frame} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'} aria-label={l(C.title)}
   className={device?'knight-move-pilot arduboy-device':'knight-move-pilot'} data-knight-move-device={device||undefined}
   data-knight-phase={screen?.phase} data-knight-stage={screen?.stage} data-knight-x={screen?.x} data-knight-y={screen?.y}
   data-knight-tx={screen?.tx} data-knight-ty={screen?.ty} data-knight-wait={screen?.wait} data-knight-beacons={screen?.beacons}
   data-knight-moves={screen?.moves} data-knight-fast={Number(!!screen?.fast)} data-knight-outcome={screen?.outcome} data-knight-unlocked={screen?.unlocked}
   onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))release();}}>
   {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{l(C.back)}</button>}<h1><span>{l(C.brand)}</span>{' '}<small>{l(C.edition)}</small></h1></header>}
   <figure>{renderDevice?renderDevice({lcd,directions,actions,menu:null,native:true,compact:embedded}):lcd}
     <figcaption aria-live="polite">{l(guide)}</figcaption></figure>
   <p>{l(guide)}</p>
   {!device&&<div className="knight-move-buttons">{directions}{actions}</div>}
   {!embedded&&<footer>{l(C.original)}{' '}Knight Move © OBONO ·{' '}
     <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
     <a href={SOURCE} target="_blank" rel="noopener noreferrer">{l(C.source)}</a>
   </footer>}
 </section>;
}
export default KnightMovePilot;
