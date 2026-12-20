import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {RHYTHM_COURSES,RHYTHM_SAVE,rhythmCore,rhythmFrame,rhythmNotes,type RhythmCore} from './beatCore';
import {paintBeat,type BeatPalette,type BeatScene} from './beatVisual';
import {StarlampAudio} from './beatAudio';
import './starlamp-beat.css';

type Lines=readonly [string,string,string];
const text={
 title:['スターランプ・ビート','Starlamp Beat','スターランプ・ビート'],
 edition:['学ロ・星灯リズム工房','Learning Rogue: Starlamp Beat Lab','がくロ・ほしあかり リズムこうぼう'],
 prep:['ステージを準備中…','Getting the stage ready…','ステージを じゅんびちゅう…'],
 error:['ステージを読み込めませんでした。','Could not load the stage.','ステージを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],back:['戻る','Back','もどる'],
 cover:['降りてくるランプを横線に合わせて押す、6レーンのリズムゲーム。Aではじめる。','A six-lane rhythm game. Press when each lamp reaches the gold line. A starts.','ランプが よこせんに きたら、あう ボタンを おす リズムゲーム。Aで はじめる。'],
 select:['左右で曲、Aで開始。Bで練習（記録なし）。','Left/Right selects a track. A plays, B practices without saving.','ひだり・みぎで きょく。Aで スタート、Bで れんしゅう（きろくなし）。'],
 play:['対応する形が線に来たら十字キーかA/B。音を消していても遊べます。','Match shapes to the D-pad or A/B at the line. Audio is optional.','おなじ かたちが せんに きたら、じゅうじキーか A/B。おとを けしても あそべる。'],
 practiceDone:['練習はここまで。AかBで曲一覧へ。','Practice complete. A or B returns to the tracks.','れんしゅうは ここまで。Aか Bで きょくいちらん。'],
 practice:['練習中。順に点くレーンを押してタイミングを確認。','Practice: play each lane in order. This does not unlock tracks.','れんしゅう。じゅんばんに ひかる レーンを おそう。きょくは ふえない。'],
 pause:['一時停止中。MENUまたはEscで再開。','Paused. MENU or Esc resumes.','やすみ。MENU または Escで さいかい。'],
 clear:['クリア！Aで次の曲、Bで曲一覧へ。','Clear! A plays the next track; B returns to tracks.','クリア！Aで つぎの きょく。Bで きょくいちらん。'],
 end:['全曲をクリアしました！AかBで曲一覧へ。','You cleared every track! A or B returns to tracks.','ぜんぶの きょくを クリア！Aか Bで きょくいちらん。'],
 miss:['あと少し。Aでやり直し、Bで曲一覧。','So close. A retries; B returns to tracks.','あとすこし。Aで もういちど。Bで きょくいちらん。'],
 shortClear:['リズムをつかんだ！','You found the beat!','リズムを つかんだ！'],
 shortMiss:['またリズムに挑戦しよう。','Try the beat again.','また リズムに ちょうせんしよう。'],
 source:['出典','Source notice','しゅってん'], build:['ビルド手順','Build instructions','ビルドてじゅん'],
 music:['曲','Music','きょく'],effects:['効果音','Effects','こうかおん'], volume:['音量','Volume','おんりょう'],
 normal:['判定：ふつう','Timing: standard','はんてい：ふつう'],wide:['判定：広め','Timing: wider','はんてい：ひろめ'],
 l:['左','Left','ひだり'],r:['右','Right','みぎ'],u:['上','Up','うえ'],d:['下','Down','した'],menu:['メニュー','Menu','メニュー'],
 canvas:['6レーンのリズム画面','Six-lane rhythm display','6レーンの リズムがめん'], hits:['ヒット','Hits','ヒット']
} as const;
const tracks:readonly Lines[]=[
 ['風見ランプ','Wind Lamp','かざみランプ'],['帰り道の灯り','Lantern Lane','かえりみちの あかり'],
 ['青い窓のワルツ','Blue Window','あおい まど'],['屋上の星座','Rooftop Stars','おくじょうの せいざ'],
 ['雨音ペーパー','Paper Rain','あまおとペーパー'],['光のお祭り','Festival of Light','ひかりの おまつり']
];
const ASSET='arcade/starlamp-beat-lab/';
const SETTINGS='learning-rogue:starlamp-beat:settings';
const source=(file:string)=>new URL(ASSET+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const keys:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,Escape:64,p:64};
type Slots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={languageMode?:LanguageMode;palette?:BeatPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;renderDevice?:(slots:Slots)=>ReactNode;
 onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(ok:boolean)=>void;onScore?:(score:number)=>void;onNativePause?:()=>void;};
type Settings={music:boolean;effects:boolean;volume:number;wide:boolean};
const standard:Settings={music:true,effects:true,volume:.72,wide:false};
function preferences():Settings{
 try{
  const a=JSON.parse(localStorage.getItem(SETTINGS)??'{}');
  return {music:a.music!==false,effects:a.effects!==false,wide:a.wide===true,
   volume:typeof a.volume==='number'&&Number.isFinite(a.volume)?Math.max(0,Math.min(1,a.volume)):.72};
 }catch{return standard;}
}
type Card={scene:BeatScene;course:number;mode:number;phase:number;pause:boolean;hit:number;goal:number;finished:boolean};
const initial:Card={scene:'cover',course:0,mode:0,phase:0,pause:false,hit:0,goal:0,finished:false};
function padBits(){
 try{
  const gamepad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);if(!gamepad)return 0;
  const [x=0,y=0]=gamepad.axes;
  return (gamepad.buttons[14]?.pressed||x<-.4?1:0)|(gamepad.buttons[15]?.pressed||x>.4?2:0)|
   (gamepad.buttons[12]?.pressed||y<-.4?4:0)|(gamepad.buttons[13]?.pressed||y>.4?8:0)|
   (gamepad.buttons[0]?.pressed?16:0)|(gamepad.buttons[1]?.pressed?32:0)|(gamepad.buttons[9]?.pressed?64:0);
 }catch{return 0;}
}
export function StarlampBeatLab({languageMode='JAPANESE',palette='pocket',embedded=false,paused=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore,onNativePause}:Props){
 const short=embedded&&Boolean(onTrialEnd),host=useRef<HTMLElement>(null),sheet=useRef<HTMLCanvasElement>(null);
 const scope=usePocketNativeAudio(),audio=useRef<StarlampAudio|undefined>(undefined),ready=useRef(false),pointerAt=useRef(-600);
 const input=useRef({key:new Map<string,number>(),touch:new Map<number,number>(),edge:0});
 const [ui,setUi]=useState(initial),[settings,setSettings]=useState(preferences),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const shared=useRef({languageMode,palette,paused,settings,onPlayable,onTrialEnd,onScore,onNativePause,scope});
 shared.current={languageMode,palette,paused,settings,onPlayable,onTrialEnd,onScore,onNativePause,scope};
 const clearInput=()=>{input.current.key.clear();input.current.touch.clear();input.current.edge=0;};
 const audioNow=()=>{if(!audio.current)audio.current=new StarlampAudio(shared.current.scope);return audio.current;};
 function ensureAudio(gesture:boolean){const p=shared.current.settings;if(p.volume>0&&(p.music||p.effects))audioNow().unlock(gesture);}
 useEffect(()=>()=>{audio.current?.end();audio.current=undefined;},[scope]);
 useEffect(()=>{if(paused){audio.current?.quiet();clearInput();}},[paused]);
 function update(partial:Partial<Settings>){
  const now={...shared.current.settings,...partial};shared.current.settings=now;setSettings(now);
  try{localStorage.setItem(SETTINGS,JSON.stringify(now));}catch{/* session only */}
  if(!paused){audio.current?.sync(now.music?now.volume:0,now.effects?now.volume:0,!document.hidden);ensureAudio(true);}
 }
 useEffect(()=>{
  const abort=new AbortController(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene:BeatScene=short?'stage':'cover',track=0,unlocked=1,best=0,frame=0,last=0,bank=0,prev=0,neutral=false;
  let halted=false,reported=false,discovered=false,completed=false,view='',paint='',lastEvent=0,lastPulse=-999;
  ready.current=false;clearInput();setLoading(true);setError(false);setUi(initial);
  let running:RhythmCore|undefined;
  function reset(){
   clearInput();last=bank=prev=0;neutral=false;audio.current?.quiet();
   if(!short&&scene==='stage'&&!reported)halted=true;
  }
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
  function begin(c:RhythmCore,mode:number){
   c.rb_begin(track,mode,Number(shared.current.settings.wide));
   scene='stage';halted=reported=discovered=completed=false;lastEvent=0;lastPulse=-999;clearInput();ensureAudio(false);
  }
  function step(c:RhythmCore,edge:number){
   if(scene==='cover'){if(edge&16)scene='select';return;}
   if(scene==='select'){
    if(edge&(1|4))track=Math.max(0,track-1);
    else if(edge&(2|8))track=Math.min(unlocked-1,track+1);
    else if(edge&16)begin(c,0);
    else if(edge&32)begin(c,2);
    else if(edge&64)scene='cover';
    return;
   }
   const p=c.rb_get(0);
   if(p!==0){
    if(short)return;
    if(edge&32||completed&&edge&16){completed=false;scene='select';return;}
    if(edge&16){
     if(c.rb_get(2)===2){scene='select';return;}
     if(p===1&&track===RHYTHM_COURSES-1){completed=true;return;}
     if(p===1)track++;
     begin(c,0);
    }
    return;
   }
   if(edge&64){if(embedded)shared.current.onNativePause?.();else halted=!halted;if(halted)audio.current?.quiet();return;}
   if(halted)return;
   c.rb_tick(edge&63);
   const now=c.rb_get(1),lead=c.rb_get(20),spacing=c.rb_get(6)*2,n=now-lead;
   if(c.rb_get(0)===0&&n%spacing===0&&n/spacing!==lastPulse&&now<c.rb_get(23)+12){
    lastPulse=n/spacing;audio.current?.pulse(track,lastPulse);
   }
  }
  function tick(c:RhythmCore,now:number){
   if(abort.signal.aborted)return;
   const o=shared.current,active=input.current;
   const audible=!o.paused&&!halted&&!document.hidden&&scene==='stage';
   audio.current?.sync(o.settings.music?o.settings.volume:0,o.settings.effects?o.settings.volume:0,audible);
   if(o.paused||document.hidden){last=bank=prev=0;neutral=false;clearInput();}
   else{
    if(last)bank+=Math.min(120,now-last);last=now;
    while(bank>=1000/60){
     bank-=1000/60;
     const pad=padBits();if(!pad)neutral=true;
     let bits=neutral?pad:0;for(const v of active.key.values())bits|=v;for(const v of active.touch.values())bits|=v;
     const edge=(bits&~prev)|active.edge;active.edge=0;prev=bits;
     if(!short||!reported)step(c,edge);
    }
   }
   const f=rhythmFrame(c);
   if(scene==='stage'){
    if(f.event!==lastEvent){lastEvent=f.event;if(audible)audio.current?.feedback(f.lastMask,f.judge);}
    if(f.qualified&&!discovered){discovered=true;if(f.mode!==2)o.onPlayable?.();}
    if(f.phase&&!reported){
     reported=true;const win=f.phase===1;
     if(audible)audio.current?.result(win);
     if(f.mode===0){
      if(win){unlocked=Math.min(RHYTHM_COURSES,Math.max(unlocked,track+2));o.onScore?.(f.score);}
      best=Math.max(best,f.score);try{localStorage.setItem(RHYTHM_SAVE,JSON.stringify({unlocked,best}));}catch{/* session only */}
     }
     if(short)o.onTrialEnd?.(win);
    }
   }
   const next={scene,course:track,mode:f.mode,phase:f.phase,pause:halted,hit:f.hit,goal:f.goal,finished:completed};
   const sig=JSON.stringify(next);if(view!==sig){view=sig;setUi(next);}
   const render=[sig,o.palette,o.languageMode,o.settings.wide,o.paused,unlocked,best,scene==='stage'?f.tick:0].join(':');
   if(paint!==render){
    paint=render;const notes=rhythmNotes(c,f.count);const context=sheet.current?.getContext('2d');
    if(context)paintBeat(context,scene,f,notes,track,unlocked,best,o.palette,o.languageMode!=='ENGLISH',halted||o.paused,o.settings.wide,reduce);
    const activeNotes=notes.filter(n=>n.state===0).slice(0,12).map(n=>n.time+','+n.key).join(';');
    const props={...f,qualified:f.mode===2?0:f.qualified,scene,level:track,unlocked,best,pause:+halted,hostpause:+o.paused,visible:activeNotes};
    for(const [k,v] of Object.entries(props)){const name='data-beat-'+k.toLowerCase();if(host.current?.getAttribute(name)!==String(v))host.current?.setAttribute(name,String(v));}
   }
   frame=requestAnimationFrame(ms=>tick(c,ms));
  }
  void rhythmCore(coreUrl??source('core.wasm'),abort.signal).then(c=>{
   if(abort.signal.aborted)return;
   running=c;
   if(short)begin(c,1);
   else{
    c.rb_begin(0,0,Number(shared.current.settings.wide));
    try{
     const save=JSON.parse(localStorage.getItem(RHYTHM_SAVE)??'{}');
     if(Number.isInteger(save.unlocked)&&save.unlocked>0&&save.unlocked<=RHYTHM_COURSES)unlocked=save.unlocked;
     if(Number.isSafeInteger(save.best)&&save.best>=0)best=save.best;
    }catch{/* fresh file */}
   }
   ready.current=true;setLoading(false);focusPocketCabinet(host.current);frame=requestAnimationFrame(ms=>tick(c,ms));
  }).catch(()=>{if(!abort.signal.aborted){setLoading(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(frame);ready.current=false;clearInput();
   if(running)audio.current?.quiet();window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);};
 },[short,embedded,coreUrl,retry]);
 const tr=(a:Lines)=>a[languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0];
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const b=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!b||e.metaKey||e.altKey||e.ctrlKey||e.target instanceof HTMLInputElement||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const t=input.current;
  if(!down){t.key.delete(e.code);return;}
  if(!ready.current||paused||e.repeat)return;
  ensureAudio(true);t.key.set(e.code,b);t.edge|=b;
 };
 const release=(e:PointerEvent<HTMLButtonElement>)=>input.current.touch.delete(e.pointerId);
 const button=(bit:number,label:string)=><button type="button" key={bit} className={bit===64?'arduboy-case-reset':'arduboy-control'} data-beat-control={bit}
  aria-label={label} disabled={loading||error||paused} onPointerDown={e=>{
   if(e.button!==0||!ready.current||paused)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);pointerAt.current=performance.now();
   ensureAudio(true);input.current.touch.set(e.pointerId,bit);input.current.edge|=bit;
  }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
  onClick={e=>{if(!e.detail&&ready.current&&!paused&&performance.now()-pointerAt.current>375){ensureAudio(true);input.current.edge|=bit;}}}>{bit>=16?label:null}</button>;
 const {scene,course,mode,phase,pause,hit,goal,finished}=ui;
 const copy=error?text.error:loading?text.prep:scene==='cover'?text.cover:scene==='select'?text.select:pause?text.pause:finished?text.end:
   phase!==0&&mode===2?text.practiceDone:phase===1?(short?text.shortClear:text.clear):phase===2?(short?text.shortMiss:text.miss):mode===2?text.practice:text.play;
 const slots:Slots={lcd:<canvas ref={sheet} width={128} height={64} aria-label={tr(text.canvas)+(scene==='stage'?' · '+tr(text.hits)+' '+hit+' / '+goal:'')}/>,
  directions:[button(4,tr(text.u)),button(1,tr(text.l)),button(8,tr(text.d)),button(2,tr(text.r))],actions:[button(16,'A'),button(32,'B')],
  menu:!embedded&&(scene==='stage'&&!phase||scene==='select')?button(64,tr(text.menu)):undefined,compact:embedded,native:true};
 return <section ref={host} className="starlamp-beat-lab arduboy-device" tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(text.title)} data-beat-ready={!loading&&!error} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(text.back)}</button>}
   <h1>{tr(text.title)}<small>{tr(text.edition)}</small></h1>
   <div className="beat-opts">
    <button type="button" data-beat-music aria-pressed={settings.music} onClick={()=>update({music:!settings.music})}>{tr(text.music)}</button>
    <button type="button" data-beat-effects aria-pressed={settings.effects} onClick={()=>update({effects:!settings.effects})}>{tr(text.effects)}</button>
    <label>{tr(text.volume)}<input type="range" min={0} max={100} value={Math.round(settings.volume*100)}
      data-beat-volume onChange={e=>update({volume:Number(e.currentTarget.value)/100})} aria-label={tr(text.volume)}/></label>
    {(scene!=='stage'||phase!==0)&&<button type="button" data-beat-wide-toggle aria-pressed={settings.wide} onClick={()=>update({wide:!settings.wide})}>{tr(settings.wide?text.wide:text.normal)}</button>}
   </div>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{scene==='select'&&<strong>{tr(tracks[course])} · </strong>}{tr(copy)}</figcaption></figure>
  {error&&<button type="button" onClick={()=>setRetry(x=>x+1)}>{tr(text.retry)}</button>}
  {!embedded&&<footer><a href={source('SOURCE.txt')} target="_blank" rel="noreferrer">{tr(text.source)}</a>{' · '}
   <a href={source('COPYING.txt')} target="_blank" rel="noreferrer">BSD-3 with author exceptions</a>{' · '}
   <a href={source('BUILD.txt')} target="_blank" rel="noreferrer">{tr(text.build)}</a></footer>}
 </section>;
}
export default StarlampBeatLab;
