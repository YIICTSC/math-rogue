import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import EarthWorldMenu from '../../src/rpg/earthWorld/EarthWorldMenu';
import type {EarthDraft} from '../../src/rpg/earthWorld/atlas';

function App() {
  const [result,setResult]=useState('');
  const launch=async(draft:EarthDraft)=>{
    const {RpgRoom}=await import('../../src/rpg/network');
    const room=new RpgRoom(()=>{},()=>{});
    try {
      await room.practiceAtlas('Map pin test',draft.project,undefined,draft.offline,draft.source?JSON.parse(draft.source):undefined,draft.build);
      const player=room.world?.players[room.selfId];
      setResult(JSON.stringify({project:room.world?.earthProject,position:player?.position3D,started:room.world?.started}));
    } catch(e) {
      setResult(JSON.stringify({error:String(e)}));
    } finally {
      room.close(false);
    }
  };
  return <>
    <EarthWorldMenu languageMode="JAPANESE" onClose={()=>{}} onStart={launch} onLaunch={()=>{}}
      creativeSave={null} earthSave={null} earthLoading={false}/>
    <output hidden data-testid="earth-spawn-result">{result}</output>
  </>;
}
createRoot(document.getElementById('root')!).render(<App/>);
