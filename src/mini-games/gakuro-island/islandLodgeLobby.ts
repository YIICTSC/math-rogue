import type {IslandPoint} from './engine';

export const LODGE_LOBBY_ENTRY={x:3,z:5} as const;
export const LODGE_LOBBY_COUNTER={x:3,z:1} as const;
export const LODGE_LOBBY_SOUVENIRS={x:1,z:1} as const;
export const LODGE_LOBBY_SEAT={x:5,z:1} as const;
export const LODGE_LOBBY_SPACING=.72;
export function lodgeLobbyWorld({x,z}:IslandPoint){
 return [(x-3)*LODGE_LOBBY_SPACING,(z-1)*LODGE_LOBBY_SPACING] as const;
}
export function lodgeLobbyWalkable({x,z}:IslandPoint){
 return Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&x<7&&z>=0&&z<6&&
  !(z===1&&x>=1&&x<=5);
}
