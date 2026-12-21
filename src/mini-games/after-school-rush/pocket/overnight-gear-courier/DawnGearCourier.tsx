import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {DAWN_FIELDS,DAWN_ROOMS,openDawn,readDawn,type DawnCore,type DawnPalette} from './dawnCore';
import {DawnSound} from './dawnSound';
import {drawDawn,type DawnScene} from './dawnDraw';
import './overnight-gear-courier.css';

const words={
 title:['夜明けのギア便','Dawn Gear Courier','よあけの ギアびん'],
 cover:['Aで配達先を選ぶ。ギアを合わせて荷物を届けよう。','Press A to pick a delivery. Match gears at the gates.','Aで はいそうさきを えらぶ。ギアを あわせて とどけよう。'],
 choose:['左右で配達先、上下でギア方式。Aで出発。','Left/Right chooses a route, Up/Down the gearbox. A departs.','さゆうで はいそうさき、じょうげで ギア。Aで でっぱつ。'],
 drive:['左右で車線、上下でギア。Aを長押しで加速、Bでブレーキ。','Left/Right changes lanes, Up/Down shifts. Hold A to go, B to brake.','さゆうで しゃせん、じょうげで ギア。Aながおしで すすむ。Bで ブレーキ。'],
 assist:['左右で車線。Aを長押しで加速、Bでブレーキ。ギアは自動。','Left/Right changes lanes. Hold A to go, B to brake. Assist shifts for you.','さゆうで しゃせん。Aながおしで すすむ。Bで ブレーキ。ギアは おまかせ。'],
 won:['配達完了！ Aで次の配達、Bで配達先を選ぶ。','Delivered! A opens the next route; B chooses a route.','とどいた！ Aで つぎへ、Bで はいそうさきを えらぶ。'],
 final:['全便完了！ Aで記録を見る、Bで配達先を選ぶ。','All delivered! A shows your record; B chooses a route.','ぜんぶ とどいた！ Aで きろく、Bで はいそうさきを えらぶ。'],
 done:['Aで配達先の一覧へ。','A returns to deliveries.','Aで はいそうさきの いちらんへ。'],
 timer:['時間切れです。','Time is up.','じかんぎれ。'],
 empty:['電池を使い切りました。','The battery ran out.','でんちが なくなった。'],
 failLane:['車線が合いませんでした。','The gate needed a different lane.','しゃせんが ちがった。'],
 failGear:['ギアが合いませんでした。','The gate needed a different gear.','ギアが ちがった。'],
 failSpeed:['関所を通る速度が足りませんでした。','The approach was too slow.','せきしょで はやさが たりなかった。'],
 wonShort:['2か所に届けました！','Both deliveries made!','2かしょに とどいた！'],
 retry:['Aで再挑戦、Bで配達先を選ぶ。','A tries again; B chooses a route.','Aで もういちど、Bで はいそうさきを えらぶ。'],
 pause:['一時停止。メニューかBで再開。','Paused. Menu or B resumes.','いちじていし。メニューか Bで さいかい。'],
 wait:['配達の準備中…','Preparing the courier…','はいそうの じゅんびちゅう…'],
 error:['配達便を開けませんでした。','Could not open the courier.','はいそうびんを ひらけなかった。'],
 reload:['読み直す','Reload','よみなおす'],
 lcd:['車線・次の関所・ギア・電池の表示','Lanes, next gate, gear and battery','しゃせん、つぎの せきしょ、ギア、でんち'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 sound:['ゲーム音','Game sounds','ゲームのおと'],back:['戻る','Back','もどる'],menu:['メニュー','Menu','メニュー'],
 source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん'],
 need:['次の車線・ギア','Next lane and gear','つぎの しゃせん・ギア'],
 lane:['左・中央・右','Left・Center・Right','ひだり・まんなか・みぎ'],
} as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const code:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU,p:MENU};
const SAVE='learning-rogue:dawn-gear-courier:v1',SOUND=SAVE+':sound';
const asset=(file:string)=>new URL('arcade/overnight-gear-courier/'+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type DawnDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;native:true;compact:boolean;menu?:ReactNode;};
type Props={languageMode?:LanguageMode;palette?:DawnPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;
 hostOwnsDeadline?:boolean;untimedTrial?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(win:boolean)=>void;onScore?:(score:number)=>void;
 onBack?:()=>void;renderDevice?:(slots:DawnDeviceSlots)=>ReactNode;};
type View={scene:DawnScene;stage:number;phase:number;pause:boolean;gear:number;goalLane:number;goalGear:number;mistake:number;auto:boolean;};
const initial:View={scene:'cover',stage:0,phase:0,pause:false,gear:1,goalLane:0,goalGear:0,mistake:0,auto:false};
function pad(){
 try{
  const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
  return (p.buttons[14]?.pressed||(p.axes[0]??0)<-.4?L:0)|(p.buttons[15]?.pressed||(p.axes[0]??0)>.4?R:0)|
   (p.buttons[12]?.pressed||(p.axes[1]??0)<-.4?U:0)|(p.buttons[13]?.pressed||(p.axes[1]??0)>.4?D:0)|
   (p.buttons[0]?.pressed?A:0)|(p.buttons[1]?.pressed?B:0)|(p.buttons[9]?.pressed?MENU:0);
 }catch{return 0;}
}
function soundPref(){try{return localStorage.getItem(SOUND)!=='0';}catch{return true;}}
export function DawnGearCourier({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,
 hostTimedOut=false,getSfxLevel,onPlayable,onTrialEnd,onScore,onBack,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,host=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),scope=usePocketNativeAudio();
 const [view,setView]=useState(initial),[loading,setLoading]=useState(true),[error,setError]=useState(false),
  [retry,setRetry]=useState(0),[loud,setLoud]=useState(soundPref);
 const opts=useRef({languageMode,palette,paused,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore});
 opts.current={languageMode,palette,paused,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0}),ready=useRef(false),
  audio=useRef<DawnSound|null>(null),lastTouch=useRef(-999);
 const wipe=()=>{input.current.keys.clear();input.current.pointers.clear();input.current.pulse=0;};
 function prime(){
  const o=opts.current;if(o.paused||!o.loud||(o.getSfxLevel?.()??1)<=0)return;
  audio.current??=new DawnSound(scope);audio.current.start();
 }
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[scope]);
 useEffect(()=>{if(paused||view.pause||!loud)audio.current?.level(0);},[paused,view.pause,loud]);
 useEffect(()=>{
  const abort=new AbortController();wipe();ready.current=false;setLoading(true);setError(false);
  let frame=0,last=0,carry=0,prev=0,block=true,isPaused=false,done=false,discovered=false,viewKey='',paintKey='',serial=0;
  let scene:DawnScene=trial?'road':'cover',stage=0,unlocked=1,best=0,auto=false;
  const reset=()=>{wipe();last=carry=prev=0;block=true;};
  const vanish=()=>{reset();if(document.hidden)audio.current?.level(0);};
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',vanish);
  const start=(w:DawnCore)=>{scene='road';isPaused=false;serial=0;wipe();prev=0;block=true;w.dawn_begin(stage,trial?(untimedTrial?2:1):0,+auto);};
  const run=(w:DawnCore,time:number)=>{
   if(abort.signal.aborted)return;
   const o=opts.current,n=input.current,volume=!document.hidden&&!o.paused&&!o.hostTimedOut&&!isPaused&&o.loud?(o.getSfxLevel?.()??1):0;
   audio.current?.level(scope&&volume>0?1:volume);
   if(document.hidden||o.paused||o.hostTimedOut)reset();
   else if(!done){
    if(last)carry+=Math.min(132,time-last);last=time;
    while(carry>=1000/30){
     carry-=1000/30;
     const g=pad();if(!g)block=false;
     const held=[...n.keys.values(),...n.pointers.values(),n.pulse,block?0:g].reduce((a,b)=>a|b,0),
      edges=(held&~prev)|n.pulse;prev=held;n.pulse=0;
     if(scene==='cover'){if(edges&A)scene='select';continue;}
     if(scene==='select'){
      if(edges&L)stage=Math.max(0,stage-1);
      else if(edges&R)stage=Math.min(unlocked-1,stage+1);
      else if(edges&(U|D))auto=!auto;
      else if(edges&A)start(w);else if(edges&B)scene='cover';
      continue;
     }
     if(scene==='complete'){if(edges&(A|B))scene='select';continue;}
     const phase=w.dawn_get(0);
     if(!phase){
      if(!trial&&((edges&MENU)||(isPaused&&(edges&B)))){
       isPaused=!isPaused;wipe();block=true;if(isPaused)audio.current?.level(0);continue;
      }
      if(isPaused)continue;
      const result=w.dawn_tick(edges&15,held&(A|B));
      const s=w.dawn_get(16);if(s!==serial){serial=s;if(volume)audio.current?.play(w.dawn_get(15));}
      if(trial&&w.dawn_get(10)>0&&!discovered){discovered=true;o.onPlayable?.();}
      if(result){
       const won=result===1,points=w.dawn_get(18);
       if(trial){done=true;if(won)o.onScore?.(points);
        if(won||result!==3||!o.hostOwnsDeadline)o.onTrialEnd?.(won);
        break;
       }
       if(won){
        unlocked=Math.max(unlocked,Math.min(DAWN_ROOMS,stage+2));best=Math.max(best,points);
        try{localStorage.setItem(SAVE,JSON.stringify({unlocked,best,auto}));}catch{}
        o.onScore?.(points);
       }
      }
     }else if(edges&B)scene='select';
     else if(edges&A){
      if(phase===1){if(stage===DAWN_ROOMS-1)scene='complete';else{stage++;start(w);}}
      else start(w);
     }
    }
   }
   const m=scene==='road'?readDawn(w):undefined,hostCut=trial&&o.hostTimedOut;
   const next:View={scene,stage,phase:hostCut?3:(m?.phase??0),pause:isPaused,gear:m?.gear??0,
    goalLane:m?.['gate-lane']??0,goalGear:m?.['gate-gear']??0,mistake:m?.mistake??0,auto};
   const key=Object.values(next).join('/');
   if(key!==viewKey){viewKey=key;setView(next);}
   const pixels=[key,m?.tick??0,m?.phase??0,+hostCut,o.languageMode,o.palette,unlocked].join('/');
   if(pixels!==paintKey){
    paintKey=pixels;const c=lcd.current?.getContext('2d');
    if(c)drawDawn(c,scene,m,stage,unlocked,best,auto,isPaused,hostCut,o.palette,o.languageMode!=='ENGLISH',untimedTrial);
    const data:Record<string,string|number|undefined>={scene,selection:stage,unlocked,assist:+auto,pause:+isPaused,'host-cut':+hostCut};
    for(const k of DAWN_FIELDS)data[k]=m?.[k];
    for(const [k,val] of Object.entries(data)){
     const label='data-dawn-'+k;
     if(val===undefined)host.current?.removeAttribute(label);
     else if(host.current?.getAttribute(label)!==String(val))host.current?.setAttribute(label,String(val));
    }
   }
   frame=requestAnimationFrame(t=>run(w,t));
  };
  void openDawn(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;
   if(trial)start(w);else try{
    const save=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(save.unlocked)&&save.unlocked>=1&&save.unlocked<=DAWN_ROOMS)unlocked=save.unlocked;
    if(Number.isInteger(save.best)&&save.best>=0&&save.best<=300)best=save.best;
    if(typeof save.auto==='boolean')auto=save.auto;
   }catch{}
   ready.current=true;setLoading(false);
   if(!host.current?.contains(document.activeElement))focusPocketCabinet(host.current);
   frame=requestAnimationFrame(t=>run(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoading(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(frame);reset();ready.current=false;
   window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',vanish);};
 },[untimedTrial,coreUrl,retry,trial]);
 const t=(word:readonly[string,string,string])=>word[languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0],
   status=error?words.error:loading?words.wait:view.scene==='cover'?words.cover:view.scene==='select'?words.choose:
   view.scene==='complete'?words.done:view.pause?words.pause:view.phase===1?(trial?words.wonShort:view.stage===DAWN_ROOMS-1?words.final:words.won):
   view.phase===2?(view.mistake&1?words.failLane:view.mistake&2?words.failGear:words.failSpeed):view.phase===3?words.timer:view.phase===4?words.empty:view.auto?words.assist:words.drive;
 const failSuffix=view.phase>=2&&!trial&&view.scene==='road'?' '+t(words.retry):'';
 function fromKey(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=code[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.metaKey||e.ctrlKey||e.altKey||embedded&&k===MENU||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();
  if(!down){input.current.keys.delete(e.code);return;}
  if(!ready.current||paused||e.repeat)return;
  prime();input.current.keys.set(e.code,k);input.current.pulse|=k;
 }
 function press(e:PointerEvent<HTMLButtonElement>,k:number){
  if(!ready.current||paused||e.button!==0)return;
  e.preventDefault();prime();e.currentTarget.setPointerCapture(e.pointerId);lastTouch.current=performance.now();
  input.current.pointers.set(e.pointerId,k);input.current.pulse|=k;
 }
 function release(e:PointerEvent<HTMLButtonElement>,cancel=false){
  lastTouch.current=performance.now();
  const p=input.current,k=p.pointers.get(e.pointerId);p.pointers.delete(e.pointerId);
  if(cancel&&k!==undefined&&![...p.keys.values(),...p.pointers.values()].includes(k))p.pulse&=~k;
 }
 const button=(k:number,label:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'}
  data-dawn-control={k} aria-label={label} disabled={loading||error||paused}
  onPointerDown={e=>press(e,k)} onPointerUp={e=>release(e)} onPointerCancel={e=>release(e,true)} onLostPointerCapture={e=>release(e,true)}
  onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&ready.current&&!paused&&performance.now()-lastTouch.current>375){prime();input.current.pulse|=k;}}}>{k>=A?label:null}</button>;
 function toggle(){
  const next=!loud;
  if(next&&(getSfxLevel?.()??1)>0&&!paused){audio.current??=new DawnSound(scope);audio.current.start();}
  else {audio.current?.close();audio.current=null;}
  setLoud(next);try{localStorage.setItem(SOUND,next?'1':'0');}catch{}
 }
 const slots:DawnDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t(words.lcd)}/>,
  directions:[button(U,t(words.up)),button(L,t(words.left)),button(D,t(words.down)),button(R,t(words.right))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='road'&&!view.phase?button(MENU,t(words.menu)):undefined,compact:embedded,native:true};
 return <section className="dawn-gear-courier arduboy-device" ref={host} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'} aria-label={t(words.title)}
  onKeyDown={e=>fromKey(e,true)} onKeyUp={e=>fromKey(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(words.back)}</button>}<h1>{t(words.title)}</h1>
   <button type="button" aria-pressed={loud} onClick={toggle}>{t(words.sound)}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(status)}{failSuffix}</figcaption></figure>
  <div className="dawn-gear-live" aria-live="polite">{view.scene==='road'&&!view.phase&&!view.pause?
   t(words.need)+': '+t(words.lane).split('・')[view.goalLane]+' / '+view.goalGear+' G':t(status)+failSuffix}</div>
  {error&&<button type="button" className="dawn-gear-retry" onClick={()=>setRetry(x=>x+1)}>{t(words.reload)}</button>}
  {!embedded&&<footer>Press Play On Tape · <a href={asset('COPYING.txt')} target="_blank" rel="noreferrer">BSD 3-Clause</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noreferrer">{t(words.source)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noreferrer">{t(words.build)}</a></footer>}
 </section>;
}
export default DawnGearCourier;
