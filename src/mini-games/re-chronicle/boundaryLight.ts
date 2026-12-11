import type { Block, Point } from './world.ts';

export const CASTLE_WIDTH=1504;
export const CASTLE_FLOOR=390;
export const CASTLE_SOURCE:Point={x:326,y:322};
export const CASTLE_MIRRORS=[
  {x:570,y:322,bit:1},
  {x:570,y:188,bit:2},
] as const;
export const CASTLE_CONTROLS:readonly (Point&{bit:number})[]=[
  {x:551,y:CASTLE_FLOOR,bit:1},{x:892,y:230,bit:2},
];
export const CASTLE_RECEIVERS=[
  {x:359,y:188,side:'west'},
  {x:1122,y:188,side:'east'},
] as const;
export const WEST_BRIDGE:Block=[626,230,168,13];
export const EAST_BRIDGE:Block=[952,230,235,13];
export const CASTLE_SHUTTER:Block=[1150,106,34,130];
export const BOUNDARY_MARK:Point={x:1324,y:230};

type Mirror=typeof CASTLE_MIRRORS[number];
type Receiver=typeof CASTLE_RECEIVERS[number];
type LightPath={segments:readonly (readonly [Point,Point])[];receiver:Receiver['side']|null};
const optics:readonly (Mirror|Receiver)[]=[...CASTLE_MIRRORS,...CASTLE_RECEIVERS];

function traceLight(orientations:number):LightPath {
  const segments:[Point,Point][]=[];
  let from:Point=CASTLE_SOURCE, dx=1, dy=0;
  for(let step=0;step<=CASTLE_MIRRORS.length;step++){
    let next:Mirror|Receiver|undefined;
    let distance=Infinity;
    for(const optic of optics){
      const x=optic.x-from.x,y=optic.y-from.y, forward=x*dx+y*dy;
      if(forward>0&&forward<distance&&x*dy===y*dx){next=optic;distance=forward;}
    }
    if(!next){
      const end={x:dx>0?CASTLE_WIDTH:dx<0?0:from.x,y:dy>0?CASTLE_FLOOR:dy<0?77:from.y};
      segments.push([from,end]);
      break;
    }
    segments.push([from,next]);
    if('side' in next)return {segments,receiver:next.side};
    const sign=orientations&next.bit?-1:1;
    [dx,dy]=[dy*sign,dx*sign];
    from=next;
  }
  return {segments,receiver:null};
}

const paths=Array.from({length:4},(_,orientation)=>traceLight(orientation));
export const boundaryLightAt=(orientations:number)=>paths[orientations&3];
