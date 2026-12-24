import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import FlightSchool from '../../src/mini-games/flight-school/FlightSchool';
import IllustratedMiniGameEntry from '../../src/mini-games/shared/IllustratedMiniGameEntry';
import {GameMode,GameScreen} from '../../src/types';
import {audioService} from '../../src/services/audioService';
import '../../src/styles.css';
Object.assign(globalThis,{flightAceProbe:audioService,flightSfxCalls:[]});
const flightSound=audioService.playFlightSound.bind(audioService);
audioService.playFlightSound=(...args:Parameters<typeof flightSound>)=>{
 (globalThis as any).flightSfxCalls.push(args[0]);return flightSound(...args);
};
function App(){
 const [open,setOpen]=useState<'flight'|'chess'|null>(null);
 if(open==='chess')return <IllustratedMiniGameEntry screen={GameScreen.MINI_GAME_CHESS} onBack={()=>setOpen(null)} languageMode="ENGLISH"><p>Control cover content</p></IllustratedMiniGameEntry>;
 if(open==='flight')return <IllustratedMiniGameEntry screen={GameScreen.MINI_GAME_FLIGHT_SCHOOL} onBack={()=>setOpen(null)} languageMode="ENGLISH">
  <FlightSchool onBack={()=>setOpen(null)} problemMode={GameMode.ADDITION} answerMode="CHOICE" languageMode="ENGLISH"/>
 </IllustratedMiniGameEntry>;
 return <><button id="flight-ace-open" onClick={()=>setOpen('flight')}>Open Flight School</button><button id="chess-cover-open" onClick={()=>setOpen('chess')}>Open unaffected cover</button></>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
