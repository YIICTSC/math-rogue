import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type ReactNode,type PointerEvent,type KeyboardEvent} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {MosaicPhase,MOSAIC_ROOMS,readMosaic,loadMosaic,type MosaicCore,type MosaicInk} from './mosaicCore';
import {drawMosaic,type MosaicScene} from './mosaicVisual';
import {MosaicAudio,playCabinetEffect} from './mosaicAudio';
import { usePocketEffects } from '../pocketSound';
import { TILES_MOSAIC_KEY } from '../licensedEntries';
import './mosaic.css';

const C={
 title:['タイル・モザイク','Tiles Mosaic','タイル・モザイク'],edition:['学ロ・色ガラス工房','Learning Rogue: Glass Workshop','がくロ・いろガラス こうぼう'],
 cover:['Aで工房へ。横と縦の列をガラスでそろえよう。','A enters the workshop. Fill rows and columns with glass.','Aで こうぼうへ。たてと よこの れつを そろえよう。'],
 selection:['左右で作品を選び、Aで開始。エンドレスは全作品クリア後。','Left/right selects a mosaic; A starts. Finish all mosaics for Endless.','ひだり・みぎで さくひんを えらび、Aで はじめる。ぜんぶ クリアで エンドレス。'],
 board:['Aで選んで運び、もう一度Aで置く。Bで戻す。棚のBは残り回数を使って交換。','A lifts, D-pad moves, A stamps. B returns it. B on the shelf spends a refill.','Aで とる。じゅうじキーで うごかし、Aで おく。Bで もどす。たなの Bは こうかん。'],
 trial:['縦と横をそろえよう。棚でA、移動後にもう一度Aで置く。','Fill a row and a column. A lifts, the D-pad moves, and A stamps.','たてと よこを そろえよう。Aで とり、うごかして Aで おく。'],
 clear:['完成！ Aで次の作品、Bで選択へ。','Complete! A opens the next mosaic; B returns.','かんせい！ Aで つぎ、Bで えらびなおす。'],
 trialClear:['完成！','Complete!','かんせい！'],trialLost:['今回は完成しなかった。','Mosaic unfinished.','こんかいは かんせい しなかった。'],
 lost:['材料の交換回数を使い切った。Aで選択、Bで再挑戦。','No refills left. A selects a mosaic; B retries.','こうかんを つかいきった。Aで えらぶ、Bで さいちょうせん。'],
 overlap:['重なるので置けません。材料は棚に戻りました。','Tiles overlap. The piece has been returned to the shelf.','かさなって おけないよ。ガラスは たなに もどった。'],
 paused:['一時停止。メニューまたは Esc で再開。','Paused. Menu or Esc resumes.','いちじていし。メニューか Escで さいかい。'],
 end:['工房の全作品が完成！ エンドレスにも挑戦できます。','All mosaics are complete! Endless is now open.','ぜんぶ かんせい！ エンドレスで あそべるよ。'],
 load:['工房を読み込み中…','Loading the workshop…','こうぼうを よみこみちゅう…'],
 fail:['工房を読み込めませんでした。','The workshop could not load.','こうぼうを よみこめなかった。'],
 retry:['再読み込み','Retry','よみなおす'],display:['色ガラスの盤面と3つの材料','Mosaic board with a three-piece tray','いろガラスの ばんめんと 3つの ざいりょう'],
 back:['戻る','Back','もどる'],music:['音楽','Music','おんがく'],menu:['メニュー','Menu','メニュー'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 source:['出典','Source notice','しゅってん'],build:['ビルド手順','Build instructions','ビルドの てじゅん'],original:['原作コード','Original rules','げんさく コード'],
} as const;
const rooms=[
 ['横の光','Horizontal Light','よこの ひかり'],['縦の光','Vertical Light','たての ひかり'],['交差する窓','Crossing Window','こうさする まど'],
 ['朝の二重窓','Dawn Double Window','あさの にじゅうまど'],['銀の双柱','Silver Twin Columns','ぎんの そうちゅう'],['風見十字','Weather Vane Cross','かざみ じゅうじ'],
 ['蜜の道','Honey Path','みつの みち'],['虹の大窓','Grand Rainbow Window','にじの おおまど'],['エンドレス','Endless','エンドレス'],
] as const;
const asset=(name:string)=>new URL('arcade/tiles-mosaic/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const original='https://github.com/FrankVanDeVen/Tiles/blob/7dfa3c47285159f1010542da45de5fa33306d525/Tiles.ino';
const STORE='learning-rogue:tiles-mosaic:v1';
const L=1,R=2,U=3,D=4,A=5,B=6,P=7;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,Escape:P,p:P};
export type TileMosaicSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={languageMode?:LanguageMode;palette?:MosaicInk;embedded?:boolean;paused?:boolean;coreUrl?:string;renderDevice?:(slots:TileMosaicSlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
type View={scene:MosaicScene;stage:number;unlocked:number;phase:number;paused:boolean;invalid:boolean};
const initial:View={scene:'cover',stage:0,unlocked:1,phase:0,paused:false,invalid:false};
function pad(){
 try{const g=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);if(!g)return 0;
 return g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:
 g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:g.buttons[0]?.pressed?A:g.buttons[1]?.pressed?B:g.buttons[9]?.pressed?P:0;
 }catch{return 0;}
}
export function TilesMosaicPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd,body=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),queue=useRef<number[]>([]);
 const audio=useRef<MosaicAudio|null>(null),active=useRef(false),ended=useRef(false),clearKeys=useRef<()=>void>(()=>{}),lastPointer=useRef({m:0,t:-1000});
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const [view,viewSet]=useState(initial),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[retry,retrySet]=useState(0),[music,setMusic]=useState(false);
 const effects=usePocketEffects(TILES_MOSAIC_KEY,paused||view.paused);
 const local=useRef(false);local.current=view.paused;
 const push=(m:number)=>{if(active.current&&!ended.current&&!live.current.paused&&queue.current.length<4)queue.current.push(m);};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{if(embedded||paused||view.paused||!music)audio.current?.suspend();else void audio.current?.resume();},[embedded,paused,view.paused,music]);
 useEffect(()=>{
  const abort=new AbortController();let raf=0,lastPad=0,needsRelease=true,vis='',render='',phaseKey=0,startFrame=0,playing=false,attempt=0;
  let scene:MosaicScene=trial?'board':'cover',stage=0,unlocked=1,best=0,isPaused=false,reported=false,result=false;
  active.current=ended.current=false;queue.current=[];setLoading(true);setFailed(false);viewSet(initial);
  const reset=()=>{needsRelease=true;queue.current=[];lastPad=0;};
  const visible=()=>{reset();if(document.hidden)audio.current?.suspend();else if(!live.current.paused&&!local.current&&audio.current?.enabled)void audio.current.resume();};
  clearKeys.current=reset;window.addEventListener('blur',reset);document.addEventListener('visibilitychange',visible);
  const launch=(c:MosaicCore)=>{scene='board';playing=true;result=isPaused=false;attempt=phaseKey=0;c.ti_begin(stage,trial?1:0,trial?28:stage===MOSAIC_ROOMS?(Math.random()*2**30)|0:41+stage*17);};
  const save=(score:number,unlock:boolean)=>{
   if(unlock&&stage<MOSAIC_ROOMS)unlocked=Math.min(MOSAIC_ROOMS+1,Math.max(unlocked,stage+2));
   best=Math.max(best,score);
   try{localStorage.setItem(STORE,JSON.stringify({unlocked,best}));}catch{/* Session only. */}
  };
  const loop=(c:MosaicCore,ms:number)=>{
   if(abort.signal.aborted)return;
   const h=live.current;
   const f=Math.floor(ms/(1000/60));
   if(!startFrame)startFrame=f;
   if(document.hidden||h.paused)reset();
   else if(!ended.current){
    const g=pad();if(!g)needsRelease=false;
    const input=queue.current.shift()??(!needsRelease&&g!==lastPad?g:0);lastPad=g;
    if(scene==='cover'){if(input===A||input===B)scene='select';}
    else if(scene==='select'){
     if(input===L)stage=Math.max(0,stage-1);else if(input===R)stage=Math.min(unlocked-1,stage+1);
     else if(input===A)launch(c);else if(input===B)scene='cover';
    }else if(scene==='end'){if(input===A||input===B)scene='select';}
    else if(playing){
     const before=c.ti_get(0);
     if(input===P&&!trial&&before<MosaicPhase.Clear)isPaused=!isPaused;
     else if(!isPaused&&before<MosaicPhase.Clear&&input)c.ti_input(input);
     if(!reported&&c.ti_get(11)){reported=true;h.onPlayable?.();}
     const event=c.ti_get(12);
     if(event!==phaseKey){phaseKey=event;attempt=f;playCabinetEffect(c.ti_get(13),effects.notes);}
     const now=c.ti_get(0),score=c.ti_get(7);
     if(now>=MosaicPhase.Clear&&!result){
      result=true;const win=now===MosaicPhase.Clear;
      if(trial){ended.current=true;if(win)h.onScore?.(score);h.onTrialEnd?.(win);}
      else if(win||stage===MOSAIC_ROOMS){save(score,win);h.onScore?.(score);}
     }else if(!trial&&now===MosaicPhase.Clear){
      if(input===A){if(stage===MOSAIC_ROOMS-1)scene='end';else{stage++;launch(c);}}
      else if(input===B)scene='select';
     }else if(!trial&&now===MosaicPhase.Lost){if(input===A)scene='select';else if(input===B)launch(c);}
    }
   }
   const data=scene==='board'?readMosaic(c):undefined,a=data?.a,phase=a?.[0]??0,invalid=Boolean(a?.[17]);
   const viz=[scene,stage,unlocked,phase,+isPaused,+invalid].join('|');
   if(viz!==vis){vis=viz;viewSet({scene,stage,unlocked,phase,paused:isPaused,invalid});}
   const diff=[viz,phaseKey,h.languageMode,h.palette,a&&Math.min(4,Math.floor((f-attempt)/8))].join('|');
   if(diff!==render){
    const cx=canvas.current?.getContext('2d');if(cx){drawMosaic(cx,scene,data,stage,unlocked,isPaused,h.palette,h.languageMode!=='ENGLISH',f-attempt);render=diff;}
    const attrs={scene,stage,unlocked,phase,paused:Number(isPaused),x:a?.[1],y:a?.[2],sel:a?.[3],score:a?.[7],lines:a?.[8],placed:a?.[9],
     bags:a?.[10],touched:a?.[11],events:a?.[12],notice:a?.[13],mask:a?.[14],goal:a?.[15],invalid:a?.[17],cells:data?.board.join(''),tray:a?.slice(4,7).join(',')};
    for(const [k,v] of Object.entries(attrs)){const n='data-mosaic-'+k;if(v===undefined)body.current?.removeAttribute(n);else if(body.current?.getAttribute(n)!==String(v))body.current?.setAttribute(n,String(v));}
   }
   raf=requestAnimationFrame(t=>loop(c,t));
  };
  void loadMosaic(coreUrl??asset('core.wasm'),abort.signal).then(c=>{
   if(abort.signal.aborted)return;
   if(trial)launch(c);else try{
    const stored=JSON.parse(localStorage.getItem(STORE)??'{}');
    if(Number.isInteger(stored.unlocked)&&stored.unlocked>=1&&stored.unlocked<=MOSAIC_ROOMS+1)unlocked=stored.unlocked;
    if(Number.isSafeInteger(stored.best)&&stored.best>=0)best=stored.best;
   }catch{/* Old or disabled storage. */}
   active.current=true;setLoading(false);if(!live.current.paused&&!body.current?.contains(document.activeElement))focusPocketCabinet(body.current);
   raf=requestAnimationFrame(t=>loop(c,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoading(false);setFailed(true);}});
  return ()=>{abort.abort();cancelAnimationFrame(raf);active.current=false;reset();clearKeys.current=()=>{};window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',visible);};
 },[coreUrl,trial,retry]);
 const t=(v:Parameters<typeof gameText>[1])=>gameText(languageMode,v);
 const keyboard=(e:KeyboardEvent<HTMLElement>)=>{
  if(e.metaKey||e.altKey||e.ctrlKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const n=keys[e.key.length===1?e.key.toLowerCase():e.key];if(n&&!(n===P&&embedded)){e.preventDefault();if(!e.repeat)push(n);}
 };
 const pointer=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
  if(e.button!==0||paused||!active.current||ended.current)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);lastPointer.current={m,t:performance.now()};push(m);
 };
 const button=(m:number,label:string)=><button type="button" key={m} className={m===P?'arduboy-case-reset':'arduboy-control'} aria-label={label} data-mosaic-button={m}
  disabled={loading||failed||paused} onPointerDown={e=>pointer(e,m)} onClick={e=>{
   const n=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
   if(!e.detail&&!n.pointerType&&!n.sourceCapabilities?.firesTouchEvents&&!(lastPointer.current.m===m&&performance.now()-lastPointer.current.t<350))push(m);
  }}>{m>=A?label:null}</button>;
 const slots:TileMosaicSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t(C.display)}/>,
  directions:[button(U,t(C.up)),button(L,t(C.left)),button(D,t(C.down)),button(R,t(C.right))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='board'&&view.phase<MosaicPhase.Clear?button(P,t(C.menu)):undefined,native:true,compact:embedded};
 const caption=failed?C.fail:loading?C.load:view.scene==='cover'?C.cover:view.scene==='select'?C.selection:view.scene==='end'?C.end:
  view.paused?C.paused:view.phase===MosaicPhase.Clear?(trial?C.trialClear:C.clear):view.phase===MosaicPhase.Lost?(trial?C.trialLost:C.lost):view.invalid?C.overlap:trial?C.trial:C.board;
 return <section className="tiles-mosaic-pilot arduboy-device" tabIndex={0} ref={body} lang={languageMode==='ENGLISH'?'en':'ja'} data-mosaic-trial={trial||undefined}
  aria-label={t(C.title)} onKeyDown={keyboard} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearKeys.current();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(C.back)}</button>}<h1>{t(C.title)} <small>{t(C.edition)}</small></h1>
   <button type="button" aria-pressed={music} onClick={()=>{audio.current??=new MosaicAudio(pocketAudio);void audio.current.set(!music).then(setMusic);}}>{t(C.music)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/> }
   <figcaption aria-live="polite">{view.scene==='select'&&!loading&&!failed&&<strong>{t(rooms[view.stage])} · </strong>}{t(caption)}</figcaption>
  </figure>
  {failed&&<button type="button" onClick={()=>retrySet(v=>v+1)}>{t(C.retry)}</button>}
  {!embedded&&<footer>Tiles © Frank van de Ven · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(C.source)}</a>{' · '}
   <a href={original} target="_blank" rel="noopener noreferrer">{t(C.original)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(C.build)}</a></footer>}
 </section>;
}
export default TilesMosaicPilot;
