import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {IslandBambooScene} from '../../src/mini-games/gakuro-island/IslandBambooScene';
import {bambooMap} from '../../src/mini-games/gakuro-island/islandBambooExpedition';

function Demo(){
 const params=new URLSearchParams(location.search);
 const [low,setLow]=useState(params.has('low')),[show,setShow]=useState(true),
  [position,move]=useState({x:7,z:9}),[harvest,setHarvest]=useState(new Set<string>());
 // Regenerate equal map objects on rerender to catch accidental WebGL remounts.
 const map=bambooMap('["bamboo-preview",3]');
 return <main style={{margin:'12px auto',maxWidth:900,padding:12,background:'#fff7e5',borderRadius:16}}>
  <header style={{marginBottom:8}}><small>ひろがれ学ロアイランド</small><h1 style={{margin:'3px 0 6px',fontSize:'1.65rem'}}>竹の離島</h1><p style={{margin:0}}>開発版 3D 表示の確認 • 旅と採取はここでは操作できません</p></header>
  {show&&<IslandBambooScene map={map} position={position} gathered={harvest} lowQuality={low} label="竹の離島の地図"/>}
  <div style={{display:'flex',gap:9,flexWrap:'wrap',paddingTop:8}}>
   <button onClick={()=>move({x:map.harvests[0].approach.x+.12,z:map.harvests[0].approach.z})}>位置を更新</button>
   <button onClick={()=>setHarvest(new Set([map.harvests[0].id]))}>採取済み表示</button>
   <button onClick={()=>setLow(p=>!p)}>画質切替</button>
   <button onClick={()=>setShow(p=>!p)}>地図を閉じる</button>
  </div>
 </main>;
}
createRoot(document.getElementById('root')!).render(<Demo/>);
