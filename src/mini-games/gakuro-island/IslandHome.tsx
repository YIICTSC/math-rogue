import React,{useState} from 'react';
import {Armchair,BookOpen,ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Lamp,LogOut,RotateCw} from 'lucide-react';
import type {IslandPoint,IslandState,Item} from './engine';
import {homeRoom,homeFurniture,homeFurnitureAt,moveInHome,type HomeSession} from './home';
import {IslandHomeView} from './IslandHomeView';
import './islandHome.css';

type Move=[number,number];
const steps:Record<string,Move>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
type Props={state:IslandState;session:HomeSession;lang:0|1|2;lowQuality:boolean;notice:string;itemName:(item:Item)=>string;onMove:(session:HomeSession)=>void;onPlace:(item:'bench'|'lantern',p:IslandPoint)=>void;onRotate:(p:IslandPoint)=>void;onRemove:(p:IslandPoint)=>void;onExit:()=>void;onStudy:()=>void};
export function IslandHome({state,session,lang,lowQuality,notice,itemName,onMove,onPlace,onRotate,onRemove,onExit,onStudy}:Props){
 const [selected,setSelected]=useState<IslandPoint>({x:1,z:2});
 const L=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const room=homeRoom(state),objects=homeFurniture(state),focused=homeFurnitureAt(state,selected.x,selected.z);
 const move=(dx:number,dz:number)=>onMove(moveInHome(state,session,dx,dz));
 return <div className="island-home" data-island-home-position={session.position.x+','+session.position.z} data-island-home-placed={objects.length} data-island-home-level={room.level} onKeyDown={e=>{
  const vector=steps[e.code];if(!vector||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();move(...vector);
 }}>
  <p>{L('マスを選んで家具を置こう。矢印・WASDや下の方向ボタンで歩けます。','Select a tile to furnish the room. Walk with arrows, WASD, or the buttons.','マスを えらんで かぐを おこう。やじるしや WASD、したの ボタンで あるけるよ。')}</p>
  <div className="island-home-layout">
   <IslandHomeView room={room} furniture={objects} position={session.position} selected={selected} label={L('室内の3Dプレビュー','3D room preview','へやの 3D プレビュー')} lowQuality={lowQuality}/>
   <div className="island-home-grid" style={{gridTemplateColumns:`repeat(${room.width},minmax(0,1fr))`}} role="group" aria-label={L('部屋のマス','Room tiles','へやの マス')}>{Array.from({length:room.depth*room.width},(_,i)=>{
    const x=i%room.width,z=Math.floor(i/room.width),door=x===room.door.x&&z===room.door.z,here=x===session.position.x&&z===session.position.z;
    const piece=homeFurnitureAt(state,x,z);
    const label=here?L('現在地','Your location','いまの ばしょ'):piece?itemName(piece.item):door?L('出入口','Door','でいりぐち'):L('空き','Empty','あき');
    return <button type="button" key={i} data-home-tile={x+','+z} aria-pressed={x===selected.x&&z===selected.z} data-home-tile-kind={here?'player':piece?.item??(door?'door':'empty')}
     aria-label={(x+1)+' / '+(z+1)+' '+label} onClick={()=>setSelected({x,z})}>{here?'●':piece?.item==='bench'?<Armchair size={15}/>:piece?.item==='lantern'?<Lamp size={15}/>:door?<LogOut size={14}/>:'·'}</button>;
   })}</div>
  </div>
  <div className="island-home-actions">
   <div className="island-home-move" aria-label={L('室内を歩く','Walk indoors','へやを あるく')} role="group">
    {([[0,-1,ArrowUp,L('前','Forward','まえ')],[-1,0,ArrowLeft,L('左','Left','ひだり')],[0,1,ArrowDown,L('後ろ','Back','うしろ')],[1,0,ArrowRight,L('右','Right','みぎ')]] as const).map(([dx,dz,Icon,name])=><button type="button" key={name} onClick={()=>move(dx,dz)} aria-label={name}><Icon size={17}/></button>)}
   </div>
   <button type="button" onClick={onStudy}><BookOpen size={16}/>{L('問題','Study','もんだい')}</button>
   <button type="button" className="island-home-exit" onClick={onExit}><LogOut size={16}/>{L('島へ出る','Go outside','しまへ でる')}</button>
  </div>
  <p role="status" className="island-home-notice">{notice}</p>
  <div className="island-home-actions island-home-furniture" aria-label={L('家具の操作','Furniture controls','かぐの そうさ')} role="group">
   {focused?<><button type="button" onClick={()=>onRotate(selected)} data-home-action="rotate"><RotateCw size={16}/>{L('回す','Rotate','まわす')}</button><button type="button" onClick={()=>onRemove(selected)} data-home-action="remove">{L('片づける','Put away','かたづける')}</button></>:
    (['bench','lantern'] as const).map(item=><button type="button" data-home-place={item} key={item} disabled={state.inventory[item]<1} onClick={()=>onPlace(item,selected)}>{item==='bench'?<Armchair size={16}/>:<Lamp size={16}/>} {itemName(item)} × {state.inventory[item]} · {L('置く','Place','おく')}</button>)}
  </div>
 </div>;
}
