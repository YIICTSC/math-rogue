import React,{useCallback,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import IslandScene,{type IslandSceneProps} from '../../src/mini-games/gakuro-island/IslandScene';
import type {IslandVisitorVisualPose} from '../../src/mini-games/gakuro-island/islandVisitorVisual';

const width=11,height=9;
const world:IslandSceneProps['world']={width,height,spawn:{x:5,z:6},entities:[],tiles:Array.from({length:width*height},(_,i)=>{
 const x=i%width,z=Math.floor(i/width);
 return {x,z,terrain:x===0||z===0||x===width-1||z===height-1?'sea':z===4?'path':'grass'};
})};
const initial:readonly IslandVisitorVisualPose[]=[
 {id:'haru',position:{x:3.2,z:4},heading:0},
 {id:'komore',position:{x:5,z:4},heading:.2},
 {id:'minamo',position:{x:6.8,z:4},heading:-.25},
];
const conditions={day:1,hour:12,minute:0,season:'spring',weather:'clear'};
const player={position:{x:5,z:6.2},playerName:'テスト'};
const mode=new URL(location.href).searchParams.get('mode');
function Fixture(){
 const [active,setActive]=useState(false),[closed,setClosed]=useState(false),[paused,setPaused]=useState(false);
 const [low,setLow]=useState(mode==='low');
 const poses=useRef<readonly IslandVisitorVisualPose[]>([]),renders=useRef(0);
 const source=useCallback(()=>poses.current,[]);
 renders.current++;
 return <section data-renders={renders.current} data-low={String(low)}>
  <nav>
   <button onClick={()=>setActive(true)}>接続</button>
   <button onClick={()=>{poses.current=initial;}}>姿勢を表示</button>
   <button onClick={()=>{poses.current=[...initial.slice(1),{...initial[0],position:{x:3.85,z:4},heading:Math.PI/2,moving:true}];}}>歩く</button>
   <button onClick={()=>{poses.current=[{id:'haru',position:{x:0,z:0},heading:0},{id:'minamo',position:{x:90,z:4},heading:0}];}}>水と範囲外</button>
   <button onClick={()=>{poses.current=[];}}>空にする</button>
   <button onClick={()=>setLow(v=>!v)}>画質切替</button>
   <button onClick={()=>setPaused(v=>!v)}>一時停止</button>
   <button onClick={()=>setActive(false)}>接続解除</button>
   <button onClick={()=>setClosed(true)}>終了</button>
  </nav>
  {!closed&&<div id="viewport" style={{height:'440px',position:'relative'}}><IslandScene world={world} conditions={conditions}
    state={player} residents={[]} paused={paused} lowQuality={low} getVisitorPoses={active?source:undefined}/></div>}
 </section>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
