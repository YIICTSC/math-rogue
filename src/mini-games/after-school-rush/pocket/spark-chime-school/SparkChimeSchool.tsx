import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {chimeState,loadChime,SPARK_SAVE,type ChimeCore} from './chimeCore';
import {paintChime,type ChimeScene,type ChimePalette} from './chimeVisual';
import {ChimeSound} from './chimeSound';
import {SPARK_TOPICS,sparkChoiceText,sparkChoices,sparkRow} from './questions';
import './spark-chime.css';
type Text=readonly [string,string,string];
const lang={
 title:['ひらめきチャイム','Spark Chime','ひらめきチャイム'],school:['学ロ・早押し学び部','Learning Rogue: Buzzer Club','がくロ・はやおし まなびぶ'],
 cover:['Aで始める','A starts','Aで はじめる'],select:['左右で分野を選ぶ。上下で ひとり／ふたり、Aで開始。','Left/Right: topic. Up/Down: solo or local duel. A to start.','ひだり みぎで えらぶ。うえ したで ひとり・ふたり、Aで はじめる。'],
 ready:['チャイムを待とう。早押しのボタンはまだ押さない。','Wait for the chime before buzzing.','チャイムを まとう。ボタンは まだ おさない。'],
 buzz:['1Pは左。二人対戦では2PはBで早押し。','1P buzzes with Left. In local duel, 2P buzzes with B.','1Pは ひだり。ふたりでは 2Pは Bで はやおし。'],
 tie:['同時！ 一度離して押し直そう。','Same time! Release and buzz again.','おなじ じかん！ はなして おしなおそう。'],
 first:['1Pの番。上・左・下で答えを選ぶ。','1P answers with Up, Left, or Down.','1Pの ばん。うえ・ひだり・したで こたえる。'],
 second:['2Pの番。A・右・Bで答えを選ぶ。','2P answers with A, Right, or B.','2Pの ばん。A・みぎ・Bで こたえる。'],
 cpu:['ロボットが考え中。','The practice robot is thinking.','ロボットが かんがえちゅう。'],
 review:['答え合わせ','Answer review','こたえあわせ'],win:['クリア！','Cleared!','クリア！'],
 lose:['つぎも挑戦しよう！','Try another round!','つぎも チャレンジ！'],draw:['引き分け！','Draw!','ひきわけ！'],
 mode:['二人対戦','Two players','ふたりたいせん'],pace:['ゆっくり','Wide time','ゆっくり'],
 audio:['効果音','Effects','こうかおん'],volume:['音量','Volume','おんりょう'],pause:['一時停止','Pause','いちじていし'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 back:['もどる','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
 retry:['もう一度読み込む','Load again','もういちど よみこむ'],
 shapes:['角はいくつ？','How many corners?','かどは いくつ？']
} as const;
const source=(file:string)=>new URL('arcade/spark-chime-school/'+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const SETTINGS='learning-rogue:spark-chime-school:settings',keys:Record<string,number>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,Escape:64,p:64};
const standard={wide:false,sfx:true,volume:.72,local:false};
function prefs(){try{const p=JSON.parse(localStorage.getItem(SETTINGS)||'null');return p?{wide:p.wide===true,sfx:p.sfx!==false,volume:typeof p.volume==='number'?Math.max(0,Math.min(1,p.volume)):.72,local:p.local===true}:standard;}catch{return standard;}}
function records(){try{const b=JSON.parse(localStorage.getItem(SPARK_SAVE)||'[]');return Array.from({length:6},(_,i)=>Number.isInteger(b[i])&&b[i]>=0&&b[i]<=8?b[i]:0);}catch{return Array<number>(6).fill(0);}}
type Slots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true};
type Props={languageMode?:LanguageMode;palette?:ChimePalette;embedded?:boolean;paused?:boolean;coreUrl?:string;
 renderDevice?:(p:Slots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(win:boolean)=>void;onScore?:(n:number)=>void};
type Display={scene:ChimeScene;topic:number;mode:number;phase:number;q:number;owner:number;p1:number;p2:number;tie:boolean;right:number;halted:boolean};
const blank:Display={scene:'cover',topic:0,mode:0,phase:0,q:0,owner:-1,p1:0,p2:0,tie:false,right:-1,halted:false};
function pad(){
 try{
  const p=Array.from(navigator.getGamepads?.()??[]).find(value=>value?.connected);if(!p)return 0;
  const x=p.axes[0]??0,y=p.axes[1]??0;
  return (p.buttons[14]?.pressed||x<-.4?1:0)|(p.buttons[15]?.pressed||x>.4?2:0)|(p.buttons[12]?.pressed||y<-.4?4:0)|
   (p.buttons[13]?.pressed||y>.4?8:0)|(p.buttons[0]?.pressed?16:0)|(p.buttons[1]?.pressed?32:0)|(p.buttons[9]?.pressed?64:0);
 }catch{return 0;}
}
export function SparkChimeSchool({languageMode='JAPANESE',palette='pocket',embedded=false,paused=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const short=embedded&&Boolean(onTrialEnd),host=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const audio=useRef<ChimeSound|undefined>(undefined),scope=usePocketNativeAudio(),ready=useRef(false),lastPointer=useRef(-999);
 const buttons=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queued:0});
 const [settings,setSettings]=useState(prefs),[display,setDisplay]=useState(blank),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const latest=useRef({languageMode,palette,paused,scope,settings,onPlayable,onTrialEnd,onScore});latest.current={languageMode,palette,paused,scope,settings,onPlayable,onTrialEnd,onScore};
 const resetInput=()=>{buttons.current.keys.clear();buttons.current.touch.clear();buttons.current.queued=0;};
 const sound=(gesture:boolean)=>{if(!latest.current.settings.sfx)return;if(!audio.current)audio.current=new ChimeSound(latest.current.scope);audio.current.activate(gesture);};
 useEffect(()=>()=>{audio.current?.close();audio.current=undefined;},[scope]);
 useEffect(()=>{if(paused){audio.current?.quiet();resetInput();}},[paused]);
 const change=(delta:Partial<typeof standard>)=>{
  const next={...latest.current.settings,...delta};latest.current.settings=next;setSettings(next);
  try{localStorage.setItem(SETTINGS,JSON.stringify(next));}catch{/* optional */}
  if(next.sfx)sound(true);else audio.current?.quiet();
 };
 useEffect(()=>{
  const abort=new AbortController();let id=0,start=0,bank=0,prev=0,neutral=false,header='',rendered='',event=-1;
  let scene:ChimeScene=short?'play':'cover',topic=0,halted=false,finished=false,reported=false,roundLocal=false,best=Array<number>(6).fill(0);
  ready.current=false;resetInput();setLoading(true);setError(false);setDisplay(blank);
  const interrupt=()=>{resetInput();start=bank=prev=0;neutral=false;audio.current?.quiet();if(!short&&scene==='play'&&!finished)halted=true;};
  window.addEventListener('blur',interrupt);document.addEventListener('visibilitychange',interrupt);
  const begin=(core:ChimeCore)=>{
   roundLocal=!short&&latest.current.settings.local;scene='play';halted=finished=reported=false;event=-1;
   core.sc_begin(topic,short?1:roundLocal?2:0,Number(!short&&latest.current.settings.wide));sound(false);
  };
  const step=(core:ChimeCore,held:number,edge:number)=>{
   if(scene==='cover'){if(edge&16)scene='select';return;}
   if(scene==='select'){
    if(edge&1)topic=(topic+5)%6;else if(edge&2)topic=(topic+1)%6;
    else if(edge&(4|8))change({local:!latest.current.settings.local});
    else if(edge&16)begin(core);else if(edge&(32|64))scene='cover';return;
   }
   if(finished){if(!short){if(edge&32)scene='select';else if(edge&16)begin(core);}return;}
   if((edge&64)&&!embedded){halted=!halted;if(halted)audio.current?.quiet();return;}
   if(!halted)core.sc_step(held&63);
  };
  const loop=(core:ChimeCore,now:number)=>{
   if(abort.signal.aborted)return;
   const t=latest.current,input=buttons.current,audible=!t.paused&&!halted&&!document.hidden&&scene==='play';
   audio.current?.level(t.settings.sfx&&audible?t.settings.volume:0);
   if(t.paused||document.hidden){start=bank=prev=0;neutral=false;resetInput();}
   else{
    if(start)bank+=Math.min(now-start,120);start=now;
    while(bank>=1000/60){
     bank-=1000/60;const b=pad();if(!b)neutral=true;let down=neutral?b:0;
     for(const n of input.keys.values())down|=n;for(const n of input.touch.values())down|=n;
     down|=input.queued;input.queued=0;const edge=down&~prev;prev=down;step(core,down,edge);
    }
   }
   const f=chimeState(core);
   if(scene==='play'){
    if(f.serial!==event){event=f.serial;if(audible)audio.current?.event(f.event);}
    if(f.qualified&&!reported){reported=true;t.onPlayable?.();}
    if(!finished&&f.phase>=5){
     finished=true;
     if(short)t.onTrialEnd?.(f.phase===5);
     if(f.mode===0){best[topic]=Math.max(best[topic],f.p1);try{localStorage.setItem(SPARK_SAVE,JSON.stringify(best));}catch{/* optional */}if(f.phase===5)t.onScore?.(f.p1*100);}
    }
   }
   const d:Display={scene,topic,mode:f.mode,phase:f.phase,q:f.q,owner:f.owner,p1:f.p1,p2:f.p2,tie:f.event===4,right:f.right,halted};
   const sign=JSON.stringify(d);
   if(sign!==header){header=sign;setDisplay(d);}
   const redraw=[sign,f.age,f.serial,t.palette,t.languageMode,t.settings.local,t.settings.wide,t.paused,best[topic]].join(':');
   if(redraw!==rendered){
    rendered=redraw;const c=canvas.current?.getContext('2d');
    if(c)paintChime(c,scene,f,topic,t.settings.local,t.settings.wide,best[topic],t.languageMode!=='ENGLISH',t.palette,t.paused||halted);
    for(const [k,v] of Object.entries({...f,scene,topic,halted:+halted,local:+t.settings.local,hostpause:+t.paused})){
     const a='data-spark-'+k;if(host.current?.getAttribute(a)!==String(v))host.current?.setAttribute(a,String(v));
    }
   }
   id=requestAnimationFrame(n=>loop(core,n));
  };
  void loadChime(coreUrl??source('core.wasm'),abort.signal).then(core=>{
   if(abort.signal.aborted)return;best=short?best:records();
   if(short)begin(core);else core.sc_begin(0,0,0);
   ready.current=true;setLoading(false);focusPocketCabinet(host.current);id=requestAnimationFrame(t=>loop(core,t));
  }).catch(()=>{if(!abort.signal.aborted){setError(true);setLoading(false);}});
  return()=>{abort.abort();cancelAnimationFrame(id);ready.current=false;resetInput();audio.current?.quiet();window.removeEventListener('blur',interrupt);document.removeEventListener('visibilitychange',interrupt);};
 },[short,embedded,coreUrl,retry]);
 const tr=(x:Text)=>x[languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0];
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLInputElement||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  if(embedded&&k===64)return;
  e.preventDefault();
  if(!down){buttons.current.keys.delete(e.code);return;}
  if(e.repeat||!ready.current||paused)return;
  sound(true);buttons.current.keys.set(e.code,k);buttons.current.queued|=k;
 }
 const release=(e:PointerEvent<HTMLButtonElement>)=>buttons.current.touch.delete(e.pointerId);
 const btn=(k:number,label:string)=><button key={k} type="button" aria-label={label} data-spark-control={k}
  className={k===64?'arduboy-case-reset':'arduboy-control'} disabled={loading||error||paused}
  onPointerDown={e=>{if(e.button!==0||!ready.current||paused)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);lastPointer.current=performance.now();
    sound(true);buttons.current.touch.set(e.pointerId,k);buttons.current.queued|=k;}}
  onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release}
  onClick={e=>{if(!e.detail&&!paused&&ready.current&&performance.now()-lastPointer.current>375){sound(true);buttons.current.queued|=k;}}}>{k>=16?label:null}</button>;
 const {scene,topic,mode,phase,q,owner,p1,p2,tie,right,halted}=display;
 const row=sparkRow(topic,q,mode),vals=sparkChoices(row,q,topic,mode);
 const names:Record<number,Text>={0:['円','circle','まる'],3:['三角形','triangle','さんかく'],4:['四角形','square','しかく'],5:['五角形','pentagon','ごかくけい'],
  6:['六角形','hexagon','ろっかくけい'],7:['七角形','heptagon','ななかくけい'],8:['八角形','octagon','はっかくけい'],9:['九角形','nonagon','きゅうかくけい']};
 const title=row.polygon===undefined?row.prompt:tr(names[row.polygon])+' · '+tr(lang.shapes);
 const copy=scene==='cover'?tr(lang.cover):scene==='select'?tr(lang.select):
  phase===0?tr(lang.ready):phase===1?tr(tie?lang.tie:lang.buzz):
  phase===2||phase===3?tr(owner===1?lang.first:mode===2?lang.second:lang.cpu):
  phase===4?tr(lang.review)+(right<0?'':' '+sparkChoiceText(row,vals[right])):
  tr(phase===5?lang.win:phase===7?lang.draw:lang.lose)+' '+p1+' : '+p2;
 const desc=!halted&&scene==='play'&&phase>=1&&phase<5?title+' · '+copy+(phase===3?' '+vals.map(n=>sparkChoiceText(row,n)).join(' / '):''):copy;
 const frame:Slots={lcd:<canvas ref={canvas} width={128} height={64} role="img" aria-label={desc}/>,
  directions:[btn(4,tr(lang.up)),btn(1,tr(lang.left)),btn(8,tr(lang.down)),btn(2,tr(lang.right))],
  actions:[btn(16,'A'),btn(32,'B')],menu:!embedded&&scene==='play'&&phase<5?btn(64,tr(lang.pause)):undefined,native:true,compact:embedded};
 return <section className="spark-chime-school arduboy-device" ref={host} tabIndex={0} aria-label={tr(lang.title)} lang={languageMode==='ENGLISH'?'en':'ja'}
   data-spark-ready={!loading&&!error} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
   onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))resetInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(lang.back)}</button>}
   <h1>{tr(lang.title)}<small>{tr(lang.school)}</small></h1>
   <div className="spark-opts">
    {scene!=='play'&&<button type="button" data-spark-duel aria-pressed={settings.local} onClick={()=>change({local:!settings.local})}>{tr(lang.mode)}</button>}
    {scene!=='play'&&<button type="button" data-spark-pace aria-pressed={settings.wide} onClick={()=>change({wide:!settings.wide})}>{tr(lang.pace)}</button>}
    <button type="button" data-spark-audio aria-pressed={settings.sfx} onClick={()=>change({sfx:!settings.sfx})}>{tr(lang.audio)}</button>
    <label>{tr(lang.volume)}<input data-spark-volume type="range" min={0} max={100} value={Math.round(settings.volume*100)} aria-label={tr(lang.volume)}
     onChange={e=>change({volume:Number(e.currentTarget.value)/100})}/></label>
   </div>
  </header>}
  <figure>{renderDevice?renderDevice(frame):<PocketDeviceFrame {...frame}/>}<figcaption className="spark-instructions" aria-live="polite">
    {scene==='select'&&<strong>{tr(SPARK_TOPICS[topic])} · </strong>}{copy}</figcaption>
  </figure>
  {error&&<button type="button" onClick={()=>setRetry(v=>v+1)}>{tr(lang.retry)}</button>}
  {!embedded&&<footer><a href={source('SOURCE.txt')} target="_blank" rel="noreferrer">{tr(lang.source)}</a>{' · '}
   <a href={source('COPYING.txt')} target="_blank" rel="noreferrer">MIT</a>{' · '}<a href={source('BUILD.txt')} target="_blank" rel="noreferrer">{tr(lang.build)}</a></footer>}
 </section>;
}
export default SparkChimeSchool;
