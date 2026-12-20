import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import {lightsSnapshot,lightsCore,LIGHTS_LEVELS,type LightsInk,type LightsCore} from './lightsCore';
import {drawLights,type LightsScene} from './lightsVisual';
import {LightsSound} from './lightsSound';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import './four-lights.css';

const T={
 title:['ファンタジーランページ','Fantasy Rampage','ファンタジーランページ'],
 edition:['学ロ・四精のリレー','Learning Rogue: Four Lights Relay','がくロ・しせいの リレー'],
 cover:['魔法科の工房に四色の印。札の順番を考え、光をつなごう。Aで始めます。','Plan the order of your four-school cards to carry the light across the workshop. Press A.','まほうかの こうぼうで、ふだの じゅんばんを かんがえよう。Aで はじめる。'],
 select:['左右で工房を選び、Aで始める。Bでタイトルへ。','Left/Right selects a workshop. A begins; B returns.','ひだり・みぎで えらび、Aで はじめる。Bで もどる。'],
 trial:['左右で札を選び、Aで確定。場と同じ印は+1、同点は前に取った側が勝ち。Bで内訳。','Choose Left/Right and commit with A. Matching the field gains +1; tied scores go to the previous winner. B shows details.','ひだり・みぎで ふだを えらび、Aで きめる。おなじ しるしで +1。どうてんは まえに とった がわ。Bで うちわけ。'],
 board:['使った札は戻りません。強い札をどの手に残すか考えよう。','Played cards cannot be reused. Decide when to spend your strongest cards.','つかった ふだは もどらない。つよい ふだを いつ だすか かんがえよう。'],
 details:['札の上は計算後の強さ、下は素点。! は別の印に−1、!! は−2。','Top number is adjusted power; bottom is base. ! reduces another rune by 1; !! reduces it by 2.','うえは けいさんご、したは もとの かず。! は べつの しるしを 1、!! は 2 へらす。'],
 reveal:['この手の結果を見て、次の札を考えよう。','Read the result and plan the next card.','この ての けっかを みて、つぎの ふだを かんがえよう。'],
 clear:['必要な勝ち数を達成！ Aで次へ、Bで工房の一覧へ。','Goal reached! A continues; B returns to the workshop list.','めあてを クリア！ Aで つぎ、Bで えらぶ。'],
 shortClear:['四精の光をつないだ！','You connected the four lights!','しせいの ひかりが つながった！'],
 fallen:['必要な勝ち数に届きませんでした。Aで選択、Bで再挑戦。','The target was not reached. A selects; B tries again.','めあてに とどかなかった。Aで えらぶ、Bで さいちょうせん。'],
 shortLost:['勝ち数が足りなかった。','Not enough round wins.','かちが たりなかった。'],
 end:['全ての工房をクリア！ AかBで一覧へ。','All workshops cleared! A or B returns to the list.','ぜんぶの こうぼうを クリア！ Aか Bで えらぶ。'],
 paused:['一時停止中。メニューかEscで再開。','Paused. Menu or Esc resumes.','やすみちゅう。メニューか Escで さいかい。'],
 load:['札を読み込み中…','Loading the cards…','ふだを よみこみちゅう…'],
 error:['札を読み込めませんでした。','Could not load the cards.','ふだを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],
 display:['四精の札、補正後の数字、前回の勝者、残りの札','Rune cards, adjusted power, previous winner and unplayed cards','しせいの ふだ、けいさんごの かず、まえの かち、のこりの ふだ'],
 up:['上（内訳）','Up (details)','うえ（うちわけ）'],down:['下（内訳）','Down (details)','した（うちわけ）'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],
 music:['音楽','Music','おんがく'],source:['出典','Source notice','しゅってん'],build:['ビルド手順','Build instructions','ビルドの てじゅん'],
 rules:['原作コード','Original rules','げんさく コード'],
} as const;
const benches=[
 ['若葉の卓','Sprout Table','わかばの たく'],['薄明かりの窓','Dawn Window','うすあかりの まど'],
 ['霧のトンネル','Mist Tunnel','きりの トンネル'],['こだまの棚','Echo Shelf','こだまの たな'],
 ['雨上がりの庭','After-rain Garden','あめあがりの にわ'],['二重のしおり','Double Bookmark','にじゅうの しおり'],
 ['夕風のランプ','Evening Lamp','ゆうかぜの ランプ'],['四枚の硝子','Four Panes','よんまいの ガラス'],
 ['暁のリレー','Dawn Relay','あかつきの リレー'],
] as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const KEY:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,' ':D,z:A,x:B,Enter:A,Escape:MENU,p:MENU};
const SAVE='learning-rogue:fantasy-rampage-four-lights:v1';
const asset=(name:string)=>new URL('arcade/fantasy-rampage-four-lights/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const original='https://github.com/T-arg/ID-48-Fantasy-Rampage/blob/8eed78d6aa21d588a02bb122aadbd40275563e49/FRMP_AB/game.h#L392-L437';
export type LightsSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:LightsInk;coreUrl?:string;embedded?:boolean;paused?:boolean;renderDevice?:(s:LightsSlots)=>ReactNode;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(wins:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;};
type View={scene:LightsScene;stage:number;phase:number;detail:boolean;pause:boolean;};
const INIT:View={scene:'cover',stage:0,phase:0,detail:false,pause:false};
function wMask(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 } catch{return 0;}
}
export function FantasyRampageFourLights({languageMode='JAPANESE',palette='original',coreUrl,embedded=false,paused=false,renderDevice,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const mode=useRef({languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore});mode.current={languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const devices=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0,last:0});
 const audio=useRef<LightsSound|null>(null),audioScope=usePocketNativeAudio(),live=useRef(false),lastTouch=useRef(-500);
 const wakeEffects=()=>{
  if(audioScope&&(mode.current.getSfxLevel?.()??0)>0){
   audio.current??=new LightsSound(audioScope);
   audio.current.activateEffects();
  }
 };
 const [view,setView]=useState<View>(INIT),[load,setLoad]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[music,setMusic]=useState(false);
 const flush=()=>{devices.current.keys.clear();devices.current.pointers.clear();devices.current.pulse=0;};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{if(embedded||paused||view.pause||!music)audio.current?.pause();else void audio.current?.resume();},[embedded,paused,view.pause,music]);
 useEffect(()=>{
  let raf=0,ms0=0,bank=0,releasePad=true,prev=0,gamePause=false,scene:LightsScene=trial?'board':'cover',stage=0,unlocked=1,best=0;
  let result=false,reported=false,ended=false,event=0,viewSig='',scratchSig='';
  const abort=new AbortController();
  live.current=false;flush();setLoad(true);setError(false);setView(INIT);
  function clear(){flush();ms0=bank=prev=0;releasePad=true;}
  function visible(){clear();if(document.hidden)audio.current?.pause();else if(!gamePause&&!mode.current.paused)void audio.current?.resume();}
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',visible);
  const start=(w:LightsCore)=>{scene='board';gamePause=result=false;event=0;w.fr_begin(stage,Number(trial));flush();};
  function loop(w:LightsCore,ms:number){
   if(abort.signal.aborted)return;
   const m=mode.current,clock=Math.floor(ms/100),d=devices.current;
   if(document.hidden||m.paused){clear();}else if(!ended){
    if(ms0)bank+=Math.min(132,ms-ms0);
    ms0=ms;
    while(bank>=1000/30){
     bank-=1000/30;
     const gp=wMask();if(!gp)releasePad=false;
     const now=[...d.keys.values(),...d.pointers.values(),d.pulse,releasePad?0:gp].reduce((v,p)=>v|p,0);
     const fresh=(now&~prev)|d.pulse;prev=now;d.pulse=0;
     if(scene==='cover'){if(fresh&(A|B))scene='select';}
     else if(scene==='select'){
      if(fresh&(L|U))stage=Math.max(0,stage-1);else if(fresh&(R|D))stage=Math.min(unlocked-1,stage+1);
      else if(fresh&A)start(w);else if(fresh&B)scene='cover';
     }else if(scene==='end'){if(fresh&(A|B))scene='select';}
     else if(!result){
      if((fresh&MENU)&&!trial)gamePause=!gamePause;
      else if(!gamePause){
       const direction=fresh&L?1:fresh&R?2:fresh&U?3:fresh&D?4:fresh&A?5:fresh&B?6:0;
       if(direction)w.fr_command(direction);
       w.fr_tick();
      }
      if(event!==w.fr_get(10)){
        event=w.fr_get(10);
        if(!audioScope||(m.getSfxLevel?.()??0)>0)audio.current?.effect(w.fr_get(11));
       }
      if(w.fr_get(9)&&!reported){reported=true;m.onPlayable?.();}
      const state=w.fr_get(0);
      if(state>=2){
       const win=state===2;result=true;
       if(trial){ended=true;const score=w.fr_get(27);if(win)m.onScore?.(score);m.onTrialEnd?.(win);}
       else if(win){best=Math.max(best,w.fr_get(27));unlocked=Math.min(LIGHTS_LEVELS,Math.max(unlocked,stage+2));
        try{localStorage.setItem(SAVE,JSON.stringify({best,unlocked}));}catch{/* session only */}
        m.onScore?.(w.fr_get(27));
       }
      }
     }else if(w.fr_get(0)===2){
      if(fresh&A){if(stage===LIGHTS_LEVELS-1)scene='end';else{++stage;start(w);}}
      else if(fresh&B)scene='select';
     }else if(fresh&A)scene='select';else if(fresh&B)start(w);
    }
   }
   const phase=scene==='board'?w.fr_get(0):0,detail=scene==='board'&&!!w.fr_get(26);
   const ui=[scene,stage,phase,+gamePause,+detail].join('/');
   if(ui!==viewSig){viewSig=ui;setView({scene,stage,phase,detail,pause:gamePause});}
   const signature=[ui,m.languageMode,m.palette,scene==='board'&&!m.paused?Math.floor(ms/16):phase,scene!=='board'?clock:0].join('/');
   if(signature!==scratchSig){
    scratchSig=signature;const ctx=lcd.current?.getContext('2d');const st=scene==='board'?lightsSnapshot(w):undefined;
    if(ctx)drawLights(ctx,scene,st,stage,unlocked,gamePause,m.palette,m.languageMode!=='ENGLISH',clock);
    const names=['phase','round','rounds','goal','cursor','used','last','wins','losses','picks','event','note','reveal-tick','choice','card','rival','field','power','rival-power','winner','tie','before','ties','ties-won','trial','level','info','score'];
    const attributes:Record<string,string|number|undefined>={scene,stage,unlocked,pause:+gamePause,hand:st?.hand.map(r=>r.join(':')).join(';'),cards:st?.cards.map(r=>r.join(':')).join(';'),preview:st?.preview.map(r=>r.join(':')).join(';')};
    names.forEach((n,i)=>{attributes[n]=st?.a[i];});
    for(const [name,v] of Object.entries(attributes)){const attr='data-four-lights-'+name;
     if(v===undefined)root.current?.removeAttribute(attr);else if(root.current?.getAttribute(attr)!==String(v))root.current?.setAttribute(attr,String(v));
    }
   }
   raf=requestAnimationFrame(t=>loop(w,t));
  }
  void lightsCore(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;
   if(trial)start(w);else try{
    const save=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(save.unlocked)&&save.unlocked>=1&&save.unlocked<=LIGHTS_LEVELS)unlocked=save.unlocked;
    if(Number.isSafeInteger(save.best)&&save.best>=0)best=save.best;
   }catch{/* first play */}
   live.current=true;setLoad(false);if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>loop(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoad(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(raf);live.current=false;clear();window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',visible);};
 },[audioScope,coreUrl,retry,trial]);

 const t=(v:Parameters<typeof gameText>[1])=>gameText(languageMode,v);
 const press=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const k=e.key.length===1?e.key.toLowerCase():e.key,n=KEY[k];
  if(!n||e.metaKey||e.ctrlKey||e.altKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement)||embedded&&n===MENU)return;
  e.preventDefault();if(!down){devices.current.keys.delete(e.code);return;}
  if(!live.current||paused||e.repeat)return;
  wakeEffects();devices.current.keys.set(e.code,n);devices.current.pulse|=n;
 };
 const down=(e:PointerEvent<HTMLButtonElement>,n:number)=>{
  if(!live.current||paused||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);lastTouch.current=performance.now();wakeEffects();
  devices.current.pointers.set(e.pointerId,n);devices.current.pulse|=n;
 };
 const up=(e:PointerEvent<HTMLButtonElement>)=>devices.current.pointers.delete(e.pointerId);
 const button=(n:number,label:string)=><button key={n} type="button" className={n===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label}
  data-four-lights-control={n} disabled={load||error||paused} onPointerDown={e=>down(e,n)} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
  onClick={e=>{if(!e.detail&&!paused&&live.current&&performance.now()-lastTouch.current>375){wakeEffects();devices.current.pulse|=n;}}}>{n>=A?label:null}</button>;
 const caption=error?T.error:load?T.load:view.scene==='cover'?T.cover:view.scene==='select'?T.select:view.scene==='end'?T.end:
  view.pause?T.paused:view.phase===2?(trial?T.shortClear:T.clear):view.phase===3?(trial?T.shortLost:T.fallen):view.phase===1?T.reveal:view.detail?T.details:trial?T.trial:T.board;
 const slots:LightsSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t(T.display)}/>,
  directions:[button(U,t(T.up)),button(L,t(T.left)),button(D,t(T.down)),button(R,t(T.right))],actions:[button(A,'A'),button(B,'B')],
  menu:!embedded&&view.scene==='board'&&view.phase<2?button(MENU,t(T.menu)):undefined,native:true,compact:embedded};
 return <section className="fantasy-rampage-four-lights arduboy-device" tabIndex={0} ref={root} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={t(T.title)} onKeyDown={e=>press(e,true)} onKeyUp={e=>press(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))flush();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}
   <h1>{t(T.title)}<small>{t(T.edition)}</small></h1>
   <button type="button" aria-pressed={music} onClick={()=>{audio.current??=new LightsSound(audioScope);void audio.current.set(!music).then(setMusic);}}>{t(T.music)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{view.scene==='select'&&!load&&!error&&<strong>{t(benches[view.stage])} · </strong>}{t(caption)}</figcaption></figure>
  {error&&<button type="button" onClick={()=>setRetry(v=>v+1)}>{t(T.retry)}</button>}
  {!embedded&&<footer>Fantasy Rampage © TEAM a.r.g. · Trodoss / JO3RI · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a>{' · '}
   <a href={original} target="_blank" rel="noopener noreferrer">{t(T.rules)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a></footer>}
 </section>;
}
export default FantasyRampageFourLights;
