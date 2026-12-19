import type {Block,Point} from './world.ts';

/** A reversible, room-local form: a full-size actor buoyed by a single lamp chimney. */
export const MOTH_ROOM='weftShaft';
export const MOTH_LANTERNS=[{x:265,y:850},{x:211,y:273}] as const;
export const MOTH_COLUMN={left:121,right:284,top:237,bottom:850} as const;
/** Every new platform is one-way, including the seam into the original high shelf. */
export const MOTH_LEDGE:readonly Block[]=[[106,273,178,11],[274,258,171,11]];
export type LanternMoth={borrowed:boolean;lifting:boolean};
export const newLanternMoth=():LanternMoth=>({borrowed:false,lifting:false});

export function mothStationAt(room:string,unlocked:boolean,p:Point,grounded:boolean){
 return room===MOTH_ROOM&&unlocked&&grounded&&MOTH_LANTERNS.some(a=>Math.abs(p.x-a.x)<=21&&Math.abs(p.y-a.y)<=15);
}

export function toggleLanternMoth(s:LanternMoth){
 s.borrowed=!s.borrowed;
 s.lifting=false;
}

function atColumn(p:Point){
 return p.x>=MOTH_COLUMN.left&&p.x<=MOTH_COLUMN.right&&p.y>=MOTH_COLUMN.top-.1&&p.y<=MOTH_COLUMN.bottom+.1;
}

export function tickLanternMoth(s:LanternMoth,room:string,p:Point&{hurt:number},heldJump:boolean){
 if(!s.borrowed||room!==MOTH_ROOM||p.hurt||!atColumn(p)){
  s.borrowed=false;s.lifting=false;
  return;
 }
 s.lifting=heldJump;
}

/** Apply after normal jump/gravity, so releasing jump instantly restores those physics.
 * No teleport, collision bypass, dash, or hitbox changes. A hard ceiling prevents flight into
 * the balcony underside above the chimney, even if a player holds jump indefinitely. */
export function applyMothLift(s:LanternMoth,p:Point&{vy:number;gravity:1|-1}){
 if(s.lifting&&p.gravity===1){
  p.vy=Math.max(MOTH_COLUMN.top-p.y,p.vy+(-5.0-p.vy)*.47);
 }
}
