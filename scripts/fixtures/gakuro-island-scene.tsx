import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import IslandScene from '../../src/mini-games/gakuro-island/IslandScene';
import {createIsland,getIsland,getResidents,getConditions,canWalk} from '../../src/mini-games/gakuro-island/engine';

const root=document.getElementById('root')!;
const params=new URLSearchParams(location.search);
function Harness(){
  const [state,setState]=useState(()=>createIsland({seed:'warm-harbor',name:'こもれび島',playerName:'ひなた',mode:'play'}));
  const [visible,setVisible]=useState(true);
  const [quality,setQuality]=useState(params.has('low'));
  const [weather,setWeather]=useState<'clear'|'rain'>('clear');
  const world=getIsland(state.seed);
  const conditions={...getConditions(state),weather};
  const residents=getResidents(state);
  const move=(where:'beach'|'home'|'bridge')=>{
    const landmark=where==='beach'?world.entities.find(e=>e.kind==='dock'):
      where==='home'?world.entities.find(e=>e.kind==='house'):world.tiles.find(t=>t.terrain==='bridge');
    if(!landmark)return;
    const point=[{x:landmark.x,z:landmark.z},{x:landmark.x,z:landmark.z+1},{x:landmark.x-1,z:landmark.z},
      {x:landmark.x,z:landmark.z-1},{x:landmark.x+1,z:landmark.z}].find(pos=>canWalk(world,pos));
    if(point)setState(s=>({...s,position:point}));
  };
  return <main data-expected-resident-count={residents.length} style={{height:'100dvh',position:'relative',background:'#e9f9ed'}}>
    {visible&&<IslandScene world={world} state={state} residents={residents} conditions={conditions}
      lowQuality={quality} onTileSelect={(x,z)=>{root.dataset.clicked=x+','+z;}}/>}
    <div style={{position:'absolute',left:8,bottom:8,display:'flex',gap:6}}>
      <button onClick={()=>move('home')}>Home</button><button onClick={()=>move('bridge')}>Bridge</button><button onClick={()=>move('beach')}>Beach</button>
      <button onClick={()=>{setState(s=>({...s,clockMinutes:1330}));setWeather('rain');}}>Weather</button>
      {params.has('residents')&&residents.slice(4).map(r=><button key={r.id} data-focus-resident={r.id} onClick={()=>setState(s=>{
       const neighbor=[{x:r.x,z:r.z+1},{x:r.x+1,z:r.z},{x:r.x,z:r.z-1},{x:r.x-1,z:r.z}].find(pos=>canWalk(world,pos))??r;
       return {...s,position:neighbor};
      })}>{r.name}</button>)}
      <button onClick={()=>setQuality(!quality)}>Quality</button><button onClick={()=>setVisible(!visible)}>Toggle</button>
    </div>
  </main>;
}
createRoot(root).render(<Harness/>);
