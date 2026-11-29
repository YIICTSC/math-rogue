import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/styles.css';
import '../../src/rpg/rpg.css';
import {VoxelWorkshopPanel} from '../../src/rpg/VoxelWorkshopPanel';
import {createWorld,addPlayer,applyAction,WIDTH} from '../../src/rpg/engine';
import {CATALOG_BLOCKS,WORKSHOP_RECIPES} from '../../src/rpg/voxelCatalog';
const w=createWorld(42);addPlayer(w,'local','Builder');w.started=true;w.sites=[];
const p=w.players.local;p.x=22;p.y=17;p.position3D={x:22.5,y:0,z:17.5};
p.life!.bag={wood:24,plank:24,stick:24,stone:24,coal:24};p.life!.energy=6;
w.voxels={terrainVersion:2,legacyFlat:[],revision:1,edits:{},rotations:{}};
for(let z=14;z<23;z++)for(let x=19;x<27;x++){w.tiles[z*WIDTH+x]='grass';w.voxels.legacyFlat!.push(x+','+z);}
w.voxels.edits['23,0,17']='workbench';
w.voxels.edits['24,0,17']='chest';
Object.assign(window,{workshopQA:{world:w,materials:CATALOG_BLOCKS.length,recipes:WORKSHOP_RECIPES.length,chosen:''}});
function App(){
 const [world,setWorld]=useState(w),[open,setOpen]=useState(true);
 return <div className="rpg-root" style={{position:'fixed',inset:0}}>{open?<VoxelWorkshopPanel world={world} selfId="local" languageMode={'JAPANESE' as any} send={a=>{applyAction(w,'local',a,Date.now());setWorld({...w});}} onChoose={b=>{(window as any).workshopQA.chosen=b;}} onClose={()=>setOpen(false)}/>:<button onClick={()=>setOpen(true)}>Open workshop</button>}</div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
