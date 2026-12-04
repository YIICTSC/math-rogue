import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {Armchair,ArrowDown,ArrowLeft,ArrowRight,ArrowUp,BookOpen,DoorOpen,Flower2,Footprints} from 'lucide-react';
import {openVillaGarden,sameVillaGardenPoint,useVillaGarden,VILLA_GARDEN_APPROACH,VILLA_GARDEN_BENCH,VILLA_GARDEN_GATE,VILLA_GARDEN_PLANTER,VILLA_GARDEN_SIZE,
 type GardenDirection,type VillaGardenAction} from './islandVillaGardenState';
import './islandVillaGarden.css';

const keys:Record<string,GardenDirection>={ArrowUp:'up',w:'up',ArrowRight:'right',d:'right',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left'};
const arrows={up:ArrowUp,right:ArrowRight,down:ArrowDown,left:ArrowLeft};
export function IslandVillaGarden({lang,lowQuality,onBack}:{lang:0|1|2;lowQuality:boolean;onBack:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [session,setSession]=useState(openVillaGarden);
 const [webgl,setWebgl]=useState(false);
 const rendererHost=useRef<HTMLDivElement>(null),live=useRef(session);
 const view=useRef<ReturnType<typeof import('./islandVillaGarden3d')['createVillaGarden3d']>|null>(null);
 live.current=session;
 useEffect(()=>{
  if(lowQuality||!rendererHost.current)return;
  const host=rendererHost.current;let inactive=false;
  const stop=()=>{inactive=true;window.clearTimeout(timeout);view.current?.dispose();view.current=null;};
  const fallback=()=>{if(!inactive){stop();setWebgl(false);}};
  const timeout=window.setTimeout(fallback,6000);
  void import('./islandVillaGarden3d').then(module=>{
   if(inactive)return;
   view.current=module.createVillaGarden3d(host,()=>live.current,()=>{
    if(!inactive){window.clearTimeout(timeout);setWebgl(true);}
   },fallback);
  }).catch(fallback);
  return()=>{stop();setWebgl(false);};
 },[lowQuality]);
 useEffect(()=>{view.current?.render();},[session]);
 const heading=useRef<HTMLHeadingElement>(null),sitButton=useRef<HTMLButtonElement>(null),readButton=useRef<HTMLButtonElement>(null);
 const standButton=useRef<HTMLButtonElement>(null),previous=useRef(session.mode);
 useEffect(()=>{heading.current?.focus();},[]);
 useEffect(()=>{
  if(previous.current===session.mode)return;
  previous.current=session.mode;
  (session.mode==='reading'?standButton:session.mode==='seated'?readButton:sitButton).current?.focus();
 },[session.mode]);
 const act=(action:VillaGardenAction)=>setSession(current=>useVillaGarden(current,action));
 const close=()=>{onBack();};
 const onKeyDown=(e:KeyboardEvent<HTMLElement>)=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
  const key=e.key.length===1?e.key.toLowerCase():e.key;
  if(Object.hasOwn(keys,key)){e.preventDefault();e.stopPropagation();act({kind:'move',direction:keys[key]});}
  if(key==='e'&&!e.repeat){
   e.preventDefault();e.stopPropagation();
   act({kind:session.mode==='walking'?'sit':session.mode==='seated'?'read':'stand'});
  }
 };
 const near=sameVillaGardenPoint(session.position,VILLA_GARDEN_APPROACH);
 const directions={up:L('上','Up','うえ'),right:L('右','Right','みぎ'),down:L('下','Down','した'),left:L('左','Left','ひだり')};
 return <section className="island-villa-garden" data-villa-garden={session.mode} onKeyDown={onKeyDown}
  data-villa-garden-position={session.position.x+','+session.position.z} data-villa-garden-renderer={webgl&&!lowQuality?'webgl':'grid'}>
  <header><h3 tabIndex={-1} ref={heading}>{L('こむぎの読書の庭','Komugi’s reading garden','こむぎの ほんを よむ にわ')}</h3>
   <p>{L('小道を歩いて、ベンチの手前でひと休み。','Follow the path to the front of the bench and take a break.','こみちを あるいて、ベンチの てまえで ひとやすみ。')}</p></header>
  <div className="island-villa-garden-layout">
   <div className="island-villa-garden-stage">
   <div className="island-villa-garden-map" aria-hidden="true">
    {Array.from({length:VILLA_GARDEN_SIZE**2},(_,i)=>{
     const p={x:i%VILLA_GARDEN_SIZE,z:Math.floor(i/VILLA_GARDEN_SIZE)};
     const bench=sameVillaGardenPoint(p,VILLA_GARDEN_BENCH),planter=sameVillaGardenPoint(p,VILLA_GARDEN_PLANTER);
     const gate=sameVillaGardenPoint(p,VILLA_GARDEN_GATE),approach=sameVillaGardenPoint(p,VILLA_GARDEN_APPROACH);
     const player=sameVillaGardenPoint(p,session.position),path=gate||approach||i===16||i===17;
     return <span key={i} data-villa-garden-tile={p.x+','+p.z} data-feature={bench?'bench':planter?'planter':gate?'gate':approach?'approach':path?'path':undefined}>
      {bench?<Armchair/>:planter?<Flower2/>:gate?<DoorOpen/>:approach?<Footprints/>:null}
      {player&&<span className="island-villa-garden-player" data-seated={session.mode!=='walking'}/>}
     </span>;
    })}
   </div>
   {!lowQuality&&<div ref={rendererHost} className="island-villa-garden-webgl" aria-hidden="true"/>}
   </div>
   <div className="island-villa-garden-controls">
    <div className="island-villa-garden-pad" role="group" aria-label={L('庭を歩く','Walk in the garden','にわを あるく')}>
     {(Object.keys(arrows) as GardenDirection[]).map(direction=>{
      const Icon=arrows[direction];
      return <button key={direction} type="button" data-villa-garden-move={direction} aria-label={directions[direction]}
       aria-disabled={session.mode!=='walking'} onClick={()=>act({kind:'move',direction})}><Icon size={19} aria-hidden="true"/></button>;
     })}
    </div>
    <p className="island-villa-garden-coordinates">{L('位置','Position','ばしょ')} {session.position.x+1} / {session.position.z+1}</p>
   </div>
  </div>
  <div className="island-villa-actions">
   {session.mode==='walking'?<button type="button" data-villa-garden-sit ref={sitButton} disabled={!near} onClick={()=>act({kind:'sit'})}>
    <Armchair size={17} aria-hidden="true"/>{L('ベンチに座る','Sit on the bench','ベンチに すわる')}</button>:<>
    {session.mode==='seated'&&<button type="button" data-villa-garden-read ref={readButton} onClick={()=>act({kind:'read'})}>
     <BookOpen size={17} aria-hidden="true"/>{L('本を読む','Read a book','ほんを よむ')}</button>}
    <button type="button" data-villa-garden-stand ref={standButton} onClick={()=>act({kind:'stand'})}>
     {L('立ち上がる','Stand up','たちあがる')}</button>
   </>}
   <button type="button" data-villa-garden-back onClick={close}><DoorOpen size={17} aria-hidden="true"/>{L('別荘に戻る','Return to the villa','べっそうに もどる')}</button>
  </div>
  <p role="status" data-villa-garden-reading={session.mode==='reading'?true:undefined}>{session.mode==='reading'?
   L('『潮風のしおり』を開いた。花の向こうから、波の音が聞こえる。','You open “A Bookmark in the Sea Breeze.” Beyond the flowers, you can hear the waves.','「しおかぜの しおり」を ひらいた。はなの むこうから、なみの おとが きこえる。'):
   session.mode==='seated'?L('ベンチに腰かけました。','You’re sitting on the bench.','ベンチに すわったよ。'):
   near?L('ベンチの手前に着きました。','You’re at the front of the bench.','ベンチの てまえに ついたよ。'):''}</p>
 </section>;
}
