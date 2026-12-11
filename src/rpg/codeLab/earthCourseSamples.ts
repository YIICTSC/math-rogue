import type {Adventurer, World} from '../engine';
import {landscapeStep, voxelWater} from '../voxel';
import {gridCell, type LabPosition} from './program';
import {canUseCodeLab, labPlayerPosition, type LabGame} from './worldApi';

export const EARTH_COURSE_SAMPLES = {
  race: {title:['地球チェックポイントレース','Earth checkpoint race','ちきゅう チェックポイントレース'],duration:90},
  coop: {title:['みんなで地球探検','Earth team treasure hunt','みんなで ちきゅう たんけん'],duration:120},
} as const;
export type EarthCourseSample = keyof typeof EARTH_COURSE_SAMPLES;
export const hasEarthCourseSamples = (world:World)=>!!(world.earthProject||world.earthTerrain);
export const isEarthCourseSample = (value:unknown):value is EarthCourseSample=>value==='race'||value==='coop';
const directions = [[1,0],[0,-1],[-1,0],[0,1]] as const;
const dry = (world:World,p:LabPosition)=>{
  const water=voxelWater(world,p.x,p.z,p.y);
  return !water||p.y>=water.surface;
};

/** Only use already-loaded, dry cells reachable on foot and returnable across each step.
 * Nothing is placed in terrain or persisted to the player's world. */
export function buildEarthCourseSample(world:World,p:Adventurer,id:EarthCourseSample,now:number,language=0):LabGame|undefined{
  if(!hasEarthCourseSamples(world)||p.realm||p.position3D?.swimming||p.position3D?.vy||
    world.roadVehicle?.riderId===p.id||!canUseCodeLab(world,p))return;
  const start=labPlayerPosition(world,p);
  if(!dry(world,start))return;
  const queue:Array<LabPosition&{depth:number}>=[{...start,depth:0}];
  const seen=new Set([start.x+','+start.z]);
  for(let i=0;i<queue.length;i++){
    const at=queue[i];
    if(at.depth>=7)continue;
    for(const [dx,dz] of directions){
      const next=landscapeStep(world,{...at,layered2D:true},dx,dz);
      if(!next||!dry(world,next))continue;
      const back=landscapeStep(world,{...next,layered2D:true},-dx,-dz);
      if(!back||Math.abs(back.y-at.y)>.15)continue;
      const cell=gridCell(next),key=cell.x+','+cell.z;
      if(seen.has(key))continue;
      seen.add(key);queue.push({x:cell.x,z:cell.z,y:next.y,depth:at.depth+1});
    }
  }
  const spots=queue.filter(p=>p.depth>=2).reverse();
  if(spots.length<(id==='race'?3:4))return;
  const goal=spots.shift()!;
  const targets:LabGame['targets']=[];
  for(let n=0;n<(id==='race'?2:3);n++){
    const anchor= [goal,...targets.map(t=>t.cell)];
    const spread=(p:LabPosition)=>Math.min(...anchor.map(a=>Math.abs(p.x-a.x)+Math.abs(p.z-a.z)));
    spots.sort((a,b)=>spread(b)-spread(a));
    const point=spots.shift()!;
    const names=id==='race'?['チェックポイント','Checkpoint','チェックポイント']:['探検バッジ','Explorer badge','たんけん バッジ'];
    targets.push({cell:gridCell(point),name:(names[language]??names[0])+' '+(n+1)});
  }
  const duration=EARTH_COURSE_SAMPLES[id].duration;
  return {duration,endsAt:now+duration*1000,score:0,outcome:'',requiredScore:targets.length,goal:gridCell(goal),targets};
}
