import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {nativeDestination,usePocketNativeAudio,type PocketNativeAudio} from '../nativeAudio';
import {assetBase,label,names,objective,openFan,readFan,readField,readSave,writeSave,shortDeadline,fullDeadline,soundKey,type FanCore,type FanState,type Field,type Lang,type Palette} from './fanCore';
import {copy,paintFan,type Scene} from './fanDraw';
import './fanDoorConservatory.css';

export {objective as fanDoorObjective};
export type FanDoorSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean;};
export type FanDoorProps={embedded?:boolean;paused?:boolean;languageMode?:string;palette?:Palette;coreUrl?:string;untimedTrial?:boolean;hostTimedOut?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(points:number)=>void;onBack?:()=>void;renderDevice?:(props:FanDoorSlots)=>ReactNode;};
const keys:Record<string,number>={ArrowLeft:1,ArrowRight:2,ArrowUp:3,ArrowDown:4,a:1,d:2,w:3,s:4,z:5,x:6,Enter:5,' ':5,Escape:8};
const dirs=[['上','Up','うえ'],['左','Left','ひだり'],['下','Down','した'],['右','Right','みぎ']] as const;
const dirNum=[3,1,4,2] as const;
const buttonName=[
 ['A・扇戸を右に回す','A · Turn clockwise','A・おうぎどを みぎに まわす'],
 ['B・左に回す／苗を持つ・届ける','B · Turn left / Pick up or deliver','B・ひだりに まわす／なえを もつ・とどける'],
] as const;
const notes:Record<number,readonly number[]>={1:[230],2:[290,435,580],3:[640],4:[183,132],5:[605,756],6:[480,600,750,968],7:[223,175,131],8:[240,180,130]};
type Bus={ctx:AudioContext,gain:GainNode};
function audioBus(scope:PocketNativeAudio|null):Bus|null{
 const make=window.AudioContext||(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
 if(!make)return null;
 try{const ctx=new make(),gain=ctx.createGain();gain.gain.value=0;gain.connect(nativeDestination(scope,ctx));return{ctx,gain};}catch{return null;}
}
function sound(a:Bus,n:number,vol:number,owned:boolean){
 if(a.ctx.state!=='running'||vol<=0||!notes[n])return;
 const {ctx,gain}=a,now=ctx.currentTime;gain.gain.setValueAtTime(owned?1:Math.min(vol,1),now);
 for(const [i,f] of notes[n].entries()){
  const osc=ctx.createOscillator(),v=ctx.createGain(),t=now+.053*i;
  osc.type=n===2||n===3||n===5?'triangle':'square';osc.frequency.setValueAtTime(f,t);
  v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(n===1?.013:.043,t+.007);v.gain.exponentialRampToValueAtTime(.001,t+.07);
  osc.connect(v);v.connect(gain);osc.start(t);osc.stop(t+.08);
 }
}
export default function FanDoorConservatory({embedded=false,paused=false,languageMode='JAPANESE',palette='original',coreUrl,untimedTrial=false,hostTimedOut=false,
 getSfxLevel,onPlayable,onTrialEnd,onScore,onBack,renderDevice}:FanDoorProps){
 const scope=usePocketNativeAudio(),short=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),bus=useRef<Bus|null>(null),ready=useRef(false);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queue:[] as number[],lastPointer:-1000});
 const [muted,setMute]=useState(()=>{try{return localStorage.getItem(soundKey)==='0';}catch{return false;}});
 const [load,setLoad]=useState<'wait'|'ok'|'failed'>('wait'),[reload,retry]=useState(0);
 type View={scene:Scene;stage:number;board?:FanState;pause:boolean;};
 const [view,setView]=useState<View>({scene:short?'field':'title',stage:0,pause:false});
 const latest=useRef({paused,languageMode,palette,untimedTrial,hostTimedOut,muted,getSfxLevel,onPlayable,onTrialEnd,onScore});
 latest.current={paused,languageMode,palette,untimedTrial,hostTimedOut,muted,getSfxLevel,onPlayable,onTrialEnd,onScore};
 function clear(){const i=input.current;i.keys.clear();i.touch.clear();i.queue.length=0;}
 function enqueue(n:number){
  const o=latest.current;if(!ready.current||o.paused||o.hostTimedOut)return;
  if(!o.muted&&(o.getSfxLevel?.()??1)>0){
   bus.current??=audioBus(scope);
   if(bus.current?.ctx.state==='suspended')void bus.current.ctx.resume().catch(()=>{});
  }
  if(input.current.queue.length<18)input.current.queue.push(n);
 }
 useEffect(()=>()=>{const b=bus.current;bus.current=null;if(b)void b.ctx.close().catch(()=>{});},[scope]);
 useEffect(()=>{
  const controller=new AbortController();ready.current=false;setLoad('wait');clear();
  let e:FanCore|undefined,f:Field|undefined,scene:Scene=short?'field':'title',stage=0,record=readSave(),inPause=false;
  let frame=0,last=0,lag=0,nextRepeat=0,previous=0,padMask=0,padRearm=true,wasBlocked=false,elapsed=0,latch=false;
  let recent=0,recentSquare=-1,until=0,oldDisplay='',oldView='';
  const mute=()=>{if(bus.current)bus.current.gain.gain.value=0;};
  const blur=()=>{clear();last=0;lag=0;padMask=0;padRearm=true;previous=0;nextRepeat=0;mute();};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  const begin=()=>{
   if(!e)return;
   e.fd_begin(stage,short?(latest.current.untimedTrial?0:shortDeadline):fullDeadline);f=readField(e);
   scene='field';inPause=false;latch=false;lag=0;recent=0;recentSquare=-1;until=0;blur();
  };
  const act=(n:number)=>{
   if(!e||!f||latch)return;
   e.fd_step(n);const d=readFan(e),o=latest.current;
   if(d.event){recent=d.event;recentSquare=d.square;until=elapsed+(d.event===4?480:260);
    const b=bus.current;if(b&&!o.muted)sound(b,d.event,o.getSfxLevel?.()??1,!!scope);
   }
   if(!d.phase)return;
   latch=true;
   if(d.phase===1){
    const points=e.fd_score();
    if(!short){record={open:Math.max(record.open,Math.min(8,stage+1)),best:Math.max(record.best,points),last:Math.min(8,stage+1)};
     writeSave(record);}
    o.onScore?.(points);
   }
   if(short)o.onTrialEnd?.(d.phase===1);
  };
  const action=(n:number)=>{
   if(scene==='title'){if(n===5){stage=record.last;scene='route';}return;}
   if(scene==='route'){
    if(n===1||n===3)stage=Math.max(1,stage-1);
    if(n===2||n===4)stage=Math.min(record.open,stage+1);
    if(n===6)scene='title';
    if(n===5)begin();
    return;
   }
   if(scene==='done'){if(n===5||n===6){stage=record.last;scene='route';}return;}
   if(!short&&n===8&&!latch){inPause=!inPause;blur();return;}
   if(inPause){if(n===6){inPause=false;blur();}return;}
   if(latch){
    if(short)return;
    if(n===5){if(e?.fd_get(0)===1&&stage===8){scene='done';f=undefined;}else{if(e?.fd_get(0)===1)stage++;begin();}}
    if(n===6){scene='route';f=undefined;stage=record.last;clear();}
    return;
   }
   if(n>0&&n<7)act(n);
  };
  const update=(t:number)=>{
   if(controller.signal.aborted)return;
   elapsed=t;const o=latest.current,block=o.paused||document.hidden,i=input.current;
   if(block!==wasBlocked){wasBlocked=block;blur();}
   if(o.muted||!(o.getSfxLevel?.()??1))mute();
   if(short&&!o.untimedTrial&&o.hostTimedOut&&scene==='field')act(7);
   const dt=last?Math.min(100,Math.max(0,t-last)):0;last=t;
   if(!block&&!o.hostTimedOut){
    const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);
    if(pad){
     const down=(k:number)=>!!pad.buttons[k]?.pressed;
     const downAll=[down(14)||(pad.axes[0]??0)<-.55,down(15)||(pad.axes[0]??0)>.55,down(12)||(pad.axes[1]??0)<-.55,down(13)||(pad.axes[1]??0)>.55,down(0),down(1),down(9)];
     const mask=downAll.reduce((a,b,k)=>a|(b?1<<k:0),0);
     if(!mask)padRearm=false;
     if(!padRearm){const edge=mask&~padMask;for(let k=0;k<7;k++)if(edge&(1<<k))i.queue.push(k===6?8:k+1);}
     padMask=mask;
    }else{padMask=0;padRearm=false;}
    const queued=i.queue.splice(0,8);for(const k of queued)action(k);
    const hold=[...i.touch.values(),...i.keys.values()].reverse().find(k=>k>0&&k<=4)??(!padRearm?[1,2,3,4].find((_,k)=>padMask&(1<<k)):undefined)??0;
    if(!hold||queued.some(k=>k>0&&k<=4)||hold!==previous)nextRepeat=t+205;
    else if(!inPause&&scene==='field'&&!latch&&t>=nextRepeat){action(hold);nextRepeat=t+140;}
    previous=hold;
    if(scene==='field'&&!latch&&!inPause){lag+=dt;while(lag>=100){lag-=100;act(0);}}
   }
   const b=e&&f&&scene==='field'?readFan(e):undefined;
   if(b&&t<until&&!b.event){b.event=recent;b.square=recentSquare;}
   const fingerprint=JSON.stringify([scene,stage,inPause,o.languageMode,o.palette,record,b?{...b,time:Math.ceil(b.time/10)}:undefined]);
   if(canvas.current&&fingerprint!==oldDisplay){
    const ctx=canvas.current.getContext('2d');
    if(ctx){paintFan(ctx,scene,b,f,stage,record,o.languageMode,o.palette,inPause,short);oldDisplay=fingerprint;}
   }
   const vf=JSON.stringify([scene,stage,inPause,b?{...b,time:Math.ceil(b.time/10)}:undefined]);
   if(vf!==oldView){oldView=vf;setView({scene,stage,board:b,pause:inPause});}
   frame=requestAnimationFrame(update);
  };
  void openFan(controller.signal,coreUrl).then(engine=>{
   if(controller.signal.aborted)return;e=engine;if(short)begin();
   ready.current=true;setLoad('ok');latest.current.onPlayable?.();frame=requestAnimationFrame(update);focusPocketCabinet(root.current);
  }).catch(()=>{if(!controller.signal.aborted)setLoad('failed');});
  return()=>{controller.abort();ready.current=false;cancelAnimationFrame(frame);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);blur();};
 },[coreUrl,reload,short,scope]);
 const L=(pair:Lang)=>label(pair,languageMode);
 function kd(e:KeyboardEvent<HTMLElement>){
  const k=e.key.length===1?e.key.toLowerCase():e.key,n=keys[k];
  if(!n||e.metaKey||e.altKey||e.ctrlKey||(e.target instanceof HTMLButtonElement&&(k==='Enter'||k===' ')))return;
  e.preventDefault();if(!e.repeat){input.current.keys.set(k,n);enqueue(n);}
 }
 function ku(e:KeyboardEvent<HTMLElement>){input.current.keys.delete(e.key.length===1?e.key.toLowerCase():e.key);}
 function down(e:ReactPointerEvent<HTMLButtonElement>,n:number){
  if(e.button!==0||!ready.current||latest.current.paused||latest.current.hostTimedOut)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);input.current.touch.set(e.pointerId,n);input.current.lastPointer=performance.now();enqueue(n);
 }
 function up(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){
  const i=input.current,n=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);i.lastPointer=performance.now();
  if(cancel&&n!==undefined){const j=i.queue.lastIndexOf(n);if(j>=0)i.queue.splice(j,1);}
 }
 function button(n:number,name:string,caption='',className='arduboy-control'){
  return <button type="button" className={className} aria-label={name} disabled={load!=='ok'||!!paused||!!hostTimedOut}
   data-fan-control={['wait','left','right','up','down','a','b','expire','menu'][n]} onPointerDown={e=>down(e,n)}
   onPointerUp={e=>up(e)} onPointerCancel={e=>up(e,true)} onLostPointerCapture={e=>up(e,true)}
   onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&performance.now()-input.current.lastPointer>360)enqueue(n);}}>{caption}</button>;
 }
 const d=view.board;
 const status=d?(d.phase===1?L(copy.clear):d.phase===2?L(copy.lost):d.phase===3?L(copy.timeout):
  L(names[d.stage])+' · '+L(copy.count)+' '+((d.planted&1?1:0)+(d.planted&2?1:0))+'/2 · '+L(copy.locks)+' '+(3-d.strain)+'/3'+(short&&untimedTrial?' · '+L(copy.infinity):'')):L(copy.title);
 const slots:FanDoorSlots={
  lcd:<div className="fan-door-lcd" data-fan-lcd aria-label={L(copy.title)}><canvas width={384} height={192} aria-hidden="true" ref={canvas}/>
   <span className="fan-door-sr" role="status">{status}</span>
   {load==='wait'&&<span className="fan-door-message">{L(copy.loading)}</span>}
   {load==='failed'&&<div className="fan-door-message">{L(copy.failed)}<button type="button" onClick={()=>retry(x=>x+1)}>{L(copy.reload)}</button></div>}
  </div>,
  directions:dirNum.map((n,i)=>button(n,L(dirs[i]))) as unknown as FanDoorSlots['directions'],
  actions:<>{button(5,L(buttonName[0]),'A')}{button(6,L(buttonName[1]),'B')}</>,menu:embedded?undefined:button(8,'MENU','MENU','arduboy-case-reset'),native:true,compact:embedded,
 };
 return <section tabIndex={0} ref={root} className={'fan-door-conservatory arduboy-device '+(embedded?'fan-door-embedded':'')}
  onKeyDown={kd} onKeyUp={ku} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}
  data-fan-ready={load==='ok'?'yes':'no'} data-fan-scene={view.scene} data-fan-stage={view.stage} data-fan-pos={d?.pos} data-fan-phase={d?.phase}
  data-fan-hold={d?.held} data-fan-planted={d?.planted} data-fan-strain={d?.strain} data-fan-left={d?.left} data-fan-active={d?.active}
  data-fan-clock={d?Math.ceil(d.time/10):undefined} data-fan-angle0={d?.gates[0].angle} data-fan-angle1={d?.gates[1].angle}
  data-fan-event={d?.event} data-fan-square={d?.square} data-fan-palette={palette}>
  {!embedded&&onBack&&!renderDevice&&<header><button type="button" onClick={onBack}>{L(copy.back)}</button></header>}
  {renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots} controlsLabel={L(copy.controls)} state={view.pause?'paused':view.scene}/>}
  <footer><p className="fan-door-help">{L(copy.help)}</p>
   {!embedded&&<><button type="button" aria-pressed={!muted} onClick={()=>setMute(v=>{const value=!v;try{localStorage.setItem(soundKey,value?'0':'1');}catch{}return value;})}>{L(copy.sound)}</button>
    <a href={assetBase+'SOURCE.txt'}>{L(copy.source)}</a><a href={assetBase+'BUILD.txt'}>{L(copy.build)}</a></>}
  </footer>
 </section>;
}
export {FanDoorConservatory};
