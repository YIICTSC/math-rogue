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

localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'3D',mapQuality:'low',control:'stick'}));
const project=makeEarthProject('Test drive',{lat:35.72,lon:140.34});
RpgRoom.prototype.practiceAtlas=async function(name) {
  const world=createEarthWorld(project,undefined,Date.now());
  const chunks=new EarthChunks(project);
  const source={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
  const road={type:'line',kind:'road',id:9001,a:{x:-20,z:8.5},b:{x:48,z:8.5},bounds:[-20,8.5,48,8.5],tags:{highway:'residential',width:14}} as const;
  const zones=new URLSearchParams(location.search).has('zones');
  const lines=zones?[
    road,
    {...road,id:9002,a:{x:48,z:8.5},b:{x:176,z:8.5},bounds:[48,8.5,176,8.5],tags:{highway:'motorway',width:14}},
    {...road,id:9003,a:{x:176,z:8.5},b:{x:236,z:8.5},bounds:[176,8.5,236,8.5],tags:{highway:'motorway_link',width:14}},
  ]:[road];
  for(let cx=0;cx<=(zones?14:2);cx++)chunks.put(await generateEarthChunk(project,cx,0,source,lines as any,'ready',async()=>42));
  attachEarthChunks(world,chunks);
  addPlayer(world,'local',name);
  world.hostId='local';world.started=true;world.creative=true;
  const p=world.players.local;
  p.x=4;p.y=8;p.position3D={x:4.5,y:42,z:8.5,surface2D:false,layered2D:false};
  this.host=true;this.world=world;
  const test=this as any;
  test.receivedAtlas=chunks;
  test.emit();
};
const test=window as any;
const player={id:'WARRIOR',currentHp:72,maxHp:72,gold:0,deck:[],relics:[],imageData:''} as any;
createRoot(document.getElementById('root')!).render(
  <RpgOnline player={player} active languageMode="JAPANESE" earthDraft={{project}} initialIntent="solo"
    onRoom={room=>{test.driveRoom=room;}} onSnapshot={()=>{}} onSetup={()=>{}} onClose={()=>{}}/>
);
