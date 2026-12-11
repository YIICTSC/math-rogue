import React from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/styles.css';
import RpgOnline from '../../src/rpg/RpgOnline';
import {RpgRoom} from '../../src/rpg/network';
import {addPlayer} from '../../src/rpg/engine';
import {earthChunkAt,makeEarthProject} from '../../src/rpg/earthWorld/atlas';
import {generateEarthChunk} from '../../src/rpg/earthWorld/atlasChunk';
import {createEarthWorld} from '../../src/rpg/earthWorld/atlasWorld';
import {EarthChunks} from '../../src/rpg/earthWorld/atlasRuntime';
import type {VectorShape} from '../../src/rpg/earthWorld/vectorAtlas';
import type {Player} from '../../src/types';

const project=makeEarthProject('ギザ・クフ王の大ピラミッド（開発用）',{lat:29.979167,lon:31.134167},1000,'standard');
const shape:VectorShape={id:1,type:'area',kind:'building',tags:{building:'yes',height:139,'earth:vector-id':'buildings:44203972'},bounds:[-108.4,-115.7,116.8,115.0],
 rings:[[{x:-108.4,z:-115.7},{x:116.8,z:-115.7},{x:116.8,z:115},{x:-108.4,z:115},{x:-108.4,z:-115.7}]]};
const oldShape={...shape,tags:{...shape.tags,'earth:vector-id':'synthetic-legacy'}};
const source={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
const saved=createEarthWorld(project);
addPlayer(saved,'old','開発用プレイヤー');saved.hostId='old';saved.started=true;
const overview=new URLSearchParams(location.search).has('overview');
const spot=overview?{x:.5,z:122.5}:{x:-97.5,z:.5};
const {cx,cz,index}=earthChunkAt(spot.x,spot.z),p=saved.players.old;
const old=await generateEarthChunk(project,cx,cz,source,[oldShape],'ready',async()=>42);
p.x=Math.floor(spot.x);p.y=Math.floor(spot.z);p.position3D={...spot,y:overview?113:old.roof[index]};
if(overview)p.creativeFlight=true;
const chunks=new EarthChunks(project);
for(let zz=cz-(overview?8:4);zz<=cz+4;zz++)for(let xx=cx-(overview?8:4);xx<=cx+8;xx++)
 chunks.put(await generateEarthChunk(project,xx,zz,source,[shape],'ready',async()=>42,true));
const expected=overview?113:chunks.get(cx,cz)!.roof[index];
const test=window as any;
test.khufuExpected={from:old.roof[index],to:expected,raw:saved,original:JSON.stringify(saved)};
// Only replace geodata dispatch. The shipping RpgOnline resume journey,
// RpgRoom.resume, chunk attachment, grounding and 3D renderer are unchanged.
(RpgRoom.prototype as any).openAtlas=async function(){this.receivedAtlas=chunks;return {chunks};};
localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'3D',mapQuality:overview?'high':'low',control:'stick'}));
const player={id:'WARRIOR',currentHp:72,maxHp:72,gold:0,deck:[],relics:[],imageData:''} as Player;
createRoot(document.getElementById('root')!).render(<RpgOnline player={player} active languageMode="JAPANESE"
 resumeSave={{version:1,savedAt:Date.now(),world:saved,selfId:'old',player}} onRoom={room=>{test.khufuRoom=room;}}
 onSnapshot={()=>{}} onSetup={()=>{}} onClose={()=>{}}/>);
