import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {F,openLantern,readLantern,type LanternCore,type LanternPalette} from './lanternCore';
import {drawLantern,type LanternScene} from './lanternDraw';
import {LanternSound} from './lanternSound';
import './lantern-circuit.css';
export type LanternDeviceSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;native:true;compact:boolean;menu?:ReactNode;};
type Props={
 embedded?:boolean;paused?:boolean;palette?:LanternPalette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;untimedTrial?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;
 onTrialEnd?:(win:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;renderDevice?:(props:LanternDeviceSlots)=>ReactNode;
};
type View={scene:LanternScene;stage:number;phase:number;pause:boolean;reason:number;need:number;localNode:number};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,ROOMS=8;
const codes:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const asset=(p:string)=>import.meta.env.BASE_URL+'arcade/lantern-circuit/'+p;
const SAVE='learning-rogue:lantern-circuit-courier:v1',SOUND='learning-rogue:lantern-circuit-courier:sfx';
const T={
 title:['灯台めぐり便','Lantern Circuit Courier','とうだいめぐりびん'],
 cover:['光を集め、灯台へ運ぼう','Store light and deliver it to the beacons','ひかりを あつめ、とうだいへ はこぼう'],
 choose:['航路を選んでAで出航','Select a route, then press A','こうろを えらんで A で しゅっぱつ'],
 travel:['方向ボタンで行き先を選び、Aで移動','Choose a destination and travel with A','いきさきを えらび、A で すすむ'],
 send:['Bで灯台に光を届ける','B: send light to this beacon','B で とうだいに ひかりを とどける'],
 solar:['光を補給した','Recharged at the sun station','ひかりを ほきゅうした'],
 noLight:['光が足りない','Not enough stored light','ひかりが たりない'],
 noTower:['ここでは点灯できない','No unlit beacon here','ここでは てんとうできない'],
 lit:['灯台に光が届いた','Light delivered','とうだいに ひかりが とどいた'],
 wonShort:['灯台がともった！','Beacons lit!','とうだいが ともった！'],
 won:['点灯完了。Aで次へ、Bで航路へ','Light delivered. A: next. B: routes.','てんとう かんりょう。A で つぎへ、B で こうろへ'],
 final:['すべての灯台を点灯！','Every beacon is lit!','すべての とうだいが ともった！'],
 time:['時間切れ','Time over','じかんぎれ'],
 again:['Aで再挑戦、Bで航路へ','A: retry. B: routes.','A で さいちょうせん、B で こうろへ'],
 more:['AかBで航路に戻る','A or B: route select','A か B で こうろに もどる'],
 pause:['一時停止','Paused','いちじていし'],
 wait:['航路を読み込み中','Preparing routes','こうろを よみこみちゅう'],
 load:['航路を読み込めなかった','Cannot load the route','こうろを よみこめなかった'],
 reload:['もう一度読み込む','Reload','もういちど よみこむ'],
 back:['戻る','Back','もどる'],sound:['ゲームのおと','Game sound','ゲームのおと'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 screen:['航路液晶','Route LCD','こうろ えきしょう'],src:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
} as const;
function padMask(){const p=Array.from(navigator.getGamepads?.()??[]).find(a=>a?.connected);if(!p)return 0;
 return ((p.buttons[14]?.pressed||(p.axes[0]??0)<-.5)?L:0)|((p.buttons[15]?.pressed||(p.axes[0]??0)>.5)?R:0)
   |((p.buttons[12]?.pressed||(p.axes[1]??0)<-.5)?U:0)|((p.buttons[13]?.pressed||(p.axes[1]??0)>.5)?D:0)
   |(p.buttons[0]?.pressed?A:0)|(p.buttons[1]?.pressed?B:0)|(p.buttons[9]?.pressed?MENU:0);
}
export function LanternCircuitCourier({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,untimedTrial=false,
 hostTimedOut=false,getSfxLevel,onPlayable,onTrialEnd,onScore,onBack,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),scope=usePocketNativeAudio();
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(SOUND)!=='0';}catch{return true;}});
 const [loading,setLoading]=useState(true),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
 const [view,setView]=useState<View>({scene:short?'map':'title',stage:0,phase:0,pause:false,reason:0,need:-1,localNode:0});
 const options=useRef({languageMode,palette,paused,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore});
 options.current={languageMode,palette,paused,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0}),ready=useRef(false),audio=useRef<LanternSound|null>(null),pointerTime=useRef(-1000);
 const wipe=()=>{input.current.keys.clear();input.current.pointers.clear();input.current.pulse=0;};
 const playAudio=()=>{const o=options.current;if(o.paused||!o.loud||(o.getSfxLevel?.()??1)<=0)return;
  audio.current??=new LanternSound(scope);audio.current.start();
 };
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[scope]);
 useEffect(()=>{if(paused||view.pause||!loud)audio.current?.level(0);},[paused,view.pause,loud]);
 useEffect(()=>{
  const abort=new AbortController();wipe();ready.current=false;setLoading(true);setError(false);
  let raf=0,last=0,delta=0,previous=0,block=true,stopped=false,ended=false,unlocked=1,best=0,stage=0,discovered=false;
  let scene:LanternScene=short?'map':'title',paint='',viewKey='',serial=0;
  const reset=()=>{wipe();last=delta=previous=0;block=true;};
  const vanish=()=>{reset();if(document.hidden)audio.current?.level(0);};
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',vanish);
  function start(w:LanternCore){scene='map';stopped=false;serial=0;wipe();previous=0;block=true;w.lantern_begin(stage,short?(untimedTrial?2:1):0);}
  function loop(w:LanternCore,now:number){
   if(abort.signal.aborted)return;
   const o=options.current,n=input.current,volume=!document.hidden&&!o.paused&&!o.hostTimedOut&&!stopped&&o.loud?(o.getSfxLevel?.()??1):0;
   audio.current?.level(scope&&volume>0?1:volume);
   if(document.hidden||o.paused||o.hostTimedOut)reset();
   else if(!ended){
    if(last)delta+=Math.min(132,now-last);last=now;
    while(delta>=1000/30){
     delta-=1000/30;
     const g=padMask();if(!g)block=false;
     const held=[...n.keys.values(),...n.pointers.values(),n.pulse,block?0:g].reduce((a,b)=>a|b,0);
     const edge=(held&~previous)|n.pulse;previous=held;n.pulse=0;
     if(scene==='title'){if(edge&A)scene='select';continue;}
     if(scene==='select'){
      if(edge&(L|U))stage=Math.max(0,stage-1);else if(edge&(R|D))stage=Math.min(unlocked-1,stage+1);
      else if(edge&A)start(w);else if(edge&B)scene='title';continue;
     }
     if(scene==='complete'){if(edge&(A|B))scene='select';continue;}
     const phase=w.lantern_get(0);
     if(!phase){
      if(!short&&((edge&MENU)||(stopped&&(edge&B)))){stopped=!stopped;wipe();block=true;continue;}
      if(stopped)continue;
      const result=w.lantern_tick(edge&63);
      const q=w.lantern_get(9);if(q!==serial){serial=q;if(volume)audio.current?.play(w.lantern_get(10));}
      if(short&&w.lantern_get(7)>0&&!discovered){discovered=true;o.onPlayable?.();}
      if(result){
       const won=result===1,score=w.lantern_get(12);
       if(short){ended=true;if(won)o.onScore?.(score);if(won||result!==3||!o.hostOwnsDeadline)o.onTrialEnd?.(won);break;}
       if(won){unlocked=Math.max(unlocked,Math.min(ROOMS,stage+2));best=Math.max(best,score);
        try{localStorage.setItem(SAVE,JSON.stringify({unlocked,best}));}catch{}
        o.onScore?.(score);
       }
      }
     }else if(edge&B)scene='select';
     else if(edge&A){if(phase===1){if(stage===ROOMS-1)scene='complete';else{stage++;start(w);}}else start(w);}
    }
   }
   const m=scene==='map'?readLantern(w):undefined,hostCut=short&&o.hostTimedOut;
   const next:View={scene,stage,phase:hostCut?3:(m?.phase??0),pause:stopped,reason:m?.reason??0,need:m?.beacon??-1,localNode:m?.node??0};
   const key=Object.values(next).join('/');
   if(key!==viewKey){viewKey=key;setView(next);}
   const pixels=[key,m?.ticks??0,m?.choice??0,m?.done??0,+hostCut,o.palette,o.languageMode,unlocked].join('/');
   if(pixels!==paint){paint=pixels;const c=lcd.current?.getContext('2d');if(c)drawLantern(c,scene,m,stage,unlocked,best,stopped,hostCut,o.palette,o.languageMode!=='ENGLISH',short,untimedTrial);
    const data:Record<string,string|number|undefined>={scene,unlocked,selection:stage,pause:+stopped,'host-cut':+hostCut};
    for(const field of F)data[field]=m?.[field];
    for(const [k,v] of Object.entries(data)){const a='data-lantern-'+k;
     if(v===undefined)root.current?.removeAttribute(a);
     else if(root.current?.getAttribute(a)!==String(v))root.current?.setAttribute(a,String(v));
    }
   }
   raf=requestAnimationFrame(t=>loop(w,t));
  }
  void openLantern(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;
   if(short)start(w);else try{
    const record=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(record.unlocked)&&record.unlocked>0&&record.unlocked<=ROOMS)unlocked=record.unlocked;
    if(Number.isInteger(record.best)&&record.best>=0&&record.best<=900)best=record.best;
   }catch{}
   ready.current=true;setLoading(false);
   if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>loop(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoading(false);setError(true);}});
  return()=>{abort.abort();ready.current=false;reset();cancelAnimationFrame(raf);window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',vanish);};
 },[untimedTrial,coreUrl,attempt,short]);
 const tr=(word:readonly[string,string,string])=>word[languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0];
 const prompt=error?T.load:loading?T.wait:view.scene==='title'?T.cover:view.scene==='select'?T.choose:view.scene==='complete'?T.more:
   view.pause?T.pause:view.phase===3?T.time:view.phase===1?(short?T.wonShort:view.stage===ROOMS-1?T.final:T.won):
   view.reason===2?T.noLight:view.reason===3?T.noTower:view.reason===4?T.lit:view.reason===1?T.solar:view.need>=0?T.send:T.travel;
 const retryHint=!short&&view.scene==='map'&&view.phase===3?' '+tr(T.again):'';
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const m=codes[e.key.length===1?e.key.toLowerCase():e.key];
  if(!m||e.metaKey||e.ctrlKey||e.altKey||embedded&&m===MENU||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();if(!down){input.current.keys.delete(e.code);return;}
  if(!ready.current||paused||e.repeat)return;
  playAudio();input.current.keys.set(e.code,m);input.current.pulse|=m;
 }
 function press(e:PointerEvent<HTMLButtonElement>,k:number){
  if(!ready.current||paused||e.button!==0)return;e.preventDefault();playAudio();e.currentTarget.setPointerCapture(e.pointerId);
  pointerTime.current=performance.now();input.current.pointers.set(e.pointerId,k);input.current.pulse|=k;
 }
 function release(e:PointerEvent<HTMLButtonElement>,cancel=false){
  pointerTime.current=performance.now();const p=input.current,k=p.pointers.get(e.pointerId);p.pointers.delete(e.pointerId);
  if(cancel&&k!==undefined&&![...p.keys.values(),...p.pointers.values()].includes(k))p.pulse&=~k;
 }
 const b=(k:number,name:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'}
  data-lantern-control={k} aria-label={name} disabled={loading||error||paused}
  onPointerDown={e=>press(e,k)} onPointerUp={e=>release(e)} onPointerCancel={e=>release(e,true)} onLostPointerCapture={e=>release(e,true)}
  onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&ready.current&&!paused&&performance.now()-pointerTime.current>375){playAudio();input.current.pulse|=k;}}}>{k>=A?name:null}</button>;
 function toggle(){const next=!loud;setLoud(next);try{localStorage.setItem(SOUND,next?'1':'0');}catch{}
  if(!next){audio.current?.close();audio.current=null;}else if(!paused&&(getSfxLevel?.()??1)>0){audio.current??=new LanternSound(scope);audio.current.start();}
 }
 const slots:LanternDeviceSlots={lcd:<canvas width={128} height={64} ref={lcd} aria-label={tr(T.screen)}/>,directions:[b(U,tr(T.up)),b(L,tr(T.left)),b(D,tr(T.down)),b(R,tr(T.right))],
  actions:[b(A,'A'),b(B,'B')],menu:!embedded&&view.scene==='map'&&!view.phase?b(MENU,tr(T.pause)):undefined,compact:embedded,native:true};
 return <section className="lantern-circuit arduboy-device" tabIndex={0} ref={root} lang={languageMode==='ENGLISH'?'en':'ja'} aria-label={tr(T.title)}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1><button type="button" onClick={toggle} aria-pressed={loud}>{tr(T.sound)}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{tr(prompt)}{retryHint}</figcaption></figure>
  <div className="lantern-sr" aria-live="polite">{tr(prompt)}{retryHint}</div>
  {error&&<button type="button" onClick={()=>setAttempt(x=>x+1)}>{tr(T.reload)}</button>}
  {!embedded&&<footer>Wenceslao Villanueva Jr · <a href={asset('COPYING.txt')} target="_blank" rel="noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noreferrer">{tr(T.src)}</a>{' · '}<a href={asset('BUILD.txt')} target="_blank" rel="noreferrer">{tr(T.build)}</a></footer>}
 </section>;
}
export default LanternCircuitCourier;
