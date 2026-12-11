import {IslandDinosaurRoom3d} from './IslandDinosaurRoom3d';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,BookOpen,Check,RotateCcw,RotateCw,Telescope,ZoomIn,ZoomOut} from 'lucide-react';
import * as T from 'three';
import type {IslandPoint,IslandState} from './engine';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import {DINO_ENTRY,DINO_PODIUMS,DINO_TABLE,dinoWalkable,nearDino,type DinoAction,type DinoCode} from './museumDinosaurActions';
import {DINOSAURS,DINO_IDS,type DinosaurId} from './museumDinosaurData';
import {createDinoModel} from './museumDinosaur3d';
import './islandMuseumDinosaur.css';

type Lang=0|1|2;
const keys:Record<string,readonly [number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const notice:Record<DinoCode,readonly[string,string,string]>={
 restored:['復元模型が展示台に並びました。','The reconstructed model is on its display stand.','ふくげん もけいが てんじだいに ならんだよ。'],
 observed:['観察カードを保存しました。','Observation card saved.','かんさつカードを ほぞんしたよ。'],
 already:['すでに記録されています。','Already recorded.','もう きろくしてあるよ。'],
 mismatch:['手がかりと、その恐竜の特徴をもう一度見比べてみよう。','Compare the clues and the dinosaur’s features again.','てがかりと きょうりゅうの とくちょうを、もういちど くらべよう。'],
 empty:['先に復元を済ませてください。','Restore the model at the workbench first.','さきに こうさくだいで ふくげんしよう。'],
 far:['展示台または復元机のそばまで歩こう。','Walk up to the display or restoration bench.','てんじだいか ふくげんづくえの そばへ あるこう。'],
 unavailable:['今は操作できません。','Not available now.','いまは できないよ。'],
 stale:['別の変更がありました。島を開き直してください。','The save changed. Reopen the island.','きろくが かわったので、しまを ひらきなおしてね。'],
 'save-failed':['保存できなかったため、記録は変わっていません。','Could not save. Your records are unchanged.','ほぞん できなかったので、きろくは そのままだよ。'],
};
function Profile({id,x,y,width,height}:{id:DinosaurId;x?:number;y?:number;width?:number;height?:number}){
 // Original high-contrast silhouette for wayfinding and the no-WebGL fallback.
 return <svg viewBox="0 0 100 50" x={x} y={y} width={width} height={height} aria-hidden="true">
  <path fill="#e8d8ae" d={id==='trike'?
   'M4 35l23-11 35 2 2-13 9-3 6 12 10-9-5 13 10-5-4 10-8 4-7-2-2 10h-8l2-9-16 1-7 9h-8l4-10-12 4z':id==='stego'?
   'M4 36l14-11-10-5 13 3 5-9 7 5 4-12 9 8 7-12 8 11 8-3 4 10 10 7 11 4-7 6-12-2-4 9h-7l3-13-17 1-7 12h-8l4-13-14 4z':id==='rex'?
   'M3 36l29-13 17 2 11-9 7-9 23-1 7 8-6 6-14-1 17 5-10 5-13-4-9 8 9 3-4 3-10-3-4 10H39l4-6 6-6-18-4z':
   'M3 37l22-11 33-2 6-12 8-8 12-2 7 4-3 6-11 1-4 8-2 12 2 11h-9l-3-12-14 2-3 10h-8l3-12-13 3z'}/>
 </svg>;
}
function BoneModel({id,lang}:{id:DinosaurId;lang:Lang}){
 const canvas=useRef<HTMLDivElement>(null),model=useRef<{turn:(a:number,z:number)=>void}|undefined>(undefined);
 const [yaw,setYaw]=useState(23),[zoom,setZoom]=useState(1),[fallback,setFallback]=useState(false);
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 useEffect(()=>{
  const dom=canvas.current;
  if(!dom)return;
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({alpha:false,antialias:true});}catch{setFallback(true);return;}
  setFallback(false);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2.7,2.7,1.75,-1.75,.01,60),body=createDinoModel(id);
  const center=id==='apato'?1.33:id==='rex'?1.09:.86;
  camera.position.set(0,center+1.25,7.8);camera.lookAt(0,center,0);
  scene.background=new T.Color('#192c38');
  scene.add(new T.HemisphereLight('#ffebcb','#5d8aa0',2.4),body.root);
  const light=new T.DirectionalLight('#fff2bc',2.2);light.position.set(3,6,4);scene.add(light);
  renderer.setPixelRatio(Math.min(1.65,window.devicePixelRatio||1));
  renderer.domElement.setAttribute('aria-label',DINOSAURS[id].name[lang]);renderer.domElement.setAttribute('role','img');
  dom.append(renderer.domElement);
  const draw=()=>renderer.render(scene,camera);
  const resize=()=>{
   const w=Math.max(1,dom.clientWidth),h=Math.max(1,dom.clientHeight),ratio=w/h;
   renderer.setSize(w,h,false);
   const v=Math.max(id==='apato'?1.52:1.25,2.35/ratio);
   camera.left=-v*ratio;camera.right=v*ratio;camera.top=v;camera.bottom=-v;
   camera.updateProjectionMatrix();draw();
  };
  model.current={turn(a,z){body.root.rotation.y=a*Math.PI/180;camera.zoom=z;camera.updateProjectionMatrix();draw();}};
  const lost=(event:Event)=>{event.preventDefault();setFallback(true);};
  const restored=()=>{setFallback(false);resize();};
  renderer.domElement.addEventListener('webglcontextlost',lost);
  renderer.domElement.addEventListener('webglcontextrestored',restored);
  const ro=new ResizeObserver(resize);ro.observe(dom);resize();
  model.current.turn(23,1);
  return ()=>{model.current=undefined;ro.disconnect();renderer.domElement.removeEventListener('webglcontextlost',lost);
    renderer.domElement.removeEventListener('webglcontextrestored',restored);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();body.dispose();};
 },[id,lang]);
 useEffect(()=>{model.current?.turn(yaw,zoom);},[yaw,zoom]);
 return <>
  <div className="island-dino-model" data-dino-model={id} data-dino-renderer={fallback?'profile':'webgl'} data-dino-yaw={yaw}>
   <div ref={canvas} aria-hidden={fallback} hidden={fallback}/>{fallback&&<Profile id={id}/>}
  </div>
  {!fallback&&<div className="island-dino-model-tools">
   <button type="button" data-dino-left onClick={()=>setYaw(v=>(v+335)%360)} aria-label={L('左に回す','Rotate left','ひだりに まわす')}><RotateCcw size={17}/></button>
   <button type="button" data-dino-right onClick={()=>setYaw(v=>(v+25)%360)} aria-label={L('右に回す','Rotate right','みぎに まわす')}><RotateCw size={17}/></button>
   <button type="button" onClick={()=>setZoom(v=>Math.max(.75,v-.15))} aria-label={L('小さく表示','Zoom out','ちいさく みる')}><ZoomOut size={17}/></button>
   <button type="button" onClick={()=>setZoom(v=>Math.min(1.45,v+.15))} aria-label={L('大きく表示','Zoom in','おおきく みる')}><ZoomIn size={17}/></button>
  </div>}
 </>;
}
export function IslandMuseumDinosaur({state,lang,paused,lowQuality,onAction,onBack}:{state:IslandState;lang:Lang;paused:boolean;lowQuality?:boolean;onAction:(p:IslandPoint,a:DinoAction)=>DinoCode;onBack:()=>void}){

 const exitThroughDoor=useIslandIndoorDoor(DINO_ENTRY,onBack); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [p,setP]=useState<IslandPoint>(DINO_ENTRY),point=useRef<IslandPoint>(DINO_ENTRY),stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>());
 const [matching,setMatching]=useState<DinosaurId>(),[inspect,setInspect]=useState<DinosaurId>(),[message,setMessage]=useState<DinoCode>();
 const restored=state.dinoLedger?.restored??[],observed=state.dinoLedger?.observed??[];
 const cell=movementCell(p),table=nearDino(p,DINO_TABLE),nearby=DINO_PODIUMS.find(n=>nearDino(p,n)),frozen=paused||!!matching||!!inspect;
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 useEffect(()=>{
  if(frozen){stop();return;}
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.altKey||e.ctrlKey||e.metaKey)return;e.preventDefault();pressed.current.add(e.code);};
  const up=(e:KeyboardEvent)=>{pressed.current.delete(e.code);};
  const tick=(time:number)=>{
   const dt=Math.min(.05,Math.max(0,(time-last)/1000));last=time;let x=0,z=0;
   for(const key of pressed.current){x+=keys[key][0];z+=keys[key][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(point.current,v.x*3.5*dt,v.z*3.5*dt))return;const n=sweepFreeMovement(point.current,v.x*3.5*dt,v.z*3.5*dt,dinoWalkable);if(n.x!==point.current.x||n.z!==point.current.z){point.current=n;setP(n);}}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[frozen]);
 const act=(a:DinoAction)=>{const code=onAction(point.current,a);setMessage(code);return code;};
 return <section className="island-dino-wing" data-island-dino-wing data-dino-tile={cell.x+','+cell.z} data-dino-pose={p.x.toFixed(3)+','+p.z.toFixed(3)}>
  <div className="island-dino-stage">
   <b role="heading" aria-level={3} tabIndex={-1} data-museum-wing-heading>{L('化石復元ラボ','Fossil restoration lab','かせき ふくげんラボ')}</b>
   <IslandDinosaurRoom3d point={p} state={state} active={nearby?.id} restored={restored} observed={observed} lowQuality={lowQuality}
    label={L('発掘資料の復元机と4つの展示台','Restoration bench and four display stands','ふくげんづくえと 4つの てんじだい')}
    fallback={<svg viewBox="0 0 360 240" role="img" aria-label={L('発掘資料の復元机と4つの展示台','Restoration bench and four display stands','ふくげんづくえと 4つの てんじだい')}>
    <rect width="360" height="240" rx="14" fill="#516e70"/>
    {Array.from({length:54},(_,i)=><rect key={i} x={i%9*40+1} y={Math.floor(i/9)*40+1} width="38" height="38" rx="4" fill={(i+Math.floor(i/9))%2?'#a9ac94':'#b7b19a'}/>)}
    <rect x="12" y="15" width="336" height="26" rx="4" fill="#2a5255"/>
    <path d="M138 150h84v73h-84z" fill="#8b715b"/><path d="M143 158h74v56h-74z" fill="#c4a57a"/>
    {DINO_PODIUMS.map((tile,i)=><g key={tile.id} transform={`translate(${tile.x*40+20} ${tile.z*40+20})`}>
     <rect x="-27" y="-16" width="54" height="34" rx="6" fill={restored.includes(tile.id)?'#274854':'#55615a'}/>
     {restored.includes(tile.id)?<Profile x={-25} y={-15} width={50} height={27} id={tile.id}/>:<text fill="#e7e8d1" textAnchor="middle" y="5" fontSize="13">{i+1}</text>}
     {observed.includes(tile.id)&&<circle cx="20" cy="12" r="3" fill="#a2e88f"/>}
    </g>)}
    <g transform="translate(180 140)"><rect x="-27" y="-11" width="54" height="22" rx="4" fill="#384c51"/><rect x="-20" y="-11" width="40" height="11" rx="2" fill="#cb9a67"/><path d="M-9-6h7m6 0h8" stroke="#fbf1d7" strokeWidth="3" strokeLinecap="round"/></g>
    <IslandIndoorMarker avatar={state.avatar} lang={lang} x={p.x*40+20} z={p.z*40+20}/>
   </svg>}/>
   <IslandStick disabled={frozen} label={L('復元ラボを歩く','Walk in the fossil lab','ふくげんラボを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <p className="island-dino-count"><b>{L('復元','Reconstructed','ふくげん')} {restored.length}/4</b><b>{L('観察カード','Observation cards','かんさつカード')} {observed.length}/4</b></p>
   <p>{L('貸出資料の特徴を見て、どの恐竜か考えよう。復元模型は大きさや骨を簡略化しています。','Identify each loan specimen from its features. The models simplify bones and are not to scale.','かしてもらった かせきの とくちょうから、きょうりゅうを さがそう。もけいは ほねや おおきさを かんたんに したものだよ。')}</p>
   {!table&&!nearby&&!matching&&!inspect&&<p>{L('まずは復元机のそばへ。','Walk to the restoration bench to start.','さいしょに ふくげんづくえの そばへ。')}</p>}
   {table&&!matching&&!inspect&&<div className="island-dino-crates">{DINO_IDS.map((id,i)=><button type="button" key={id} data-dino-restore={id} disabled={restored.includes(id)} onClick={()=>{stop();setMessage(undefined);setMatching(id);}}>
    {restored.includes(id)?<><Check size={16}/>{DINOSAURS[id].name[lang]}</>:L(`標本箱 ${i+1}`,`Specimen case ${i+1}`,`ひょうほんばこ ${i+1}`)}
   </button>)}</div>}
   {matching&&<article className="island-dino-card"><h3>{L('特徴に合う恐竜は？','Which dinosaur matches?','どの きょうりゅうかな？')}</h3>
    <p>{DINOSAURS[matching].clue[lang]}</p>
    <div className="island-dino-match">{DINO_IDS.map(id=><button type="button" key={id} data-dino-match={id} onClick={()=>{const r=act({kind:'restore',id:matching,answer:id});if(r==='restored')setMatching(undefined);}}><Profile id={id}/>{DINOSAURS[id].name[lang]}</button>)}</div>
    <button type="button" data-dino-cancel onClick={()=>{setMatching(undefined);setMessage(undefined);}}>{L('標本箱を閉じる','Close the case','はこを とじる')}</button>
   </article>}
   {nearby&&!matching&&!inspect&&(restored.includes(nearby.id)?<button type="button" data-dino-inspect={nearby.id} onClick={()=>{stop();setMessage(undefined);setInspect(nearby.id);}}><Telescope size={17}/>{DINOSAURS[nearby.id].name[lang]}</button>:<p>{L('まだ展示はありません。復元机へ。','This stand is empty. Visit the restoration bench.','まだ てんじが ないよ。ふくげんづくえへ。')}</p>)}
   {inspect&&<article className="island-dino-card">
    <h3>{DINOSAURS[inspect].name[lang]}</h3><BoneModel id={inspect} lang={lang}/>
    <p>{DINOSAURS[inspect].note[lang]}</p>
    <button className="island-primary" type="button" data-dino-record disabled={observed.includes(inspect)} onClick={()=>act({kind:'observe',id:inspect})}><BookOpen size={16}/>{observed.includes(inspect)?L('記録済み','Recorded','きろくずみ'):L('観察カードに記録','Save observation','かんさつを きろく')}</button>
    <button type="button" data-dino-close-model onClick={()=>{setInspect(undefined);setMessage(undefined);}}>{L('展示台へ戻る','Back to the display','てんじだいに もどる')}</button>
   </article>}
   {message&&<p role="status" data-dino-result={message}>{notice[message][lang]}</p>}
   <button type="button" data-dino-back onClick={onBack}><ArrowLeft size={17}/>{L('博物館へ戻る','Back to the museum','はくぶつかんへ もどる')}</button>
  </div>
 </section>;
}
