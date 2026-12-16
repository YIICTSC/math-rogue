import React from 'react';
import {createRoot} from 'react-dom/client';
import IslandScene,{type IslandSceneProps} from '../../src/mini-games/gakuro-island/IslandScene';
import {ISLAND_RESIDENT_WAVE_TWO} from '../../src/mini-games/gakuro-island/islandResidentWaveTwo';
const width=13,height=11,world:IslandSceneProps['world']={width,height,spawn:{x:6,z:6},entities:[],tiles:Array.from({length:width*height},(_,i)=>{
 const x=i%width,z=Math.floor(i/width);
 return {x,z,terrain:x===0||z===0||x===width-1||z===height-1?'sea':z===5||z===7?'path':'grass'};
})};
const conditions={day:1,hour:12,minute:0,season:'spring',weather:'clear'} as const;
const state={position:{x:6,z:7},playerName:''};
const residents=ISLAND_RESIDENT_WAVE_TWO.map((npc,i)=>({id:npc.id,name:npc.name,kind:npc.kind,schedule:npc.morning,dialogue:npc.greet,x:3+(i%4)*2,z:i<4?5:7}));
createRoot(document.getElementById('root')!).render(<main style={{maxWidth:950,margin:'auto',padding:12}}>
 <h1 style={{margin:'6px 0',fontSize:22}}>ひろがれ学ロアイランド · 新しい住人たち</h1>
 <div style={{position:'relative',height:'min(590px,75dvh)'}}><IslandScene conditions={conditions} residents={residents} world={world} state={state}
  lowQuality={location.search.includes('low')} label="開発版の住人の3D表示"/></div>
 <p style={{fontSize:12}}>開発版 · ゲーム内3Dレンダラーで撮影した確認用の配置</p>
 </main>);
