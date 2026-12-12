import {IslandFacilityInspection} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {IslandMuseumSpace} from './IslandMuseumSpace';
import type {SpaceCode,SpaceId} from './museumSpaceData';
import {IslandMuseumHometown} from './IslandMuseumHometown';
import type {HometownAction,HometownCode} from './museumHometownData';
import {IslandMuseumDinosaur} from './IslandMuseumDinosaur';
import type {DinoAction,DinoCode} from './museumDinosaurActions';
import {IslandMuseumArt} from './IslandMuseumArt';
import type {MuseumArtAction,MuseumArtCode} from './museumArtActions';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {IslandMuseumDeepSea} from './IslandMuseumDeepSea';
import type {DeepSeaCode,DeepSeaObservation} from './museumDeepSeaActions';
import {IslandMuseumTimeline} from './IslandMuseumTimeline';
import type {IslandHistoryAction,IslandHistoryCode} from './museumIslandHistoryActions';
import {IslandMuseumGeology} from './IslandMuseumGeology';
import {GEOLOGY_IDS,type GeologyId} from './museumGeologyData';
import type {GeologyCode} from './museumGeologyActions';
import {IslandAquariumLab} from './IslandAquariumLab';
import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {BookOpen,Bug,Compass,Fish,Landmark,Search,Waves} from 'lucide-react';
import type {FossilId} from './fossilCatalog';
import {museumExhibits,museumHabitatExhibits} from './museum';
import {museumDistance,museumStep} from './museumLayout';
import {FOSSIL_FLOOR,museumExhibitFloor,museumExhibitViewBox,museumExhibitZone} from './museumExhibitFloor';
import {EXHIBIT_INFO,INSECT_FLOWER_ANNEX,MUSEUM_ROOMS,MUSEUM_ROOM_NAMES,MUSEUM_ROOM_STATIONS,type ExhibitId,type HallStation,type MuseumRoom,museumStationFacesPlayer,museumObservationDistance,isSideFishBasin,museumSideFishBasinReach,museumSideFishGuide} from './museumHabitatLayouts';
import {IslandFossilPreview} from './IslandFossilPreview';
import {createIslandMuseum3d,createIslandMuseumRenderer} from './islandMuseum3d';
import {stickMoveVector,limitMoveVector} from './freeMovement';
import {useGameplayGamepad,PAD} from '../../hooks/useGameplayGamepad';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {IslandDiningTheme} from './IslandDiningTheme';
import {isNearMuseumGuide,museumFeaturedRoom,museumTourOpen,MUSEUM_GUIDE_MARKER} from './museumDailyTour';
import IslandStick from './IslandStick';
import './islandMuseum.css';
import {HABITAT_WATCH,habitatMove} from './museumHabitatMotion';
import {IslandMuseumObservation} from './IslandMuseumObservation';
import {IslandMuseumSpecimenCard} from './IslandMuseumSpecimenCard';
import {specimenObservation} from './museumSpecimenCards';
import {IslandMuseumSeaComparison} from './IslandMuseumSeaComparison';
import type {SeaStarObservation} from './museumObservationCard';
import {IslandMuseumPlantPreview} from './IslandMuseumPlantPreview';
import {IslandMuseumPlantRoom} from './IslandMuseumPlantRoom';
import type {CropId} from './farmCatalog';

const keys:Record<string,readonly [number,number]>={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
type MuseumMode='walk'|'counter'|'inspect'|'guide'|'tour'|'fish-lab'|'plant-preview'|'plant-room'|'geology'|'history'|'deep'|'art'|'dinosaur'|'hometown'|'space';
const notes:Partial<Record<FossilId,readonly [string,string,string]>>={
 'fossil-ammonite':['渦巻きの形と、殻の表面に走る筋を観察しよう。','Look for the spiral shape and ridges on the shell.','うずまきの かたちと、からに ある すじを みてみよう。'],
 'fossil-trilobite':['体を横切る節と、左右の形を見比べよう。','Compare the segments and the two sides.','からだの ふしと、ひだり・みぎの かたちを くらべよう。'],
 'fossil-shark-tooth':['とがった先と、根元に近い部分の形が違うよ。','Compare the pointed tip with the shape at the base.','とがった さきと、ねもとの かたちを くらべよう。'],
 'fossil-fern-imprint':['葉の真ん中の軸と、そこから広がる小さな葉の形を探そう。','Find the central stem and the small leaves spreading from it.','はの まんなかの じくと、ひろがる ちいさな はを さがそう。'],
 'fossil-vertebra':['中央の穴と、その周りに出ている突起が目印です。','Look for the central opening and the projections around it.','まんなかの あなと、まわりに でっぱる かたちを みつけよう。']
};

export function IslandMuseum({state,lang,study,notice,onDonate,onPlantDonate,onObserveSeaStar,onStudy,lowQuality,onGeologyDonate,onHistory,onDeepSea,onArt,onDinosaur,onHometown,onSpace,sound=false}:{sound?:boolean;state:IslandState;lang:0|1|2;study:boolean;notice:string;onPlantDonate?:(id:CropId)=>void;onDonate:(room:MuseumRoom,id:ExhibitId)=>void;onObserveSeaStar:(choice:SeaStarObservation)=>boolean;onStudy:()=>void;lowQuality:boolean;onGeologyDonate:(p:IslandPoint,id:GeologyId)=>GeologyCode;onHistory:(p:IslandPoint,a:IslandHistoryAction)=>IslandHistoryCode;onDeepSea:(a:DeepSeaObservation)=>DeepSeaCode;onArt:(p:IslandPoint,a:MuseumArtAction)=>MuseumArtCode;onDinosaur:(p:IslandPoint,a:DinoAction)=>DinoCode;onHometown:(p:IslandPoint,a:HometownAction)=>HometownCode;onSpace:(p:IslandPoint,id:SpaceId,answer:number)=>SpaceCode}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [mode,setMode]=useState<MuseumMode>('walk'),[selected,setSelected]=useState<ExhibitId|null>(null);
 const tourButton=useRef<HTMLButtonElement>(null),plantButton=useRef<HTMLButtonElement>(null),plantRoomButton=useRef<HTMLButtonElement>(null);
 const sideInspectButton=useRef<HTMLButtonElement>(null);
 const inspectButton=useRef<HTMLButtonElement>(null),counterButton=useRef<HTMLButtonElement>(null);
 const [room,setRoom]=useState<MuseumRoom>('fossil');
 const [watch,setWatch]=useState(false);
 const watchFocus=useRef<HallStation|null>(null),watchButton=useRef<HTMLButtonElement>(null),watchBack=useRef<HTMLButtonElement>(null);
 const [selectedStation,setSelectedStation]=useState<HallStation|null>(null);
 const stations=MUSEUM_ROOM_STATIONS[room],floor=museumExhibitFloor(room);
 const [position,setPosition]=useState<IslandPoint>(FOSSIL_FLOOR.entry),current=useRef<IslandPoint>(FOSSIL_FLOOR.entry);
 const zoneHere=floor.zones?.find(zone=>position.x>=zone.x&&position.x<=zone.x+zone.width&&position.z>=zone.z&&position.z<=zone.z+zone.depth);
 const [renderFallback,setRenderFallback]=useState(false);
 const live=setPosition,stick=useRef({x:0,z:0}),pad=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const canvas=useRef<HTMLDivElement>(null),guideTitle=useRef<HTMLHeadingElement>(null),guideButton=useRef<HTMLButtonElement>(null),labHeading=useRef<HTMLHeadingElement>(null),labButton=useRef<HTMLButtonElement>(null);
 const wingRoot=useRef<HTMLDivElement>(null),spaceButton=useRef<HTMLButtonElement>(null);
 const artButton=useRef<HTMLButtonElement>(null),dinoButton=useRef<HTMLButtonElement>(null),hometownButton=useRef<HTMLButtonElement>(null);
 const geologyButton=useRef<HTMLButtonElement>(null),historyButton=useRef<HTMLButtonElement>(null),deepButton=useRef<HTMLButtonElement>(null);
 const refMode=useRef(mode);refMode.current=mode;
 const exhibits=useMemo(()=>room==='fossil'?museumExhibits(state):museumHabitatExhibits(state,room),[room,state.fossilDonations,state.fishDonations,state.insectDonations,state.seaDonations]);
 const guide=useMemo(()=>MUSEUM_ROOMS.map(id=>{
   const entries=id==='fossil'?museumExhibits(state):museumHabitatExhibits(state,id);
   return {id,displayed:entries.filter(e=>e.donated).length,total:entries.length,
     readyToDonate:entries.filter(e=>!e.donated&&(state.inventory[e.id]??0)>0).length};
 }),[state]);
 const {day,hour}=getConditions(state);
 const guideOnShift=museumTourOpen(hour);
 const keeperVisible=room==='fossil'&&guideOnShift;
 const liveKeeper=useRef(false);liveKeeper.current=keeperVisible;
 const feature=museumFeaturedRoom(day,guide);
 const donated=useMemo(()=>new Set(exhibits.filter(e=>e.donated).map(e=>e.id)),[exhibits]);
 const findNearby=(pos:IslandPoint,onlyDonated=true)=>stations.filter(s=>museumStationFacesPlayer(s,pos)&&(!onlyDonated||s.ids.some(id=>donated.has(id)))).sort((a,b)=>museumObservationDistance(a,pos)-museumObservationDistance(b,pos)).find(s=>museumObservationDistance(s,pos)<=(room==='fossil'?1.27:1.64));
 const nearby=findNearby(position);
 const sideBasin=room==='fish'?stations.find(s=>museumSideFishBasinReach(s,position)&&s.ids.some(id=>donated.has(id))):undefined;
 const mapStation=renderFallback&&mode==='walk'?(nearby??sideBasin??findNearby(position,false)):undefined;
 watchFocus.current=watch&&!study&&!renderFallback&&mode==='walk'?nearby??null:null;
 useEffect(()=>{if(study||renderFallback)setWatch(false);},[study,renderFallback]);
 const revealGalleryControl=(button:HTMLElement|null)=>{
  if(!button)return;
  button.focus({preventScroll:true});
  const sheet=button.closest<HTMLElement>('[data-island-interior="museum"]');
  if(!sheet)return;
  const rail=button.closest<HTMLElement>('.island-museum-room-rail');
  if(rail?.scrollWidth&&rail.scrollWidth>rail.clientWidth){
   const frame=rail.getBoundingClientRect(),target=button.getBoundingClientRect();
   if(target.left<frame.left+3)rail.scrollLeft+=target.left-frame.left-3;
   else if(target.right>frame.right-3)rail.scrollLeft+=target.right-frame.right+3;
  }
  const frame=sheet.getBoundingClientRect();
  const header=sheet.querySelector(':scope > header')?.getBoundingClientRect();
  const top=Math.max(frame.top,header?.bottom??frame.top)+4,bottom=frame.bottom-4;
  const target=button.getBoundingClientRect();
  // Moving focus between the gallery floor and its top HUD must not leave
  // the focused control outside the scroll frame (or behind its sticky header).
  if(target.top<top||target.bottom>bottom){
   sheet.scrollTop+=(target.top+target.bottom-top-bottom)/2;
  }
 };
 const stopWatch=()=>{setWatch(false);requestAnimationFrame(()=>revealGalleryControl(watchButton.current));};
 useEffect(()=>{
  if(!watch)return;
  revealGalleryControl(watchBack.current);
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();stopWatch();}};
  const resize=()=>{const button=watchBack.current;if(button&&document.activeElement===button)revealGalleryControl(button);};
  window.addEventListener('keydown',escape,true);
  window.addEventListener('resize',resize);
  return()=>{window.removeEventListener('keydown',escape,true);window.removeEventListener('resize',resize);};
 },[watch]);
 const update=(p:IslandPoint)=>{if(p!==current.current){current.current=p;live(p);}};
 const exitThroughDoor=useIslandIndoorDoor(floor.entry);
 const move=(dx:number,dz:number)=>{if(!exitThroughDoor(current.current,dx,dz))update(museumStep(current.current,dx,dz,stations,floor));};
 const stop=()=>{held.current.clear();stick.current={x:0,z:0};pad.current={x:0,z:0};};
 const inspect=(station:HallStation)=>{setWatch(false);const id=station.ids.find(x=>donated.has(x));if(!id)return;stop();setSelectedStation(station);setSelected(id);setMode('inspect');};
 const switchRoom=(next:MuseumRoom)=>{if(next===room)return;stop();setWatch(false);setSelected(null);setSelectedStation(null);setMode('walk');setRoom(next);update(museumExhibitFloor(next).entry);};
 const openCounter=()=>{stop();setWatch(false);setMode('counter');};
 const back=()=>{stop();setMode('walk');
  if(mode==='inspect')requestAnimationFrame(()=>revealGalleryControl((selectedStation&&isSideFishBasin(selectedStation)?sideInspectButton:inspectButton).current));
  if(mode==='plant-preview')requestAnimationFrame(()=>revealGalleryControl(plantButton.current));
  if(mode==='plant-room')requestAnimationFrame(()=>revealGalleryControl(plantRoomButton.current));
  if(mode==='counter')requestAnimationFrame(()=>counterButton.current?.focus({preventScroll:true}));
  if(mode==='tour')requestAnimationFrame(()=>tourButton.current?.focus({preventScroll:true}));
  if(mode==='guide')requestAnimationFrame(()=>guideButton.current?.focus());if(mode==='fish-lab')requestAnimationFrame(()=>labButton.current?.focus());if(mode==='geology')requestAnimationFrame(()=>geologyButton.current?.focus());if(mode==='history')requestAnimationFrame(()=>historyButton.current?.focus());if(mode==='deep')requestAnimationFrame(()=>deepButton.current?.focus());if(mode==='art')requestAnimationFrame(()=>artButton.current?.focus());if(mode==='dinosaur')requestAnimationFrame(()=>dinoButton.current?.focus());if(mode==='space')requestAnimationFrame(()=>spaceButton.current?.focus());if(mode==='hometown')requestAnimationFrame(()=>hometownButton.current?.focus());};
 const openTour=()=>{stop();setWatch(false);setMode('tour');};
 useEffect(()=>{if(mode==='tour'&&!guideOnShift)back();},[mode,guideOnShift]);
 const showGuide=()=>{stop();setWatch(false);setMode('guide');};
 const exploreFromGuide=(next:MuseumRoom)=>{if(next===room){back();return;}switchRoom(next);requestAnimationFrame(()=>guideButton.current?.focus());};
 useEffect(()=>{if(mode==='guide')guideTitle.current?.focus();if(mode==='fish-lab')labHeading.current?.focus();},[mode]);
 // In-place dedicated wings replace the control that opened them. Put focus on
 // the wing's visible title instead of letting Tab restart behind the museum.
 useEffect(()=>{
  const heading=wingRoot.current?.querySelector<HTMLElement>('[data-museum-wing-heading]');
  if(heading)revealGalleryControl(heading);
 },[mode]);

 const standalone=mode==='geology'||mode==='history'||mode==='deep'||mode==='art'||mode==='dinosaur'||mode==='hometown'||mode==='space'||mode==='plant-room';
 const museumRenderer=useRef<ReturnType<typeof createIslandMuseumRenderer>|null>(null);
 // Declare the scene effect first so its cleanup runs before context teardown.
 useEffect(()=>{
  if(!canvas.current||renderFallback||standalone)return;
  try{
   museumRenderer.current??=createIslandMuseumRenderer(canvas.current,()=>setRenderFallback(true));
   return createIslandMuseum3d(canvas.current,museumRenderer.current.renderer,donated,()=>current.current,room,lowQuality,state.avatar,()=>watchFocus.current,()=>liveKeeper.current,state,lang);
  }catch{setRenderFallback(true);}
 },[donated,renderFallback,room,lowQuality,standalone,state.avatar,state.wardrobe,state.clothesWardrobe,state.salonStyle,lang]);
 useEffect(()=>()=>{museumRenderer.current?.dispose();museumRenderer.current=null;},[renderFallback,standalone]);
 useEffect(()=>{
  if(study||mode!=='walk'||watch){stop();return;}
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
    if(spot){e.preventDefault();inspect(spot);}
    else if(liveKeeper.current&&isNearMuseumGuide(current.current)){e.preventDefault();openTour();}
    return;
   }
   const direction=keys[e.code];if(!direction)return;
   e.preventDefault();
   if(e.code.startsWith('Arrow')){if(!e.repeat)move(direction[0],direction[1]);}
   else held.current.add(e.code);
  };
  const release=(e:KeyboardEvent)=>{held.current.delete(e.code);};
  window.addEventListener('keydown',press);window.addEventListener('keyup',release);window.addEventListener('blur',stop);frame=requestAnimationFrame(step);
  return()=>{window.removeEventListener('keydown',press);window.removeEventListener('keyup',release);window.removeEventListener('blur',stop);cancelAnimationFrame(frame);stop();};
 },[mode,study,room,donated,watch]);
 useGameplayGamepad('gakuro-island-museum',p=>{
   if(mode!=='walk'||study||watch||!p.active){pad.current={x:0,z:0};return;}
   pad.current=stickMoveVector(p.x,p.y,.23);
   if(p.pressed[PAD.X]&&sideBasin){inspect(sideBasin);return;}
   if(p.pressed[PAD.A]){if(nearby)inspect(nearby);else if(keeperVisible&&isNearMuseumGuide(position))openTour();}
 });
 const label=(id:ExhibitId)=>EXHIBIT_INFO[id].names[lang];
 const categoryIcon=room==='fish'?<Fish size={36}/>:room==='insect'?<Bug size={36}/>:<Waves size={36}/>;
 const inBag=exhibits.filter(r=>!r.donated&&(state.inventory[r.id]??0)>0);
 const studyAction=<button type="button" data-museum-study={mode} onClick={onStudy} disabled={study}><BookOpen size={15}/>{L('問題','Study','もんだい')}</button>;
 const insideInspection=mode==='inspect'||mode==='counter'||mode==='tour'||mode==='plant-preview';
 const withStudy=(content:ReactNode)=><div className="island-museum-wing" data-island-museum-wing={mode} ref={wingRoot}>
  <div className="island-museum-wing-tools"><button type="button" data-museum-study={mode} onClick={onStudy} disabled={study}>
   <BookOpen size={17} aria-hidden="true"/>{L('問題を解く','Study','もんだいを とく')}
  </button><small>{L('学習を終えると、見ていた展示室に戻れます。','Return to this gallery when you finish studying.','べんきょうの あと、みていた てんじしつに もどれるよ。')}</small></div>
  {content}
 </div>;
 if(mode==='plant-room'&&onPlantDonate)return <IslandMuseumPlantRoom state={state} lang={lang} study={study} lowQuality={lowQuality} notice={notice} onDonate={onPlantDonate} onBack={back} action={studyAction}/>;
 if(mode==='space')return withStudy(<IslandMuseumSpace state={state} lang={lang} low={lowQuality} paused={study} onRecord={onSpace} onBack={back}/>);
 if(mode==='hometown')return withStudy(<IslandMuseumHometown state={state} lang={lang} low={lowQuality} paused={study} onAction={onHometown} onBack={back}/>);
 if(mode==='dinosaur')return withStudy(<IslandMuseumDinosaur state={state} lang={lang} paused={study} lowQuality={lowQuality} onAction={onDinosaur} onBack={back}/>);
 if(mode==='art')return withStudy(<IslandMuseumArt state={state} lang={lang} paused={study} lowQuality={lowQuality} onAction={onArt} onBack={back}/>);
 if(mode==='deep')return withStudy(<IslandMuseumDeepSea state={state} lang={lang} paused={study} lowQuality={lowQuality} onRecord={onDeepSea} onBack={back} action={studyAction}/>);
 if(mode==='history')return withStudy(<IslandMuseumTimeline state={state} lang={lang} paused={study} lowQuality={lowQuality} onAction={onHistory} onBack={back}/>);
 if(mode==='geology')return withStudy(<IslandMuseumGeology state={state} lang={lang} paused={study} low={lowQuality} onDonate={onGeologyDonate} onBack={back}/>);
 return <div className="island-museum" data-island-museum data-museum-position={position.x.toFixed(3)+','+position.z.toFixed(3)} data-museum-mode={mode} data-museum-room={room} data-museum-floor-size={floor.width+'x'+floor.depth} data-museum-zones={floor.zones?.map(z=>z.id).join(',')} data-museum-watch={watch} data-museum-keeper={keeperVisible?'present':'away'} data-gamepad-live={mode==='walk'&&!study&&!watch?'gakuro-island-museum':undefined}>
  <div className="island-museum-room-rail">
  <nav className="island-museum-rooms" aria-label={L('展示室を選ぶ','Choose a gallery','てんじしつを えらぶ')}>
   {MUSEUM_ROOMS.map(key=><button key={key} aria-pressed={room===key} onClick={()=>switchRoom(key)}>{MUSEUM_ROOM_NAMES[key][lang]}</button>)}
   <button type="button" ref={spaceButton} data-museum-space-open onClick={()=>{stop();setWatch(false);setMode('space');}}>{L('星めぐり展示室','Starlight Gallery','ほしめぐり てんじしつ')}</button>
   <button type="button" ref={hometownButton} data-museum-hometown-open onClick={()=>{stop();setWatch(false);setMode('hometown');}}>{L('郷土展示室：富里と島のくらし','Local history: Tomisato and island life','きょうど てんじ：とみさとと しまの くらし')}</button>
   <button type="button" ref={dinoButton} data-dinosaur-open onClick={()=>{stop();setWatch(false);setMode('dinosaur');}}>{L('恐竜の復元展示室','Dinosaur restoration wing','きょうりゅうの ふくげん てんじしつ')}</button>
   <button type="button" ref={artButton} data-museum-art-open onClick={()=>{stop();setWatch(false);setMode('art');}}>{L('美術展示室','Art gallery','びじゅつ てんじしつ')}</button>
   <button type="button" ref={deepButton} data-museum-deep-open onClick={()=>{stop();setWatch(false);setMode('deep');}}>{L('深海観測室','Deep sea observation gallery','しんかい かんそくしつ')}</button>
   <button type="button" ref={historyButton} data-museum-history-open onClick={()=>{stop();setWatch(false);setMode('history');}}>{L('島の歴史展示室','Island history gallery','しまの れきし てんじしつ')}</button>
   <button type="button" ref={geologyButton} data-museum-geology-open onClick={()=>{stop();setWatch(false);setMode('geology');}}>{L('岩石・地層展示室','Rocks and layers gallery','がんせき・ちそう てんじしつ')}</button>
  </nav>
  {onPlantDonate&&<button type="button" ref={plantButton} data-plant-counter-open disabled={mode!=='walk'||study}
   onClick={()=>{stop();setWatch(false);setMode('plant-preview');}}>{L('植物の寄贈（試作）','Plant donations (preview)','しょくぶつの きぞう（しさく）')}</button>}
  {onPlantDonate&&<button type="button" ref={plantRoomButton} data-plant-room-open disabled={mode!=='walk'||study}
   onClick={()=>{stop();setWatch(false);setMode('plant-room');}}>{L('植物展示室','Plant gallery','しょくぶつ てんじしつ')}</button>}
  </div>
  <div className="island-museum-toolbar"><strong><Landmark size={17}/>{MUSEUM_ROOM_NAMES[room][lang]}</strong>
   <span data-museum-count={donated.size}>{donated.size} / {exhibits.length}</span>
   {!insideInspection&&studyAction}
   {mode==='walk'?<>
     <button ref={counterButton} onClick={openCounter}>{L('寄贈カウンター','Donation desk','きぞう カウンター')}</button>
     {room==='fish'&&!study&&<button type="button" ref={labButton} data-aquarium-lab-open onClick={()=>{stop();setWatch(false);setMode('fish-lab');}}>
      {L('魚の観察台','Fish observation station','さかなの かんさつだい')}</button>}
     <button ref={guideButton} type="button" data-museum-guide-open onClick={showGuide}><Compass size={15} aria-hidden="true"/>{L('館内ガイド','Museum guide','かんない ガイド')}</button>
   </>:insideInspection?null:<button onClick={back}>{L('展示室に戻る','Back to gallery','てんじしつに もどる')}</button>}
  </div>
  <div className="island-museum-room">
   <div ref={canvas} data-museum-renderer={renderFallback?'2d':'webgl'} className="island-museum-canvas" aria-hidden="true"/>
   {renderFallback&&<svg className="island-museum-map" viewBox={museumExhibitViewBox(room,floor)} aria-label={L('展示室の地図','Gallery map','てんじしつの ちず')} role="img">
    <rect x={(floor.left??0)+.08} y={(floor.top??0)+.08} width={floor.width-.16} height={floor.depth-.16} rx=".38" fill="#e7c699"/>
    {room==='insect'&&!floor.zones&&<rect x={INSECT_FLOWER_ANNEX.x-INSECT_FLOWER_ANNEX.width/2} y={INSECT_FLOWER_ANNEX.z-INSECT_FLOWER_ANNEX.depth/2} width={INSECT_FLOWER_ANNEX.width} height={INSECT_FLOWER_ANNEX.depth} rx=".10" fill="#e7c699"/>}
    {(floor.zones??[]).map(zone=><g key={zone.id} data-museum-zone={zone.id}>
      <rect x={zone.x} y={zone.z} width={zone.width} height={zone.depth} rx=".22" fill={zone.color}/>
      <text x={zone.x+zone.width/2} y={zone.z+.52} textAnchor="middle" fontSize=".30" fontWeight="700" fill={zone.accent}>{zone.label[lang]}</text>
    </g>)}
    <rect x={floor.entry.x-(floor.zones?1.02:.9)} y={floor.zones?(floor.top??0)+.65:1.25} width={floor.zones?2.04:1.8} height={floor.zones?floor.depth-1.4:5.4} rx=".25" fill="#739c82"/>
    {floor.crossAisle!==undefined&&<rect x={(floor.left??0)+.65} y={floor.crossAisle-.34} width={floor.width-1.3} height=".68" rx=".19" fill="#88a78b"/>}
    {stations.map(s=><g key={s.id} data-museum-station={s.id}><title>{s.label[lang]}</title><rect x={s.x-s.span} y={s.z-.32} width={s.span*2} height=".64" rx=".09" fill={s.ids.some(id=>donated.has(id))?(museumExhibitZone(floor,s.id)?.accent??'#32695b'):'#ad856b'}
     stroke={mapStation===s?'#493719':undefined} strokeWidth={mapStation===s ? .045 : undefined} strokeDasharray={mapStation===s?'.12 .05':undefined}/>
    {isSideFishBasin(s)&&<circle cx={museumSideFishGuide(s).x} cy={museumSideFishGuide(s).z} r=".15" fill={s.x<0?'#78a68e':'#7194a8'}/>}</g>)}
    {keeperVisible&&<g transform={`translate(${MUSEUM_GUIDE_MARKER.x},${MUSEUM_GUIDE_MARKER.z-.18})`} aria-hidden="true"><ellipse rx=".23" ry=".12" fill="#397c83"/><circle cy="-.08" r=".13" fill="#e2ad85"/><path d="M-.13 -.10a.13.13 0 0 1 .26 0" fill="#443751"/></g>}
    <IslandIndoorMarker avatar={state.avatar} lang={lang} x={position.x} z={position.z} scale={.034}/>
   </svg>}
   {floor.zones&&mode==='walk'&&!watch&&<p data-museum-zone-current={zoneHere?.id??'main-aisle'} className="island-museum-floor-caption">
    {zoneHere?.label[lang]??L('中央通路・入口','Main aisle · entrance','ちゅうおう つうろ・いりぐち')}
   </p>}
   {mapStation&&<p className="island-museum-map-caption" data-museum-map-caption={mapStation.id}>{mapStation.label[lang]}</p>}
   {mode==='walk'&&watch&&!study&&nearby&&<div className="island-museum-watch">
    <strong>{nearby.label[lang]}</strong>
    <button ref={watchBack} type="button" data-museum-watch-exit onClick={stopWatch}>{L('視点を戻す','Return to walking','してんを もどす')}</button>
   </div>}
   {mode==='walk'&&!watch&&<div className="island-museum-floor" data-gamepad-zone="museum-field">
     <IslandStick disabled={study} label={L('展示室の移動','Gallery movement','てんじしつの いどう')} onVector={(x,z)=>{stick.current={x,z};}}/>
     <div className="island-museum-direction">
      {!nearby&&keeperVisible&&isNearMuseumGuide(position)&&<button ref={tourButton} type="button" data-museum-tour-open disabled={study}
       onClick={openTour}><Compass size={16} aria-hidden="true"/>{L('しおりに見どころを聞く','Ask Shiori for today’s highlight','しおりに みどころを きく')}</button>}
      {sideBasin&&<button ref={sideInspectButton} type="button" data-museum-side-fish={sideBasin.id} disabled={study} onClick={()=>inspect(sideBasin)}>
       <Search size={16}/>{L('案内台で水槽を調べる','Inspect side tank at viewing guide','あんないだいで すいそうを しらべる')} · {sideBasin.label[lang]}</button>}
      {nearby?<>{room!=='fossil'&&!renderFallback&&<button ref={watchButton} type="button" data-museum-watch-open disabled={study} onClick={()=>{stop();setWatch(true);}}>{L('近くで観察','Watch up close','ちかくで かんさつ')}</button>}<button ref={inspectButton} className="island-primary" onClick={()=>inspect(nearby)}><Search size={17}/>{L('展示を調べる','Inspect exhibit','てんじを しらべる')}</button></>:
        <small>{L('展示台の近くまで歩こう','Walk beside a display','てんじだいの そばを あるこう')}</small>}
     </div>
   </div>}
   {mode!=='walk'&&<div className="island-museum-detail">
    {mode==='plant-preview'&&onPlantDonate?<IslandMuseumPlantPreview state={state} lang={lang} study={study} notice={notice} onDonate={onPlantDonate} onBack={back} action={studyAction}/>:mode==='guide'?<section className="island-museum-guide" aria-labelledby="island-museum-guide-title" data-museum-guide>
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
     </li>)}
     <li data-museum-guide-space><div><strong>{L('星めぐり展示室','Starlight Gallery','ほしめぐり てんじしつ')}</strong>
      <small>{L('観察カード','Observation cards','かんさつカード')} {state.spaceLog?.seen.length??0}/3</small></div>
      <button type="button" onClick={()=>{stop();setWatch(false);setMode('space');}}>{L('星めぐり展示室へ','Visit Starlight Gallery','ほしめぐり てんじしつへ')}</button>
     </li>
     <li data-museum-guide-hometown><div><strong>{L('郷土展示室','Local history gallery','きょうど てんじしつ')}</strong>
      <small>{L('観察カード','Observation cards','かんさつカード')} {state.hometown?.observed.length??0}/3</small></div>
      <button type="button" onClick={()=>{stop();setWatch(false);setMode('hometown');}}>{L('郷土展示室へ','Visit the local history gallery','きょうど てんじしつへ')}</button>
     </li>
     <li data-museum-guide-geology><div><strong>{L('岩石・地層展示室','Rocks and layers gallery','がんせき・ちそう てんじしつ')}</strong>
      <small>{L('展示','Displayed','てんじ')} {GEOLOGY_IDS.filter(id=>state.geology?.specimens[id]==='displayed').length} / {GEOLOGY_IDS.length}</small></div>
      <button type="button" onClick={()=>{stop();setWatch(false);setMode('geology');}}>{L('岩石・地層展示室へ','Visit the rocks and layers gallery','がんせき・ちそう てんじしつへ')}</button>
     </li>
     <li data-museum-guide-history><div><strong>{L('島の歴史展示室','Island history gallery','しまの れきし てんじしつ')}</strong>
      <small>{L('読んだ資料','Sources read','よんだ しりょう')} {state.islandHistory?.read.length??0}/3</small></div>
      <button type="button" onClick={()=>{stop();setWatch(false);setMode('history');}}>{L('島の歴史展示室へ','Visit the island history gallery','しまの れきし てんじしつへ')}</button>
     </li>
     <li data-museum-guide-art><div><strong>{L('美術展示室','Art gallery','びじゅつ てんじしつ')}</strong><small>{L('展示','Displayed','てんじ')} {state.museumArt?.mounted.length??0}/4</small></div><button type="button" onClick={()=>{stop();setWatch(false);setMode('art');}}>{L('美術展示室へ','Visit art gallery','びじゅつ てんじしつへ')}</button></li>
     <li data-museum-guide-deep><div><strong>{L('深海観測室','Deep sea observation gallery','しんかい かんそくしつ')}</strong>
      <small>{L('記録した深さ','Recorded depths','きろくした ふかさ')} {state.deepSeaLog?.observed.length??0}/3</small></div>
      <button type="button" onClick={()=>{stop();setWatch(false);setMode('deep');}}>{L('深海観測室へ','Visit the deep sea gallery','しんかい かんそくしつへ')}</button>
     </li></ul>
    </section>:mode==='tour'?<IslandFacilityInspection lang={lang} title={L('しおりの館内ツアー','Shiori’s museum tour','しおりの かんないツアー')}
     back={L('展示室に戻る','Back to gallery','てんじしつに もどる')} onClose={back} action={studyAction}>
     <article className="island-museum-tour" data-museum-tour-feature={feature}>
      <header><Compass aria-hidden="true" size={30}/><div>
       <small>{L('今日の見どころ','TODAY’S HIGHLIGHT','きょうの みどころ')}</small>
       <h4>{feature==='space'?L('星めぐり展示室','Starlight Gallery','ほしめぐり てんじしつ'):MUSEUM_ROOM_NAMES[feature][lang]}</h4>
      </div></header>
      <p>{feature==='space'?L('地球に昼と夜ができるのはなぜ？ 展示で確かめよう。','What causes day and night? Visit the display to find out.','どうして ちきゅうに ひると よるが あるの？ てんじを みよう。'):
       feature==='fish'?L('ひれの形と泳ぎ方に注目してみよう。','Look closely at the fins and how the fish swim.','ひれの かたちと およぎかたを みよう。'):
       feature==='insect'?L('足の本数や、羽があるかを観察してみよう。','Count the legs and look for wings.','あしの かずや、はねが あるか みよう。'):
       feature==='fossil'?L('形や表面に残った模様を近くから見てみよう。','Look closely at the shapes and patterns preserved on the fossils.','かたちや のこった もようを ちかくで みよう。'):
       L('殻や腕の形に注目してみよう。','Look closely for the shapes of shells or arms.','からや うでの かたちを ちかくで みよう。')}</p>
      <div className="island-museum-tour-actions">
       <button type="button" className="island-primary" data-museum-tour-visit onClick={()=>{
        if(feature==='space'){stop();setWatch(false);setMode('space');}
        else exploreFromGuide(feature);
       }}>{L('この展示室へ行く','Visit this gallery','この てんじしつへ いく')}</button>
       <IslandDiningTheme kind="museum" lang={lang} enabled={sound&&!study&&guideOnShift}/>
      </div>
     </article>
    </IslandFacilityInspection>:mode==='fish-lab'?<IslandAquariumLab state={state} lang={lang} heading={labHeading} onClose={back}/>:mode==='counter'?<IslandFacilityInspection lang={lang}
     title={L('標本を寄贈する','Donate a specimen','ひょうほんを きぞうする')} back={L('展示室に戻る','Back to gallery','てんじしつに もどる')} onClose={back} action={studyAction}>
     <p>{L('持ち物から1つ寄贈すると、展示室に並びます。同じ種類は1度だけ寄贈できます。','Donate one specimen from your bag to display it. Each kind can be donated once.','もちものから ひとつ わたすと、てんじできます。おなじ しゅるいは いちどだけ。')}</p>
     <p role="status">{notice}</p>
     <ul className="island-list">{inBag.map(r=><li key={r.id}><span>{label(r.id)} × {state.inventory[r.id]}</span><button data-museum-donate={r.id} onClick={()=>onDonate(room,r.id)}>{L('寄贈する','Donate','きぞうする')}</button></li>)}</ul>
     {!inBag.length&&<p>{L('今はこの展示室に寄贈できるものがありません。','Nothing in your bag can be donated to this gallery.','この てんじしつに わたせる ものは ありません。')}</p>}
    </IslandFacilityInspection>:selected&&<IslandFacilityInspection lang={lang} title={label(selected)}
     back={L('展示室に戻る','Back to gallery','てんじしつに もどる')} onClose={back} action={studyAction}>
     <div data-museum-inspected={selected} className="island-inspected-exhibit">
     {room==='fossil'&&selectedStation&&selectedStation.ids.length>1&&<div className="island-museum-habitat-choices" role="group"
      aria-label={L('棚から標本を選ぶ','Choose a specimen from this tray','たなから ひょうほんを えらぶ')}>
      {selectedStation.ids.filter(id=>donated.has(id)).map(id=><button type="button" key={id} data-museum-fossil-choice={id} onClick={()=>setSelected(id)}
       aria-pressed={id===selected}>{label(id)}</button>)}
     </div>}
     {room==='fossil'?<><IslandFossilPreview key={selected} model={selected} label={label(selected)} observe={lang}/><p>{notes[selected as FossilId]?.[lang]??specimenObservation(selected as FossilId).detail[lang]}</p></>:<>
      {room==='sea'&&selectedStation?.id==='shore'&&!study&&donated.has('manilaClam')&&donated.has('seaStar')&&
       <IslandMuseumSeaComparison lang={lang}/>}
      <IslandFossilPreview key={selected} model={selected} label={label(selected)} habitat={room} observe={lang}/>
      {room==='sea'&&selected==='seaStar'&&donated.has(selected)&&!study&&
       <IslandMuseumObservation lang={lang} selected={state.museumSeaStarObservation} onRecord={onObserveSeaStar}/>}
      <p className="island-museum-habitat-name">{categoryIcon}{selectedStation?.label[lang]}</p>
      <p data-museum-watch-card={habitatMove(room,selected)}>{HABITAT_WATCH[habitatMove(room,selected)][lang]}</p>
      <div className="island-museum-habitat-choices">{selectedStation?.ids.filter(id=>donated.has(id)).map(id=><button key={id} onClick={()=>setSelected(id)} aria-pressed={id===selected}>{label(id)}</button>)}</div>
     </>}
     {selected!=='seaStar'&&donated.has(selected)&&<IslandMuseumSpecimenCard key={selected} id={selected} lang={lang}/>}
    </div></IslandFacilityInspection>}
   </div>}
  </div>
  <ul className="island-museum-exhibits" aria-label={L('展示一覧','Exhibit list','てんじの いちらん')}>
   {stations.flatMap(s=>s.ids.map(id=><li key={id} data-museum-exhibit={id} data-placed={donated.has(id)} data-museum-slot={s.x+','+s.z}>{donated.has(id)?label(id):'—'}{id==='seaStar'&&donated.has(id)&&state.museumSeaStarObservation&&<span data-museum-observed> · {L('観察済み','Observed','かんさつしたよ')}</span>}</li>))}
  </ul>
 </div>;
}
