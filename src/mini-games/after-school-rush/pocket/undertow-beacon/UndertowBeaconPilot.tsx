import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type ReactNode,type PointerEvent,type KeyboardEvent} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {BEACON_COURSES,readBeacon,loadBeacon,type BeaconCore,type BeaconInk} from './beaconCore';
import {drawBeacon,type BeaconScene} from './beaconVisual';
import {BeaconAudio,playCabinetEffect} from './beaconSound';
import { usePocketEffects } from '../pocketSound';
import { UNDERTOW_BEACON_KEY } from '../licensedEntries';
import './beacon.css';
const Phase={Map:0,Move:1,Act:2,TurnMenu:3,Enemy:4,Clear:5,Lost:6,Status:7} as const;

const C={
 title:['アンダートウ','Undertow','アンダートウ'],edition:['学ロ・水路灯の見回り隊','Learning Rogue: Canal Watch','がくロ・すいろとうの みまわりたい'],
 cover:['水路が霧に包まれた。Aで見回り隊の出発。','Fog has swallowed the canal. Press A to send out the lantern crew.','すいろに きりが でた。Aで みまわりたいが しゅっぱつ。'],
 selection:['左右で水路を選び、Aで出発。Bで戻る。','Left/right selects a canal. A enters; B returns.','ひだり・みぎで すいろを えらぶ。Aで はいる、Bで もどる。'],
 board:['十字キーでカーソル。味方の上でA。空きマスでAを押すとターン終了を選べます。','Move the cursor. A on an ally selects; A on an empty tile opens End Turn.','じゅうじキーで カーソル。みかたの うえで A。あきマスの Aで ターンを おわれる。'],
 trial:['3ターンで灯台をともそう。味方にA、光るマスへ進み、灯台の上で「火をつける」。','Light the beacon within three turns. Select an ally with A, move, then light the beacon.','3ターンで ひを ともそう。みかたに A、ひかる マスへ すすみ、「ひを つける」。'],
 move:['白い印が移動範囲です。味方の上や水の中には止まれません。','Bright markers show reach. You cannot stop on an ally or in the current.','しろい しるしまで うごける。みかたの うえや、みずの なかには とまれない。'],
 menu:['十字で行動を選び、Aで決定。Bで移動を戻せます。','Choose an action with the D-pad; A confirms. B undoes the move.','じゅうじで こうどうを えらぶ。Aで けってい、Bで いどうを もどす。'],
 clear:['灯台がともった！ Aで次へ、Bで水路選択。','Beacon lit! A continues; B selects a canal.','ひが ともった！ Aで つぎ、Bで すいろを えらぶ。'],
 trialClear:['灯台をともした！','Beacon lit!','ひを ともした！'],trialLost:['間に合わなかった。','The beacon remained dark.','まにあわなかった。'],
 lost:['夜が明けるまでに灯をともせなかった。Aで選択、Bで再挑戦。','The watch ran out of time. A selects; B retries.','ひが ともらなかった。Aで えらぶ、Bで さいちょうせん。'],
 blocked:['ここには止まれません。地形のコストや別の通り道を見てみよう。','You cannot stop here. Check terrain costs and try a different path.','ここには とまれない。じめんの コストと べつの みちを みてみよう。'],
 paused:['一時停止。メニューまたは Esc で再開。','Paused. Menu or Esc resumes.','いちじていし。メニューか Escで さいかい。'],
 end:['すべての水路に灯が戻った。Aで水路選択。','Every canal light is back. A returns to the canal list.','すべての すいろが ひかった。Aで すいろを えらぶ。'],
 load:['水路を読み込み中…','Loading the canal…','すいろを よみこみちゅう…'],fail:['水路を読み込めません。','Could not load the canal rules.','すいろを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],display:['水路、見回り隊、灯台と移動範囲','Canal, watch crew, beacons, and reachable squares','すいろ、みまわりたい、とうだいと いどうできる マス'],
 back:['戻る','Back','もどる'],music:['音楽','Music','おんがく'],menuKey:['メニュー','Menu','メニュー'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 source:['出典','Source notice','しゅってん'],build:['ビルド手順','Build instructions','ビルドの てじゅん'],original:['原作コード','Original rules','げんさく コード'],
} as const;
const rooms=[
 ['曲がり水路','Winding Canal','まがり すいろ'],['西の堰','Western Sluice','にしの せき'],
 ['ふたつの灯','Twin Lights','ふたつの ひ'],['雨のポンプ場','Rain Pump Station','あめの ポンプば'],
 ['夜の温室橋','Greenhouse Bridge','よるの おんしつばし'],['泥の合流点','Muddy Junction','どろの ごうりゅうてん'],
 ['空色の渡り','Blue Crossing','そらいろの わたり'],['暁の三灯','Three Dawn Lights','あかつきの さんとう'],
] as const;
const asset=(name:string)=>new URL('arcade/undertow-beacon/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const original='https://github.com/bitb4nger/undertow/blob/0d7cba50fbfafa39ca37c44376c567e28589750b/Undertow.ino#L218-L242';
const STORE='learning-rogue:undertow-beacon:v1';
const L=1,R=2,U=3,D=4,A=5,B=6,P=7;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,Escape:P,p:P};
export type BeaconSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={languageMode?:LanguageMode;palette?:BeaconInk;embedded?:boolean;paused?:boolean;coreUrl?:string;renderDevice?:(slots:BeaconSlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
type View={scene:BeaconScene;stage:number;unlocked:number;phase:number;paused:boolean;invalid:boolean};
const initial:View={scene:'cover',stage:0,unlocked:1,phase:0,paused:false,invalid:false};
function pad(){
 try{const g=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);if(!g)return 0;
 return g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:
 g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:g.buttons[0]?.pressed?A:g.buttons[1]?.pressed?B:g.buttons[9]?.pressed?P:0;
 }catch{return 0;}
}
export function UndertowBeaconPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd,body=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),queue=useRef<number[]>([]);
 const audio=useRef<BeaconAudio|null>(null),active=useRef(false),ended=useRef(false),clearKeys=useRef<()=>void>(()=>{}),lastPointer=useRef({m:0,t:-1000});
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const [view,viewSet]=useState(initial),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[retry,retrySet]=useState(0),[music,setMusic]=useState(false);
 const effects=usePocketEffects(UNDERTOW_BEACON_KEY,paused||view.paused);
 const local=useRef(false);local.current=view.paused;
 const push=(m:number)=>{if(active.current&&!ended.current&&!live.current.paused&&queue.current.length<4)queue.current.push(m);};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{if(embedded||paused||view.paused||!music)audio.current?.suspend();else void audio.current?.resume();},[embedded,paused,view.paused,music]);
 useEffect(()=>{
  const abort=new AbortController();let raf=0,lastPad=0,needsRelease=true,vis='',render='',phaseKey=0,lastFrame=0,bank=0,playing=false,attempt=0;
  let scene:BeaconScene=trial?'board':'cover',stage=0,unlocked=1,best=0,isPaused=false,reported=false,result=false;
  active.current=ended.current=false;queue.current=[];setLoading(true);setFailed(false);viewSet(initial);
  const reset=()=>{needsRelease=true;queue.current=[];lastPad=0;lastFrame=bank=0;};
  const visible=()=>{reset();if(document.hidden)audio.current?.suspend();else if(!live.current.paused&&!local.current&&audio.current?.enabled)void audio.current.resume();};
  clearKeys.current=reset;window.addEventListener('blur',reset);document.addEventListener('visibilitychange',visible);
  const launch=(c:BeaconCore)=>{scene='board';playing=true;result=isPaused=false;attempt=phaseKey=bank=0;c.ut_begin(stage,trial?1:0);};
  const save=(score:number,unlock:boolean)=>{
   if(unlock&&stage<BEACON_COURSES)unlocked=Math.min(BEACON_COURSES,Math.max(unlocked,stage+2));
   best=Math.max(best,score);
   try{localStorage.setItem(STORE,JSON.stringify({unlocked,best}));}catch{/* Session only. */}
  };
  const loop=(c:BeaconCore,ms:number)=>{
   if(abort.signal.aborted)return;
   const h=live.current;
   const f=Math.floor(ms/(1000/60));
   if(scene!=='board')bank=0;else if(lastFrame)bank+=Math.min(100,ms-lastFrame);lastFrame=ms;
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
     const before=c.ut_get(0);
     if(input===P&&!trial&&before!==Phase.Clear&&before!==Phase.Lost)isPaused=!isPaused;
     else if(!isPaused&&input)c.ut_input(input);
     if(!isPaused){while(bank>=1000/30){c.ut_tick();bank-=1000/30;}}else bank=0;
     if(!reported&&c.ut_get(14)){reported=true;h.onPlayable?.();}
     const event=c.ut_get(17);
     if(event!==phaseKey){phaseKey=event;attempt=f;playCabinetEffect(c.ut_get(18),effects.notes);}
     const now=c.ut_get(0),score=c.ut_get(19);
     if((now===Phase.Clear||now===Phase.Lost)&&!result){
      result=true;const win=now===Phase.Clear;
      if(trial){ended.current=true;if(win)h.onScore?.(score);h.onTrialEnd?.(win);}
      else if(win){save(score,true);h.onScore?.(score);}
     }else if(!trial&&now===Phase.Clear){
      if(input===A){if(stage===BEACON_COURSES-1)scene='end';else{stage++;launch(c);}}
      else if(input===B)scene='select';
     }else if(!trial&&now===Phase.Lost){if(input===A)scene='select';else if(input===B)launch(c);}
    }
   }
   const data=scene==='board'?readBeacon(c):undefined,a=data?.a,phase=a?.[0]??0,invalid=a?.[18]===7;
   const viz=[scene,stage,unlocked,phase,+isPaused,+invalid].join('|');
   if(viz!==vis){vis=viz;viewSet({scene,stage,unlocked,phase,paused:isPaused,invalid});}
   const diff=[viz,phaseKey,h.languageMode,h.palette,a?.slice(1,17).join(','),a&&Math.min(8,Math.floor((f-attempt)/4))].join('|');
   if(diff!==render){
    const cx=canvas.current?.getContext('2d');if(cx){drawBeacon(cx,scene,data,stage,unlocked,isPaused,h.palette,h.languageMode!=='ENGLISH',f-attempt);render=diff;}
    const attrs={scene,stage,unlocked,phase,paused:Number(isPaused),x:a?.[1],y:a?.[2],sel:a?.[3],turn:a?.[4],limit:a?.[5],menu:a?.[6],target:a?.[8],
     goal:a?.[9],mask:a?.[10],played:a?.[14],steps:a?.[15],acted:a?.[16],event:a?.[17],notice:a?.[18],score:a?.[19],danger:a?.[24],
     terrain:data?.terrain.join(''),cost:data?.cost.join(','),units:data?.units.map(x=>x.join(':')).join(',')};
    for(const [k,v] of Object.entries(attrs)){const n='data-undertow-'+k;if(v===undefined)body.current?.removeAttribute(n);else if(body.current?.getAttribute(n)!==String(v))body.current?.setAttribute(n,String(v));}
   }
   raf=requestAnimationFrame(t=>loop(c,t));
  };
  void loadBeacon(coreUrl??asset('core.wasm'),abort.signal).then(c=>{
   if(abort.signal.aborted)return;
   if(trial)launch(c);else try{
    const stored=JSON.parse(localStorage.getItem(STORE)??'{}');
    if(Number.isInteger(stored.unlocked)&&stored.unlocked>=1&&stored.unlocked<=BEACON_COURSES)unlocked=stored.unlocked;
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
 const button=(m:number,label:string)=><button type="button" key={m} className={m===P?'arduboy-case-reset':'arduboy-control'} aria-label={label} data-undertow-button={m}
  disabled={loading||failed||paused} onPointerDown={e=>pointer(e,m)} onClick={e=>{
   const n=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
   if(!e.detail&&!n.pointerType&&!n.sourceCapabilities?.firesTouchEvents&&!(lastPointer.current.m===m&&performance.now()-lastPointer.current.t<350))push(m);
  }}>{m>=A?label:null}</button>;
 const slots:BeaconSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t(C.display)}/>,
  directions:[button(U,t(C.up)),button(L,t(C.left)),button(D,t(C.down)),button(R,t(C.right))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='board'&&view.phase!==Phase.Clear&&view.phase!==Phase.Lost?button(P,t(C.menuKey)):undefined,native:true,compact:embedded};
 const caption=failed?C.fail:loading?C.load:view.scene==='cover'?C.cover:view.scene==='select'?C.selection:view.scene==='end'?C.end:
  view.paused?C.paused:view.phase===Phase.Clear?(trial?C.trialClear:C.clear):view.phase===Phase.Lost?(trial?C.trialLost:C.lost):view.invalid?C.blocked:view.phase===Phase.Move?C.move:view.phase===Phase.Act?C.menu:trial?C.trial:C.board;
 return <section className="undertow-beacon-pilot arduboy-device" tabIndex={0} ref={body} lang={languageMode==='ENGLISH'?'en':'ja'} data-undertow-trial={trial||undefined}
  aria-label={t(C.title)} onKeyDown={keyboard} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearKeys.current();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(C.back)}</button>}<h1>{t(C.title)} <small>{t(C.edition)}</small></h1>
   <button type="button" aria-pressed={music} onClick={()=>{audio.current??=new BeaconAudio(pocketAudio);void audio.current.set(!music).then(setMusic);}}>{t(C.music)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/> }
   <figcaption aria-live="polite">{view.scene==='select'&&!loading&&!failed&&<strong>{t(rooms[view.stage])} · </strong>}{t(caption)}</figcaption>
  </figure>
  {failed&&<button type="button" onClick={()=>retrySet(v=>v+1)}>{t(C.retry)}</button>}
  {!embedded&&<footer>Undertow © bitb4nger · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(C.source)}</a>{' · '}
   <a href={original} target="_blank" rel="noopener noreferrer">{t(C.original)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(C.build)}</a></footer>}
 </section>;
}
export default UndertowBeaconPilot;
