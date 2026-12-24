// localhost-only test entry, using the real game and shared audio service.
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import ReChronicle from '../../src/mini-games/re-chronicle/ReChronicle';
import {GameMode} from '../../src/types';
import {audioService} from '../../src/services/audioService';
Object.assign(globalThis,{rcMusicProbe:audioService});
function App(){
 const [open,setOpen]=useState(false);
 return open?<ReChronicle problemMode={GameMode.ADDITION} languageMode="ENGLISH" onBack={()=>setOpen(false)} onFinish={()=>{}}/>:
 <button id="rc-ace-open" onClick={()=>setOpen(true)}>Open RE:CHRONICLE</button>;
}
createRoot(document.getElementById('root')!).render(<App/>);
