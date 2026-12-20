import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {STAR_W,STAR_H,STAR_HZ,loadStarCross,starSnapshot,type StarCore,type StarPalette,type StarScreen} from './starcrossCore';
import {renderStarCross,starViewport} from './starcrossVisual';
import './starcross.css';

const COPY={
 title:['学ロ星読みパズル','Starcross','がくロ ほしよみ パズル'],
 guide:['数字順に連続した星を点灯。数字の間は1マス以上あける。Aで点灯、Bで×。','Light consecutive groups in clue order with at least one gap. A lights; B marks X.','すうじの じゅんに ほしを つける。すうじの あいだは 1マス あける。Aで ほし、Bで ×。'],
 fullHelp:['Aで始める。前の面を解くと、次の星座が開く。','A starts. Solve a constellation to unlock the next.','Aで はじめる。まえの めんを とくと、つぎの せいざが あそべる。'],
 choose:['左右で星座を選ぶ。Aで遊ぶ、Bで戻る。','Choose a constellation with left or right. A plays; B goes back.','さゆうで せいざを えらぶ。Aで あそぶ、Bで もどる。'],
 exitHelp:['A＋Bを長押しで中断。','Hold A+B to open the leave prompt.','Aと Bを ながおしすると、ちゅうだんの かくにん。'],
 confirm:['Aで一覧へ。Bで続ける。途中のマスは保存されます。','A returns to the list; B resumes. Your work is saved.','Aで いちらんへ。Bで つづける。とちゅうは ほぞんされる。'],
 clear:['星座が見つかった！ Aで次へ、Bで一覧。','Constellation found! A for the next one, B for the list.','せいざが みつかった！ Aで つぎへ、Bで いちらん。'],
 trialClear:['星座クリア！','Constellation found!','せいざ クリア！'],
 complete:['全12星座を発見！','All 12 constellations found!','ぜん12の せいざを はっけん！'],
 canvas:['上と左に数字のヒント、中央に星座の盤面','Number clues above and left; constellation grid in the center','うえと ひだりに すうじの ヒント。まんなかに せいざの ばんめん。'],
 loading:['読み込み中…','Loading…','よみこみちゅう…'],error:['星座を読み込めませんでした','Could not load the constellation','せいざを よみこめませんでした'],
 back:['戻る','Back','もどる'],up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 original:['原作','Based on','げんさく'],source:['出典','Source','しゅってん'],
}as const;
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16};
const storageKey='learning-rogue:starcross:v1';
const sourceLink='https://github.com/Press-Play-On-Tape/PiCross/blob/4dfa904678b4cd625d37e93fbd068e89763a4872/PiCross/src/entities/Puzzle.cpp';
const asset=(name:string)=>new URL('arcade/starcross-pilot/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
type Saved={cells:number[];x:number;y:number;edits:number};
type Progress={unlocked:number;boards:Record<string,Saved>};
const readProgress=():Progress=>{
 const result:Progress={unlocked:1,boards:{}};
 try{
  const input=JSON.parse(localStorage.getItem(storageKey)??'null');
  if(!input||typeof input!=='object')return result;
  if(Number.isInteger(input.unlocked)&&input.unlocked>=1&&input.unlocked<=13)result.unlocked=input.unlocked;
  if(!input.boards||typeof input.boards!=='object')return result;
  for(let i=1;i<=12;i++){
    const row=input.boards[i];
    if(row&&Array.isArray(row.cells)&&row.cells.length<=144&&row.cells.every((x:unknown)=>x===0||x===1||x===2)){
      result.boards[i]={cells:row.cells,x:Number.isInteger(row.x)?Math.max(0,row.x):0,
        y:Number.isInteger(row.y)?Math.max(0,row.y):0,edits:Number.isInteger(row.edits)?Math.max(0,Math.min(65535,row.edits)):0};
    }
  }
 }catch{}
 return result;
};
const padMask=(p:Gamepad)=>{
 let k=0;
 if(p.buttons[14]?.pressed||(p.axes[0]??0)<-.25)k|=1;if(p.buttons[15]?.pressed||(p.axes[0]??0)>.25)k|=2;
 if(p.buttons[12]?.pressed||(p.axes[1]??0)<-.25)k|=4;if(p.buttons[13]?.pressed||(p.axes[1]??0)>.25)k|=8;
 if(p.buttons[0]?.pressed)k|=16;if(p.buttons[1]?.pressed)k|=32;return k;
};
export type StarCrossDeviceSlots={lcd:ReactNode;directions:[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu:ReactNode;native:true;compact:boolean};
type Props={
 languageMode?:LanguageMode;palette?:StarPalette;coreUrl?:string;embedded?:boolean;paused?:boolean;
 renderDevice?:(slots:StarCrossDeviceSlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
export function StarCrossPilot({languageMode='JAPANESE',palette='original',coreUrl,embedded=false,paused=false,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const canvas=useRef<HTMLCanvasElement>(null),panel=useRef<HTMLElement>(null),core=useRef<StarCore|null>(null);
 const held=useRef(new Map<string,number>()),pulse=useRef(0),done=useRef(false),pointer=useRef<{time:number;key:number}|null>(null);
 const [screen,setScreen]=useState<StarScreen>(),[error,setError]=useState(false);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const trial=embedded&&!!onTrialEnd,device=!!renderDevice,l=(copy:Parameters<typeof gameText>[1])=>gameText(languageMode,copy);
 const release=()=>{held.current.clear();pulse.current=0;core.current?.starcross_cancel_input();};
 const press=(name:string,k:number)=>{if(!core.current||live.current.paused||done.current)return;held.current.set(name,k);pulse.current|=k;};
 useEffect(()=>{
  const cancel=new AbortController();let raf=0,last=0,budget=0,key='',paint='',activated=false,session=0,savedKey='',lastCleared=0;
  let progress:Progress={unlocked:1,boards:{}};
  done.current=false;setError(false);setScreen(undefined);release();
  const blur=()=>{last=budget=0;release();};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  const save=()=>{if(!trial)try{localStorage.setItem(storageKey,JSON.stringify(progress));}catch{}};
  const launch=(c:StarCore)=>{
    const r=c.starcross_read;
    if(r(0)!==2||session===r(12))return;
    session=r(12);lastCleared=0;savedKey='';
    if(!trial){
      const previous=progress.boards[r(1)],n=r(5);
      if(previous&&previous.cells.length===n*n){
        previous.cells.forEach((v,i)=>c.starcross_restore_cell(i,v));c.starcross_finish_resume(previous.x,previous.y,previous.edits);
      }
    }
    if(!activated){activated=true;live.current.onPlayable?.();}
  };
  const draw=(c:StarCore,now:number)=>{
    if(cancel.signal.aborted)return;
    if(document.hidden){blur();raf=requestAnimationFrame(t=>draw(c,t));return;}
    const cfg=live.current,r=c.starcross_read;
    if(cfg.paused){release();budget=0;}else if(last&&!done.current)budget+=Math.min(65,now-last);
    last=now;
    while(budget>=1000/STAR_HZ&&!done.current){
      let m=pulse.current;pulse.current=0;held.current.forEach(k=>{m|=k;});
      try{for(const p of navigator.getGamepads?.()??[]){if(p?.connected){m|=padMask(p);break;}}}catch{}
      if(trial&&(m&48)===48)m&=15;
      c.starcross_tick(m);budget-=1000/STAR_HZ;launch(c);
      const phase=r(0),stage=r(1);
      if(phase===4){
        if(trial){done.current=true;cfg.onScore?.(r(8));cfg.onTrialEnd?.(true);}
        else if(lastCleared!==stage){
          lastCleared=stage;progress.unlocked=Math.max(progress.unlocked,r(10)?r(9)+1:r(2));delete progress.boards[stage];save();
        }
      }
      if(!trial&&phase===2){
        const fingerprint=[stage,r(3),r(4),r(6),r(11)].join();
        if(r(6)>0&&fingerprint!==savedKey){
          savedKey=fingerprint;
          progress.boards[stage]={cells:Array.from({length:r(5)*r(5)},(_,i)=>r(32+i)),x:r(3),y:r(4),edits:r(6)};save();
        }
      }
    }
    const serial=[r(0),r(1),r(2),r(3),r(4),r(6),r(7),r(11),r(14)].join(),visible=serial+cfg.palette+cfg.languageMode;
    if(key!==serial||paint!==visible){
      const snap=starSnapshot(c);
      if(key!==serial){key=serial;setScreen(snap);}
      if(paint!==visible){const ctx=canvas.current?.getContext('2d');if(ctx){paint=visible;renderStarCross(ctx,snap,cfg.palette,cfg.languageMode==='ENGLISH'?'en':'kana',trial);}}
    }
    raf=requestAnimationFrame(t=>draw(c,t));
  };
  void loadStarCross(coreUrl??asset('core.wasm'),cancel.signal).then(c=>{
    if(cancel.signal.aborted)return;
    core.current=c;c.starcross_reset();
    if(trial){for(const k of [16,0,16,0])c.starcross_tick(k);launch(c);}
    else {progress=readProgress();c.starcross_restore_unlock(progress.unlocked);}
    if(!live.current.paused&&!panel.current?.contains(document.activeElement))focusPocketCabinet(panel.current);
    raf=requestAnimationFrame(t=>draw(c,t));
  }).catch(()=>{if(!cancel.signal.aborted)setError(true);});
  return ()=>{cancel.abort();cancelAnimationFrame(raf);blur();core.current=null;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,trial,device]);
 const keyHandler=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  if(e.key==='Enter'&&e.target instanceof HTMLButtonElement)return;
  const m=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!m)return;
  e.preventDefault();if(!down){held.current.delete(e.code);return;}
  if(!e.repeat)press(e.code,m);
 };
 const touch=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
  if(e.button!==0||!screen||paused||done.current)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);pointer.current={time:performance.now(),key:m};press('p'+e.pointerId,m);
 };
 const control=(name:string,glyph:string,m:number)=><button type="button" key={m} className={device?'arduboy-control':undefined}
   data-starcross-button={m} aria-label={name} aria-disabled={paused||done.current||undefined} disabled={!screen}
   onPointerDown={e=>touch(e,m)} onPointerUp={e=>{held.current.delete('p'+e.pointerId);pointer.current={time:performance.now(),key:m};}}
   onPointerCancel={e=>{held.current.delete('p'+e.pointerId);pulse.current&=~m;}} onLostPointerCapture={e=>held.current.delete('p'+e.pointerId)}
   onClick={e=>{
     if(paused||done.current)return;
     const ev=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}},last=pointer.current;
     if(e.detail===0&&!ev.pointerType&&!ev.sourceCapabilities?.firesTouchEvents&&!(last?.key===m&&performance.now()-last.time<350))pulse.current|=m;
   }}>{device&&m<16?null:glyph}</button>;
 const dirs:[ReactNode,ReactNode,ReactNode,ReactNode]=[control(l(COPY.up),'▲',4),control(l(COPY.left),'◀',1),control(l(COPY.down),'▼',8),control(l(COPY.right),'▶',2)];
 const actions=[control('A','A',16),control('B','B',32)];
 const lcd=<canvas ref={canvas} width={STAR_W} height={STAR_H} aria-label={l(COPY.canvas)}/>;
 const guide=error?COPY.error:!screen?COPY.loading:screen.phase===0?COPY.fullHelp:screen.phase===1?COPY.choose:screen.phase===3?COPY.confirm
  :screen.phase===4?(trial?COPY.trialClear:COPY.clear):screen.phase===5?COPY.complete:COPY.guide;
 return <section ref={panel} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'} className={device?'starcross-pilot arduboy-device':'starcross-pilot'}
   aria-label={l(COPY.title)} data-starcross-device={device||undefined} data-starcross-phase={screen?.phase} data-starcross-stage={screen?.stage}
   data-starcross-x={screen?.x} data-starcross-y={screen?.y} data-starcross-n={screen?.n} data-starcross-moves={screen?.edits}
   data-starcross-lit={screen?.lit} data-starcross-matched={screen?.matched} data-starcross-unlocked={screen?.unlocked}
   data-starcross-scroll-row={screen?.n?starViewport(screen).from:undefined}
   onKeyDown={e=>keyHandler(e,true)} onKeyUp={e=>keyHandler(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))release();}}>
   {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{l(COPY.back)}</button>}<h1>{l(COPY.title)}</h1></header>}
   <figure>{renderDevice?renderDevice({lcd,directions:dirs,actions,menu:null,native:true,compact:embedded}):lcd}
     <figcaption aria-live="polite">{l(guide)}</figcaption></figure>
   <p>{l(guide)}{!trial&&screen?.phase===2?<> {' '}{l(COPY.exitHelp)}</>:null}</p>
   {!device&&<div className="starcross-buttons">{dirs}{actions}</div>}
   {!embedded&&<footer>{l(COPY.original)}{' '}PiCross © Press Play On Tape ·{' '}
     <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">BSD-3-Clause</a>
     {' · '}<a href={sourceLink} target="_blank" rel="noopener noreferrer">{l(COPY.source)}</a> · <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{l(COPY.source)} (TXT)</a>
   </footer>}
 </section>;
}
