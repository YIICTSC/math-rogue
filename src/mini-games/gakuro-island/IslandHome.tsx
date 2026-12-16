import {INDOOR_FURNITURE,isIndoorFurniture} from './islandIndoorFurniture';
import {FESTIVAL_FURNITURE,isFestivalFurniture} from './islandFestivalFurniture';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Armchair,BedSingle,BookOpen,Footprints,Hammer,Lamp,LogOut,RotateCw,Table2} from 'lucide-react';
import type {IslandPoint,IslandState,Item} from './engine';
import {HOME_BED_ITEM,HOME_ITEMS,homeRoom,homeFurniture,homeFurnitureAt,walkInHome,type HomeItem,type HomeSession} from './home';
import {limitMoveVector,movementCell} from './freeMovement';
import IslandStick from './IslandStick';
import {IslandHomeView} from './IslandHomeView';
import './islandHome.css';
import {HomeDesignPanel,HomeDesignStamp} from './IslandHomeDesign';
import {homeDesignKey,loadHomeDesigns,updateHomeDesigns,type HomeDesignAction,type HomeDesignRecord,type HomeDesignResult} from './islandHomeDesignData';
import {HOME_DINING_TABLE,tableMealParts} from './homeLayout';
import {adjacentDiningTables,type DiningAction} from './islandHomeDiningActions';
import {IslandHomeDining} from './IslandHomeDining';
import {islandAvatar,islandHeroName} from './islandHeroes';
import {IslandIndoorPortrait} from './islandIndoorAvatar';

const steps:Record<string,readonly [number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
type Props={state:IslandState;session:HomeSession;lang:0|1|2;lowQuality:boolean;study:boolean;notice:string;itemName:(item:Item)=>string;onMove:(session:HomeSession)=>void;onPlace:(item:HomeItem,p:IslandPoint)=>void;onRotate:(p:IslandPoint)=>void;onRemove:(p:IslandPoint)=>void;onExit:()=>void;onStudy:()=>void;onDining:(p:IslandPoint,action:DiningAction)=>boolean};
export function IslandHome({state,session,lang,lowQuality,study,notice,itemName,onMove,onPlace,onRotate,onRemove,onExit,onStudy,onDining}:Props){
 const [selected,setSelected]=useState<IslandPoint>({x:1,z:2});
 const [mode,setMode]=useState<'walk'|'build'>('walk');
 const [viewReady,setViewReady]=useState(false);
 const readDecor=(identity:IslandState):HomeDesignRecord=>{
  try{return loadHomeDesigns(window.localStorage,identity);}catch{return {code:'unavailable',raw:null,designs:{}};}
 };
 const decorKey=homeDesignKey(state);
 const [decor,setDecor]=useState(()=>({key:decorKey,record:readDecor(state)}));
 const [decorNotice,setDecorNotice]=useState<HomeDesignResult['code']>();
 const decorRecord=decor.key===decorKey?decor.record:readDecor(state);
 const designs=decorRecord.designs;
 const changeDecor=(action:HomeDesignAction)=>{
  if(mode!=='build'||study)return;
  let result:HomeDesignResult;
  try{result=updateHomeDesigns(window.localStorage,state,decorRecord.raw,action);}catch{result={code:'save-failed'};}
  setDecorNotice(result.code);
  if('record' in result)setDecor({key:decorKey,record:result.record});
 };
 const L=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const room=homeRoom(state),objects=useMemo(()=>homeFurniture(state),[state.homeFurnishings]),focused=homeFurnitureAt(state,selected.x,selected.z);
 const exitThroughDoor=useIslandIndoorDoor(room.door,onExit);
 const pressed=useRef(new Set<keyof typeof steps>()),stick=useRef({x:0,z:0}),live=useRef({state,session,onMove});
 live.current={state,session,onMove};
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 const switchMode=(next:typeof mode)=>{stop();setMode(next);};
 useEffect(()=>{
  if(mode!=='walk'||study)return;
  const key=(e:KeyboardEvent)=>{
   if(!Object.hasOwn(steps,e.code)||e.altKey||e.ctrlKey||e.metaKey||
      (e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable=true]')))return;
   e.preventDefault();
   if(!e.repeat)pressed.current.add(e.code);
  };
  const release=(e:KeyboardEvent)=>{pressed.current.delete(e.code);};
  let frame=0,last=performance.now();
  const tick=(now:number)=>{
   const delta=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
   let {x,z}=stick.current,keysX=0,keysZ=0;
   for(const code of pressed.current){const step=steps[code];keysX+=step[0];keysZ+=step[1];}
   // Holding both W and Up is one direction, not extra speed.
   const dir=limitMoveVector(x+Math.sign(keysX),z+Math.sign(keysZ));
   if(dir.x||dir.z){
    const current=live.current,dx=dir.x*delta*3.2,dz=dir.z*delta*3.2;
    if(exitThroughDoor(current.session.position,dx,dz))return;
    const next=walkInHome(current.state,current.session,dx,dz);
    if(next!==current.session){live.current={...current,session:next};current.onMove(next);}
   }
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
  window.addEventListener('keydown',key);window.addEventListener('keyup',release);window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);
  return()=>{cancelAnimationFrame(frame);stop();window.removeEventListener('keydown',key);window.removeEventListener('keyup',release);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);};
 },[mode,study]);
 const build=mode==='build',cell=movementCell(session.position);
 const nearby=build||study||!objects.some(f=>f.item===HOME_DINING_TABLE)?[]:adjacentDiningTables(state,session);
 const roomLabel=L('室内','Room','へや'),avatar=islandAvatar(state.avatar);
 const hero=avatar==='islander'?undefined:islandHeroName(avatar,lang);
 const furnitureIcon=(item:HomeItem)=>isIndoorFurniture(item)?<span aria-hidden="true">{INDOOR_FURNITURE[item].icon}</span>:isFestivalFurniture(item)?<span aria-hidden="true">{FESTIVAL_FURNITURE[item].icon}</span>:item==='bench'?<Armchair size={15}/>:item==='lantern'?<Lamp size={15}/>:item===HOME_BED_ITEM?<BedSingle size={15}/>:<Table2 size={15}/>;
 return <div className="island-home" data-home-mode={mode} data-island-home-position={cell.x+','+cell.z} data-island-home-pose={session.position.x.toFixed(4)+','+session.position.z.toFixed(4)} data-island-home-placed={objects.length} data-island-home-level={room.level} data-island-home-character={avatar}>
  <nav className="island-home-modes" aria-label={L('室内の操作モード','Room mode','へやの そうさ')}>
   <button type="button" aria-pressed={!build} onClick={()=>switchMode('walk')}><Footprints size={16}/>{L('室内を歩く','Walk','へやを あるく')}</button>
   <button type="button" aria-pressed={build} onClick={()=>switchMode('build')}><Hammer size={16}/>{L('ビルド','Build','ビルド')}</button>
   {hero&&<span className="island-home-character" data-island-home-character-name><IslandIndoorPortrait avatar={avatar} lang={lang} className="island-home-character-photo"/>{hero}</span>}
  </nav>
  <details className="island-home-help island-hud-help"><summary>{L('操作','Controls','そうさ')}</summary><p>{build?L('マスを選んで家具を置いたり、向きを変えたりできます。','Select a tile to place or rotate furniture.','マスを えらんで、かぐを おいたり まわしたり できるよ。'):L('スティック・WASD・矢印キーで歩けます。','Move with the stick, WASD, or arrow keys.','スティック・WASD・やじるしで あるけるよ。')}</p></details>
  <div className="island-home-layout">
   <IslandHomeView room={room} furniture={objects} position={session.position} selected={build?selected:null} avatar={avatar} owner={state} label={hero?roomLabel+' · '+hero:roomLabel} lowQuality={lowQuality} designs={designs} onReady={setViewReady}/>
   {!viewReady&&designs.wall&&<div className="island-home-design-wall" data-home-wall-design aria-hidden="true">
    {Array.from({length:room.width},(_,i)=><HomeDesignStamp key={i} pixels={designs.wall!}/>)}
   </div>}
   <div className={'island-home-grid'+(build?'':' island-home-map')} style={{gridTemplateColumns:`repeat(${room.width},minmax(0,1fr))`}} role={build?'group':'img'} aria-label={build?L('部屋のマス','Room tiles','へやの マス'):L('室内マップ','Room map','へやの ちず')}>
    {Array.from({length:room.depth*room.width},(_,i)=>{
     const x=i%room.width,z=Math.floor(i/room.width),door=x===room.door.x&&z===room.door.z,here=x===cell.x&&z===cell.z;
     const piece=homeFurnitureAt(state,x,z);
     const kind=piece?.item??(door?'door':'empty');
     const icon=piece?.meal?<span title={tableMealParts(piece.meal).map(m=>itemName(m.dish)+' × '+m.servings).join(' / ')} aria-hidden="true">🍽</span>:piece?furnitureIcon(piece.item):door?<LogOut size={14}/>:'·';
     const floor=!viewReady&&!door?designs.floor:undefined;
     const fabric=!viewReady&&(piece?.item==='bench'||piece?.item===HOME_BED_ITEM)?designs.fabric:undefined;
     const tileArt=floor||fabric?<span className="island-home-design-tile-art" aria-hidden="true">
      {floor&&<span data-home-floor-design><HomeDesignStamp pixels={floor}/></span>}
      {fabric&&<span data-home-fabric-design><HomeDesignStamp pixels={fabric}/></span>}
     </span>:null;
     if(!build)return <span key={i} data-home-tile-kind={kind}>{tileArt}<span className="island-home-design-icon">{icon}</span></span>;
     const label=here?L('現在地','Your location','いまの ばしょ'):piece?itemName(piece.item):door?L('出入口','Door','でいりぐち'):L('空き','Empty','あき');
     return <button type="button" key={i} data-home-tile={x+','+z} aria-pressed={x===selected.x&&z===selected.z} data-home-tile-kind={here?'player':kind}
      aria-label={(x+1)+' / '+(z+1)+' '+label+(here&&hero?' · '+hero:'')} onClick={()=>setSelected({x,z})}>{tileArt}<span className="island-home-design-icon">{here?<IslandIndoorPortrait avatar={avatar} lang={lang} className="island-home-tile-character"/>:icon}</span></button>;
    })}
    {!build&&<div className="island-home-map-marker" data-island-home-map-character={avatar} aria-hidden="true" style={{left:(session.position.x+.5)/room.width*100+'%',top:(session.position.z+.5)/room.depth*100+'%'}}>{hero&&<IslandIndoorPortrait avatar={avatar} lang={lang} className="island-home-marker-character"/>}</div>}
   </div>
   {!build&&<div className="island-home-stick"><IslandStick disabled={study} label={L('室内の移動','Indoor movement','へやの いどう')} onVector={(x,z)=>{stick.current={x,z};}}/></div>}
  </div>
  <p role="status" className="island-home-notice">{notice}</p>
  {build&&<div className="island-home-actions island-home-furniture" aria-label={L('家具の操作','Furniture controls','かぐの そうさ')} role="group">
   {focused?<><button type="button" onClick={()=>onRotate(selected)} data-home-action="rotate"><RotateCw size={16}/>{L('回す','Rotate','まわす')}</button><button type="button" onClick={()=>onRemove(selected)} data-home-action="remove">{L('片づける','Put away','かたづける')}</button></>:
    HOME_ITEMS.filter(item=>(!isFestivalFurniture(item)&&!isIndoorFurniture(item))||state.inventory[item]>0).map(item=><button type="button" data-home-place={item} key={item} disabled={state.inventory[item]<1} onClick={()=>onPlace(item,selected)}>{furnitureIcon(item)} {itemName(item)} × {state.inventory[item]} · {L('置く','Place','おく')}</button>)}
  </div>}
  {build&&!study&&<HomeDesignPanel identity={state} record={decorRecord} notice={decorNotice} lang={lang} onAction={changeDecor}/>}
  {nearby.map(table=><IslandHomeDining key={table.x+','+table.z} state={state} table={table} lang={lang}
    onAction={action=>{stop();return onDining(table,action);}}/>)}
  <div className="island-home-actions island-home-utility">
   <button type="button" onClick={()=>{stop();onStudy();}}><BookOpen size={16}/>{L('問題','Study','もんだい')}</button>
   <button type="button" className="island-home-exit" onClick={()=>{stop();onExit();}}><LogOut size={16}/>{L('島へ出る','Go outside','しまへ でる')}</button>
  </div>
 </div>;
}
