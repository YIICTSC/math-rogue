import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {uf,paintUptime,type UptimeCore,type UptimePalette,type UptimeScene,type UptimeRecords} from './uptimeDraw';
import './keykat-it-uptime-desk.css';
export type UptimeSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:UptimePalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:UptimeSlots)=>ReactNode;trialSeed?:number};
const L=1,R=2,U=4,D=8,A=16,B=32,M=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,p:M};
const base=import.meta.env.BASE_URL+'arcade/keykat-it-uptime-desk/',SAVE='learning-rogue:keykat-it-uptime-desk:v1';
const copy={
 title:['まなび端末の稼働デスク','KeyKat IT: Uptime Desk','まなびたんまつの かどうデスク'],
 goal:['稼働率を保ち、故障した端末を直そう。','Keep terminals working and restore faults.','かどうりつを たもち、こわれた たんまつを なおそう。'],
 start:['Aでデスクを選ぼう。','A: Choose a desk.','Aで デスクを えらぼう。'],
 choose:['十字でデスクを選ぶ。Aで開始、Bで戻る。','D-pad: choose a desk. A starts; B returns.','じゅうじで デスクを えらぶ。Aで はじめる、Bで もどる。'],
 guide:['十字で端末を選ぶ。故障したらAで電源オフ、Bでオン。稼働率25%以上を保とう。','D-pad: select a terminal. A powers off a fault; B boots an off terminal. Keep at least 25% working.','じゅうじで たんまつを えらぶ。こしょうしたら Aで オフ、Bで オン。25% いじょうを まもろう。'],
 off:['電源を切った！ 同じ端末でBを押して再起動。','Powered off. Press B on this terminal to reboot.','でんげんを きった！ おなじ たんまつで Bを おそう。'],
 boot:['起動中。別の故障端末も選べるよ。','Booting. You can attend another terminal.','きどうちゅう。ほかの たんまつも えらべるよ。'],
 loss:['稼働率が25%未満になった。','Fewer than 25% of terminals are online.','かどうりつが 25% より したに なった。'],
 win:['稼働率を保って、点検完了！','Shift complete, uptime protected!','かどうりつを まもり、てんけん クリア！'],
 shortwin:['2台の端末を直した！','Two distinct terminals restored!','2だいの たんまつを なおした！'],
 last:['全8デスクの点検完了！','All eight desks protected!','8つの デスクを ぜんぶ まもった！'],
 retry:['Aでもう一度、Bでデスク選択。','A: replay; B: desk selection.','Aで もういちど、Bで デスクを えらぶ。'],
 next:['Aで次のデスク、Bでデスク選択。','A: next desk; B: desk selection.','Aで つぎの デスク、Bで デスクを えらぶ。'],
 cut:['点検終了。','Session ended.','てんけん しゅうりょう。'],
 pause:['一時停止。MENUで再開。','Paused. MENU resumes.','いちじていし。MENUで さいかい。'],
 loading:['端末を準備中。','Preparing the care desk.','たんまつを じゅんびちゅう。'],
 failed:['端末データを読み込めなかった。','Could not load the care desk.','たんまつを よみこめなかった。'],
 reload:['再読込','Reload','もういちど'],
 back:['戻る','Back','もどる'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 power:['電源を切る A','Power off A','でんげんを きる A'],
 restart:['電源を入れる B','Power on B','でんげんを いれる B'],
 menu:['メニュー','Menu','メニュー'],rights:['出典・権利','Reference & rights','しゅってん・けんり'],build:['ビルド','Build','ビルド']
} as const;
function defaults():UptimeRecords{return{open:1,best:Array(8).fill(0),average:Array(8).fill(0),repairs:Array(8).fill(0),completed:0};}
function clamp(x:unknown,lo=0,hi=99999){return typeof x==='number'&&Number.isInteger(x)?Math.max(lo,Math.min(hi,x)):lo;}
function readRecords():UptimeRecords{
 try{
  const s=JSON.parse(localStorage.getItem(SAVE)??'null');if(s?.v!==1)return defaults();
  const a=(k:'best'|'average'|'repairs',hi=99999)=>Array.from({length:8},(_,i)=>clamp(s?.[k]?.[i],0,hi));
  return{open:clamp(s.open,1,8),best:a('best'),average:a('average',100),repairs:a('repairs'),completed:clamp(s.completed,0,8)};
 }catch{return defaults();}
}
function pad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const h=(i:number)=>p.buttons[i]?.pressed;
 return (h(14)||(p.axes[0]??0)<-.55?L:0)|(h(15)||(p.axes[0]??0)>.55?R:0)|(h(12)||(p.axes[1]??0)<-.55?U:0)|(h(13)||(p.axes[1]??0)>.55?D:0)|(h(0)?A:0)|(h(1)?B:0)|(h(9)?M:0);
}
export function KeykatItUptimeDesk({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,
 onBack,onPlayable,onTrialEnd,onScore,renderDevice,trialSeed=0}:Props){
 const short=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const input=useRef<number[]>([]),held=useRef(new Map<number,{k:number;t:number}>());
 const [record,setRecord]=useState(readRecords),saved=useRef(record);saved.current=record;
 const [status,setStatus]=useState<'pending'|'live'|'failed'>('pending'),[attempt,retry]=useState(0);
 const [view,setView]=useState<{scene:UptimeScene;stage:number;v:number[];pause:boolean}>({scene:short?'field':'title',stage:1,v:Array(uf.countFields).fill(0),pause:false});
 const cfg=useRef({paused,palette,languageMode,hostTimedOut,onPlayable,onTrialEnd,onScore,trialSeed});cfg.current={paused,palette,languageMode,hostTimedOut,onPlayable,onTrialEnd,onScore,trialSeed};
 function wipe(){input.current.length=0;held.current.clear();}
 function press(k:number){if(status!=='live'||cfg.current.paused||cfg.current.hostTimedOut||(short&&k===M))return;if(input.current.length<12)input.current.push(k);}
 function key(e:KeyboardEvent<HTMLElement>){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!k)return;
  if((e.key===' '||e.key==='Enter')&&e.target!==e.currentTarget&&(e.target as HTMLElement).tagName==='BUTTON')return;
  if(e.altKey||e.ctrlKey||e.metaKey||status!=='live')return;
  e.preventDefault();if(!e.repeat||(k<=8))press(k);
 }
 useEffect(()=>{const clear=()=>wipe();window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);return()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);wipe();};},[]);
 useEffect(()=>{
  let alive=true,raf=0;const abort=new AbortController();setStatus('pending');wipe();
  void(async()=>{
   try{
    const response=await fetch(coreUrl??base+'core.wasm',{signal:abort.signal});
    if(!response.ok||Number(response.headers.get('content-length')??0)>131072)throw Error('uptime core unavailable');
    const bytes=await response.arrayBuffer();if(bytes.byteLength>131072)throw Error('uptime core too large');
    const {instance}=await WebAssembly.instantiate(bytes);if(!alive)return;
    if(!['uptime_begin','uptime_tick','uptime_end','uptime_get'].every(k=>typeof instance.exports[k]==='function'))throw Error('uptime ABI');
    const core=instance.exports as unknown as UptimeCore;
    let scene:UptimeScene=short?'field':'title',stage=1,localPause=false,painted=false,terminal=false,cut=false,last=0,carry=0,padPrev=0,prev='';
    core.uptime_begin(+short,stage,cfg.current.trialSeed);
    function start(){core.uptime_begin(+short,stage,short?cfg.current.trialSeed:stage-1);scene='field';terminal=false;localPause=false;cut=false;wipe();}
    function tick(edge:number){
     if(scene==='title'){if(edge&A)scene='select';return;}
     if(scene==='select'){
      if(edge&L)stage=Math.max(1,stage-1);else if(edge&R)stage=Math.min(saved.current.open,stage+1);
      else if(edge&U)stage=Math.max(1,stage-4);else if(edge&D)stage=Math.min(saved.current.open,stage+4);
      else if(edge&B)scene='title';else if(edge&A)start();return;
     }
     const phase=core.uptime_get(uf.phase);
     if(phase){if(short)return;
      if(edge&B){scene='select';return;}
      if(edge&A){if(phase===1&&stage<8)stage++;start();}
      return;
     }
     if(!short&&(edge&M)){localPause=!localPause;wipe();return;}
     if(!localPause)core.uptime_tick(edge);
    }
    function end(v:number[]){
     if(scene!=='field'||terminal||!v[uf.phase])return;terminal=true;
     const win=v[uf.phase]===1;if(cut||v[uf.phase]===3)return;
     if(win)cfg.current.onScore?.(v[uf.score]);
     if(short){cfg.current.onTrialEnd?.(win);return;}
     const old=saved.current,next={open:old.open,best:[...old.best],average:[...old.average],repairs:[...old.repairs],completed:old.completed};
     if(win){const i=stage-1;next.open=Math.max(old.open,Math.min(8,stage+1));next.completed=Math.max(old.completed,stage);
      next.best[i]=Math.max(next.best[i],v[uf.score]);next.average[i]=Math.max(next.average[i],v[uf.average]);next.repairs[i]=Math.max(next.repairs[i],v[uf.unique]);}
     saved.current=next;setRecord(next);try{localStorage.setItem(SAVE,JSON.stringify({v:1,...next}));}catch{/* optional storage */}
    }
    function frame(t:number){
     if(!alive)return;
     const k=cfg.current,dt=last?Math.min(100,t-last):0;last=t;
     if(k.hostTimedOut&&!cut&&scene==='field'&&!core.uptime_get(uf.phase)){cut=true;core.uptime_end();wipe();}
     if(!k.paused&&!cut&&!document.hidden){
      for(const v of held.current.values())if(v.k<=8&&t>=v.t){if(input.current.length<12)input.current.push(v.k);v.t=t+125;}
      carry+=dt;const p=pad(),edge=p&~padPrev;padPrev=p;if(edge&&input.current.length<12&&!(short&&(edge&M)))input.current.push(edge);
      while(carry>=1000/30){carry-=1000/30;tick(input.current.shift()??0);}
     }else{carry=0;padPrev=pad();wipe();}
     const v=Array.from({length:uf.countFields},(_,i)=>core.uptime_get(i));end(v);
     if(root.current){
      root.current.dataset.uptimeAge=String(v[uf.age]);root.current.dataset.uptimeCut=String(+cut);
      root.current.dataset.uptimeNext=String(v[uf.next]);
     }
     const signature=[scene,stage,k.palette,k.languageMode,+localPause,+cut,...v.filter((_,i)=>i!==uf.age&&i!==uf.activeTime&&i!==uf.next&&i!==uf.cue)].join('/');
     const ctx=lcd.current?.getContext('2d');
     if(ctx&&signature!==prev){
      prev=signature;paintUptime(ctx,scene,v,stage,saved.current,k.languageMode,k.palette,localPause);setView({scene,stage,v,pause:localPause});
      if(!painted){painted=true;setStatus('live');k.onPlayable?.();focusPocketCabinet(root.current);}
     }
     raf=requestAnimationFrame(frame);
    }
    raf=requestAnimationFrame(frame);
   }catch{if(alive)setStatus('failed');}
  })();
  return()=>{alive=false;abort.abort();cancelAnimationFrame(raf);wipe();};
  // Live host settings/callbacks never restart the fictional desk.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[coreUrl,attempt,short,hostOwnsDeadline]);
 const language=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][language];
 const v=view.v,phase=v[uf.phase],field=view.scene==='field';
 function button(k:number,label:keyof typeof copy,ch:string){
  return <button type="button" key={k} aria-label={t(label)} className={k===M?'arduboy-case-reset':'arduboy-control'} disabled={status!=='live'} data-uptime-control={k}
   onPointerDown={e=>{if(e.button!==0||status!=='live')return;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* keyboard click fallback */}press(k);if(k<=8)held.current.set(e.pointerId,{k,t:performance.now()+320});}}
   onPointerUp={e=>held.current.delete(e.pointerId)} onPointerCancel={e=>held.current.delete(e.pointerId)}
   onLostPointerCapture={e=>held.current.delete(e.pointerId)}
   onClick={e=>{root.current?.focus({preventScroll:true});if(e.detail===0)press(k);}}>{ch}</button>;
 }
 const slots:UptimeSlots={lcd:<canvas width={128} height={64} ref={lcd} aria-label={t('title')}/>,
  directions:[button(U,'up','▲'),button(L,'left','◀'),button(D,'down','▼'),button(R,'right','▶')],
  actions:<>{button(B,'restart','B')}{button(A,'power','A')}</>,menu:field&&!phase&&!short?button(M,'menu','MENU'):undefined,native:true,compact:short};
 const selected=v[uf.state+v[uf.cursor]],msg=view.scene==='title'?'start':view.scene==='select'?'choose':phase===1?(short?'shortwin':view.stage===8?'last':'win'):phase===2?'loss':phase===3?'cut':view.pause?'pause':selected===2?'off':selected===3?'boot':'guide';
 return <section ref={root} className="keykat-it-uptime-desk arduboy-device" tabIndex={0} lang={language===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={key} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}
  data-uptime-scene={status==='live'?view.scene:undefined} data-uptime-stage={view.stage} data-uptime-phase={phase}
  data-uptime-cursor={v[uf.cursor]} data-uptime-count={v[uf.count]} data-uptime-active={v[uf.active]} data-uptime-fault={v[uf.fault]}
  data-uptime-off={v[uf.off]} data-uptime-boot={v[uf.boot]} data-uptime-restored={v[uf.restored]} data-uptime-unique={v[uf.unique]} data-uptime-goal={v[uf.goal]}
  data-uptime-average={v[uf.average]} data-uptime-score={v[uf.score]} data-uptime-fails={v[uf.fails]} data-uptime-minactive={v[uf.minActive]}
  data-uptime-state={v.slice(uf.state,uf.state+v[uf.count]).join('')} data-uptime-remain={v.slice(uf.remain,uf.remain+v[uf.count]).join(',')}
  data-uptime-open={record.open} data-uptime-completed={record.completed} data-uptime-pause={+view.pause} data-uptime-left="-1" data-uptime-untimed={short&&untimedTrial?'1':'0'}>
  {!embedded&&<header><h1>{t('title')}</h1>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}</header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption aria-live="polite">{status==='pending'?t('loading'):status==='failed'?<>{t('failed')} <button type="button" onClick={()=>retry(n=>n+1)}>{t('reload')}</button></>:t(msg)}
    {!short&&status==='live'&&field&&!!phase&&' '+t(phase===1&&view.stage<8?'next':'retry')}</figcaption>
  </figure>
  {!embedded&&<footer><span>pngwen · keykat-it (mechanical reference only)</span><a href={base+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('rights')}</a><a href={base+'COPYING.txt'} target="_blank" rel="noreferrer">COPYING</a><a href={base+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 </section>;
}
export const keykatItUptimeDeskGoal={ja:copy.goal[0],en:copy.goal[1],hiragana:copy.goal[2]} as const;
