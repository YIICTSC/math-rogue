import {useEffect,useMemo,useRef,useState} from 'react';
import {BookOpen,Landmark,Search} from 'lucide-react';
import {FOSSIL_CATALOG,type FossilId} from './fossilCatalog';
import {museumExhibits} from './museum';
import {MUSEUM_ENTRY,MUSEUM_SLOTS,museumDistance,museumStep} from './museumLayout';
import {IslandFossilPreview} from './IslandFossilPreview';
import {createIslandMuseum3d} from './islandMuseum3d';
import {stickMoveVector,limitMoveVector} from './freeMovement';
import {useGameplayGamepad,PAD} from '../../hooks/useGameplayGamepad';
import type {IslandPoint,IslandState} from './engine';
import IslandStick from './IslandStick';
import './islandMuseum.css';

const keys:Record<string,readonly [number,number]>={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
type MuseumMode='walk'|'counter'|'inspect';
const notes:Record<FossilId,readonly [string,string,string]>={
 'fossil-ammonite':['渦巻きの形と、殻の表面に走る筋を観察しよう。','Look for the spiral shape and ridges on the shell.','うずまきの かたちと、からに ある すじを みてみよう。'],
 'fossil-trilobite':['体を横切る節と、左右の形を見比べよう。','Compare the segments and the two sides.','からだの ふしと、ひだり・みぎの かたちを くらべよう。'],
 'fossil-shark-tooth':['とがった先と、根元に近い部分の形が違うよ。','Compare the pointed tip with the shape at the base.','とがった さきと、ねもとの かたちを くらべよう。'],
 'fossil-fern-imprint':['葉の真ん中の軸と、そこから広がる小さな葉の形を探そう。','Find the central stem and the small leaves spreading from it.','はの まんなかの じくと、ひろがる ちいさな はを さがそう。'],
 'fossil-vertebra':['中央の穴と、その周りに出ている突起が目印です。','Look for the central opening and the projections around it.','まんなかの あなと、まわりに でっぱる かたちを みつけよう。']
};

export function IslandMuseum({state,lang,study,notice,onDonate,onStudy}:{state:IslandState;lang:0|1|2;study:boolean;notice:string;onDonate:(id:FossilId)=>void;onStudy:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [mode,setMode]=useState<MuseumMode>('walk'),[selected,setSelected]=useState<FossilId|null>(null);
 const [position,setPosition]=useState<IslandPoint>(MUSEUM_ENTRY),current=useRef<IslandPoint>(MUSEUM_ENTRY);
 const [renderFallback,setRenderFallback]=useState(false);
 const live=setPosition,stick=useRef({x:0,z:0}),pad=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const canvas=useRef<HTMLDivElement>(null);
 const refMode=useRef(mode);refMode.current=mode;
 const exhibits=useMemo(()=>museumExhibits(state),[state.fossilDonations]);
 const donated=useMemo(()=>new Set(exhibits.filter(e=>e.donated).map(e=>e.id)),[exhibits]);
 const nearby=MUSEUM_SLOTS.filter(s=>donated.has(s.id)).sort((a,b)=>museumDistance(a,position)-museumDistance(b,position)).find(s=>museumDistance(s,position)<=1.27);
 const update=(p:IslandPoint)=>{if(p!==current.current){current.current=p;live(p);}};
 const move=(dx:number,dz:number)=>{update(museumStep(current.current,dx,dz));};
 const stop=()=>{held.current.clear();stick.current={x:0,z:0};pad.current={x:0,z:0};};
 const inspect=(id:FossilId)=>{if(!donated.has(id))return;stop();setSelected(id);setMode('inspect');};
 const openCounter=()=>{stop();setMode('counter');};
 const back=()=>{stop();setMode('walk');};
 useEffect(()=>{
  if(!canvas.current||renderFallback)return;
  try{return createIslandMuseum3d(canvas.current,donated,()=>current.current,()=>setRenderFallback(true));}
  catch{setRenderFallback(true);}
 },[donated,renderFallback]);
 useEffect(()=>{
  if(study||mode!=='walk'){stop();return;}
  let frame=0,lastT=performance.now();
  const step=(time:number)=>{
   const dt=Math.min(.037,Math.max(0,(time-lastT)/1000));lastT=time;
   let x=stick.current.x+pad.current.x,z=stick.current.z+pad.current.z;
   for(const code of held.current){const [dx,dz]=keys[code];x+=dx;z+=dz;}
   const direction=limitMoveVector(x,z);
   if(direction.x||direction.z)move(direction.x*dt*3.05,direction.z*dt*3.05);
   frame=requestAnimationFrame(step);
  };
  const press=(e:KeyboardEvent)=>{
   if(e.ctrlKey||e.altKey||e.metaKey||refMode.current!=='walk')return;
   if(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select'))return;
   if(e.code==='KeyE'&&!e.repeat){
    const spot=MUSEUM_SLOTS.filter(s=>donated.has(s.id)).sort((a,b)=>museumDistance(a,current.current)-museumDistance(b,current.current)).find(s=>museumDistance(s,current.current)<=1.27);
    if(spot){e.preventDefault();inspect(spot.id);}return;
   }
   const direction=keys[e.code];if(!direction)return;
   e.preventDefault();
   if(e.code.startsWith('Arrow')){if(!e.repeat)move(direction[0],direction[1]);}
   else held.current.add(e.code);
  };
  const release=(e:KeyboardEvent)=>{held.current.delete(e.code);};
  window.addEventListener('keydown',press);window.addEventListener('keyup',release);window.addEventListener('blur',stop);frame=requestAnimationFrame(step);
  return()=>{window.removeEventListener('keydown',press);window.removeEventListener('keyup',release);window.removeEventListener('blur',stop);cancelAnimationFrame(frame);stop();};
 },[mode,study]);
 useGameplayGamepad('gakuro-island-museum',p=>{
   if(mode!=='walk'||study||!p.active){pad.current={x:0,z:0};return;}
   pad.current=stickMoveVector(p.x,p.y,.23);
   if(p.pressed[PAD.A]&&nearby)inspect(nearby.id);
 });
 const label=(id:FossilId)=>FOSSIL_CATALOG[id].names[lang];
 const inBag=exhibits.filter(r=>!r.donated&&(state.inventory[r.id]??0)>0);
 return <div className="island-museum" data-island-museum data-museum-position={position.x.toFixed(3)+','+position.z.toFixed(3)} data-museum-mode={mode} data-gamepad-live={mode==='walk'&&!study?'gakuro-island-museum':undefined}>
  <div className="island-museum-toolbar"><strong><Landmark size={17}/>{L('化石展示室','Fossil gallery','かせき てんじしつ')}</strong>
   <span data-museum-count={donated.size}>{donated.size} / {MUSEUM_SLOTS.length}</span>
   <button onClick={onStudy}><BookOpen size={15}/>{L('問題','Study','もんだい')}</button>
   {mode==='walk'?<button onClick={openCounter}>{L('寄贈カウンター','Donation desk','きぞう カウンター')}</button>:<button onClick={back}>{L('展示室に戻る','Back to gallery','てんじしつに もどる')}</button>}
  </div>
  <div className="island-museum-room">
   <div ref={canvas} data-museum-renderer={renderFallback?'2d':'webgl'} className="island-museum-canvas" aria-hidden="true"/>
   {renderFallback&&<svg className="island-museum-map" viewBox="0 0 8 7" aria-label={L('展示室の地図','Gallery map','てんじしつの ちず')} role="img">
    <rect x=".08" y=".08" width="7.84" height="6.84" rx=".38" fill="#e7c699"/>
    <rect x="3.1" y="1.25" width="1.8" height="5.4" rx=".25" fill="#739c82"/>
    {MUSEUM_SLOTS.map(s=><g key={s.id}><rect x={s.x-.35} y={s.z-.32} width=".7" height=".64" rx=".09" fill={donated.has(s.id)?'#32695b':'#ad856b'}/>
    <text x={s.x} y={s.z+.57} fontSize=".20" textAnchor="middle" fill="#24221c">{donated.has(s.id)?label(s.id):'—'}</text></g>)}
    <circle cx={position.x} cy={position.z} r=".22" fill="#eb8461" stroke="#fff6de" strokeWidth=".07"/>
   </svg>}
   {mode==='walk'&&<div className="island-museum-floor" data-gamepad-zone="museum-field">
     <IslandStick disabled={study} label={L('展示室の移動','Gallery movement','てんじしつの いどう')} onVector={(x,z)=>{stick.current={x,z};}}/>
     <div className="island-museum-direction">
      {nearby?<button className="island-primary" onClick={()=>inspect(nearby.id)}><Search size={17}/>{L('展示を調べる','Inspect exhibit','てんじを しらべる')}</button>:
        <small>{L('展示台の近くまで歩こう','Walk beside a display','てんじだいの そばを あるこう')}</small>}
     </div>
   </div>}
   {mode!=='walk'&&<div className="island-museum-detail">
    {mode==='counter'?<>
     <h3>{L('化石を寄贈する','Donate a fossil','かせきを きぞうする')}</h3>
     <p>{L('図鑑に登録した化石を1個寄贈すると、展示室に並びます。寄贈済みの種類は再寄贈できません。','Donate one identified fossil to display it. Each kind can be donated once.','ずかんに のせた かせきを ひとつ わたすと、てんじできます。おなじ しゅるいは いちどだけ。')}</p>
     <p role="status">{notice}</p>
     <ul className="island-list">{inBag.map(r=><li key={r.id}><span>{label(r.id)} × {state.inventory[r.id]}</span><button data-museum-donate={r.id} onClick={()=>onDonate(r.id)}>{L('寄贈する','Donate','きぞうする')}</button></li>)}</ul>
     {!inBag.length&&<p>{L('今は寄贈できる化石がありません。','No fossils are available to donate.','いまは わたせる かせきが ありません。')}</p>}
    </>:selected&&<>
     <h3 data-museum-inspected={selected}>{label(selected)}</h3>
     <IslandFossilPreview model={selected} label={label(selected)}/>
     <p>{notes[selected][lang]}</p>
    </>}
   </div>}
  </div>
  <ul className="island-museum-exhibits" aria-label={L('展示一覧','Exhibit list','てんじの いちらん')}>
   {MUSEUM_SLOTS.map(s=><li key={s.id} data-museum-exhibit={s.id} data-placed={donated.has(s.id)} data-museum-slot={s.x+','+s.z}>{donated.has(s.id)?label(s.id):'—'}</li>)}
  </ul>
 </div>;
}
