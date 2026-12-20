import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import {WATER_W,WATER_H,WATER_KEYS,loadWaterlineCore,waterlineSnapshot,type WaterCore,type WaterlineScreen,type WaterlinePalette} from './waterlineCore';
import {drawWaterline} from './waterlineVisual';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {waterCopy,waterText} from './waterlineCopy';
import './waterline.css';

export type WaterlineDeviceSlots={lcd:ReactNode;directions:ReactNode;actions:ReactNode;menu:ReactNode;native:true;compact:boolean};
type Props={
  seed?:number;palette?:WaterlinePalette;coreUrl?:string;embedded?:boolean;paused?:boolean;languageMode?:LanguageMode;onBack?:()=>void;
  renderDevice?:(slots:WaterlineDeviceSlots)=>ReactNode;onClear?:(stage:number,moves:number)=>void;
  /** With embedded, a one-attempt, source-based ROTATE scene. The host owns timeout. */
  onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(linked:number)=>void;
};
const shortcuts:Readonly<Record<string,number>>={
  ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,Escape:32,
};
const progressKey='learning-rogue:pocket-waterline:campaign:v2';
const legacyKey='learning-rogue:pocket-waterline:rotate:v1';
function readProgress():number[]{
  const base=Array<number>(15).fill(1);
  try{
    const parsed:unknown=JSON.parse(localStorage.getItem(progressKey)??'null');
    if(Array.isArray(parsed))for(let j=0;j<15;j++){
      const n=parsed[j];if(typeof n==='number'&&Number.isInteger(n)&&n>=1&&n<=26)base[j]=n;
    }
    const legacy=Number(localStorage.getItem(legacyKey));
    if(Number.isInteger(legacy)&&legacy>=1&&legacy<=3)base[2]=Math.max(legacy,base[2]);
  }catch{/* tab play still works */}
  return base;
}
const pressMask=(pad:Gamepad)=>{
  let mask=0;
  if(pad.buttons[14]?.pressed||(pad.axes[0]??0)<-.25)mask|=1;
  if(pad.buttons[15]?.pressed||(pad.axes[0]??0)>.25)mask|=2;
  if(pad.buttons[12]?.pressed||(pad.axes[1]??0)<-.25)mask|=4;
  if(pad.buttons[13]?.pressed||(pad.axes[1]??0)>.25)mask|=8;
  if(pad.buttons[0]?.pressed)mask|=16;
  if(pad.buttons[1]?.pressed)mask|=32;
  return mask;
};
export function WaterlinePilot({seed=31,palette='original',languageMode='JAPANESE',coreUrl,embedded=false,paused=false,onBack,renderDevice,onClear,onPlayable,onTrialEnd,onScore}:Props){
  const panel=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),native=useRef<WaterCore|null>(null);
  const inputs=useRef(new Map<string,number>()),padInput=useRef(0),applied=useRef(0),previous=useRef<string>('');
  const lastNativePointer=useRef<{button:number;at:number}|null>(null);
  const trial=embedded&&!!onTrialEnd;
  const blocked=useRef(paused);blocked.current=paused;
  const callbacks=useRef({onClear,onPlayable,onTrialEnd,onScore});
  callbacks.current={onClear,onPlayable,onTrialEnd,onScore};
  const ready=useRef(false),finished=useRef(false),lastLinked=useRef(-1),waitPadRelease=useRef(false);
  const stored=useRef<number[]>(Array<number>(15).fill(1)),lastPhase=useRef(0);
  const [screen,setScreen]=useState<WaterlineScreen>(),[error,setError]=useState(false);
  const device=Boolean(renderDevice), l=(c:Parameters<typeof gameText>[1])=>gameText(languageMode,c);
  const copy=waterText(languageMode,screen,trial);
  const cancel=()=>{
    inputs.current.clear();padInput.current=0;applied.current=0;waitPadRelease.current=true;
    native.current?.waternet_cancel_input();
  };
  const publish=(core:WaterCore)=>{
    const s=waterlineSnapshot(core),key=JSON.stringify(s);
    if(key!==previous.current){previous.current=key;setScreen(s);}
    if(!trial&&s.progress.some((n,i)=>n>stored.current[i])){
      const previousProgress=readProgress();
      stored.current=s.progress.map((n,i)=>Math.max(n,stored.current[i],previousProgress[i]));
      try{localStorage.setItem(progressKey,JSON.stringify(stored.current));}catch{/* tab play still works */}
    }
    if(trial&&s.phase>=4){
      if(!ready.current){ready.current=true;callbacks.current.onPlayable?.();}
      if(s.connected!==lastLinked.current){lastLinked.current=s.connected;callbacks.current.onScore?.(s.connected);}
      if(!finished.current&&s.phase===6){finished.current=true;callbacks.current.onTrialEnd?.(true);}
    }else if(lastPhase.current!==6&&s.phase===6)callbacks.current.onClear?.(s.stage,s.moves);
    lastPhase.current=s.phase;
  };
  const emit=(extra=0)=>{
    const core=native.current;if(!core||blocked.current||finished.current)return;
    let mask=padInput.current|extra;inputs.current.forEach(k=>{mask|=k;});
    if(trial)mask&=~WATER_KEYS.b;
    if(mask!==applied.current){applied.current=mask;core.waternet_tick(mask);publish(core);}
  };
  const pulse=(mask:number)=>{emit(mask);emit();};
  const down=(key:string,mask:number)=>{if(!native.current||blocked.current||finished.current||(trial&&mask===WATER_KEYS.b))return;inputs.current.set(key,mask);emit();};
  const up=(key:string)=>{if(inputs.current.delete(key))emit();};
  useEffect(()=>{
    const opts=new AbortController();let frame=0;
    setScreen(undefined);setError(false);previous.current='';lastPhase.current=0;
    ready.current=false;finished.current=false;lastLinked.current=-1;cancel();
    const gamepad=()=>{
      if(opts.signal.aborted)return;
      if(!document.hidden&&!blocked.current&&!finished.current){
        try{
          const pad=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);
          const bits=pad?pressMask(pad):0;
          if(waitPadRelease.current){if(!bits)waitPadRelease.current=false;}
          else if(bits!==padInput.current){padInput.current=bits;emit();}
        }catch{/* unsupported hardware / iframe policy */}
      }
      frame=requestAnimationFrame(gamepad);
    };
    const clearKeys=()=>cancel();
    window.addEventListener('blur',clearKeys);document.addEventListener('visibilitychange',clearKeys);
    const url=coreUrl??new URL(import.meta.env.BASE_URL+'arcade/waterline-pilot/core.wasm',document.baseURI).href;
    void loadWaterlineCore(url,opts.signal).then(core=>{
      if(opts.signal.aborted)return;
      native.current=core;core.waternet_reset(seed);
      if(trial){
        // Real released-edge inputs: title → ROTATE → Very Easy → Level 1.
        // The fixed seed presents a 5×5 network without any external save data.
        for(const control of [16,16,1,1,16,16]){core.waternet_tick(control);core.waternet_tick(0);}
      }else{
        stored.current=readProgress();
        stored.current.forEach((n,i)=>core.waternet_restore_track(i,n));
      }
      publish(core);
      if(!blocked.current&&!panel.current?.contains(document.activeElement))focusPocketCabinet(panel.current);
      frame=requestAnimationFrame(gamepad);
    }).catch(()=>{if(!opts.signal.aborted)setError(true);});
    return ()=>{
      opts.abort();cancelAnimationFrame(frame);cancel();native.current=null;
      window.removeEventListener('blur',clearKeys);document.removeEventListener('visibilitychange',clearKeys);
    };
  },[seed,coreUrl,trial]);
  useEffect(()=>{
    cancel();
    if(!paused&&trial&&native.current&&!finished.current&&!panel.current?.contains(document.activeElement))focusPocketCabinet(panel.current);
  },[paused,trial]);
  useEffect(()=>{
    const g=canvas.current?.getContext('2d');if(g&&screen)drawWaterline(g,screen,palette,trial,languageMode==='ENGLISH'?'en':'kana');
  },[screen,palette,device,trial,languageMode]);
  const key=(e:KeyboardEvent<HTMLElement>,pressed:boolean)=>{
    if(e.shiftKey||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='Enter'&&e.target instanceof HTMLButtonElement)return;
    const m=shortcuts[e.key.length===1?e.key.toLowerCase():e.key];if(!m||!screen)return;
    e.preventDefault();
    if(pressed&&!e.repeat)down(e.code,m);else if(!pressed)up(e.code);
  };
  const press=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
    if(e.button!==0||!screen||blocked.current||finished.current||(trial&&m===WATER_KEYS.b))return;
    lastNativePointer.current={button:m,at:performance.now()};
    e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);down('p'+e.pointerId,m);
  };
  const activate=(e:KeyboardEvent<HTMLButtonElement>,m:number,pressed:boolean)=>{
    if(e.key!=='Enter'&&e.key!==' ')return;
    e.preventDefault();e.stopPropagation();
    if(pressed&&!e.repeat)down('button:'+e.code,m);else if(!pressed)up('button:'+e.code);
  };
  const control=(label:string,glyph:string,m:number)=><button type="button" key={m} className={device?'arduboy-control':undefined}
    data-water-button={m} aria-label={label} disabled={!screen} aria-disabled={paused||(trial&&(m===WATER_KEYS.b||screen?.phase===6))||undefined} onPointerDown={e=>press(e,m)}
    onPointerUp={e=>{lastNativePointer.current={button:m,at:performance.now()};up('p'+e.pointerId);}} onPointerCancel={cancel}
    onKeyDown={e=>activate(e,m,true)} onKeyUp={e=>activate(e,m,false)}
    onLostPointerCapture={e=>{if(inputs.current.has('p'+e.pointerId))cancel();}}
    onClick={e=>{
      // Pointer releases already drive the kernel. Some mobile Chromium builds
      // follow a native tap with a zero-detail click; never trigger it twice.
      const event=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
      const prior=lastNativePointer.current;
      if(e.detail===0&&!event.pointerType&&!event.sourceCapabilities?.firesTouchEvents&&
        !(prior?.button===m&&performance.now()-prior.at<350))pulse(m);
    }}>{device&&m<16?null:glyph}</button>;
  const directions=[control(l(waterCopy.up),'▲',WATER_KEYS.up),control(l(waterCopy.left),'◀',WATER_KEYS.left),control(l(waterCopy.down),'▼',WATER_KEYS.down),control(l(waterCopy.right),'▶',WATER_KEYS.right)];
  const actions=[control('A','A',WATER_KEYS.a),control('B','B',WATER_KEYS.b)];
  const frame=<canvas ref={canvas} width={WATER_W} height={WATER_H} aria-label={l(waterCopy.canvas)}/>;
  const menu=trial?null:<button type="button" className={device?'arduboy-case-reset':undefined} onClick={()=>pulse(WATER_KEYS.b)} disabled={!screen}>MENU</button>;
  return <section ref={panel} tabIndex={0} className={device?'waterline-pilot arduboy-device':'waterline-pilot'}
    data-waterline-phase={screen?.phase} data-waterline-stage={screen?.stage} data-waterline-moves={screen?.moves}
    data-waterline-x={screen?.x} data-waterline-y={screen?.y} data-waterline-connected={screen?.connected}
    data-waterline-unlocked={screen?.unlocked} data-waterline-mode={screen?.mode} data-waterline-difficulty={screen?.difficulty}
    data-waterline-random-index={screen?.randomIndex} data-waterline-complete={screen?.complete||undefined}
    data-waterline-device={device||undefined} data-waterline-trial={trial||undefined} aria-label={l(waterCopy.title)} lang={languageMode==='ENGLISH'?'en':'ja'}
    onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))cancel();}}>
    {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{l(waterCopy.back)}</button>}<h1>{l(waterCopy.title)}</h1></header>}
    <figure>{renderDevice?renderDevice({lcd:frame,directions,actions,menu,native:true,compact:embedded}):frame}
      <figcaption aria-live="polite">{error?l(waterCopy.error):copy.status}</figcaption></figure>
    <p>{copy.hint}</p>
    {!device&&<div className="waterline-buttons" aria-label={l(waterCopy.controls)}>{directions}{actions}</div>}
    {!embedded&&<footer>{l(waterCopy.original)}{' '}Waternet © Willems Davy ·{' '}
      <a href={import.meta.env.BASE_URL+'arcade/waterline-pilot/COPYING.txt'} target="_blank" rel="noopener noreferrer">MIT</a>
      {' · '}<a href={import.meta.env.BASE_URL+'arcade/waterline-pilot/SOURCE.txt'} target="_blank" rel="noopener noreferrer">{l(waterCopy.source)}</a>
    </footer>}
  </section>;
}
