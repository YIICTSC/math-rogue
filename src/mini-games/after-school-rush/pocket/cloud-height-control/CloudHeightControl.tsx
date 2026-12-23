import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {nativeDestination,usePocketNativeAudio} from '../nativeAudio';
import {hf,paintHeight,type HeightCore,type HeightPalette,type HeightScene} from './heightDraw';
import './cloud-height-control.css';

export type HeightSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:HeightPalette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;
 onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:HeightSlots)=>ReactNode;};
const L=1,R=2,U=4,D=8,A=16,B=32,M=64;
const keyMap:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,p:M};
const files=import.meta.env.BASE_URL+'arcade/cloud-height-control/';
const SAVE='learning-rogue:cloud-height-control:v1',MUTE=SAVE+':mute';
const copy={
 title:['くもの高さ管制','Cloud Height Control','くもの たかさかんせい'],
 goal:['雲と高さを比べて、ゲートを通ろう。','Compare heights and fly through!','くもと たかさを くらべ、ゲートを とおろう。'],
 start:['Aで観測航路へ。','A: Observation routes.','Aで かんそく こうろへ。'],
 select:['左右で航路を選び、Aで発進。','Left/Right picks a route. A launches.','さゆうで こうろ。Aで はっしん。'],
 help:['上下で開口に合わせ、雲と同じか上ならA、下ならB。その札で右に飛び、通り抜けよう。','Align up/down. A if the opening is level with or above the cloud, B if lower. Fly right through the gate.','じょうげで あなに あわせる。くもと おなじか うえならA、したならB。みぎに とおる。'],
 clear:['すべてのゲートを通過！','All gates passed!','ゲートを ぜんぶ とおれた！'],
 fail:['3回着陸したので、観測を終えた。','Three landings. The survey is over.','3かい ちゃくりく。かんそく おわり。'],
 end:['時間切れ。','Time over.','じかんぎれ。'],
 pause:['一時停止中。メニューで戻る。','Paused. Menu resumes.','おやすみちゅう。メニューで もどる。'],
 next:['Aで次の航路、Bで一覧。','A: Next route. B: Route list.','Aで つぎ、Bで いちらん。'],
 retry:['Aでもう一度、Bで一覧。','A: Retry. B: Route list.','Aで もういちど、Bで いちらん。'],
 load:['観測機を準備中…','Preparing the glider…','かんそくきを じゅんびちゅう…'],
 error:['観測機を読み込めませんでした。','The glider could not load.','かんそくきを よみこめませんでした。'],
 reload:['再読み込み','Reload','もういちど よみこむ'],
 back:['戻る','Back','もどる'],sound:['ゲームのおと','Game sounds','ゲームのおと'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 upper:['A：同じか上','A: Level with or higher','A：おなじか うえ'],lower:['B：下','B: Lower','B：した'],
 menu:['メニュー','Menu','メニュー'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
} as const;
type Save={open:number;best:number;records:number[];completed:number};
const initial=()=>({open:1,best:0,records:Array(8).fill(0) as number[],completed:0});
function saved():Save{
 const empty=initial();
 try{const s=JSON.parse(localStorage.getItem(SAVE)??'null');
  if(!s||!Number.isInteger(s.open)||s.open<1||s.open>8||!Array.isArray(s.records))return empty;
  const records=empty.records.map((_,i)=>Number.isInteger(s.records[i])?Math.max(0,Math.min(2000,s.records[i])):0);
  return {open:s.open,best:Math.max(...records),records,completed:Number.isInteger(s.completed)?s.completed&255:0};
 }catch{return empty;}
}
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const h=(n:number)=>p.buttons[n]?.pressed;
 return (h(14)||(p.axes[0]??0)<-.55?L:0)|(h(15)||(p.axes[0]??0)>.55?R:0)|(h(12)||(p.axes[1]??0)<-.55?U:0)|(h(13)||(p.axes[1]??0)>.55?D:0)|(h(0)?A:0)|(h(1)?B:0)|(h(9)?M:0);
}
export function CloudHeightControl({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ctxAudio=useRef<AudioContext|null>(null),bus=useRef<GainNode|null>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pulse:[] as number[]});
 const [save,setSave]=useState(saved),sref=useRef(save);sref.current=save;
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(MUTE)!=='y';}catch{return true;}});
 const [attempt,retry]=useState(0),[status,mark]=useState<'pending'|'live'|'failed'>('pending');
 const [view,render]=useState<{scene:HeightScene;stage:number;v:number[]}>({scene:short?'field':'title',stage:short?0:1,v:Array(17).fill(0)});
 const cfg=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,getSfxLevel,onPlayable,onTrialEnd,onScore,loud,scope});
 cfg.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,getSfxLevel,onPlayable,onTrialEnd,onScore,loud,scope};
 const clearInput=()=>{input.current.keys.clear();input.current.touch.clear();input.current.pulse.length=0;};
 function audible(){const c=cfg.current;return !c.paused&&!c.hostTimedOut&&c.loud&&(!c.scope||c.scope.canPlayEffects())&&(c.getSfxLevel?.()??1)>0;}
 function unlock(){
  if(!audible())return;
  const C=window.AudioContext??(window as typeof window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(!C)return;
  try{
   ctxAudio.current??=new C();
   if(!bus.current){bus.current=ctxAudio.current.createGain();bus.current.connect(nativeDestination(cfg.current.scope,ctxAudio.current));}
   bus.current.gain.value=1;if(ctxAudio.current.state==='suspended')void ctxAudio.current.resume().catch(()=>undefined);
  }catch{/* no autoplay guarantee */}
 }
 function press(k:number){const c=cfg.current;if(status!=='live'||c.paused||c.hostTimedOut||(k===M&&short&&c.hostOwnsDeadline))return;unlock();if(input.current.pulse.length<10)input.current.pulse.push(k);}
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const label=e.key.length===1?e.key.toLowerCase():e.key,k=keyMap[label];
  if(!k)return;
  if(!down){input.current.keys.delete(label);return;}
  if((e.key===' '||e.key==='Enter')&&e.target!==e.currentTarget&&(e.target as HTMLElement).tagName==='BUTTON')return;
  if(e.altKey||e.ctrlKey||e.metaKey||status!=='live')return;
  e.preventDefault();
  if(!e.repeat){input.current.keys.set(label,k);press(k);}
 }
 useEffect(()=>{if(bus.current)bus.current.gain.value=loud&&!paused&&!hostTimedOut?1:0;},[loud,paused,hostTimedOut]);
 useEffect(()=>{const reset=()=>clearInput();window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
  return()=>{window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);bus.current?.disconnect();bus.current=null;void ctxAudio.current?.close().catch(()=>{});ctxAudio.current=null;};
 },[]);
 useEffect(()=>{
  let alive=true,frame=0;const control=new AbortController();mark('pending');clearInput();
  void(async()=>{
   try{
    const res=await fetch(coreUrl??files+'core.wasm',{signal:control.signal});
    if(!res.ok||Number(res.headers.get('content-length')??0)>128000)throw Error('glider unavailable');
    const b=await res.arrayBuffer();if(b.byteLength>128000)throw Error('glider too large');
    const {instance}=await WebAssembly.instantiate(b);if(!alive)return;
    if(!['height_begin','height_step','height_end','height_get'].every(k=>typeof instance.exports[k]==='function'))throw Error('glider ABI');
    const core=instance.exports as unknown as HeightCore;
    let scene:HeightScene=short?'field':'title',stage=short?0:1,painted=false,terminal=false,cut=false,last=0,carry=0,padPrev=0,previous='',cue=0,cueAge=0;
    function start(){
     const c=cfg.current;core.height_begin(stage,short&&!c.untimedTrial&&!c.hostOwnsDeadline?660:0);
     scene='field';terminal=false;cut=false;cue=0;cueAge=0;carry=0;
    }
    if(short)start();else core.height_begin(1,0);
    function sound(code:number){
     const c=ctxAudio.current,out=bus.current,o=cfg.current;if(!c||!out||c.state!=='running'||!audible())return;
     const tones=[[],[481],[328],[562],[620,802],[133,107],[658,862,1070],[121],[270]][code]??[];
     tones.forEach((f,i)=>{const os=c.createOscillator(),gain=c.createGain(),now=c.currentTime+.066*i;os.frequency.value=f;os.type=code===5||code===7?'triangle':'square';
      gain.gain.setValueAtTime((o.scope?1:Math.min(1,o.getSfxLevel?.()??1))*.035,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.074);
      os.connect(gain).connect(out);os.start(now);os.stop(now+.08);os.onended=()=>{os.disconnect();gain.disconnect();};});
    }
    function tick(held:number,edge:number){
     if(scene==='title'){if(edge&A)scene='route';return;}
     if(scene==='route'){
      if(edge&(L|U))stage=Math.max(1,stage-1);if(edge&(R|D))stage=Math.min(sref.current.open,stage+1);
      if(edge&B)scene='title';else if(edge&A)start();return;
     }
     const before=core.height_get(hf.phase);
     if(before){
      if(short)return;
      if(edge&B)scene='route';else if(edge&A){if(before===1)stage=stage<8?stage+1:1;start();}
      return;
     }
     const signal=core.height_step(held&15,short&&cfg.current.hostOwnsDeadline?edge&~M:edge);
     if(signal){cue=signal;cueAge=core.height_get(hf.age)+16;sound(signal);}
    }
    function outcome(v:number[]){
     if(terminal||!v[hf.phase])return;terminal=true;
     const won=v[hf.phase]===1;
     if(won){
      cfg.current.onScore?.(v[hf.score]);
      if(!short&&!cut){const old=sref.current,records=old.records.map((r,i)=>i===stage-1?Math.max(r,v[hf.score]):r);
       const next={open:Math.max(old.open,Math.min(8,stage+1)),best:Math.max(...records),records,completed:old.completed|(1<<(stage-1))};
       sref.current=next;setSave(next);try{localStorage.setItem(SAVE,JSON.stringify(next));}catch{/* optional storage */}
      }
     }
     if(short&&!cut)cfg.current.onTrialEnd?.(won);
    }
    function draw(t:number){
     if(!alive)return;
     const c=cfg.current,delta=last?Math.min(100,t-last):0;last=t;
     if(c.hostTimedOut&&!cut&&scene==='field'&&!core.height_get(hf.phase)){cut=true;core.height_end();clearInput();}
     if(!c.paused&&!cut&&!document.hidden){
      carry+=delta;
      const p=gamepad(),edge=p&~padPrev;padPrev=p;
      if(edge&&input.current.pulse.length<10){unlock();input.current.pulse.push(edge);}
      const held=[...input.current.keys.values(),...input.current.touch.values()].reduce((n,k)=>n|k,p);
      while(carry>=1000/30){carry-=1000/30;tick(held,input.current.pulse.shift()??0);}
     }else{carry=0;padPrev=gamepad();clearInput();}
     const v=Array.from({length:17},(_,i)=>core.height_get(i));outcome(v);
     const signature=[scene,stage,c.palette,c.languageMode,+cut,Math.ceil(v[hf.left]/30),v.filter((_,i)=>i!==hf.age&&i!==hf.left),v[hf.age]<cueAge?cue:0].join('/');
     if(root.current){root.current.dataset.heightAge=String(v[hf.age]);root.current.dataset.heightLeft=String(v[hf.left]);root.current.dataset.heightCut=String(+cut);}
     const canvas=lcd.current?.getContext('2d');
     if(canvas&&signature!==previous){
      previous=signature;
      paintHeight(canvas,scene,core,stage,sref.current.records[stage-1]??0,c.languageMode==='ENGLISH',c.palette,v[hf.age]<cueAge?cue:0);
      render({scene,stage,v});
      if(!painted){painted=true;mark('live');c.onPlayable?.();focusPocketCabinet(root.current);}
     }
     frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
   }catch{if(alive)mark('failed');}
  })();
  return()=>{alive=false;control.abort();cancelAnimationFrame(frame);clearInput();};
  // Callback and settings updates are consumed by cfg without restarting a lane.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[coreUrl,attempt,short]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const t=(k:keyof typeof copy)=>copy[k][lang];
 const v=view.v,phase=v[hf.phase],field=view.scene==='field';
 function control(k:number,klabel:keyof typeof copy,ch:string){
  const dir=k<16;
  return <button type="button" key={k} aria-label={t(klabel)} className={k===M?'arduboy-case-reset':'arduboy-control'} disabled={status!=='live'} data-height-control={k}
   onPointerDown={dir?e=>{if(e.button!==0||status!=='live')return;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* click fallback */}input.current.touch.set(e.pointerId,k);unlock();}:undefined}
   onPointerUp={dir?e=>input.current.touch.delete(e.pointerId):undefined}
   onPointerCancel={dir?e=>input.current.touch.delete(e.pointerId):undefined}
   onLostPointerCapture={dir?e=>input.current.touch.delete(e.pointerId):undefined}
   onClick={()=>{root.current?.focus({preventScroll:true});press(k);}}>{ch}</button>;
 }
 const slots:HeightSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('title')}/>,
  directions:[control(U,'up','▲'),control(L,'left','◀'),control(D,'down','▼'),control(R,'right','▶')],
  actions:<>{control(B,'lower','B')}{control(A,'upper','A')}</>,menu:field&&!phase&&!(short&&hostOwnsDeadline)?control(M,'menu','MENU'):undefined,native:true,compact:short};
 const msg=view.scene==='title'?'start':view.scene==='route'?'select':phase===1?'clear':phase===2?'end':phase===3?'fail':v[hf.pause]?'pause':'help';
 return <section ref={root} className="cloud-height-control arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}
  data-height-scene={status==='live'?view.scene:undefined} data-height-stage={view.stage} data-height-phase={phase}
  data-height-x={v[hf.x]} data-height-y={v[hf.y]} data-height-gate={v[hf.gate]} data-height-cloud={v[hf.cloud]}
  data-height-passed={v[hf.passed]} data-height-needed={v[hf.needed]} data-height-miss={v[hf.miss]} data-height-pass={v[hf.pass]}
  data-height-score={v[hf.score]} data-height-inside={v[hf.inside]} data-height-pause={v[hf.pause]} data-height-rest={v[hf.rest]} data-height-open={save.open}
  data-height-untimed={short&&untimedTrial?'1':'0'}>
  {!embedded&&<header><h1>{t('title')}</h1>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}</header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption aria-live="polite">{status==='pending'?t('load'):status==='failed'?<>{t('error')} <button type="button" onClick={()=>retry(i=>i+1)}>{t('reload')}</button></>:t(msg)}
   {!short&&status==='live'&&field&&!!phase&&' '+t(phase===1?'next':'retry')}</figcaption>
  </figure>
  {!embedded&&<footer>
   <button type="button" aria-pressed={loud} onClick={()=>{const next=!loud;if(!next&&bus.current)bus.current.gain.value=0;setLoud(next);try{localStorage.setItem(MUTE,next?'n':'y');}catch{/* optional */}}}>{t('sound')}</button>
   <span>ajsaucier · ArduJudge</span>
   <a href={files+'COPYING.txt'} target="_blank" rel="noreferrer">Apache-2.0</a><a href={files+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a><a href={files+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a>
  </footer>}
 </section>;
}
export const cloudHeightGoal={ja:copy.goal[0],en:copy.goal[1],hiragana:copy.goal[2]} as const;
