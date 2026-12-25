import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadReaper,readReaper,type ReaperCore,type ReaperView} from './reaperCore';
import {drawReaper,type Palette,type Scene} from './reaperDraw';
import './banana-reaper-orchard-bell.css';

export type ReaperDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(n:number)=>void;onBack?:()=>void;renderDevice?:(slots:ReaperDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,KEYS=[L,R,U,D,A,B,MENU],MAX=1000000,SAVE='learning-rogue:banana-reaper-orchard-bell:v1';
const base=import.meta.env.BASE_URL+'arcade/banana-reaper-orchard-bell/';
const keymap:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['バナナリーパー 実りの鐘','Banana Reaper: Orchard Bell','バナナリーパー みのりの かね'],
 start:['Aで園を選ぶ。Bで戻る。','A selects orchards. B returns.','Aで えんを えらぶ。Bで もどる。'],
 select:['十字で園を選びAで開始。途中の園は続きから。','Choose an orchard with D-pad. A starts or resumes.','じゅうじで えんを えらぶ。Aで はじめる。つづきからも あそべる。'],
 full:['十字で木を選ぶ。適期のバナナをAで収穫（+3）、未熟だと−2。早採り3回で失敗。Bで観察、MENUで園一覧。','D-pad selects the tree; A picks ripe bananas (+3). Picking unripe costs 2; three early picks loses. B checks growth, MENU returns.','じゅうじで きを えらぶ。たべごろで A（+3）。はやどりは −2、3かいで しっぱい。Bで かんさつ。MENUで えらぶ。'],
 trial:['十字で木を選びAで収穫。適期5房以上・15点を目指す。早採り−2、3回で失敗。Bで観察。','D-pad to select a tree, A to pick. At least five ripe bunches and 15 points. Early picks cost 2; three loses. B checks growth.','じゅうじで きを えらぶ。Aで とる。たべごろを 5ふさ いじょう、15てん。はやどりは −2、3かいで しっぱい。Bで かんさつ。'],
 win:['収穫便完了！ Aで次、Bで園一覧。','Harvest clear! A next; B selects.','しゅうかく クリア！ Aで つぎ、Bで えらぶ。'],
 loss:['早採り3回。Aで再挑戦、Bで選択。','Three early picks. A retries; B selects.','はやどり 3かい。Aで もういちど、Bで えらぶ。'],
 score:['点数','Score','てんすう'],ripe:['適期','Ripe','たべごろ'],early:['早採り','Early picks','はやどり'],phase:['育成,未熟,適期,過熟','Rest,Growing,Ripe,Late','まつ,まだ,たべごろ,おそい'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],back:['戻る','Back','もどる'],
 lcd:['実りの鐘の液晶','Orchard Bell LCD','みのりの かねの えきしょう'],wait:['園を準備中','Preparing the orchard','えんを じゅんびちゅう'],error:['園を読み込めなかった','Could not load the orchard','えんを よみこめなかった'],reload:['再読み込み','Reload','もういちど'],source:['出典','Source','しゅってん'],license:['原典ライセンス','Upstream license','げんてん ライセンス'],build:['ビルド','Build','ビルド']
} as const;
type Run={stage:number;commands:[number,number][]};type Save={open:number;best:number;scores:number[];draft:Run|null};
const blank=():Save=>({open:1,best:0,scores:Array(8).fill(0),draft:null});
function readSave():Save{
 try{const q=JSON.parse(localStorage.getItem(SAVE)??'null');if(!q||!Array.isArray(q.scores))return blank();
  const n=(v:unknown,max=10000000)=>typeof v==='number'&&Number.isSafeInteger(v)?Math.min(max,Math.max(0,v)):0;
  const scores=Array.from({length:8},(_,i)=>n(q.scores[i])),open=Math.max(1,n(q.open,8)),stage=q.draft?.stage,r=q.draft?.commands;
  let total=0;const ok=Number.isInteger(stage)&&stage>=0&&stage<open&&Array.isArray(r)&&r.length>0&&r.length<=MAX&&r.every((v:unknown)=>Array.isArray(v)&&v.length===2&&Number.isInteger(v[0])&&v[0]>=0&&v[0]<=63&&Number.isInteger(v[1])&&v[1]>0&&(total+=v[1])<=MAX);
  return {open,best:Math.max(n(q.best),...scores),scores,draft:ok?{stage,commands:r.map((a:[number,number])=>[a[0],a[1]])}:null};
 }catch{return blank();}
}
function gamepad(){const p=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed,x=p.axes[0]??0,y=p.axes[1]??0;
 return ((down(14)||x<-.55)?L:0)|((down(15)||x>.55)?R:0)|((down(12)||y<-.55)?U:0)|((down(13)||y>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);}
type Hud={scene:Scene;status:number;reader:string};
export function BananaReaperOrchardBell({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialVariant=0,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,locale=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pulse:0}),invoke=useRef<(bit:number)=>boolean>(()=>false),flush=useRef(()=>{});
 const [loading,setLoading]=useState<'wait'|'ok'|'error'>('wait'),[retry,again]=useState(0),[hud,setHud]=useState<Hud>({scene:trial?'field':'title',status:0,reader:''});
 const live=useRef({paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore});live.current={paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore};
 const t=(k:keyof typeof copy)=>copy[k][locale];
 function wipe(){input.current.keys.clear();input.current.touch.clear();input.current.pulse=0;}
 useEffect(()=>{
  let core:ReaperCore|undefined,raf=0,last=0,acc=0,oldPad=0,qualified=false,ended=false,hudKey='',drawKey='',frames=0,padGate=false;
  let saved=readSave(),selected=saved.draft?.stage??0,scene:Scene=trial?'field':'title',commands:[number,number][]=[];
  const abort=new AbortController(),blocked=()=>live.current.paused||(live.current.hostTimedOut&&!live.current.untimedTrial)||document.hidden;
  const write=()=>{try{localStorage.setItem(SAVE,JSON.stringify(saved))}catch{}};
  function remember(){if(!trial&&scene==='field'&&core&&!core.reaper_get(0)){saved={...saved,draft:frames>0&&frames<=MAX?{stage:selected,commands:commands.map(a=>[...a]as[number,number])}:null};write();}}
  flush.current=remember;
  function update(v?:ReaperView){const i=live.current.locale,status=v?.status??0,reader=v?copy.score[i]+' '+v.score+'/'+v.target+' · '+copy.ripe[i]+' '+v.ripe+'/'+v.goal+' · '+copy.early[i]+' '+v.early+'/'+v.mistakeLimit+' · '+(v.cursor+1)+' '+copy.phase[i].split(',')[v.plots[v.cursor][0]]:'';
   const k=[scene,status,reader,i].join('|');if(k!==hudKey){hudKey=k;setHud({scene,status,reader});}}
  function begin(resume:boolean){
   if(!core)return;scene='field';qualified=ended=false;acc=frames=0;commands=[];wipe();padGate=!!(gamepad()&63);
   core.reaper_begin(Number(trial),selected,trial?trialVariant:selected);
   if(!trial&&resume&&saved.draft?.stage===selected){
    const history=saved.draft.commands;
    for(const [mask,n] of history){if(core.reaper_get(0))break;for(let j=0;j<n&&!core.reaper_get(0);j++){core.reaper_tick(mask,0);frames++;}commands.push([mask,n]);}
    if(core.reaper_get(0)){frames=0;commands=[];core.reaper_begin(0,selected,selected);}
   }
   if(!trial)remember();drawKey='';update(readReaper(core));
  }
  function finish(v:ReaperView){
   if(!v.status||ended)return;ended=true;if(v.status===3)return;
   const o=live.current;if(trial){if(v.status===1){if(!qualified){qualified=true;o.onPlayable?.();}o.onScore?.(v.score);}o.onTrialEnd?.(v.status===1);return;}
   const scores=[...saved.scores];if(v.status===1){scores[selected]=Math.max(scores[selected],v.score);saved={...saved,open:Math.max(saved.open,Math.min(8,selected+2))};}
   saved={...saved,best:Math.max(saved.best,v.score),scores,draft:null};commands=[];frames=0;write();o.onScore?.(Math.max(0,v.score));
  }
  function route(bit:number){
   if(!core||blocked())return false;
   if(scene==='title'){if(bit===A){scene='select';update();}else if(bit===B||bit===MENU)live.current.onBack?.();return false;}
   if(scene==='select'){
    if(bit===L||bit===U)selected=(selected+(bit===U?4:7))%8;else if(bit===R||bit===D)selected=(selected+(bit===D?4:1))%8;
    else if(bit===A&&selected<saved.open)begin(true);else if(bit===B||bit===MENU){scene='title';update();}return false;
   }
   const status=core.reaper_get(0);
   if(status){if(trial)return false;if(bit===A){if(status===1){if(selected===7){scene='select';update();return false;}selected++;}begin(false);}else if(bit===B||bit===MENU){scene='select';update();wipe();}return false;}
   if(bit===MENU&&!trial){remember();scene='select';update();wipe();return false;}
   return bit===L||bit===R||bit===U||bit===D||bit===A||bit===B;
  }
  invoke.current=route;
  function tick(mask:number){
   if(!core)return false;core.reaper_tick(mask,0);frames++;
   if(!trial&&frames<=MAX){const last=commands.at(-1);if(last&&last[0]===mask)last[1]++;else commands.push([mask,1]);}
   if(trial&&!qualified&&core.reaper_get(13)>0){qualified=true;live.current.onPlayable?.();}
   if(core.reaper_get(0)){finish(readReaper(core));return false;}if(!trial&&frames%60===0)remember();return true;
  }
  function loop(now:number){
   raf=requestAnimationFrame(loop);if(!core)return;const dt=last?Math.min(100,Math.max(0,now-last)):0;last=now;
   const o=live.current,raw=gamepad(),edge=raw&~oldPad;oldPad=raw;if(!(raw&63))padGate=false;
   if(!blocked())for(const bit of KEYS)if(edge&bit&&(scene!=='field'||bit===MENU||core.reaper_get(0)))route(bit);
   const mask=padGate?0:raw;
   if(trial&&scene==='field'&&o.hostTimedOut&&!o.untimedTrial&&!core.reaper_get(0)){core.reaper_tick(0,1);ended=true;wipe();}
   if(scene==='field'&&!blocked()&&!core.reaper_get(0)){acc+=dt;while(acc>=1000/60){acc-=1000/60;let bits=mask|input.current.pulse;for(const b of input.current.keys.values())bits|=b;for(const b of input.current.touch.values())bits|=b;input.current.pulse=0;if(!tick(bits&63))break;}}
   else {acc=0;if(blocked())wipe();}
   const view=scene==='field'?readReaper(core):undefined;update(view);
   const sig=[scene,selected,saved.open,saved.best,saved.draft?.stage,saved.scores.join(','),o.palette,o.locale,view?.age,view?.status].join('|');
   if(sig!==drawKey){drawKey=sig;const ctx=lcd.current?.getContext('2d');if(ctx)drawReaper(ctx,{scene,palette:o.palette,locale:o.locale,selected,open:saved.open,best:saved.best,scores:saved.scores,resume:saved.draft?.stage??-1,view});}
   if(root.current){const el=root.current;el.dataset.reaperScene=scene;el.dataset.reaperSelected=String(selected);el.dataset.reaperOpen=String(saved.open);el.dataset.reaperBest=String(saved.best);el.dataset.reaperScores=saved.scores.join(',');el.dataset.reaperSolved=String(saved.scores.filter(Boolean).length);el.dataset.reaperResume=String(saved.draft?.stage??-1);
    el.dataset.reaperLanguage=['ja','en','kana'][o.locale];el.dataset.reaperPalette=o.palette;el.dataset.reaperUntimed=String(+o.untimedTrial);el.dataset.reaperLeft='-1';el.dataset.reaperCut=String(+(o.hostTimedOut&&!o.untimedTrial));
    if(view)for(const [k,value] of Object.entries(view))el.setAttribute('data-reaper-'+k.toLowerCase(),Array.isArray(value)?value.map(c=>c.join(',')).join(';'):String(value));
   }
  }
  setLoading('wait');update();void loadReaper(coreUrl??base+'core.wasm',abort.signal).then(c=>{if(abort.signal.aborted)return;core=c;if(trial)begin(false);setLoading('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop);}).catch(()=>{if(!abort.signal.aborted)setLoading('error');});
  function keydown(e:KeyboardEvent){const bit=keymap[e.key]??keymap[e.key.toLowerCase()];if(!bit||!core||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
   if(bit===A&&(e.target as HTMLElement)?.tagName==='BUTTON'&&!(e.target as HTMLElement).hasAttribute('data-reaper-control'))return;e.preventDefault();if(route(bit)){input.current.keys.set(e.key,bit);input.current.pulse|=bit;}}
  function keyup(e:KeyboardEvent){input.current.keys.delete(e.key);remember();}
  const blur=()=>{wipe();remember();};window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);window.addEventListener('pagehide',blur);document.addEventListener('visibilitychange',blur);
  return()=>{remember();abort.abort();cancelAnimationFrame(raf);invoke.current=()=>false;flush.current=()=>{};wipe();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);window.removeEventListener('pagehide',blur);document.removeEventListener('visibilitychange',blur);};
 },[trial,trialVariant,coreUrl,retry,untimedTrial]);
 function down(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}if(invoke.current(bit)){input.current.touch.set(e.pointerId,bit);input.current.pulse|=bit;}}
 function up(e:Touch<HTMLButtonElement>,cancel=false){const i=input.current,k=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);if(cancel&&k!==undefined&&!Array.from(i.touch.values()).includes(k)&&!Array.from(i.keys.values()).includes(k))i.pulse&=~k;flush.current();}
 const btn=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} data-reaper-control={bit} className={bit===MENU?'arduboy-case-reset':'arduboy-control'} disabled={loading!=='ok'||paused||(hostTimedOut&&!untimedTrial)} onPointerDown={e=>down(e,bit)} onPointerUp={e=>up(e)} onPointerCancel={e=>up(e,true)} onLostPointerCapture={e=>up(e,true)} onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&invoke.current(bit))input.current.pulse|=bit;}}>{bit>=A?label:null}</button>;
 const slot:ReaperDeviceSlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={lcd}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&hud.scene==='field'&&!hud.status?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 const guide=hud.scene==='title'?'start':hud.scene==='select'?'select':!trial&&hud.status===1?'win':!trial&&hud.status===2?'loss':trial?'trial':'full';
 return <section className="banana-reaper-orchard-bell arduboy-device" tabIndex={0} ref={root} lang={locale===1?'en':'ja'} aria-label={t('title')}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3></header>}
 <figure>{renderDevice?renderDevice(slot):<PocketDeviceFrame {...slot}/>}<figcaption>{t(guide)}</figcaption></figure>
 {loading!=='ok'&&<div className="reaper-load" role={loading==='error'?'alert':'status'}>{t(loading==='wait'?'wait':'error')}{loading==='error'&&<button type="button" onClick={()=>again(v=>v+1)}>{t('reload')}</button>}</div>}
 {!embedded&&<footer>BananaReaper · poevoid · <a href={base+'COPYING.txt'} target="_blank" rel="noreferrer">{t('license')}</a> (GPLv3 upstream) · <a href={base+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={base+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 <span className="reaper-reader" aria-live="polite">{hud.reader}</span></section>;
}
export default BananaReaperOrchardBell;
