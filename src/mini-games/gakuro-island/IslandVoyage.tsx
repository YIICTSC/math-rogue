import {useEffect,useMemo,useRef} from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Plane,Ship} from 'lucide-react';
import IslandStick from './IslandStick';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {voyageMap,voyageGate,LANDING,WIDTH,HEIGHT,ROUTES,type VoyageAction,type VoyageTrip,type VoyageDestination} from './islandVoyages';
import type {IslandState} from './engine';
import './islandVoyage.css';
type Lang=0|1|2;
export function IslandVoyageTicket({lang,state,destination,onSail,disabled}:{lang:Lang;state:IslandState;destination:VoyageDestination;onSail:()=>void;disabled:boolean}){
 const route=ROUTES[destination],gate=voyageGate(state,destination),Icon=route.by==='boat'?Ship:Plane;
 const action=(route.by==='boat'?['船で行く','Sail to','ふねで いく']:['飛行機で行く','Fly to','ひこうきで いく'])[lang];
 return <div className="island-voyage-ticket"><button type="button" data-voyage-depart={destination} disabled={disabled||gate!=='ready'} onClick={onSail}><Icon size={16}/>{action} · {route.name[lang]}</button>
  {gate==='used'&&<small>{['本日の便は利用済みです。','You have taken this route today.','きょうは のったよ。'][lang]}</small>}
  {state.voyages?.stamps.includes(destination)&&<small>{['訪問済み ✓','Visited ✓','ほうもんずみ ✓'][lang]}</small>}
 </div>;
}
const dirs={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]} as const;
export function IslandVoyage({avatar,lang,trip,notice,onAction,onLeave}:{avatar:IslandState['avatar'];lang:Lang;trip:VoyageTrip;notice:string;onAction:(a:VoyageAction)=>void;onLeave:()=>void}){
 const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const route=ROUTES[trip.destination],Icon=route.by==='boat'?Ship:Plane,map=useMemo(()=>voyageMap(trip),[trip.id]);
 const near=map.sites.find(s=>s.approach.x===trip.position.x&&s.approach.z===trip.position.z&&!trip.picked.includes(s.id));
 const landing=trip.position.x===LANDING.x&&trip.position.z===LANDING.z;
 const root=useRef<HTMLElement>(null),stick=useRef({x:0,z:0});
 const move=(dx:number,dz:number)=>onAction({move:{x:trip.position.x+dx,z:trip.position.z+dz}});
 const commands=useRef({move,near,onAction});commands.current={move,near,onAction};
 useEffect(()=>{
  root.current?.focus();
  const key=(e:KeyboardEvent)=>{if(e.altKey||e.ctrlKey||e.metaKey||document.hidden)return;const direction=dirs[e.code as keyof typeof dirs];
   if(direction){e.preventDefault();commands.current.move(...direction);}
   if(e.code==='KeyE'&&!e.repeat&&commands.current.near){e.preventDefault();commands.current.onAction({gather:commands.current.near.id});}
  };
  const timer=window.setInterval(()=>{const {x,z}=stick.current;if(document.hidden||Math.max(Math.abs(x),Math.abs(z))<.25)return;
   if(Math.abs(x)>Math.abs(z))commands.current.move(Math.sign(x),0);else commands.current.move(0,Math.sign(z));},145);
  window.addEventListener('keydown',key);
  return()=>{clearInterval(timer);window.removeEventListener('keydown',key);};
 },[]);
 return <section ref={root} tabIndex={-1} className="island-voyage" data-island-voyage={trip.destination} data-voyage-position={`${trip.position.x},${trip.position.z}`} data-voyage-picked={trip.picked.length} aria-label={route.name[lang]}>
  <header><h2><Icon/> {route.name[lang]}</h2><button onClick={onLeave}>{L('保存してタイトルへ','Save and go to title','ほぞんして タイトルへ')}</button></header>
  <div className="island-voyage-body">
   <svg role="img" viewBox={`-.5 -.5 ${WIDTH} ${HEIGHT}`} aria-label={route.name[lang]}>
    {map.tiles.map((t,i)=><rect key={i} x={i%WIDTH-.5} y={Math.floor(i/WIDTH)-.5} width={1.005} height={1.005} fill={route.palette[t]}/>)}
    {map.tiles.map((t,i)=>t===0&&i%4===0&&<path key={i} d={`M${i%WIDTH-.22} ${Math.floor(i/WIDTH)}q.22 -.17 .47 0`} fill="none" stroke="#ffffff7a" strokeWidth=".047"/>)}
    <text x="6" y="9.2" textAnchor="middle" fontSize=".68">{route.by==='boat'?'⛴':'✈'}</text>
    {map.sites.map(site=><g key={site.id} transform={`translate(${site.at.x} ${site.at.z})`} data-voyage-site={site.id} data-voyage-approach={`${site.approach.x},${site.approach.z}`}>
     <circle r=".28" fill={trip.picked.includes(site.id)?'#bbae9c':route.by==='plane'?'#315987':'#aa523a'} stroke="#fff" strokeWidth=".043"/><text y=".125" textAnchor="middle" fontSize=".34" fill="#fff">{trip.picked.includes(site.id)?'✓':route.by==='plane'?'❄':'◈'}</text>
    </g>)}
    <IslandIndoorMarker avatar={avatar} lang={lang} x={trip.position.x} z={trip.position.z} scale={.035}/>
   </svg>
   <aside aria-label={L('旅の操作','Voyage controls','たびの そうさ')}><strong>{route.label[lang]} {trip.picked.length}/{map.sites.length}</strong>
    <p>{L('目印の南で採集できます。帰りは南の乗り場へ。','Gather from one step south of a marker. Return to the landing to go home.','めじるしの みなみで あつめよう。かえりは みなみの のりばへ。')}</p>
    <IslandStick disabled={false} label={L('移動スティック','Movement stick','いどう スティック')} onVector={(x,z)=>{stick.current={x,z};}}/>
    <div className="island-voyage-dpad">
     {([[0,-1,ArrowUp,L('北へ','Step north','きたへ')],[-1,0,ArrowLeft,L('西へ','Step west','にしへ')],[0,1,ArrowDown,L('南へ','Step south','みなみへ')],[1,0,ArrowRight,L('東へ','Step east','ひがしへ')]] as const).map(([x,z,D,name])=><button key={name} aria-label={name} onClick={()=>move(x,z)}><D size={18}/></button>)}
    </div>
    <button disabled={!near} data-voyage-gather onClick={()=>near&&onAction({gather:near.id})}>{L('目印を調べる','Inspect marker','めじるしを しらべる')}</button>
    <button disabled={!landing} data-voyage-return onClick={()=>onAction({return:true})}>{L('本島へ帰る','Return home','ほんとうへ かえる')}</button>
    {notice&&<p role="status">{notice}</p>}
   </aside>
  </div>
 </section>;
}
