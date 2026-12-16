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

const low=new URL(location.href).searchParams.has('low');
localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'3D',mapQuality:low?'low':'high',control:'stick'}));
const project=makeEarthProject('交通検収用ワールド',{lat:35.7268,lon:140.3431});
RpgRoom.prototype.practiceAtlas=async function(name) {
 const world=createEarthWorld(project,undefined,Date.now()),chunks=new EarthChunks(project);
 const land={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
 const roads=[-14.5,5.5,25.5].map((z,i)=>({type:'line',kind:'road',id:8001+i,a:{x:-95,z},b:{x:95,z},bounds:[-95,z,95,z],tags:{highway:'primary',width:8,maxspeed:'36'}} as const));
 for(let cx=-5;cx<=5;cx++)for(let cz=-2;cz<=3;cz++)chunks.put(await generateEarthChunk(project,cx,cz,land,roads as any,'ready',async()=>42));
 attachEarthChunks(world,chunks);
 addPlayer(world,'local',name);
 world.hostId='local';world.started=true;world.creative=true;
 const p=world.players.local;p.x=3;p.y=5;p.position3D={x:3.5,y:42,z:5.5};
 this.host=true;this.world=world;
 (this as any).receivedAtlas=chunks;
 (this as any).emit();
};
const test=window as any,player={id:'WARRIOR',currentHp:72,maxHp:72,gold:0,deck:[],relics:[],imageData:''} as any;
createRoot(document.getElementById('root')!).render(<RpgOnline player={player} active languageMode="JAPANESE" earthDraft={{project}} initialIntent="solo"
 onRoom={room=>{test.trafficTestRoom=room;}} onSnapshot={()=>{}} onSetup={()=>{}} onClose={()=>{}}/>);
