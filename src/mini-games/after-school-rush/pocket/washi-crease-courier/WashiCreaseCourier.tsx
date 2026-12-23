import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {openWashi,readWashi,fields,type Palette,type Scene,type WashiCore} from './washiCore';
import {drawWashi} from './washiDraw';
import {WashiSound} from './washiSound';
import './washi-crease-courier.css';

export type WashiDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:WashiDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,SHEETS=8;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const files=import.meta.env.BASE_URL+'arcade/washi-crease-courier/';
const SAVE='learning-rogue:washi-crease-courier:v1',SFX='learning-rogue:washi-crease-courier:sfx';
const copy={
 title:['和紙の折り筋便','Washi Crease Courier','わしの おりすじびん'],
 cover:['2つのしるしを順に折り、手紙を届けよう。','Fold both stamps in order and deliver the letter.','ふたつの しるしを じゅんに おり、てがみを とどけよう。'],
 choose:['十字で台紙を選び、Aで出発。','Choose a sheet and press A.','じゅうじで だいしを えらび、Aで しゅっぱつ。'],
 guide:['十字で移動。Aで歩く／折る。折った境は通れない。①→②→ポスト。Bで次のしるしを強調。','D-pad moves. A switches walk/fold. Creases cannot be crossed. Fold 1, then 2, then post. B highlights the next stamp.','じゅうじで いどう。Aで あるく／おる。おった ところは とおれない。①→②→ポスト。Bで つぎの しるし。'],
 early:['ポストに入れる前に、ふたつのしるしを折ろう。','Fold both stamps before posting the letter.','ポストに いれる まえに、ふたつの しるしを おろう。'],
 wall:['折り順か通り道をもう一度考えよう。','Try a different fold order or path.','おる じゅんばんと みちを かんがえよう。'],
 dry:['折れる回数が足りなくなった。','Not enough folds left.','おれる かずが たりない。'],
 again:['Aでもう一度。Bで台紙を選ぶ。','A: Try again. B: Choose a sheet.','Aで もういちど。Bで だいしを えらぶ。'],
 won:['配達完了！ Aで次の台紙へ。','Delivered! A: Next sheet.','おとどけ せいこう！ Aで つぎの だいし。'],
 shortWon:['順番に折って手紙を届けた！','Both folds made and letter delivered!','じゅんばんに おり、てがみを とどけた！'],
 all:['すべての手紙を配達した！','Every letter delivered!','ぜんぶの てがみを とどけた！'],
 paused:['一時停止','Paused','いちじていし'],time:['時間切れ','Time over','じかんぎれ'],
 loading:['台紙を用意中','Preparing the sheet','だいしを よういちゅう'],
 error:['台紙を読み込めませんでした','Could not load the sheet','だいしを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],back:['戻る','Back','もどる'],sound:['ゲームのおと','Game sound','ゲームのおと'],
 l:['左','Left','ひだり'],r:['右','Right','みぎ'],u:['上','Up','うえ'],d:['下','Down','した'],
 lcd:['和紙の折り筋便の液晶','Washi Crease Courier LCD','わしの おりすじびんの えきしょう'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
}as const;
type View={scene:Scene;stage:number;phase:number;reason:number;pause:boolean;early:boolean};
function padMask(){
 const g=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);if(!g)return 0;
 const on=(i:number)=>g.buttons[i]?.pressed;
 return ((on(14)||(g.axes[0]??0)<-.55)?L:0)|((on(15)||(g.axes[0]??0)>.55)?R:0)|((on(12)||(g.axes[1]??0)<-.55)?U:0)
 |((on(13)||(g.axes[1]??0)>.55)?D:0)|(on(0)?A:0)|(on(1)?B:0)|(on(9)?MENU:0);
}
export function WashiCreaseCourier({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,
 getSfxLevel,onBack,onPlayable,onTrialEnd,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,scope=usePocketNativeAudio(),root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const ready=useRef(false),audio=useRef<WashiSound|null>(null);
 const i=useRef({keys:new Map<string,number>(),press:new Map<number,number>(),pulse:[] as number[],at:-1000});
 const [loud,Loud]=useState(()=>{try{return localStorage.getItem(SFX)!=='0';}catch{return true;}});
 const [load,Load]=useState<'wait'|'ok'|'err'>('wait'),[attempt,Retry]=useState(0);
 const [view,View]=useState<View>({scene:trial?'field':'title',stage:0,phase:0,reason:0,pause:false,early:false});
 const o=useRef({paused,palette,languageMode,untimedTrial,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud});
 o.current={paused,palette,languageMode,untimedTrial,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud};
 function clear(){i.current.keys.clear();i.current.press.clear();i.current.pulse.length=0;}
 function enqueue(bit:number){if(i.current.pulse.length<20)i.current.pulse.push(bit);}
 function canAct(){return ready.current&&!o.current.paused&&(!o.current.hostTimedOut||o.current.untimedTrial);}
 function prime(){
  const opt=o.current;if(!canAct()||!opt.loud||!(opt.getSfxLevel?.()??1))return;
  audio.current??=new WashiSound(scope);audio.current.prime();
 }
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[scope]);
 useEffect(()=>{
  const abort=new AbortController();
  let core:WashiCore|undefined,scene:Scene=trial?'field':'title',stage=0,open=1,best=0,ended=false,pause=false;
  let raf=0,last=0,debt=0,prev=0,padBlocked=true,serial=0,cached='',prevView='';
  ready.current=false;Load('wait');
  const interrupt=()=>{clear();last=debt=prev=0;padBlocked=true;audio.current?.level(0);};
  window.addEventListener('blur',interrupt);document.addEventListener('visibilitychange',interrupt);
  function setup(){
   scene='field';pause=false;serial=0;clear();prev=0;padBlocked=true;
   core?.washi_begin(trial?8:stage,+(trial&&o.current.untimedTrial));
  }
  function step(held:number,edge:number){
   const c=core,opt=o.current;if(!c)return;
   if(scene==='title'){if(edge&A){scene='levels';stage=open-1;}return;}
   if(scene==='levels'){
    if(edge&(L|U))stage=Math.max(0,stage-1);else if(edge&(R|D))stage=Math.min(open-1,stage+1);
    else if(edge&A)setup();else if(edge&B)scene='title';return;
   }
   if(scene==='complete'){if(edge&(A|B)){scene='levels';stage=open-1;}return;}
   const phase=c.washi_get(0);
   if(!embedded&&!phase&&(edge&MENU)){pause=!pause;clear();return;}
   if(pause){if(edge&B){pause=false;clear();}return;}
   if(phase){
    if(!trial&&(edge&B)){scene='levels';clear();}
    else if(!trial&&(edge&A)){if(phase===1&&stage===SHEETS-1){scene='complete';clear();}else{if(phase===1)stage++;setup();}}
    return;
   }
   const result=c.washi_tick(held&63,0);
   if(c.washi_get(9)!==serial){serial=c.washi_get(9);audio.current?.play(c.washi_get(8));}
   if(!result)return;
   const pts=c.washi_get(7);
   if(trial){
    ended=true;if(result===1){opt.onPlayable?.();opt.onScore?.(pts);}opt.onTrialEnd?.(result===1);
   }else if(result===1){
    open=Math.max(open,Math.min(SHEETS,stage+2));best=Math.max(best,pts);
    try{localStorage.setItem(SAVE,JSON.stringify({open,best}));}catch{}
    opt.onScore?.(pts);
   }
  }
  function loop(now:number){
   if(abort.signal.aborted||!core)return;
   const opt=o.current,input=i.current,cut=trial&&!opt.untimedTrial&&opt.hostTimedOut;
   const blocked=document.hidden||opt.paused||cut;
   if(cut&&!ended){core.washi_tick(0,1);ended=true;}
   const master=(!blocked&&!pause&&opt.loud)?opt.getSfxLevel?.()??1:0;
   audio.current?.level(scope&&master>0?1:master);
   if(blocked)interrupt();
   else if(!ended){
    if(last)debt+=Math.min(120,now-last);last=now;
    while(debt>=1000/60&&!ended){
     debt-=1000/60;const g=padMask();if(!g)padBlocked=false;
     let held=padBlocked?0:g;for(const n of input.keys.values())held|=n;for(const n of input.press.values())held|=n;
     const pulse=input.pulse.splice(0).reduce((mask,k)=>mask|k,0);
     step(held|pulse,(held&~prev)|pulse);prev=input.keys.size||input.press.size||g?held:0;
    }
   }
   const m=scene==='field'?readWashi(core):undefined;
   const v={scene,stage,phase:cut?3:m?.phase??0,reason:m?.reason??0,pause,early:m?.event===10};
   const k=Object.values(v).join('/');if(k!==prevView){prevView=k;View(v);}
   const draw=[k,m?.serial,opt.languageMode,opt.palette,open,best].join('/');
   if(draw!==cached){
    cached=draw;const ctx=canvas.current?.getContext('2d');
    if(ctx)drawWashi(ctx,scene,m,stage,open,best,opt.languageMode!=='ENGLISH',opt.palette,pause,cut);
    const el=root.current;
    if(el){
     const values={...m,scene,stage,open,phase:v.phase,pause:+pause,floor:m?.floor.join(''),cut:+cut};
     for(const f of fields)if(values[f]===undefined)el.removeAttribute('data-washi-'+f);
     for(const [key,value] of Object.entries(values))if(value!==undefined)el.setAttribute('data-washi-'+key,String(value));
    }
   }
   raf=requestAnimationFrame(loop);
  }
  void openWashi(coreUrl??files+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;core=c;
   if(trial)setup();
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(s.open)&&s.open>=1&&s.open<=SHEETS)open=s.open;if(Number.isInteger(s.best)&&s.best>=0&&s.best<=520)best=s.best;}catch{}
   ready.current=true;Load('ok');if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(loop);
  }).catch(()=>{if(!abort.signal.aborted)Load('err');});
  return()=>{abort.abort();ready.current=false;interrupt();cancelAnimationFrame(raf);window.removeEventListener('blur',interrupt);document.removeEventListener('visibilitychange',interrupt);};
 },[coreUrl,embedded,trial,attempt,scope]);
 function key(e:KeyboardEvent<HTMLElement>,down:boolean){
  const bit=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!bit||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||(embedded&&bit===MENU)||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();
  if(!down){i.current.keys.delete(e.code);return;}
  if(!canAct()||e.repeat||i.current.keys.has(e.code))return;
  prime();i.current.keys.set(e.code,bit);enqueue(bit);
 }
 function start(e:ReactPointerEvent<HTMLButtonElement>,bit:number){
  if(!canAct()||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);prime();i.current.press.set(e.pointerId,bit);enqueue(bit);i.current.at=performance.now();
 }
 function release(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){
  const v=i.current,n=v.press.get(e.pointerId);v.press.delete(e.pointerId);v.at=performance.now();
  if(cancel&&n!==undefined){const pos=v.pulse.lastIndexOf(n);if(pos>=0)v.pulse.splice(pos,1);}
 }
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(id:keyof typeof copy)=>copy[id][lang];
 const caption=load==='wait'?'loading':load==='err'?'error':view.scene==='title'?'cover':view.scene==='levels'?'choose':view.scene==='complete'?'all':
  view.pause?'paused':view.phase===1?trial?'shortWon':'won':view.phase===2?view.reason===2?'dry':'wall':view.phase===3?'time':view.early?'early':'guide';
 const explanation=t(caption)+(!trial&&view.phase===2?' '+t('again'):'');
 const button=(bit:number,label:string)=><button key={bit} type="button" className={bit===MENU?'arduboy-case-reset':'arduboy-control'} data-washi-control={bit}
  aria-label={label} disabled={load!=='ok'||paused||(hostTimedOut&&!untimedTrial)} onPointerDown={e=>start(e,bit)} onPointerUp={e=>release(e)}
  onPointerCancel={e=>release(e,true)} onLostPointerCapture={e=>release(e,true)}
  onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&canAct()&&performance.now()-i.current.at>360){prime();enqueue(bit);}}}>{bit>=A?label:undefined}</button>;
 const slots:WashiDeviceSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t('lcd')}/>,directions:[button(U,t('u')),button(L,t('l')),button(D,t('d')),button(R,t('r'))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?button(MENU,t('paused')):undefined,native:true,compact:embedded};
 function toggleSound(){
  const value=!loud;Loud(value);o.current.loud=value;try{localStorage.setItem(SFX,value?'1':'0');}catch{}
  if(!value){audio.current?.close();audio.current=null;}else prime();
 }
 return <section className="washi-crease-courier arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1><button type="button" aria-pressed={loud} onClick={toggleSound}>{t('sound')}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{explanation}</figcaption></figure>
  <div className="washi-reader" aria-live="polite">{explanation}</div>
  {load==='err'&&<button type="button" onClick={()=>Retry(x=>x+1)}>{t('retry')}</button>}
  {!embedded&&<footer>LongCat · jaguile6 · <a href={files+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={files+'SOURCE.txt'}>{t('source')}</a> · <a href={files+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default WashiCreaseCourier;
