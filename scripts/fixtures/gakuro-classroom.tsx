// Browser-only synthetic fixture, never loaded by the game router or a production build.
import React from 'react';
import {createRoot} from 'react-dom/client';
import {IslandClassroomTrialPanel} from '../../src/mini-games/gakuro-island/IslandClassroomTrialPanel';
declare global {interface Window {classroomTestSession:{token:string;role:'teacher'|'learner';lang:0|1|2}}}
const {token,role,lang}=window.classroomTestSession;
createRoot(document.getElementById('root')!).render(<IslandClassroomTrialPanel role={role} lang={lang} request={async body=>{
 const response=await fetch('/island-classroom-trial',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 return response.json();
}}/>);
