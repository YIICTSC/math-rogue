import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import RpgTitle from '../../src/rpg/RpgTitle';
import '../../src/rpg/rpg.css';
import type {CreativeScenarioV1} from '../../src/rpg/creativeScenario';

function Fixture(){
 const query=new URLSearchParams(location.search);
 const [launch,setLaunch]=useState<CreativeScenarioV1>();
 return launch?<pre data-testid="selected-scenario">{JSON.stringify(launch)}</pre>:
  <RpgTitle debugEnabled={!query.has('public')} enableAuthoringPreview={!query.has('paused')} languageMode="JAPANESE" onNew={(_mode,_earth,scenario)=>setLaunch(scenario)} onClose={()=>{}} onContinue={()=>{}}/>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
