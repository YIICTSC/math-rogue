import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {nativeDestination,usePocketNativeAudio,type PocketNativeAudio} from '../nativeAudio';
import {routes,type LangCopy} from './climateData';
import {climateAssets,moveClimate,openClimate,prepareRoute,readClimate,restoreClimate,saveClimate,SOUND,type ClimateWasm,type Command,type Palette} from './climateModel';
import {climateObjective,drawClimate,labels,msg} from './climateDraw';
import './climateTrayLab.css';

export {climateObjective};
type Slots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
export type ClimateTrayProps={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;
 onBack?:()=>void;onScore?:(score:number)=>void;renderDevice?:(slots:Slots)=>ReactNode};
const keys:Record<string,number>={ArrowLeft:1,ArrowRight:2,ArrowUp:3,ArrowDown:4,a:1,d:2,w:3,s:4,z:5,x:6,' ':5,Enter:5,Escape:8};
const directions=[['上','Up','うえ'],['左','Left','ひだり'],['下','Down','した'],['右','Right','みぎ']] as const;
const moves=[3,1,4,2] as const;
const name={
 awaiting:['温湿トレーを読み込み中','Loading Climate Tray Lab','トレーを よみこみちゅう'],
 failed:['実習を読み込めませんでした','Could not load the lab','じっしゅうを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],
 a:['A・シートを付け替える','A · Assign the covers','A・シートを つけかえる'],
 b:['B・標本を届ける','B · Deliver the specimens','B・ひょうほんを とどける'],
 guidance:['十字で移動。交換台でAを押すと温冷・防水シートの割当を切り替え、温室でBを押して届けます。','Move with the D-pad. A at a bench cycles the thermal and dry cover assignments. B at the greenhouse delivers the specimens.','じゅうじで いどう。こうかんだいで Aを おして、シートを つけかえよう。おんしつでは Bで とどけよう。'],
 shortHelp:['十字：移動・A：シート・B：納品','D-pad: move · A: covers · B: deliver','じゅうじ：いどう・A：シート・B：とどける'],
 back:['戻る','Back','もどる'],sound:['ゲーム音','Game sound','ゲームのおと'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
 cover:['保護シートの割当','Cover assignment','シートの わりあて'],
 infinity:['時間制限なし','Untimed','じかんせいげん なし'],
} as const satisfies Record<string,LangCopy>;
type Page='title'|'level'|'board'|'complete';
type View={page:Page;stage:number;board?:ReturnType<typeof readClimate>;pause:boolean};
type Holder={audio:AudioContext;volume:GainNode};
function openAudio(scope:PocketNativeAudio|null):Holder|null {
 const ctor=window.AudioContext||(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
 if(!ctor)return null;
 try{const audio=new ctor(),volume=audio.createGain();volume.gain.value=0;
  volume.connect(nativeDestination(scope,audio));return {audio,volume};
 }catch{return null;}
}
const tones:Record<number,readonly number[]>={1:[422],2:[740,988],3:[190],4:[660,884],5:[290,214],6:[523,659,784,1047],7:[312,262,208],8:[260,260,185]};
function playTone(a:Holder,n:number,level:number,owned:boolean){
 if(a.audio.state!=='running'||!(level>0)||!(n in tones))return;
 const {audio,volume}=a,t=audio.currentTime;
 volume.gain.setValueAtTime(owned?1:Math.min(1,level),t);
 tones[n].forEach((freq,i)=>{
  const osc=audio.createOscillator(),chip=audio.createGain(),start=t+i*.055;
  osc.type=n===4||n===6?'triangle':'square';
  osc.frequency.setValueAtTime(freq,start);
  chip.gain.setValueAtTime(.002,start);chip.gain.linearRampToValueAtTime(n===1?.014:.041,start+.008);
  chip.gain.exponentialRampToValueAtTime(.001,start+.075);
  osc.connect(chip);chip.connect(volume);osc.start(start);osc.stop(start+.08);
 });
}
export function ClimateTrayLab({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,
 getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:ClimateTrayProps){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement|null>(null),canvas=useRef<HTMLCanvasElement|null>(null),holder=useRef<Holder|null>(null),ready=useRef(false);
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[retry,setRetry]=useState(0),[muted,setMuted]=useState(()=>{try{return localStorage.getItem(SOUND)==='0';}catch{return false;}});
 const [view,setView]=useState<View>({page:short?'board':'title',stage:0,pause:false});
 const config=useRef({palette,languageMode,paused,hostOwnsDeadline,hostTimedOut,muted,getSfxLevel,onPlayable,onTrialEnd,onScore});config.current={palette,languageMode,paused,hostOwnsDeadline,hostTimedOut,muted,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const input=useRef({touch:new Map<number,number>(),keys:new Map<string,number>(),previous:0,lastTouch:-1000,edge:[] as number[]});
 function clearKeys(){const i=input.current;i.touch.clear();i.keys.clear();i.edge=[];i.previous=0;}
 function unlockAudio(){
  const o=config.current;
  if(o.paused||o.muted||o.hostTimedOut||!(o.getSfxLevel?.()??1))return;
  holder.current??=openAudio(scope);
  if(holder.current?.audio.state==='suspended')void holder.current.audio.resume().catch(()=>{});
 }
 useEffect(()=>()=>{const a=holder.current;holder.current=null;if(a)void a.audio.close().catch(()=>{});},[scope]);
 useEffect(()=>{
  const cancel=new AbortController();
  ready.current=false;clearKeys();setLoad('wait');
  let e:ClimateWasm|undefined,s=0n,cells='',frame=0,last=0,debt=0,nextAt=0,shown='',painted='',active=false,terminal=false;
  let page:Page=short?'board':'title',stage=0,knowledge=restoreClimate(),menuPause=false,lastBlocked=false,padMask=0,padBlocked=true;
  let recent=0,recentUntil=0;let reported=false,atNow=0;
  function muteBus(){const a=holder.current;if(a)a.volume.gain.value=0;}
  function blur(){clearKeys();padMask=0;padBlocked=true;debt=0;last=0;muteBus();}
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  const getRoute=()=>routes[short?0:stage+1];
  function start(){
   if(!e)return;
   const prepared=prepareRoute(e,getRoute(),short?(config.current.hostOwnsDeadline?0:45):60);
   s=prepared.state;cells=prepared.cells;page='board';active=true;terminal=false;reported=false;menuPause=false;
   nextAt=0;recent=0;recentUntil=0;debt=0;clearKeys();padMask=0;padBlocked=true;
  }
  function boardStep(action:Command){
   if(!e||!active||terminal)return;
   s=moveClimate(e,cells,s,action);const d=readClimate(s),ev=d.event,o=config.current,a=holder.current;
   if(ev){recent=ev;recentUntil=atNow+290;if(a&&!o.muted)playTone(a,ev,o.getSfxLevel?.()??1,!!scope);}
   if(!d.phase)return;
   terminal=true;if(reported)return;reported=true;
   if(d.phase===1){
    const score=e.climate_score(s,short?0:stage);
    if(!short){
     knowledge={open:Math.max(knowledge.open,Math.min(8,stage+2)),best:Math.max(knowledge.best,score),stage:Math.min(7,stage+1)};
     saveClimate(knowledge.open,knowledge.best,knowledge.stage);
    }
    o.onScore?.(score);
   }
   if(short)o.onTrialEnd?.(d.phase===1);
  }
  function inputAction(k:number){
   if(page==='title'){if(k===5){page='level';stage=knowledge.stage;}return;}
   if(page==='level'){
    if(k===1||k===3)stage=Math.max(0,stage-1);
    else if(k===2||k===4)stage=Math.min(knowledge.open-1,stage+1);
    else if(k===5)start();else if(k===6)page='title';return;
   }
   if(page==='complete'){if(k===5||k===6){page='level';stage=knowledge.stage;}return;}
   if(short&&terminal)return;
   if(!short&&!terminal&&k===8){menuPause=!menuPause;blur();return;}
   if(menuPause){if(k===6){menuPause=false;blur();}return;}
   if(terminal){
    if(k===6){page='level';active=false;terminal=false;clearKeys();}
    else if(k===5){
     if(readClimate(s).phase===1&&stage===7){page='complete';active=false;}
     else {if(readClimate(s).phase===1)stage++;start();}
    }return;
   }
   if(k>0&&k<7)boardStep(k as Command);
  }
  function tick(now:number){
   if(cancel.signal.aborted)return;
   atNow=now;
   const o=config.current,i=input.current;
   const blocked=o.paused||document.hidden;
   if(blocked!==lastBlocked){lastBlocked=blocked;blur();}
   if(o.muted||!(o.getSfxLevel?.()??1))muteBus();
   if(short&&o.hostTimedOut)boardStep(7);
   const dt=last?Math.min(100,Math.max(0,now-last)):0;last=now;
   if(!blocked){
    const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);
    if(pad){
     const down=(j:number)=>pad.buttons[j]?.pressed;
     const hold=[down(14)||(pad.axes[0]??0)<-.6,down(15)||(pad.axes[0]??0)>.6,
       down(12)||(pad.axes[1]??0)<-.6,down(13)||(pad.axes[1]??0)>.6,down(0),down(1),down(9)];
     const mask=hold.reduce((x,b,j)=>x|(b?1<<j:0),0);
     if(!mask)padBlocked=false;
     if(!padBlocked){
      const fresh=mask&~padMask;
      for(let j=0;j<7;j++)if(fresh&(1<<j))i.edge.push(j===6?8:j+1);
     }
     padMask=mask;
    }else {padMask=0;padBlocked=false;}
    const first=i.edge.splice(0,8);
    for(const k of first)inputAction(k);
    const held=[...i.touch.values(),...i.keys.values()].reverse().find(k=>k>=1&&k<=4)
      ??(!padBlocked&&padMask&15?[1,2,3,4].find((_,j)=>padMask&(1<<j)):0)??0;
    if(!held||first.some(k=>k>=1&&k<=4)||held!==i.previous)nextAt=now+200;
    else if(page==='board'&&active&&!terminal&&!menuPause&&now>=nextAt){inputAction(held);nextAt=now+138;}
    i.previous=held;
    if(page==='board'&&active&&!menuPause&&!terminal){debt+=dt;while(debt>=100){debt-=100;boardStep(0);}}
   }
   const board=active?readClimate(s):undefined;if(board&&recentUntil>now&&!board.event)board.event=recent;
   const surface=page+'|'+stage+'|'+s+'|'+(board?.event??0)+'|'+menuPause+'|'+o.palette+'|'+o.languageMode;
   if(surface!==painted&&canvas.current){
    const ctx=canvas.current.getContext('2d');if(ctx){
     drawClimate(ctx,page,board,getRoute(),o.languageMode,o.palette,stage,knowledge.open,knowledge.best,menuPause,short);painted=surface;
    }
   }
   const ui=page+'|'+stage+'|'+menuPause+'|'+(board?.pos??-1)+'|'+(board?.phase??-1)+'|'+(board?.heatOn??-1)+'|'+(board?.dryOn??-1)+'|'+(board?.seed??-1)+'|'+(board?.moss??-1)+'|'+(board?.heat??-1)+'|'+(board?.dry??-1)+'|'+Math.ceil((board?.ticks??0)/10);
   if(ui!==shown){shown=ui;setView({page,stage,pause:menuPause,board});}
   frame=requestAnimationFrame(tick);
  }
  void openClimate(cancel.signal,coreUrl).then(engine=>{
   if(cancel.signal.aborted)return;e=engine;
   if(short)start();ready.current=true;setLoad('ok');config.current.onPlayable?.();
   frame=requestAnimationFrame(tick);focusPocketCabinet(root.current);
  }).catch(()=>{if(!cancel.signal.aborted)setLoad('error');});
  return()=>{cancel.abort();ready.current=false;cancelAnimationFrame(frame);window.removeEventListener('blur',blur);
   document.removeEventListener('visibilitychange',blur);blur();};
 },[coreUrl,retry,short,scope]);
 const L=(c:LangCopy)=>msg(c,languageMode);
 const emit=(n:number)=>{if(!ready.current||config.current.paused||config.current.hostTimedOut)return;
  unlockAudio();if(input.current.edge.length<18)input.current.edge.push(n);};
 function keyDown(e:KeyboardEvent<HTMLElement>){
  const key=e.key.toLowerCase().length===1?e.key.toLowerCase():e.key,n=keys[key];
  if(!n||e.altKey||e.metaKey||e.ctrlKey||(e.target instanceof HTMLButtonElement&&(e.key==='Enter'||e.key===' ')))return;
  e.preventDefault();if(e.repeat)return;input.current.keys.set(key,n);emit(n);
 }
 function keyUp(e:KeyboardEvent<HTMLElement>){const key=e.key.length===1?e.key.toLowerCase():e.key;input.current.keys.delete(key);}
 function onDown(e:ReactPointerEvent<HTMLButtonElement>,n:number){
  if(e.button!==0||!ready.current||config.current.paused||config.current.hostTimedOut)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const i=input.current;i.touch.set(e.pointerId,n);i.lastTouch=performance.now();emit(n);
 }
 function onRelease(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){const i=input.current,n=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);i.lastTouch=performance.now();if(cancel&&n!==undefined){const idx=i.edge.lastIndexOf(n);if(idx>=0)i.edge.splice(idx,1);}}
 function pad(n:number,text:string,aria:string,css?:string){
  return <button type="button" className={css} aria-label={aria} data-climate-control={['wait','left','right','up','down','a','b','expire','menu'][n]}
   onPointerDown={e=>onDown(e,n)} disabled={load!=='ok'||paused||hostTimedOut} onPointerUp={e=>onRelease(e)} onPointerCancel={e=>onRelease(e,true)} onLostPointerCapture={e=>onRelease(e,true)}
   onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&performance.now()-input.current.lastTouch>360)emit(n);}}>{text}</button>;
 }
 const d=view.board,currentMap=routes[short?0:view.stage+1];
 const sr=d&&view.page==='board'?(d.phase===1?L(labels.clear):d.phase===2?L(labels.lost):d.phase===3?L(labels.timeout):
  L(currentMap.name)+' · '+L(labels.seed)+' '+d.seed+'/3 · '+L(labels.moss)+' '+d.moss+'/3 · '+L(name.cover)+': '+L(labels.heat)+' '+L(d.heatOn?labels.moss:labels.seed)+' / '+L(labels.dry)+' '+L(d.dryOn?labels.moss:labels.seed)+(short&&hostOwnsDeadline?' · '+L(name.infinity):'')):L(labels.title);
 const lcd=<div className="climate-lcd" aria-label={L(labels.title)} data-climate-lcd>
   <canvas width={384} height={192} ref={canvas} aria-hidden="true"/>
   <span className="climate-sr" role="status">{sr}</span>
   {load==='wait'&&<span className="climate-lcd-status">{L(name.awaiting)}</span>}
   {load==='error'&&<div className="climate-lcd-status">{L(name.failed)}<button type="button" onClick={()=>setRetry(x=>x+1)}>{L(name.retry)}</button></div>}
 </div>;
 const cabinet:Slots={lcd,directions:moves.map((n,i)=>pad(n,'',L(directions[i]),'arduboy-control')) as unknown as Slots['directions'],
  actions:<>{pad(5,'A',L(name.a),'arduboy-control')}{pad(6,'B',L(name.b),'arduboy-control')}</>,menu:short?undefined:pad(8,'MENU','MENU','arduboy-case-reset'),
  native:true,compact:embedded};
 return <section tabIndex={0} ref={root} className={'climate-tray arduboy-device '+(embedded?'climate-embedded':'')} onKeyDown={keyDown} onKeyUp={keyUp} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearKeys();}}
  data-climate-ready={load==='ok'?'yes':'no'} data-climate-page={view.page} data-climate-stage={view.stage+1} data-climate-tile={d?.pos}
  data-climate-health={d?d.seed+','+d.moss:undefined} data-climate-sheets={d?d.heat+','+d.dry:undefined} data-climate-phase={d?.phase}
  data-climate-assignment={d?d.heatOn+','+d.dryOn:undefined} data-climate-clock={d?Math.ceil(d.ticks/10):undefined} data-climate-palette={palette}>
  {!embedded&&onBack&&!renderDevice&&<header><button type="button" onClick={onBack}>{L(name.back)}</button><strong>{L(labels.title)}</strong></header>}
  {renderDevice?renderDevice(cabinet):<PocketDeviceFrame {...cabinet} controlsLabel={L(name.controls)} state={view.pause?'paused':view.page}/>}
  {embedded&&<p className="climate-controls-help">{L(name.shortHelp)}</p>}
  {!embedded&&<footer><p className="climate-controls-help">{L(name.guidance)}</p><button type="button" aria-pressed={!muted} onClick={()=>setMuted(v=>{const n=!v;try{localStorage.setItem(SOUND,n?'0':'1');}catch{}return n;})}>{L(name.sound)}</button> <a href={climateAssets+'SOURCE.txt'}>{L(name.source)}</a> <a href={climateAssets+'BUILD.txt'}>{L(name.build)}</a></footer>}
 </section>;
}

export default ClimateTrayLab;
