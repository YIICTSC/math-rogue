import {useEffect,useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadRally,rallyAsset,type RallyPort,type RallyFrame,RALLY_KEYS as K} from './rallyPort';
import {RallyLCD,type Language,type Palette,type Mode,formatClock} from './rallyPaint';
import './research-rally.css';
const source='https://github.com/tonym128/ArduRacer/tree/8a661c0fb50edc51eac80b0285b6dbbc1b6843e0';
const dirs=['up','left','down','right'] as const;
const pc:Record<string,number>={ArrowLeft:K.left,ArrowRight:K.right,ArrowUp:K.up,ArrowDown:K.down,
 a:K.left,d:K.right,w:K.up,s:K.down,z:K.a,x:K.b,Enter:K.a,Escape:K.up};
const jTrack=['校庭の試験走行','温室外周コース','夕暮れパドック','水路の切り返し','観測所の外周','学園グランツアー'];
const eTrack=['Schoolyard Circuit','Glasshouse Loop','Dusk Paddock','Canal Switchback','Observatory Loop','Academy Grand Tour'];
export type ResearchRallyProps={embedded?:boolean;untimedTrial?:boolean;paused?:boolean;language?:Language;palette?:Palette;coreBytes?:BufferSource;
 seed?:number;onBack?:()=>void;onPlayable?:()=>void;onScore?:(score:number)=>void;onTrialEnd?:(won:boolean)=>void};
const text=(l:Language,a:string,b:string)=>l==='ja'?a:b;
type Runtime={mode:Mode;select:number;unlocked:number;remaining:number;at:number;elapsed:number;timer:number;score:number;pad:number;edges:number;done:boolean};
function initial():Runtime{return {mode:'loading',select:0,unlocked:0,remaining:0,at:0,elapsed:0,timer:0,score:0,pad:0,edges:0,done:false};}
export default function ResearchRallyPilot({embedded=false,paused=false,language='ja',palette='original',coreBytes,
 untimedTrial=false,onBack,onPlayable,onTrialEnd,onScore}:ResearchRallyProps){
 const [f,show]=useState<RallyFrame|null>(null),[mode,sMode]=useState<Mode>('loading'),[select,sSelect]=useState(0),[count,sCount]=useState(3);
 const [best,sBest]=useState<Record<number,number>>({}),[retry,sRetry]=useState(0),[held,sHeld]=useState(0);
 const runtime=useRef(initial()),engine=useRef<RallyPort|null>(null),latest=useRef<RallyFrame|null>(null);
 const keyHeld=useRef(new Map<string,number>()),touchHeld=useRef(new Map<number,number>());
 const cfg=useRef({embedded,untimedTrial,paused,onBack,onPlayable,onTrialEnd,onScore});cfg.current={embedded,untimedTrial,paused,onBack,onPlayable,onTrialEnd,onScore};
 const label=(a:string,b:string)=>text(language,a,b);
 const nextMode=(m:Mode)=>{runtime.current.mode=m;sMode(m);};
 const report=(v:RallyFrame)=>{latest.current=v;show(v);};
 const clear=()=>{keyHeld.current.clear();touchHeld.current.clear();runtime.current.edges=0;sHeld(0);};
 const selectAt=(v:number)=>{runtime.current.select=v;sSelect(v);};
 function launch(){
  const p=engine.current,c=cfg.current,state=runtime.current;if(!p)return;
  report(p.start(c.embedded?0:state.select,c.embedded,c.untimedTrial));state.remaining=2700;state.score=0;state.elapsed=0;state.done=false;
  clear();sCount(3);nextMode('count');
 }
 function press(bit:number){
  const c=cfg.current,s=runtime.current,p=engine.current;
  if(!p||c.paused||document.hidden)return;
  if(s.mode==='intro'&&bit===K.a){if(c.embedded)launch();else nextMode('select');return;}
  if(s.mode==='select'){
   if(bit===K.left||bit===K.up)selectAt((s.select+5)%6);
   if(bit===K.right||bit===K.down)selectAt((s.select+1)%6);
   if(bit===K.a&&s.select<=s.unlocked)launch();
   if(bit===K.b)nextMode('intro');return;
  }
  if(s.mode==='clear'&&!c.embedded&&bit===K.a){
   selectAt(s.select<5?s.select+1:0);nextMode('select');return;
  }
  if(s.mode==='timeout'&&!c.embedded&&bit===K.a){launch();return;}
  if(s.mode==='drive'||s.mode==='pause')s.edges|=bit;
 }
 useEffect(()=>{
  let live=true;runtime.current=initial();engine.current=null;latest.current=null;show(null);sBest({});sSelect(0);nextMode('loading');clear();
  loadRally(coreBytes,embedded&&untimedTrial).then(h=>{if(live){engine.current=h;report(h.start(0,embedded,untimedTrial));nextMode('intro');}},()=>{if(live)nextMode('error');});
  return()=>{live=false;engine.current=null;};
 },[coreBytes,embedded,untimedTrial,retry]);
 useEffect(()=>{if(paused)clear();},[paused]);
 useEffect(()=>{
  let handle=0,last=0;
  function frame(loop:number){
   const c=cfg.current,s=runtime.current,h=engine.current;
   const dt=last?Math.max(0,Math.min(150,loop-last)):0;last=loop;
   let pad=0;
   try{
    const g=navigator.getGamepads?.().find(x=>x?.connected);
    if(g)pad=(g.buttons[14]?.pressed||g.axes[0]<-.55?K.left:0)|(g.buttons[15]?.pressed||g.axes[0]>.55?K.right:0)
            |(g.buttons[12]?.pressed?K.up:0)|(g.buttons[13]?.pressed?K.down:0)|(g.buttons[0]?.pressed?K.a:0)|(g.buttons[1]?.pressed?K.b:0);
   }catch{/* Some iframe policies do not provide the Gamepad API. */}
   const edges=pad&~s.pad;s.pad=pad;
   if(edges)for(const key of [K.a,K.b,K.left,K.right,K.up,K.down])if(edges&key)press(key);
   if(h&&!c.paused&&!document.hidden){
    if(s.mode==='count'){
     s.remaining-=dt;
     const shown=Math.max(1,Math.ceil(s.remaining/900));sCount(shown);
     if(s.remaining<=0){s.elapsed=0;s.edges=0;nextMode('drive');if(c.embedded)c.onPlayable?.();}
    }else if(s.mode==='drive'||s.mode==='pause'){
     s.elapsed+=dt;
     while(s.elapsed>=30){
      s.elapsed-=30;let bits=s.edges|pad;s.edges=0;
      keyHeld.current.forEach(k=>{bits|=k;});touchHeld.current.forEach(k=>{bits|=k;});
      const n=h.update(bits);report(n);
      if(n.total>s.score){s.score=n.total;if(c.embedded)c.onScore?.(s.score);}
      if(n.phase===1&&s.mode!=='pause'){nextMode('pause');clear();}
      if(n.phase===0&&s.mode==='pause'){nextMode('drive');clear();}
      if(n.phase===4&&!s.done){
       s.done=true;clear();nextMode('clear');
       if(c.embedded)c.onTrialEnd?.(true);
       else {
        s.unlocked=Math.max(s.unlocked,Math.min(5,s.select+1));
        sBest(old=>({...old,[n.stage]:old[n.stage]?Math.min(old[n.stage],n.finished):n.finished}));
       }
       break;
      }
      if(n.phase===5&&!s.done){
       s.done=true;clear();
       if(c.embedded||n.ms>=120000){nextMode('timeout');if(c.embedded)c.onTrialEnd?.(false);}
       else nextMode('select');
       break;
      }
     }
    }
   }
   handle=requestAnimationFrame(frame);
  }
  const kd=(e:KeyboardEvent)=>{
   if(e.defaultPrevented||e.repeat||e.metaKey||e.ctrlKey||e.altKey||!engine.current||cfg.current.paused)return;
   const key=e.key.length===1?e.key.toLowerCase():e.key,bit=pc[key];
   if(!bit||(key==='Enter'&&e.target instanceof HTMLElement&&e.target.closest('button,a,input')))return;
   e.preventDefault();keyHeld.current.set(key,bit);press(bit);
  };
  const ku=(e:KeyboardEvent)=>keyHeld.current.delete(e.key.length===1?e.key.toLowerCase():e.key);
  const visibility=()=>{if(document.hidden)clear();};
  handle=requestAnimationFrame(frame);window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',visibility);
  return()=>{cancelAnimationFrame(handle);window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',visibility);};
 },[]);
 const sync=()=>sHeld([...touchHeld.current.values()].reduce((a,b)=>a|b,0));
 function pointer(bit:number,e:PointerEvent<HTMLButtonElement>){
  if(e.button!==0)return;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* Touch edge still gets through. */}
  touchHeld.current.set(e.pointerId,bit);sync();press(bit);
 }
 function release(e:PointerEvent<HTMLButtonElement>){touchHeld.current.delete(e.pointerId);sync();}
 const disabled=paused||mode==='loading'||mode==='error'||(embedded&&(mode==='clear'||mode==='timeout'));
 const button=(n:number,name:string,letter?:string)=><button type="button" className="arduboy-control" key={n}
   aria-label={name} data-ar-button={n} data-held={held&n?true:undefined} disabled={disabled||(embedded&&(n===K.up||n===K.down))}
   onPointerDown={e=>pointer(n,e)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
   onClick={e=>{if(e.detail===0)press(n);}}>{letter}</button>;
 const dNames={up:label('上・休止','Up · Pause'),left:label('左へ操舵','Steer left'),down:label('下・コース選択','Down · Select course'),right:label('右へ操舵','Steer right')};
 const stage=mode==='select'?select:f?.stage??0,track=engine.current?.tracks[stage],screen:Mode=paused?'pause':mode;
 return <section lang={language} className="ar-pilot arduboy-device" data-ar-mode={screen} data-ar-embedded={embedded||undefined} data-ar-stage={stage}
   data-ar-gates={f?.total} data-ar-offroad={f?.offRoad||undefined} data-ar-x={f?.x} data-ar-y={f?.y} data-ar-heading={f?.heading}
   data-ar-speed={f?.speed} data-ar-ms={f?.ms} data-ar-lap={f?.lap}
   aria-label={label('学園・試験車ラリー','Academy Research Rally')}>
  {!embedded&&<header><div><small>{label('学習ローグ · 学園アーケード','LEARNING ROGUE · CAMPUS ARCADE')}</small>
   <h1>{label('学園・試験車ラリー','Academy Research Rally')}</h1></div>
   {onBack&&<button type="button" className="ar-option" onClick={onBack}>{label('もどる','Back')}</button>}</header>}
  <div className="ar-stats">
   <strong>{(language==='ja'?jTrack:eTrack)[stage]}</strong>
   {mode==='select'&&select>runtime.current.unlocked?<span>{label('前のコースをクリアで解禁','Clear the previous course to unlock')}</span>:
    embedded?<span>{label('チェックポイント','Checkpoints')} {f?.total??0}/2</span>:
    <span>{label('周回','Laps')} {f?.lap??0}/{track?.laps??1} {best[stage]!=null?label('・記録 ',' · BEST ')+formatClock(best[stage])+' s':''}</span>}
  </div>
  <PocketDeviceFrame native compact={embedded} state={mode==='drive'?'play':mode}
   controlsLabel={label('ポケット筐体の操作','Pocket hardware controls')}
   directions={dirs.map(n=>button(K[n],dNames[n]))}
   actions={<>{button(K.a,label('A 加速・決定・再開','A · Throttle / start / resume'),'A')}
    {button(K.b,label('B ブレーキ・バック','B · Brake / reverse'),'B')}</>}
   menu={!embedded&&<button className="arduboy-case-reset" type="button" aria-label={label('休止・再開','Pause or resume')}
     disabled={paused||(mode!=='drive'&&mode!=='pause')} onClick={()=>press(mode==='pause'?K.a:K.up)}>MENU</button>}
   lcd={<RallyLCD frame={f} track={track} mode={screen} language={language} palette={palette} count={count}
     selected={select} trial={embedded}/>}/>
  {mode==='error'&&<button className="ar-option" type="button" onClick={()=>sRetry(x=>x+1)}>{label('よみこみなおす','Retry loading')}</button>}
  <p className="ar-help">{label('左右でハンドル。Aを長押しで加速、Bを長押しで減速・バック。つぎの光る目印を通ろう。',
    'Steer with left and right. Hold A to accelerate and B to brake or reverse. Drive through the next lit checkpoint.')}</p>
  {!embedded&&<p className="ar-credit">{label('原作の走行ロジック','Original driving logic')}: <a href={source}>ArduRacer · Tony Mamacos</a>
    {' · '}<a href={rallyAsset('licenses/tony-mamacos-ardu-racer-MIT.txt')}>MIT</a> · <a href={rallyAsset('arcade/ardu-racer/SOURCE.txt')}>{label('出典','Source')}</a></p>}
 </section>;
}
