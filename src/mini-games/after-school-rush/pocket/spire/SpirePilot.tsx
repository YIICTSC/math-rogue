import {useEffect,useRef,useState} from 'react';
import {renderSpire} from './spireVisual';
import {loadHopperCore,snapshot,type HopperCore} from './spireCore';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import type {PocketPalette} from '../appearance';
import { gameText } from '../../copy';
import type { LanguageMode } from '../../../../types';
import { SPIRE_KEY } from './spireEntry';
import { usePocketEffects } from '../pocketSound';
import './spire.css';
const KEYS:Record<string,number>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Escape:16,Enter:16};
const LABELS=[['読書塔へ','Enter the spire','どくしょとうへ'],['踏み板を追え','Follow the panels','ふみいたを おえ'],
 ['灯りに到着','Reached the light','あかりに とうちゃく'],['落下しました','You fell','らっかしました'],['一時停止','Paused','いちじていし']] as const;
const TITLE=['放課後の読書塔','After-school Reading Spire','ほうかごの どくしょとう'] as const;
export function SpirePilot({onBack,seed=23,limit,paused=false,embedded=false,palette='original',languageMode='JAPANESE',onPlayable,onTrialEnd,onScore,onNativePause}:{onBack?:()=>void;seed?:number;limit?:number;paused?:boolean;embedded?:boolean;palette?:PocketPalette;languageMode?:LanguageMode;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;onNativePause?:()=>void}){
 const t=(ja:string,en:string,hira:string)=>gameText(languageMode,[ja,en,hira]);
 const title=gameText(languageMode,TITLE);
 const canvas=useRef<HTMLCanvasElement>(null);
 const core=useRef<HopperCore|null>(null);
 const down=useRef(new Map<string,number>()),tap=useRef(0),phase=useRef(0);
 const [screen,setScreen]=useState(0),[error,setError]=useState(false),[ready,setReady]=useState(false);
 const effects=usePocketEffects(SPIRE_KEY,paused);
 const end=useRef(false),observed=useRef(false),high=useRef(0);
 const callbacks=useRef({onPlayable,onTrialEnd,onScore,onNativePause,paused,languageMode});callbacks.current={onPlayable,onTrialEnd,onScore,onNativePause,paused,languageMode};
 useEffect(()=>{
  const controller=new AbortController();
  let frame=0,last=0,carry=0,resumeMask=16;
  let nativePauseSync:'await-pause'|'await-resume'|null=null;
  const blur=()=>{down.current.clear();tap.current=0;carry=0;last=0;};
  const paint=(now:number)=>{
   const c=core.current,g=canvas.current?.getContext('2d');
   if(!c||!g)return;
   if(document.hidden){blur();frame=requestAnimationFrame(paint);return;}
   if(nativePauseSync==='await-pause'){
    if(callbacks.current.paused)nativePauseSync='await-resume';
    blur();frame=requestAnimationFrame(paint);return;
   }
   if(callbacks.current.paused){blur();frame=requestAnimationFrame(paint);return;}
   if(nativePauseSync==='await-resume'){
    // The Pause overlay serves both clocks; return to the native game through
    // the same physical edge after releasing it, not by resetting its state.
    c.hopper_tick(0);c.hopper_tick(resumeMask);nativePauseSync=null;
   }
   if(last)carry+=Math.min(now-last,80);
   last=now;
   let pad=0;
   for(const gamepad of Array.from(navigator.getGamepads?.()??[])){
    if(!gamepad)continue;
    const x=gamepad.axes[0]??0,y=gamepad.axes[1]??0;
    if(x<-.25||gamepad.buttons[14]?.pressed)pad|=1;
    if(x>.25||gamepad.buttons[15]?.pressed)pad|=2;
    if(y<-.25||gamepad.buttons[12]?.pressed)pad|=4;
    if(y>.25||gamepad.buttons[13]?.pressed)pad|=8;
    if(gamepad.buttons[0]?.pressed)pad|=16;
    if(gamepad.buttons[1]?.pressed)pad|=32;
    break;
   }
   while(carry>=1000/60&&!end.current){
    const keys=Array.from(down.current.values()).reduce((a,b)=>a|b,0)|pad|tap.current;
    const beforeJump=c.hopper_read(5), beforePhase=c.hopper_read(0);
    tap.current=0;c.hopper_tick(keys);carry-=1000/60;
    const jump=c.hopper_read(5), state=c.hopper_read(0);
    // The audited kernel exports spring strength and phase, not upstream audio.
    // Sound only real floor contact / a loss; menu or direction presses alone are quiet.
    if(state===3&&beforePhase!==3)effects.notes([281,132,.17,.065]);
    else if(jump>beforeJump&&(jump===64||jump===96)){
      if(jump===96)effects.notes([587,783,.105,.05],[880,1174,.13,.045,.09]);
      else effects.notes([440,720,.09,.06]);
    }
    if(embedded&&callbacks.current.onNativePause&&c.hopper_read(0)===4&&(keys&48)){
     resumeMask=keys&48;nativePauseSync='await-pause';carry=0;callbacks.current.onNativePause();break;
    }
   }
   if(end.current)carry=0;
   const s=snapshot(c);
   const display=limit&&s.score>=limit?2:s.phase;
   if(!observed.current&&s.phase===1){observed.current=true;callbacks.current.onPlayable?.();}
   if(s.score>high.current){high.current=s.score;callbacks.current.onScore?.(s.score);}
   if(limit&&!end.current&&(s.score>=limit||s.phase===3)){
     end.current=true;callbacks.current.onTrialEnd?.(s.score>=limit);
   }
   if(phase.current!==display){phase.current=display;setScreen(display);}
   renderSpire(g,display===s.phase?s:{...s,phase:display},{locale:callbacks.current.languageMode==='ENGLISH'?'en':'kana'});
   frame=requestAnimationFrame(paint);
  };
  const key=(event:KeyboardEvent,held:boolean)=>{
   if(event.altKey||event.ctrlKey||event.metaKey)return;
   const value=KEYS[event.key];if(!value||callbacks.current.paused||embedded&&['Enter','Escape'].includes(event.key))return;
   if(event.target instanceof HTMLButtonElement&&(event.key==='Enter'||event.key==='Escape'))return;
   event.preventDefault();if(held)down.current.set(event.code,value);else down.current.delete(event.code);
  };
  const keyDown=(e:KeyboardEvent)=>key(e,true),keyUp=(e:KeyboardEvent)=>key(e,false);
  window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void loadHopperCore(new URL(import.meta.env.BASE_URL+'arcade/hopper-pilot/core.wasm',document.baseURI).href,controller.signal).then(c=>{
   if(controller.signal.aborted)return;
   core.current=c;c.hopper_reset(seed);setReady(true);frame=requestAnimationFrame(paint);
  }).catch(()=>{if(!controller.signal.aborted)setError(true);});
  return ()=>{controller.abort();cancelAnimationFrame(frame);core.current=null;blur();window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[seed,limit,embedded]);
 const restart=()=>{const c=core.current;if(!c)return;down.current.clear();tap.current=0;end.current=false;phase.current=0;setScreen(0);c.hopper_reset(seed);};
 return <section lang={languageMode==='ENGLISH'?'en':'ja'} className="hopper-spire arduboy-device" data-pocket-palette={palette} data-spire-embedded={embedded || undefined} data-spire-phase={screen} data-spire-ready={ready} aria-label={title}>
  {!embedded&&<h1>{title}</h1>}
  <PocketDeviceFrame native compact={embedded} controlsLabel={t('ゲーム操作','Game controls','ゲームそうさ')}
   lcd={<canvas ref={canvas} width={128} height={64} aria-label={t("主人公と、奥から近づく踏み板","Player and approaching platforms","しゅじんこうと、おくから ちかづく ふみいた")}/>}
   menu={!embedded&&onBack&&<button type="button" className="arduboy-case-reset" aria-label={t("戻る","Back","もどる")} title={t("図鑑に戻る","Return to the game library","ずかんに もどる")} onClick={onBack}>MENU</button>}
   directions={([['上','Up','うえ',4],['左','Left','ひだり',1],['下','Down','した',8],['右','Right','みぎ',2]] as const).map(([ja,en,hira,mask])=><button type="button" aria-label={t(ja,en,hira)} className="arduboy-control" data-dir={mask} key={mask}
    disabled={!ready||paused} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);down.current.set('p'+e.pointerId,mask);}}
    onLostPointerCapture={e=>down.current.delete('p'+e.pointerId)}
    onPointerUp={e=>down.current.delete('p'+e.pointerId)}
    onPointerCancel={e=>down.current.delete('p'+e.pointerId)}
    onClick={e=>{if(!e.detail)tap.current|=mask;}}
   />)}
   actions={([['B',32],['A',16]] as const).map(([label,mask])=><button key={label} type="button" className="arduboy-control" data-spire-key={label}
    aria-label={screen===3||end.current?label+' '+t('もう一度','Retry','もういちど'):screen===4?label+' '+t('続ける','Resume','つづける'):label+' '+t('休止','Pause','きゅうし')}
    disabled={!ready||paused||embedded&&end.current} onClick={()=>{if(end.current)restart();else tap.current|=mask;}}>{label}</button>)}
  />
  <span className="hopper-status" aria-live="polite">{error?t('ゲームを読み込めませんでした','Could not load the game','ゲームを よみこめませんでした'):!ready?t('読み込み中…','Loading…','よみこみちゅう…'):gameText(languageMode,LABELS[screen]??LABELS[0])}</span>
  {!embedded&&<p>{t('十字キーで移動。足場に着くと自動で跳びます。A・Bは休止・再開。','Steer with the D-pad. Landing on a platform makes you bounce. A or B pauses and resumes.','じゅうじキーで いどう。あしばに つくと じどうで とびます。A・Bは きゅうし・さいかい。')}</p>}
  {!embedded&&<footer>{t('ゲームルール核：Hopper © OBONO。','Game rules: Hopper © OBONO.','ゲームルール：Hopper © OBONO。')}{' '}<a href={import.meta.env.BASE_URL+'arcade/hopper-pilot/COPYING.txt'} target="_blank" rel="noopener noreferrer">{t('MIT ライセンス','MIT license','MIT ライセンス')}</a> · <a href={import.meta.env.BASE_URL+'arcade/hopper-pilot/SOURCE.txt'} target="_blank" rel="noopener noreferrer">{t('原作と移植の出典','Original and port sources','げんさくと いしょくの しゅってん')}</a></footer>}
 </section>;
}
