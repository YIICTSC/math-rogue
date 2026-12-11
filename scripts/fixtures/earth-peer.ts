import {RpgRoom} from '../../src/rpg/network';
import {WIDTH,HEIGHT} from '../../src/rpg/engine';
import {makeEarthProject} from '../../src/rpg/earthWorld/atlas';
import {activeEarthChunks} from '../../src/rpg/earthWorld/atlasRuntime';

Object.assign(window,{
  Room:RpgRoom,size:WIDTH*HEIGHT,peerConfig:import.meta.env.VITE_RPG_PEER_HOST,
  makeEarthProject,activeEarthChunks,
});
