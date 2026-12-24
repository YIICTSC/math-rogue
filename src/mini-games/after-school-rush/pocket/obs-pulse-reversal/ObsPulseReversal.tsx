import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {drawPulse,pf,type PulseCore,type PulseScene,type PulseRecord,type PulsePalette} from './pulseDraw';
import './obs-pulse-reversal.css';

export type ObsPulseSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:PulsePalette;languageMode?:string;coreUrl?:string;trialSeed?:number;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:ObsPulseSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,M=64,COURSES=8;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,p:M,Escape:M};
const files=import.meta.env.BASE_URL+'arcade/obs-pulse-reversal/';
const SAVE='learning-rogue:obs-pulse-reversal:v1';
const copy={
 title:['OBS・反転光便','OBS: Pulse Reversal Courier','OBS・はんてん ひかりびん'],
 goal:['光の信号を受信機に届けよう。','Send light signals to the receivers.','ひかりを うけとりきに とどけよう。'],
 titleHelp:['Aで測光コースを選ぼう。','A: Choose a light-measurement course.','Aで コースを えらぼう。'],
 select:['十字でコースを選択。Aで開始、Bで戻る。','D-pad: choose a course. A starts, B returns.','じゅうじで コース、Aで はじめる、Bで もどる。'],
 guide:['自動で上下に動く。Aで反転と送光が同時。光の空きがないときは待とう。','The sensor moves vertically. A reverses and sends light together. Wait when both pulse slots are busy.','じどうで じょうげ。Aで はんてんと ひかり。ふたつ とちゅうなら まとう。'],
 busy:['光が2つ移動中。空いたらAで反転できる。','Two signals in transit. A reverses only when a slot is free.','ひかりが ふたつ とちゅう。あいたら Aで はんてん。'],
 win:['測光成功！','Calibration clear!','そっこう クリア！'],
 all:['全8コースの測光完了！','All eight courses calibrated!','8コース すべて クリア！'],
 damage:['霧に触れすぎて測光が停止した。','Too many mist contacts stopped the sensor.','きりに ふれすぎて とまった。'],
 missed:['必要な信号を届けられなかった。','Not enough receivers were reached.','ひつような ひかりが とどかなかった。'],
 cut:['測光終了。','Calibration ended.','そっこう しゅうりょう。'],
 next:['Aで次のコース、Bで一覧。','A: next course. B: course list.','Aで つぎ、Bで コース。'],
 retry:['Aでもう一度、Bで一覧。','A: retry. B: course list.','Aで もういちど、Bで コース。'],
 pause:['一時停止。MENUまたはBで再開。','Paused. MENU or B resumes.','いちじていし。MENU または Bで さいかい。'],
 loading:['受信機を準備中。','Preparing the receivers.','うけとりきを じゅんびちゅう。'],
 failed:['受信機を読み込めなかった。','Could not load the receivers.','うけとりきを よみこめなかった。'],
 reload:['再読み込み','Reload','もういちど'],
 back:['戻る','Back','もどる'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 a:['反転と送光 A','Reverse and send A','はんてんと ひかり A'],b:['戻る・一時停止 B','Back or pause B','もどる・ていし B'],
 menu:['メニュー','Menu','メニュー'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
} as const;
function records():PulseRecord{
 const blank={open:1,cleared:Array<boolean>(COURSES).fill(false),best:Array<number>(COURSES).fill(0)};
 try{
  const s=JSON.parse(localStorage.getItem(SAVE)??'null');if(s?.v!==1)return blank;
  const cleared=blank.cleared.map((_,i)=>s?.cleared?.[i]===true);
  const first=cleared.indexOf(false);const open=first<0?COURSES:first+1;
  const best=blank.best.map((_,i)=>typeof s?.best?.[i]==='number'&&Number.isInteger(s.best[i])?Math.max(0,Math.min(99999,s.best[i])):0);
  return {open,cleared,best};
 }catch{return blank;}
}
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const h=(i:number)=>p.buttons[i]?.pressed;
 return (h(14)||(p.axes[0]??0)<-.55?L:0)|(h(15)||(p.axes[0]??0)>.55?R:0)|(h(12)||(p.axes[1]??0)<-.55?U:0)|(h(13)||(p.axes[1]??0)>.55?D:0)|(h(0)?A:0)|(h(1)?B:0)|(h(9)?M:0);
}
export function ObsPulseReversal({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,trialSeed=0,hostTimedOut=false,untimedTrial=false,onBack,onPlayable,onTrialEnd,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const queue=useRef<number[]>([]);
 const [saved,setSaved]=useState(records),currentSave=useRef(saved);currentSave.current=saved;
 const [status,setStatus]=useState<'pending'|'live'|'failed'>('pending'),[attempt,retry]=useState(0);
 const [view,setView]=useState<{scene:PulseScene;pick:number;v:number[];pause:boolean}>({scene:short?'field':'title',pick:0,v:Array(pf.count).fill(0),pause:false});
 const cfg=useRef({paused,palette,languageMode,hostTimedOut,onPlayable,onTrialEnd,onScore,trialSeed});cfg.current={paused,palette,languageMode,hostTimedOut,onPlayable,onTrialEnd,onScore,trialSeed};
 function wipe(){queue.current.length=0;}
 function press(k:number){if(status!=='live'||cfg.current.paused||cfg.current.hostTimedOut||(short&&k!==A))return;if(queue.current.length<12)queue.current.push(k);}
 function keyboard(e:KeyboardEvent<HTMLElement>){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!k)return;
  if((e.key===' '||e.key==='Enter')&&e.target!==e.currentTarget&&(e.target as HTMLElement).tagName==='BUTTON')return;
  if(e.altKey||e.ctrlKey||e.metaKey||status!=='live')return;
  e.preventDefault();if(!e.repeat)press(k);
 }
 useEffect(()=>{const clear=()=>wipe();window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);return()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);wipe();};},[]);
 useEffect(()=>{
  let alive=true,raf=0;const abort=new AbortController();setStatus('pending');wipe();
  void(async()=>{
   try{
    const response=await fetch(coreUrl??files+'core.wasm',{signal:abort.signal});
    if(!response.ok||Number(response.headers.get('content-length')??0)>131072)throw Error('pulse core unavailable');
    const bytes=await response.arrayBuffer();if(bytes.byteLength>131072)throw Error('pulse core too large');
    const {instance}=await WebAssembly.instantiate(bytes);if(!alive)return;
    if(!['pulse_begin','pulse_step','pulse_end','pulse_get'].every(k=>typeof instance.exports[k]==='function'))throw Error('pulse ABI');
    const core=instance.exports as unknown as PulseCore;
    let scene:PulseScene=short?'field':'title',pick=short?0:currentSave.current.open-1,localPause=false,painted=false,terminal=false,cut=false,last=0,carry=0,padPrev=0,previous='';
    core.pulse_begin(pick,short?cfg.current.trialSeed:0,+short);
    function start(){core.pulse_begin(pick,short?cfg.current.trialSeed:0,+short);scene='field';terminal=false;cut=false;localPause=false;wipe();}
    function tick(edge:number){
     if(scene==='title'){if(edge&A){scene='select';pick=currentSave.current.open-1;}return;}
     if(scene==='select'){
      if(edge&L)pick=Math.max(0,pick-1);
      else if(edge&R)pick=Math.min(currentSave.current.open-1,pick+1);
      else if(edge&U)pick=Math.max(0,pick-4);
      else if(edge&D)pick=Math.min(currentSave.current.open-1,pick+4);
      else if(edge&B)scene='title';else if(edge&A)start();
      return;
     }
     const phase=core.pulse_get(pf.phase);
     if(phase){
      if(short)return;
      if(edge&B){scene='select';localPause=false;wipe();}
      else if(edge&A){if(phase===1&&pick<COURSES-1)pick++;start();}
      return;
     }
     if(!short&&(edge&(B|M))){localPause=!localPause;wipe();return;}
     if(!localPause)core.pulse_step(edge&A);
    }
    function outcome(v:number[]){
     if(scene!=='field'||terminal||!v[pf.phase])return;terminal=true;
     const phase=v[pf.phase],win=phase===1;
     if(cut||phase===3)return;
     if(win)cfg.current.onScore?.(v[pf.score]);
     if(short){cfg.current.onTrialEnd?.(win);return;}
     if(!win)return;
     const old=currentSave.current,next={open:Math.min(COURSES,Math.max(old.open,pick+2)),cleared:[...old.cleared],best:[...old.best]};
     next.cleared[pick]=true;next.best[pick]=Math.max(next.best[pick],v[pf.score]);
     currentSave.current=next;setSaved(next);try{localStorage.setItem(SAVE,JSON.stringify({v:1,...next}));}catch{/* optional */}
    }
    function paint(t:number){
     if(!alive)return;
     const k=cfg.current,dt=last?Math.min(100,t-last):0;last=t;
     if(k.hostTimedOut&&!cut&&scene==='field'&&!core.pulse_get(pf.phase)){cut=true;core.pulse_end();wipe();}
     if(!k.paused&&!cut&&!document.hidden){
      carry+=dt;const p=gamepad(),edge=p&~padPrev;padPrev=p;
      if(edge&&queue.current.length<12&&(!short||(edge&A)))queue.current.push(edge);
      while(carry>=1000/30){carry-=1000/30;tick(queue.current.shift()??0);}
     }else{carry=0;padPrev=gamepad();wipe();}
     const v=Array.from({length:pf.count},(_,i)=>core.pulse_get(i));outcome(v);
     if(root.current){root.current.dataset.pulseAge=String(v[pf.age]);root.current.dataset.pulseCut=String(+cut);}
     const signature=[scene,pick,k.palette,k.languageMode,+localPause,+cut,v.filter((_,i)=>i!==pf.age),currentSave.current.open].join('/');
     const ctx=lcd.current?.getContext('2d');if(ctx&&signature!==previous){
      previous=signature;drawPulse(ctx,scene,v,pick,currentSave.current,k.languageMode,k.palette,localPause);setView({scene,pick,v,pause:localPause});
      if(!painted){painted=true;setStatus('live');k.onPlayable?.();focusPocketCabinet(root.current);}
     }
     raf=requestAnimationFrame(paint);
    }
    raf=requestAnimationFrame(paint);
   }catch{if(alive)setStatus('failed');}
  })();
  return()=>{alive=false;abort.abort();cancelAnimationFrame(raf);wipe();};
  // Live options never reset progress.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[coreUrl,attempt,short]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const v=view.v,phase=v[pf.phase],field=view.scene==='field';
 function control(k:number,label:keyof typeof copy,ch:string){
  const disabled=status!=='live'||(field&&(k&(L|R|U|D))!==0)||(short&&k!==A);
  return <button type="button" key={k} aria-label={t(label)} className={k===M?'arduboy-case-reset':'arduboy-control'} disabled={disabled} data-pulse-control={k}
   onPointerDown={e=>{if(e.button!==0||disabled)return;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* click fallback */}press(k);}}
   onPointerCancel={wipe}
   onClick={e=>{root.current?.focus({preventScroll:true});if(e.detail===0)press(k);}}>{ch}</button>;
 }
 const slots:ObsPulseSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('title')}/>,directions:[control(U,'up','▲'),control(L,'left','◀'),control(D,'down','▼'),control(R,'right','▶')],actions:<>{control(B,'b','B')}{control(A,'a','A')}</>,menu:field&&!phase&&!short?control(M,'menu','MENU'):undefined,native:true,compact:short};
 const message=view.scene==='title'?'titleHelp':view.scene==='select'?'select':phase===1?(view.pick===7&&!short?'all':'win'):phase===2?(v[pf.reason]===1?'damage':'missed'):phase===3?'cut':view.pause?'pause':v[pf.slots]===2?'busy':'guide';
 return <section ref={root} className="obs-pulse-reversal arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={keyboard} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}
  data-pulse-scene={status==='live'?view.scene:undefined} data-pulse-stage={view.pick} data-pulse-phase={phase} data-pulse-y={v[pf.y]} data-pulse-direction={v[pf.dir]}
  data-pulse-delivered={v[pf.delivered]} data-pulse-goal={v[pf.goal]} data-pulse-hp={v[pf.hp]} data-pulse-score={v[pf.score]}
  data-pulse-accepted={v[pf.accepted]} data-pulse-rejected={v[pf.rejected]} data-pulse-slots={v[pf.slots]} data-pulse-misses={v[pf.misses]} data-pulse-blocked={v[pf.blocked]}
  data-pulse-reason={v[pf.reason]} data-pulse-last-y={v[pf.lastY]} data-pulse-pause={+view.pause} data-pulse-open={saved.open}
  data-pulse-left="-1" data-pulse-untimed={short&&untimedTrial?'1':'0'}>
  {!embedded&&<header><h1>{t('title')}</h1>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}</header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption aria-live="polite">{status==='pending'?t('loading'):status==='failed'?<>{t('failed')} <button type="button" onClick={()=>retry(n=>n+1)}>{t('reload')}</button></>:t(message)}
   {!short&&status==='live'&&field&&!!phase&&' '+t(phase===1&&view.pick<7?'next':'retry')}</figcaption>
  </figure>
  {!embedded&&<footer><span>Press Play On Tape · OBS</span><a href={files+'COPYING.txt'} target="_blank" rel="noreferrer">BSD-3-Clause</a><a href={files+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a><a href={files+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 </section>;
}
export const obsPulseReversalGoal={ja:copy.goal[0],en:copy.goal[1],hiragana:copy.goal[2]} as const;
