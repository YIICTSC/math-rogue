import {IslandAquariumLab} from './IslandAquariumLab';
import {useEffect,useMemo,useRef,useState} from 'react';
import {BookOpen,Bug,Compass,Fish,Landmark,Search,Waves} from 'lucide-react';
import type {FossilId} from './fossilCatalog';
import {museumExhibits,museumHabitatExhibits} from './museum';
import {MUSEUM_ENTRY,museumDistance,museumStep} from './museumLayout';
import {EXHIBIT_INFO,MUSEUM_ROOMS,MUSEUM_ROOM_NAMES,MUSEUM_ROOM_STATIONS,type ExhibitId,type HallStation,type MuseumRoom} from './museumHabitatLayouts';
import {IslandFossilPreview} from './IslandFossilPreview';
import {createIslandMuseum3d} from './islandMuseum3d';
import {stickMoveVector,limitMoveVector} from './freeMovement';
import {useGameplayGamepad,PAD} from '../../hooks/useGameplayGamepad';
import type {IslandPoint,IslandState} from './engine';
import IslandStick from './IslandStick';
import './islandMuseum.css';
import {IslandMuseumObservation} from './IslandMuseumObservation';
import {IslandMuseumSeaComparison} from './IslandMuseumSeaComparison';
import type {SeaStarObservation} from './museumObservationCard';

const keys:Record<string,readonly [number,number]>={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
type MuseumMode='walk'|'counter'|'inspect'|'guide'|'fish-lab';
const notes:Record<FossilId,readonly [string,string,string]>={
 'fossil-ammonite':['渦巻きの形と、殻の表面に走る筋を観察しよう。','Look for the spiral shape and ridges on the shell.','うずまきの かたちと、からに ある すじを みてみよう。'],
 'fossil-trilobite':['体を横切る節と、左右の形を見比べよう。','Compare the segments and the two sides.','からだの ふしと、ひだり・みぎの かたちを くらべよう。'],
 'fossil-shark-tooth':['とがった先と、根元に近い部分の形が違うよ。','Compare the pointed tip with the shape at the base.','とがった さきと、ねもとの かたちを くらべよう。'],
 'fossil-fern-imprint':['葉の真ん中の軸と、そこから広がる小さな葉の形を探そう。','Find the central stem and the small leaves spreading from it.','はの まんなかの じくと、ひろがる ちいさな はを さがそう。'],
 'fossil-vertebra':['中央の穴と、その周りに出ている突起が目印です。','Look for the central opening and the projections around it.','まんなかの あなと、まわりに でっぱる かたちを みつけよう。']
};

export function IslandMuseum({state,lang,study,notice,onDonate,onObserveSeaStar,onStudy,lowQuality}:{state:IslandState;lang:0|1|2;study:boolean;notice:string;onDonate:(room:MuseumRoom,id:ExhibitId)=>void;onObserveSeaStar:(choice:SeaStarObservation)=>boolean;onStudy:()=>void;lowQuality:boolean}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [mode,setMode]=useState<MuseumMode>('walk'),[selected,setSelected]=useState<ExhibitId|null>(null);
 const [room,setRoom]=useState<MuseumRoom>('fossil');
 const [selectedStation,setSelectedStation]=useState<HallStation|null>(null);
 const stations=MUSEUM_ROOM_STATIONS[room];
 const [position,setPosition]=useState<IslandPoint>(MUSEUM_ENTRY),current=useRef<IslandPoint>(MUSEUM_ENTRY);
 const [renderFallback,setRenderFallback]=useState(false);
 const live=setPosition,stick=useRef({x:0,z:0}),pad=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const canvas=useRef<HTMLDivElement>(null),guideTitle=useRef<HTMLHeadingElement>(null),guideButton=useRef<HTMLButtonElement>(null),labHeading=useRef<HTMLHeadingElement>(null),labButton=useRef<HTMLButtonElement>(null);
 const refMode=useRef(mode);refMode.current=mode;
 const exhibits=useMemo(()=>room==='fossil'?museumExhibits(state):museumHabitatExhibits(state,room),[room,state.fossilDonations,state.fishDonations,state.insectDonations,state.seaDonations]);
 const guide=useMemo(()=>MUSEUM_ROOMS.map(id=>{
   const entries=id==='fossil'?museumExhibits(state):museumHabitatExhibits(state,id);
   return {id,displayed:entries.filter(e=>e.donated).length,total:entries.length,
     readyToDonate:entries.filter(e=>!e.donated&&(state.inventory[e.id]??0)>0).length};
 }),[state]);
 const donated=useMemo(()=>new Set(exhibits.filter(e=>e.donated).map(e=>e.id)),[exhibits]);
 const findNearby=(pos:IslandPoint)=>stations.filter(s=>s.ids.some(id=>donated.has(id))).slice().sort((a,b)=>museumDistance(a,pos)-museumDistance(b,pos)).find(s=>museumDistance(s,pos)<=(room==='fossil'?1.27:1.64));
 const nearby=findNearby(position);
 const update=(p:IslandPoint)=>{if(p!==current.current){current.current=p;live(p);}};
 const move=(dx:number,dz:number)=>{update(museumStep(current.current,dx,dz,stations));};
 const stop=()=>{held.current.clear();stick.current={x:0,z:0};pad.current={x:0,z:0};};
 const inspect=(station:HallStation)=>{const id=station.ids.find(x=>donated.has(x));if(!id)return;stop();setSelectedStation(station);setSelected(id);setMode('inspect');};
 const switchRoom=(next:MuseumRoom)=>{if(next===room)return;stop();setSelected(null);setSelectedStation(null);setMode('walk');setRoom(next);update(MUSEUM_ENTRY);};
 const openCounter=()=>{stop();setMode('counter');};
 const back=()=>{stop();setMode('walk');if(mode==='guide')requestAnimationFrame(()=>guideButton.current?.focus());if(mode==='fish-lab')requestAnimationFrame(()=>labButton.current?.focus());};
 const showGuide=()=>{stop();setMode('guide');};
 const exploreFromGuide=(next:MuseumRoom)=>{if(next===room){back();return;}switchRoom(next);requestAnimationFrame(()=>guideButton.current?.focus());};
 useEffect(()=>{if(mode==='guide')guideTitle.current?.focus();if(mode==='fish-lab')labHeading.current?.focus();},[mode]);
 useEffect(()=>{
  if(!canvas.current||renderFallback)return;
  try{return createIslandMuseum3d(canvas.current,donated,()=>current.current,()=>setRenderFallback(true),room,lowQuality);}
  catch{setRenderFallback(true);}
 },[donated,renderFallback,room,lowQuality]);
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
    const spot=findNearby(current.current);
    if(spot){e.preventDefault();inspect(spot);}return;
   }
   const direction=keys[e.code];if(!direction)return;
   e.preventDefault();
   if(e.code.startsWith('Arrow')){if(!e.repeat)move(direction[0],direction[1]);}
   else held.current.add(e.code);
  };
  const release=(e:KeyboardEvent)=>{held.current.delete(e.code);};
  window.addEventListener('keydown',press);window.addEventListener('keyup',release);window.addEventListener('blur',stop);frame=requestAnimationFrame(step);
  return()=>{window.removeEventListener('keydown',press);window.removeEventListener('keyup',release);window.removeEventListener('blur',stop);cancelAnimationFrame(frame);stop();};
 },[mode,study,room,donated]);
 useGameplayGamepad('gakuro-island-museum',p=>{
   if(mode!=='walk'||study||!p.active){pad.current={x:0,z:0};return;}
   pad.current=stickMoveVector(p.x,p.y,.23);
   if(p.pressed[PAD.A]&&nearby)inspect(nearby);
 });
 const label=(id:ExhibitId)=>EXHIBIT_INFO[id].names[lang];
 const categoryIcon=room==='fish'?<Fish size={36}/>:room==='insect'?<Bug size={36}/>:<Waves size={36}/>;
 const inBag=exhibits.filter(r=>!r.donated&&(state.inventory[r.id]??0)>0);
 return <div className="island-museum" data-island-museum data-museum-position={position.x.toFixed(3)+','+position.z.toFixed(3)} data-museum-mode={mode} data-museum-room={room} data-gamepad-live={mode==='walk'&&!study?'gakuro-island-museum':undefined}>
  <nav className="island-museum-rooms" aria-label={L('展示室を選ぶ','Choose a gallery','てんじしつを えらぶ')}>
   {MUSEUM_ROOMS.map(key=><button key={key} aria-pressed={room===key} onClick={()=>switchRoom(key)}>{MUSEUM_ROOM_NAMES[key][lang]}</button>)}
  </nav>
  <div className="island-museum-toolbar"><strong><Landmark size={17}/>{MUSEUM_ROOM_NAMES[room][lang]}</strong>
   <span data-museum-count={donated.size}>{donated.size} / {exhibits.length}</span>
   <button onClick={onStudy}><BookOpen size={15}/>{L('問題','Study','もんだい')}</button>
   {mode==='walk'?<>
     <button onClick={openCounter}>{L('寄贈カウンター','Donation desk','きぞう カウンター')}</button>
     {room==='fish'&&!study&&<button type="button" ref={labButton} data-aquarium-lab-open onClick={()=>{stop();setMode('fish-lab');}}>
      {L('魚の観察台','Fish observation station','さかなの かんさつだい')}</button>}
     <button ref={guideButton} type="button" data-museum-guide-open onClick={showGuide}><Compass size={15} aria-hidden="true"/>{L('館内ガイド','Museum guide','かんない ガイド')}</button>
   </>:<button onClick={back}>{L('展示室に戻る','Back to gallery','てんじしつに もどる')}</button>}
  </div>
  <div className="island-museum-room">
   <div ref={canvas} data-museum-renderer={renderFallback?'2d':'webgl'} className="island-museum-canvas" aria-hidden="true"/>
   {renderFallback&&<svg className="island-museum-map" viewBox="0 0 8 7" aria-label={L('展示室の地図','Gallery map','てんじしつの ちず')} role="img">
    <rect x=".08" y=".08" width="7.84" height="6.84" rx=".38" fill="#e7c699"/>
    <rect x="3.1" y="1.25" width="1.8" height="5.4" rx=".25" fill="#739c82"/>
    {stations.map(s=><g key={s.id}><rect x={s.x-s.span} y={s.z-.32} width={s.span*2} height=".64" rx=".09" fill={s.ids.some(id=>donated.has(id))?'#32695b':'#ad856b'}/>
    <text x={s.x} y={s.z+.57} fontSize=".20" textAnchor="middle" fill="#24221c">{room==='fossil'&&!s.ids.some(id=>donated.has(id))?'—':s.label[lang]}</text></g>)}
    <circle cx={position.x} cy={position.z} r=".22" fill="#eb8461" stroke="#fff6de" strokeWidth=".07"/>
   </svg>}
   {mode==='walk'&&<div className="island-museum-floor" data-gamepad-zone="museum-field">
     <IslandStick disabled={study} label={L('展示室の移動','Gallery movement','てんじしつの いどう')} onVector={(x,z)=>{stick.current={x,z};}}/>
     <div className="island-museum-direction">
      {nearby?<button className="island-primary" onClick={()=>inspect(nearby)}><Search size={17}/>{L('展示を調べる','Inspect exhibit','てんじを しらべる')}</button>:
        <small>{L('展示台の近くまで歩こう','Walk beside a display','てんじだいの そばを あるこう')}</small>}
     </div>
   </div>}
   {mode!=='walk'&&<div className="island-museum-detail">
    {mode==='guide'?<section className="island-museum-guide" aria-labelledby="island-museum-guide-title" data-museum-guide>
     <h3 ref={guideTitle} tabIndex={-1} id="island-museum-guide-title">{L('館内ガイド','Museum guide','かんない ガイド')}</h3>
     <p>{L('寄贈した展示と、次に持っていける標本の種類を見られます。展示室では歩いて調べられます。',
      'See what’s on display and which kinds in your bag you can donate next. Walk up to a display to inspect it.',
      'てんじ した しゅるいと、つぎに わたせる しゅるいを みられるよ。てんじの そばまで あるいて しらべよう。')}</p>
     <ul className="island-list">{guide.map(({id,displayed,total,readyToDonate})=><li key={id} data-museum-guide-room={id}>
      <div><strong>{MUSEUM_ROOM_NAMES[id][lang]}</strong>
       <small>{L('展示','Displayed','てんじ')} <span data-museum-guide-displayed>{displayed}</span> / {total}
         {' · '}{L('持ち物から寄贈できる種類','Kinds ready to donate','わたせる しゅるい')} <span data-museum-guide-donatable>{readyToDonate}</span></small>
      </div>
      <button type="button" data-museum-guide-visit onClick={()=>exploreFromGuide(id)}
       aria-label={L(MUSEUM_ROOM_NAMES[id][0]+'へ行く','Visit '+MUSEUM_ROOM_NAMES[id][1],MUSEUM_ROOM_NAMES[id][2]+'へ いく')}>
       {L('行く','Visit','いく')}
      </button>
     </li>)}</ul>
    </section>:mode==='fish-lab'?<IslandAquariumLab state={state} lang={lang} heading={labHeading} onClose={back}/>:mode==='counter'?<>
     <h3>{L('標本を寄贈する','Donate a specimen','ひょうほんを きぞうする')}</h3>
     <p>{L('持ち物から1つ寄贈すると、展示室に並びます。同じ種類は1度だけ寄贈できます。','Donate one specimen from your bag to display it. Each kind can be donated once.','もちものから ひとつ わたすと、てんじできます。おなじ しゅるいは いちどだけ。')}</p>
     <p role="status">{notice}</p>
     <ul className="island-list">{inBag.map(r=><li key={r.id}><span>{label(r.id)} × {state.inventory[r.id]}</span><button data-museum-donate={r.id} onClick={()=>onDonate(room,r.id)}>{L('寄贈する','Donate','きぞうする')}</button></li>)}</ul>
     {!inBag.length&&<p>{L('今はこの展示室に寄贈できるものがありません。','Nothing in your bag can be donated to this gallery.','この てんじしつに わたせる ものは ありません。')}</p>}
    </>:selected&&<>
     <h3 data-museum-inspected={selected}>{label(selected)}</h3>
     {room==='fossil'?<><IslandFossilPreview model={selected} label={label(selected)}/><p>{notes[selected as FossilId][lang]}</p></>:<>
      {room==='sea'&&selectedStation?.id==='shore'&&!study&&donated.has('manilaClam')&&donated.has('seaStar')&&
       <IslandMuseumSeaComparison lang={lang}/>}
      <IslandFossilPreview model={selected} label={label(selected)} habitat={room}/>
      {room==='sea'&&selected==='seaStar'&&donated.has(selected)&&!study&&
       <IslandMuseumObservation lang={lang} selected={state.museumSeaStarObservation} onRecord={onObserveSeaStar}/>}
      <p className="island-museum-habitat-name">{categoryIcon}{selectedStation?.label[lang]}</p>
      <p>{L('展示室に戻って、形や色、動きを見比べてみよう。','Return to the gallery and compare shape, color and movement.','てんじしつに もどって、かたち・いろ・うごきを くらべよう。')}</p>
      <div className="island-museum-habitat-choices">{selectedStation?.ids.filter(id=>donated.has(id)).map(id=><button key={id} onClick={()=>setSelected(id)} aria-pressed={id===selected}>{label(id)}</button>)}</div>
     </>}
    </>}
   </div>}
  </div>
  <ul className="island-museum-exhibits" aria-label={L('展示一覧','Exhibit list','てんじの いちらん')}>
   {stations.flatMap(s=>s.ids.map(id=><li key={id} data-museum-exhibit={id} data-placed={donated.has(id)} data-museum-slot={s.x+','+s.z}>{donated.has(id)?label(id):'—'}{id==='seaStar'&&donated.has(id)&&state.museumSeaStarObservation&&<span data-museum-observed> · {L('観察済み','Observed','かんさつしたよ')}</span>}</li>))}
  </ul>
 </div>;
}
