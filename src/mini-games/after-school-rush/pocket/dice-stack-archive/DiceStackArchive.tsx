import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openDice,readDice,checkpointDice,restoreDice,type DiceCore,type DicePalette,type DiceScene,type DiceSave} from './diceCore';
import {drawDice} from './diceDraw';
import './dice-stack-archive.css';

const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,BEAT=120;
const SAVE='learning-rogue:dice-stack-archive:v1',asset=import.meta.env.BASE_URL+'arcade/dice-stack-archive/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['数骰子束の整理棚','Dice Stack Archive','すうさいころたばの せいりだな'],
 tagline:['同じ印の6から1をつないで、二組の記録を完成させよう！','Link matching marks from 6 down to 1; create both archive records!','おなじ しるしの ろくから いちを つないで、ふたくみ かんせい！'],
 select:['十字で整理棚を選ぶ。Aで開始・続き、Bで説明。','D-pad selects a room. A starts or resumes; B opens the guide.','じゅうじで たなを えらぶ。Aで はじめる・つづき、Bで せつめい。'],
 guide:['上下で棚、左右で途中の箱を選ぶ。Aで右側全部を持ち、同じ印で一つ上の数の末尾か空の棚へA。6から1で記録。Bで元に戻す。','Up/down selects a shelf; left/right selects a cube. A lifts the entire suffix, then A places on the same mark one rank higher or an empty unsealed shelf. A 6–1 run archives. B returns the carried bundle.','じょうげで たな、さゆうで はこを えらぶ。Aで みぎを ぜんぶ もち、おなじ しるしで ひとつ おおきい かずへ。Bで もどす。ろくから いちで きろく。'],
 holding:['束を持っている。上下で行き先を選びAで置く。Bなら元通り。','Bundle held. Up/down chooses a destination; A places, B restores it.','たばを もったよ。じょうげで たなへ。Aで おく、Bで もどす。'],
 place:['束を移動した。数字の並びを整えよう。','Bundle transferred. Arrange matching sequences.','たばを はこんだよ。かずを ならべよう。'],
 archive:['6から1が完成し、一つの記録に圧縮できた！','A 6–1 run has been archived as one record!','ろくから いちが そろい、ひとつの きろくに なった！'],
 blocked:['そこには置けない。同じ印で一つ大きい数か空の未整理棚を選ぼう。記録だけの棚には置けない。','Cannot place there. Match the mark and the next higher rank, or use an empty unsealed shelf. A record-only shelf is closed.','そこには おけない。おなじ しるしの ひとつ おおきい かずか、あいている たなへ。きろくだけの たなは しまっているよ。'],
 success:['二つの記録完成！ Aで次の棚、Bで一覧。','Both records complete! A: next room; B: list.','ふたつの きろく かんせい！ Aで つぎ、Bで えらぶ。'],
 shortwin:['二組の数骰子を整理完了！','Both numbered cube sets archived!','ふたくみの さいころ、せいり かんりょう！'],
 lost:['動かせる組がない、または手数がなくなった。','No legal transfers or move budget remains.','うごかせる たばか てかずが なくなった。'],
 retry:['Aで再挑戦、Bで一覧。','A: retry; B: list.','Aで もういちど、Bで えらぶ。'],
 complete:['8つの整理棚をすべてクリア！','All eight archive rooms complete!','はちつの たな、ぜんぶ クリア！'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A resumes; B opens the list.','おやすみ。Aで つづき、Bで えらぶ。'],
 time:['時間切れ','Time over','じかんぎれ'],
 loading:['整理棚を準備中…','Preparing the shelves…','たなを じゅんびちゅう…'],
 error:['整理棚を読み込めなかった','Unable to load the shelves','たなを よみこめなかった'],
 reload:['もう一度読み込む','Reload','もういちど よむ'],
 back:['戻る','Back','もどる'],
 left:['左の骰子を選ぶ','Select left cube','ひだり'],right:['右の骰子を選ぶ','Select right cube','みぎ'],up:['上の棚','Shelf above','うえ'],down:['下の棚','Shelf below','した'],
 lcd:['数骰子束の整理棚の液晶','Dice stack archive LCD','すうさいころたばの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
export type DiceDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:DicePalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;renderDevice?:(p:DiceDeviceSlots)=>ReactNode};
type Machine={core?:DiceCore;scene:DiceScene;stage:number;open:number;best:number;records:number[];resume:DiceSave|null;freeze:boolean;ended:boolean;last:number;notice:number;noticeUntil:number};
const init=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,records:Array(8).fill(0),resume:null,freeze:false,ended:false,last:0,notice:0,noticeUntil:0});
function padMask(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!p)return 0;const b=(i:number)=>p.buttons[i]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)|((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
export function DiceStackArchive({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut:timedOut=false,untimedTrial=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,hostTimedOut=timedOut&&!untimedTrial;
 const root=useRef<HTMLElement>(null),screen=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(init(short));
 const current=useRef({paused,hostTimedOut,hostOwnsDeadline:hostOwnsDeadline||untimedTrial,onPlayable,onTrialEnd,onScore});
 current.current={paused,hostTimedOut,hostOwnsDeadline:hostOwnsDeadline||untimedTrial,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queue:[] as number[],pad:0,released:false,pointerAt:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const discovered=useRef(false);
 const redraw=()=>refresh(v=>v+1),v=machine.current;
 const canAct=()=>!!machine.current.core&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 function clearInput(){const i=input.current;i.keys.clear();i.touch.clear();i.queue.length=0;i.pad=0;i.released=false;}
 function persist(m:Machine){try{localStorage.setItem(SAVE,JSON.stringify({open:m.open,best:m.best,records:m.records,resume:m.resume}));}catch{}}
 function begin(){const m=machine.current;if(!m.core)return;m.scene='field';m.freeze=false;m.ended=false;m.notice=m.noticeUntil=0;m.core.dice_begin(m.stage,+short,+current.current.hostOwnsDeadline);
  if(!short&&m.resume?.stage===m.stage&&!restoreDice(m.core,m.resume,m.stage)){m.resume=null;persist(m);}m.last=performance.now();clearInput();redraw();}
 function inputEdge(edge:number){
  const m=machine.current,c=m.core;if(!c||!canAct()||!edge||short&&m.ended)return;
  if(m.scene==='title'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';}else if(edge&B)m.scene='guide';redraw();return;}
  if(m.scene==='guide'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';redraw();}else if(edge&B){m.stage=0;begin();}return;}
  if(m.scene==='levels'){
   if(edge&(L|U))m.stage=Math.max(0,m.stage-1);else if(edge&(R|D))m.stage=Math.min(m.open-1,m.stage+1);
   else if(edge&A){begin();return;}else if(edge&B)m.scene='guide';redraw();return;
  }
  if(m.scene==='complete'){if(edge&(A|B)){m.stage=m.resume?.stage??m.open-1;m.scene='levels';redraw();}return;}
  const phase=c.dice_get(0);
  if(!short&&!phase&&edge&MENU){m.freeze=!m.freeze;m.last=performance.now();clearInput();redraw();return;}
  if(m.freeze){if(edge&A){m.freeze=false;m.last=performance.now();clearInput();redraw();}else if(edge&B){m.scene='levels';m.freeze=false;clearInput();redraw();}return;}
  if(phase){
   if(short)return;if(edge&B){m.scene='levels';clearInput();redraw();return;}
   if(edge&A){if(phase===1&&m.stage===7){m.scene='complete';clearInput();redraw();}else{if(phase===1)m.stage++;begin();}}return;
  }
  if(input.current.queue.length<10)input.current.queue.push(edge&63);
 }
 function step(now:number){
  const m=machine.current,c=m.core,settings=current.current;
  if(!c||!canAct()||m.freeze||m.scene!=='field'||m.ended||c.dice_get(0)){m.last=now;return;}
  if(now-m.last<BEAT)return;m.last=now;
  const i=input.current,held=[...i.keys.values(),...i.touch.values()].reduce((a,b)=>a|b,i.pad)&15;
  const mask=(i.queue.shift()??0)|held;
  const outcome=c.dice_tick(mask),event=c.dice_get(19),ticks=c.dice_get(1);
  if(event){m.notice=event;m.noticeUntil=ticks+6;}else if(ticks>=m.noticeUntil)m.notice=0;
  if(short&&!discovered.current&&c.dice_get(17)){discovered.current=true;settings.onPlayable?.();}
  if(!short&&!outcome&&(event===3||event===4)){m.resume=checkpointDice(readDice(c));persist(m);}
  redraw();if(!outcome)return;
  clearInput();if(short){m.ended=true;if(outcome===1)settings.onScore?.(c.dice_get(18));settings.onTrialEnd?.(outcome===1);}
  else{
   if(m.resume?.stage===m.stage)m.resume=null;
   if(outcome===1){m.open=Math.max(m.open,Math.min(8,m.stage+2));m.best=Math.max(m.best,c.dice_get(18));const steps=c.dice_get(11);m.records[m.stage]=m.records[m.stage]?Math.min(m.records[m.stage],steps):steps;settings.onScore?.(c.dice_get(18));}
   persist(m);
  }
 }
 const actionRef=useRef(inputEdge);actionRef.current=inputEdge;const stepRef=useRef(step);stepRef.current=step;
 useEffect(()=>{
  const abort=new AbortController();let raf=0;machine.current=init(short);setStatus('wait');clearInput();discovered.current=false;
  const quiesce=()=>{clearInput();machine.current.last=performance.now();};
  window.addEventListener('blur',quiesce);document.addEventListener('visibilitychange',quiesce);
  void openDice(coreUrl??asset+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;const m=machine.current;m.core=c;m.last=performance.now();
   if(short)c.dice_begin(0,1,+current.current.hostOwnsDeadline);
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(s.open)&&s.open>=1&&s.open<=8)m.open=s.open;if(Number.isInteger(s.best)&&s.best>=0&&s.best<=10000)m.best=s.best;if(Array.isArray(s.records)&&s.records.length===8)m.records=s.records.map((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=100?n:0);if(s.resume&&Number.isInteger(s.resume.stage)&&s.resume.stage>=0&&s.resume.stage<m.open)m.resume=s.resume;}catch{}
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(now:number){
    if(abort.signal.aborted)return;const i=input.current,q=current.current,p=padMask();
    if(q.paused||q.hostTimedOut||document.hidden){i.released=false;i.pad=0;}
    else{if(!p)i.released=true;if(i.released){const change=p&~i.pad;i.pad=p;if(change)actionRef.current(change);}}
    stepRef.current(now);raf=requestAnimationFrame(poll);
   }raf=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(raf);machine.current.core=undefined;window.removeEventListener('blur',quiesce);document.removeEventListener('visibilitychange',quiesce);};
 },[coreUrl,short,attempt]);
 useEffect(()=>{if(paused||hostTimedOut){clearInput();machine.current.last=performance.now();}},[paused,hostTimedOut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=v.core&&v.scene==='field'?readDice(v.core):undefined,phase=short&&hostTimedOut?3:state?.phase??0;
 const flowCaption=v.notice===6?'blocked':v.notice===4?'archive':v.notice===3?'place':state?.load?'holding':'guide';
 const caption=status==='wait'?'loading':status==='error'?'error':v.scene==='title'?'tagline':v.scene==='guide'?'guide':v.scene==='levels'?'select':v.scene==='complete'?'complete':phase===3?'time':v.freeze?'pause':phase===1?short?'shortwin':'success':phase===2?'lost':flowCaption;
 useLayoutEffect(()=>{if(status!=='ok')return;const c=screen.current?.getContext('2d');if(c)drawDice(c,v.scene,state,short?8:v.stage,v.open,v.best,v.records,v.resume?.stage??-1,lang,palette,v.freeze,short&&hostTimedOut,v.notice);},[revision,status,lang,palette,v.scene,v.stage,v.open,v.best,v.freeze,phase,short,hostTimedOut,state?.ticks]);
 function keyEvent(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.set(e.code,k);inputEdge(k);
 }
 function pointerStart(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}
  input.current.touch.set(e.pointerId,k);input.current.pointerAt=performance.now();root.current?.focus({preventScroll:true});inputEdge(k);
 }
 function pointerEnd(e:ReactPointerEvent<HTMLButtonElement>){input.current.touch.delete(e.pointerId);input.current.pointerAt=performance.now();}
 function button(k:number,label:string){return <button key={k} type="button" data-dice-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||hostTimedOut}
  onPointerDown={e=>pointerStart(e,k)} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
  onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.pointerAt>350)inputEdge(k);}}>{k>=A?label:undefined}</button>;}
 const slots:DiceDeviceSlots={lcd:<canvas ref={screen} width={128} height={64} data-dice-lang={lang} aria-label={t('lcd')}/>,directions:[button(U,t('up')),button(L,t('left')),button(D,t('down')),button(R,t('right'))],actions:[button(A,'A'),button(B,'B')],menu:!embedded&&v.scene==='field'&&!phase?button(MENU,'MENU'):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,marks:state?.marks.join(','),sizes:state?.sizes.join(','),piles:state?.piles.map(row=>row.join(',')).join('|'),held:state?.held.join(','),notice:v.notice,scene:v.scene,stage:short?8:v.stage,open:v.open,best:v.best,records:v.records.join(','),resume:v.resume?.stage??-1,pause:+v.freeze,cut:+(short&&hostTimedOut),phase}).map(([key,val])=>['data-dice-'+key.toLowerCase(),String(val)]));
 return <section {...attrs} className="dice-stack-archive arduboy-device" aria-label={t('title')} lang={lang===1?'en':'ja'} tabIndex={0} ref={root}
  onKeyDown={e=>keyEvent(e,true)} onKeyUp={e=>keyEvent(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="dice-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(x=>x+1)}>{t('reload')}</button>}
  {!embedded&&<footer>zerkerX · Dice Solitaire · <a href={asset+'SOURCE.txt'}>{t('source')}</a> · <a href={asset+'COPYING.txt'}>GPLv3 ({lang===1?'reference':'参考'})</a> · <a href={asset+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default DiceStackArchive;
