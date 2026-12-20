import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {CLOUD_H,CLOUD_HZ,CLOUD_KEYS,CLOUD_W,loadCloudCore,cloudSnapshot,type CloudCore,type CloudPalette} from './cloudgardenCore';
import {renderCloudGarden} from './cloudgardenVisual';
import './cloudgarden.css';

const LABEL={
 title:['学ロ雨雲庭園','Cloudgarden','がくロ あまぐも ていえん'],
 canvas:['上に雨雲と主人公、下に水分と芽が見える16区画','Clouds and a pilot above 16 garden beds with visible moisture and seedlings','うえに あまぐもと しゅじんこう。したに みずと めが みえる にわ。'],
 titleHint:['A・Bで始める。十字キーで移動し、Bで雲を呼ぶ。','A or B to start. Move with the D-pad; press B to summon rain clouds.','Aか Bで はじめる。じゅうじキーで いどう、Bで くもを よぶ。'],
 play:['Bで雨雲。水分をほどよく保つと発芽し、花が咲く。Aで休止。','B summons rain. Balance moisture so plants sprout and bloom. A opens the pause menu.','Bで あまぐも。みずは ほどほどに。めがでて はなが さく。Aで きゅうし。'],
 trial:['Bで雨を降らせて、芽を出そう。','Make rain with B, then grow a seedling.','Bで あめを ふらせて、めを だそう。'],
 menu:['上下で選択、Bで決定。','Choose with Up or Down, confirm with B.','うえ・したで えらび、Bで きめる。'],
 overHint:['Aでタイトル、Bでもう一度。','A returns to the title; B retries.','Aで タイトル、Bで もういちど。'],
 error:['雨雲を読み込めませんでした','Could not load Cloudgarden','あまぐもを よみこめませんでした'],
 loading:['読み込み中…','Loading…','よみこみちゅう…'],
 ready:['よーい','Ready','よーい'],live:['水をあげる','Water the garden','みずを あげる'],pause:['一時停止','Paused','いちじていし'],
 over:['おしまい','Game over','おしまい'],clear:['最初の芽が出た！','First seedling sprouted!','さいしょの めが でた！'],
 back:['戻る','Back','もどる'],up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 original:['原作','Based on','げんさく'],source:['出典','Source','しゅってん'],
} as const;
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,Escape:16};
const recordKey='learning-rogue:pocket-cloudgarden:best:v1';
type Hud={phase:number;x:number;y:number;clouds:number;charges:number;score:number;sprouts:number;wet:number;frames:number;menu:number;confirm:number;done:boolean;won:boolean};
export type CloudDeviceSlots={lcd:ReactNode;directions:[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu:ReactNode;native:true;compact:boolean};
type Props={
  languageMode?:LanguageMode;palette?:CloudPalette;seed?:number;coreUrl?:string;embedded?:boolean;paused?:boolean;
  renderDevice?:(slots:CloudDeviceSlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onScore?:(score:number)=>void;onTrialEnd?:(won:boolean)=>void;
};
const gamepadMask=(pad:Gamepad)=>{
 let m=0;
 if(pad.buttons[14]?.pressed||(pad.axes[0]??0)<-.25)m|=1;
 if(pad.buttons[15]?.pressed||(pad.axes[0]??0)>.25)m|=2;
 if(pad.buttons[12]?.pressed||(pad.axes[1]??0)<-.25)m|=4;
 if(pad.buttons[13]?.pressed||(pad.axes[1]??0)>.25)m|=8;
 if(pad.buttons[0]?.pressed)m|=16;
 if(pad.buttons[1]?.pressed)m|=32;
 return m;
};
export function CloudGardenPilot({languageMode='JAPANESE',palette='original',seed=31,coreUrl,embedded=false,paused=false,renderDevice,onBack,onPlayable,onScore,onTrialEnd}:Props){
 const panel=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [hud,setHud]=useState<Hud>(),[error,setError]=useState(false);
 const held=useRef(new Map<string,number>()),pulse=useRef(0),lock=useRef(false);
 const pointer=useRef<{at:number;mask:number}|null>(null);
 const live=useRef({languageMode,palette,paused,onPlayable,onScore,onTrialEnd});
 live.current={languageMode,palette,paused,onPlayable,onScore,onTrialEnd};
 const inTrial=embedded&&!!onTrialEnd,device=!!renderDevice,l=(copy:Parameters<typeof gameText>[1])=>gameText(languageMode,copy);
 const clear=()=>{held.current.clear();pulse.current=0;};
 const hit=(id:string,m:number)=>{
   if(!hud||live.current.paused||lock.current||(inTrial&&m===CLOUD_KEYS.a))return;
   held.current.set(id,m);pulse.current|=m;
 };
 useEffect(()=>{
   const abort=new AbortController();let raf=0,previous=0,bank=0,called=false,wroteBest=0,observedScore=0,lastHud='',ticks=0,playerRain=false,trialWon=false;
   lock.current=false;clear();setHud(undefined);setError(false);
   const unhold=()=>{clear();previous=bank=0;};
   window.addEventListener('blur',unhold);document.addEventListener('visibilitychange',unhold);
   const path=coreUrl??new URL(import.meta.env.BASE_URL+'arcade/cloudgarden-pilot/core.wasm',document.baseURI).href;
   const draw=(core:CloudCore,t:number)=>{
     if(abort.signal.aborted)return;
     const g=canvas.current?.getContext('2d');
     if(!g){raf=requestAnimationFrame(t=>draw(core,t));return;}
     if(document.hidden){unhold();raf=requestAnimationFrame(t=>draw(core,t));return;}
     const current=live.current,r=core.toyokumono_read;
     if(current.paused){clear();bank=0;}else if(previous&&!lock.current)bank+=Math.min(70,t-previous);
     previous=t;
     if(!current.paused&&!lock.current){
       while(bank>=1000/CLOUD_HZ&&!lock.current){
         let mask=pulse.current;pulse.current=0;held.current.forEach(k=>{mask|=k;});
         try{
           for(const pad of navigator.getGamepads?.()??[]){if(pad?.connected){mask|=gamepadMask(pad);break;}}
         }catch{/* Embedded page may not have permission for controller input. */}
         if(inTrial)mask&=~CLOUD_KEYS.a;
         // The source also makes a cloud at auto-rain zero. Credit only a cloud
         // actually spawned by a B press while its automatic timer still has time.
         const canMarkRain=inTrial&&Boolean(mask&CLOUD_KEYS.b)&&r(0)===2&&r(9)>1;
         const chargesBefore=canMarkRain?r(2):0,sproutsBefore=inTrial?r(10):0;
         core.toyokumono_tick(mask);bank-=1000/CLOUD_HZ;ticks++;
         if(r(0)===2&&!called){called=true;current.onPlayable?.();}
         if(r(1)!==observedScore){observedScore=r(1);if(!inTrial)current.onScore?.(observedScore);}
         if(canMarkRain&&r(2)<chargesBefore)playerRain=true;
         if(inTrial&&playerRain&&r(10)>sproutsBefore){
           trialWon=lock.current=true;current.onScore?.(r(10));current.onTrialEnd?.(true);
         }else if(inTrial&&r(0)===3){lock.current=true;current.onTrialEnd?.(false);}
         if(!inTrial&&r(11)>wroteBest){
           wroteBest=r(11);try{localStorage.setItem(recordKey,String(wroteBest));}catch{/* Game play does not require storage. */}
         }
       }
     }
     const frame=cloudSnapshot(core);
     renderCloudGarden(g,frame,current.palette,current.languageMode==='ENGLISH'?'en':'kana',trialWon);
     const wet=Math.max(0,...frame.grounds.map(g=>g.wet));
     const stats:Hud={phase:frame.phase,x:frame.x,y:frame.y,clouds:frame.cloudCount,charges:frame.cloudsLeft,
       score:frame.score,sprouts:frame.sprouts,wet,frames:frame.frame,menu:frame.menu,confirm:frame.confirm,done:lock.current,won:trialWon};
     const key=[stats.phase,stats.charges,stats.clouds,stats.x,stats.y,stats.sprouts,stats.score,stats.menu,stats.confirm,stats.done,stats.won,(ticks/8)|0].join();
     if(lastHud!==key){lastHud=key;setHud(stats);}
     raf=requestAnimationFrame(t=>draw(core,t));
   };
   void loadCloudCore(path,abort.signal).then(core=>{
     if(abort.signal.aborted)return;
     core.toyokumono_reset(seed);
     if(inTrial){
       // Enter by the real source's title/ready edge; host starts its timer at Play.
       core.toyokumono_tick(16);core.toyokumono_tick(0);
     }else{
       try{const n=Number(localStorage.getItem(recordKey));if(Number.isFinite(n)&&n>0)core.toyokumono_restore_best(n);}catch{}
       wroteBest=core.toyokumono_read(11);
     }
     if(!live.current.paused&&!panel.current?.contains(document.activeElement))focusPocketCabinet(panel.current);
     raf=requestAnimationFrame(t=>draw(core,t));
   }).catch(()=>{if(!abort.signal.aborted)setError(true);});
   return ()=>{abort.abort();cancelAnimationFrame(raf);unhold();window.removeEventListener('blur',unhold);document.removeEventListener('visibilitychange',unhold);};
 },[seed,coreUrl,inTrial]);
 const key=(event:KeyboardEvent<HTMLElement>,down:boolean)=>{
   if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
   if(event.key==='Escape'&&embedded)return;
   if(event.key==='Enter'&&event.target instanceof HTMLButtonElement)return;
   const mask=KEY[event.key.length===1?event.key.toLowerCase():event.key];if(!mask)return;
   event.preventDefault();
   if(!down){held.current.delete(event.code);return;}
   if(!event.repeat)hit(event.code,mask);
 };
 const down=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
   if(e.button!==0||live.current.paused||!hud||lock.current||(inTrial&&m===CLOUD_KEYS.a))return;
   e.preventDefault();pointer.current={at:performance.now(),mask:m};
   e.currentTarget.setPointerCapture(e.pointerId);hit('p'+e.pointerId,m);
 };
 const touchUp=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
   if(held.current.has('p'+e.pointerId))pointer.current={at:performance.now(),mask:m};
   held.current.delete('p'+e.pointerId);
 };
 const control=(label:string,glyph:string,m:number)=><button type="button" key={m} className={device?'arduboy-control':undefined}
   aria-label={label} data-cloudgarden-control={m} disabled={!hud} aria-disabled={paused||hud?.done||(inTrial&&m===CLOUD_KEYS.a)||undefined}
   onPointerDown={e=>down(e,m)} onPointerUp={e=>touchUp(e,m)}
   onPointerCancel={e=>{held.current.delete('p'+e.pointerId);pulse.current&=~m;}}
   onLostPointerCapture={e=>{held.current.delete('p'+e.pointerId);}}
   onClick={e=>{
     if(live.current.paused||lock.current||(inTrial&&m===CLOUD_KEYS.a))return;
     const raw=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
     const p=pointer.current;
     if(e.detail===0&&!raw.pointerType&&!raw.sourceCapabilities?.firesTouchEvents&&!(p?.mask===m&&performance.now()-p.at<350))pulse.current|=m;
   }}>{device&&m<16?null:glyph}</button>;
 const directions:[ReactNode,ReactNode,ReactNode,ReactNode]=[
   control(l(LABEL.up),'▲',4),control(l(LABEL.left),'◀',1),control(l(LABEL.down),'▼',8),control(l(LABEL.right),'▶',2),
 ];
 const actions=[control('A','A',16),control('B','B',32)];
 const lcd=<canvas ref={canvas} width={CLOUD_W} height={CLOUD_H} aria-label={l(LABEL.canvas)}/>;
 const state=error?LABEL.error:!hud?LABEL.loading:hud.won?LABEL.clear
   :hud.phase===1?LABEL.ready:hud.phase===2?LABEL.live:hud.phase===3?LABEL.over:hud.phase===4?LABEL.pause:LABEL.title;
 const help=hud?.won?LABEL.clear:inTrial?LABEL.trial:hud?.phase===2?LABEL.play:hud?.phase===3?LABEL.overHint:hud?.phase===4?LABEL.menu:LABEL.titleHint;
 return <section ref={panel} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'} className={device?'cloudgarden-pilot arduboy-device':'cloudgarden-pilot'}
   aria-label={l(LABEL.title)} data-cloudgarden-device={device||undefined} data-cloudgarden-phase={hud?.phase}
   data-cloudgarden-x={hud?.x} data-cloudgarden-y={hud?.y} data-cloudgarden-clouds={hud?.clouds} data-cloudgarden-charges={hud?.charges}
   data-cloudgarden-score={hud?.score} data-cloudgarden-wet={hud?.wet} data-cloudgarden-sprouts={hud?.sprouts} data-cloudgarden-frames={hud?.frames}
   data-cloudgarden-menu={hud?.menu} data-cloudgarden-confirm={hud?.confirm}
   onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
   {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{l(LABEL.back)}</button>}<h1>{l(LABEL.title)}</h1></header>}
   <figure>{renderDevice?renderDevice({lcd,directions,actions,menu:null,native:true,compact:embedded}):lcd}
     <figcaption aria-live="polite">{l(state)}</figcaption></figure>
   <p>{l(help)}</p>
   {!device&&<div className="cloudgarden-buttons">{directions}{actions}</div>}
   {!embedded&&<footer>{l(LABEL.original)}{' '}Toyokumono © OBONO ·{' '}
     <a href={import.meta.env.BASE_URL+'arcade/cloudgarden-pilot/COPYING.txt'} target="_blank" rel="noopener noreferrer">MIT</a>
     {' · '}<a href={import.meta.env.BASE_URL+'arcade/cloudgarden-pilot/SOURCE.txt'} target="_blank" rel="noopener noreferrer">{l(LABEL.source)}</a>
   </footer>}
 </section>;
}
