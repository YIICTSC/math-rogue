import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {boot,snapshot,type Engine,type Palette,type Scene} from './thermalCore';
import {paint} from './thermalDraw';
import {ThermalSound} from './thermalSound';
import './thermal-specimen-trail.css';

export type ThermalSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={
 embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;
 onPlayable?:()=>void;onTrialEnd?:(success:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;
 renderDevice?:(slots:ThermalSlots)=>ReactNode;
};
const LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32,MENU=64,ROOMS=8;
const KEYS:Record<string,number>={ArrowLeft:LEFT,ArrowRight:RIGHT,ArrowUp:UP,ArrowDown:DOWN,a:LEFT,d:RIGHT,w:UP,s:DOWN,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const SRC=import.meta.env.BASE_URL+'arcade/thermal-specimen-trail/';
export const THERMAL_SAVE='learning-rogue:thermal-specimen-trail:v1';
const SFX='learning-rogue:thermal-specimen-trail:sfx';
type View={scene:Scene;phase:number;connected:number;heat:number;calibration:number;paused:boolean};
const strings={
 title:['湯けむりの標本道','Thermal Specimen Trail','ゆけむりの ひょうほんみち'],
 lead:['熱い噴気に印をつけ、安全な道で2つの灯台をつなごう','Flag the hot vents and connect both beacons by safe trail.','あつい ふんきに しるしを つけ、ふたつの とうだいへ みちを つなごう'],
 choose:['十字キーで調査地を選び、Aで開始','Choose a trail with the D-pad, then press A.','じゅうじキーで ちょうさちを えらび、Aではじめる'],
 act:['A：調査　B：目印。数字と周囲の印が合ったマスでAを押し、連携調査を一度成功させよう。','A scans. B flags. Match at least one clue with nearby flags, then press A on it for a calibrated sweep.','A：しらべる　B：しるし。すうじと まわりの しるしを あわせ、そのマスでAをおして れんけいちょうさを しよう。'],
 win:['ふたつの灯台をつないだ！ Aで次、Bで調査地選び','Both beacons connected! A: next. B: choose a trail.','ふたつの とうだいを つないだ！ Aでつぎ、Bでちょうさちえらび'],
 shortWin:['ふたつの灯台をつないだ！','Both beacons connected!','ふたつの とうだいを つないだ！'],
 complete:['8つすべての調査が完了！','All 8 surveys complete!','はっつ すべての ちょうさが おわった！'],
 heat:['耐熱を使い切りました。Aでやり直す、Bで調査地選び','The heat shield is spent. A: retry. B: choose a trail.','たいねつを つかいきった。Aでやりなおす、Bでちょうさちえらび'],
 shortHeat:['耐熱を使い切った','The heat shield is spent.','たいねつを つかいきった'],
 time:['ここまで','Time is up.','ここまで'],hold:['一時停止','Paused','いちじていし'],
 loading:['調査地を読み込み中','Loading the survey','ちょうさちを よみこみちゅう'],
 load:['調査地を読み込めなかった','Could not load the survey','ちょうさちを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],back:['戻る','Back','もどる'],sfx:['ゲームのおと','Game sound','ゲームのおと'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 lcd:['湯けむりの標本道の液晶','Thermal specimen trail LCD','ゆけむりの ひょうほんみちの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
}as const;
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||p.axes[0]<-.5)?LEFT:0)|((down(15)||p.axes[0]>.5)?RIGHT:0)|
  ((down(12)||p.axes[1]<-.5)?UP:0)|((down(13)||p.axes[1]>.5)?DOWN:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
export function ThermalSpecimenTrail({embedded=false,paused=false,palette='original',languageMode='JAPANESE',
 coreUrl,untimedTrial=false,hostOwnsDeadline=false,hostTimedOut=false,getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,untimed=short&&untimedTrial,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),ready=useRef(false),queue=useRef<number[]>([]),sound=useRef<ThermalSound|null>(null);
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(SFX)!=='0';}catch{return true;}});
 const [load,setLoad]=useState<'loading'|'ready'|'error'>('loading'),[attempt,retry]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',phase:0,connected:0,heat:0,calibration:0,paused:false});
 const config=useRef({paused,hostTimedOut,untimed,palette,languageMode,getSfxLevel,loud,onPlayable,onTrialEnd,onScore});
 config.current={paused,hostTimedOut,untimed,palette,languageMode,getSfxLevel,loud,onPlayable,onTrialEnd,onScore};
 const cut=short&&!untimed&&hostTimedOut;
 useEffect(()=>()=>{sound.current?.close();sound.current=null;},[scope]);
 function prime(){
  const o=config.current;if(o.paused||short&&!o.untimed&&o.hostTimedOut||!o.loud)return;
  const gain=o.getSfxLevel?.()??1;if(!gain)return;
  sound.current??=new ThermalSound(scope);sound.current.prime(scope?1:gain);
 }
 function enqueue(k:number){
  const o=config.current;if(!ready.current||o.paused||short&&!o.untimed&&o.hostTimedOut)return;
  if(queue.current.length<16){prime();queue.current.push(k);}
 }
 function key(e:KeyboardEvent<HTMLElement>){
  const k=KEYS[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||(short&&k===MENU)||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();if(!e.repeat)enqueue(k);
 }
 useEffect(()=>{
  const abort=new AbortController();
  let e:Engine|undefined,scene:Scene=short?'field':'title',room=0,open=1,best=0,finished=false,frozen=false;
  let frame=0,last=0,remainder=0,lastPad=0,padLock=true,serial=0,viewKey='',drawKey='';
  ready.current=false;queue.current=[];setLoad('loading');
  const clear=()=>{queue.current=[];last=remainder=lastPad=0;padLock=true;sound.current?.level(0);};
  document.addEventListener('visibilitychange',clear);window.addEventListener('blur',clear);
  function begin(){
   scene='field';serial=0;frozen=false;queue.current=[];e?.thermal_begin(room,+short);
  }
  function step(k:number){
   if(!e)return;
   if(scene==='title'){if(k&A){room=open-1;scene='levels';}return;}
   if(scene==='complete'){if(k&(A|B)){room=open-1;scene='levels';}return;}
   if(scene==='levels'){
    if(k&(LEFT|UP))room=Math.max(0,room-1);
    else if(k&(RIGHT|DOWN))room=Math.min(open-1,room+1);
    else if(k&A)begin();
    else if(k&B)scene='title';return;
   }
   if(!short&&(k&MENU)){frozen=!frozen;queue.current=[];return;}
   if(frozen){if(k&B)frozen=false;return;}
   const phase=e.thermal_get(0);
   if(phase===1){
    if(k&B)scene='levels';
    else if(k&A){if(room===ROOMS-1)scene='complete';else{room++;begin();}}
    return;
   }
   if(phase===2){if(k&A)begin();else if(k&B)scene='levels';return;}
   const verdict=e.thermal_tick(k?((k&63)|128):0),sequence=e.thermal_get(9),o=config.current;
   if(serial!==sequence){serial=sequence;sound.current?.play(e.thermal_get(10));}
   if(!verdict)return;
   const victory=verdict===1,points=e.thermal_get(11);
   if(short){
    finished=true;if(victory){o.onPlayable?.();o.onScore?.(points);}o.onTrialEnd?.(victory);return;
   }
   if(victory){
    best=Math.max(best,points);open=Math.max(open,Math.min(room+2,ROOMS));
    try{localStorage.setItem(THERMAL_SAVE,JSON.stringify({open,best}));}catch{}
    o.onScore?.(points);
   }
  }
  function loop(now:number){
   if(abort.signal.aborted||!e)return;
   const o=config.current,stopped=short&&!o.untimed&&o.hostTimedOut,blocked=document.hidden||o.paused||stopped;
   const gain=!blocked&&!frozen&&o.loud?o.getSfxLevel?.()??1:0;
   sound.current?.level(scope&&gain>0?1:gain);
   if(blocked)clear();
   else if(!finished){
    if(last)remainder+=Math.min(100,now-last);last=now;
    while(remainder>=1000/30&&!finished){
     remainder-=1000/30;
     const gp=gamepad();if(!gp)padLock=false;
     const edge=padLock?0:gp&~lastPad;lastPad=gp;
     step(queue.current.shift()??edge);
    }
   }
   const live=scene==='field'?snapshot(e):undefined;
   const state:View={scene,phase:stopped?3:live?.phase??0,connected:live?.beacons??0,heat:live?.heat??0,calibration:live?.calibration??0,paused:frozen};
   const v=Object.values(state).join(':');
   if(v!==viewKey){viewKey=v;setView(state);}
   const repaint=[v,room,open,best,live?.serial,live?.cursor,o.languageMode,o.palette,+o.untimed].join(':');
   if(repaint!==drawKey){
    drawKey=repaint;
    const ctx=canvas.current?.getContext('2d');
    if(ctx)paint(ctx,scene,live,room,open,best,o.languageMode!=='ENGLISH',o.palette,frozen,stopped,o.untimed);
   }
   const d=root.current?.dataset;if(d){
    d.thermalScene=scene;d.thermalPhase=String(state.phase);d.thermalRoom=String(room);d.thermalOpen=String(open);
    d.thermalCursor=String(live?.cursor??-1);d.thermalHeat=String(state.heat);d.thermalCalibration=String(state.calibration);d.thermalBeacons=String(state.connected);
    d.thermalRoute=String(live?.route??0);d.thermalCells=live?.cells.join(',')??'';d.thermalActions=String(live?.actions??0);
    d.thermalScore=String(live?.score??0);d.thermalEvent=String(live?.event??0);d.thermalHostCut=String(+stopped);
    d.thermalUntimed=String(+o.untimed);
   }
   frame=requestAnimationFrame(loop);
  }
  void boot(coreUrl??SRC+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;e=core;
   if(short)begin();
   else try{
    const saved=JSON.parse(localStorage.getItem(THERMAL_SAVE)??'{}');
    if(Number.isInteger(saved.open)&&saved.open>=1&&saved.open<=ROOMS)open=saved.open;
    if(Number.isInteger(saved.best)&&saved.best>=0&&saved.best<=500)best=saved.best;
   }catch{}
   ready.current=true;setLoad('ready');
   if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   frame=requestAnimationFrame(loop);
  }).catch(()=>{if(!abort.signal.aborted)setLoad('error');});
  return()=>{abort.abort();ready.current=false;clear();cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',clear);window.removeEventListener('blur',clear);};
 },[coreUrl,attempt,short,scope,hostOwnsDeadline]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const t=(k:keyof typeof strings)=>strings[k][lang];
 const caption=load==='loading'?'loading':load==='error'?'load':view.scene==='title'?'lead':view.scene==='levels'?'choose':view.scene==='complete'?'complete':
  view.paused?'hold':view.phase===1?short?'shortWin':'win':view.phase===2?short?'shortHeat':'heat':view.phase===3?'time':'act';
 function button(k:number,label:string){
  return <button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label}
   data-thermal-control={k} onClick={()=>enqueue(k)} disabled={load!=='ready'||paused||cut}>{k===MENU?'MENU':k>=A?label:undefined}</button>;
 }
 function toggle(){
  const n=!loud;setLoud(n);try{localStorage.setItem(SFX,n?'1':'0');}catch{}
  if(!n){sound.current?.close();sound.current=null;}
 }
 const slots:ThermalSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t('lcd')}/>,
  directions:[button(UP,t('up')),button(LEFT,t('left')),button(DOWN,t('down')),button(RIGHT,t('right'))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='field'&&view.phase===0?button(MENU,t('hold')):undefined,native:true,compact:embedded};
 return <section ref={root} className="thermal-specimen-trail arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={key} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))queue.current=[];}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1>
   <button type="button" onClick={toggle} aria-pressed={loud}>{t('sfx')}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <div className="thermal-reader" aria-live="polite">{t(caption)}{view.scene==='field'?' '+view.connected+' / 2':''}</div>
  {load==='error'&&<button type="button" onClick={()=>retry(i=>i+1)}>{t('retry')}</button>}
  {!embedded&&<footer>Sergei Petrov (SuperSolik) · <a href={SRC+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> ·
   <a href={SRC+'SOURCE.txt'}>{t('source')}</a> · <a href={SRC+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default ThermalSpecimenTrail;
