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
      let persistedName:string|undefined;
      let persistedScale:string|undefined;
      if(new URLSearchParams(location.search).has('persist')&&room.world?.earthProject){
        const saves=await import('../../src/rpg/worldSave');
        const save={version:1 as const,savedAt:Date.now(),selfId:room.selfId,world:room.world,player:{deck:[],relics:[],currentHp:75,maxHp:75} as Parameters<typeof saves.makeWorldSave>[2]};
        await saves.createAtlasProjectSave(save);
        const restored=(await saves.readWorldSave(`earth-atlas:${draft.project.id}`))?.world.earthProject;
        persistedName=restored?.name;persistedScale=restored?.scale??'standard';
      }
      setResult(JSON.stringify({persistedName,persistedScale,project:room.world?.earthProject,position:player?.position3D,started:room.world?.started}));
    } catch(e) {
      setResult(JSON.stringify({error:String(e)}));
    } finally {
      room.close(false);
    }
  };
  return <>
    <EarthWorldMenu languageMode="JAPANESE" onClose={()=>{}} onStart={launch} onLaunch={()=>{}}
      />
    <output hidden data-testid="earth-spawn-result">{result}</output>
  </>;
}
createRoot(document.getElementById('root')!).render(<App/>);
