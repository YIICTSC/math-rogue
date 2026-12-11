import type {Point3} from './adventureCamera';
import type {SharedLabCourse} from './codeLab/sharedCourse';

export interface CourseCinematic {course: SharedLabCourse; viewer: string}
type CourseBuildArea={origin:Point3;width:number;depth:number;height:number};
/** One cell extends east (+X), back from north (-Z), and up (+Y). */
export function courseBuildBox(source:unknown){
  const area=(source as {building?: CourseBuildArea}|undefined)?.building;
  if(!area||![area.width,area.depth,area.height,area.origin?.x,area.origin?.y,area.origin?.z].every(Number.isFinite)||
    area.width<1||area.depth<1||area.height<1)return;
  const min={x:area.origin.x,y:area.origin.y,z:area.origin.z-area.depth+1};
  const max={x:min.x+area.width,y:min.y+area.height,z:min.z+area.depth};
  return {min,max,center:{x:(min.x+max.x)/2,y:(min.y+max.y)/2,z:(min.z+max.z)/2}};
}
export type CourseShot = 'aerial'|'cast'|'targets'|'goal'|'ready';
type Frame = {shot: CourseShot; t: number; elapsed: number};
const bounds: readonly (readonly [CourseShot, number, number])[] = [
  ['aerial',0,.25], ['cast',.25,.51], ['targets',.51,.70], ['goal',.70,.85], ['ready',.85,1],
];
export function courseFrame(intro: CourseCinematic|undefined, now: number): Frame|undefined {
  const course=intro?.course;
  if(!course || course.phase!=='running' || !Object.hasOwn(course.players,intro.viewer))return;
  const start=course.openingAt, end=course.startsAt;
  if(start==null||end==null||!Number.isFinite(start)||!Number.isFinite(end)||end<=start||now>=end)return;
  const pct=Math.max(0,(now-start)/(end-start));
  const [shot,low,high]=bounds.find(([, ,hi])=>pct<hi)!;
  const t=(pct-low)/(high-low);
  return {shot,t,elapsed:t*(high-low)*(end-start)/1000};
}
const blend=(a:number,b:number,t:number)=>a+(b-a)*t;
const center=(points:readonly Point3[]):Point3=>({
  x:points.reduce((n,p)=>n+p.x,0)/points.length,
  y:points.reduce((n,p)=>n+p.y,0)/points.length,
  z:points.reduce((n,p)=>n+p.z,0)/points.length,
});
const radius=(points:readonly Point3[],p:Point3)=>Math.max(0,...points.map(o=>Math.hypot(p.x-o.x,p.z-o.z)));
const tile=(p:Point3):Point3=>({x:p.x+.5,y:p.y+.6,z:p.z+.5});
export function courseCamera(frame:Frame,intro:CourseCinematic,self:Point3,party:readonly Point3[],aspect:number,reduced:boolean) {
  const {course}=intro;
  const markers=course.targets.map(({cell})=>tile(cell));
  const build=courseBuildBox(course);
  const target=build?.center??(markers.length?center(markers):course.goal?tile(course.goal):self);
  const goal=course.goal?tile(course.goal):target;
  const subjects=[self,...markers,...(course.goal?[goal]:[]),...(build?[build.min,build.max]:[])];
  const wide=center(subjects);
  // Extremely distant custom targets get their own close-up, without turning the flyover into a void.
  const localSubjects=subjects.filter(p=>Math.hypot(p.x-self.x,p.z-self.z)<=90);
  const stage=localSubjects.length===subjects.length?wide:center(localSubjects);
  const bounds=radius(localSubjects,stage);
  const nearby=party.filter(p=>Math.hypot(p.x-self.x,p.z-self.z)<18);
  const team=center([self,...nearby]);
  const spread=radius(nearby,team);
  const mobile=Math.max(1,1/Math.max(.45,aspect));
  const travel=frame.t*frame.t*(3-2*frame.t);
  let aim: Point3, angle:number, distance:number, rise:number, fov:number;
  if(reduced||frame.shot==='aerial'){
    aim=stage;angle=reduced?.65:blend(-.64,.75,travel);
    distance=Math.min(100,Math.max(13,bounds*1.4*mobile)+ (reduced?7:blend(17,4,travel)));
    rise=Math.min(112,Math.max(13,bounds*1.05*mobile)+(reduced?9:blend(23,10,travel)));fov=56;
  }else if(frame.shot==='cast'){
    aim={...team,y:team.y+1.25};angle=blend(.4,-.48,travel);
    distance=Math.max(5,spread*1.48*mobile+4.2)*blend(1.12,.95,travel);rise=blend(1.2,.65,travel);fov=49;
  }else if(frame.shot==='targets'){
    const focus=build?.center??(markers.length>1?markers[Math.min(markers.length-1,Math.floor(frame.t*Math.min(markers.length,3)))]!:target);
    const room=build?Math.max(build.max.x-build.min.x,build.max.z-build.min.z,build.max.y-build.min.y):0;
    aim=focus;angle=blend(-1.1,.35,travel);distance=blend(8.8,5.8,travel)+room*.85*mobile;rise=blend(4,2.1,travel)+room*.65;fov=55;
  }else if(frame.shot==='goal'){
    aim=goal;angle=blend(.9,.12,travel);distance=blend(11,6.5,travel);rise=blend(5.5,3.2,travel);fov=53;
  }else{
    aim={...self,y:self.y+1.65};angle=Math.PI;distance=6.8;rise=2.4;fov=56;
  }
  return {aim,position:{x:aim.x+Math.sin(angle)*distance,y:aim.y+rise,z:aim.z+Math.cos(angle)*distance},fov};
}

/** Local-only separation when several party members occupy the same starting tile. */
export function courseCastSpots(party:readonly {id:string;point:Point3}[]) {
  const spots=new Map<string,Point3>();
  for(const {id,point} of party){
    let p=point;
    for(let i=0;i<12;i++){
      if(![...spots.values()].some(other=>Math.abs(other.y-p.y)<1.5&&Math.hypot(other.x-p.x,other.z-p.z)<1.08))break;
      const angle=(i%6)*Math.PI/3,d=i<6?1.35:2.7;
      p={...point,x:point.x+Math.cos(angle)*d,z:point.z+Math.sin(angle)*d};
    }
    spots.set(id,p);
  }
  return spots;
}

export function courseMapCamera(frame:Frame,intro:CourseCinematic,self:Point3,party:readonly Point3[],width:number,height:number,reduced:boolean) {
  const {aim}=courseCamera(frame,intro,self,party,width/Math.max(1,height),reduced);
  const range=Math.max(10,...intro.course.targets.map(({cell})=>Math.hypot(cell.x-aim.x,cell.z-aim.z)),
    intro.course.goal?Math.hypot(intro.course.goal.x-aim.x,intro.course.goal.z-aim.z):0);
  const wide=Math.max(.48,Math.min(2.3,Math.min(width,height)/(range*35)));
  const build=courseBuildBox(intro.course);
  const room=build?Math.max(build.max.x-build.min.x,build.max.z-build.min.z):0;
  const zoom=reduced||frame.shot==='aerial'?wide:frame.shot==='cast'||frame.shot==='ready'?3.1:
    room&&frame.shot==='targets'?Math.min(2.65,Math.min(width,height)/(Math.max(4,room)*24)):2.65;
  return {aim,zoom};
}
