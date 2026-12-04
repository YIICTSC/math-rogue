import {createRoot} from 'react-dom/client';
import React,{useState} from 'react';
import IslandScene,{type IslandSceneProps} from '../../src/mini-games/gakuro-island/IslandScene';
const tiles: IslandSceneProps['world']['tiles']=Array.from({length:32*22},(_,i)=>{
 const x=i%32,z=Math.floor(i/32);
 return {x,z,terrain:x===0||z===0||x===31||z===21?'sea':z===3?'sand':'grass'};
});
const world: IslandSceneProps['world']={tiles,width:32,height:22,spawn:{x:10,z:10},entities:[
 {id:'tree',name:'こなら',kind:'tree',x:5,z:9},{id:'rock',name:'石',kind:'rock',x:13,z:11},
 {id:'flower',name:'草花',kind:'flower',x:12,z:7},
]};
const residents: IslandSceneProps['residents']=[{id:'komugi',name:'こむぎ',kind:'villager',x:10,z:12}];
const existing: IslandSceneProps['outdoorFixtures']=[{fixture:'low-fence',rotation:0,x:8,z:13}];
function Fixture(){
 const [mounted,setMounted]=useState(true);
 const [origin,setOrigin]=useState<IslandSceneProps['builtLodgeOrigin']>();
 const [camera,setCamera]=useState(world.spawn);
 const [quality,setQuality]=useState(false);
 const [paused,setPaused]=useState(false);
 const [weather,setWeather]=useState('sunny'),[season,setSeason]=useState('spring');
 Object.assign(globalThis,{fixture:{
  show:()=>setOrigin({x:8,z:8}),move:()=>setOrigin({x:11,z:8}),remove:()=>setOrigin(undefined),
  far:()=>setCamera({x:27,z:12}),near:()=>setCamera(world.spawn),low:()=>setQuality(true),
  pause:()=>setPaused(true),resume:()=>setPaused(false),unmount:()=>setMounted(false),mount:()=>setMounted(true),rain:()=>setWeather('rain'),fall:()=>setSeason('autumn'),
 }});
 return <main style={{position:'relative',height:'100vh',width:'100vw'}}>
  {mounted&&<IslandScene world={world} state={{position:camera,playerName:'ひなた'}} homeSite={{x:6,z:12,level:1}} residents={residents}
   conditions={{day:1,hour:11,minute:10,season,weather}} lowQuality={quality} paused={paused} label="ローカル IslandScene の検証"
   outdoorFixtures={existing} builtLodgeOrigin={origin}/>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
