import {createIsland,paint,type Island,type Tile} from './islandCreativeStudioData';
import {CLASS_TEAMS,CLASS_TILES,type ClassroomKit,type ClassroomTeam,type ClassroomFacility} from './islandClassroomWire';

const palette:Record<ClassroomKit,Partial<Tile>>={
 grass:{ground:'grass',prop:'none'},path:{ground:'path',prop:'none'},flower:{ground:'grass',prop:'flowers'},pond:{ground:'water',prop:'none'},
 bench:{ground:'grass',prop:'bench'},lantern:{ground:'grass',prop:'lamp'},house:{ground:'grass',prop:'house'},
};
export const CAMPUS={museum:{x:5,z:10},school:{x:12,z:10},shop:{x:18,z:10}} as const;
export function classNearbyDoors(point:{x:number;z:number}):ClassroomFacility[]{
 return (Object.keys(CAMPUS) as ClassroomFacility[]).filter(kind=>Math.abs(CAMPUS[kind].x-point.x)+Math.abs(CAMPUS[kind].z-point.z)===1);
}
export function classMapOrigin(team:number){
 return {x:3+5*(team%4),z:4+11*Math.floor(team/4)};
}
export function classroomMap(groups:readonly ClassroomTeam[]):Island{
 let island=createIsland('Class Island',24,'school-preview');
 const put=(x:number,z:number,tile:Partial<Tile>)=>{island=paint(island,{x,z},tile);};
 for(let x=2;x<22;x++)for(const z of [9,10,11,12,13])put(x,z,{ground:'path'});
 for(let z=3;z<20;z++)put(11,z,{ground:'path'});
 for(let team=0;team<Math.min(groups.length,CLASS_TEAMS);team++){
  const group=groups[team],start=classMapOrigin(team);
  for(let i=0;i<Math.min(CLASS_TILES,group.tiles.length);i++)put(start.x+i%4,start.z+Math.floor(i/4),palette[group.tiles[i]]);
 }
 // Visual campus landmarks belong to the class preview, outside the editable zones.
 put(5,10,{prop:'museum'});put(12,10,{prop:'house'});put(18,10,{prop:'shop'});
 for(const x of [4,8,14,17,20])put(x,13,{prop:'lamp'});
 for(let x=5;x<=8;x++)for(let z=21;z<=22;z++)put(x,z,{ground:'grass',prop:(x+z)%2?'flowers':'none'});
 return island;
}
