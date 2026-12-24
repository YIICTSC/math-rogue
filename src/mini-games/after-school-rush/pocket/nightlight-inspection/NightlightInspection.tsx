import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openNightlight,readNightlight,type NightlightCore,type NightlightPalette,type NightlightScene,type NightlightState} from './nightlightCore';
import {drawNightlight} from './nightlightDraw';
import './nightlight-inspection.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const SAVE='learning-rogue:nightlight-inspection:v1';
const base=import.meta.env.BASE_URL+'arcade/nightlight-inspection/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['夜間照明点検','Nightlight Inspection','やかん しょうめい てんけん'],
 cover:['すべての照明を消そう。','Switch off every light.','すべての あかりを けそう。'],
 choose:['十字で点検レベルを選び、Aで開始。','Choose an inspection level, then A.','じゅうじで レベルを えらび、Aで はじめる。'],
 guide:['十字で移動、Aで選んだマスと上下左右の照明を反転。Bで反転する位置を確認。手数内に全消灯。','D-pad: move. A: flip the center and its four neighbors. B: preview. Turn every light off within your moves.','じゅうじで いどう。Aで まんなかと うえしたひだりみぎを かえる。Bで はんてんする ばしょを みる。'],
 win:['点検完了！ Aで次の点検、Bで一覧。','All dark! A: next check, B: levels.','てんけん クリア！ Aで つぎへ、Bで えらぶ。'],
 shortwin:['すべての照明を消した！','Every light is off!','あかりを ぜんぶ けした！'],
 lose:['残りの切り替え回数を使い切った。','No switching moves left.','かえる かいすうを つかいきった。'],
 retry:['Aで同じ盤面に再挑戦、Bで一覧。','A: retry the same board, B: levels.','Aで おなじ もんだい、Bで えらぶ。'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A: resume, B: levels.','おやすみ。Aで つづける、Bで えらぶ。'],
 all:['全8点検レベルクリア！','All eight inspection levels clear!','ぜんぶで 8レベル クリア！'],
 time:['時間切れ','Time over','じかんぎれ'],
 wait:['照明を準備中…','Preparing lights…','あかりを じゅんびちゅう…'],
 error:['照明を読み込めなかった','Could not load lights','あかりを よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],
 back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['夜間照明点検の液晶','Nightlight Inspection LCD','やかん しょうめい てんけんの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],menu:['MENU','MENU','MENU']
} as const;
export type NightlightInspectionSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:NightlightPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:NightlightInspectionSlots)=>ReactNode};
type Machine={core?:NightlightCore;scene:NightlightScene;stage:number;open:number;best:number;pause:boolean;ended:boolean;serial:number;activeSeed:number};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,pause:false,ended:false,serial:0,activeSeed:1});
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const d=(i:number)=>p.buttons[i]?.pressed;
 return ((d(14)||(p.axes[0]??0)<-.55)?L:0)|((d(15)||(p.axes[0]??0)>.55)?R:0)|
 ((d(12)||(p.axes[1]??0)<-.55)?U:0)|((d(13)||(p.axes[1]??0)>.55)?D:0)|(d(0)?A:0)|(d(1)?B:0)|(d(9)?MENU:0);
}
export function NightlightInspection({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short));
 const current=useRef({paused,hostTimedOut,hostOwnsDeadline,onPlayable,onTrialEnd,onScore});
 current.current={paused,hostTimedOut,hostOwnsDeadline,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current;
 const canAct=()=>!!machine.current.core&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 const held=()=>Array.from(input.current.keys.values()).concat(Array.from(input.current.touch.values())).reduce((a,b)=>a|b,input.current.pad);
 function clear(){
  const hadB=!!(held()&B),i=input.current;i.keys.clear();i.touch.clear();i.pad=0;i.blockPad=true;if(hadB)redraw();
 }
 function begin(retry=false){
  const v=machine.current;if(!v.core)return;
  v.scene='field';v.pause=false;v.ended=false;if(!short&&!retry){v.serial=(v.serial%1000000)+1;v.activeSeed=v.serial;try{localStorage.setItem(SAVE,JSON.stringify({open:v.open,best:v.best,serial:v.serial}));}catch{}}
  v.core.nightlight_begin(v.stage,+short,+current.current.hostOwnsDeadline,v.activeSeed);
  clear();redraw();
 }
 function action(edge:number,_buttons:number){
  const v=machine.current,c=v.core,o=current.current;if(!c||!canAct()||v.ended&&short)return;
  if(v.scene==='title'){if(edge&A){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  if(v.scene==='levels'){
   if(edge&(L|U))v.stage=Math.max(0,v.stage-1);
   else if(edge&(R|D))v.stage=Math.min(v.open-1,v.stage+1);
   else if(edge&A){begin();return;}
   else if(edge&B)v.scene='title';
   redraw();return;
  }
  if(v.scene==='complete'){if(edge&(A|B)){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.nightlight_get(0);
  if(!short&&!phase&&edge===MENU){v.pause=!v.pause;clear();redraw();return;}
  if(v.pause){if(edge&A){v.pause=false;clear();redraw();}else if(edge&B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase){
   if(!short&&edge===B){v.scene='levels';clear();redraw();}
   else if(!short&&edge===A){if(phase===1&&v.stage===7){v.scene='complete';redraw();}else{if(phase===1){v.stage++;begin();}else begin(true);}}
   return;
  }
  const outcome=c.nightlight_step(edge&63);
  redraw();
  if(!outcome)return;
  clear();
  if(short){
   v.ended=true;if(outcome===1)o.onScore?.(c.nightlight_get(9));o.onTrialEnd?.(outcome===1);
  }else if(outcome===1){
   v.open=Math.max(v.open,Math.min(8,v.stage+2));v.best=Math.max(v.best,c.nightlight_get(9));
   try{localStorage.setItem(SAVE,JSON.stringify({open:v.open,best:v.best,serial:v.serial}));}catch{}
   o.onScore?.(c.nightlight_get(9));
  }
 }
 const actionRef=useRef(action);actionRef.current=action;
 useEffect(()=>{
  const abort=new AbortController();let frame=0;machine.current=initial(short);setStatus('wait');clear();
  const blur=()=>clear();window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openNightlight(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;
   const v=machine.current;v.core=core;
   if(short){core.nightlight_begin(0,1,+current.current.hostOwnsDeadline,160);}
   else try{const record=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(record.open)&&record.open>=1&&record.open<=8)v.open=record.open;if(Number.isInteger(record.best)&&record.best>=0&&record.best<=300)v.best=record.best;if(Number.isInteger(record.serial)&&record.serial>=0&&record.serial<=1000000)v.serial=record.serial;}catch{}
   setStatus('ok');redraw();
   if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(){
    if(abort.signal.aborted)return;
    const i=input.current,o=current.current,p=gamepad();
    if(o.paused||o.hostTimedOut||document.hidden){if(i.pad)i.blockPad=true;i.pad=0;}
    else{
     if(!p)i.blockPad=false;
     if(!i.blockPad){const old=i.pad,edge=p&~old;i.pad=p;if((old&B)&&!(p&B))redraw();
      // At most one intentional direction event per sample.
      if(edge)actionRef.current(edge&15?edge&15:edge&A?A:edge&B?B:edge&MENU?MENU:0,held());
     }
    }
    frame=requestAnimationFrame(poll);
   }
   frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,attempt]);
 useEffect(()=>{if(paused||hostTimedOut)clear();},[paused,hostTimedOut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readNightlight(m.core):undefined;
 const phase=hostTimedOut&&short?3:state?.phase??0;
 const caption=status==='wait'?'wait':status==='error'?'error':m.scene==='title'?'cover':m.scene==='levels'?'choose':m.scene==='complete'?'all':phase===3?'time':m.pause?'pause':phase===1?short?'shortwin':'win':phase===2?'lose':'guide';
 const discovered=useRef(false);
 useLayoutEffect(()=>{
  if(status!=='ok')return;
  const context=lcd.current?.getContext('2d');if(!context)return;
  drawNightlight(context,m.scene,state,short?8:m.stage,m.open,m.best,lang,palette,m.pause,!!(short&&hostTimedOut));
  if(short&&!discovered.current&&state&&!hostTimedOut){discovered.current=true;current.current.onPlayable?.();}
 },[revision,status,palette,lang,hostTimedOut,short,m.scene,m.stage,m.open,m.best,m.pause,state?.actions,state?.phase]);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;
  if(!down){i.keys.delete(e.code);if(k===B)redraw();return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;
  i.keys.set(e.code,k);action(k,held());
 }
 function pointer(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const i=input.current;i.touch.set(e.pointerId,k);i.lastPointer=performance.now();root.current?.focus({preventScroll:true});action(k,held());
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>){const k=input.current.touch.get(e.pointerId);input.current.touch.delete(e.pointerId);input.current.lastPointer=performance.now();if(k===B)redraw();}
 const btn=(k:number,label:string)=><button key={k} type="button" data-nightlight-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'}
  aria-label={label} data-held={k===B&&!!(held()&B)||undefined} aria-pressed={k===B?!!state?.preview:undefined} disabled={status!=='ok'||paused||hostTimedOut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
  onClick={e=>{if(e.detail||!canAct()||performance.now()-input.current.lastPointer<=350)return;
   action(k,held());
  }}>{k>=A?label:undefined}</button>;
 const slots:NightlightInspectionSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-nightlight-lang={lang}/>,
  directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&!phase?btn(MENU,t('menu')):undefined,native:true,compact:embedded};
 const data=Object.fromEntries(Object.entries({...state,scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,pause:+m.pause,cut:+(short&&hostTimedOut),phase}).map(([k,v])=>['data-nightlight-'+k,String(v)]));
 return <section {...data} className="nightlight-inspection arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="nightlight-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>{discovered.current=false;setAttempt(n=>n+1);}}>{t('reload')}</button>}
  {!embedded&&<footer>Kevin/KMK (kmkroski) · Lite Out · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>Unlicense (reference)</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default NightlightInspection;
