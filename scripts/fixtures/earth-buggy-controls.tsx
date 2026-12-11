import React from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/styles.css';
import RpgOnline from '../../src/rpg/RpgOnline';
import {RpgRoom} from '../../src/rpg/network';
import {addPlayer} from '../../src/rpg/engine';
import {makeEarthProject} from '../../src/rpg/earthWorld/atlas';
import {createEarthWorld} from '../../src/rpg/earthWorld/atlasWorld';
import {EarthCover,generateEarthChunk} from '../../src/rpg/earthWorld/atlasChunk';
import {attachEarthChunks,EarthChunks} from '../../src/rpg/earthWorld/atlasRuntime';

const twoD=new URL(location.href).searchParams.has('2d');
localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:twoD?'2D':'3D',mapQuality:'low',control:'stick'}));
const project=makeEarthProject('Test drive',{lat:35.72,lon:140.34});
RpgRoom.prototype.practiceAtlas=async function(name) {
  const world=createEarthWorld(project,undefined,Date.now());
  const chunks=new EarthChunks(project);
  const source={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
  const road={type:'line',kind:'road',id:9001,a:{x:0,z:5.5},b:{x:8,z:5.5},bounds:[0,5.5,8,5.5],tags:{highway:'residential',width:1}} as const;
  for(let cx=0;cx<=2;cx++)chunks.put(await generateEarthChunk(project,cx,0,source,[road] as any,'ready',async()=>42));
  attachEarthChunks(world,chunks);
  for(let x=17;x<20;x++)for(let z=0;z<16;z++){
   const tile=chunks.column(x,z)!;
   tile.chunk.cover[tile.index]=EarthCover.sand;
  }
  for(let z=0;z<16;z++){
   const tile=chunks.column(22,z)!;
   tile.chunk.cover[tile.index]=EarthCover.water;
   tile.chunk.water[tile.index]=43;
  }
  world.voxels!.edits['14,41,5']='gravel';
  addPlayer(world,'local',name);
  world.hostId='local';world.started=true;world.creative=true;
  const p=world.players.local;
  p.x=3;p.y=5;p.position3D={x:3.5,y:42,z:5.5,surface2D:twoD,layered2D:twoD};
  this.host=true;this.world=world;
  const test=this as any;
  test.receivedAtlas=chunks;
  test.emit();
};
const test=window as any;
test.setBuggyTestProtagonist=(theme:string)=>{
 const room=test.buggyRoom,player=room.world.players.local;
 player.profile={...player.profile,character:'WARRIOR',visualTheme:theme};room.emit();
};
const player={id:'WARRIOR',currentHp:72,maxHp:72,gold:0,deck:[],relics:[],imageData:''} as any;
createRoot(document.getElementById('root')!).render(
  <RpgOnline player={player} active languageMode="JAPANESE" earthDraft={{project}} initialIntent="solo"
    onRoom={room=>{test.buggyRoom=room;}} onSnapshot={()=>{}} onSetup={()=>{}} onClose={()=>{}}/>
);
