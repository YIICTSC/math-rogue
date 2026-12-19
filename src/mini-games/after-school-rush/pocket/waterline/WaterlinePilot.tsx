import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import {WATER_W,WATER_H,WATER_KEYS,loadWaterlineCore,waterlineSnapshot,type WaterCore,type WaterlineScreen,type WaterlinePalette} from './waterlineCore';
import {drawWaterline} from './waterlineVisual';
import './waterline.css';

export type WaterlineDeviceSlots={lcd:ReactNode;directions:ReactNode;actions:ReactNode;menu:ReactNode;native:true;compact:boolean};
type Props={
  seed?:number;palette?:WaterlinePalette;coreUrl?:string;embedded?:boolean;onBack?:()=>void;
  renderDevice?:(slots:WaterlineDeviceSlots)=>ReactNode;onClear?:(stage:number,moves:number)=>void;
};
const shortcuts:Readonly<Record<string,number>>={
  ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,Escape:32,
};
const progressKey='learning-rogue:pocket-waterline:campaign:v2';
const legacyKey='learning-rogue:pocket-waterline:rotate:v1';
const modes=['回転','スライド','回転＋スライド'];
const difficulties=['とてもやさしい','やさしい','ふつう','むずかしい','とてもむずかしい','ランダム'];
const playHints=['Aを離して管を回す。','周りの矢印に合わせてAを離し、列や行をずらす。','管は回転、周りの矢印は列・行をずらす。'];
const message=(s:WaterlineScreen)=>['スタート',modes[s.mode]+'モード',difficulties[s.difficulty],
  s.difficulty===5?'ランダムの盤面':'レベル '+s.stage+'／'+s.stageCount,
  '水路をつなぐ','終了しますか？','水路がつながった','全25面達成'][s.phase];
const hint=(s:WaterlineScreen)=>['Aでスタート','十字キーで遊び方を選び、Aで決定。',
  '十字キーで難しさを選び、Aで決定。',s.difficulty===5?'左右で別の盤面。Aで開始。':'左右でレベルを選び、Aで開始。',
  '十字キーで移動。'+playHints[s.mode]+' Bで中断。','Aで再開、Bでレベル選択へ。','Aで次の面へ。','A／Bでタイトルへ。'][s.phase];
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
export function WaterlinePilot({seed=31,palette='original',coreUrl,embedded=false,onBack,renderDevice,onClear}:Props){
  const panel=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),native=useRef<WaterCore|null>(null);
  const inputs=useRef(new Map<string,number>()),padInput=useRef(0),applied=useRef(0),previous=useRef<string>('');
  const lastNativePointer=useRef<{button:number;at:number}|null>(null);
  const clearHook=useRef(onClear);clearHook.current=onClear;
  const stored=useRef<number[]>(Array<number>(15).fill(1)),lastPhase=useRef(0);
  const [screen,setScreen]=useState<WaterlineScreen>(),[error,setError]=useState(false);
  const device=Boolean(renderDevice);
  const cancel=()=>{
    inputs.current.clear();padInput.current=0;applied.current=0;native.current?.waternet_cancel_input();
  };
  const publish=(core:WaterCore)=>{
    const s=waterlineSnapshot(core),key=JSON.stringify(s);
    if(key!==previous.current){previous.current=key;setScreen(s);}
    if(s.progress.some((n,i)=>n>stored.current[i])){
      const previousProgress=readProgress();
      stored.current=s.progress.map((n,i)=>Math.max(n,stored.current[i],previousProgress[i]));
      try{localStorage.setItem(progressKey,JSON.stringify(stored.current));}catch{/* tab play still works */}
    }
    if(lastPhase.current!==6&&s.phase===6)clearHook.current?.(s.stage,s.moves);
    lastPhase.current=s.phase;
  };
  const emit=(extra=0)=>{
    const core=native.current;if(!core)return;
    let mask=padInput.current|extra;inputs.current.forEach(k=>{mask|=k;});
    if(mask!==applied.current){applied.current=mask;core.waternet_tick(mask);publish(core);}
  };
  const pulse=(mask:number)=>{emit(mask);emit();};
  const down=(key:string,mask:number)=>{if(!native.current)return;inputs.current.set(key,mask);emit();};
  const up=(key:string)=>{if(inputs.current.delete(key))emit();};
  useEffect(()=>{
    const opts=new AbortController();let frame=0;
    setScreen(undefined);setError(false);previous.current='';lastPhase.current=0;cancel();
    const gamepad=()=>{
      if(opts.signal.aborted)return;
      if(!document.hidden){
        try{
          const pad=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);
          const bits=pad?pressMask(pad):0;
          if(bits!==padInput.current){padInput.current=bits;emit();}
        }catch{/* unsupported hardware / iframe policy */}
      }
      frame=requestAnimationFrame(gamepad);
    };
    const clearKeys=()=>cancel();
    window.addEventListener('blur',clearKeys);document.addEventListener('visibilitychange',clearKeys);
    const url=coreUrl??new URL(import.meta.env.BASE_URL+'arcade/waterline-pilot/core.wasm',location.origin).href;
    void loadWaterlineCore(url,opts.signal).then(core=>{
      if(opts.signal.aborted)return;
      native.current=core;core.waternet_reset(seed);
      stored.current=readProgress();
      stored.current.forEach((n,i)=>core.waternet_restore_track(i,n));publish(core);
      if(!panel.current?.contains(document.activeElement))panel.current?.focus({preventScroll:true});
      frame=requestAnimationFrame(gamepad);
    }).catch(()=>{if(!opts.signal.aborted)setError(true);});
    return ()=>{
      opts.abort();cancelAnimationFrame(frame);cancel();native.current=null;
      window.removeEventListener('blur',clearKeys);document.removeEventListener('visibilitychange',clearKeys);
    };
  },[seed,coreUrl]);
  useEffect(()=>{
    const g=canvas.current?.getContext('2d');if(g&&screen)drawWaterline(g,screen,palette);
  },[screen,palette,device]);
  const key=(e:KeyboardEvent<HTMLElement>,pressed:boolean)=>{
    if(e.shiftKey||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='Enter'&&e.target instanceof HTMLButtonElement)return;
    const m=shortcuts[e.key.length===1?e.key.toLowerCase():e.key];if(!m||!screen)return;
    e.preventDefault();
    if(pressed&&!e.repeat)down(e.code,m);else if(!pressed)up(e.code);
  };
  const press=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
    if(e.button!==0||!screen)return;
    lastNativePointer.current={button:m,at:performance.now()};
    e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);down('p'+e.pointerId,m);
  };
  const activate=(e:KeyboardEvent<HTMLButtonElement>,m:number,pressed:boolean)=>{
    if(e.key!=='Enter'&&e.key!==' ')return;
    e.preventDefault();e.stopPropagation();
    if(pressed&&!e.repeat)down('button:'+e.code,m);else if(!pressed)up('button:'+e.code);
  };
  const control=(label:string,glyph:string,m:number)=><button type="button" key={m} className={device?'arduboy-control':undefined}
    data-water-button={m} aria-label={label} disabled={!screen} onPointerDown={e=>press(e,m)}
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
  const directions=[control('上','▲',WATER_KEYS.up),control('左','◀',WATER_KEYS.left),control('下','▼',WATER_KEYS.down),control('右','▶',WATER_KEYS.right)];
  const actions=[control('A','A',WATER_KEYS.a),control('B','B',WATER_KEYS.b)];
  const frame=<canvas ref={canvas} width={WATER_W} height={WATER_H} aria-label="左に水路盤面、右に手数と通水数"/>;
  const menu=<button type="button" className={device?'arduboy-case-reset':undefined} onClick={()=>pulse(WATER_KEYS.b)} disabled={!screen}>MENU</button>;
  return <section ref={panel} tabIndex={0} className={device?'waterline-pilot arduboy-device':'waterline-pilot'}
    data-waterline-phase={screen?.phase} data-waterline-stage={screen?.stage} data-waterline-moves={screen?.moves}
    data-waterline-x={screen?.x} data-waterline-y={screen?.y} data-waterline-connected={screen?.connected}
    data-waterline-unlocked={screen?.unlocked} data-waterline-mode={screen?.mode} data-waterline-difficulty={screen?.difficulty}
    data-waterline-random-index={screen?.randomIndex} data-waterline-complete={screen?.complete||undefined}
    data-waterline-device={device||undefined} aria-label="学ロ水路・水路パズル"
    onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))cancel();}}>
    {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>戻る</button>}<h1>学ロ水路</h1></header>}
    <figure>{renderDevice?renderDevice({lcd:frame,directions,actions,menu,native:true,compact:embedded}):frame}
      <figcaption aria-live="polite">{error?'水路を読み込めませんでした':!screen?'読み込み中…':message(screen)}</figcaption></figure>
    <p>{screen?hint(screen):'学ロ水路・水路パズル'}</p>
    {!device&&<div className="waterline-buttons" aria-label="ゲーム操作">{directions}{actions}</div>}
    {!embedded&&<footer>原作 Waternet © Willems Davy ·{' '}
      <a href={import.meta.env.BASE_URL+'arcade/waterline-pilot/COPYING.txt'} target="_blank" rel="noopener noreferrer">MIT</a>
      {' · '}<a href={import.meta.env.BASE_URL+'arcade/waterline-pilot/SOURCE.txt'} target="_blank" rel="noopener noreferrer">出典</a>
    </footer>}
  </section>;
}
