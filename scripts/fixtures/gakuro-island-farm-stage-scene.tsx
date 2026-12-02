import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import IslandScene from '../../src/mini-games/gakuro-island/IslandScene';
import {createIsland,getIsland,getConditions,islandFarmSoil} from '../../src/mini-games/gakuro-island/engine';
import type {IslandFarmMarker} from '../../src/mini-games/gakuro-island/islandSceneTypes';
import '../../src/styles.css';
import '../../src/mini-games/gakuro-island/island.css';

const world=getIsland('ribbon-river');
const tiles=islandFarmSoil(world);
const initial=tiles.map((x,i)=>({...x,stage:'empty' as const,wet:i%2===1}));
const state={...createIsland({seed:'ribbon-river',name:'ひとやすみ島',playerName:'ひなた',mode:'play'}),position:world.spawn};
state.position={x:state.position.x,z:state.position.z};
if(tiles[0]) {
 state.position.x=tiles[0].x;
 state.position.z=tiles[0].z+2;
}
function Fixture(){
 const [plots,setPlots]=useState<IslandFarmMarker[]>(initial);
 const [low,setLow]=useState(new URLSearchParams(location.search).has('low'));
 return <main style={{height:'100dvh',position:'relative'}}>
  <IslandScene world={world} state={state} residents={[]} conditions={{...getConditions(state),hour:12,weather:'clear'}} lowQuality={low} farmPlots={plots}/>
  <div style={{position:'absolute',top:15,left:15,display:'flex',gap:10}}>
   <button onClick={()=>setPlots(initial)}>空の畑</button>
   <button onClick={()=>setPlots(initial.map((p,i)=>i<2?{...p,crop:i===0?'carrot':'tomisatoWatermelon',stage:'planted'}:p))}>種をまく</button>
   <button onClick={()=>setPlots(initial.map((p,i)=>i<2?{...p,crop:'tomisatoWatermelon',stage:'sprout'}:p))}>芽が出る</button>
   <button onClick={()=>setPlots(initial.map((p,i)=>i<3?{...p,crop:['tomisatoWatermelon','carrot','tomato'][i],stage:'ripe'}:p))}>収穫期</button>
   <button onClick={()=>setPlots(v=>v.map(p=>({...p,wet:!p.wet})))}>土の水分を切替</button>
   <button onClick={()=>setLow(x=>!x)}>描画品質を切替</button>
  </div>
 </main>
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
