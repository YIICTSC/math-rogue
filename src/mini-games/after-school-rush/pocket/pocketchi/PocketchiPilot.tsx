import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {loadPocketchi,readPocketchi,PetPhase,PetResult,POCKETCHI_HZ,type PetCore,type PetScreen,type PetPalette} from './pocketchiCore';
import {renderPocketchi} from './pocketchiVisual';
import './pocketchi.css';

const C={
 title:['ポケットチ（Pocketchi）｜学ロ育成版','Pocketchi: Learning Rogue Edition','ポケットチ（Pocketchi）｜がくロ いくせいばん'],
 loading:['準備中…','Getting ready…','じゅんびちゅう…'],error:['育成ルールが読み込めませんでした','Could not load the care game','いくせい ゲームが よみこめませんでした'],
 home:['Aでごはん。Bで対戦。方向キーで記録、もう一度で保存。','A: food. B: duel. D-pad: stats, then press again to save.','Aで ごはん。Bで たいせん。じゅうじキーで きろく、もういちどで ほぞん。'],
 trial:['Bで対戦。光るマスに合わせてAかBで止めよう。','B starts a duel. Stop on a bright square with A or B.','Bで たいせん。ひかる マスで Aか Bを おそう。'],
 titleHelp:['Bで続きから。Aではじめから。','B to continue, A to start over.','Bで つづき。Aで はじめから。'],
 start:['ポケットチが向き合っている。','Your Pocketchi is getting ready.','ポケットチが むきあっている。'],
 aim:['ひし形に重なったらAかB。','When the pointer reaches a diamond, press A or B.','ひしがたに あわせて Aか B。'],
 ok:['ヒット！','Hit!','ヒット！'],miss:['ミス。落ち着いて次を狙おう。','Miss. Get ready for the next opening.','ミス。つぎを ねらおう。'],
 meal:['ごはんを食べて元気を回復。','Food recovers a heart, up to your maximum.','ごはんを たべて げんきに なろう。'],
 rest:['対戦はひと休み。AかBで手当て。','Take a break. A or B cares for your pet.','たいせんは ひとやすみ。Aか Bで てあて。'],
 won:['勝利！ 次のチェックポイントへ。','Won! One step closer to the next checkpoint.','かち！ つぎの もくひょうに ちかづいた。'],
 grew:['レベルアップ！','Level up!','レベルアップ！'],journey:['全7章の遠征を達成。AかBで腕試しを続けられます。','All seven journey chapters complete. A or B continues to bonus duels.','ぜん7しょうを クリア。Aか Bで うでだめし。'],
 confirm:['前の記録を手放して初めから？ Aではい、Bで戻る。','Start a new pet over the older save? A confirms; B goes back.','まえの きろくを けす？ Aで はい、Bで もどる。'],
 canvas:['ポケットチと対戦タイミングの液晶','Pocketchi and duel timing display','ポケットチと たいせんの えきしょう'],
 back:['戻る','Back','もどる'],up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],source:['出典','Source','しゅってん'],
 original:['原作','Based on','げんさく'],
}as const;
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:32};
const SOURCE='https://github.com/franalvarez21/Pocketchi/blob/c4053a7cf30bf1d6075ea9835e52500de0440e8c/Pocketchi/src/utils/Stats.h';
const asset=(name:string)=>new URL('arcade/pocketchi-pilot/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const SAVE='learning-rogue:pocketchi:v1';
const readSlot=()=>{
 try{
  const v:unknown=JSON.parse(localStorage.getItem(SAVE)??'null');
  if(!Array.isArray(v)||v.length!==6||!v.every(x=>Number.isSafeInteger(x)))return null;
  return v as number[];
 }catch{return null;}
};
const fromPad=()=>{
 let m=0;
 try{for(const p of navigator.getGamepads?.()??[]){if(!p?.connected)continue;
  if(p.buttons[14]?.pressed||(p.axes[0]??0)<-.25)m|=1;
  if(p.buttons[15]?.pressed||(p.axes[0]??0)>.25)m|=2;
  if(p.buttons[12]?.pressed||(p.axes[1]??0)<-.25)m|=4;
  if(p.buttons[13]?.pressed||(p.axes[1]??0)>.25)m|=8;
  if(p.buttons[0]?.pressed)m|=16;if(p.buttons[1]?.pressed)m|=32;break;
 }}catch{}
 return m;
};
export type PocketchiSlots={lcd:ReactNode;directions:[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu:ReactNode;native:true;compact:boolean};
type Props={
 languageMode?:LanguageMode;palette?:PetPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;
 renderDevice?:(slots:PocketchiSlots)=>ReactNode;
 onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
export function PocketchiPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,device=!!renderDevice;
 const frame=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<PetCore|null>(null);
 const held=useRef(new Map<string,number>()),pulse=useRef(0),ended=useRef(false);
 const recent=useRef<{mask:number;at:number}|null>(null);
 const [screen,setScreen]=useState<PetScreen>(),[error,setError]=useState(false);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});
 live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const release=()=>{held.current.clear();pulse.current=0;core.current?.pet_release();};
 const press=(key:string,mask:number)=>{if(!core.current||live.current.paused||ended.current)return;held.current.set(key,mask);pulse.current|=mask;};
 useEffect(()=>{
  const stop=new AbortController();
  let raf=0,last=0,elapsed=0,fingerprint='',published='',vis='',reported=false;
  let neutralFrame=false;
  release();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{last=elapsed=0;neutralFrame=true;release();};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  const update=(c:PetCore,ms:number)=>{
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>update(c,t));return;}
   const st=live.current;
   if(st.paused){release();elapsed=0;neutralFrame=true;}
   else if(last&&!ended.current)elapsed+=Math.min(170,ms-last);
   last=ms;
   while(elapsed>=1000/POCKETCHI_HZ&&!ended.current){
     let mask=pulse.current;held.current.forEach(k=>{mask|=k;});pulse.current=0;
     const pad=fromPad(); if(neutralFrame&&!pad)neutralFrame=false;
     if(!neutralFrame)mask|=pad;
     c.pet_tick(mask);elapsed-=1000/POCKETCHI_HZ;
     const r=c.pet_read,phase=r(0);
     if(!reported&&phase===PetPhase.Home){reported=true;st.onPlayable?.();}
     if(trial&&phase===PetPhase.Report&&(r(9)===PetResult.Won||r(9)===PetResult.Grew)){
       ended.current=true;st.onScore?.(r(10));st.onTrialEnd?.(true);
     }
     if(!trial&&(phase===PetPhase.Home||phase===PetPhase.Journey||(phase===PetPhase.Report&&r(1)>0))){
       const save=[r(15)>>>0,r(3),r(1),r(4),r(13),r(10)],serial=save.join()+';'+r(12);
       if(serial!==fingerprint){fingerprint=serial;try{localStorage.setItem(SAVE,JSON.stringify(save));}catch{}}
     }
   }
   const r=c.pet_read,current=[r(0),r(1),r(3),r(4),r(5),r(6),r(7),r(8),r(9),r(10),r(11),r(16)].join();
   const style=current+';'+r(14)+';'+st.languageMode+';'+st.palette;
   if(current!==published||style!==vis){
     const snapshot=readPocketchi(c);
     if(current!==published){published=current;setScreen(snapshot);}
     if(style!==vis){
       const ctx=canvas.current?.getContext('2d');if(ctx){vis=style;renderPocketchi(ctx,snapshot,st.palette,st.languageMode!=='ENGLISH',trial);}
     }
   }
   raf=requestAnimationFrame(t=>update(c,t));
  };
  void loadPocketchi(coreUrl??asset('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   core.current=c;c.pet_reset(trial?0x504554:Math.trunc(Date.now())>>>0);
   if(trial){c.pet_tick(32);c.pet_tick(0);reported=true;live.current.onPlayable?.();}
   else{
    const slot=readSlot();
    if(slot)c.pet_restore(slot[0],slot[1],slot[2],slot[3],slot[4],slot[5]);
   }
   if(!live.current.paused&&!frame.current?.contains(document.activeElement))focusPocketCabinet(frame.current);
   raf=requestAnimationFrame(t=>update(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{stop.abort();cancelAnimationFrame(raf);blur();core.current=null;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,trial,device]);

 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const k=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!k)return;
  e.preventDefault();if(down){if(!e.repeat)press(e.code,k);}else held.current.delete(e.code);
 };
 const onTouch=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
  if(e.button!==0||!screen||paused||ended.current)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);recent.current={mask:m,at:performance.now()};press('p'+e.pointerId,m);
 };
 const l=(copy:Parameters<typeof gameText>[1])=>gameText(languageMode,copy);
 const button=(mask:number,aria:string,glyph:string)=><button type="button" key={mask} className={device?'arduboy-control':undefined}
    aria-label={aria} data-pocketchi-button={mask} aria-disabled={paused||ended.current||undefined} disabled={!screen}
    onPointerDown={e=>onTouch(e,mask)} onPointerUp={e=>{held.current.delete('p'+e.pointerId);recent.current={mask,at:performance.now()};}}
    onPointerCancel={e=>{held.current.delete('p'+e.pointerId);pulse.current&=~mask;}} onLostPointerCapture={e=>held.current.delete('p'+e.pointerId)}
    onClick={e=>{
     if(paused||ended.current)return;
     const v=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}},last=recent.current;
     if(e.detail===0&&!v.pointerType&&!v.sourceCapabilities?.firesTouchEvents&&!(last?.mask===mask&&performance.now()-last.at<350))pulse.current|=mask;
    }}>{device&&mask<16?null:glyph}</button>;
 const directions:[ReactNode,ReactNode,ReactNode,ReactNode]=[button(4,l(C.up),'▲'),button(1,l(C.left),'◀'),button(8,l(C.down),'▼'),button(2,l(C.right),'▶')];
 const actions=[button(16,'A','A'),button(32,'B','B')];
 const lcd=<canvas ref={canvas} width={128} height={64} aria-label={l(C.canvas)}/>;
 const guide=error?C.error:!screen?C.loading:
   screen.phase===PetPhase.Title?C.titleHelp:
   screen.phase===PetPhase.Confirm?C.confirm:
   screen.phase===PetPhase.Home?trial?C.trial:C.home:
   screen.phase===PetPhase.Approach?C.start:
   screen.phase===PetPhase.Aim?C.aim:
   screen.phase===PetPhase.Rest?C.rest:
   screen.phase===PetPhase.Journey?C.journey:
   screen.phase===PetPhase.Meal||screen.result===PetResult.Fed?C.meal:
   screen.result===PetResult.Won?C.won:screen.result===PetResult.Grew?C.grew:
   screen.result===PetResult.Hit?C.ok:C.miss;
 return <section ref={frame} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'} className={device?'pocketchi-pilot arduboy-device':'pocketchi-pilot'}
   aria-label={l(C.title)} data-pocketchi-device={device||undefined} data-pocketchi-phase={screen?.phase} data-pocketchi-hp={screen?.hp}
   data-pocketchi-level={screen?.level} data-pocketchi-distance={screen?.distance} data-pocketchi-marker={screen?.cursor}
   data-pocketchi-mask={screen?.targets} data-pocketchi-enemy={screen?.enemyHp} data-pocketchi-wins={screen?.wins} data-pocketchi-info={screen?.info}
   onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))release();}}>
   {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{l(C.back)}</button>}<h1>{l(C.title)}</h1></header>}
   <figure>{renderDevice?renderDevice({lcd,directions,actions,menu:null,native:true,compact:embedded}):lcd}
     <figcaption aria-live="polite">{l(guide)}</figcaption></figure>
   <p>{l(guide)}</p>
   {!device&&<div className="pocketchi-buttons">{directions}{actions}</div>}
   {!embedded&&<footer>{l(C.original)}{' '}Pocketchi © Fran J. Alvarez ·{' '}
     <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>
     {' · '}<a href={SOURCE} target="_blank" rel="noopener noreferrer">{l(C.source)}</a>{' · '}
     <a href={asset('SOURCE.txt')}>{l(['配布元資料','Source notice','はいふもと しりょう'])}</a>
   </footer>}
 </section>;
}
export default PocketchiPilot;
