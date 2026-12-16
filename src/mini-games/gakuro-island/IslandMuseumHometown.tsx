import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,BookOpen,Check,RotateCcw,RotateCw,Search} from 'lucide-react';
import type {IslandPoint,IslandState} from './engine';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {IslandHometownGallery3d} from './IslandHometownGallery3d';
import IslandStick from './IslandStick';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import {HOMETOWN,HOMETOWN_DOOR,HOMETOWN_ROOM,HOMETOWN_STANDS,hometownWalkable,nearHometown,type HometownId,type HometownAction,type HometownCode} from './museumHometownData';
import './islandMuseumDinosaur.css';
import './islandMuseumHometown.css';

type Lang=0|1|2;
const keys:Record<string,readonly[number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const color={watermelon:'#5c9c65',bank:'#a47953',suehiro:'#c07553'};
const messages:Record<HometownCode,readonly[string,string,string]>={
 donated:['富里スイカを展示しました。','The Tomisato watermelon is on display.','とみさとスイカを てんじしたよ。'],
 observed:['郷土展示の観察カードに記録しました。','Local-history observation saved.','きょうど てんじの かんさつを ほぞんしたよ。'],
 already:['すでに記録されています。','Already recorded.','もう きろくしてあるよ。'],
 'no-produce':['持ち物に富里のスイカがありません。','There is no Tomisato watermelon in your bag.','もちものに とみさとスイカが ないよ。'],
 locked:['富里スイカを寄贈すると展示できます。','Donate a Tomisato watermelon to open this display.','とみさとスイカを きぞうすると みられるよ。'],
 retry:['説明をもう一度読んで、答えを選んでみよう。','Read the note and try again.','せつめいを もういちど よんでみよう。'],
 far:['展示台の前まで歩いてください。','Walk up to the display.','てんじだいの まえまで あるこう。'],
 unavailable:['今は操作できません。','Not available now.','いまは できないよ。'],
 stale:['別の場所で記録が変わりました。島を開き直してください。','The save changed elsewhere. Reopen the island.','きろくが かわったので、しまを ひらきなおそう。'],
 'save-failed':['保存できず、展示や持ち物は変更していません。','Could not save. Displays and inventory are unchanged.','ほぞんできなかったので、てんじも もちものも そのまま。'],
};
function ExhibitArt({id}:{id:HometownId}){
 return <svg viewBox="0 0 220 108" aria-hidden="true">
  <path d="M18 75l91-52 94 48-84 34z" fill="#b0c683"/>
  {id==='watermelon'?<g>{[0,1,2].map(i=><g key={i} transform={`translate(${i*32} ${i*12})`}>
   <path d="M33 71l72-41 22 11-72 39z" fill="#92745a"/>{[0,1,2].map(j=><g key={j} transform={`translate(${j*20} ${-j*11})`}>
    <ellipse cx="46" cy="66" rx="12" ry="8" fill="#609351"/><path d="M40 61q-2 6 5 11m2-13q0 6 7 10" stroke="#316443" strokeWidth="2" fill="none"/>
   </g>)}</g>)}</g>:
  id==='bank'?<><path d="M35 68l89-44 36 12-89 50z" fill="#976b50"/><path d="M35 62l89-44 36 12-89 50z" fill="#86a765"/><path d="M45 53l85-44m-83 47v13m24-27v13m23-26v14m25-26v14" stroke="#ebd7b0" strokeWidth="4"/>
   <path d="M118 74l26-11 9-20 12 7-2 7-6 2-1 16-7 3-3 12-4 1 2-13-16 6-2 10-4 1 0-12-7-3z" fill="#8a5137"/></>:
  <><path d="M53 45l28-22 29 8 1 28-39 13-19-9z" fill="#ccb68c"/><path d="M49 45l29-28 34 13-38 22z" fill="#57736e"/>
   <circle cx="131" cy="66" r="13" fill="#455458"/><circle cx="171" cy="57" r="9" fill="#455458"/><path d="M122 56l17-12 31 2-2 11-32 12z" fill="#c26b48"/><circle cx="131" cy="66" r="5" fill="#d5a164"/><circle cx="171" cy="57" r="4" fill="#d5a164"/></>}
 </svg>;
}
function HometownModel({id,lang,low}:{id:HometownId;lang:Lang;low:boolean}){
 const host=useRef<HTMLDivElement>(null),turn=useRef<((yaw:number)=>void)|undefined>(undefined),[rendered,ready]=useState(false),[yaw,setYaw]=useState(24);
 const name=HOMETOWN[id].title[lang];
 useEffect(()=>{
  if(low)return;
  const el=host.current;if(!el)return;
  let live=true,dispose:(()=>void)|undefined;
  Promise.all([import('three'),import('./museumHometown3d')]).then(([T,m])=>{
   if(!live)return;
   let renderer:InstanceType<typeof T.WebGLRenderer>;
   try{renderer=new T.WebGLRenderer({antialias:true});}catch{return;}
   const diorama=m.makeHometownDiorama(id),world=new T.Scene(),cam=new T.OrthographicCamera(-3.2,3.2,2.1,-2.1,.01,30);
   cam.position.set(0,3.1,6);cam.lookAt(0,.45,0);world.background=new T.Color('#304b43');
   world.add(diorama.root,new T.HemisphereLight('#fbf3cf','#44685d',2.45));
   const light=new T.DirectionalLight('#fff0cb',2);light.position.set(3,5,2);world.add(light);
   renderer.setPixelRatio(Math.min(1.4,window.devicePixelRatio||1));el.append(renderer.domElement);
   const render=()=>renderer.render(world,cam);
   const sync=()=>{const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight),half=Math.max(1.6,2.4/(w/h));cam.top=half;cam.bottom=-half;cam.left=-half*w/h;cam.right=half*w/h;cam.updateProjectionMatrix();renderer.setSize(w,h,false);render();};
   const lost=(e:Event)=>{e.preventDefault();if(live)ready(false);};
   const restored=()=>{if(live){sync();ready(true);}};
   renderer.domElement.addEventListener('webglcontextlost',lost);renderer.domElement.addEventListener('webglcontextrestored',restored);
   const ro=new ResizeObserver(sync);ro.observe(el);
   turn.current=a=>{diorama.root.rotation.y=a*Math.PI/180;render();};
   dispose=()=>{ro.disconnect();turn.current=undefined;renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.domElement.removeEventListener('webglcontextrestored',restored);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();diorama.dispose();};
   diorama.root.rotation.y=24*Math.PI/180;sync();ready(true);
  }).catch(()=>{if(live)ready(false);});
  return ()=>{live=false;dispose?.();};
 },[id,low]);
 useEffect(()=>{turn.current?.(yaw);},[yaw]);
 const shown=rendered&&!low;
 return <><div className="island-hometown-model" role="img" aria-label={name} data-hometown-model={id} data-hometown-renderer={shown?'webgl':'illustration'} data-hometown-yaw={yaw}>
  <div className={shown?'':'island-hometown-hidden'} ref={host}/>{!shown&&<ExhibitArt id={id}/>}
 </div>{shown&&<div className="island-path-tools">
  <button type="button" data-hometown-turn-left aria-label={['左に回す','Rotate left','ひだりに まわす'][lang]} onClick={()=>setYaw(a=>(a+335)%360)}><RotateCcw size={16}/></button>
  <button type="button" data-hometown-turn-right aria-label={['右に回す','Rotate right','みぎに まわす'][lang]} onClick={()=>setYaw(a=>(a+25)%360)}><RotateCw size={16}/></button>
 </div>}</>;
}
export function IslandMuseumHometown({state,lang,low,paused,onAction,onBack}:{state:IslandState;lang:Lang;low:boolean;paused:boolean;onAction:(p:IslandPoint,a:HometownAction)=>HometownCode;onBack:()=>void}){

 const exitThroughDoor=useIslandIndoorDoor(HOMETOWN_DOOR,onBack); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [pose,setPose]=useState(HOMETOWN_DOOR),position=useRef(HOMETOWN_DOOR),stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>());
 const [view,setView]=useState<HometownId>(),[confirm,setConfirm]=useState(false),[notice,setNotice]=useState<HometownCode>();
 const [question,setQuestion]=useState(false);
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 const frozen=paused||!!view||confirm,cell=movementCell(pose),nearby=HOMETOWN_STANDS.find(p=>nearHometown(pose,p));
 const recorded=state.hometown?.observed??[];
 useEffect(()=>{
  if(frozen){stop();return;}
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLInputElement)return;e.preventDefault();pressed.current.add(e.code);};
  const up=(e:KeyboardEvent)=>pressed.current.delete(e.code);
  const tick=(time:number)=>{
   const dt=Math.min(.05,Math.max(0,(time-last)/1000));last=time;
   let x=0,z=0;for(const key of pressed.current){x+=keys[key][0];z+=keys[key][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(position.current,v.x*3.2*dt,v.z*3.2*dt))return;const newPos=sweepFreeMovement(position.current,v.x*3.2*dt,v.z*3.2*dt,hometownWalkable);
    if(newPos.x!==position.current.x||newPos.z!==position.current.z){position.current=newPos;setPose(newPos);}}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[frozen]);
 const action=(a:HometownAction)=>{const out=onAction(position.current,a);setNotice(out);return out;};
 const stand=(id:HometownId)=>{stop();setView(id);setNotice(undefined);setQuestion(false);};
 return <section className="island-dino-wing island-hometown-wing" data-island-hometown-wing data-hometown-cell={cell.x+','+cell.z} data-hometown-pose={pose.x.toFixed(3)+','+pose.z.toFixed(3)}>
  <div className="island-dino-stage">
   <b role="heading" aria-level={3} tabIndex={-1} data-museum-wing-heading>{L('富里と島のくらし','Tomisato and island life','とみさとと しまの くらし')}</b>
   <IslandHometownGallery3d point={pose} avatar={state.avatar} owner={state} active={nearby?.id} donated={!!state.hometown?.donated} recorded={recorded} low={low}
    label={L('三つの立体展示がある郷土展示室','Local-history room with three 3D displays','みっつの りったい てんじが ある へや')}
    fallback={<svg viewBox={`0 0 ${HOMETOWN_ROOM.width*50} ${HOMETOWN_ROOM.depth*45}`} aria-label={L('三つの区画と中央通路がある郷土展示室','Local-history gallery with three zones and a main aisle','3つの くかくと つうろが ある きょうどてんじしつ')} role="img">
    <rect width="100%" height="100%" rx="15" fill="#dfcda5"/>
    <path d="M15 158H535 M275 158V340" fill="none" stroke="#f5e7c4" strokeWidth="48"/>
    <path d="M15 185H535" stroke="#b19b75" strokeDasharray="12 10" strokeWidth="2"/>
    <rect x={HOMETOWN_DOOR.x*50} y={HOMETOWN_DOOR.z*45+4} width="50" height="37" rx="9" fill="#8ba98a"/>
    {HOMETOWN_STANDS.map(tile=><g key={tile.id} transform={`translate(${tile.x*50+25} ${tile.z*45+23})`}>
     <rect x="-67" y="-46" width="134" height="99" rx="11" fill={tile.floor}/>
     <rect x="-67" y="48" width="134" height="4" rx="2" fill={tile.accent}/>
     <circle cy="-34" r="9" fill={tile.accent}/>
     <text y="-31" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff8dc">{tile.number}</text>
     <rect x="-30" y="-21" width="60" height="44" rx="9" fill={tile.id==='watermelon'&&!state.hometown?.donated?'#827f69':color[tile.id]}/>
     {tile.id==='watermelon'&&!state.hometown?.donated?<text y="5" textAnchor="middle" fontSize="15" fill="#fff4cc">{tile.number}</text>:
     <svg x="-24" y="-17" width="48" height="35" viewBox="0 0 220 108"><ExhibitArt id={tile.id}/></svg>}
     {recorded.includes(tile.id)&&<circle cx="22" cy="15" r="4" fill="#d4ffaf"/>}
    </g>)}
    <IslandIndoorMarker avatar={state.avatar} lang={lang} x={pose.x*50+25} z={pose.z*45+23}/>
   </svg>}/>
   <IslandStick disabled={frozen} label={L('展示室を歩く','Walk in the gallery','てんじしつを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <ol className="island-hometown-zones" aria-label={L('展示の区画','Exhibit zones','てんじの くかく')}>
    {HOMETOWN_STANDS.map(zone=><li key={zone.id} data-hometown-zone={zone.id} data-active={nearby?.id===zone.id}><b>{zone.number}</b>{zone.label[lang]}</li>)}
   </ol>
   <p className="island-dino-count"><b>{L('観察カード','Observation cards','かんさつカード')} {recorded.length}/3</b></p>
   <p>{L('中央通路から色分けされた展示台へ歩いて、富里の畑や牧の工夫を見てみよう。模型は学ぶために簡略化しています。','Follow the main aisle to the colour-coded exhibits on local farms and pastures. These are simplified educational models.','まんなかの つうろから いろで わかれた てんじに いこう。もけいは べんきょうの ために かんたんに しているよ。')}</p>
   {nearby&&!view&&!confirm&&(nearby.id==='watermelon'&&!state.hometown?.donated?
     <button type="button" data-hometown-donate onClick={()=>{stop();setConfirm(true);setNotice(undefined);}}>{L('富里スイカの展示台','Tomisato watermelon stand','とみさとスイカの てんじだい')}</button>:
     <button type="button" data-hometown-inspect={nearby.id} onClick={()=>stand(nearby.id)}><Search size={17}/>{HOMETOWN[nearby.id].title[lang]}</button>)}
   {confirm&&<div className="island-dino-card">
    <p>{L('富里のスイカを1個寄贈すると展示が開きます。持ち物から1個なくなります。','Donate one Tomisato watermelon to open the display. One will leave your inventory.','とみさとスイカを ひとつ きぞうすると てんじ できるよ。もちものから ひとつ なくなるよ。')}</p>
    <button type="button" data-hometown-confirm onClick={()=>{if(action({kind:'donate',id:'watermelon'})==='donated')setConfirm(false);}}>{L('1個寄贈する','Donate one','ひとつ きぞうする')}</button>
    <button type="button" data-hometown-cancel onClick={()=>{setConfirm(false);setNotice(undefined);}}>{L('やめる','Cancel','やめる')}</button>
   </div>}
   {view&&<article className="island-dino-card">
    <h3>{HOMETOWN[view].title[lang]}</h3><HometownModel key={view} id={view} lang={lang} low={low}/>
    <p>{HOMETOWN[view].note[lang]}</p>
    <a href={HOMETOWN[view].url} target="_blank" rel="noreferrer">{L('出典：富里市','Source: City of Tomisato','しりょう：とみさとし')}</a>
    {recorded.includes(view)?<p><Check size={16}/>{L('記録済み','Recorded','きろくずみ')}</p>:question?<><b>{HOMETOWN[view].question[lang]}</b><div className="island-path-tools">
     {HOMETOWN[view].choices.map((word,i)=><button type="button" key={i} data-hometown-answer={i} onClick={()=>{if(action({kind:'observe',id:view,answer:i})==='observed')setQuestion(false);}}>{word[lang]}</button>)}
    </div></>:<button type="button" data-hometown-question onClick={()=>setQuestion(true)}><BookOpen size={16}/>{L('観察カードを書く','Write an observation','かんさつカードを かく')}</button>}
    <button type="button" data-hometown-close-model onClick={()=>{setView(undefined);setNotice(undefined);setQuestion(false);}}>{L('展示台へ戻る','Back to the displays','てんじだいに もどる')}</button>
   </article>}
   {notice&&<p role="status" data-hometown-result={notice}>{messages[notice][lang]}</p>}
   <button type="button" data-hometown-back onClick={onBack}><ArrowLeft size={17}/>{L('博物館へ戻る','Back to the museum','はくぶつかんへ もどる')}</button>
  </div>
 </section>;
}
