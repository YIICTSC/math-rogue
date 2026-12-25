import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openRing,readRing,type RingCore,type RingPalette,type RingScene} from './ringCore';
import {drawRing} from './ringDraw';
import './symmetry-ring-workshop.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const SAVE='learning-rogue:symmetry-ring-workshop:v1',base=import.meta.env.BASE_URL+'arcade/symmetry-ring-workshop/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['輪紋の対称連鎖','Symmetry Ring Workshop','わもようの たいしょうれんさ'],
 purpose:['同じ文様を左右対称に折り重ね、つながる輪紋を仕上げよう。','Fold matching patterns symmetrically into a finished paper wreath.','おなじ もようを さゆうで かさね、わを しあげよう。'],
 guide:['左右で隙間、Aで紙片を挿入。結び札の左右が同位なら折り合い、同位の対が続くほど連鎖。Bで時計回りの紙片を取り置き・交換、上下で挿入元を切替。','Left/right select a gap, A inserts paper. A ribbon joins equal neighbors, continuing with equal pairs matching the new rank. B parks/swaps the clockwise tab; up/down chooses the input.','さゆうで すきま、Aで おる。むすびふだの さゆうが おなじなら れんさ。Bで とりおき・こうかん、じょうげで どちらを いれるか。'],
 controls:['左右:隙間　A:挿入　B:取り置き　上下:挿入元','L/R: gap · A: insert · B: park/swap · U/D: source','さゆう すきま・A いれる・B とりおき・じょうげ きりかえ'],
 choose:['十字で輪紋課題、Aで開始、Bで遊び方。','D-pad chooses a pattern; A starts, B opens the guide.','じゅうじで もよう、Aで はじめる、Bで あそびかた。'],
 help:['輪の順番は大切。結び札を同じ紙片の間に置き、生成した段と同じ左右の対が続くとさらに連鎖する。','Order matters. Place the ribbon between equal ranks. Each following pair must match the newly formed rank.','わの じゅんばんが たいせつ。おなじ もようの あいだに むすびふだ。できた だんと おなじ ふたつで さらに れんさ。'],
 win:['輪紋完成！ Aで次へ、Bで課題一覧。','Wreath complete! A: next; B: pattern list.','わもよう クリア！ Aで つぎ、Bで もよう。'],
 shortwin:['達成条件を満たして輪紋が完成！','Every condition met; wreath complete!','じょうけん ぜんぶ クリア！'],
 overflow:['紙片が輪から溢れてしまった。','Too many paper tabs for the ring.','わから かみが あふれた。'],
 spent:['手数がなくなった。条件をよく見て再挑戦。','No moves left. Try to meet every condition.','てすうが なくなった。もういちど！'],
 retry:['Aでもう一度、Bで課題一覧。','A: retry; B: pattern list.','Aで もういちど、Bで もよう。'],
 pause:['一時停止。Aで再開、Bで課題一覧。','Paused. A: resume; B: pattern list.','おやすみ。Aで つづき、Bで もよう。'],
 all:['8つの輪紋を完成！','All eight wreath patterns complete!','8つの わを ぜんぶ クリア！'],
 time:['時間切れ','Time over','じかんぎれ'],
 wait:['輪紋を準備中…','Preparing the paper ring…','わを じゅんびちゅう…'],
 error:['輪紋を読み込めなかった','Could not load the pattern workshop','わを よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['輪紋の対称連鎖の液晶','Symmetry ring LCD','わもようの がめん'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],reference:['参考','reference','さんこう'],menu:['MENU','MENU','MENU'],
 chain:['連鎖','Chain','れんさ'],rank:['段','Rank','だん'],moves:['残り手数','Moves left','のこり'],park:['取り置き','Parked','とりおき']
} as const;
export type RingDeviceSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:RingPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;trialSeed?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:RingDeviceSlots)=>ReactNode};
type Machine={core?:RingCore;scene:RingScene;stage:number;open:number;best:number;stars:number[];scores:number[];chains:number[];pause:boolean;ended:boolean;qualified:boolean};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,stars:Array(8).fill(0),scores:Array(8).fill(0),chains:Array(8).fill(0),pause:false,ended:false,qualified:false});
const count=(v:unknown,max:number):v is number=>Number.isInteger(v)&&Number(v)>=0&&Number(v)<=max;
function loadRecord(v:Machine){
 try{const x=JSON.parse(localStorage.getItem(SAVE)??'{}');
  if(count(x.open,8)&&x.open>=1&&count(x.best,50000)&&Array.isArray(x.stars)&&x.stars.length===8&&x.stars.every((n:unknown)=>count(n,3))&&Array.isArray(x.scores)&&x.scores.length===8&&x.scores.every((n:unknown)=>count(n,50000))&&Array.isArray(x.chains)&&x.chains.length===8&&x.chains.every((n:unknown)=>count(n,7))&&x.stars.slice(0,x.open-1).every((n:number)=>n>0)&&x.open===Math.min(8,x.stars.filter((n:number)=>n>0).length+1)&&x.scores.every((n:number,i:number)=>(n>0)===(x.stars[i]>0)&&(x.chains[i]>0)===(n>0))&&x.best===Math.max(...x.scores)&&x.stars.slice(x.open).every((n:number)=>n===0)){
   v.open=x.open;v.best=x.best;v.stars=x.stars.slice();v.scores=x.scores.slice();v.chains=x.chains.slice();
  }
 }catch{}
}
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
export function SymmetryRingWorkshop({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,cut=short&&hostTimedOut&&!untimedTrial;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short)),nowProps=useRef({paused,cut,onPlayable,onTrialEnd,onScore});
 nowProps.current={paused,cut,onPlayable,onTrialEnd,onScore};
 const inputs=useRef({keys:new Set<string>(),touch:new Set<number>(),queue:[] as number[],pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current;
 const canAct=()=>!!machine.current.core&&!nowProps.current.paused&&!nowProps.current.cut&&!document.hidden;
 function clear(){const i=inputs.current;i.keys.clear();i.touch.clear();i.queue.length=0;i.pad=0;i.blockPad=true;}
 function begin(){
  const v=machine.current;if(!v.core)return;v.scene='field';v.pause=false;v.ended=false;v.core.ring_begin(v.stage,+short);clear();redraw();
 }
 function action(edge:number){
  const v=machine.current,c=v.core;if(!c||!canAct()||!edge||short&&v.ended)return;
  if(v.scene==='title'){if(edge===A){v.stage=v.open-1;v.scene='levels';}else if(edge===B)v.scene='info';redraw();return;}
  if(v.scene==='info'){if(edge===A){v.stage=v.open-1;v.scene='levels';}else if(edge===B)v.scene='title';redraw();return;}
  if(v.scene==='levels'){if(edge===L||edge===U)v.stage=Math.max(0,v.stage-1);else if(edge===R||edge===D)v.stage=Math.min(v.open-1,v.stage+1);else if(edge===A){begin();return;}else if(edge===B)v.scene='info';redraw();return;}
  if(v.scene==='complete'){if(edge===A||edge===B){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.ring_get(0);
  if(!embedded&&phase<1&&edge===MENU){v.pause=!v.pause;clear();redraw();return;}
  if(v.pause){if(edge===A){v.pause=false;clear();redraw();}else if(edge===B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase>=1){if(!short&&edge===B){v.scene='levels';clear();redraw();}else if(!short&&edge===A){if(phase===1&&v.stage===7){v.scene='complete';redraw();}else{if(phase===1)v.stage++;begin();}}return;}
  // No held repeats or automatic movement. Each accepted physical edge is a single paper action.
  if((edge&63)&&inputs.current.queue.length<8)inputs.current.queue.push(edge);
 }
 const actionRef=useRef(action);actionRef.current=action;
 function step(){
  const v=machine.current,c=v.core,o=nowProps.current;if(!c||v.scene!=='field'||v.pause||v.ended||!canAct())return false;
  const phase=c.ring_get(0);if(phase>=1)return false;
  const edge=inputs.current.queue.shift()??0,before=c.ring_get(8);if(!edge)return false;
  const result=c.ring_tick(edge);
  if(short&&!v.qualified&&c.ring_get(8)>before){v.qualified=true;o.onPlayable?.();}
  if(result>=1){
   v.ended=true;clear();
   if(short){if(result===1)o.onScore?.(c.ring_get(32));o.onTrialEnd?.(result===1);}
   else if(result===1){
    const score=c.ring_get(32),stars=c.ring_get(33),chain=c.ring_get(28);
    v.open=Math.max(v.open,Math.min(8,v.stage+2));v.stars[v.stage]=Math.max(v.stars[v.stage],stars);v.scores[v.stage]=Math.max(v.scores[v.stage],score);v.chains[v.stage]=Math.max(v.chains[v.stage],chain);v.best=Math.max(v.best,score);
    try{localStorage.setItem(SAVE,JSON.stringify({open:v.open,best:v.best,stars:v.stars,scores:v.scores,chains:v.chains}));}catch{}
    o.onScore?.(score);
   }
  }
  return true;
 }
 const stepRef=useRef(step);stepRef.current=step;
 useEffect(()=>{
  const abort=new AbortController();let frame=0,last=-1,acc=0;machine.current=initial(short);setStatus('wait');clear();
  const blur=()=>{clear();last=-1;acc=0;};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openRing(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;const v=machine.current;v.core=core;if(short)core.ring_begin(0,1);else loadRecord(v);
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(time:number){
    if(abort.signal.aborted)return;const i=inputs.current,o=nowProps.current,pad=gamepad();
    if(o.paused||o.cut||document.hidden){i.pad=0;i.blockPad=true;i.queue.length=0;acc=0;last=time;}
    else {
     if(!pad)i.blockPad=false;
     if(!i.blockPad){const mask=pad&~i.pad;i.pad=pad;for(const k of [MENU,A,B,U,L,D,R])if(mask&k){actionRef.current(k);break;}}
     if(last<0)last=time;acc+=Math.min(100,Math.max(0,time-last));last=time;
     let changed=false,maxTicks=3;while(acc+0.01>=33&&maxTicks-->0){acc-=33;changed=stepRef.current()||changed;if(machine.current.ended)break;}
     if(machine.current.ended)acc=0;if(changed)redraw();
    }
    frame=requestAnimationFrame(poll);
   }
   frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,attempt]);
 useEffect(()=>{if(paused||cut)clear();},[paused,cut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readRing(m.core):undefined,phase=cut?3:state?.phase??0;
 const caption=status==='wait'?'wait':status==='error'?'error':m.scene==='title'?'purpose':m.scene==='info'?'help':m.scene==='levels'?'choose':m.scene==='complete'?'all':cut?'time':m.pause?'pause':phase===1?(short?'shortwin':'win'):phase===2?(state?.reason===1?'overflow':'spent'):'guide';
 const goals=state&&phase===0?([lang===1?'Rank ':lang===2?'だん ':'段 ',state.crafted+'/'+state.target,'　',lang===1?'Chain ':lang===2?'れんさ ':'連鎖 ',state.maxchain+'/'+state.goalchain,'　',lang===1?'Folds ':lang===2?'おり ':'合成 ',state.folds+'/'+state.goalfolds,'　',lang===1?'Ring≤':lang===2?'わ≦':'輪≦',state.finish,...(state.goalheld?['　',lang===1?'Park ':lang===2?'とりおき ':'取り置き ',state.heldplaced+'/'+state.goalheld]:[]),...(state.goalswaps?['　',lang===1?'Swap ':lang===2?'こうかん ':'交換 ',state.swaps+'/'+state.goalswaps]:[]),...(state.goalwraps?['　',lang===1?'Wrap ':lang===2?'またぎ ':'境界 ',state.wraps+'/'+state.goalwraps]:[])]).join(''):'';
 useLayoutEffect(()=>{
  if(status!=='ok')return;const context=lcd.current?.getContext('2d');if(!context)return;
  drawRing(context,m.scene,state,short?8:m.stage,m.open,m.best,m.stars,lang,palette,m.pause,cut);
 },[revision,status,palette,lang,cut,short,m.scene,m.stage,m.open,m.best,m.pause]);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=inputs.current;if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.add(e.code);action(k);
 }
 function pointer(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const i=inputs.current;if(i.touch.has(e.pointerId))return;
  i.touch.add(e.pointerId);i.lastPointer=performance.now();root.current?.focus({preventScroll:true});action(k);
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>){inputs.current.touch.delete(e.pointerId);inputs.current.lastPointer=performance.now();}
 const btn=(k:number,label:string)=><button key={k} type="button" data-ring-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||cut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
 onClick={e=>{if(!e.detail&&canAct()&&performance.now()-inputs.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:RingDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-ring-lang={lang}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&phase<1?btn(MENU,t('menu')):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,recordstars:m.stars.join(','),scores:m.scores.join(','),chains:m.chains.join(','),pause:+m.pause,cut:+cut,qualified:+m.qualified,phase}).map(([k,v])=>['data-ring-'+k.toLowerCase(),String(v)]));
 return <section {...attrs} className="symmetry-ring-workshop arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{goals&&!m.pause&&!cut?<><span data-ring-goals>{goals}</span><span>{t('controls')}</span></>:<span>{t(caption)}{!short&&phase===2?' '+t('retry'):''}</span>}</figcaption></figure>
 <span className="ring-reader">{t(caption)}{state?' '+t('chain')+' '+state.maxchain+'/'+state.goalchain+'　'+t('rank')+' '+state.crafted+'/'+state.target+'　'+t('moves')+' '+state.remaining+'　'+t('park')+' '+(state.park<0?'—':state.park):''}</span>
 <span className="ring-reader" aria-live="polite">{phase>=1?t(caption):''}</span>
 {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
 {!embedded&&<footer>Ben Schraeder · Attaboy (rule reference) · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>MIT ({t('reference')})</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default SymmetryRingWorkshop;
