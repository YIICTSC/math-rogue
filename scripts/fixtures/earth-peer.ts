import {RpgRoom} from '../../src/rpg/network';import {WIDTH,HEIGHT} from '../../src/rpg/engine';Object.assign(window,{Room:RpgRoom,size:WIDTH*HEIGHT,peerConfig:import.meta.env.VITE_RPG_PEER_HOST});
