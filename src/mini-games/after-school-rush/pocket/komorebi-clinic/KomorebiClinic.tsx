import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {nativeDestination,usePocketNativeAudio} from '../nativeAudio';
import {cf,paintClinic,type ClinicCore,type ClinicPalette,type ClinicScene} from './clinicDraw';
import './komorebi-clinic.css';

export type ClinicSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:ClinicPalette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;
 onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:ClinicSlots)=>ReactNode;};
const L=1,R=2,U=4,D=8,A=16,B=32,M=64;
const keyMap:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,p:M};
const files=import.meta.env.BASE_URL+'arcade/komorebi-clinic/';
const SAVE='learning-rogue:komorebi-clinic:v1',MUTE=SAVE+':mute';
const copy={
 title:['こもれび保健室','Komorebi Clinic','こもれび ほけんしつ'],
 goal:['必要なケアをして、みんなを休憩所へ送り出そう。','Give each guest the right care and get them to rest.','あった てあてで、みんなを やすませよう。'],
 start:['Aで当番を選ぼう。','A: Choose a shift.','Aで とうばんを えらぶ。'],
 select:['左右で当番を選び、Aで始める。','Left/Right selects a shift. A starts.','さゆうで とうばん。Aで はじめる。'],
 help:['左右で歩く。上下で、水・おやつ・タオルを選び、印の合う子のそばでAを長押し。左の棚でBを押すと補充。','Walk left/right. Choose water, snack or towel with up/down; hold A beside the guest with the same symbol. B refills at the left cabinet.','さゆうで あるく。じょうげで どうぐ。おなじ しるしの そばで Aを ながおし。ひだりの たなで Bを おすと ほきゅう。'],
 clear:['みんな休憩所に着いた！','Everyone made it to the rest room!','みんな やすめた！'],
 fail:['道具が3回違ったので、今日の当番は終了。','Three mismatched supplies ended this shift.','どうぐを 3かい まちがえた。とうばん おわり。'],
 end:['時間切れ。','Time over.','じかんぎれ。'],
 pause:['一時停止中。MENUで戻る。','Paused. Menu resumes.','おやすみちゅう。メニューで もどる。'],
 next:['Aで次の当番、Bで一覧。','A: Next shift. B: Shift list.','Aで つぎ、Bで いちらん。'],
 retry:['Aでもう一度、Bで一覧。','A: Retry. B: Shift list.','Aで もういちど、Bで いちらん。'],
 load:['保健室を準備中…','Opening the clinic…','ほけんしつを じゅんびちゅう…'],
 error:['保健室を読み込めませんでした。','The clinic could not open.','ほけんしつを よみこめませんでした。'],
 reload:['再読み込み','Reload','もういちど よみこむ'],
 back:['戻る','Back','もどる'],sound:['ゲームのおと','Game sounds','ゲームのおと'],
 left:['左へ歩く','Walk left','ひだりに あるく'],right:['右へ歩く','Walk right','みぎに あるく'],
 up:['前の道具','Previous supply','まえの どうぐ'],down:['次の道具','Next supply','つぎの どうぐ'],
 tend:['A：手当て','A: Hold to care','A：てあて'],refill:['B：棚で補充','B: Refill at cabinet','B：たなで ほきゅう'],
 wrong:['印が違うよ。道具を選び直そう。','Wrong symbol. Pick another supply.','しるしが ちがう。えらびなおそう。'],
 empty:['用品が足りない。左の棚で補充しよう。','Out of that supply. Go to the left cabinet.','なくなったよ。ひだりの たなへ。'],
 leftShelf:['補充は左の棚の前で。','Refill at the left cabinet.','ひだりの たなの まえへ。'],
 noRefill:['今日の補充はおしまい。','No refills left this shift.','ほきゅうは おしまい。'],
 topped:['用品を補充した。','Supplies refilled.','どうぐを ほきゅうした。'],
 menu:['メニュー','Menu','メニュー'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
} as const;
type Save={open:number;best:number;records:number[];completed:number};
const initial=()=>({open:1,best:0,records:Array(8).fill(0) as number[],completed:0});
function saved():Save{
 const empty=initial();
 try{const s=JSON.parse(localStorage.getItem(SAVE)??'null');
  if(!s||!Number.isInteger(s.open)||s.open<1||s.open>8||!Array.isArray(s.records))return empty;
  const records=empty.records.map((_,i)=>Number.isInteger(s.records[i])?Math.max(0,Math.min(2000,s.records[i])):0);
  return {open:s.open,best:Math.max(...records),records,completed:Number.isInteger(s.completed)?s.completed&255:0};
 }catch{return empty;}
}
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const h=(n:number)=>p.buttons[n]?.pressed;
 return (h(14)||(p.axes[0]??0)<-.55?L:0)|(h(15)||(p.axes[0]??0)>.55?R:0)|(h(12)||(p.axes[1]??0)<-.55?U:0)|(h(13)||(p.axes[1]??0)>.55?D:0)|(h(0)?A:0)|(h(1)?B:0)|(h(9)?M:0);
}
export function KomorebiClinic({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ctxAudio=useRef<AudioContext|null>(null),bus=useRef<GainNode|null>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pulse:[] as number[],assist:0});
 const [save,setSave]=useState(saved),sref=useRef(save);sref.current=save;
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(MUTE)!=='y';}catch{return true;}});
 const [attempt,retry]=useState(0),[status,mark]=useState<'pending'|'live'|'failed'>('pending');
 const [view,render]=useState<{scene:ClinicScene;stage:number;v:number[]}>({scene:short?'field':'title',stage:short?0:1,v:Array(cf.count).fill(0)});
 const cfg=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,getSfxLevel,onPlayable,onTrialEnd,onScore,loud,scope});
 cfg.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,getSfxLevel,onPlayable,onTrialEnd,onScore,loud,scope};
 const clearInput=()=>{input.current.keys.clear();input.current.touch.clear();input.current.pulse.length=0;input.current.assist=0;};
 function audible(){const c=cfg.current;return !c.paused&&!c.hostTimedOut&&c.loud&&(!c.scope||c.scope.canPlayEffects())&&(c.getSfxLevel?.()??1)>0;}
 function unlock(){
  if(!audible())return;
  const C=window.AudioContext??(window as typeof window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(!C)return;
  try{
   ctxAudio.current??=new C();
   if(!bus.current){bus.current=ctxAudio.current.createGain();bus.current.connect(nativeDestination(cfg.current.scope,ctxAudio.current));}
   bus.current.gain.value=1;if(ctxAudio.current.state==='suspended')void ctxAudio.current.resume().catch(()=>undefined);
  }catch{/* no autoplay guarantee */}
 }
 function press(k:number){const c=cfg.current;if(status!=='live'||c.paused||c.hostTimedOut||(k===M&&short&&c.hostOwnsDeadline))return;unlock();if(input.current.pulse.length<10)input.current.pulse.push(k);}
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const label=e.key.length===1?e.key.toLowerCase():e.key,k=keyMap[label];
  if(!k)return;
  if(!down){input.current.keys.delete(label);return;}
  if((e.key===' '||e.key==='Enter')&&e.target!==e.currentTarget&&(e.target as HTMLElement).tagName==='BUTTON'&&(e.target as HTMLElement).dataset.clinicControl!=='16')return;
  if(e.altKey||e.ctrlKey||e.metaKey||status!=='live')return;
  e.preventDefault();
  if(!e.repeat){input.current.keys.set(label,k);press(k);}
 }
 useEffect(()=>{if(bus.current)bus.current.gain.value=loud&&!paused&&!hostTimedOut?1:0;},[loud,paused,hostTimedOut]);
 useEffect(()=>{const reset=()=>clearInput();window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
  return()=>{window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);bus.current?.disconnect();bus.current=null;void ctxAudio.current?.close().catch(()=>{});ctxAudio.current=null;};
 },[]);
 useEffect(()=>{
  let alive=true,frame=0;const control=new AbortController();mark('pending');clearInput();
  void(async()=>{
   try{
    const res=await fetch(coreUrl??files+'core.wasm',{signal:control.signal});
    if(!res.ok||Number(res.headers.get('content-length')??0)>128000)throw Error('clinic unavailable');
    const b=await res.arrayBuffer();if(b.byteLength>128000)throw Error('clinic too large');
    const {instance}=await WebAssembly.instantiate(b);if(!alive)return;
    if(!['clinic_begin','clinic_step','clinic_end','clinic_get'].every(k=>typeof instance.exports[k]==='function'))throw Error('clinic ABI');
    const core=instance.exports as unknown as ClinicCore;
    let scene:ClinicScene=short?'field':'title',stage=short?0:1,painted=false,terminal=false,cut=false,last=0,carry=0,padPrev=0,previous='';
    function start(){
     const c=cfg.current;core.clinic_begin(stage,short&&!c.untimedTrial&&!c.hostOwnsDeadline?690:0);
     scene='field';terminal=false;cut=false;carry=0;
    }
    if(short)start();else core.clinic_begin(1,0);
    function sound(code:number){
     const c=ctxAudio.current,out=bus.current,o=cfg.current;if(!c||!out||c.state!=='running'||!audible())return;
     const tones=[[],[405],[290],[536,679],[608,764],[191,147],[142],[434,602],[548,689,822],[158,126],[116],[222]][code]??[];
     tones.forEach((f,i)=>{const os=c.createOscillator(),gain=c.createGain(),now=c.currentTime+.066*i;os.frequency.value=f;os.type=code===5||code===9||code===10?'triangle':'square';
      gain.gain.setValueAtTime((o.scope?1:Math.min(1,o.getSfxLevel?.()??1))*.035,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.074);
      os.connect(gain).connect(out);os.start(now);os.stop(now+.08);os.onended=()=>{os.disconnect();gain.disconnect();};});
    }
    function tick(held:number,edge:number){
     if(scene==='title'){if(edge&A)scene='shift';return;}
     if(scene==='shift'){
      if(edge&(L|U))stage=Math.max(1,stage-1);if(edge&(R|D))stage=Math.min(sref.current.open,stage+1);
      if(edge&B)scene='title';else if(edge&A)start();return;
     }
     const before=core.clinic_get(cf.phase);
     if(before){
      if(short)return;
      if(edge&B)scene='shift';else if(edge&A){if(before===1)stage=stage<8?stage+1:1;start();}
      return;
     }
     const signal=core.clinic_step((held|(input.current.assist>0?A:0))&(L|R|A),short&&cfg.current.hostOwnsDeadline?edge&~M:edge);
     if(input.current.assist>0)--input.current.assist;
     if(signal)sound(signal);
    }
    function outcome(v:number[]){
     if(terminal||!v[cf.phase])return;terminal=true;
     const won=v[cf.phase]===1;
     if(won){
      cfg.current.onScore?.(v[cf.score]);
      if(!short&&!cut){const old=sref.current,records=old.records.map((r,i)=>i===stage-1?Math.max(r,v[cf.score]):r);
       const next={open:Math.max(old.open,Math.min(8,stage+1)),best:Math.max(...records),records,completed:old.completed|(1<<(stage-1))};
       sref.current=next;setSave(next);try{localStorage.setItem(SAVE,JSON.stringify(next));}catch{/* optional storage */}
      }
     }
     if(short&&!cut)cfg.current.onTrialEnd?.(won);
    }
    function draw(t:number){
     if(!alive)return;
     const c=cfg.current,delta=last?Math.min(100,t-last):0;last=t;
     if(c.hostTimedOut&&!cut&&scene==='field'&&!core.clinic_get(cf.phase)){cut=true;core.clinic_end();clearInput();}
     if(!c.paused&&!cut&&!document.hidden){
      carry+=delta;
      const p=gamepad(),edge=p&~padPrev;padPrev=p;
      if(edge&&input.current.pulse.length<10){unlock();input.current.pulse.push(edge);}
      const held=[...input.current.keys.values(),...input.current.touch.values()].reduce((n,k)=>n|k,p);
      while(carry>=1000/30){carry-=1000/30;tick(held,input.current.pulse.shift()??0);}
     }else{carry=0;padPrev=gamepad();clearInput();}
     const v=Array.from({length:cf.count},(_,i)=>core.clinic_get(i));outcome(v);
     const signature=[scene,stage,c.palette,c.languageMode,+cut,Math.ceil(v[cf.left]/30),v.filter((_,i)=>i!==cf.age&&i!==cf.left)].join('/');
     if(root.current){root.current.dataset.clinicAge=String(v[cf.age]);root.current.dataset.clinicLeft=String(v[cf.left]);root.current.dataset.clinicCut=String(+cut);}
     const canvas=lcd.current?.getContext('2d');
     if(canvas&&signature!==previous){
      previous=signature;
      paintClinic(canvas,scene,v,stage,sref.current.records[stage-1]??0,c.languageMode==='ENGLISH',c.palette);
      render({scene,stage,v});
      if(!painted){painted=true;mark('live');c.onPlayable?.();focusPocketCabinet(root.current);}
     }
     frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
   }catch{if(alive)mark('failed');}
  })();
  return()=>{alive=false;control.abort();cancelAnimationFrame(frame);clearInput();};
  // Callback and settings updates are consumed by cfg without restarting a lane.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[coreUrl,attempt,short]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const t=(k:keyof typeof copy)=>copy[k][lang];
 const v=view.v,phase=v[cf.phase],field=view.scene==='field';
 function control(k:number,klabel:keyof typeof copy,ch:string){
  const hold=k<16||k===A;
  return <button type="button" key={k} aria-label={t(klabel)} className={k===M?'arduboy-case-reset':'arduboy-control'} disabled={status!=='live'} data-clinic-control={k}
   onPointerDown={hold?e=>{if(e.button!==0||status!=='live')return;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* click fallback */}input.current.touch.set(e.pointerId,k);press(k);}:undefined}
   onPointerUp={hold?e=>input.current.touch.delete(e.pointerId):undefined}
   onPointerCancel={hold?e=>input.current.touch.delete(e.pointerId):undefined}
   onLostPointerCapture={hold?e=>input.current.touch.delete(e.pointerId):undefined}
   onClick={e=>{root.current?.focus({preventScroll:true});if(!hold||e.detail===0){if(k===A&&field&&!phase)input.current.assist=12;press(k);}}}>{ch}</button>;
 }
 const slots:ClinicSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('title')}/>,
  directions:[control(U,'up','▲'),control(L,'left','◀'),control(D,'down','▼'),control(R,'right','▶')],
  actions:<>{control(B,'refill','B')}{control(A,'tend','A')}</>,menu:field&&!phase&&!(short&&hostOwnsDeadline)?control(M,'menu','MENU'):undefined,native:true,compact:short};
 const msg=view.scene==='title'?'start':view.scene==='shift'?'select':phase===1?'clear':phase===2?'end':phase===3?'fail':v[cf.pause]?'pause':
  v[cf.cue]===5?'wrong':v[cf.cue]===6?(v[cf.problem]===3?'leftShelf':v[cf.problem]===4?'noRefill':'empty'):v[cf.cue]===7?'topped':'help';
 return <section ref={root} className="komorebi-clinic arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}
  data-clinic-scene={status==='live'?view.scene:undefined} data-clinic-stage={view.stage} data-clinic-phase={phase}
  data-clinic-x={v[cf.x]} data-clinic-kit={v[cf.kit]} data-clinic-stock={v.slice(cf.water,cf.water+3).join(',')} data-clinic-refills={v[cf.refill]}
  data-clinic-mistakes={v[cf.mistakes]} data-clinic-active={v[cf.active]} data-clinic-progress={v[cf.progress]} data-clinic-near={v[cf.near]}
  data-clinic-served={v[cf.served]} data-clinic-walked={v[cf.walked]} data-clinic-total={v[cf.total]} data-clinic-score={v[cf.score]} data-clinic-cue={v[cf.cue]}
  data-clinic-guests={Array.from({length:v[cf.total]},(_,i)=>v.slice(cf.guest+i*4,cf.guest+i*4+4).join(',')).join(';')}
  data-clinic-pause={v[cf.pause]} data-clinic-open={save.open}
  data-clinic-untimed={short&&untimedTrial?'1':'0'}>
  {!embedded&&<header><h1>{t('title')}</h1>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}</header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption aria-live="polite">{status==='pending'?t('load'):status==='failed'?<>{t('error')} <button type="button" onClick={()=>retry(i=>i+1)}>{t('reload')}</button></>:t(msg)}
   {!short&&status==='live'&&field&&!!phase&&' '+t(phase===1?'next':'retry')}</figcaption>
  </figure>
  {!embedded&&<footer>
   <button type="button" aria-pressed={loud} onClick={()=>{const next=!loud;if(!next&&bus.current)bus.current.gain.value=0;setLoud(next);try{localStorage.setItem(MUTE,next?'n':'y');}catch{/* optional */}}}>{t('sound')}</button>
   <span>Revlis64 · Monpals</span>
   <a href={files+'COPYING.txt'} target="_blank" rel="noreferrer">Apache-2.0</a><a href={files+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a><a href={files+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a>
  </footer>}
 </section>;
}
export const komorebiClinicGoal={ja:copy.goal[0],en:copy.goal[1],hiragana:copy.goal[2]} as const;
