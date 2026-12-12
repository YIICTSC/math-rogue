import type {IslandPoint} from './engine';
import {HABITAT_EXPANDED_FLOORS} from './museumHabitatFloorPlans';

export type ExhibitRoomKey='fossil'|'fish'|'insect'|'sea';
type ExhibitLabel=readonly [string,string,string];
export type ExhibitZone={id:string;label:ExhibitLabel;x:number;z:number;width:number;depth:number;color:string;accent:string;stationIds:readonly string[];};
export type MuseumExhibitFloor={width:number;depth:number;left?:number;top?:number;northWalkInset?:number;entry:IslandPoint;crossAisle?:number;zones?:readonly ExhibitZone[]};
const legacyFloor={width:8,depth:7,entry:{x:4,z:6}} as const satisfies MuseumExhibitFloor;

const zone=(id:string,label:ExhibitLabel,x:number,z:number,color:string,accent:string,stationIds:readonly string[]):ExhibitZone=>
 ({id,label,x,z,width:4.99,depth:5.65,color,accent,stationIds});
export const FOSSIL_ZONES=[
 zone('ancient-seas',['太古の海','Ancient seas','たいこの うみ'],.65,.85,'#dbebeb','#326875',
  ['fossil-ammonite','fossil-trilobite','fossil-belemnite','fossil-crinoid','fossil-coral','fossil-bivalve']),
 zone('changing-seas',['海の生き物の進化','Life in changing seas','うみの いきものの しんか'],8.36,.85,'#e4e6f3','#565d8a',
  ['fossil-shark-tooth','fossil-vertebra','fossil-echinoid','fossil-eurypterid','fossil-gastropod','fossil-ocean-tray']),
 zone('plants-and-traces',['植物と小さな跡','Plants and tiny traces','しょくぶつと ちいさな あと'],.65,7.2,'#e2ecd7','#436c48',
  ['fossil-fern-imprint','fossil-petrified-wood','fossil-ginkgo','fossil-dragonfly-wing','fossil-strata-stories-tray','fossil-minute-shapes-tray']),
 zone('body-and-footprints',['体と足あと','Bodies and footprints','からだと あしあと'],8.36,7.2,'#f0e1d7','#8b5140',
  ['fossil-mammoth-molar','fossil-dinosaur-track','fossil-fish-imprint','fossil-egg-fragment','fossil-imprint-tray']),
] as const;
export const FOSSIL_FLOOR={width:14,depth:14,entry:{x:7,z:13},crossAisle:6.85,zones:FOSSIL_ZONES} as const satisfies MuseumExhibitFloor;

export const museumExhibitFloor=(room:ExhibitRoomKey):MuseumExhibitFloor=>room==='fossil'?FOSSIL_FLOOR:(HABITAT_EXPANDED_FLOORS[room]??legacyFloor);
export const museumExhibitViewBox=(room:ExhibitRoomKey,floor=museumExhibitFloor(room))=>floor.zones?.length?
 `${floor.left??0} ${floor.top??0} ${floor.width} ${floor.depth}`:room==='fish'?'-1.45 -1 10.9 8.9':room==='insect'?'0 0 9.35 7':'0 0 8 7';
export const museumExhibitZone=(floor:MuseumExhibitFloor,id:string)=>floor.zones?.find(zone=>zone.stationIds.includes(id));

/** Each fossil zone has two aligned columns and three shelf rows. The open strips between columns and along the central cross are never exhibit positions. */
export function fossilExhibitPoint(id:string):IslandPoint{
 const found=museumExhibitZone(FOSSIL_FLOOR,id);if(!found)throw new Error('Missing fossil exhibit zone: '+id);
 const i=found.stationIds.indexOf(id);
 return {x:found.x+1.27+(i%2)*2.45,z:found.z+.99+Math.floor(i/2)*1.75};
}
