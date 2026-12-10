import {useCallback,useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {Camera,ChevronLeft,Flower2,House,Volume2} from 'lucide-react';
import type {IndoorAppearanceOwner} from './islandIndoorAvatar';
import {IslandStudioView} from './IslandStudioView';
import {canPlayStudioAmbience,watchStudioAmbienceDeparture} from './islandStudioAmbience';
import {IslandStudioComparison} from './IslandStudioComparison';
import {newStudio,publishedStudio,readStudio,saveStudio,studioArrival,studioPlace,studioReady,studioWalk,STUDIO_DOOR,STUDIO_FURNITURE,STUDIO_JOBS,STUDIO_OPTIONS,type StudioJob,type StudioItem,type StudioOption,type StudioPlan,type StudioVisit} from './islandDesignStudio.ts';
import type {VillaIdentity} from './islandVillaLayout';
import type {IslandAvatar} from './islandHeroes';
import './islandDesignStudio.css';
const LABELS={site:['土地','Site','とち'],exterior:['外観','Exterior','がいかん'],garden:['庭','Garden','にわ'],wall:['壁','Wall','かべ'],floor:['床','Floor','ゆか'],light:['照明','Lighting','しょうめい'],season:['季節','Season','きせつ'],time:['時刻','Time','じこく'],weather:['天気','Weather','てんき'],ambient:['環境音','Ambience','かんきょうおん']} as const;
const outsideKeys=['site','exterior','garden','season','time','weather','ambient'] as const;
const insideKeys=['wall','floor','light'] as const;
type Session={job:StudioJob;raw:string|null;plan:StudioPlan};
function ambientSound(mode:number){
 const audio=new AudioContext(),buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),data=buffer.getChannelData(0);
 let smooth=0;
 for(let i=0;i<data.length;i++){
  smooth=smooth*.91+(Math.random()*2-1)*.09;
  data[i]=(mode===3?(Math.random()*2-1)*.19+smooth*.32:smooth*(mode===2?.54+.43*Math.sin(Math.PI*2*i/data.length):.72))*
    Math.min(1,i/500,(data.length-1-i)/500);
 }
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 src.buffer=buffer;src.loop=true;filter.type='lowpass';filter.frequency.value=[0,560,435,1800][mode];gain.gain.value=.24;
 src.connect(filter).connect(gain).connect(audio.destination);src.start();void audio.resume().catch(()=>{});
 return ()=>{src.stop();void audio.close().catch(()=>{});};
}
export function IslandDesignStudio({identity,avatar,owner,lang,lowQuality,allowAmbience,tour,initialJob,onBack}:{identity:VillaIdentity;owner?:IndoorAppearanceOwner;avatar?:IslandAvatar;lang:0|1|2;lowQuality:boolean;allowAmbience:boolean;tour?:StudioJob;initialJob?:StudioJob;onBack:()=>void}){
 const L=(a:string,b:string,c:string)=>[a,b,c][lang],root=useRef<HTMLElement>(null);
 const [session,setSession]=useState<Session|null>(()=>{
  const requested=tour??initialJob;if(!requested)return null;
  const saved=readStudio(identity,requested);
  if(tour){const plan=publishedStudio(identity,tour);return plan?{job:tour,raw:saved.raw,plan}:null;}
  return {job:requested,raw:saved.raw,plan:saved.plan??newStudio()};
 });
 const [inside,setInside]=useState(Boolean(tour)),[visit,setVisit]=useState<StudioVisit|null>(()=>session?studioArrival(session.plan,true):null);
 const [notice,setNotice]=useState(''),[item,setItem]=useState<StudioItem|null>(null),[listening,setListening]=useState(false),audio=useRef<(()=>void)|null>(null);
 const stopSource=useCallback(()=>{const current=audio.current;audio.current=null;current?.();},[]);
 const stop=useCallback(()=>{stopSource();setListening(false);},[stopSource]);
 const ambientMode=session?.plan.options.ambient;
 const canAudition=canPlayStudioAmbience(allowAmbience,inside,ambientMode);
 useEffect(()=>{if(!canAudition)stop();},[canAudition,stop]);
 useEffect(()=>watchStudioAmbienceDeparture(document,window,stop),[stop]);
 const toggleAmbience=()=>{
  if(audio.current){stop();return;}
  if(!canAudition||document.hidden||ambientMode===undefined)return;
  try{audio.current=ambientSound(ambientMode);setListening(true);}
  catch{setNotice(L('音を再生できませんでした。','Could not play ambience.','おとを ながせません。'));}
 };
 const edit=(plan:StudioPlan)=>{
  if(!session||tour)return false;
  const raw=saveStudio(identity,session.job,session.raw,plan);
  if(!raw){setNotice(L('保存できませんでした。変更は反映していません。','Could not save; no changes were applied.','ほぞんできません。へんこうは していません。'));return false;}
  setSession({...session,raw,plan});setVisit(plan.finished?studioArrival(plan,inside):null);setNotice('');return true;
 };
 const view=(next:boolean)=>{if(next)stop();setInside(next);if(session?.plan.finished)setVisit(studioArrival(session.plan,next));};
 const walk=(dx:number,dz:number)=>{
  if(!session?.plan.finished)return;
  const next=studioWalk(session.plan,visit??studioArrival(session.plan,inside),dx,dz);setVisit(next);setInside(next.inside);
 };
 const keyWalk=(event:KeyboardEvent)=>{
  const d=({ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0],w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]} as Record<string,[number,number]>)[event.key];
  if(!d||event.altKey||event.ctrlKey||event.metaKey)return;
  event.preventDefault();event.stopPropagation();walk(...d);
 };
 const photo=()=>{
  if(!session?.plan.finished)return;
  const download=(canvas:HTMLCanvasElement)=>canvas.toBlob(blob=>{
   if(!blob)return;const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='island-'+session.job+'.png';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
  });
  const canvas=root.current?.querySelector<HTMLCanvasElement>('[data-studio-render="3d"] canvas');
  if(canvas){download(canvas);return;}
  const original=root.current?.querySelector('.island-studio-flat');if(!original)return;
  const svg=original.cloneNode(true) as SVGElement;svg.setAttribute('width','960');svg.setAttribute('height','624');
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'})),image=new Image();
  image.onload=()=>{URL.revokeObjectURL(url);const flat=document.createElement('canvas');flat.width=960;flat.height=624;flat.getContext('2d')?.drawImage(image,0,0);download(flat);};
  image.onerror=()=>{URL.revokeObjectURL(url);setNotice(L('写真を保存できませんでした。','Could not save the photo.','しゃしんを ほぞんできません。'));};image.src=url;
 };
 const plan=session?.plan,job=session&&STUDIO_JOBS[session.job];
 return <section ref={root} className="island-design-studio" data-island-design-studio>
  <header><button type="button" onClick={()=>{stop();setNotice('');if(session&&!tour&&!initialJob)setSession(null);else onBack();}}><ChevronLeft size={17}/>{initialJob?L('別荘に戻る','Back to the villa','べっそうに もどる'):tour?L('施設に戻る','Back to the facility','しせつに もどる'):session?L('案件一覧','All requests','おねがい いちらん'):L('別荘に戻る','Back to the villa','べっそうに もどる')}</button>
   <h3>{job?.name[lang]??L('島の設計工房','Island design studio','しまの せっけいこうぼう')}</h3></header>
  {!session&&tour?<p>{L('この設計はまだ完成していません。','The design is not finished.','この せっけいは まだ かんせい していません。')}</p>:!session?
   <div className="island-studio-jobs">{(Object.keys(STUDIO_JOBS) as StudioJob[]).map((id,i)=>{
    const read=readStudio(identity,id);
    return <button type="button" data-studio-job={id} key={id} onClick={()=>{
     const fresh=readStudio(identity,id);setSession({job:id,raw:fresh.raw,plan:fresh.plan??newStudio()});setInside(false);setVisit(fresh.plan?.finished?studioArrival(fresh.plan):null);setItem(null);
    }}>{i<3?<House size={17}/>:<Flower2 size={17}/>}<strong>{STUDIO_JOBS[id].name[lang]}</strong><small>
      {read.plan?.finished?L('完成 · 再訪','Finished · revisit','かんせい・さいほうもん'):read.plan?L('設計中','Draft','せっけいちゅう'):i<3?L('住民の依頼','Resident request','じゅうみんの おねがい'):L('施設の依頼','Facility request','しせつの おねがい')}
    </small></button>;
   })}</div>:plan&&job&&<>
    <p>{plan.finished?L('「すてきな場所になったね。遊びにきてね！」','“What a lovely place! Come and visit.”','「すてきな ばしょに なったね。あそびに きてね！」'):
      L('依頼に必要な家具：','Requested furniture: ','おねがいの かぐ：')+job.items.map(id=>(Object.hasOwn(plan.pieces,id)?'✓ ':'□ ')+STUDIO_FURNITURE[id][lang]).join('　')}</p>
    <div className="island-studio-row"><button type="button" aria-pressed={!inside} onClick={()=>view(false)}>{L('外と庭','Outside & garden','そとと にわ')}</button>
      <button type="button" aria-pressed={inside} onClick={()=>view(true)}>{L('室内','Interior','しつない')}</button></div>
    <div className="island-studio-split">
     <div><IslandStudioView job={session.job} plan={plan} inside={inside} lowQuality={lowQuality} avatar={avatar} owner={owner} visit={visit}/>
      {visit&&<div className="island-studio-row" role="group" aria-label={L('見学中の移動','Walk the design','けんがくの いどう')} tabIndex={0} onKeyDown={keyWalk} data-studio-position={visit.tile}>
       {([[0,-1,'↑','北','North','きた'],[-1,0,'←','西','West','にし'],[0,1,'↓','南','South','みなみ'],[1,0,'→','東','East','ひがし']] as const).map(([dx,dz,arrow,...labels])=>
        <button type="button" aria-label={labels[lang]} key={arrow} onClick={()=>walk(dx,dz)}>{arrow}</button>)}
       <small>{L('戸口に向かうと出入りできます。矢印キー・WASD対応。','Walk toward the door to go in or out. Arrows and WASD work.','いりぐちに むかうと はいれるよ。')}</small></div>}
     </div>
     <div className="island-studio-options">{(inside?insideKeys:outsideKeys).map((key:StudioOption)=><label key={key}>{LABELS[key][lang]}
      <select aria-label={LABELS[key][lang]} disabled={plan.finished} value={plan.options[key]} onChange={e=>{if(edit({...plan,options:{...plan.options,[key]:Number(e.target.value)}})&&key==='ambient')stop();}}>
       {STUDIO_OPTIONS[key].map((x,i)=><option key={i} value={i}>{x[lang]}</option>)}</select></label>)}
      {!inside&&plan.options.ambient>0&&<button type="button" disabled={!canAudition} aria-pressed={canAudition&&listening} onClick={toggleAmbience}><Volume2 size={17}/>{listening?L('停止','Stop','とめる'):L('環境音を試聴','Preview ambience','かんきょうおんを きく')}</button>}
     </div>
    </div>
    {inside&&!plan.finished&&<div className="island-studio-split">
      <div className="island-studio-row">{(Object.keys(STUDIO_FURNITURE) as StudioItem[]).map(id=><button type="button" key={id} data-studio-item={id} aria-pressed={id===item} onClick={()=>setItem(id)}>{STUDIO_FURNITURE[id][lang]}</button>)}</div>
      <div className="island-studio-tiles" aria-label={L('家具配置','Furniture layout','かぐの はいち')}>{Array.from({length:25},(_,i)=>{
       const current=(Object.keys(plan.pieces) as StudioItem[]).find(id=>plan.pieces[id]===i);
       return <button type="button" key={i} data-studio-tile={i} disabled={i===STUDIO_DOOR} onClick={()=>{
        if(!item){if(current)setItem(current);return;}const next=studioPlace(plan,item,i);
        if(next!==plan)edit(next);else setNotice(L('入口・通り道・置いてある家具を避けてください。','Keep the entrance, walkways, and furniture clear.','いりぐちや かぐを さけてね。'));
       }}>{i===STUDIO_DOOR?'⇧':current?STUDIO_FURNITURE[current][lang]:'·'}</button>;
      })}</div>
      {item&&Object.hasOwn(plan.pieces,item)&&<button type="button" onClick={()=>edit(studioPlace(plan,item,null))}>{L('選んだ家具を片付ける','Remove selected furniture','えらんだ かぐを かたづける')}</button>}
    </div>}
    <div className="island-studio-row">{plan.finished?<>{!tour&&<button type="button" data-studio-remodel onClick={()=>edit({...plan,finished:false})}>{L('改築する','Remodel','かいちくする')}</button>}<button type="button" onClick={photo}><Camera size={17}/>{L('記念写真','Take a photo','きねんしゃしん')}</button></>:
     <button type="button" data-studio-finish disabled={!studioReady(session.job,plan)} onClick={()=>edit({...plan,finished:true})}>{L('依頼を完成させる','Finish request','おねがいを かんせい させる')}</button>}</div>
    <IslandStudioComparison key={session.job+':'+String(inside)} identity={identity} job={session.job} inside={inside} plan={plan} lang={lang} readonly={Boolean(tour)}/>
   </>}
  {notice&&<p role="status">{notice}</p>}
 </section>;
}
