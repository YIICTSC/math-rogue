import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadCity,readCity,type CityCore,type CityView} from './cityCore';
import {drawCity,type Palette,type Scene} from './cityDraw';
import './microcity-campus-grid.css';
export type MicroCityDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(n:number)=>void;onBack?:()=>void;renderDevice?:(slots:MicroCityDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,KEYS=[L,R,U,D,A,B],LIMIT=8192,SAVE='learning-rogue:microcity-campus-grid:v1';
const base=import.meta.env.BASE_URL+'arcade/microcity-campus-grid/';
const keymap:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:B};
const copy={
 title:['マイクロシティ 学びの街区','MicroCity: Campus Grid','マイクロシティ まなびの がいく'],
 start:['Aで街区選択。Bで戻る。','A selects a district. B returns.','Aで がいくを えらぶ。Bで もどる。'],
 select:['十字で街区か自由開発、Aで開始。途中の街区は続きから。','Choose a district or free development; A starts or resumes.','じゅうじで がいくか じゆうか、Aで はじめる。つづきも あそべる。'],
 full:['十字で場所、Bで道具変更、Aで建設または年度更新。発電所から電線で住宅へ。給電した消防で学校を守り、人口目標を達成。','D-pad places cursor; B cycles tools, A builds or ends the year. Link homes to power; a powered fire station protects the school. Meet population and yearly goals.','じゅうじで ばしょ、Bで どうぐ、Aで たてる/ねんど。でんせんで いえを つなぎ、しょうぼうで がっこうを まもる。じんこうを ふやそう。'],
 trial:['Bで電線・消防・住宅・撤去・年度を切替、Aで実行。発電所から住宅2軒と消防・学校を給電。学校を守り人口8人に。','B cycles wire, fire station, home, clear and year; A acts. Power two homes, the fire station and school. Protect the school and grow to 8 residents.','Bで でんせん・しょうぼう・いえ・かたづけ・ねんど、Aで けってい。2つの いえと しょうぼう・がっこうを つなぐ。8にんに ふやそう。'],
 win:['街区完成！ Aで次、Bで街区選択。','District complete! A next; B selects.','がいくが できた！ Aで つぎ、Bで えらぶ。'],
 loss:['街区が目標を達成できなかった。Aでもう一度、Bで選択。','The campus target was missed. A retries; B selects.','もくひょうに とどかなかった。Aで もういちど、Bで えらぶ。'],
 pop:['人口','Population','じんこう'],funds:['予算','Funds','おかね'],year:['年度','Year','ねんど'],school:['学校','School','がっこう'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],back:['戻る','Back','もどる'],
 lcd:['学びの街区の液晶','Campus Grid LCD','まなびの がいくの えきしょう'],wait:['街区を準備中','Preparing the district','がいくを じゅんびちゅう'],error:['街区を読み込めなかった','Could not load the district','がいくを よみこめなかった'],retry:['再読み込み','Reload','もういちど'],source:['出典','Source','しゅってん'],license:['原典ライセンス','Upstream license','げんてん ライセンス'],build:['ビルド','Build','ビルド'],
}as const;
type Draft={stage:number;commands:number[]};type Save={open:number;best:number;scores:number[];freeBest:number;freePopulation:number;freeYears:number;draft:Draft|null};
const blank=():Save=>({open:1,best:0,scores:Array(8).fill(0),freeBest:0,freePopulation:0,freeYears:0,draft:null});
function readSave():Save{
 try{const q=JSON.parse(localStorage.getItem(SAVE)??'null');if(!q||!Array.isArray(q.scores))return blank();
  const n=(v:unknown,max=10000000)=>typeof v==='number'&&Number.isSafeInteger(v)?Math.min(max,Math.max(0,v)):0;
  const scores=Array.from({length:8},(_,i)=>n(q.scores[i])),open=Math.max(1,n(q.open,8)),stage=q.draft?.stage,commands=q.draft?.commands;
  const draft=Number.isInteger(stage)&&stage>=0&&stage<=8&&(stage===8||stage<open)&&Array.isArray(commands)&&commands.length>0&&commands.length<=LIMIT&&commands.every((v:unknown)=>typeof v==='number'&&KEYS.includes(v))?{stage,commands:[...commands]}:null;
  return{open,best:Math.max(n(q.best),...scores),scores,freeBest:n(q.freeBest),freePopulation:n(q.freePopulation,288),freeYears:n(q.freeYears,100000),draft};
 }catch{return blank();}
}
function gamepad(){const p=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed,x=p.axes[0]??0,y=p.axes[1]??0;
 return ((down(14)||x<-.55)?L:0)|((down(15)||x>.55)?R:0)|((down(12)||y<-.55)?U:0)|((down(13)||y>.55)?D:0)|(down(0)?A:0)|((down(1)||down(9))?B:0);}
type Hud={scene:Scene;status:number;reader:string};
export function MicroCityCampusGrid({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialVariant=0,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,locale=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),invoke=useRef((_bit:number)=>{});
 const [loading,setLoading]=useState<'wait'|'ok'|'error'>('wait'),[retry,again]=useState(0),[hud,setHud]=useState<Hud>({scene:trial?'field':'title',status:0,reader:''});
 const live=useRef({paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore});live.current={paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore};
 const t=(k:keyof typeof copy)=>copy[k][locale];
 useEffect(()=>{
  let core:CityCore|undefined,raf=0,last=0,acc=0,oldPad=0,qualified=false,ended=false,hudKey='',drawKey='',recordedYear=0;
  let saved=readSave(),selected=saved.draft?.stage??0,scene:Scene=trial?'field':'title',commands:number[]=[];
  const abort=new AbortController(),blocked=()=>live.current.paused||(live.current.hostTimedOut&&!live.current.untimedTrial)||document.hidden;
  const write=()=>{try{localStorage.setItem(SAVE,JSON.stringify(saved))}catch{}};
  function remember(){if(!trial){saved={...saved,draft:commands.length>0&&commands.length<=LIMIT?{stage:selected,commands:[...commands]}:null};write();}}
  function update(v?:CityView){const i=live.current.locale,status=v?.status??0,reader=v?copy.year[i]+' '+v.year+' · '+copy.funds[i]+' '+v.funds+' · '+copy.pop[i]+' '+v.population+' · '+copy.school[i]+' '+v.schoolHealth:'';
   const k=[scene,status,reader,i].join('|');if(k!==hudKey){hudKey=k;setHud({scene,status,reader});}}
  function begin(resume:boolean){
   if(!core)return;scene='field';qualified=ended=false;acc=0;commands=[];
   core.city_begin(Number(trial),selected,trialVariant);
   if(!trial&&resume&&saved.draft?.stage===selected){
    const history=saved.draft.commands;
    for(const bit of history){if(core.city_get(0)||!core.city_key(bit)){commands=[];break;}commands.push(bit);}
    if(commands.length!==history.length||core.city_get(0)){commands=[];core.city_begin(0,selected,0);}
   }
   recordedYear=core.city_get(3);if(!trial)remember();drawKey='';update(readCity(core));
  }
  function result(v:CityView){
   const o=live.current;
   if(!trial&&v.year>recordedYear){recordedYear=v.year;saved={...saved,best:Math.max(saved.best,v.score),freeBest:v.freeMode?Math.max(saved.freeBest,v.score):saved.freeBest,freePopulation:v.freeMode?Math.max(saved.freePopulation,v.population):saved.freePopulation,freeYears:v.freeMode?Math.max(saved.freeYears,v.year):saved.freeYears};write();o.onScore?.(v.score);}
   if(!v.status||ended)return;ended=true;if(v.status===3)return;
   if(trial){if(v.status===1){if(!qualified){qualified=true;o.onPlayable?.();}o.onScore?.(v.score);}o.onTrialEnd?.(v.status===1);return;}
   if(v.status===1&&selected<8){const scores=[...saved.scores];scores[selected]=Math.max(scores[selected],v.score);saved={...saved,scores,open:Math.max(saved.open,Math.min(8,selected+2))};}
   saved={...saved,draft:null};commands=[];write();
  }
  function action(bit:number){
   if(!core||blocked())return;
   if(scene==='title'){if(bit===A){scene='select';drawKey='';update();}else if(bit===B)live.current.onBack?.();return;}
   if(scene==='select'){
    if(bit===L||bit===U)selected=(selected+(bit===U?6:8))%9;
    else if(bit===R||bit===D)selected=(selected+(bit===D?3:1))%9;
    else if(bit===A&&(selected<saved.open||selected===8))begin(true);
    else if(bit===B){scene='title';update();}return;
   }
   const status=core.city_get(0);
   if(status){if(trial)return;if(bit===A){if(status===1){if(selected===7){scene='select';update();return;}selected=Math.min(saved.open-1,selected+1);}begin(false);}
    else if(bit===B){scene='select';update();}return;}
   const code=core.city_key(bit);
   if(code){
    if(trial&&code===2&&!qualified){qualified=true;live.current.onPlayable?.();}
    if(!trial){commands.push(bit);remember();}
    const v=readCity(core);result(v);update(v);
   }
  }
  invoke.current=action;
  function loop(now:number){
   raf=requestAnimationFrame(loop);if(!core)return;const dt=last?Math.min(100,Math.max(0,now-last)):0;last=now;
   const o=live.current,mask=gamepad(),edge=mask&~oldPad;oldPad=mask;
   if(!blocked())for(const bit of KEYS)if(edge&bit)action(bit);
   if(trial&&scene==='field'&&o.hostTimedOut&&!o.untimedTrial&&!core.city_get(0)){core.city_tick(1);ended=true;}
   if(scene==='field'&&!blocked()&&!core.city_get(0)){acc+=dt;while(acc>=1000/60){acc-=1000/60;core.city_tick(0);}}else acc=0;
   const view=scene==='field'?readCity(core):undefined;update(view);
   const sig=[scene,selected,saved.open,saved.best,saved.draft?.stage,saved.scores.join(','),o.palette,o.locale,view?.status,view?.cursor,view?.tool,view?.year,view?.funds,view?.kind.join(''),view?.powered.join(''),view?.coverage.join(''),view?.burn.join(''),view?.population,view?.schoolHealth,view?.message].join('|');
   if(sig!==drawKey){drawKey=sig;const ctx=lcd.current?.getContext('2d');if(ctx)drawCity(ctx,{scene,palette:o.palette,locale:o.locale,selected,open:saved.open,best:saved.best,scores:saved.scores,resume:saved.draft?.stage??-1,view});}
   if(root.current){const el=root.current;
    el.dataset.cityScene=scene;el.dataset.citySelected=String(selected);el.dataset.cityOpen=String(saved.open);el.dataset.cityBest=String(saved.best);el.dataset.cityScores=saved.scores.join(',');el.dataset.citySolved=String(saved.scores.filter(Boolean).length);
    el.dataset.cityFreebest=String(saved.freeBest);el.dataset.cityFreepopulation=String(saved.freePopulation);el.dataset.cityFreeyears=String(saved.freeYears);el.dataset.cityResume=String(saved.draft?.stage??-1);
    el.dataset.cityLanguage=['ja','en','kana'][o.locale];el.dataset.cityPalette=o.palette;el.dataset.cityUntimed=String(+o.untimedTrial);el.dataset.cityLeft='-1';el.dataset.cityCut=String(+(o.hostTimedOut&&!o.untimedTrial));
    if(view)for(const [k,value] of Object.entries(view))el.setAttribute('data-city-'+k.toLowerCase(),Array.isArray(value)?value.join(''):String(value));
   }
  }
  setLoading('wait');update();void loadCity(coreUrl??base+'core.wasm',abort.signal).then(c=>{if(abort.signal.aborted)return;core=c;if(trial)begin(false);setLoading('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop);}).catch(()=>{if(!abort.signal.aborted)setLoading('error');});
  const keydown=(e:KeyboardEvent)=>{const bit=keymap[e.key]??keymap[e.key.toLowerCase()];if(!bit||!core||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
   if(bit===A&&(e.target as HTMLElement)?.tagName==='BUTTON'&&!(e.target as HTMLElement).hasAttribute('data-city-control'))return;e.preventDefault();action(bit);};
  window.addEventListener('keydown',keydown);return()=>{abort.abort();cancelAnimationFrame(raf);invoke.current=()=>{};window.removeEventListener('keydown',keydown);};
 },[trial,trialVariant,coreUrl,retry,untimedTrial]);
 function down(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}invoke.current(bit);}
 const btn=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} data-city-control={bit} className="arduboy-control" disabled={loading!=='ok'||paused||(hostTimedOut&&!untimedTrial)} onPointerDown={e=>down(e,bit)} onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType))invoke.current(bit);}}>{bit>=A?label:null}</button>;
 const slot:MicroCityDeviceSlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={lcd}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],native:true,compact:embedded};
 const guide=hud.scene==='title'?'start':hud.scene==='select'?'select':!trial&&hud.status===1?'win':!trial&&hud.status===2?'loss':trial?'trial':'full';
 return <section className="microcity-campus-grid arduboy-device" tabIndex={0} ref={root} lang={locale===1?'en':'ja'} aria-label={t('title')}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3></header>}
 <figure>{renderDevice?renderDevice(slot):<PocketDeviceFrame {...slot}/>}<figcaption>{t(guide)}</figcaption></figure>
 {loading!=='ok'&&<div className="city-load" role={loading==='error'?'alert':'status'}>{t(loading==='wait'?'wait':'error')}{loading==='error'&&<button type="button" onClick={()=>again(v=>v+1)}>{t('retry')}</button>}</div>}
 {!embedded&&<footer>MicroCity · James Howard (jhhoward) · <a href={base+'COPYING.txt'} target="_blank" rel="noreferrer">{t('license')}</a> · <a href={base+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={base+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 <span className="city-reader" aria-live="polite">{hud.reader}</span></section>;
}
