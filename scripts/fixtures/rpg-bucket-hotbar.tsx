import React from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/styles.css';
import '../../src/rpg/landscapeViewport.css';
import WorldScene3D from '../../src/rpg/WorldScene3D';
import {createWorld,addPlayer} from '../../src/rpg/engine';
import {makeEarthProject} from '../../src/rpg/earthWorld/atlas';
import {createEarthWorld} from '../../src/rpg/earthWorld/atlasWorld';
import {EarthChunks,attachEarthChunks} from '../../src/rpg/earthWorld/atlasRuntime';
import {generateEarthChunk} from '../../src/rpg/earthWorld/atlasChunk';
import {fillCreativeStock} from '../../src/rpg/creative';

async function show(){
 const mode=new URLSearchParams(location.search).get('mode');
 const project=mode==='create'?undefined:makeEarthProject('地球ワールド',{lat:35.72,lon:140.34},4000,'standard',mode==='explore'?'adventure':'creative');
 const world=project?createEarthWorld(project):createWorld(18,undefined,0,Date.now(),'COOP');
 world.creative=mode!=='explore';world.started=true;
 addPlayer(world,'local','わたあめ');
 const p=world.players.local;
 p.life.bag={wood:6,bucket:1,water_bucket:1,lava_bucket:1};
 if(world.creative)fillCreativeStock(p);
 p.x=project?0:35;p.y=project?0:35;p.position3D={x:p.x+.5,y:project?42:10,z:p.y+.5};
 if(project){
  const chunks=new EarthChunks(project);attachEarthChunks(world,chunks);
  const raster={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
  await Promise.all([-1,0,1].flatMap(z=>[-1,0,1].map(async x=>chunks.put(await generateEarthChunk(project,x,z,raster,[],'ready',async()=>42)))));
 }
 createRoot(document.querySelector('#root')!).render(<div data-mode={mode} className={'rpg-root'+(innerWidth<900?' rpg-root--compact':'')}>
  <div className="rpg-map-container" style={{position:'fixed',inset:0}}>
   <WorldScene3D world={world} selfId="local" languageMode="JAPANESE" onTile={()=>{}} facing={0} onFacing={()=>{}} onUnavailable={()=>{document.body.dataset.webgl='failed'}} onVoxelAction={()=>{}}/>
  </div>
 </div>);
}
void show();
