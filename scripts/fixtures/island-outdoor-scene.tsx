import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import IslandScene from '../../src/mini-games/gakuro-island/IslandScene';
import type {IslandOutdoorFixture,IslandSceneProps,IslandSceneWorld} from '../../src/mini-games/gakuro-island/islandSceneTypes';
const params=new URLSearchParams(location.search),pond={x:6,z:3};
const world:IslandSceneWorld={width:10,height:9,spawn:{x:5,z:4},entities:[],tiles:Array.from({length:90},(_,i)=>{
 const x=i%10,z=Math.floor(i/10);
 return{x,z,terrain:x===0||x===9||z===0||z===8?'sea':x===3?(z===4?'bridge':'river'):x===6&&z===3?'river':x===8?'sand':x===5?'path':'grass'};
})};
const axes:NonNullable<IslandSceneProps['bridgeAxes']>={'3,4':'x'};
const items:readonly IslandOutdoorFixture[]=[
 {x:4,z:3,fixture:'low-fence',rotation:0},{x:4,z:5,fixture:'low-fence',rotation:1},{x:6,z:5,fixture:'flower-planter',rotation:1},
 {x:7,z:4,fixture:'flower-planter',rotation:0},{x:6,z:4,fixture:'wayfinding-sign',rotation:0},
 {x:6,z:3,fixture:'wayfinding-sign',rotation:0},{x:3,z:4,fixture:'flower-planter',rotation:0},{x:5,z:2,fixture:'flower-planter',rotation:0},
 {x:6,z:4,fixture:'flower-planter',rotation:0},
];
const furniture:readonly IslandOutdoorFixture[]=[
 {x:4,z:2,fixture:'outdoor-bench',rotation:0},
 {x:6,z:6,fixture:'outdoor-lantern',rotation:0,lit:true},
 {x:7,z:5,fixture:'outdoor-lantern',rotation:1},
 {x:6,z:3,fixture:'outdoor-bench',rotation:1},
 {x:5,z:3,fixture:'outdoor-lantern',rotation:1,lit:true},
];
function Fixture(){
 const [active,show]=useState(false),[turn,setTurn]=useState(false),[open,showScene]=useState(true);
 const [dark,setDark]=useState(false);
 const mixed=params.has('furniture');
 const resolved=active?[...items,...(mixed?furniture:[])].map(({lit,...x})=>({...x,...(lit&&!dark?{lit}:{}),rotation:((x.rotation+(turn?1:0))%4) as IslandOutdoorFixture['rotation']})):undefined;
 return <main style={{padding:12}}><style>{'.gi-scene{position:relative;width:100%;height:min(58dvh,420px);overflow:hidden;border-radius:12px}.gi-scene-host{width:100%;height:100%}.gi-scene-canvas{display:block;width:100%;height:100%}'}</style>
  <h1 style={{margin:'0 0 .35rem'}}>屋外設備の表示検証</h1>
  <p style={{margin:'0 0 .65rem'}}>実シーンの独立表示。ゲーム内の配置操作ではありません。</p>
  {open&&<IslandScene world={world} ponds={[pond]} bridgeAxes={axes} outdoorFixtures={resolved} state={{position:world.spawn,avatar:'islander'}} residents={[]}
   conditions={{day:1,hour:12,minute:0,season:'summer',weather:'clear'}} lowQuality={params.has('low')} label="屋外設備のシーン"/>}
  <div style={{display:'flex',gap:8,flexWrap:'wrap',paddingTop:8}}><button onClick={()=>show(true)}>設備を表示</button><button onClick={()=>setTurn(!turn)}>設備を回す</button>
   {mixed&&<button onClick={()=>setDark(!dark)}>ランタンを切り替える</button>}<button onClick={()=>show(false)}>設備を消す</button><button onClick={()=>showScene(false)}>シーンを閉じる</button></div>
 </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
