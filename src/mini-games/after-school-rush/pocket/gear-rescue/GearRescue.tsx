import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as Contact,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {openGear,readGear,type GearCore,type GearFrame,type Palette,type Scene} from './gearCore';
import {drawGear} from './gearDraw';
import {GearSound} from './gearSound';
import './gear-rescue.css';

export type GearDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:GearDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const assets=import.meta.env.BASE_URL+'arcade/gear-rescue/';
const saveKey='learning-rogue:gear-rescue:v1',soundKey='learning-rogue:gear-rescue:sfx';
const copy={
 title:['テクノ工房のギア救助','Gear Rescue Workshop','テクノこうぼうの ギアきゅうじょ'],
 intro:['教材ロボを修復して、放課後の工房を取り戻そう。','Repair the classroom robots and reopen the workshop.','きょうざいロボを なおして、こうぼうを とりもどそう。'],
 select:['十字でロボを選び、Bで開始。最初の5体を直すと最後の1体が解放。','D-pad: select a robot. B: start. Restore the first five to unlock the last.','じゅうじで ロボ、Bで はじめる。5たい なおすと さいごの ロボが でる。'],
 controls:['左右で移動。Bでジャンプ。光る修復口が開いたら、向いてA。','Left/Right: move. B: jump. Face the glowing receiver and press A.','さゆうで いどう。Bで ジャンプ。ひかる くちへ むいて A。'],
 window:['修復口が開いた！ 光に向かってA。','Receiver open! Face the light and press A.','ひかる くちが あいた！ むいて A。'],
 clear:['修復完了！ Bでロボ選びに戻る。','Restored! B: return to the robot board.','しゅうり できた！ Bで ロボを えらぶ。'],
 finish:['6体すべての修復が完了した！','All six robots are restored!','6たい ぜんぶ なおした！'],
 fail:['3回触れてしまった。Aでもう一度、Bでロボ選び。','Three hits. A: retry. B: choose a robot.','3かい ぶつかった。Aで もういちど、Bで ロボを えらぶ。'],
 trialwin:['2回修復光を届けた！','Both repair pulses delivered!','ひかりを 2かい とどけた！'],
 triallose:['3回触れてしまった。','Three hits.','3かい ぶつかった。'],
 time:['時間切れ','Time up','じかんぎれ'],pause:['一時停止','Paused','いちじていし'],
 loading:['工房を準備中','Preparing the workshop','こうぼうを じゅんびちゅう'],
 error:['工房を読み込めませんでした','Could not open the workshop','こうぼうを よみこめなかった'],
 retry:['もう一度読み込む','Reload','もういちど よみこむ'],back:['戻る','Back','もどる'],
 sound:['ゲームのおと','Game sound','ゲームのおと'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
 lcd:['工房の液晶','Workshop LCD','こうぼうの えきしょう'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
}as const;
const notes=[
 ['掃除ロボ：低い台車をジャンプ。','Sweeper: jump over a low carriage.','そうじロボ：ひくい だいしゃを とぶ。'],
 ['昇降ロボ：高い台車は下へ。修復口へはジャンプ。','Lift: stay under the high carriage. Jump to its receiver.','しょうこうロボ：たかい だいしゃは したへ。ひかる くちへは とぶ。'],
 ['プレスロボ：低・高・低の順。','Press: low, high, then low.','プレスロボ：ひくい、たかい、ひくい の じゅん。'],
 ['磁石ロボ：左右から交互に修復する。','Magnet: repair from alternating ends.','じしゃくロボ：さゆう こうごに なおす。'],
 ['送風ロボ：床の印から離れ、高さの変わる修復口を狙う。','Fan: leave the marker; check the changing receiver height.','そうふうロボ：ゆかの しるしから はなれ、ひかる たかさを みる。'],
 ['司令ロボ：左右反転、三通りの波を見切る。','Console: alternating sides and three incoming patterns.','しれいロボ：さゆう はんてん、3つの なみを よける。'],
] as const;
type View={scene:Scene;stage:number;pause:boolean;phase:number;outcome:number;fixed:number;ready:boolean};
function pad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!p)return 0;
 const b=(i:number)=>p.buttons[i]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)
 |((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
export function GearRescue({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,
 hostTimedOut=false,getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const panel=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ready=useRef(false),audio=useRef<GearSound|null>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),edge:0,at:-1000});
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(soundKey)!=='0';}catch{return true;}});
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',stage:0,pause:false,phase:0,outcome:0,fixed:0,ready:false});
 const current=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud});
 current.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud};
 function wipe(){input.current.keys.clear();input.current.touch.clear();input.current.edge=0;}
 function active(){return ready.current&&!current.current.paused&&!current.current.hostTimedOut;}
 function prime(){
  const o=current.current;if(!active()||!o.loud||!(o.getSfxLevel?.()??1))return;
  audio.current??=new GearSound(scope);audio.current.prime();
 }
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[scope]);
 useEffect(()=>{
  const abort=new AbortController();
  let engine:GearCore|undefined,scene:Scene=short?'field':'title',stage=0,clearMask=0,best=0,pause=false,settled=false;
  let rAF=0,prev=0,last=0,debt=0,lastView='',lastPaint='',serial=0,blockPad=true,played=false;
  ready.current=false;setLoad('wait');
  function resetInput(){wipe();prev=0;blockPad=true;last=debt=0;audio.current?.level(0);}
  function hide(){resetInput();}
  window.addEventListener('blur',hide);document.addEventListener('visibilitychange',hide);
  function begin(){
   if(!engine)return;
   scene='field';pause=false;settled=false;serial=0;wipe();prev=0;blockPad=true;
   engine.gear_begin(stage,+short,+current.current.hostOwnsDeadline);
  }
  function step(mask:number,edge:number){
   const e=engine,o=current.current;if(!e)return;
   if(scene==='title'){if(edge&(A|B)){scene='map';stage=0;}return;}
   if(scene==='map'){
    const n=(clearMask&31)===31?6:5;
    if(edge&(L|U))stage=(stage+n-1)%n;
    else if(edge&(R|D))stage=(stage+1)%n;
    else if(edge&(B|A))begin();
    else if(edge&MENU)scene='title';
    return;
   }
   if(scene==='complete'){if(edge&(A|B|MENU)){scene='map';wipe();}return;}
   if(!short&&!e.gear_get(0)&&edge&MENU){pause=!pause;wipe();return;}
   if(pause){if(edge&B){pause=false;wipe();}return;}
   if(e.gear_get(0)){
    if(!short&&edge&B){scene='map';wipe();}
    else if(!short&&edge&A){if(e.gear_get(0)===1){scene=clearMask===63?'complete':'map';wipe();}else begin();}
    return;
   }
   const result=e.gear_tick(mask&63);
   if(e.gear_get(13)!==serial){serial=e.gear_get(13);audio.current?.play(e.gear_get(14));}
   if(!result||settled)return;settled=true;
   const score=e.gear_get(12);
   if(short){if(result===1)o.onScore?.(score);o.onTrialEnd?.(result===1);return;}
   if(result===1){
    clearMask|=1<<stage;best=Math.max(best,score);
    try{localStorage.setItem(saveKey,JSON.stringify({clearMask,best}));}catch{/* The browser might not retain progress. */}
    o.onScore?.(score);
   }
  }
  function paint(m:GearFrame|undefined,cut:boolean){
   const o=current.current;
   const v:View={scene,stage,phase:m?.phase??0,outcome:cut?3:m?.outcome??0,fixed:m?.fixed??0,pause,ready:!!m&&!m.latched&&m.phase===2};
   const key=Object.values(v).join('/');
   if(key!==lastView){lastView=key;setView(v);}
   const sig=[key,m?.ticks,o.palette,o.languageMode,clearMask,best,+cut].join('/');
   if(sig===lastPaint)return;lastPaint=sig;
   const c=lcd.current?.getContext('2d');if(c)drawGear(c,scene,m,stage,clearMask,best,o.languageMode!=='ENGLISH',o.palette,pause,cut);
   const d=panel.current?.dataset;if(d){
    d.gearScene=scene;d.gearStage=String(stage);d.gearMask=String(clearMask);d.gearPause=String(+pause);
    d.gearOutcome=String(v.outcome);d.gearCut=String(+cut);
    if(m){
     for(const k of ['x','feet','face','robot','receiver','phase','age','damage','fixed','need','score','cycle','ticks','left','latched'] as const)
      d['gear'+k[0].toUpperCase()+k.slice(1)]=String(m[k]);
     d.gearHazards=JSON.stringify(m.hazards);
    }
   }
  }
  function loop(now:number){
   const e=engine,o=current.current,i=input.current;if(!e||abort.signal.aborted)return;
   const cut=short&&o.hostTimedOut,blocked=document.hidden||o.paused||cut;
   const level=(!blocked&&!pause&&o.loud&&scene==='field')?o.getSfxLevel?.()??1:0;audio.current?.level(scope&&level>0?1:level);
   if(blocked)resetInput();
   else{
    if(last)debt+=Math.min(67,now-last);last=now;
    let steps=0;
    while(debt>=1000/60&&steps++<4){
      debt-=1000/60;
      const stick=pad();if(!stick)blockPad=false;
      const logical=[...i.keys.values(),...i.touch.values(),blockPad?0:stick,i.edge].reduce((a,b)=>a|b,0);
      const edge=(logical&~prev)|i.edge;prev=logical;i.edge=0;
      if(!short||!settled)step(logical,edge);
    }
   }
   paint(scene==='field'?readGear(e):undefined,cut);
   if(!played){played=true;o.onPlayable?.();}
   rAF=requestAnimationFrame(loop);
  }
  void openGear(coreUrl??assets+'core.wasm',abort.signal).then(e=>{
   if(abort.signal.aborted)return;
   engine=e;
   if(short)begin();
   else try{const old=JSON.parse(localStorage.getItem(saveKey)??'{}');
    if(Number.isInteger(old.clearMask)&&old.clearMask>=0&&old.clearMask<=63)clearMask=old.clearMask;
    if((clearMask&31)!==31)clearMask&=31;
    if(Number.isInteger(old.best)&&old.best>=0&&old.best<=9999)best=old.best;
   }catch{/* Storage unavailable or invalid. */}
   ready.current=true;setLoad('ok');
   if(!panel.current?.contains(document.activeElement))focusPocketCabinet(panel.current);
   paint(scene==='field'?readGear(e):undefined,false);rAF=requestAnimationFrame(loop);
  }).catch(()=>{if(!abort.signal.aborted)setLoad('error');});
  return()=>{abort.abort();ready.current=false;resetInput();cancelAnimationFrame(rAF);window.removeEventListener('blur',hide);document.removeEventListener('visibilitychange',hide);};
 },[coreUrl,scope,short,attempt]);
 function key(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||(embedded&&k===MENU)||
    ((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();if(!down){input.current.keys.delete(e.code);return;}
  if(!active()||e.repeat)return;
  prime();input.current.keys.set(e.code,k);input.current.edge|=k;
 }
 function contact(e:Contact<HTMLButtonElement>,k:number){
  if(!active()||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  prime();input.current.touch.set(e.pointerId,k);input.current.edge|=k;input.current.at=performance.now();
 }
 function up(e:Contact<HTMLButtonElement>,cancel=false){
  const i=input.current,k=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);i.at=performance.now();
  if(cancel&&k!==undefined&&![...i.touch.values(),...i.keys.values()].includes(k))i.edge&=~k;
 }
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const text=load==='wait'?'loading':load==='error'?'error':view.scene==='title'?'intro':view.scene==='map'?'select':view.scene==='complete'?'finish':
  view.pause?'pause':view.outcome===1?short?'trialwin':'clear':view.outcome===2?short?'triallose':'fail':view.outcome===3?'time':view.ready?'window':'controls';
 const btn=(n:number,label:string)=><button key={n} type="button" className={n===MENU?'arduboy-case-reset':'arduboy-control'} data-gear-control={n}
  aria-label={label} disabled={load!=='ok'||paused||hostTimedOut} onPointerDown={e=>contact(e,n)} onPointerUp={e=>up(e)} onPointerCancel={e=>up(e,true)}
  onLostPointerCapture={e=>up(e,true)} onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)
    &&active()&&performance.now()-input.current.at>365){prime();input.current.edge|=n;}}}>{n>=A?label:undefined}</button>;
 const slots:GearDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')}/>,
  directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],
  menu:!embedded&&view.scene==='field'&&!view.outcome?btn(MENU,t('pause')):undefined,native:true,compact:embedded};
 function toggle(){
  const next=!loud;setLoud(next);
  try{localStorage.setItem(soundKey,next?'1':'0');}catch{/* Local policy is optional. */}
  if(!next){audio.current?.close();audio.current=null;}
  else if(active()){audio.current??=new GearSound(scope);audio.current.prime();}
 }
 return <section ref={panel} className="gear-rescue arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1>
   <button type="button" aria-pressed={loud} onClick={toggle}>{t('sound')}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{t(text)}{!short&&view.scene==='map'&&<small>{notes[view.stage][lang]}</small>}</figcaption></figure>
  <div className="gear-reader" aria-live="polite">{view.outcome||view.scene!=='field'||view.ready?t(text):''}</div>
  {load==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('retry')}</button>}
  {!embedded&&<footer>Zachariah Falgout · TechnoMonkey · <a href={assets+'COPYING.txt'}>MIT</a> · <a href={assets+'SOURCE.txt'}>{t('source')}</a>
   {' · '}<a href={assets+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default GearRescue;
