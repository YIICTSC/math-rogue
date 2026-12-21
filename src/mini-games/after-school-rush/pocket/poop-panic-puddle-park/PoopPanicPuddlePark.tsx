import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {loadPark,PARK_LEVELS,parkFrame,type ParkCore} from './parkCore';
import {drawPark,type ParkPalette,type ParkScene} from './parkVisual';
import {ParkSound} from './parkSound';
import './puddle-park.css';

const text={
 title:['プープパニック','Poop Panic','プープパニック'],
 edition:['学ロ・どうぶつ広場のおそうじ当番','Learning Rogue: Puddle Park Crew','がくロ・どうぶつひろばの おそうじとうばん'],
 cover:['どうぶつ広場のおそうじ係。紙や羽を片づけて、広場を気持ちよくしよう。','Join the animal-park clean-up crew. Clear stray scraps and feathers to keep the park welcoming.','どうぶつひろばの おそうじがかり。かみや はねを かたづけて、ひろばを きれいに しよう。'],
 select:['左右で広場を選び、Aで始める。Bでタイトルに戻る。','Choose a park with Left/Right. A starts, B returns.','ひだり・みぎで ひろばを えらぶ。Aで はじめる。Bで もどる。'],
 yard:['十字キーで近づけば自動でおそうじ。片づけ目標を達成して、混みすぎずに時間いっぱい保とう。','Move close with the D-pad for automatic pickup. Reach the cleanup goal and keep the park from getting overcrowded until time is up.','じゅうじキーで そばへ いくと、おそうじ。めあての かずを かたづけ、じかんまで ちらかりを ふやさない。'],
 rules:['白い印のある紙・羽・麦わらがおそうじの目印。Bで説明を閉じる。','Scraps, feathers and straw bundles have a bright mark. B closes the instructions.','しろい しるしの かみ・はね・むぎわらが めじるし。Bで せつめいを とじる。'],
 untimedRules:['白い印が目印。ごみがたまりすぎる前に拾おう。Bで閉じる。','Look for bright markers. Collect litter before it piles up. B closes.','しろい しるしが めじるし。ごみが たまるまえに ひろおう。Bで とじる。'],
 shortRules:['白い印が目印。説明中も時計は進みます。Bで閉じる。','Look for bright markers. The clock continues here. B closes.','しろい しるしが めじるし。せつめいちゅうも とけいは すすむ。Bで とじる。'],
 clear:['広場がきれいになりました！ Aで次の広場、Bで一覧。','The park is clean! A goes to the next park, B opens the map.','ひろばが きれいに なった！ Aで つぎ、Bで いちらん。'],
 crowd:['残った物が増えすぎました。Aで再挑戦、Bで広場一覧。','There are too many scraps. A retries, B opens the map.','のこった ものが ふえすぎた。Aで さいちょうせん、Bで いちらん。'],
 time:['あと少し。目標数まで届きませんでした。Aで再挑戦、Bで一覧。','So close! You did not reach the goal. A retries, B opens the map.','あとすこし。めあての かずに とどかなかった。Aで さいちょうせん、Bで いちらん。'],
 all:['全部の広場をきれいにしました！ AかBで一覧に戻る。','You cared for every park! Press A or B to return.','ぜんぶの ひろばを きれいに した！ Aか Bで いちらんに もどる。'],
 shortClear:['おそうじできました！','The park is clean!','おそうじできた！'],
 shortLoss:['もう少しで片づきました。','Almost tidy this time.','もうすこしで かたづいた。'],
 paused:['一時停止中。MENUかEscで再開。','Paused. MENU or Esc resumes.','やすみ。MENUか Escで さいかい。'],
 loading:['広場を準備中…','Preparing the park…','ひろばを じゅんびちゅう…'],
 error:['広場を読み込めませんでした。','Could not load the park.','ひろばを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'], back:['戻る','Back','もどる'], source:['出典','Source notice','しゅってん'], rulesLink:['原作コード','Original rules','げんさく コード'], build:['ビルド手順','Build instructions','ビルドてじゅん'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],menu:['メニュー','Menu','メニュー'],
 image:['どうぶつ広場のゲーム画面','Animal park gameplay','どうぶつひろばの ゲームがめん']
} as const;
const yards=[
 ['春の花壇','Spring Beds','はるの かだん'],['雨上がりの橋','After-rain Bridge','あめあがりの はし'],
 ['落ち葉の小道','Leaf Walk','おちばの こみち'],['おひさま休憩所','Sunny Rest','おひさま きゅうけいじょ'],
 ['夕方の池','Evening Pond','ゆうがたの いけ'],['みんなの広場','Common Green','みんなの ひろば']
] as const;
export const PUDDLE_PARK_SAVE='learning-rogue:poop-panic-puddle-park:v1';
const URL_ROOT='arcade/poop-panic-puddle-park/';
const UPSTREAM='https://github.com/inajob/poop-panic/blob/c0c44a89c897e1c7ab9026c7db74ef9a1bc51d84/poop-panic/poop-panic.ino#L393-L450';
const keyMap:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,Escape:64,p:64};
const asset=(name:string)=>new URL(URL_ROOT+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type ParkSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={languageMode?:LanguageMode;palette?:ParkPalette;embedded?:boolean;untimedTrial?:boolean;paused?:boolean;coreUrl?:string;renderDevice?:(slots:ParkSlots)=>ReactNode;
 getSfxLevel?:()=>number;onBack?:()=>void;onScore?:(score:number)=>void;onPlayable?:()=>void;onTrialEnd?:(success:boolean)=>void;onNativePause?:()=>void;};
type Header={scene:ParkScene;level:number;phase:number;paused:boolean;help:boolean;clearedAll:boolean;clean:number;goal:number;pending:number};
const INIT:Header={scene:'cover',level:0,phase:0,paused:false,help:false,clearedAll:false,clean:0,goal:0,pending:0};
function padBits(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(item=>item?.connected);
  if(!g)return 0;const [x=0,y=0]=g.axes;
  return (g.buttons[14]?.pressed||x<-.4?1:0)|(g.buttons[15]?.pressed||x>.4?2:0)|(g.buttons[12]?.pressed||y<-.4?4:0)|(g.buttons[13]?.pressed||y>.4?8:0)|
   (g.buttons[0]?.pressed?16:0)|(g.buttons[1]?.pressed?32:0)|(g.buttons[9]?.pressed?64:0);
 }catch{return 0;}
}
export function PoopPanicPuddlePark({
 languageMode='JAPANESE',palette='pocket',embedded=false,untimedTrial=false,paused=false,coreUrl,renderDevice,getSfxLevel,onBack,onScore,onPlayable,onTrialEnd,onNativePause,
}:Props){
 const brief=embedded&&Boolean(onTrialEnd),host=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const current=useRef({languageMode,palette,paused,getSfxLevel,onScore,onPlayable,onTrialEnd,onNativePause});
 current.current={languageMode,palette,paused,getSfxLevel,onScore,onPlayable,onTrialEnd,onNativePause};
 const controls=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pulse:0});
 const ready=useRef(false),lastPointer=useRef(-500),scope=usePocketNativeAudio(),audio=useRef<ParkSound|undefined>(undefined);
 const clear=()=>{controls.current.keys.clear();controls.current.touch.clear();controls.current.pulse=0;};
 const wake=()=>{if((current.current.getSfxLevel?.()??1)>0){audio.current??=new ParkSound(scope);audio.current.wake();}};
 const [screen,setScreen]=useState(INIT),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>()=>{audio.current?.close();audio.current=undefined;},[scope]);
 useEffect(()=>{
  let scene:ParkScene=brief?'yard':'cover',level=0,unlocked=1,best=0,stamp='',canvasStamp='',frame=0;
  let time=0,bank=0,previous=0,requireNeutral=true,localPause=false,help=false,clearedAll=false,registered=false,result=false,notes=0;
  const abort=new AbortController();
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  ready.current=false;clear();setScreen(INIT);setLoading(true);setFailed(false);
  function reset(){clear();time=bank=previous=0;requireNeutral=true;}
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
  function begin(core:ParkCore){
   core.cp_begin(level,brief&&untimedTrial?2:Number(brief));scene='yard';help=localPause=registered=result=clearedAll=false;notes=0;clear();
  }
  function tickControls(core:ParkCore,mask:number,fresh:number){
   const phase=core.cp_get(0);
   if(scene==='cover'){if(fresh&16)scene='select';return;}
   if(scene==='select'){
    if(fresh&(1|4))level=Math.max(0,level-1);
    else if(fresh&(2|8))level=Math.min(unlocked-1,level+1);
    else if(fresh&16)begin(core);else if(fresh&32)scene='cover';
    return;
   }
   if(clearedAll){if(fresh&(16|32)){scene='select';clearedAll=false;}return;}
   if(!brief&&phase!==0){
    if(fresh&32)scene='select';
    else if(fresh&16){if(phase===1){if(level===PARK_LEVELS-1)clearedAll=true;else{++level;begin(core);}}else begin(core);}
    return;
   }
   if(fresh&64){
    if(embedded)current.current.onNativePause?.();else localPause=!localPause;
    return;
   }
   if(localPause)return;
   if(fresh&32){help=!help;return;}
   // The short run must never gain time by holding its instruction card open.
   if(!result){if(!help)core.cp_tick(mask&15);else if(brief)core.cp_tick(0);}
  }
  function tick(core:ParkCore,ms:number){
   if(abort.signal.aborted)return;
   const opts=current.current,active=controls.current;
   if(document.hidden||opts.paused)reset();
   else{
    if(time)bank+=Math.min(135,ms-time);time=ms;
    while(bank>=1000/60){
     bank-=1000/60;
     const pad=padBits();if(!pad)requireNeutral=false;
     const mask=[...active.keys.values(),...active.touch.values(),active.pulse,requireNeutral?0:pad].reduce((a,b)=>a|b,0);
     const fresh=(mask&~previous)|active.pulse;previous=mask;active.pulse=0;
     if(!brief||!result)tickControls(core,mask,fresh);
    }
   }
   const f=parkFrame(core),allow=()=>!current.current.paused&&!localPause&&!help&&ready.current;
   if(scene==='yard'){
    if(f.event!==notes){
     const kind=f.items.find(item=>!item.live&&item.x===f.lastX&&item.y===f.lastY)?.kind;
     notes=f.event;
     audio.current?.cue(kind===2?'straw':kind===1?'feather':'paper',opts.getSfxLevel?.()??1,allow);
    }
    if(f.qualified&&!registered){registered=true;opts.onPlayable?.();}
    if(f.phase!==0&&!result){
     result=true;const won=f.phase===1;
     audio.current?.cue(won?'complete':'notice',opts.getSfxLevel?.()??1,allow);
     if(won){opts.onScore?.(f.score);if(!brief){
      unlocked=Math.min(PARK_LEVELS,Math.max(unlocked,level+2));best=Math.max(best,f.score);
      try{localStorage.setItem(PUDDLE_PARK_SAVE,JSON.stringify({unlocked,best}));}catch{/* session only */}
     }}
     if(brief)opts.onTrialEnd?.(won);
    }
   }
   const next={scene,level,phase:f.phase,paused:localPause,help,clearedAll,clean:f.clean,goal:f.goal,pending:f.pending};
   const sig=JSON.stringify(next);if(sig!==stamp){stamp=sig;setScreen(next);}
   const visual=[sig,opts.languageMode,opts.palette,unlocked,scene==='yard'?f.tick:0].join('/');
   if(visual!==canvasStamp){
    canvasStamp=visual;const context=lcd.current?.getContext('2d');
    if(context)drawPark(context,scene,f,level,unlocked,localPause,help,opts.palette,opts.languageMode!=='ENGLISH',reduce);
    const fields={scene,level,unlocked,phase:f.phase,tick:f.tick,limit:f.limit,x:f.x,y:f.y,goal:f.goal,pending:f.pending,cap:f.cap,clean:f.clean,spawned:f.spawned,steps:f.steps,
     qualified:f.qualified,score:f.score,chain:f.chain,peak:f.peak,brief:f.brief,paused:+localPause,help:+help,
     items:f.items.filter(item=>item.live).map(item=>[item.x,item.y,item.kind].join(',')).join(';')};
    for(const [k,value] of Object.entries(fields)){const name='data-park-'+k;if(host.current?.getAttribute(name)!==String(value))host.current?.setAttribute(name,String(value));}
   }
   frame=requestAnimationFrame(ms=>tick(core,ms));
  }
  void loadPark(coreUrl??asset('core.wasm'),abort.signal).then(core=>{
   if(abort.signal.aborted)return;
   if(brief)begin(core);
   else{
    core.cp_begin(0,0);
    try{
     const existing=JSON.parse(localStorage.getItem(PUDDLE_PARK_SAVE)??'{}');
     if(Number.isInteger(existing.unlocked)&&existing.unlocked>=1&&existing.unlocked<=PARK_LEVELS)unlocked=existing.unlocked;
     if(Number.isSafeInteger(existing.best)&&existing.best>=0)best=existing.best;
    }catch{/* Fresh file. */}
   }
   ready.current=true;setLoading(false);focusPocketCabinet(host.current);
   frame=requestAnimationFrame(ms=>tick(core,ms));
  }).catch(()=>{if(!abort.signal.aborted){setLoading(false);setFailed(true);}});
  return()=>{abort.abort();cancelAnimationFrame(frame);ready.current=false;reset();window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);};
 },[brief,coreUrl,embedded,untimedTrial,retry]);
 const t=(copy:readonly [string,string,string])=>copy[languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0];
 function keys(e:KeyboardEvent<HTMLElement>,down:boolean){
  const bit=keyMap[e.key.length===1?e.key.toLowerCase():e.key];
  if(!bit||e.metaKey||e.altKey||e.ctrlKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();if(!down){controls.current.keys.delete(e.code);return;}
  if(!ready.current||paused||e.repeat)return;
  wake();controls.current.keys.set(e.code,bit);controls.current.pulse|=bit;
 }
 const press=(e:PointerEvent<HTMLButtonElement>,bit:number)=>{
  if(!ready.current||paused||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);lastPointer.current=performance.now();wake();
  controls.current.touch.set(e.pointerId,bit);controls.current.pulse|=bit;
 };
 const release=(e:PointerEvent<HTMLButtonElement>)=>controls.current.touch.delete(e.pointerId);
 const button=(bit:number,label:string)=><button type="button" key={bit} className={bit===64?'arduboy-case-reset':'arduboy-control'}
  data-park-control={bit} aria-label={label} disabled={loading||failed||paused}
  onPointerDown={e=>press(e,bit)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
  onClick={e=>{if(!e.detail&&!paused&&ready.current&&performance.now()-lastPointer.current>375){wake();controls.current.pulse|=bit;}}}>{bit>=16?label:null}</button>;
 const caption=failed?text.error:loading?text.loading:screen.scene==='cover'?text.cover:screen.scene==='select'?text.select:screen.clearedAll?text.all:screen.paused?text.paused:screen.help?(brief?(untimedTrial?text.untimedRules:text.shortRules):text.rules):
  screen.phase===1?(brief?text.shortClear:text.clear):screen.phase===2?(brief?text.shortLoss:text.crowd):screen.phase===3?(brief?text.shortLoss:text.time):text.yard;
 const label=t(text.image)+(screen.scene==='yard'?' '+screen.clean+' / '+screen.goal:'');
 const slots:ParkSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={label}/>,directions:[button(4,t(text.up)),button(1,t(text.left)),button(8,t(text.down)),button(2,t(text.right))],actions:[button(16,'A'),button(32,'B')],
   menu:!embedded&&screen.scene==='yard'&&screen.phase===0?button(64,t(text.menu)):undefined,compact:embedded,native:true};
 return <section ref={host} className="poop-panic-puddle-park arduboy-device" aria-label={t(text.title)} data-park-ready={!loading&&!failed} lang={languageMode==='ENGLISH'?'en':'ja'} tabIndex={0}
  onKeyDown={e=>keys(e,true)} onKeyUp={e=>keys(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(text.back)}</button>}<h1>{t(text.title)}<small>{t(text.edition)}</small></h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>
    {!loading&&!failed&&screen.scene==='select'&&<strong>{t(yards[screen.level])} · </strong>}{t(caption)}
  </figcaption></figure>
  {failed&&<button type="button" onClick={()=>setRetry(x=>x+1)}>{t(text.retry)}</button>}
  {!embedded&&<footer>Poop Panic © inajob · <a href={asset('COPYING.txt')} target="_blank" rel="noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noreferrer">{t(text.source)}</a>{' · '}
   <a href={UPSTREAM} target="_blank" rel="noreferrer">{t(text.rulesLink)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noreferrer">{t(text.build)}</a></footer>}
 </section>;
}
export default PoopPanicPuddlePark;
