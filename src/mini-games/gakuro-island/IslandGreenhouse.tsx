import type {IslandReward} from './islandActionFeedback';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useMemo,useRef,useState} from 'react';
import {BookOpen,DoorOpen,Sprout} from 'lucide-react';
import type {IslandPoint,IslandState} from './engine';
import {getConditions} from './engine';
import {IslandFarmPanel,type FarmPanelCrop} from './IslandFarmPanel';
import IslandStick from './IslandStick';
import {IslandGreenhouseView} from './IslandGreenhouseView';
import {greenhousePlots} from './greenhouseActions';
import {GREENHOUSE_COST,GREENHOUSE_ENTRY,greenhouseNearby,greenhouseWalkable,type GreenhouseBedId} from './islandGreenhouseData';
import type {BedAction} from './farmBed';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import './islandGreenhouse.css';

type Props={reward?:IslandReward;state:IslandState;lang:0|1|2;crops:readonly FarmPanelCrop[];notice:string;paused:boolean;lowQuality:boolean;
 onBuild:()=>void;onUse:(pos:IslandPoint,id:GreenhouseBedId,action:BedAction)=>void;onStudy:()=>void;onLeave:()=>void};
const input:Record<string,readonly [number,number]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]};
const directions=[
 {id:'north-west',label:['北西','Northwest','ほくせい']},
 {id:'north-east',label:['北東','Northeast','ほくとう']},
 {id:'south-west',label:['南西','Southwest','なんせい']},
 {id:'south-east',label:['南東','Southeast','なんとう']},
] as const;
export function IslandGreenhouse({state,lang,crops,notice,paused,lowQuality,onBuild,onUse,onStudy,onLeave,reward}:Props){

 const exitThroughDoor=useIslandIndoorDoor(GREENHOUSE_ENTRY); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [confirm,setConfirm]=useState(false),[bed,setBed]=useState<GreenhouseBedId>();
 const [position,setPosition]=useState<IslandPoint>(GREENHOUSE_ENTRY);
 const live=useRef<IslandPoint>(GREENHOUSE_ENTRY),stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const walkHeading=useRef<HTMLHeadingElement>(null),lastBedButton=useRef<HTMLButtonElement|null>(null);
 const entranceOpen=!!state.greenhouse;
 const day=getConditions(state).day;
 const plots=useMemo(()=>greenhousePlots(state),[state.greenhouse,day]);
 const nearby=greenhouseNearby(movementCell(position)),active=plots.find(p=>p.id===bed);
 const reset=()=>{held.current.clear();stick.current={x:0,z:0};};
 const pickup=(id:GreenhouseBedId)=>{reset();setBed(id);};
 const backToAisle=()=>{
  reset();setBed(undefined);
  requestAnimationFrame(()=>{if(lastBedButton.current?.isConnected)lastBedButton.current.focus();else walkHeading.current?.focus();});
 };
 const move=(dx:number,dz:number)=>{
  if(exitThroughDoor(live.current,dx,dz))return;const next=sweepFreeMovement(live.current,dx,dz,greenhouseWalkable);
  if(next!==live.current){live.current=next;setPosition(next);}
 };
 useEffect(()=>{
  if(!entranceOpen||paused||bed){reset();return;}
  let frame=0,prev=performance.now();
  const down=(e:KeyboardEvent)=>{
   if(e.metaKey||e.altKey||e.ctrlKey||e.target instanceof HTMLElement&&e.target.closest('input,textarea,select'))return;
   if(e.code==='KeyE'&&!e.repeat){
    const [nearest]=greenhouseNearby(movementCell(live.current));
    if(nearest){e.preventDefault();pickup(nearest.id);}
    return;
   }
   const direction=input[e.code];if(!direction)return;
   e.preventDefault();
   if(e.code.startsWith('Arrow')){if(!e.repeat)move(...direction);}
   else held.current.add(e.code);
  };
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  const step=(time:number)=>{
   const dt=Math.min(.04,Math.max(0,(time-prev)/1000));prev=time;
   if(!document.hidden){
    let {x,z}=stick.current;
    for(const code of held.current){x+=input[code][0];z+=input[code][1];}
    const v=limitMoveVector(x,z);
    if(v.x||v.z)move(v.x*dt*4.6,v.z*dt*4.6);
   }else reset();
   frame=requestAnimationFrame(step);
  };
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',reset);frame=requestAnimationFrame(step);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',reset);cancelAnimationFrame(frame);reset();};
 },[entranceOpen,paused,bed]);
 const labels=Object.fromEntries(directions.map(x=>[x.id,x.label[lang]]));
 const plantAction=(action:BedAction)=>{
  if(!bed||paused)return;onUse(movementCell(live.current),bed,action);
 };
 return <section className="island-greenhouse" data-island-greenhouse={entranceOpen?'open':'locked'}
  data-greenhouse-position={position.x.toFixed(2)+','+position.z.toFixed(2)} data-greenhouse-cell={[movementCell(position).x,movementCell(position).z].join(',')}
  onKeyDown={e=>{if(e.key==='Escape'&&active&&!paused){e.stopPropagation();e.preventDefault();backToAisle();}}}>
  <div className="island-greenhouse-top"><h3 ref={walkHeading} tabIndex={-1}>{L('案内所の温室','Guide hall greenhouse','あんないじょの おんしつ')}</h3>
   <button type="button" data-greenhouse-leave onClick={onLeave}><DoorOpen size={16}/>{L('温室の外へ','Leave greenhouse','おんしつの そとへ')}</button>
   <button type="button" disabled={paused} data-greenhouse-study onClick={onStudy}><BookOpen size={16}/>{L('問題','Study','もんだい')}</button>
  </div>
  {!entranceOpen?<>
   <p>{L('案内所に4区画の温室を増築できます。外の畑には触れず、室内で種まきと水やりができます。雨でも室内は自分で水をやります。',
    'Add a greenhouse wing to the guide hall. Four indoor beds are separate from the outdoor garden and need you to water them, even when it rains.',
    'あんないじょに 4つの はたけが ある おんしつを つくれるよ。そとの はたけは そのまま。あめの ひも、おんしつでは みずを あげよう。')}</p>
   <dl className="island-greenhouse-cost">
    <div><dt>{L('木材','Wood','もくざい')}</dt><dd>{state.inventory.wood}/{GREENHOUSE_COST.wood}</dd></div>
    <div><dt>{L('石','Stone','いし')}</dt><dd>{state.inventory.stone}/{GREENHOUSE_COST.stone}</dd></div>
    <div><dt>{L('島コイン','Island coins','しまコイン')}</dt><dd>{state.coins}/{GREENHOUSE_COST.coins}</dd></div>
    <div><dt>{L('エネルギー','Energy','エネルギー')}</dt><dd>{state.energy}/{GREENHOUSE_COST.energy}</dd></div>
   </dl>
   {confirm?<div className="island-path-tools">
    <button type="button" className="island-primary" disabled={paused} data-greenhouse-confirm onClick={onBuild}>{L('材料を使って建てる','Use materials and build','ざいりょうを つかって たてる')}</button>
    <button type="button" onClick={()=>setConfirm(false)} data-greenhouse-cancel>{L('やめる','Cancel','やめる')}</button>
   </div>:<button type="button" disabled={paused} data-greenhouse-request onClick={()=>setConfirm(true)}>{L('温室をつくる','Build a greenhouse','おんしつを つくる')}</button>}
   <p role="status">{notice}</p>
  </>:<>
   <IslandGreenhouseView reward={reward} avatar={state.avatar} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} lang={lang} position={position} plots={plots} lowQuality={lowQuality} label={L('ガラス窓のある温室と室内の畑','Indoor greenhouse with four growing beds','ガラスまどの おんしつと 4つの はたけ')}/>
   <div className="island-greenhouse-beds" role="list" aria-label={L('温室の栽培区画','Greenhouse beds','おんしつの はたけ')}>
    {plots.map(p=><span role="listitem" key={p.id} data-greenhouse-bed={p.id} data-growth-stage={p.stage}>
     <Sprout size={14} aria-hidden="true"/>{labels[p.id]} · {crops.find(c=>c.id===p.crop)?.label[lang]??L('空き','Empty','あき')}
    </span>)}
   </div>
   {active?<div className="island-greenhouse-tending">
    <button type="button" data-greenhouse-back-walk className="island-greenhouse-back" onClick={backToAisle}>{L('通路に戻る','Return to the aisle','つうろへ もどる')}</button>
    <IslandFarmPanel plot={active} lang={lang} crops={crops} growth={active.waterings} notice={notice} hasCan={state.inventory.wateringCan>0}
     onSow={crop=>plantAction({kind:'sow',crop})} onWater={()=>plantAction({kind:'water'})} onHarvest={()=>plantAction({kind:'harvest'})}/>
   </div>:<div className="island-greenhouse-floor">
    <IslandStick label={L('温室の移動','Greenhouse movement','おんしつの いどう')} disabled={paused} onVector={(x,z)=>{stick.current={x,z};}}/>
    <div>
     <p>{L('矢印・WASD・スティックで、畑の隣まで歩こう。','Use arrows, WASD or the stick to walk to a bed.','やじるし・WASD・スティックで はたけの となりへ いこう。')}</p>
     {nearby.map(p=><button key={p.id} type="button" data-greenhouse-tend={p.id} disabled={paused}
       onClick={e=>{lastBedButton.current=e.currentTarget;pickup(p.id);}}>
       {labels[p.id]} · {L('畑をみる','Tend bed','はたけを みる')}
     </button>)}
     <p role="status">{notice}</p>
    </div>
   </div>}
  </>}
 </section>;
}
