import {IslandVoyageSpecialtyArt} from './IslandVoyageSpecialtyArt';
import {voyageSpecialty} from './islandVoyageSpecialties';
import {voyageItemLabel} from './islandVoyageItems';
import {designatedLandmarks} from './islandVoyageLandmarks';
import {IslandVoyageLandmarkArt} from './IslandVoyageLandmarkArt';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Plane,Ship} from 'lucide-react';
import IslandStick from './IslandStick';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {voyageMap,voyageActors,voyageGate,LANDING,WIDTH,HEIGHT,ROUTES,DESTINATIONS,type VoyageAction,type VoyageTrip,type VoyageDestination} from './islandVoyages';
import type {IslandState} from './engine';
import {nearbyVoyageActor,voyageBand,voyageWildlifeNames} from './islandVoyageLife';
import './islandVoyage.css';
type Lang=0|1|2;
export function IslandVoyageBoard({lang,state,transport,onSail,disabled}:{lang:Lang;state:IslandState;transport:'boat'|'plane';onSail:(d:VoyageDestination)=>void;disabled:boolean}){
 const ids=DESTINATIONS.filter(d=>ROUTES[d].by===transport);
 const [selected,select]=useState<VoyageDestination>(ids[0]);
 const caption=['行き先を選ぶ','Choose destination','いきさきを えらぶ'][lang];
 return <><label className="island-voyage-select">{caption}<select aria-label={caption} value={selected} onChange={event=>{const id=ids.find(d=>d===event.target.value);if(id)select(id);}} disabled={disabled}>
  {ids.map(id=><option value={id} key={id}>{ROUTES[id].name[lang]}{state.voyages?.stamps.includes(id)?' ✓':''}</option>)}
 </select></label><IslandVoyageTicket lang={lang} state={state} destination={selected} onSail={()=>onSail(selected)} disabled={disabled}/></>;
}
function IslandVoyageTicket({lang,state,destination,onSail,disabled}:{lang:Lang;state:IslandState;destination:VoyageDestination;onSail:()=>void;disabled:boolean}){
 const route=ROUTES[destination],gate=voyageGate(state,destination),Icon=route.by==='boat'?Ship:Plane;
 const action=(route.by==='boat'?['船で行く','Sail to','ふねで いく']:['飛行機で行く','Fly to','ひこうきで いく'])[lang];
 return <div className="island-voyage-ticket"><button type="button" data-voyage-depart={destination} disabled={disabled||gate!=='ready'} onClick={onSail}><Icon size={16}/>{action} · {route.name[lang]}</button>
  {gate==='used'&&<small>{['本日の便は利用済みです。','You have taken this route today.','きょうは のったよ。'][lang]}</small>}
  {designatedLandmarks(destination).length>0&&<small>{['現地調査：目印を調べて、限定の記念品を集めよう。','Field survey: study the landmarks for a limited keepsake.','めじるしを しらべて、きねんひんを あつめよう。'][lang]}</small>}
  {state.voyages?.stamps.includes(destination)&&<small>{['訪問済み ✓','Visited ✓','ほうもんずみ ✓'][lang]}</small>}
 </div>;
}
const dirs={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]} as const;
export function IslandVoyage({avatar,lang,trip,hour,lowQuality,notice,onAction,onLeave}:{avatar:IslandState['avatar'];lang:Lang;trip:VoyageTrip;hour:number;lowQuality:boolean;notice:string;onAction:(a:VoyageAction)=>void;onLeave:()=>void}){
 const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const route=ROUTES[trip.destination],Icon=route.by==='boat'?Ship:Plane,map=useMemo(()=>voyageMap(trip),[trip.id]);
 const [tick,setTick]=useState(0),[reduced,setReduced]=useState(false),[talk,setTalk]=useState(false),[survey,setSurvey]=useState<string>(),[wrong,setWrong]=useState(false);
 const habitat=useMemo(()=>voyageActors(trip,map),[trip.id,map]);
 const actors=habitat(hour,tick,reduced),guide=nearbyVoyageActor(trip.position,actors,'resident'),wild=nearbyVoyageActor(trip.position,actors,'wild');
 const stage=useRef<HTMLDivElement>(null),view=useRef<ReturnType<typeof import('./islandVoyageScene').createVoyageScene>|null>(null);
 const [render3d,setRender3d]=useState(false),liveFrame=useRef({trip,actors,hour});liveFrame.current={trip,actors,hour};
 useEffect(()=>{
  const host=stage.current;
  if(lowQuality||!host)return;
  let disposed=false;setRender3d(false);
  const fallback=()=>{if(!disposed){view.current=null;setRender3d(false);}};
  void import('./islandVoyageScene').then(({createVoyageScene})=>{
   if(disposed)return;
   view.current=createVoyageScene(host,liveFrame.current,avatar,fallback);setRender3d(true);
  }).catch(fallback);
  return()=>{disposed=true;view.current?.dispose();view.current=null;};
 },[trip.id,avatar,lowQuality]);
 useEffect(()=>{view.current?.update({trip,actors,hour});},[trip,actors,hour]);
 const spotted=wild&&trip.seen?.includes(wild.id);
 const band=voyageBand(hour);
 const light={dawn:['朝焼け','Dawn','あさやけ'],day:['昼','Day','ひる'],dusk:['夕暮れ','Dusk','ゆうぐれ'],night:['夜','Night','よる']}[band][lang];
 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const change=()=>setReduced(preference.matches);change();preference.addEventListener('change',change);
  const start=performance.now();const timer=window.setInterval(()=>{if(!document.hidden)setTick(((performance.now()-start)/1000)%86400);},125);
  return()=>{clearInterval(timer);preference.removeEventListener('change',change);};
 },[trip.id]);
 const near=map.sites.find(s=>s.approach.x===trip.position.x&&s.approach.z===trip.position.z&&!trip.picked.includes(s.id));
 const landmark=map.landmarks.find(m=>m.approach.x===trip.position.x&&m.approach.z===trip.position.z);
 const opened=landmark?.id===survey?landmark:undefined;
 const recorded=Boolean(opened&&trip.inspected?.includes(opened.id));
 const showSurvey=()=>{if(landmark){setWrong(false);setSurvey(landmark.id);}};
 const profile=voyageSpecialty(trip.destination),specimen=map.specialty;
 const hasSpecimen=Boolean(specimen&&trip.picked.includes(specimen.id));
 const canTakeSpecimen=Boolean(specimen&&!hasSpecimen&&specimen.approach.x===trip.position.x&&specimen.approach.z===trip.position.z);
 const specimenLabel=specimen?voyageItemLabel(specimen.item,lang):undefined;
 const landing=trip.position.x===LANDING.x&&trip.position.z===LANDING.z;
 const root=useRef<HTMLElement>(null),stick=useRef({x:0,z:0});
 const move=(dx:number,dz:number)=>onAction({move:{x:trip.position.x+dx,z:trip.position.z+dz}});
 const commands=useRef({move,near,onAction,opened,landmark,showSurvey,specimen,canTakeSpecimen});commands.current={move,near,onAction,opened,landmark,showSurvey,specimen,canTakeSpecimen};
 useEffect(()=>{
  root.current?.focus();
  const key=(e:KeyboardEvent)=>{if(e.altKey||e.ctrlKey||e.metaKey||document.hidden)return;const {opened,landmark,showSurvey,specimen,canTakeSpecimen}=commands.current;
   if(opened){if(e.code==='Escape'){e.preventDefault();setSurvey(undefined);}return;}
   const direction=dirs[e.code as keyof typeof dirs];
   if(direction){e.preventDefault();commands.current.move(direction[0],direction[1]);}
   if(e.code==='KeyE'&&!e.repeat&&landmark){e.preventDefault();showSurvey();return;}
   if(e.code==='KeyE'&&!e.repeat&&canTakeSpecimen&&specimen){e.preventDefault();commands.current.onAction({gather:specimen.id});return;}
   if(e.code==='KeyE'&&!e.repeat&&commands.current.near){e.preventDefault();commands.current.onAction({gather:commands.current.near.id});}
  };
  const timer=window.setInterval(()=>{const {x,z}=stick.current;if(document.hidden||commands.current.opened||Math.max(Math.abs(x),Math.abs(z))<.25)return;
   if(Math.abs(x)>Math.abs(z))commands.current.move(Math.sign(x),0);else commands.current.move(0,Math.sign(z));},145);
  window.addEventListener('keydown',key);
  return()=>{clearInterval(timer);window.removeEventListener('keydown',key);};
 },[]);
 return <section ref={root} tabIndex={-1} className="island-voyage" data-island-voyage={trip.destination} data-voyage-position={`${trip.position.x},${trip.position.z}`} data-voyage-picked={trip.picked.length} aria-label={route.name[lang]} data-voyage-light={band}>
  <header><h2><Icon/> {route.name[lang]} <small>{light} · {String(hour).padStart(2,'0')}:00</small></h2><button onClick={onLeave}>{L('保存してタイトルへ','Save and go to title','ほぞんして タイトルへ')}</button></header>
  <div className="island-voyage-body">
   <div className="island-voyage-stage" data-voyage-renderer={render3d&&!lowQuality?'webgl':'2d'}>
   <svg role="img" data-background={render3d&&!lowQuality} viewBox={`-.5 -.5 ${WIDTH} ${HEIGHT}`} aria-label={route.name[lang]}>
    {map.tiles.map((t,i)=><rect key={i} x={i%WIDTH-.5} y={Math.floor(i/WIDTH)-.5} width={1.005} height={1.005} fill={route.palette[t]}/>)}
    {map.tiles.map((t,i)=>t===0&&i%4===0&&<path key={i} d={`M${i%WIDTH-.22} ${Math.floor(i/WIDTH)}q.22 -.17 .47 0`} fill="none" stroke="#ffffff7a" strokeWidth=".047"/>)}
    <text x="6" y="9.2" textAnchor="middle" fontSize=".68">{route.by==='boat'?'⛴':'✈'}</text>
    {map.sites.map(site=><g key={site.id} transform={`translate(${site.at.x} ${site.at.z})`} data-voyage-site={site.id} data-voyage-approach={`${site.approach.x},${site.approach.z}`}>
     <circle r=".28" fill={trip.picked.includes(site.id)?'#bbae9c':route.by==='plane'?'#315987':'#aa523a'} stroke="#fff" strokeWidth=".043"/><text y=".125" textAnchor="middle" fontSize=".34" fill="#fff">{trip.picked.includes(site.id)?'✓':route.by==='plane'?'❄':'◈'}</text>
    </g>)}
    {map.landmarks.map(mark=><g key={mark.id} transform={`translate(${mark.at.x} ${mark.at.z})`} data-voyage-landmark={mark.id} data-voyage-approach={`${mark.approach.x},${mark.approach.z}`}>
     <title>{mark.name[lang]}</title><IslandVoyageLandmarkArt kind={mark.kind}/>
     <circle cx=".56" cy="-.49" r=".19" fill={trip.inspected?.includes(mark.id)?'#426d50':'#8c632e'} stroke="#fff4cd" strokeWidth=".033"/>
     <text x=".56" y="-.425" textAnchor="middle" fill="#fff" fontSize=".19">{trip.inspected?.includes(mark.id)?'✓':'!'}</text>
    </g>)}
    {specimen&&<g transform={`translate(${specimen.at.x} ${specimen.at.z})`} data-voyage-specialty={specimen.id} data-voyage-approach={`${specimen.approach.x},${specimen.approach.z}`}>
     <title>{specimenLabel}</title><IslandVoyageSpecialtyArt kind={specimen.kind} picked={hasSpecimen}/>
    </g>}
    {band==='night'&&<rect x="-.5" y="-.5" width={WIDTH} height={HEIGHT} fill="#172944" fillOpacity=".42"/>}
    {band==='dusk'&&<rect x="-.5" y="-.5" width={WIDTH} height={HEIGHT} fill="#d4866c" fillOpacity=".22"/>}
    {actors.map(actor=><g key={actor.id} transform={`translate(${actor.position.x} ${actor.position.z})`} data-voyage-actor={actor.id} data-voyage-moving={actor.moving}>
     <title>{actor.kind==='resident'&&profile?profile.host[lang]:actor.names[lang]}</title><ellipse cy=".18" rx=".26" ry=".105" fill="#1a2f3f66"/>
     {actor.kind==='resident'?<><ellipse rx=".24" ry=".26" fill={actor.style[0]} stroke="#fff4c6" strokeWidth=".045"/><circle cy="-.24" r=".15" fill={actor.style[1]}/><text y=".12" textAnchor="middle" fontSize=".23" fill="#fff">i</text></>:
      <><ellipse rx={actor.kind==='crab'?.27:.187} ry=".145" fill={actor.style[0]} stroke={actor.style[1]} strokeWidth=".045"/><ellipse cy="-.13" rx=".106" ry={actor.kind==='hare'?.19:.10} fill={actor.style[1]}/><circle cx=".06" cy="-.03" r=".025" fill="#292837"/></>}
    </g>)}
    <IslandIndoorMarker avatar={avatar} lang={lang} x={trip.position.x} z={trip.position.z} scale={.035}/>
   </svg><div ref={stage} className="island-voyage-canvas" data-visible={render3d&&!lowQuality} aria-hidden="true"/>
   {opened&&<section className="island-voyage-survey" role="dialog" aria-label={opened.name[lang]} data-voyage-survey={opened.id}>
    <header><h3>{opened.name[lang]}</h3><button type="button" onClick={()=>setSurvey(undefined)}>{L('閉じる','Close','とじる')}</button></header>
    <svg viewBox="-.8 -.66 1.6 1.32" aria-hidden="true"><IslandVoyageLandmarkArt kind={opened.kind}/></svg>
    {recorded?<p data-voyage-field-result="recorded">{opened.note[lang]}</p>:<>
     <p>{opened.prompt[lang]}</p><div>{opened.options.map((option,i)=><button type="button" key={i} data-voyage-answer={i} onClick={()=>{
      setWrong(i!==opened.answer);if(i===opened.answer)onAction({inspect:opened.id,answer:i});
     }}>{option[lang]}</button>)}</div>
     {wrong&&<p role="status">{L('目印の形や向きをもう一度見てみよう。','Have another look at the landmark.','かたちや むきを もういちど みよう。')}</p>}
    </>}
   </section>}</div>
   <aside aria-label={L('旅の操作','Voyage controls','たびの そうさ')}><strong>{route.label[lang]} {trip.picked.length-(hasSpecimen?1:0)}/{map.sites.length}</strong>
    <p>{L('目印の南で採集できます。帰りは南の乗り場へ。','Gather from one step south of a marker. Return to the landing to go home.','めじるしの みなみで あつめよう。かえりは みなみの のりばへ。')}</p>
    <IslandStick disabled={Boolean(opened)} label={L('移動スティック','Movement stick','いどう スティック')} onVector={(x,z)=>{stick.current={x,z};}}/>
    <div className="island-voyage-dpad">
     {([[0,-1,ArrowUp,L('北へ','Step north','きたへ')],[-1,0,ArrowLeft,L('西へ','Step west','にしへ')],[0,1,ArrowDown,L('南へ','Step south','みなみへ')],[1,0,ArrowRight,L('東へ','Step east','ひがしへ')]] as const).map(([x,z,D,name])=><button key={name} aria-label={name} disabled={Boolean(opened)} onClick={()=>move(x,z)}><D size={18}/></button>)}
    </div>
    {map.landmarks.length>0&&<button data-voyage-study disabled={!landmark||Boolean(opened)} onClick={showSurvey}>{L('地形を調べる','Survey landmark','ちけいを しらべる')} {trip.inspected?.length??0}/{map.landmarks.length}</button>}
    <button disabled={!near||Boolean(opened)} data-voyage-gather onClick={()=>near&&onAction({gather:near.id})}>{L('目印を調べる','Inspect marker','めじるしを しらべる')}</button>
    {specimen&&<button data-voyage-special-gather disabled={!canTakeSpecimen||Boolean(opened)} onClick={()=>onAction({gather:specimen.id})}>
     {specimenLabel} · {hasSpecimen?L('旅の荷物にあり','In your cargo','たびの にもつに ある'):L('拾う','Collect','ひろう')}
    </button>}
    <button disabled={!landing||Boolean(opened)} data-voyage-return onClick={()=>onAction({return:true})}>{L('本島へ帰る','Return home','ほんとうへ かえる')}</button>
    <button disabled={!wild||Boolean(spotted)||Boolean(opened)} data-voyage-observe onClick={()=>wild&&onAction({observe:wild.id,tick,reduced})}>{wild?wild.names[lang]+' · '+(spotted?L('記録済み','Recorded','きろくずみ'):L('観察する','Observe','かんさつ')):L('生き物を探す','Look for wildlife','いきものを さがす')}</button>
    <button disabled={!guide} onClick={()=>setTalk(t=>!t)} aria-expanded={Boolean(guide&&talk)}>{profile?profile.host[lang]:L('案内人に話す','Talk to the guide','あんないにんに はなす')}</button>
    {guide&&talk&&(profile?<><p data-voyage-host-tip>{trip.hostChecked?profile.recorded[lang]:profile.tip[lang]}</p>
     {hasSpecimen&&!trip.hostChecked&&<button data-voyage-host-check disabled={Boolean(opened)} onClick={()=>onAction({hostCheck:true,tick,reduced})}>{profile.request[lang]}</button>}
    </>:<p>{guide.names[lang]}。{L('浜の生き物は、時間帯で姿を変えるよ。','Wildlife changes with the time of day.','いきものは じかんで かわるよ。')}</p>)}
    {trip.seen?.length?<p data-voyage-journal>{L('この旅の観察','Observations this trip','この たびの かんさつ')}: {trip.seen.map(id=>voyageWildlifeNames(trip.destination,id)?.[lang]).filter(Boolean).join(' · ')}</p>:null}
    {notice&&<p role="status">{notice}</p>}
   </aside>
  </div>
 </section>;
}
