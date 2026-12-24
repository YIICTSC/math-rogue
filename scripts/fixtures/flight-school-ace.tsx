import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import FlightSchool from '../../src/mini-games/flight-school/FlightSchool';
import {GameMode} from '../../src/types';
import {audioService} from '../../src/services/audioService';
import '../../src/styles.css';
Object.assign(globalThis,{flightAceProbe:audioService,flightSfxCalls:[]});
const flightSound=audioService.playFlightSound.bind(audioService);
audioService.playFlightSound=(...args:Parameters<typeof flightSound>)=>{
 (globalThis as any).flightSfxCalls.push(args[0]);return flightSound(...args);
};
function App(){
 const [open,setOpen]=useState(false);
 return open?<FlightSchool onBack={()=>setOpen(false)} problemMode={GameMode.ADDITION} answerMode="CHOICE" languageMode="ENGLISH"/>:
 <button id="flight-ace-open" onClick={()=>setOpen(true)}>Open Flight School</button>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
