import React from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/styles.css';
import RpgOnline from '../../src/rpg/RpgOnline';
import {RpgRoom} from '../../src/rpg/network';
import {addPlayer} from '../../src/rpg/engine';
import {makeEarthProject} from '../../src/rpg/earthWorld/atlas';
import {createEarthWorld} from '../../src/rpg/earthWorld/atlasWorld';
import {generateEarthChunk} from '../../src/rpg/earthWorld/atlasChunk';
import {attachEarthChunks,EarthChunks} from '../../src/rpg/earthWorld/atlasRuntime';
import {EarthVectorSource} from '../../src/rpg/earthWorld/vectorAtlas';
import type {Player} from '../../src/types';

const project=makeEarthProject('富里の既存地物・LOD開発確認',{lat:35.72680876,lon:140.34310815});
localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'3D',mapQuality:'low',control:'stick'}));
const raster={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
RpgRoom.prototype.practiceAtlas=async function(name) {
 const test=this as any,chunkSet=new EarthChunks(project);
 // Exact built-in vector packs; the terrain is a test-only reference plane.
 const vector=new EarthVectorSource(project,async path=>{
  const response=await fetch('/__recorded_earth_pack/'+path.split('/').at(-1));
  if(!response.ok)throw Error('Existing vector fixture unavailable');
  return new Uint8Array(await response.arrayBuffer());
 });
 const rows=[];
 for(let cz=-4;cz<=6;cz++)for(let cx=-6;cx<=6;cx++)rows.push([cx,cz] as const);
 await Promise.all(rows.map(async ([cx,cz])=>{
  const source=await vector.chunk(cx,cz);
  chunkSet.put(await generateEarthChunk(project,cx,cz,raster,source.features,source.state,async()=>42));
 }));
 const columns=[...chunkSet.values()].reduce((n,chunk)=>n+chunk.building.reduce((count,value)=>count+Number(value!==0),0),0);
 if(columns<1000)throw Error('Real Tomisato building columns not loaded');
 (window as any).lodPackColumns=columns;
 const world=createEarthWorld(project);
 if(!addPlayer(world,'local',name))throw Error('Fixture player unavailable');
 world.started=true;world.hostId='local';
 const p=world.players.local;
 p.x=0;p.y=47;p.position3D={x:.5,y:66,z:47.5};p.creativeFlight=true;
 attachEarthChunks(world,chunkSet);test.receivedAtlas=chunkSet;
 this.host=true;this.world=world;test.emit();
};
const player={id:'WARRIOR',currentHp:72,maxHp:72,gold:0,deck:[],relics:[],imageData:''} as Player;
createRoot(document.getElementById('root')!).render(<RpgOnline player={player} active languageMode="JAPANESE"
  earthDraft={{project}} initialIntent="solo" onRoom={()=>{}} onSnapshot={()=>{}} onSetup={()=>{}} onClose={()=>{}}/>);
