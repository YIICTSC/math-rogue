import {useEffect,useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadSlalom,skiAsset,SKI_KEYS as K,type SlalomPort,type SlalomFrame} from './slalomPort';
import {SlalomLCD,clockText,type Language,type Mode,type Palette} from './slalomLcd';
import './ardu-skiing.css';
const upstream='https://github.com/FrankVanDeVen/ArduSkiing/tree/1ee223911be2bb70070179c70ffbcc833e19dc9a';
const ja=['樹氷の練習坂','白樺の段丘','月明かり峠','風紋の尾根','観測所の外周','白銀の山頂'];
const en=['Crystal Warmup','Birch Terrace','Moonlit Pass','Wind-Cut Ridge','Observatory Run','White Summit'];
const dirs=['up','left','down','right'] as const;
const keyboard:Record<string,number>={ArrowLeft:K.left,ArrowRight:K.right,ArrowUp:K.up,ArrowDown:K.down,
 a:K.left,d:K.right,w:K.up,s:K.down,z:K.a,x:K.b,Enter:K.a,Escape:K.b};
export type ArduSkiingProps={embedded?:boolean;paused?:boolean;language?:Language;palette?:Palette;coreBytes?:BufferSource;
 seed?:number;onBack?:()=>void;onPlayable?:()=>void;onScore?:(n:number)=>void;onTrialEnd?:(won:boolean)=>void};
type Runtime={mode:Mode;selection:number;countRemaining:number;accumulator:number;edge:number;pad:number;reported:number;done:boolean};
const initial=():Runtime=>({mode:'loading',selection:0,countRemaining:0,accumulator:0,edge:0,pad:0,reported:0,done:false});
export default function ArduSkiingPilot({embedded=false,paused=false,language='ja',palette='original',coreBytes,onBack,
 onPlayable,onScore,onTrialEnd}:ArduSkiingProps){
 const [f,put]=useState<SlalomFrame|null>(null),[mode,setMode]=useState<Mode>('loading'),[select,setSelected]=useState(0);
 const [count,setCount]=useState(5),[held,highlight]=useState(0),[retry,setRetry]=useState(0);
 const [best,setBest]=useState<Record<number,number>>({});
 const cfg=useRef({embedded,paused,onPlayable,onScore,onTrialEnd});cfg.current={embedded,paused,onPlayable,onScore,onTrialEnd};
 const runtime=useRef(initial()),port=useRef<SlalomPort|null>(null),latest=useRef<SlalomFrame|null>(null);
 const keys=useRef(new Map<string,number>()),touch=useRef(new Map<number,number>());
 const label=(a:string,b:string)=>language==='ja'?a:b;
 function ui(m:Mode){runtime.current.mode=m;setMode(m);}
 function show(next:SlalomFrame){latest.current=next;put(next);}
 function resetHeld(){keys.current.clear();touch.current.clear();runtime.current.edge=0;highlight(0);}
 function choose(v:number){runtime.current.selection=v;setSelected(v);}
 function start(){
   const c=cfg.current,p=port.current,s=runtime.current;
   if(!p)return;
   show(p.start(c.embedded?0:s.selection,c.embedded));
   s.countRemaining=c.embedded?1500:5000;
   s.accumulator=0;s.reported=0;s.done=false;
   resetHeld();setCount(c.embedded?2:5);ui('count');
 }
 function input(n:number){
   const c=cfg.current,s=runtime.current,p=port.current;
   if(!p||c.paused||document.hidden)return;
   if(s.mode==='title'&&n===K.a){if(c.embedded)start();else ui('course');return;}
   if(s.mode==='course'){
    if(n===K.left||n===K.up)choose((s.selection+5)%6);
    if(n===K.right||n===K.down)choose((s.selection+1)%6);
    if(n===K.a)start();if(n===K.b)ui('title');return;
   }
   if(s.mode==='play'){
    if(n===K.left||n===K.right)s.edge|=n;
    if(n===K.b&&!c.embedded){resetHeld();ui('pause');}
    return;
   }
   if(s.mode==='pause'&&!c.embedded){
    if(n===K.a){resetHeld();ui('play');}else if(n===K.b){resetHeld();ui('course');}
    return;
   }
   if(s.mode==='finish'&&!c.embedded){
    if(n===K.b){ui('course');return;}
    if(n===K.a&&latest.current){
      const last=latest.current;
      setBest(old=>({...old,[last.course]:Math.max(last.points,old[last.course]??-99)}));
    }
   }
 }
 useEffect(()=>{
   let current=true;runtime.current=initial();port.current=null;latest.current=null;put(null);choose(0);setBest({});resetHeld();ui('loading');
   loadSlalom(coreBytes).then(p=>{if(current){port.current=p;show(p.start(0,embedded));ui('title');}},()=>{if(current)ui('error');});
   return()=>{current=false;port.current=null;};
 },[coreBytes,embedded,retry]);
 useEffect(()=>{if(paused)resetHeld();},[paused]);
 useEffect(()=>{
   let raf=0,prev=0;
   function frame(t:number){
    const c=cfg.current,s=runtime.current,p=port.current;
    const dt=prev?Math.max(0,Math.min(150,t-prev)):0;prev=t;
    let pad=0;
    try{
     const g=navigator.getGamepads?.().find(x=>x?.connected);
     if(g)pad=(g.buttons[14]?.pressed||g.axes[0]<-.5?K.left:0)|(g.buttons[15]?.pressed||g.axes[0]>.5?K.right:0)
      |(g.buttons[12]?.pressed?K.up:0)|(g.buttons[13]?.pressed?K.down:0)
      |(g.buttons[0]?.pressed?K.a:0)|(g.buttons[1]?.pressed?K.b:0);
    }catch{/* permission-limited iframe */}
    const changed=pad&~s.pad;s.pad=pad;
    for(const k of [K.b,K.a,K.left,K.right,K.up,K.down])if(changed&k)input(k);
    if(p&&!c.paused&&!document.hidden){
      if(s.mode==='count'){
       s.countRemaining-=dt;setCount(Math.max(1,Math.ceil(s.countRemaining/1000)));
       if(s.countRemaining<=0){s.accumulator=0;s.edge=0;ui('play');if(c.embedded)c.onPlayable?.();}
      }else if(s.mode==='play'){
       s.accumulator+=dt;
       while(s.accumulator>=25){
        s.accumulator-=25;let bits=s.edge|pad;s.edge=0;
        keys.current.forEach(k=>{bits|=k;});touch.current.forEach(k=>{bits|=k;});
        const n=p.step(bits);show(n);
        if(n.passes!==s.reported){s.reported=n.passes;if(c.embedded)c.onScore?.(n.passes);}
        if(n.finished&&!s.done){
         s.done=true;resetHeld();ui('finish');
         if(c.embedded)c.onTrialEnd?.(n.passes>=2);
         break;
        }
       }
      }
    }
    raf=requestAnimationFrame(frame);
   }
   const down=(e:KeyboardEvent)=>{
    if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||!port.current||cfg.current.paused)return;
    const key=e.key.length===1?e.key.toLowerCase():e.key,n=keyboard[key];
    if(!n||(key==='Enter'&&e.target instanceof HTMLElement&&e.target.closest('button,a,input')))return;
    e.preventDefault();keys.current.set(key,n);input(n);
   };
   const up=(e:KeyboardEvent)=>keys.current.delete(e.key.length===1?e.key.toLowerCase():e.key);
   const clearVisibility=()=>{if(document.hidden)resetHeld();};
   raf=requestAnimationFrame(frame);
   window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',resetHeld);
   document.addEventListener('visibilitychange',clearVisibility);
   return()=>{cancelAnimationFrame(raf);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);
     window.removeEventListener('blur',resetHeld);document.removeEventListener('visibilitychange',clearVisibility);};
 },[]);
 const sync=()=>highlight([...touch.current.values()].reduce((a,b)=>a|b,0));
 function pointer(n:number,e:PointerEvent<HTMLButtonElement>){
   if(e.button!==0)return;
   try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* edge still detected */}
   touch.current.set(e.pointerId,n);sync();input(n);
 }
 function release(e:PointerEvent<HTMLButtonElement>){touch.current.delete(e.pointerId);sync();}
 const visible:Mode=paused?'pause':mode,frozen=!f||paused||mode==='loading'||mode==='error'||(embedded&&mode==='finish');
 const button=(n:number,title:string,letter?:string)=><button type="button" key={n} className="arduboy-control"
  data-sk-button={n} data-held={held&n?true:undefined} aria-label={title}
  disabled={frozen||(embedded&&(n===K.b||n===K.up||n===K.down||(n===K.a&&mode!=='title')))}
  onPointerDown={e=>pointer(n,e)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
  onClick={e=>{if(e.detail===0)input(n);}}>{letter}</button>;
 const names={up:label('上','Up'),left:label('左へ滑る','Ski left'),down:label('下','Down'),right:label('右へ滑る','Ski right')};
 const id=mode==='course'?select:f?.course??0;
 return <section className="ski-pilot arduboy-device" data-sk-mode={visible} data-sk-embedded={embedded||undefined}
   data-sk-x={f?.x} data-sk-frame={f?.ticks} data-sk-attempts={f?.attempts} data-sk-passes={f?.passes} data-sk-score={f?.points}
   data-sk-gate={f?.gate} data-sk-turn={f?.turn} data-sk-contact={f?.pole} data-sk-course={id}
   aria-label={label('Ardu Skiing：雪原スラローム','Ardu Skiing: Snowfield Slalom')}>
 {!embedded&&<header><div><small>{label('学習ローグ · 学園アーケード','LEARNING ROGUE · CAMPUS ARCADE')}</small>
  <h1>{label('Ardu Skiing：雪原スラローム','Ardu Skiing: Snowfield Slalom')}</h1></div>
  {onBack&&<button className="ski-option" onClick={onBack} type="button">{label('もどる','Back')}</button>}</header>}
 <div className="ski-stats"><strong>{(language==='ja'?ja:en)[id]}</strong>
  <span>{label('旗の通過','Gates cleared')} {f?.passes??0}{embedded?'/3':' / '+(f?.attempts??0)}</span>
  {!embedded&&best[id]!=null&&<span>{label('今回の記録','Session best')} {best[id]>0?'+':''}{best[id]}</span>}
  {!embedded&&mode==='play'&&<span>{clockText((f?.duration??4800)-(f?.ticks??0))}</span>}
 </div>
 <PocketDeviceFrame native compact={embedded} state={visible==='play'?'play':visible}
   controlsLabel={label('ポケット筐体の操作','Pocket hardware controls')}
   directions={dirs.map(n=>button(K[n],names[n]))}
   actions={<>{button(K.a,label('A 開始・再開・記録','A · Start / resume / record'),'A')}
    {button(K.b,label('B 休止・もどる','B · Pause / back'),'B')}</>}
   menu={!embedded&&<button className="arduboy-case-reset" type="button" aria-label={label('休止・再開','Pause or resume')}
     disabled={paused||(mode!=='play'&&mode!=='pause')} onClick={()=>input(mode==='pause'?K.a:K.b)}>MENU</button>}
   lcd={<SlalomLCD frame={f} mode={visible} language={language} palette={palette} selection={select} count={count} embedded={embedded}/>}/>
 {mode==='error'&&<button className="ski-option" type="button" onClick={()=>setRetry(n=>n+1)}>{label('よみこみなおす','Retry loading')}</button>}
 <p className="ski-help">{embedded?label('左右を押して旗の間を滑ろう。3つのうち2つ通過でクリア。',
  'Hold left or right to ski between the flags. Clear 2 of 3 gates.'):
  mode==='finish'?label('Aで今回の記録、Bでコース選択。','A records a session best; B selects a slope.'):
  label('左右を押して旗の間を滑ろう。通過で＋1、通れないと−1。','Hold left or right to ski between the flags. A pass is +1; a miss is −1.')}</p>
 {!embedded&&<p className="ski-credit">{label('原作のスキールール','Original ski rules')}: <a href={upstream}>Ardu Skiing · Frank van de Ven</a>
  {' · '}<a href={skiAsset('licenses/frank-van-de-ven-ardu-skiing-MIT.txt')}>MIT</a>{' · '}<a href={skiAsset('arcade/ardu-skiing/SOURCE.txt')}>{label('しゅってん資料','Source notice')}</a></p>}
 </section>;
}
