import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadPipeCore,readPipeCore,type PipeCore,type PipeView} from './pipeCore';
import {drawPipe,type Palette,type Scene} from './pipeDraw';
import './pipes-starlight-conduit.css';
export type PipesDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(n:number)=>void;onBack?:()=>void;renderDevice?:(slots:PipesDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,LIMIT=8192,SAVE='learning-rogue:pipes-starlight-conduit:v1';
const base=import.meta.env.BASE_URL+'arcade/pipes-starlight-conduit/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:B};
const copy={
 title:['パイプス 星あかり水路','Pipes: Starlight Conduit','パイプス ほしあかり すいろ'],
 start:['Aで水路選択。Bで戻る。','A: Select a route. B: Back.','Aで すいろを えらぶ。Bで もどる。'],
 select:['十字で水路を選び、Aで開始。開いた水路なら続きから再開。','D-pad selects; A starts. Resume an unfinished route.','じゅうじで すいろを えらび、Aで はじめる。つづきからも あそべる。'],
 full:['Aで端点を選び、十字で同じ印へ線を引く。逆に戻れば1マス消え、Bでその線を消す。空白のBで選択へ。','A selects an endpoint; draw to the same symbol with the D-pad. Reverse to undo a cell; B erases that line. B on empty returns.','Aで しるしを えらび、じゅうじで おなじ しるしへ。もどると 1マス けせる。Bで せんを けす。'],
 trial:['Aで端点を選び、十字で同じ印へ線を引く。Bで消去。交差・違う印にぶつかるとミス。3回で失敗。','A selects an endpoint; draw to the same mark. B erases. A crossing or wrong mark is a fault; three faults end the trial.','Aで しるしを えらび、じゅうじで おなじ しるしへ。Bで けす。せんや ちがう しるしに ぶつかると ミス。3かいで おわり。'],
 win:['すべて接続できた！ Aで次の水路、Bで選択。','Every pair connected! A: Next route. B: Select.','ぜんぶ つながった！ Aで つぎ、Bで えらぶ。'],
 loss:['漏水限度に達した。Aでもう一度、Bで選択。','Fault limit reached. A retries; B selects.','ミスが たまった。Aで もういちど、Bで えらぶ。'],
 count:['接続','Pairs','つないだ'],fault:['ミス','Faults','ミス'],up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],back:['戻る','Back','もどる'],
 lcd:['星あかり水路の液晶','Starlight Conduit LCD','ほしあかり すいろの えきしょう'],wait:['水路を準備中','Preparing the route','すいろを じゅんびちゅう'],error:['水路を読み込めなかった','Could not load the route','すいろを よみこめなかった'],retry:['再読み込み','Reload','もういちど'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
} as const;
type Draft={stage:number;commands:number[]};type Save={open:number;best:number;scores:number[];draft:Draft|null};
const blank=():Save=>({open:1,best:0,scores:Array(8).fill(0),draft:null});
const bits=[L,R,U,D,A,B];
function readSave():Save{
 try{const q=JSON.parse(localStorage.getItem(SAVE)??'null');if(!q||!Array.isArray(q.scores))return blank();
  const n=(v:unknown,max:number)=>typeof v==='number'&&Number.isSafeInteger(v)?Math.max(0,Math.min(max,v)):0;
  const scores=Array.from({length:8},(_,i)=>n(q.scores[i],1000)),open=Math.max(1,Math.min(8,n(q.open,8)));
  const x=q.draft,stage=x?.stage,commands=x?.commands;
  const draft=Number.isInteger(stage)&&stage>=0&&stage<open&&Array.isArray(commands)&&commands.length>0&&commands.length<=LIMIT&&commands.every((k:unknown)=>typeof k==='number'&&bits.includes(k))?{stage,commands:[...commands]}:null;
  return {open,best:Math.max(n(q.best,1000),...scores),scores,draft};
 }catch{return blank();}
}
function gamepad(){const p=Array.from(navigator.getGamepads?.()??[]).find(q=>q?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed,x=p.axes[0]??0,y=p.axes[1]??0;
 return ((down(14)||x<-.55)?L:0)|((down(15)||x>.55)?R:0)|((down(12)||y<-.55)?U:0)|((down(13)||y>.55)?D:0)|(down(0)?A:0)|((down(1)||down(9))?B:0);}
type Hud={scene:Scene;status:number;reader:string};
export function PipesStarlightConduit({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialVariant=0,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,locale=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),invoke=useRef((_bit:number)=>{});
 const [loading,setLoading]=useState<'wait'|'ok'|'error'>('wait'),[retry,again]=useState(0),[hud,setHud]=useState<Hud>({scene:trial?'field':'title',status:0,reader:''});
 const live=useRef({paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore});live.current={paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore};
 const t=(k:keyof typeof copy)=>copy[k][locale];
 useEffect(()=>{
  let core:PipeCore|undefined,raf=0,last=0,acc=0,oldPad=0,qualified=false,ended=false,hudKey='',drawKey='';
  let saved=readSave(),selected=saved.draft?.stage??0,scene:Scene=trial?'field':'title',commands:number[]=[];
  const abort=new AbortController(),blocked=()=>live.current.paused||(live.current.hostTimedOut&&!live.current.untimedTrial)||document.hidden;
  const write=()=>{try{localStorage.setItem(SAVE,JSON.stringify(saved))}catch{}};
  function remember(){if(!trial){saved={...saved,draft:commands.length>0&&commands.length<=LIMIT?{stage:selected,commands:[...commands]}:null};write();}}
  function update(v?:PipeView){const o=live.current,status=v?.status??0,reader=v?copy.count[o.locale]+' '+v.connected+'/'+v.pairs+' · '+copy.fault[o.locale]+' '+v.faults+'/'+v.limit:'';
   const k=[scene,status,reader,o.locale].join('|');if(k!==hudKey){hudKey=k;setHud({scene,status,reader});}}
  function begin(resume:boolean){
   if(!core)return;scene='field';qualified=ended=false;acc=0;commands=[];
   core.pipe_begin(Number(trial),selected,trialVariant);
   if(!trial&&resume&&saved.draft?.stage===selected){
    const history=saved.draft.commands;
    for(const bit of history){if(core.pipe_get(0)||!core.pipe_key(bit)){commands=[];break;}commands.push(bit);}
    if(commands.length!==history.length||core.pipe_get(0)){commands=[];core.pipe_begin(0,selected,0);}
   }
   if(!trial)remember();drawKey='';update(readPipeCore(core));
  }
  function result(v:PipeView){
   const o=live.current;
   if(trial&&!qualified&&v.laid>0){qualified=true;o.onPlayable?.();}
   if(!v.status||ended)return;ended=true;
   if(v.status===3)return;
   if(trial){if(v.status===1)o.onScore?.(v.score);o.onTrialEnd?.(v.status===1);return;}
   if(v.status===1){const scores=[...saved.scores];scores[selected]=Math.max(scores[selected],v.score);saved={...saved,open:Math.max(saved.open,Math.min(8,selected+2)),best:Math.max(saved.best,v.score),scores,draft:null};o.onScore?.(v.score);}
   else saved={...saved,draft:null};commands=[];write();
  }
  function action(bit:number){
   if(!core||blocked())return;
   if(scene==='title'){if(bit===A){scene='select';drawKey='';update();}else if(bit===B)live.current.onBack?.();return;}
   if(scene==='select'){
    if(bit===L||bit===U)selected=(selected+(bit===U?6:7))%8;
    else if(bit===R||bit===D)selected=(selected+(bit===D?2:1))%8;
    else if(bit===A&&selected<saved.open)begin(true);
    else if(bit===B){scene='title';update();}return;
   }
   const status=core.pipe_get(0);
   if(status){if(trial)return;if(bit===A){if(status===1){if(selected===7){scene='select';update();return;}selected=Math.min(saved.open-1,selected+1);}begin(false);}
    else if(bit===B){scene='select';update();}return;}
   const resultCode=core.pipe_key(bit);
   if(resultCode){if(!trial){commands.push(bit);remember();}const v=readPipeCore(core);result(v);update(v);}
   else if(bit===B&&!trial){remember();scene='select';update();}
  }
  invoke.current=action;
  function loop(now:number){
   raf=requestAnimationFrame(loop);if(!core)return;const dt=last?Math.min(100,Math.max(0,now-last)):0;last=now;
   const o=live.current,mask=gamepad(),edge=mask&~oldPad;oldPad=mask;if(!blocked())for(const bit of bits)if(edge&bit)action(bit);
   if(trial&&scene==='field'&&o.hostTimedOut&&!o.untimedTrial&&!core.pipe_get(0)){core.pipe_tick(1);ended=true;}
   if(scene==='field'&&!blocked()&&!core.pipe_get(0)){acc+=dt;while(acc>=1000/60){acc-=1000/60;core.pipe_tick(0);}}else acc=0;
   const view=scene==='field'?readPipeCore(core):undefined;update(view);
   const sig=[scene,selected,saved.open,saved.best,saved.draft?.stage,saved.scores.join(','),o.palette,o.locale,view?.status,view?.cursor,view?.active,view?.faults,view?.connected,view?.owner.join(''),view?.links.map(z=>z.toString(16)).join('')].join('|');
   if(sig!==drawKey){drawKey=sig;const ctx=lcd.current?.getContext('2d');if(ctx)drawPipe(ctx,{scene,palette:o.palette,locale:o.locale,selected,open:saved.open,best:saved.best,solved:saved.scores.map(Boolean),resume:saved.draft?.stage??-1,view});}
   if(root.current){const el=root.current;el.dataset.pipeScene=scene;el.dataset.pipeSelected=String(selected);el.dataset.pipeOpen=String(saved.open);el.dataset.pipeBest=String(saved.best);
    el.dataset.pipeScores=saved.scores.join(',');el.dataset.pipeSolved=String(saved.scores.filter(Boolean).length);el.dataset.pipeResume=String(saved.draft?.stage??-1);el.dataset.pipeLanguage=['ja','en','kana'][o.locale];
    el.dataset.pipePalette=o.palette;el.dataset.pipeUntimed=String(+o.untimedTrial);el.dataset.pipeLeft='-1';el.dataset.pipeCut=String(+(o.hostTimedOut&&!o.untimedTrial));
    if(view)for(const [k,value] of Object.entries(view))el.setAttribute('data-pipe-'+k.toLowerCase(),Array.isArray(value)?(k==='links'?value.map(z=>z.toString(16)).join(''):k==='owner'||k==='endpoint'?value.join(''):value.join(',')):String(value));
   }
  }
  setLoading('wait');update();void loadPipeCore(coreUrl??base+'core.wasm',abort.signal).then(c=>{if(abort.signal.aborted)return;core=c;if(trial)begin(false);setLoading('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop);}).catch(()=>{if(!abort.signal.aborted)setLoading('error');});
  const keydown=(e:KeyboardEvent)=>{const bit=keys[e.key]??keys[e.key.toLowerCase()];if(!bit||!core||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
   if(bit===A&&(e.target as HTMLElement)?.tagName==='BUTTON'&&!(e.target as HTMLElement).hasAttribute('data-pipe-control'))return;e.preventDefault();action(bit);};
  window.addEventListener('keydown',keydown);return()=>{abort.abort();cancelAnimationFrame(raf);invoke.current=()=>{};window.removeEventListener('keydown',keydown);};
 },[trial,trialVariant,coreUrl,retry,untimedTrial]);
 function down(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}invoke.current(bit);}
 const btn=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} data-pipe-control={bit} className="arduboy-control" disabled={loading!=='ok'||paused||(hostTimedOut&&!untimedTrial)} onPointerDown={e=>down(e,bit)} onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType))invoke.current(bit);}}>{bit>=A?label:null}</button>;
 const slot:PipesDeviceSlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={lcd}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],native:true,compact:embedded};
 const guide=hud.scene==='title'?'start':hud.scene==='select'?'select':!trial&&hud.status===1?'win':!trial&&hud.status===2?'loss':trial?'trial':'full';
 return <section className="pipes-starlight-conduit arduboy-device" tabIndex={0} ref={root} lang={locale===1?'en':'ja'} aria-label={t('title')}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3></header>}
 <figure>{renderDevice?renderDevice(slot):<PocketDeviceFrame {...slot}/>}<figcaption>{t(guide)}</figcaption></figure>
 {loading!=='ok'&&<div className="pipe-load" role={loading==='error'?'alert':'status'}>{t(loading==='wait'?'wait':'error')}{loading==='error'&&<button type="button" onClick={()=>again(v=>v+1)}>{t('retry')}</button>}</div>}
 {!embedded&&<footer>Pipes · Simon Holmes (Press Play On Tape) · <a href={base+'COPYING.txt'} target="_blank" rel="noreferrer">BSD-3-Clause</a> · <a href={base+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={base+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 <span className="pipe-reader" aria-live="polite">{hud.reader}</span></section>;
}
