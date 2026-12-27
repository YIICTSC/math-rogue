import {useEffect,useRef,useState,type KeyboardEvent as KeyEvent,type PointerEvent as Touch,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openBridge,readBridge,type BridgeCore,type BridgeView} from './bridgeCore';
import {drawBridge,type Palette,type Scene} from './bridgeDraw';
import './drifting-footbridge-relay.css';

const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const KEYS=[L,R,U,D,A,B,MENU],SAVE='learning-rogue:drifting-footbridge-relay:v1',MAX=216000;
const assets=import.meta.env.BASE_URL+'arcade/drifting-footbridge-relay/';
const keymap:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const text={
 title:['流れ足場の渡り便','Drifting Footbridge Relay','ながれあしばの わたりびん'],
 cover:['流れる足場を乗り継ぎ、二つの印を届けよう。','Ride the drifting platforms and deliver both marks.','ながれる あしばを のりつぎ、ふたつの しるしを とどけよう。'],
 levels:['十字で水盤を選び、Aで開始・再開。Bで戻る。','D-pad selects a table. A starts or resumes; B returns.','じゅうじで すいばんを えらぶ。Aで はじめる・つづける、Bで もどる。'],
 guide:['十字で跳ぶ。流れてから逆向きの足場へ。印の足場でも流れAで記録。沈む前に離れる。Bで予約取消。','D-pad hops. Drift, then land on opposite flow. Drift on the marked float, A to record. Leave before it folds. B cancels queue.','じゅうじで とぶ。ながれてから ぎゃくむきの あしばへ。しるしの あしばで ながれA。しずむまえに はなれる。B よやく けし。'],
 pause:['一時停止。Aで再開、Bで水盤一覧。','Paused. A resumes; B saves and returns to tables.','おやすみ。Aで つづける、Bで すいばんを えらぶ。'],
 win:['観測便完了！ Aで次の水盤、Bで一覧。','Relay clear! A: next table; B: list.','わたり クリア！ Aで つぎの すいばん、Bで えらぶ。'],
 shortwin:['二つの印を安全マットまで届けた！','Both marks delivered to the safe mat!','ふたつの しるしを マットへ とどけた！'],
 missLoss:['足場のない場所に着地してしまった。','Landed without a supporting float.','あしばの ない ところに おりた。'],
 sinkLoss:['沈んだ足場が観測便を支えられなかった。','The folded float no longer supports the rover.','しずんだ あしばに のれなかった。'],
 frontLoss:['前線が観測便に追いついた。','The inspection front caught up.','すすむ せんに おいつかれた。'],
 padLoss:['安全マットの外に降りてしまった。','Landed outside the safe mat.','マットの そとに おりた。'],
 markLoss:['観測印を届けられなかった。','A required reading was missing.','しるしを とどけられなかった。'],
 time:['時間切れ','Time over','じかんぎれ'],
 complete:['8つの水盤をクリア！ Aで一覧へ。','All eight tables cleared! A: list.','やっつの すいばんを クリア！ Aで えらぶ。'],
 wait:['水盤を準備中…','Preparing the table…','すいばんを じゅんびちゅう…'],
 error:['水盤を読み込めなかった','Could not load the table','すいばんを よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 lcd:['流れ足場の液晶','Drifting Footbridge LCD','ながれあしばの がめん'],source:['出典','Source','しゅってん'],license:['原典ライセンス','Upstream license','げんてん ライセンス'],build:['ビルド','Build','ビルド'],
 readings:['観測印','Marks','しるし'],pad:['安全マット','Safe mat','マット'],riding:['足場に付着','Riding float','あしばに のる'],hopping:['跳躍中','Hopping','とんでいる'],queue:['予約入力','Queued hop','よやく'],folding:['沈下まで','Fold remaining','しずむまで']
} as const;
export type DriftDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialSeed?:number;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;renderDevice?:(s:DriftDeviceSlots)=>ReactNode};
type Run={stage:number;commands:[number,number][]};
type Save={open:number;best:number;scores:number[];ticks:number[];draft:Run|null};
const blank=():Save=>({open:1,best:0,scores:Array(8).fill(0),ticks:Array(8).fill(0),draft:null});
function readRecord():Save{
 try{
  const r=JSON.parse(localStorage.getItem(SAVE)??'null');
  if(!r||!Array.isArray(r.scores)||r.scores.length!==8||r.scores.some((n:unknown)=>!Number.isSafeInteger(n)||Number(n)<0||Number(n)>20000))return blank();
  const scores:number[]=[...r.scores];const ticks:number[]=Array.isArray(r.ticks)&&r.ticks.length===8&&r.ticks.every((n:unknown)=>Number.isInteger(n)&&Number(n)>=0&&Number(n)<=MAX)?[...r.ticks]:Array(8).fill(0);let open=1;
  while(open<8&&scores[open-1]>0)open++;
  if(scores.slice(open).some(Boolean)||ticks.some((n,i)=>n>0&&!scores[i]))return blank();
  const d=r.draft,cmd=d?.commands;let count=0;
  const valid=Number.isInteger(d?.stage)&&d.stage>=0&&d.stage<open&&Array.isArray(cmd)&&cmd.length<=MAX&&cmd.every((a:unknown)=>Array.isArray(a)&&a.length===2&&Number.isInteger(a[0])&&a[0]>=0&&a[0]<=63&&Number.isInteger(a[1])&&a[1]>0&&(count+=a[1])<=MAX);
  return {open,best:Math.max(0,...scores),scores,ticks,draft:valid&&count>0?{stage:d.stage,commands:cmd.map((x:[number,number])=>[x[0],x[1]])}:null};
 }catch{return blank()}
}
function padBits(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const b=(i:number)=>p.buttons[i]?.pressed,ax=p.axes[0]??0,ay=p.axes[1]??0;
 return ((b(14)||ax<-.55)?L:0)|((b(15)||ax>.55)?R:0)|((b(12)||ay<-.55)?U:0)|((b(13)||ay>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
type Hud={scene:Scene;phase:number;reason:number;pause:boolean;reader:string};
export function DriftingFootbridgeRelay({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,trialVariant,trialSeed,onPlayable,onTrialEnd,onScore,onBack,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,variant=(trialVariant??trialSeed??0)&7,locale=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pulse:0});
 const invoke=useRef<(bit:number)=>boolean>(()=>false),flush=useRef(()=>{}),exit=useRef(()=>{});
 const [loading,setLoading]=useState<'wait'|'ok'|'error'>('wait'),[retry,again]=useState(0),[hud,setHud]=useState<Hud>({scene:short?'field':'title',phase:0,reason:0,pause:false,reader:''});
 const now=useRef({paused,palette,locale,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore,onBack});
 now.current={paused,palette,locale,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore,onBack};
 const t=(k:keyof typeof text)=>text[k][locale];
 function wipe(){input.current.keys.clear();input.current.touch.clear();input.current.pulse=0;}
 useEffect(()=>{
  let core:BridgeCore|undefined,raf=0,last=0,acc=0,lastPad=0,padGate=true,internalPause=false,ended=false,qualified=false,frames=0,hudKey='',drawKey='';
  let saved=short?blank():readRecord(),selected=saved.draft?.stage??0,scene:Scene=short?'field':'title',commands:[number,number][]=[];
  const abort=new AbortController();
  const cut=()=>now.current.hostTimedOut&&!now.current.untimedTrial;
  const blocked=()=>now.current.paused||cut()||document.hidden;
  const write=()=>{try{localStorage.setItem(SAVE,JSON.stringify(saved))}catch{}};
  function remember(){
   if(short||!core||scene!=='field'||core.bridge_get(0))return;
   saved={...saved,draft:frames>0&&frames<=MAX?{stage:selected,commands:commands.map(a=>[...a]as[number,number])}:null};write();
  }
  flush.current=remember;exit.current=()=>{remember();now.current.onBack?.()};
  function update(v?:BridgeView){
   const i=now.current.locale,phase=v?.phase??0;
   const reader=v?text.readings[i]+' '+v.markcount+'/2 · '+(v.hop?text.hopping[i]:v.attach>=0?text.riding[i]:text.pad[i])+(v.buffer?' · '+text.queue[i]:'')+(v.armed&&!v.sunk?' · '+text.folding[i]+' '+Math.ceil(v.life/12):''):'';
   const reason=v?.reason??0,sig=[scene,phase,reason,internalPause,reader,i].join('|');if(sig!==hudKey){hudKey=sig;setHud({scene,phase,reason,pause:internalPause,reader});}
  }
  function begin(resume:boolean){
   if(!core)return;
   scene='field';qualified=ended=internalPause=false;frames=acc=0;commands=[];wipe();padGate=!!(padBits()&63);
   core.bridge_begin(+short,selected,short?variant:selected);
   if(!short&&resume&&saved.draft?.stage===selected){
    for(const [mask,n] of saved.draft.commands){
     let used=0;for(;used<n&&!core.bridge_get(0);used++){core.bridge_tick(mask,0);frames++}
     if(used)commands.push([mask,used]);if(core.bridge_get(0))break;
    }
    if(core.bridge_get(0)){core.bridge_begin(0,selected,selected);commands=[];frames=0;}
   }
   if(!short)remember();drawKey='';update(readBridge(core));
  }
  function finish(v:BridgeView){
   if(!v.phase||ended)return;ended=true;wipe();if(v.phase===3)return;
   if(short){if(v.phase===1){if(!qualified){qualified=true;now.current.onPlayable?.()}now.current.onScore?.(v.score)}now.current.onTrialEnd?.(v.phase===1);return;}
   if(v.phase===1){
    const scores=[...saved.scores],ticks=[...saved.ticks];scores[selected]=Math.max(scores[selected],v.score);ticks[selected]=Math.min(ticks[selected]||v.activeticks,v.activeticks);saved={open:Math.max(saved.open,Math.min(8,selected+2)),best:Math.max(...scores),scores,ticks,draft:null};now.current.onScore?.(v.score);
   }else saved={...saved,draft:null};
   write();commands=[];frames=0;
  }
  function route(bit:number){
   if(!core||blocked())return false;
   if(scene==='title'){if(bit===A){scene='levels';drawKey='';update()}else if(bit===B||bit===MENU)now.current.onBack?.();return false;}
   if(scene==='levels'){
    if(bit===L||bit===U)selected=(selected+(bit===U?4:7))%8;
    else if(bit===R||bit===D)selected=(selected+(bit===D?4:1))%8;
    else if(bit===A&&selected<saved.open){begin(true);return false;}
    else if(bit===B||bit===MENU)scene='title';drawKey='';update();return false;
   }
   if(scene==='complete'){if(bit===A||bit===B||bit===MENU){scene='levels';selected=7;drawKey='';update()}return false;}
   const ph=core.bridge_get(0);
   if(ph){
    if(short)return false;
    if(bit===A){if(ph===1&&selected===7){scene='complete';drawKey='';update();return false;}if(ph===1)selected++;begin(false)}
    else if(bit===B||bit===MENU){scene='levels';drawKey='';update();wipe();}
    return false;
   }
   if(internalPause){
    if(bit===A||bit===MENU){internalPause=false;wipe();padGate=true;drawKey='';update(readBridge(core))}
    else if(bit===B&&!short){remember();internalPause=false;scene='levels';drawKey='';update();wipe();}
    return false;
   }
   if(bit===MENU&&!short){remember();internalPause=true;wipe();drawKey='';update(readBridge(core));return false;}
   return bit===L||bit===R||bit===U||bit===D||bit===A||bit===B;
  }
  invoke.current=route;
  function tick(mask:number){
   if(!core)return false;core.bridge_tick(mask,0);frames++;
   if(!short&&frames<=MAX){const last=commands.at(-1);if(last&&last[0]===mask)last[1]++;else commands.push([mask,1]);}
   if(short&&!qualified&&core.bridge_get(21)>0){qualified=true;now.current.onPlayable?.();}
   const o=now.current;if(short&&!o.hostOwnsDeadline&&!o.untimedTrial&&!core.bridge_get(0)&&core.bridge_get(1)>=1800)core.bridge_tick(0,2);
   if(core.bridge_get(0)){finish(readBridge(core));return false;}
   if(!short&&frames%120===0)remember();return true;
  }
  function loop(timestamp:number){
   raf=requestAnimationFrame(loop);if(!core)return;
   const dt=last?Math.min(100,Math.max(0,timestamp-last)):0;last=timestamp;
   const o=now.current,raw=padBits(),delta=raw&~lastPad;lastPad=raw;
   if((raw&63)===0)padGate=false;
   if(!blocked())for(const bit of KEYS)if((delta&bit)&&(scene!=='field'||bit===MENU||core.bridge_get(0)||internalPause))route(bit);
   if(short&&scene==='field'&&cut()&&!core.bridge_get(0)){core.bridge_tick(0,1);ended=true;wipe();}
   if(scene==='field'&&!blocked()&&!internalPause&&!core.bridge_get(0)){
    acc+=dt;
    while(acc>=1000/60){
     acc-=1000/60;let mask=(padGate?0:raw)|input.current.pulse;for(const k of input.current.keys.values())mask|=k;for(const k of input.current.touch.values())mask|=k;input.current.pulse=0;
     if(!tick(mask&63))break;
    }
   }else{acc=0;if(blocked()||internalPause){wipe();padGate=true;}}
   const v=scene==='field'?readBridge(core):undefined;update(v);
   const sig=[scene,selected,saved.open,saved.best,saved.scores.join(','),saved.ticks.join(','),saved.draft?.stage,o.palette,o.locale,internalPause,cut(),v?.age,v?.phase].join('|');
   if(sig!==drawKey){
    drawKey=sig;const ctx=lcd.current?.getContext('2d');if(ctx)drawBridge(ctx,scene,v,selected,saved.open,saved.scores,saved.best,saved.ticks,saved.draft?.stage??-1,o.locale as 0|1|2,o.palette,internalPause,cut());
   }
   if(root.current){
    const e=root.current;
    Object.assign(e.dataset,{driftScene:scene,driftSelected:String(selected),driftStage:String(short?8:selected),driftOpen:String(saved.open),driftBest:String(saved.best),driftScores:saved.scores.join(','),driftTicks:saved.ticks.join(','),driftBestTicks:String(Math.min(...saved.ticks.filter(x=>x>0),MAX)===MAX?0:Math.min(...saved.ticks.filter(x=>x>0))),driftResume:String(saved.draft?.stage??-1),driftPause:String(+internalPause),driftQualified:String(+qualified),driftCut:String(+cut()),driftUntimed:String(+o.untimedTrial),driftLeft:short&&!o.hostOwnsDeadline&&!o.untimedTrial?String(Math.max(0,1800-(v?.age??0))):'-1',driftLanguage:['ja','en','kana'][o.locale],driftPalette:o.palette});
    if(v)for(const [key,val] of Object.entries(v))e.setAttribute('data-drift-'+key,String(val));
   }
  }
  setLoading('wait');update();void openBridge(coreUrl??assets+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;core=c;if(short)begin(false);setLoading('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop);
  }).catch(()=>{if(!abort.signal.aborted)setLoading('error')});
  const blur=()=>{wipe();remember();};
  window.addEventListener('blur',blur);window.addEventListener('pagehide',blur);document.addEventListener('visibilitychange',blur);
  return()=>{remember();abort.abort();cancelAnimationFrame(raf);invoke.current=()=>false;flush.current=()=>{};exit.current=()=>{};wipe();window.removeEventListener('blur',blur);window.removeEventListener('pagehide',blur);document.removeEventListener('visibilitychange',blur);};
 },[short,variant,coreUrl,retry]);
 function keyboard(e:KeyEvent<HTMLElement>,down:boolean){
  const bit=keymap[e.key]??keymap[e.key.toLowerCase()];if(!bit||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||embedded&&bit===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement&&!e.target.hasAttribute('data-drift-control')))return;
  e.preventDefault();const i=input.current;
  if(!down){i.keys.delete(e.code);flush.current();return;}
  if(e.repeat||i.keys.has(e.code))return;
  if(invoke.current(bit)){i.keys.set(e.code,bit);i.pulse|=bit;}
 }
 function down(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
  if(invoke.current(bit)){input.current.touch.set(e.pointerId,bit);input.current.pulse|=bit;}}
 function up(e:Touch<HTMLButtonElement>,cancel=false){const i=input.current,k=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);if(cancel&&k!==undefined&&![...i.touch.values(),...i.keys.values()].includes(k))i.pulse&=~k;flush.current();}
 const cut=short&&hostTimedOut&&!untimedTrial,btn=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} data-drift-control={bit} className={bit===MENU?'arduboy-case-reset':'arduboy-control'} disabled={loading!=='ok'||paused||cut} onPointerDown={e=>down(e,bit)} onPointerUp={e=>up(e)} onLostPointerCapture={e=>up(e,true)} onPointerCancel={e=>up(e,true)} onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&invoke.current(bit))input.current.pulse|=bit;}}>{bit>=A?label:null}</button>;
 const slot:DriftDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-drift-lang={locale}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&hud.scene==='field'&&!hud.phase?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 const caption=loading==='wait'?'wait':loading==='error'?'error':hud.scene==='title'?'cover':hud.scene==='levels'?'levels':hud.scene==='complete'?'complete':cut||hud.phase===3?'time':hud.pause?'pause':hud.phase===1?short?'shortwin':'win':hud.phase===2?hud.reason===1?'missLoss':hud.reason===2?'sinkLoss':hud.reason===3?'frontLoss':hud.reason===4?'padLoss':'markLoss':'guide';
 return <section className="drifting-footbridge-relay arduboy-device" tabIndex={0} ref={root} aria-label={t('title')} lang={locale===1?'en':'ja'} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){wipe();flush.current();}}}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={()=>exit.current()}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
 <figure>{renderDevice?renderDevice(slot):<PocketDeviceFrame {...slot}/>}<figcaption>{t(caption)}</figcaption></figure>
 <span className="drift-reader" aria-live="polite">{hud.reader}</span>
 {loading==='error'&&<button type="button" onClick={()=>again(n=>n+1)}>{t('reload')}</button>}
 {!embedded&&<footer>Why Did the Chicken Cross the Road (rules reference) · TEAM a.r.g. / JO3RI · <a href={assets+'SOURCE.txt'}>{t('source')}</a> · <a href={assets+'COPYING.txt'}>MIT ({t('license')})</a> · <a href={assets+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default DriftingFootbridgeRelay;
