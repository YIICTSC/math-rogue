import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import IslandScene from '../../src/mini-games/gakuro-island/IslandScene';
import type {IslandScenePoint,IslandSceneProps,IslandSceneWorld} from '../../src/mini-games/gakuro-island/islandSceneTypes';
const params=new URLSearchParams(location.search),pond={x:9,z:2};
const world:IslandSceneWorld={width:13,height:10,spawn:{x:6,z:3},entities:[],tiles:Array.from({length:130},(_,i)=>{
 const x=i%13,z=Math.floor(i/13);
 return{x,z,terrain:x===0||x===12||z===0||z===9?'sea':x===3?(z===4?'bridge':'river'):x===9&&z===2?'river':x===11?'sand':x===5&&z!==4?'path':'grass'};
})};
const axes:NonNullable<IslandSceneProps['bridgeAxes']>={'3,4':'x'};
const layouts:Record<number,IslandScenePoint[]>={
 1:[{x:7,z:4}],
 2:[{x:7,z:4},{x:8,z:4}],
 12:[[7,4],[8,4],[9,4],[10,4],[7,5],[8,5],[9,5],[10,5],[7,6],[8,6],[9,6],[10,6]].map(([x,z])=>({x,z})),
};
function Fixture(){
 const [n,set]=useState(0),[open,visible]=useState(true);
 const [axis,setAxis]=useState<'x'|'z'|undefined>();
 const active=axis==='x'?{x:6,z:4,dx:1,dz:0}:axis==='z'?{x:7,z:5,dx:0,dz:-1}:undefined;
 return <main style={{padding:12}}><style>{'.gi-scene{position:relative;width:100%;height:min(58dvh,420px);overflow:hidden;border-radius:12px}.gi-scene-host{width:100%;height:100%}.gi-scene-canvas{display:block;width:100%;height:100%}'}</style>
  <h1 style={{margin:'0 0 .35rem'}}>崖・高台と坂の表示検証</h1><p style={{margin:'0 0 .65rem'}}>実シーンを描画のみ確認。工事や歩行のゲーム操作ではありません。</p>
  {open&&<IslandScene world={world} ponds={[pond]} bridgeAxes={axes} highlands={layouts[n]} highlandRamp={active} state={{position:world.spawn,avatar:'islander'}}
   residents={[]} conditions={{day:1,hour:12,minute:0,season:'summer',weather:'clear'}} lowQuality={params.has('low')} label="高台のシーン"/>}
  <div style={{display:'flex',gap:6,flexWrap:'wrap',paddingTop:8}}>
   {[[0,'高台なし'],[1,'高台1マス'],[2,'高台2マス'],[12,'高台12マス']].map(([k,label])=><button key={k} onClick={()=>set(Number(k))}>{label}</button>)}
   {params.has('ramp')&&(['x','z',undefined] as const).map(axis=><button key={axis??'off'} onClick={()=>setAxis(axis)}>{axis==='x'?'東向きの坂':axis==='z'?'北向きの坂':'坂なし'}</button>)}
   <button onClick={()=>visible(false)}>シーンを閉じる</button>
  </div>
 </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
