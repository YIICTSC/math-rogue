import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import RpgTitle from '../../src/rpg/RpgTitle';
import '../../src/rpg/rpg.css';
import type {CreativeLaunchInput} from '../../src/rpg/createMode2/onlineBuildLaunch';

function Fixture(){
 const [launch,setLaunch]=useState<CreativeLaunchInput>();
 return launch?<pre data-testid="selected-scenario">{JSON.stringify(launch)}</pre>:
  <RpgTitle debugEnabled={!new URLSearchParams(location.search).has('public')} languageMode="JAPANESE" onNew={(_mode,_earth,scenario)=>setLaunch(scenario)} onClose={()=>{}} onContinue={()=>{}}/>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
