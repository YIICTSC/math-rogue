import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadBlocks,readBlocks,snapshot,restore,type BlockCore,type BlockView,type BlockSnapshot} from './blocksCore';
import {drawBlocks,type Palette,type Scene} from './blocksDraw';
import './newblocks-atelier-rows.css';
export type NewBlocksDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(n:number)=>void;onBack?:()=>void;renderDevice?:(slots:NewBlocksDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,SAVE='learning-rogue:newblocks-atelier-rows:v1';
const base=import.meta.env.BASE_URL+'arcade/newblocks-atelier-rows/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:B};
const copy={
 title:['ニューブロックス 工房の一列','New Blocks: Atelier Rows','ニューブロックス こうぼうの いちれつ'],
 start:['Aで開始（途中の記録があれば再開）。Bで戻る。','A starts or resumes the saved run. B: Back.','Aで はじめる（つづきが あれば さいかい）。Bで もどる。'],
 full:['左右で落ちる1マスを動かし、下・A・Bで落とす。置くと1点、横一列で20点。天井まで積むと終了。','Move each falling block left/right. Down, A or B drops it. +1 per block, +20 per complete row. Reaching the top ends the run.','ひだり・みぎで うごかし、した・A・Bで おとす。おくと1てん、よこ1れつで20てん。いちばん うえまで つむと おわり。'],
 trial:['左右で1マスを動かし、下・A・Bですぐ落とす。横一列をそろえよう。天井まで積むと失敗。','Move a block left/right; Down, A or B drops it. Clear one full row. Stacking to the top loses.','ひだり・みぎで うごかし、した・A・Bで おとす。よこ1れつを そろえよう。いちばん うえまで つむと しっぱい。'],
 loss:['天井まで積み上がった。Aでもう一度、Bでタイトル。','Stack reached the top. A retries; B returns to title.','いちばん うえまで つんだ。Aで もういちど、Bで タイトル。'],
 score:['得点','Score','とくてん'],rows:['消した列','Rows','けした れつ'],level:['段階','Level','レベル'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],back:['戻る','Back','もどる'],
 lcd:['工房の一列の液晶','Atelier Rows LCD','こうぼうの いちれつの えきしょう'],wait:['工房を準備中','Preparing the atelier','こうぼうを じゅんびちゅう'],error:['工房を読み込めなかった','Could not load the atelier','こうぼうを よみこめなかった'],retry:['再読み込み','Reload','もういちど'],source:['出典','Source','しゅってん'],license:['原典ライセンス','Upstream license','げんてん ライセンス'],build:['ビルド','Build','ビルド'],
}as const;
type Save={best:number;bestLines:number;bestLevel:number;bestPlaced:number;runs:number;run:BlockSnapshot|null};
const blank=():Save=>({best:0,bestLines:0,bestLevel:1,bestPlaced:0,runs:0,run:null});
function readSave():Save{
 try{const q=JSON.parse(localStorage.getItem(SAVE)??'null');if(!q)return blank();
  const n=(v:unknown,max=5000000)=>typeof v==='number'&&Number.isSafeInteger(v)?Math.min(max,Math.max(0,v)):0;
  const a=q.run,valid=!!a&&[a.x,a.y,a.tile,a.score,a.placed,a.lines,a.rng,a.fall,a.age,a.seed].every(Number.isSafeInteger)&&a.x>=0&&a.x<5&&a.y>=0&&a.y<10&&a.tile>=1&&a.tile<=6&&a.score>=0&&a.score<=5000000&&a.placed>=0&&a.placed<=1000000&&a.lines>=0&&a.lines<=200000&&a.rng>=-2147483648&&a.rng<=2147483647&&a.fall>=0&&a.fall<=60&&a.age>=0&&a.age<=2147483646&&a.seed>=-2147483648&&a.seed<=2147483647&&Array.isArray(a.grid)&&a.grid.length===50&&a.grid.every((j:unknown)=>typeof j==='number'&&Number.isInteger(j)&&j>=0&&j<=6);
  return{best:n(q.best),bestLines:n(q.bestLines,200000),bestLevel:Math.max(1,n(q.bestLevel,40001)),bestPlaced:n(q.bestPlaced,1000000),runs:n(q.runs,1000000),run:valid?{x:a.x,y:a.y,tile:a.tile,score:a.score,placed:a.placed,lines:a.lines,rng:a.rng,fall:a.fall,age:a.age,seed:a.seed,grid:[...a.grid]}:null};
 }catch{return blank();}
}
function gamepad(){const p=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed,x=p.axes[0]??0,y=p.axes[1]??0;
 return ((down(14)||x<-.55)?L:0)|((down(15)||x>.55)?R:0)|((down(12)||y<-.55)?U:0)|((down(13)||y>.55)?D:0)|(down(0)?A:0)|((down(1)||down(9))?B:0);}
type Hud={scene:Scene;status:number;reader:string};
export function NewBlocksAtelierRows({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialVariant=0,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,locale=languageMode==='ENGLISH'?'en':languageMode==='HIRAGANA'?'kana':'ja',index=locale==='en'?1:locale==='kana'?2:0;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),invoke=useRef((_bit:number)=>{});
 const [loading,setLoading]=useState<'wait'|'ok'|'error'>('wait'),[retry,again]=useState(0),[hud,setHud]=useState<Hud>({scene:trial?'field':'title',status:0,reader:''});
 const live=useRef({paused,palette,locale:locale as 'ja'|'en'|'kana',index,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore});live.current={paused,palette,locale,index,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore};
 const t=(k:keyof typeof copy)=>copy[k][index];
 useEffect(()=>{
  const abort=new AbortController();let core:BlockCore|undefined,raf=0,last=0,acc=0,oldPad=0,qualified=false,ended=false,hudKey='',drawKey='',saveKey='',reported=0;
  let saved=readSave(),scene:Scene=trial?'field':'title';
  const blocked=()=>live.current.paused||(live.current.hostTimedOut&&!live.current.untimedTrial)||document.hidden;
  const write=()=>{try{localStorage.setItem(SAVE,JSON.stringify(saved))}catch{}};
  function save(v:BlockView,force=false){
   if(trial)return;
   const key=[v.status,v.x,v.y,v.placed,v.lines,v.tile,v.score].join('|');if(key===saveKey&&!force)return;
   saveKey=key;saved={...saved,best:Math.max(saved.best,v.score),bestLines:Math.max(saved.bestLines,v.lines),bestLevel:Math.max(saved.bestLevel,v.level),bestPlaced:Math.max(saved.bestPlaced,v.placed),run:v.status?null:snapshot(v)};write();
  }
  function flush(){if(core&&scene==='field'&&!trial)save(readBlocks(core),true);}
  function update(v?:BlockView){const i=live.current.index,status=v?.status??0,reader=v?copy.score[i]+' '+v.score+' · '+copy.rows[i]+' '+v.lines+' · '+copy.level[i]+' '+v.level:'';
   const key=[scene,status,reader,i].join('|');if(key!==hudKey){hudKey=key;setHud({scene,status,reader});}}
  function begin(allowResume:boolean){
   if(!core)return;scene='field';qualified=ended=false;acc=0;saveKey=drawKey='';let resumed=false;
   if(!trial&&allowResume&&saved.run)resumed=restore(core,saved.run);
   if(!resumed){core.block_begin(Number(trial),trial?trialVariant:saved.runs);if(!trial){saved={...saved,runs:Math.min(1000000,saved.runs+1)};}}
   const v=readBlocks(core);reported=v.score;if(!trial)save(v,true);update(v);
  }
  function result(v:BlockView){
   const o=live.current;
   if(!trial&&v.score!==reported){reported=v.score;o.onScore?.(v.score);}
   if(!trial)save(v);
   if(!v.status||ended)return;ended=true;
   if(trial&&v.status!==3){if(v.status===1){if(!qualified){qualified=true;o.onPlayable?.();}o.onScore?.(v.score);}o.onTrialEnd?.(v.status===1);}
  }
  function action(bit:number){
   if(!core||blocked())return;
   if(scene==='title'){if(bit===A)begin(true);else if(bit===B)live.current.onBack?.();return;}
   const status=core.block_get(0);
   if(status){if(trial)return;if(bit===A)begin(false);else if(bit===B){scene='title';update();}return;}
   const moved=core.block_key(bit);
   if(moved){if(trial&&!qualified){qualified=true;live.current.onPlayable?.();}const v=readBlocks(core);result(v);update(v);}
  }
  invoke.current=action;
  function loop(now:number){
   raf=requestAnimationFrame(loop);if(!core)return;const dt=last?Math.min(100,Math.max(0,now-last)):0;last=now;
   const o=live.current,mask=gamepad(),edge=mask&~oldPad;oldPad=mask;
   if(!blocked()){for(const bit of [L,R,U])if(edge&bit)action(bit);if(edge&(D|A|B))action(edge&D?D:edge&A?A:B);}
   if(trial&&scene==='field'&&o.hostTimedOut&&!o.untimedTrial&&!core.block_get(0)){core.block_tick(1);ended=true;}
   if(scene==='field'&&!blocked()&&!core.block_get(0)){acc+=dt;while(acc>=1000/60){acc-=1000/60;core.block_tick(0);if(core.block_get(0))break;}}else acc=0;
   const view=scene==='field'?readBlocks(core):undefined;if(view)result(view);update(view);
   const k=[scene,o.palette,o.locale,saved.best,saved.run!==null,view?.status,view?.score,view?.x,view?.y,view?.tile,view?.lastClear,view?.grid.join('')].join('|');
   if(k!==drawKey){drawKey=k;const ctx=lcd.current?.getContext('2d');if(ctx)drawBlocks(ctx,{scene,palette:o.palette,locale:o.locale,best:saved.best,hasRun:!!saved.run,view});}
   if(root.current){const el=root.current;el.dataset.blocksScene=scene;el.dataset.blocksLanguage=o.locale;el.dataset.blocksPalette=o.palette;el.dataset.blocksUntimed=String(+o.untimedTrial);el.dataset.blocksLeft='-1';el.dataset.blocksCut=String(+(o.hostTimedOut&&!o.untimedTrial));
    el.dataset.blocksBest=String(saved.best);el.dataset.blocksBestlines=String(saved.bestLines);el.dataset.blocksBestlevel=String(saved.bestLevel);el.dataset.blocksRuns=String(saved.runs);el.dataset.blocksResume=String(+!!saved.run);
    if(view)for(const [k,value] of Object.entries(view))el.setAttribute('data-blocks-'+k.toLowerCase(),Array.isArray(value)?value.join(''):String(value));
   }
  }
  setLoading('wait');update();void loadBlocks(coreUrl??base+'core.wasm',abort.signal).then(c=>{if(abort.signal.aborted)return;core=c;if(trial)begin(false);setLoading('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop);}).catch(()=>{if(!abort.signal.aborted)setLoading('error');});
  const keydown=(e:KeyboardEvent)=>{const bit=keys[e.key]??keys[e.key.toLowerCase()];if(!bit||!core||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
   if(bit===A&&(e.target as HTMLElement)?.tagName==='BUTTON'&&!(e.target as HTMLElement).hasAttribute('data-blocks-control'))return;e.preventDefault();action(bit);};
  window.addEventListener('keydown',keydown);window.addEventListener('pagehide',flush);return()=>{flush();abort.abort();cancelAnimationFrame(raf);invoke.current=()=>{};window.removeEventListener('keydown',keydown);window.removeEventListener('pagehide',flush);};
 },[trial,trialVariant,coreUrl,retry,untimedTrial]);
 function down(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}invoke.current(bit);}
 const btn=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} data-blocks-control={bit} className="arduboy-control" disabled={loading!=='ok'||paused||(hostTimedOut&&!untimedTrial)} onPointerDown={e=>down(e,bit)} onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType))invoke.current(bit);}}>{bit>=A?label:null}</button>;
 const slot:NewBlocksDeviceSlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={lcd}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],native:true,compact:embedded};
 const guide=hud.scene==='title'?'start':!trial&&hud.status===2?'loss':trial?'trial':'full';
 return <section className="newblocks-atelier-rows arduboy-device" tabIndex={0} ref={root} lang={locale==='en'?'en':'ja'} aria-label={t('title')}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3></header>}
 <figure>{renderDevice?renderDevice(slot):<PocketDeviceFrame {...slot}/>}<figcaption>{t(guide)}</figcaption></figure>
 {loading!=='ok'&&<div className="blocks-load" role={loading==='error'?'alert':'status'}>{t(loading==='wait'?'wait':'error')}{loading==='error'&&<button type="button" onClick={()=>again(v=>v+1)}>{t('retry')}</button>}</div>}
 {!embedded&&<footer>NewBlocksOnTheKid · Kevin Bates · <a href={base+'COPYING.txt'} target="_blank" rel="noreferrer">{t('license')}</a> · <a href={base+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={base+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 <span className="blocks-reader" aria-live="polite">{hud.reader}</span></section>;
}
