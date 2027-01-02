import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/styles.css';
import EarthWorldMenu from '../../src/rpg/earthWorld/EarthWorldMenu';
import RpgOnline from '../../src/rpg/RpgOnline';
import type {EarthDraft} from '../../src/rpg/earthWorld/atlas';
import type {RpgWorldSave} from '../../src/rpg/worldSave';
import type {Player} from '../../src/types';
const player={id:'WARRIOR',currentHp:72,maxHp:72,gold:0,deck:[],relics:[],imageData:''} as Player;
localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'2D',mapQuality:'low',control:'stick'}));
function App(){
  const [draft,D]=useState<EarthDraft>(),[save,S]=useState<RpgWorldSave>();
  const back=()=>{D(undefined);S(undefined);};
  return draft||save?<RpgOnline player={player} active languageMode="JAPANESE" earthDraft={draft} resumeSave={save} initialIntent="creative" onTitle={back} onRoom={()=>{}} onSnapshot={s=>{const p=s.world.players[s.selfId];document.documentElement.dataset.photoLocation=JSON.stringify(p?.position3D??[p?.x,p?.y]);}} onSetup={()=>{}} onClose={back}/>:
   <EarthWorldMenu languageMode="JAPANESE" onClose={()=>{}} onStart={D} onLaunch={S}/>;
}
createRoot(document.getElementById('root')!).render(<App/>);
