import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openDesk,readDesk,fields,type DeskCore,type Palette,type Scene} from './deskCore';
import {drawDesk} from './deskDraw';
import './instruction-sorting-desk.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const SAVE='learning-rogue:instruction-sorting-desk:v1',base=import.meta.env.BASE_URL+'arcade/instruction-sorting-desk/';
const T={
 title:['指令仕分けの稼働室','Instruction Sorting Desk','しれいしわけの かどうしつ'],
 cover:['指令が入る前に仕分け、二つの仕事を完成させよう。','Sort commands before they load and finish both tasks.','しれいが はいるまえに わけ、ふたつの しごとを かんせい。'],
 select:['十字で仕事場を選び、Aで開始。','Choose a course and press A.','じゅうじで しごとばを えらび A。'],
 guide:['目標は小さい順または大きい順。「そのまま」か「入れ替え」を読んで、上で合う指令、下で合わない指令。期限で実際に読み込まれ、未分類は記録点を失い、誤判定はページを壊して調子を減らす。Bで履歴（時間は進む）。仕事1の報告成功後Aで仕事2。','Read the ascending/descending goal and KEEP/SWAP operation. Up marks a compatible command; Down rejects an incompatible one. Each current command loads at its deadline. Unmarked loads cost seals; wrong marks corrupt actual pages and reduce integrity. B inspects history without stopping the machine. A starts task 2 after task 1 succeeds.','ちいさい じゅんか おおきい じゅんを みる。そのままか いれかえで ならびを かんがえる。うえで あう しれい、したで ちがう しれい。じかんで よみこむ。わけないと きろくが へり、まちがうと かみが こわれる。Bで りれき。じかんは すすむ。しごと1が できたら A。'],
 between:['報告1成功。Aで次の仕事へ。','Task 1 complete. A starts task 2.','しごと1 できた。Aで つぎ。'],
 win:['二つの仕事成功！ Aで次、Bで一覧。','Both tasks finished! A: next; B: list.','ふたつ できた！ Aで つぎ、Bで えらぶ。'],
 shortwin:['二つの仕事を完成させた！','Both tasks finished!','ふたつの しごと クリア！'],
 lose:['報告に必要な出力や記録が足りない。Aで再挑戦、Bで一覧。','The report needs valid pages and seals. A: retry; B: list.','ほうこくの かみや きろくが たりない。Aで もういちど、Bで えらぶ。'],
 fuel:['機械の調子がなくなった。Aで再挑戦、Bで一覧。','Machine integrity lost. A: retry; B: list.','きかいの ちょうしが ない。Aで もういちど、Bで えらぶ。'],
 all:['全8仕事場達成！','All eight courses cleared!','はちつの しごとば クリア！'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A: resume; B: list.','おやすみ。Aで つづける、Bで えらぶ。'],
 cut:['時間切れ','Time over','じかんぎれ'],
 wait:['紙機の準備中…','Preparing the paper machine…','じゅんびちゅう…'],
 error:['紙機を読み込めなかった','Could not load the paper machine','よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],l:['左','Left','ひだり'],r:['右','Right','みぎ'],u:['上・合う','Up / match','うえ・あう'],d:['下・違う','Down / reject','した・ちがう'],
 lcd:['指令仕分けの稼働室液晶','Instruction Sorting Desk LCD','しれいしわけの がめん'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
export type InstructionSortingDeskSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:InstructionSortingDeskSlots)=>ReactNode};
type View={scene:Scene;stage:number;phase:number;pause:boolean;reason:number;mode:number};
const gamepad=()=>{const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const q=(i:number)=>p.buttons[i]?.pressed;
 return ((q(14)||(p.axes[0]??0)<-.55)?L:0)|((q(15)||(p.axes[0]??0)>.55)?R:0)|((q(12)||(p.axes[1]??0)<-.55)?U:0)|((q(13)||(p.axes[1]??0)>.55)?D:0)|(q(0)?A:0)|(q(1)?B:0)|(q(9)?MENU:0);
};
export function InstructionSortingDesk({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ready=useRef(false);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),edges:[] as number[],at:-1000,cancel:false});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',stage:0,phase:0,pause:false,reason:0,mode:0});
 const current=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,onPlayable,onTrialEnd,onScore});
 current.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,onPlayable,onTrialEnd,onScore};
 function wipe(){const i=input.current;i.keys.clear();i.touch.clear();i.edges.length=0;i.cancel=false;}
 function queue(k:number){const e=input.current.edges;const last=e[e.length-1];// Distinct simultaneous keys share one physical 20 Hz frame. Repeated A edges remain separate.
 if(last!==undefined&&!(last&k)){e[e.length-1]=last|k;return;}if(e.length<20)e.push(k);}
 const allowed=()=>ready.current&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 useEffect(()=>{
  const abort=new AbortController();let e:DeskCore|undefined,scene:Scene=short?'field':'title',stage=0,open=1,best=0,pause=false,ended=false,discovered=false;
  const ticks=Array<number>(8).fill(0),scores=Array<number>(8).fill(0),reports:Array<{seals:number;integrity:number;valid:number[];pages:number[][][]}|null>=Array(8).fill(null);
  let frame=0,prev=0,blockPad=true,last=0,debt=0,lastView='',lastPaint='';
  ready.current=false;setStatus('wait');
  function clear(){wipe();prev=0;blockPad=true;last=debt=0;e?.desk_tick(0,64);}
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  function begin(){if(!e)return;scene='field';pause=false;ended=false;clear();e.desk_begin(stage,+short,+current.current.hostOwnsDeadline);}
  function save(){try{localStorage.setItem(SAVE,JSON.stringify({open,best,ticks,scores,reports}));}catch{}}
  function step(edge:number,held:number){
   if(!e)return;const o=current.current;
   if(scene==='title'){if(edge&A){stage=open-1;scene='levels';}return;}
   if(scene==='levels'){if(edge&(L|U))stage=Math.max(0,stage-1);else if(edge&(R|D))stage=Math.min(open-1,stage+1);else if(edge&A)begin();else if(edge&B)scene='title';return;}
   if(scene==='complete'){if(edge&(A|B)){stage=open-1;scene='levels';}return;}
   const phase=e.desk_get(0);
   if(!short&&!phase&&(edge&MENU)){pause=!pause;clear();return;}
   if(pause){if(edge&A){pause=false;clear();}else if(edge&B){scene='levels';pause=false;clear();}return;}
   if(phase){if(!short&&(edge&B)){scene='levels';clear();}else if(!short&&(edge&A)){if(phase===1&&stage===7){scene='complete';clear();}else{if(phase===1)stage++;begin();}}return;}
   const result=e.desk_tick((held|edge)&63,edge&63);
   if(short&&!discovered&&e.desk_get(17)>0){discovered=true;o.onPlayable?.();}
   if(!result)return;clear();
   const points=e.desk_get(27);
   if(short){ended=true;if(result===1)o.onScore?.(points);o.onTrialEnd?.(result===1);return;}
   if(result===1){const used=e.desk_get(2);open=Math.max(open,Math.min(8,stage+2));best=Math.max(best,points);ticks[stage]=ticks[stage]?Math.min(ticks[stage],used):used;if(points>=scores[stage]){scores[stage]=points;reports[stage]={seals:e.desk_get(21),integrity:e.desk_get(22),valid:[e.desk_get(49),e.desk_get(50)],pages:Array.from({length:2},(_,t)=>Array.from({length:4},(_,i)=>Array.from({length:5},(_,k)=>e!.desk_get(147+t*20+i*5+k))).filter(p=>p[0]>=0))};}save();o.onScore?.(points);}
  }
  function loop(now:number){
   if(abort.signal.aborted||!e)return;const o=current.current,i=input.current,cut=short&&o.hostTimedOut,blocked=document.hidden||o.paused||cut;
   if(blocked)clear();
   else if(!ended){
    if(i.cancel){i.cancel=false;e.desk_tick(0,64);}
    if(last)debt+=Math.min(125,now-last);last=now;
    while(debt>=1000/20&&!ended){
     debt-=1000/20;const pad=gamepad();if(!pad)blockPad=false;
     const g=blockPad?0:pad,change=g&~prev;prev=g;
     const held=[...i.keys.values(),...i.touch.values()].reduce((m,k)=>m|k,g);
     step((i.edges.shift()??0)|change,held);
    }
   }
   const s=scene==='field'?readDesk(e):undefined;
   const v:View={scene,stage,phase:cut?3:s?.phase??0,pause,reason:s?.reason??0,mode:s?.state??0},vk=Object.values(v).join('/');
   if(vk!==lastView){lastView=vk;setView(v);}
   const pk=[vk,...fields.map(k=>s?.[k]),o.palette,o.languageMode,open,best,+cut].join('/');
   if(pk!==lastPaint){
    lastPaint=pk;const c=lcd.current?.getContext('2d'),lang=o.languageMode==='ENGLISH'?1:o.languageMode==='HIRAGANA'?2:0;
    if(c){drawDesk(c,e,scene,s,stage,open,best,scores[stage]??0,reports[stage]?.valid.reduce((a,b)=>a+b,0)??0,lang,o.palette,pause,cut);}
    const el=root.current;if(el){
     const data:Record<string,string|number|undefined>={scene,stage:short?8:stage,open,best,phase:v.phase,pause:+pause,cut:+cut};
     for(const k of fields)if(k!=='phase'&&k!=='stage')data[k]=s?.[k];
     for(const [k,val] of Object.entries(data)){const attr='data-desk-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase());if(val===undefined)el.removeAttribute(attr);else if(el.getAttribute(attr)!==String(val))el.setAttribute(attr,String(val));}
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void openDesk(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;e=core;
   if(short)begin();else try{const r=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(r.open)&&r.open>=1&&r.open<=8)open=r.open;if(Number.isInteger(r.best)&&r.best>=0&&r.best<10000)best=r.best;for(let n=0;n<8;n++){if(Number.isInteger(r.ticks?.[n])&&r.ticks[n]>0&&r.ticks[n]<=200000)ticks[n]=r.ticks[n];if(Number.isInteger(r.scores?.[n])&&r.scores[n]>=0&&r.scores[n]<10000)scores[n]=r.scores[n];const d=r.reports?.[n];if(d&&Number.isInteger(d.seals)&&d.seals>=0&&d.seals<=100&&Number.isInteger(d.integrity)&&d.integrity>=1&&d.integrity<=3&&Array.isArray(d.valid)&&d.valid.length===2&&d.valid.every((v:unknown)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=4)&&Array.isArray(d.pages)&&d.pages.length===2&&d.pages.every((a:unknown)=>Array.isArray(a)&&a.length<=4&&a.every(p=>Array.isArray(p)&&p.length===5&&p.every((v:unknown)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=8))))reports[n]=d;}}catch{}
   ready.current=true;setStatus('ok');if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);frame=requestAnimationFrame(loop);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();ready.current=false;clear();cancelAnimationFrame(frame);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);};
 },[coreUrl,attempt,short]);
 function key(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;
  if(!down){i.keys.delete(e.code);return;}if(!allowed()||e.repeat||i.keys.has(e.code))return;
  i.keys.set(e.code,k);queue(k);
 }
 function press(e:ReactPointerEvent<HTMLButtonElement>,k:number){if(!allowed()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);input.current.touch.set(e.pointerId,k);queue(k);input.current.at=performance.now();root.current?.focus({preventScroll:true});}
 function lift(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){const i=input.current,k=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);i.at=performance.now();if(cancel&&k!==undefined){let p=i.edges.length-1;while(p>=0&&!(i.edges[p]&k))p--;if(p>=0){i.edges[p]&=~k;if(!i.edges[p])i.edges.splice(p,1);}if(k===A||k===B)i.cancel=true;}}
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof T)=>T[k][lang];
 const caption=status==='wait'?'wait':status==='error'?'error':view.scene==='title'?'cover':view.scene==='levels'?'select':view.scene==='complete'?'all':view.phase===3?'cut':view.phase===2?(view.reason===3?'cut':view.reason===1?'fuel':'lose'):view.phase===1?short?'shortwin':'win':view.pause?'pause':view.mode===2?'between':'guide';
 const btn=(k:number,name:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} data-desk-control={k} aria-label={name} disabled={status!=='ok'||paused||hostTimedOut} onPointerDown={e=>press(e,k)} onPointerUp={e=>lift(e)} onPointerCancel={e=>lift(e,true)} onLostPointerCapture={e=>lift(e,true)} onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&allowed()&&performance.now()-input.current.at>350)queue(k);}}>{k>=A?name:undefined}</button>;
 const slots:InstructionSortingDeskSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-desk-lang={lang}/>,directions:[btn(U,t('u')),btn(L,t('l')),btn(D,t('d')),btn(R,t('r'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 return <section className="instruction-sorting-desk arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){wipe();input.current.cancel=true;}}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <span className="desk-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
  {!embedded&&<footer>Physics-Dude · AI_Arduboy (rule reference only) · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>AGPLv3 (reference)</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default InstructionSortingDesk;
