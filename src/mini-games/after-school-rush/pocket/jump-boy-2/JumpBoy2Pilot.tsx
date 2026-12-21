import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {JUMP_COURSES,loadJump,readJump,type JumpCore,type JumpInk} from './jumpCore';
import {drawJump,type JumpScene} from './jumpVisual';
import {JumpAudio,playCabinetEffect} from './jumpSound';
import { usePocketEffects } from '../pocketSound';
import { JUMP_BOY_2_KEY } from '../licensedEntries';
import './jump.css';

const C={
 title:['ジャンプボーイ2','Jump Boy 2','ジャンプボーイ2'],edition:['学ロ・月ばね回廊','Learning Rogue: Moon-Spring Hall','がくロ・つきばね かいろう'],
 cover:['Aで回廊へ。光のかけらを集め、月の鍵を探そう。','A enters the hall. Collect shards and find the moon key.','Aで かいろうへ。ひかりの かけらを あつめ、つきの かぎを さがそう。'],
 select:['左右で回廊を選び、Aで出発。Bでタイトルへ。','Left/right selects a hall. A starts; B returns.','ひだり・みぎで かいろうを えらぶ。Aで しゅっぱつ、Bで もどる。'],
 walk:['左右で移動し、A・Bで発射。ばね床は着地するたびに1段減ります。','Move left/right and fire with A or B. Each landing uses one layer of a spring.','ひだり・みぎで いどう。Aか Bで はっしゃ。ばねは のるたびに 1だん へるよ。'],
 trial:['かけらを3つ集め、現れた鍵を取ろう。左右で移動、A・Bで発射。','Collect three shards, then catch the key. Move left/right and fire with A or B.','かけらを 3つ あつめて かぎを とろう。ひだり・みぎで いどう、Aか Bで はっしゃ。'],
 key:['月の鍵が現れた！ 鍵に触れるとクリア。','The moon key appeared! Touch it to finish.','つきの かぎが あらわれた！ ふれると クリア。'],
 sentry:['見張りが現れた！ AかBで迎撃できる。','The sentry appeared. A or B fires.','みはりが あらわれた！ Aか Bで はっしゃできるよ。'],
 paused:['一時停止。メニューか Esc で再開。','Paused. Menu or Esc resumes.','いちじていし。メニューか Escで さいかい。'],
 won:['クリア！ Aで次へ、Bで選び直す。','Cleared! A continues; B returns to the hall selection.','クリア！ Aで つぎ、Bで えらびなおす。'],
 lost:['ばねを見つけられなかった。Aで回廊選択、Bで再挑戦。','The runner missed the springs. A selects a hall; B retries.','ばねを みつけられなかった。Aで えらぶ、Bで さいちょうせん。'],
 trialWin:['鍵を手に入れた！','Moon key recovered!','かぎを てにいれた！'],trialFail:['今回は鍵を取れなかった。','Moon key not recovered.','こんかいは かぎを とれなかった。'],
 end:['すべての回廊を突破！ AかBで選択画面へ。','Every hall cleared! A or B returns to the hall list.','ぜんぶの かいろうを クリア！ Aか Bで えらぶ。'],
 loading:['回廊を読み込み中…','Loading the hall…','かいろうを よみこみちゅう…'],
 failed:['回廊を読み込めませんでした。','The hall could not be loaded.','かいろうを よみこめなかった。'],retry:['読み直す','Retry','よみなおす'],
 display:['月の回廊、走者、光のかけらとばね床','Moon hall, runner, light shards and springboard','つきの かいろう、かけら、ばねの ゆか'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],back:['戻る','Back','もどる'],
 menu:['メニュー','Menu','メニュー'],music:['音楽','Music','おんがく'],source:['出典','Source notice','しゅってん'],
 build:['ビルド手順','Build instructions','ビルドの てじゅん'],original:['原作コード','Original rules','げんさく コード'],
} as const;
const rooms=[
 ['月見渡り','First Moon Walk','つきみわたり'],['そよ風の回廊','Drifting Breeze Hall','そよかぜの かいろう'],['銀の雲棚','Silver Cloud Shelf','ぎんの くもだな'],
 ['星の標本庫','Star Archive','ほしの ひょうほんこ'],['夜空の石橋','Night Sky Bridge','よぞらの いしばし'],['青い稜線','Blue Ridge','あおい りょうせん'],
 ['欠け月の祭壇','Crescent Altar','かけづきの さいだん'],['月鍵の鐘楼','Moon-Key Belfry','つきかぎの しょうろう'],
] as const;
const SAVE='learning-rogue:jump-boy-2-moon-spring:v1';
const original='https://github.com/t-iwasaki/arduboy-JumpBoy2/blob/09a10fc5ff864f2827bbca163d7317295c18ac50/JumpBoy2/Spring.ino';
const asset=(p:string)=>new URL('arcade/jump-boy-2/'+p,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const L=1,R=2,U=4,D=8,A=16,B=32,P=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,Escape:P,p:P};
function gamepad(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?P:0);
 }catch{return 0;}
}
export type JumpSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={languageMode?:LanguageMode;palette?:JumpInk;embedded?:boolean;paused?:boolean;coreUrl?:string;
 renderDevice?:(slots:JumpSlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
type View={scene:JumpScene;stage:number;unlocked:number;phase:number;pause:boolean;key:boolean;enemy:boolean};
const startView:View={scene:'cover',stage:0,unlocked:1,phase:0,pause:false,key:false,enemy:false};
export function JumpBoy2Pilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd,body=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const held=useRef(new Map<string,number>()),pulse=useRef(0),ready=useRef(false),ended=useRef(false),clear=useRef<()=>void>(()=>{});
 const audio=useRef<JumpAudio|null>(null),recent=useRef({m:0,t:-1000}),manualPause=useRef(false);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const [view,setView]=useState(startView),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[retry,retrySet]=useState(0),[music,setMusic]=useState(false);
 const effects=usePocketEffects(JUMP_BOY_2_KEY,paused||view.pause);
 manualPause.current=view.pause;
 const press=(id:string,m:number)=>{if(ready.current&&!ended.current&&!live.current.paused){held.current.set(id,m);pulse.current|=m;}};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{if(embedded||paused||view.pause||!music)audio.current?.suspend();else void audio.current?.resume();},[embedded,paused,view.pause,music]);
 useEffect(()=>{
  const abort=new AbortController();let raf=0,last=0,budget=0,prior=0,blocked=0,needsRelease=false,vis='',render='',events=0,result=false,reported=false;
  let scene:JumpScene=trial?'jump':'cover',stage=0,unlocked=1,best=0,completed=false,isPause=false;
  ready.current=ended.current=false;held.current.clear();pulse.current=0;setView(startView);setLoading(true);setFailed(false);
  const reset=()=>{held.current.clear();pulse.current=0;prior=0;budget=last=0;needsRelease=true;};
  const visibility=()=>{reset();if(document.hidden)audio.current?.suspend();else if(!live.current.paused&&!manualPause.current&&audio.current?.enabled)void audio.current.resume();};
  clear.current=reset;window.addEventListener('blur',reset);document.addEventListener('visibilitychange',visibility);
  const launch=(c:JumpCore,mask=0)=>{c.jb_begin(stage,trial?1:0,0);scene='jump';blocked=mask&(A|B);events=0;result=isPause=false;};
  const loop=(c:JumpCore,ms:number)=>{
   if(abort.signal.aborted)return;
   const r=live.current;
   if(document.hidden||r.paused){reset();last=ms;}
   else{
    if(last&&!ended.current)budget+=Math.min(ms-last,100);last=ms;
    while(budget>=1000/30&&!ended.current){
     budget-=1000/30;
     let m=pulse.current;pulse.current=0;held.current.forEach(x=>{m|=x;});
     const g=gamepad();if(!g)needsRelease=false;if(!needsRelease)m|=g;
     const edges=m&~prior;prior=m;blocked&=m;
     if(scene==='cover'){if(edges&(A|B))scene='select';continue;}
     if(scene==='select'){
      if(edges&L)stage=Math.max(0,stage-1);if(edges&R)stage=Math.min(unlocked-1,stage+1);
      if(edges&A)launch(c,m);else if(edges&B)scene='cover';continue;
     }
     if(scene==='end'){if(edges&(A|B))scene='select';continue;}
     const before=c.jb_get(0);
     if(!trial&&edges&P&&before<2)isPause=!isPause;
     if(isPause)continue;
     if(before<2)c.jb_tick(m&~blocked);
     const after=c.jb_get(0),e=c.jb_get(24);
     if(e!==events){events=e;playCabinetEffect(c.jb_get(25),effects.notes);}
     if(!reported&&c.jb_get(26)){reported=true;r.onPlayable?.();}
     if(after>=2&&!result){
      result=true;
      if(after===2){
       const score=c.jb_get(23);r.onScore?.(score);
       if(!trial){
        unlocked=Math.min(JUMP_COURSES,Math.max(unlocked,stage+2));best=Math.max(best,score);completed||=stage===JUMP_COURSES-1;
        try{localStorage.setItem(SAVE,JSON.stringify({unlocked,best,cleared:completed}));}catch{/* Session play. */}
       }
      }
      if(trial){ended.current=true;r.onTrialEnd?.(after===2);}
     }else if(!trial&&before===2){
      if(edges&A){if(stage===JUMP_COURSES-1)scene='end';else{stage++;launch(c,m);}}
      else if(edges&B)scene='select';
     }else if(!trial&&before===3){if(edges&B)launch(c,m);else if(edges&A)scene='select';}
    }
   }
   const f=scene==='jump'?readJump(c):undefined,a=f?.a;
   const state=[scene,stage,unlocked,+isPause,a?.[0],a?.[12],a?.[15]].join('|');
   if(state!==vis){vis=state;setView({scene,stage,unlocked,phase:a?.[0]??0,pause:isPause,key:Boolean(a?.[12]),enemy:Boolean(a?.[15])});}
   const frame=[state,r.languageMode,r.palette,a?.[1]].join('|');
   if(frame!==render){
    const ctx=canvas.current?.getContext('2d');if(ctx){drawJump(ctx,scene,f,stage,unlocked,isPause,r.palette,r.languageMode!=='ENGLISH');render=frame;}
    const attrs={scene,stage,unlocked,paused:Number(isPause),phase:a?.[0],ticks:a?.[1],x:a?.[2],y:a?.[3],vy:a?.[4],scroll:a?.[5],lives:a?.[6],runes:a?.[7],
     cx:a?.[10],cy:a?.[11],key:a?.[12],kx:a?.[13],ky:a?.[14],enemy:a?.[15],ex:a?.[16],ey:a?.[17],bounces:a?.[18],spring:a?.[19],
     strength:a?.[20],shots:a?.[21],hits:a?.[22],score:a?.[23],played:a?.[26],deck:f?.deck.join('')};
    for(const [k,v] of Object.entries(attrs)){const n='data-jb2-'+k;if(v===undefined)body.current?.removeAttribute(n);else if(body.current?.getAttribute(n)!==String(v))body.current?.setAttribute(n,String(v));}
   }
   raf=requestAnimationFrame(t=>loop(c,t));
  };
  void loadJump(coreUrl??asset('core.wasm'),abort.signal).then(c=>{
   if(abort.signal.aborted)return;
   if(trial)launch(c);else try{
    const v=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(v.unlocked)&&v.unlocked>=1&&v.unlocked<=JUMP_COURSES)unlocked=v.unlocked;
    if(Number.isSafeInteger(v.best)&&v.best>=0)best=v.best;
    completed=v.cleared===true;
   }catch{/* Invalid or disabled storage does not block play. */}
   ready.current=true;setLoading(false);
   if(!live.current.paused&&!body.current?.contains(document.activeElement))focusPocketCabinet(body.current);
   raf=requestAnimationFrame(t=>loop(c,t));
  }).catch(()=>{if(!abort.signal.aborted){setFailed(true);setLoading(false);}});
  return ()=>{abort.abort();cancelAnimationFrame(raf);ready.current=false;reset();clear.current=()=>{};window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',visibility);};
 },[coreUrl,trial,retry]);
 const t=(value:Parameters<typeof gameText>[1])=>gameText(languageMode,value);
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(!down)held.current.delete(e.code);
  if(e.metaKey||e.altKey||e.ctrlKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const m=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!m||(embedded&&m===P))return;
  e.preventDefault();if(down&&!e.repeat)press(e.code,m);
 };
 const pointer=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
  if(e.button!==0||paused||!ready.current||ended.current)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);recent.current={m,t:performance.now()};press('p'+e.pointerId,m);
 };
 const key=(m:number,label:string)=><button type="button" key={m} className={m===P?'arduboy-case-reset':'arduboy-control'} aria-label={label} data-jb2-button={m}
  disabled={loading||failed||paused} onPointerDown={e=>pointer(e,m)} onPointerUp={e=>{held.current.delete('p'+e.pointerId);recent.current={m,t:performance.now()};}}
  onPointerCancel={e=>{held.current.delete('p'+e.pointerId);pulse.current&=~m;}} onLostPointerCapture={e=>held.current.delete('p'+e.pointerId)}
  onClick={e=>{
   const n=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
   if(ready.current&&!paused&&!ended.current&&!e.detail&&!n.pointerType&&!n.sourceCapabilities?.firesTouchEvents&&!(recent.current.m===m&&performance.now()-recent.current.t<350))pulse.current|=m;
  }}>{m>=A?label:null}</button>;
 const slots:JumpSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t(C.display)}/>,
  directions:[key(U,t(C.up)),key(L,t(C.left)),key(D,t(C.down)),key(R,t(C.right))],actions:[key(A,'A'),key(B,'B')],
  menu:!embedded&&view.scene==='jump'&&view.phase<2?key(P,t(C.menu)):undefined,native:true,compact:embedded};
 const caption=failed?C.failed:loading?C.loading:view.scene==='cover'?C.cover:view.scene==='select'?C.select:view.scene==='end'?C.end:view.pause?C.paused:
  view.phase===2?(trial?C.trialWin:C.won):view.phase===3?(trial?C.trialFail:C.lost):view.key?C.key:view.enemy?C.sentry:trial?C.trial:C.walk;
 return <section className="jump-boy-2-pilot arduboy-device" tabIndex={0} ref={body} lang={languageMode==='ENGLISH'?'en':'ja'} data-jb2-trial={trial||undefined}
  aria-label={t(C.title)} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear.current();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(C.back)}</button>}<h1>{t(C.title)} <small>{t(C.edition)}</small></h1>
   <button type="button" aria-pressed={music} onClick={()=>{audio.current??=new JumpAudio(pocketAudio);void audio.current.set(!music).then(setMusic);}}>{t(C.music)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption aria-live="polite">{view.scene==='select'&&!loading&&!failed&&<strong>{t(rooms[view.stage])} · </strong>}{t(caption)}</figcaption>
  </figure>
  {failed&&<button type="button" onClick={()=>retrySet(v=>v+1)}>{t(C.retry)}</button>}
  {!embedded&&<footer>Jump Boy 2 © t-iwasaki · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(C.source)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(C.build)}</a>{' · '}
   <a href={original} target="_blank" rel="noopener noreferrer">{t(C.original)}</a></footer>}
 </section>;
}
export default JumpBoy2Pilot;
