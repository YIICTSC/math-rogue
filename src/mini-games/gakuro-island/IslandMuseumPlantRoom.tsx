import {useEffect,useRef,useState,type ReactNode} from 'react';
import type {IslandPoint,IslandState} from './engine';
import {CROP_CATALOG,type CropId} from './farmCatalog';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandFacilityInspection} from './IslandFacilityMenu';
import {IslandFossilPreview} from './IslandFossilPreview';
import {plantObservationCard} from './islandPlantObservation';
import {IslandObservationCard} from './IslandMuseumSpecimenCard';
import {IslandMuseumPlantPreview} from './IslandMuseumPlantPreview';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import IslandStick from './IslandStick';
import {PLANT_GALLERY_DESK,PLANT_GALLERY_ENTRY,PLANT_GALLERY_PEDESTALS,PLANT_GALLERY_SIZE,moveInPlantGallery,plantGalleryNearby,type PlantGalleryInteraction} from './museumPlantGalleryLayout';
import './islandMuseumDinosaur.css';

const keys:Record<string,readonly [number,number]>={KeyW:[0,-1],ArrowUp:[0,-1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyS:[0,1],ArrowDown:[0,1],KeyD:[1,0],ArrowRight:[1,0]};
export function IslandMuseumPlantRoom({state,lang,study,lowQuality,notice,onDonate,onBack,action}:{
 state:IslandState;lang:0|1|2;study:boolean;lowQuality:boolean;notice:string;onDonate:(id:CropId)=>void;onBack:()=>void;action:ReactNode;
}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [point,setPoint]=useState<IslandPoint>(PLANT_GALLERY_ENTRY),position=useRef<IslandPoint>(PLANT_GALLERY_ENTRY);
 const [panel,setPanel]=useState<Exclude<PlantGalleryInteraction,{kind:'exit'}>>();
 const held=useRef(new Set<string>()),stick=useRef({x:0,z:0}),actionButton=useRef<HTMLButtonElement>(null);
 const exit=useIslandIndoorDoor(PLANT_GALLERY_ENTRY,onBack);
 const paused=study||Boolean(panel);
 const donation=state.plantDonations;
 const scope=plantGalleryNearby(point,donation);
 const actionRef=useRef<()=>void>(()=>{});
 const activate=()=>{
  if(paused||!scope)return;
  if(scope.kind==='exit'){onBack();return;}
  setPanel(scope);
 };
 actionRef.current=activate;
 const close=()=>{setPanel(undefined);requestAnimationFrame(()=>actionButton.current?.focus({preventScroll:true}));};

 useEffect(()=>{
  const stop=()=>{held.current.clear();stick.current={x:0,z:0};};
  stop();
  if(paused)return;
  const down=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||
     event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable=true]'))return;
   if(event.code==='KeyE'&&!event.repeat){event.preventDefault();actionRef.current();return;}
   if(Object.hasOwn(keys,event.code)){event.preventDefault();held.current.add(event.code);}
  };
  const up=(event:KeyboardEvent)=>held.current.delete(event.code);
  let frame=0,time=performance.now();
  const tick=(now:number)=>{
   let x=0,z=0;
   for(const key of held.current){x+=keys[key][0];z+=keys[key][1];}
   const dx=Math.sign(x)+stick.current.x,dz=Math.sign(z)+stick.current.z,dt=Math.min(.05,Math.max(0,(now-time)/1000));
   time=now;
   const from=position.current,to=moveInPlantGallery(from,dx,dz,dt);
   if(exit(from,to.x-from.x,to.z-from.z))return;
   if(to!==from){position.current=to;setPoint(to);}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[paused,exit]);

 const {width,height}=PLANT_GALLERY_SIZE;
 const active=scope?.kind==='specimen'?PLANT_GALLERY_PEDESTALS.findIndex(s=>s.id===scope.id):-1;
 const progress=PLANT_GALLERY_PEDESTALS.reduce((sum,spot,i)=>donation?.[spot.id]===true?sum|(1<<i):sum,0);
 const backLabel=L('博物館に戻る','Back to the museum','はくぶつかんに もどる');
 const floor=<svg viewBox={`-.5 -.5 ${width} ${height}`} role="img" aria-label={L('植物展示室の平面図','Plant gallery floor plan','しょくぶつ てんじしつの ちず')}>
  <rect x="-.5" y="-.5" width={width} height={height} rx=".22" fill="#f4e4c7"/>
  <rect x="3.3" y=".6" width="1.4" height="7.89" rx=".24" fill="#bad1b7"/>
  <rect x={PLANT_GALLERY_ENTRY.x-.38} y={PLANT_GALLERY_ENTRY.z-.35} width=".76" height=".68" rx=".13" fill="#4b7e63"/>
  <rect x={PLANT_GALLERY_DESK.x-.45} y={PLANT_GALLERY_DESK.z-.4} width=".9" height=".8" rx=".14" fill="#965e41"/>
  {PLANT_GALLERY_PEDESTALS.map(({id,x,z},i)=><g key={id} aria-hidden="true"><rect x={x-.43} y={z-.41}
    width=".86" height=".82" rx=".13" fill={i===active?'#eed47c':progress&(1<<i)?'#84ab94':'#a8947a'}/>
    <text x={x} y={z+.13} fontSize=".36" textAnchor="middle" fill="#20392d">{i+1}</text></g>)}
  <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x} z={point.z} scale={.046}/>
 </svg>;
 return <section className="island-dino-wing" data-plant-room data-plant-room-pos={point.x.toFixed(3)+','+point.z.toFixed(3)} data-plant-nearby={scope?.kind==='specimen'?scope.id:scope?.kind}>
  <div className="island-dino-stage" inert={panel?true:undefined}>
   <b>{L('植物展示室','Plant gallery','しょくぶつ てんじしつ')}</b>
   <IslandRetailRoom3d kind="plantGallery" owner={state} avatar={state.avatar} point={point} active={active} progress={progress}
    wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} lowQuality={lowQuality}
    label={L('寄贈された植物の標本展示室','Gallery of donated plant specimens','きぞうした しょくぶつの てんじしつ')} fallback={floor}/>
   <IslandStick label={L('室内の移動','Walk indoors','へやの いどう')} disabled={paused} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content" inert={panel?true:undefined}>
   <p>{L('種を寄贈すると標本が並びます。展示台に近づいて、葉や実、根の形を見比べよう。','Donate a seed to put its specimen on display. Walk up to compare leaves, fruit, and roots.','たねを きぞうすると ひょうほんが ならぶよ。はや み、ねの かたちを みくらべよう。')}</p>
   <button type="button" ref={actionButton} disabled={!scope||paused} data-plant-room-action onClick={activate}>
    {scope?.kind==='desk'?L('寄贈カウンターを開く','Open the donation desk','きぞう カウンターを ひらく'):scope?.kind==='specimen'?L('標本を観察する','Inspect specimen','ひょうほんを かんさつする'):scope?.kind==='exit'?backLabel:L('近くまで歩く','Walk closer','ちかくまで あるく')}
   </button>
   {!panel&&action}
   {scope?.kind!=='exit'&&<button type="button" onClick={onBack} data-plant-room-back>{backLabel}</button>}
  </div>
  {panel?.kind==='desk'&&<IslandMuseumPlantPreview state={state} lang={lang} study={study} notice={notice} onDonate={onDonate} onBack={close} action={action}/>}
  {panel?.kind==='specimen'&&<IslandFacilityInspection lang={lang} title={CROP_CATALOG[panel.id].names[lang]}
    back={L('展示室に戻る','Back to the gallery','てんじしつに もどる')} onClose={close} action={action}>
   <section data-plant-room-record={panel.id}>
     <IslandFossilPreview model={panel.id} plant={panel.id} lowQuality={lowQuality} observe={lang} label={CROP_CATALOG[panel.id].names[lang]}/>
     <IslandObservationCard key={panel.id} id={panel.id} lang={lang} observation={plantObservationCard(panel.id)}/>
    </section>
  </IslandFacilityInspection>}
 </section>;
}
