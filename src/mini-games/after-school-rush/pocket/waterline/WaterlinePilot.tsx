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
const progressKey='learning-rogue:pocket-waterline:rotate:v1';
const phases=['開始','回転モード','ノーマル 7×7','レベルを選ぶ','水路をつなぐ','終了しますか？','クリア','3面達成'];
const hint=['Aでスタート','Aで回転モードを選択','Aで7×7盤面へ','左右でレベルを選び、Aで開始',
 '十字キーで移動。Aを離して管を回す。Bで中断。','Aで再開、Bでレベル選択へ','水路がつながった。Aで次の面へ。','A／Bでタイトルへ'];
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
  const clearHook=useRef(onClear);clearHook.current=onClear;
  const stored=useRef(1),lastPhase=useRef(0);
  const [screen,setScreen]=useState<WaterlineScreen>(),[error,setError]=useState(false);
  const device=Boolean(renderDevice);
  const cancel=()=>{
    inputs.current.clear();padInput.current=0;applied.current=0;native.current?.waternet_cancel_input();
  };
  const publish=(core:WaterCore)=>{
    const s=waterlineSnapshot(core),key=JSON.stringify(s);
    if(key!==previous.current){previous.current=key;setScreen(s);}
    if(s.unlocked>stored.current){
      stored.current=s.unlocked;
      try{localStorage.setItem(progressKey,String(s.unlocked));}catch{/* tab play still works */}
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
      stored.current=1;
      try{
        const n=Number(localStorage.getItem(progressKey));
        if(Number.isInteger(n)&&n>=1&&n<=3)stored.current=n;
      }catch{/* unavailable storage is nonfatal */}
      core.waternet_restore(stored.current);publish(core);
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
    if(e.button!==0||!screen)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);down('p'+e.pointerId,m);
  };
  const control=(label:string,glyph:string,m:number)=><button type="button" key={m} className={device?'arduboy-control':undefined}
    data-water-button={m} aria-label={label} disabled={!screen} onPointerDown={e=>press(e,m)}
    onPointerUp={e=>up('p'+e.pointerId)} onPointerCancel={cancel}
    onLostPointerCapture={e=>{if(inputs.current.has('p'+e.pointerId))cancel();}}
    onClick={e=>{if(e.detail===0)pulse(m);}}>{device&&m<16?null:glyph}</button>;
  const directions=[control('上','▲',WATER_KEYS.up),control('左','◀',WATER_KEYS.left),control('下','▼',WATER_KEYS.down),control('右','▶',WATER_KEYS.right)];
  const actions=[control('A','A',WATER_KEYS.a),control('B','B',WATER_KEYS.b)];
  const frame=<canvas ref={canvas} width={WATER_W} height={WATER_H} aria-label="左に7×7の水路盤面、右に手数と通水数"/>;
  const menu=<button type="button" className={device?'arduboy-case-reset':undefined} onClick={()=>pulse(WATER_KEYS.b)} disabled={!screen}>MENU</button>;
  return <section ref={panel} tabIndex={0} className={device?'waterline-pilot arduboy-device':'waterline-pilot'}
    data-waterline-phase={screen?.phase} data-waterline-stage={screen?.stage} data-waterline-moves={screen?.moves}
    data-waterline-x={screen?.x} data-waterline-y={screen?.y} data-waterline-connected={screen?.connected}
    data-waterline-unlocked={screen?.unlocked} data-waterline-device={device||undefined} aria-label="学ロ水路・回転パズル"
    onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))cancel();}}>
    {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>戻る</button>}<h1>学ロ水路</h1></header>}
    <figure>{renderDevice?renderDevice({lcd:frame,directions,actions,menu,native:true,compact:embedded}):frame}
      <figcaption aria-live="polite">{error?'水路を読み込めませんでした':!screen?'読み込み中…':phases[screen.phase]}</figcaption></figure>
    <p>{screen?hint[screen.phase]:'学ロ水路・回転パズル'}</p>
    {!device&&<div className="waterline-buttons" aria-label="ゲーム操作">{directions}{actions}</div>}
    {!embedded&&<footer>原作 Waternet © Willems Davy ·{' '}
      <a href={import.meta.env.BASE_URL+'arcade/waterline-pilot/COPYING.txt'} target="_blank" rel="noopener noreferrer">MIT</a>
      {' · '}<a href={import.meta.env.BASE_URL+'arcade/waterline-pilot/SOURCE.txt'} target="_blank" rel="noopener noreferrer">出典</a>
    </footer>}
  </section>;
}
