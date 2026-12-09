import React from 'react';
import {createRoot} from 'react-dom/client';
import WorldScene3D from '../../src/rpg/WorldScene3D';
import {createWorld, addPlayer, WIDTH, type NativeProfile} from '../../src/rpg/engine';
import {openCreativeWorld} from '../../src/rpg/creative';
import {terrainHeight} from '../../src/rpg/voxel';
import {makeEarthProject} from '../../src/rpg/earthWorld/atlas';
import {createEarthWorld} from '../../src/rpg/earthWorld/atlasWorld';
import {generateEarthChunk} from '../../src/rpg/earthWorld/atlasChunk';
import {EarthChunks, attachEarthChunks} from '../../src/rpg/earthWorld/atlasRuntime';

const params = new URLSearchParams(location.search);
const earth = params.get('mode') === 'earth';
const selfId = params.get('role') === 'guest' ? 'guest' : 'host';
const project = makeEarthProject('3D QA', {lat:35.72, lon:140.34});
const world = earth ? createEarthWorld(project, undefined, Date.now()) : createWorld(52);
if (earth) {
  const source = {heights:new Int16Array(256).fill(42), sources:new Uint8Array(256).fill(2), failures:0};
  const chunks = new EarthChunks(project);
  chunks.put(await generateEarthChunk(project, 0, 0, source, [], 'ready', async()=>42));
  attachEarthChunks(world, chunks);
}
addPlayer(world, 'host', 'Host');
addPlayer(world, 'guest', 'Guest');
if (!earth && params.get('mode') === 'create') openCreativeWorld(world, world.players.host);
const profiles: Record<string,NativeProfile> = {
  host:{character:'WARRIOR',visualTheme:'high-school',hp:75,maxHp:75,gold:0,deckSize:0,image:'sprites/high-school/characters/0.webp'},
  guest:{character:'WARRIOR',visualTheme:'magic',magicProtagonistId:'AKARI',hp:75,maxHp:75,gold:0,deckSize:0,image:'sprites/high-school/characters/0.webp'},
};
const z = earth ? 7.5 : 66.5;
const startX = earth ? 6.5 : 32.5;
let feet = 42;
if (!earth) {
  world.sites = [];
  const cells = [];
  for (let y=61;y<=73;y++) for(let x=26;x<=41;x++) {
    world.tiles[y*WIDTH+x]='grass';
    cells.push([x,y]);
  }
  const platformY = 6 + Math.max(...cells.map(([x,y])=>terrainHeight(world,x,y)));
  world.voxels = {edits:{},revision:1,terrainVersion:2};
  for (const [x,y] of cells) world.voxels.edits[`${x},${platformY},${y}`] = 'plank';
  feet = platformY + 1;
}
for (const [id, x] of [['host',startX],['guest',startX+2]] as const) {
  const p = world.players[id];
  p.profile = profiles[id];
  const actorZ = id==='host' ? z : z+1.8;
  p.x = Math.floor(x); p.y = Math.floor(actorZ);
  p.position3D = {x,y:feet,z:actorZ};
}
world.started = true;
const root = createRoot(document.getElementById('root')!);
function render() {
  root.render(<WorldScene3D world={world} selfId={selfId} languageMode="JAPANESE" facing={selfId==='host'?1:3} onFacing={()=>{}} onTile={()=>{}} onUnavailable={()=>{throw Error('WebGL unavailable');}}/>);
}
Object.assign(window, {qaRemote(state: 'left' | 'indoors' | 'spectator' | 'away' | 'return' | 'custom') {
  const peer = selfId==='host'?'guest':'host';
  const p = world.players[peer];
  if (state==='away') p.position3D!.z += 1;
  else if (state==='left') delete world.players[peer];
  else if (state==='indoors') p.life!.indoors = 'test-room';
  else if (state==='spectator') {delete p.life!.indoors;p.spectator = true;}
  else if (state==='return') {delete p.life!.indoors;delete p.spectator;p.profile=profiles[peer];}
  else p.profile={...profiles[peer],appearanceMode:'VACATION'};
  world.revision++;
}});
render();
