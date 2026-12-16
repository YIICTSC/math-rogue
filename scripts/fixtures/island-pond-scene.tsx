import {useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import IslandScene from '../../src/mini-games/gakuro-island/IslandScene';
import type {IslandSceneProps,IslandSceneWorld} from '../../src/mini-games/gakuro-island/islandSceneTypes';

const params=new URLSearchParams(location.search),target={x:6,z:3};
const base:IslandSceneWorld={
 width:10,height:9,spawn:{x:5,z:4},entities:[],
 tiles:Array.from({length:90},(_,i)=>{
  const x=i%10,z=Math.floor(i/10);
  return {x,z,terrain:x===0||x===9||z===0||z===8?'sea':x===3?(z===4?'bridge':'river'):x===8?'sand':'grass'};
 }),
};
const cond={day:1,hour:12,minute:0,season:'summer',weather:'clear'};
const axes:NonNullable<IslandSceneProps['bridgeAxes']>={'3,4':'x'};
const css='.gi-scene{position:relative;width:100%;height:min(58dvh,420px);overflow:hidden;border-radius:12px}.gi-scene-host{width:100%;height:100%}.gi-scene-canvas{display:block;width:100%;height:100%}';
function Fixture(){
 const [dug,change]=useState(false),[open,toggle]=useState(true);
 const world=useMemo(()=>dug?{...base,tiles:base.tiles.map(t=>t.x===target.x&&t.z===target.z?{...t,terrain:'river' as const}:t)}:base,[dug]);
 return <main style={{padding:12}}><style>{css}</style>
  <h1 style={{margin:'0 0 .35rem'}}>学ロアイランド 小池の表示検証</h1>
  <p style={{margin:'0 0 .65rem'}}>実シーンの独立フィクスチャ。ゲーム内の工事操作ではありません。</p>
  {open&&<IslandScene world={world} ponds={dug?[target]:undefined} state={{position:base.spawn,avatar:'islander'}} residents={[]} conditions={cond}
   lowQuality={params.has('low')} bridgeAxes={axes} label="小池のシーン"/>}
  <div style={{display:'flex',gap:8,paddingTop:8}}><button onClick={()=>change(true)}>池を表示</button><button onClick={()=>change(false)}>池を消す</button><button onClick={()=>toggle(false)}>シーンを閉じる</button></div>
 </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
