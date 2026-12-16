import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import RpgTitle from '../../src/rpg/RpgTitle';
import type {RpgWorldSave} from '../../src/rpg/worldSave';
import '../../src/rpg/rpg.css';

function Fixture(){
 const [save,setSave]=useState<RpgWorldSave>(),[newWorld,setNew]=useState(false),[key,setKey]=useState(0);
 return save||newWorld?<main><output data-testid="selection">{JSON.stringify(save?{
   name:save.world.players[save.selfId].name,edit:save.world.voxels?.edits['1,65,1'],setup:save.world.setup,seed:save.world.seed
 }:{newWorld})}</output><button onClick={()=>{setSave(undefined);setNew(false);setKey(i=>i+1);}}>Fixture: return to title</button></main>
 :<RpgTitle key={key} languageMode="JAPANESE" onNew={()=>setNew(true)} onClose={()=>setKey(i=>i+1)} onContinue={setSave}/>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
