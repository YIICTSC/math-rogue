import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {JOIN_W,JOIN_H,JOIN_KEYS,joinerySnapshot,loadJoinery,type JoineryCore,type JoineryScreen,type JoinPalette} from './joineryCore';
import {renderJoinery} from './joineryVisual';
import './joinery.css';

const COPY={
 title:['学ロつぎ板工房','Joinery Lab','がくロ つぎいた こうぼう'],
 help:['Bで取る・置く。Aを押しながら左右で回し、上下でうら返す。','B picks up or puts down. Hold A with left/right to rotate, or up/down to flip.','Bで とる・おく。Aを おしながら、さゆうで まわす、うえ・したで うらがえす。'],
 goal:['板を動かして、光る型をすべて埋めよう。','Fit every piece into the outlined shape.','いたを うごかし、ひかる かたを ぜんぶ うめよう。'],
 menu:['Bですぐ遊ぶ。Aで面選択、左右で選ぶ。','B for quick play. A opens the level selector; choose with left or right.','Bで すぐに あそぶ。Aで めんせんたく、さゆうで えらぶ。'],
 pause:['Aで面選択へ戻る。Bで続ける。','A returns to level select. B resumes.','Aで めんせんたくへ。Bで つづける。'],
 clear:['ぴったり！ Aで次の面、Bで面選択へ。','Perfect fit! A for the next level, B for level select.','ぴったり！ Aで つぎへ、Bで めんせんたくへ。'],
 trialClear:['ぴったり！','Perfect fit!','ぴったり！'],
 all:['全8面クリア！','All eight stages cleared!','ぜん8めん クリア！'],
 wait:['読み込み中…','Loading…','よみこみちゅう…'],error:['つぎ板を読み込めませんでした','Could not load Joinery Lab','つぎいたを よみこめませんでした'],
 visual:['左右に板、中央に組み立てる型','Piece trays flank the assembly template','さゆうに いた、まんなかに くみたてる かた'],
 back:['戻る','Back','もどる'],up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 original:['原作','Based on','げんさく'],license:['出典','Source','しゅってん'],
} as const;
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:32,Escape:16};
const keySave='learning-rogue:pocket-joinery:v1';
const asset=(file:string)=>new URL('arcade/joinery-pilot/'+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const sourceLink='https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/chiemagari/puzzle.cpp';
export type JoineryDeviceSlots={lcd:ReactNode;directions:[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu:ReactNode;native:true;compact:boolean};
type Props={
  languageMode?:LanguageMode;palette?:JoinPalette;coreUrl?:string;embedded?:boolean;paused?:boolean;
  renderDevice?:(slots:JoineryDeviceSlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
const padMask=(p:Gamepad)=>{
 let m=0;
 if(p.buttons[14]?.pressed||(p.axes[0]??0)<-.25)m|=1;if(p.buttons[15]?.pressed||(p.axes[0]??0)>.25)m|=2;
 if(p.buttons[12]?.pressed||(p.axes[1]??0)<-.25)m|=4;if(p.buttons[13]?.pressed||(p.axes[1]??0)>.25)m|=8;
 if(p.buttons[0]?.pressed)m|=16;if(p.buttons[1]?.pressed)m|=32;return m;
};
export function JoineryPilot({languageMode='JAPANESE',palette='original',coreUrl,embedded=false,paused=false,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const panel=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),native=useRef<JoineryCore|null>(null);
 const [screen,setScreen]=useState<JoineryScreen>(),[error,setError]=useState(false);
 const held=useRef(new Map<string,number>()),pulse=useRef(0),done=useRef(false);
 const pointer=useRef<{at:number;mask:number}|null>(null);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const trial=embedded&&!!onTrialEnd,device=!!renderDevice,t=(copy:Parameters<typeof gameText>[1])=>gameText(languageMode,copy);
 const resetControls=()=>{held.current.clear();pulse.current=0;native.current?.joinery_cancel_input();};
 const press=(name:string,m:number)=>{if(native.current&&!live.current.paused&&!done.current){held.current.set(name,m);pulse.current|=m;}};
 useEffect(()=>{
   const abort=new AbortController();let raf=0,last=0,bank=0,key='',visual='',ready=false,best=1;
   done.current=false;resetControls();setScreen(undefined);setError(false);
   const clear=()=>{last=bank=0;resetControls();};
   window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
   const draw=(core:JoineryCore,tick:number)=>{
      if(abort.signal.aborted)return;
      if(document.hidden){clear();raf=requestAnimationFrame(n=>draw(core,n));return;}
      const cfg=live.current,r=core.joinery_read;
      if(cfg.paused){resetControls();bank=0;}else if(last&&!done.current)bank+=Math.min(65,tick-last);
      last=tick;
      while(bank>=1000/60&&!done.current){
        let mask=pulse.current;pulse.current=0;held.current.forEach(n=>{mask|=n;});
        try{for(const p of navigator.getGamepads?.()??[]){if(p?.connected){mask|=padMask(p);break;}}}catch{}
        // A rotates only when holding a piece. The surrounding Rush owns the pause menu.
        if(trial&&r(0)===2)mask&=~JOIN_KEYS.a;
        core.joinery_tick(mask);bank-=1000/60;
        const ph=r(0);
        if(!ready&&ph===2){ready=true;cfg.onPlayable?.();}
        if(trial&&ph===5){done.current=true;cfg.onScore?.(r(8));cfg.onTrialEnd?.(true);}
        if(!trial){
          const progress=r(10)?r(13)+1:r(2);
          if(progress>best){best=progress;try{localStorage.setItem(keySave,String(progress));}catch{}}
        }
      }
      const current=[r(0),r(1),r(2),r(3),r(4),r(5),r(8),r(9),r(12)].join();
      const paint=current+cfg.palette+cfg.languageMode;
      if(key!==current||visual!==paint){
        const s=joinerySnapshot(core);
        if(key!==current){key=current;setScreen(s);}
        if(visual!==paint){
          const g=canvas.current?.getContext('2d');
          if(g){visual=paint;renderJoinery(g,s,cfg.palette,cfg.languageMode==='ENGLISH'?'en':'kana',trial);}
        }
      }
      raf=requestAnimationFrame(n=>draw(core,n));
   };
   void loadJoinery(coreUrl??asset('core.wasm'),abort.signal).then(core=>{
     if(abort.signal.aborted)return;
     native.current=core;core.joinery_reset();
     if(trial){
       for(const k of [16,0,16,0])core.joinery_tick(k);
       ready=true;live.current.onPlayable?.();
     }else{
       try{const v=Number(localStorage.getItem(keySave));if(Number.isInteger(v)&&v>=1&&v<=9){best=v;core.joinery_restore(v);}}catch{}
     }
     if(!live.current.paused&&!panel.current?.contains(document.activeElement))focusPocketCabinet(panel.current);
     raf=requestAnimationFrame(n=>draw(core,n));
   }).catch(()=>{if(!abort.signal.aborted)setError(true);});
   return ()=>{
     abort.abort();cancelAnimationFrame(raf);clear();native.current=null;
     window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);
   };
 },[coreUrl,trial,device]);
 const key=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||(embedded&&e.key==='Escape'))return;
   if(e.key==='Enter'&&e.target instanceof HTMLButtonElement)return;
   const m=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!m)return;
   e.preventDefault();
   if(!down){held.current.delete(e.code);return;}
   if(!e.repeat)press(e.code,m);
 };
 const touch=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
   if(e.button!==0||!screen||paused||done.current)return;
   e.preventDefault();pointer.current={at:performance.now(),mask:m};
   e.currentTarget.setPointerCapture(e.pointerId);press('p'+e.pointerId,m);
 };
 const ctrl=(name:string,glyph:string,m:number)=><button type="button" key={m} className={device?'arduboy-control':undefined} aria-label={name}
   data-joinery-control={m} aria-disabled={paused||done.current||undefined} disabled={!screen}
   onPointerDown={e=>touch(e,m)} onPointerUp={e=>{held.current.delete('p'+e.pointerId);pointer.current={at:performance.now(),mask:m};}}
   onPointerCancel={e=>{held.current.delete('p'+e.pointerId);pulse.current&=~m;}} onLostPointerCapture={e=>held.current.delete('p'+e.pointerId)}
   onClick={e=>{
     if(paused||done.current)return;
     const ev=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
     const last=pointer.current;
     if(e.detail===0&&!ev.pointerType&&!ev.sourceCapabilities?.firesTouchEvents&&!(last?.mask===m&&performance.now()-last.at<350))pulse.current|=m;
   }}>{device&&m<16?null:glyph}</button>;
 const dirs:[ReactNode,ReactNode,ReactNode,ReactNode]=[ctrl(t(COPY.up),'▲',4),ctrl(t(COPY.left),'◀',1),ctrl(t(COPY.down),'▼',8),ctrl(t(COPY.right),'▶',2)];
 const actions=[ctrl('A','A',16),ctrl('B','B',32)];
 const lcd=<canvas ref={canvas} width={JOIN_W} height={JOIN_H} aria-label={t(COPY.visual)}/>;
 const caption=error?COPY.error:!screen?COPY.wait:screen.phase<=1?COPY.menu:screen.phase===4?COPY.pause
   :screen.phase===5?(trial?COPY.trialClear:COPY.clear):screen.phase===6?COPY.all:COPY.goal;
 return <section ref={panel} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'} className={device?'joinery-pilot arduboy-device':'joinery-pilot'} aria-label={t(COPY.title)}
   data-joinery-device={device||undefined} data-joinery-phase={screen?.phase} data-joinery-stage={screen?.stage} data-joinery-unlocked={screen?.unlocked}
   data-joinery-x={screen?.x} data-joinery-y={screen?.y} data-joinery-holding={screen?.holding} data-joinery-moves={screen?.moves}
   data-joinery-filled={screen?.filled} data-joinery-needed={screen?.needed}
   onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))resetControls();}}>
   {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(COPY.back)}</button>}<h1>{t(COPY.title)}</h1></header>}
   <figure>{renderDevice?renderDevice({lcd,directions:dirs,actions,menu:null,native:true,compact:embedded}):lcd}<figcaption aria-live="polite">{t(caption)}</figcaption></figure>
   <p>{t(screen?.phase===2||screen?.phase===3?COPY.help:caption)}</p>
   {!device&&<div className="joinery-buttons">{dirs}{actions}</div>}
   {!embedded&&<footer>{t(COPY.original)}{' '}Chie Magari Ita © OBONO ·{' '}
     <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>
     {' · '}<a href={sourceLink} target="_blank" rel="noopener noreferrer">{t(COPY.license)}</a> · <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(COPY.license)} (TXT)</a>
   </footer>}
 </section>;
}
