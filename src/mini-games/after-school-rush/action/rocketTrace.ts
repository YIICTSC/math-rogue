export type TracePoint = {x:number;y:number};
export type TraceFailure = 'outside'|'order'|'wall'|'start'|'limit';
type TraceProgress = {next:number;error?:TraceFailure};
export const TRACE_WIDTH=7,TRACE_HEIGHT=5,TRACE_RADIUS=.31,MAX_TRACE_POINTS=4096;
export const pointOnBoard=(p:TracePoint)=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=TRACE_WIDTH&&p.y>=0&&p.y<=TRACE_HEIGHT;
export function rocketTrace(tier:number,seed:number){
  const difficulty=tier<=1?0:tier===2?1:2;
  const flip=!!(seed&16);
  const p=(x:number,y:number)=>({x:x+.5,y:(flip?TRACE_HEIGHT-1-y:y)+.5});
  const gates=[p(0,2),p(2,1),...(difficulty===0?[]:[p(4,3)]),p(6,2)];
  const walls=difficulty===2?[{x:1,y:2},{x:3,y:2}]:[];
  return {difficulty,gates,walls};
}
type Course=ReturnType<typeof rocketTrace>;
const hitCircle=(a:TracePoint,b:TracePoint,center:TracePoint)=>{
  const dx=b.x-a.x,dy=b.y-a.y,x=a.x-center.x,y=a.y-center.y;
  const c=x*x+y*y-TRACE_RADIUS*TRACE_RADIUS;
  if(c<=0)return 0;
  const qa=dx*dx+dy*dy, qb=2*(x*dx+y*dy), disc=qb*qb-4*qa*c;
  if(qa<=0||disc<0)return Infinity;
  const t=(-qb-Math.sqrt(disc))/(2*qa);
  return t>=0&&t<=1?t:Infinity;
};
const hitSquare=(a:TracePoint,b:TracePoint,c:TracePoint)=>{
  let lo=0,hi=1;
  for(const k of ['x','y'] as const){
    const d=b[k]-a[k];
    if(!d){if(a[k]<c[k]||a[k]>c[k]+1)return Infinity;continue;}
    const t0=(c[k]-a[k])/d,t1=(c[k]+1-a[k])/d;
    lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
    if(lo>hi)return Infinity;
  }
  return lo;
};
export function traceStart(course:Course,p:TracePoint):TraceProgress{
  if(!pointOnBoard(p))return {next:0,error:'outside'};
  return hitCircle(p,p,course.gates[0])===0?{next:1}:{next:0,error:'start'};
}
/** Collision is evaluated over the entire segment, not only the event endpoint. */
export function traceAdvance(course:Course,prev:TraceProgress,a:TracePoint,b:TracePoint):TraceProgress{
  if(prev.error||prev.next>=course.gates.length)return prev;
  if(!pointOnBoard(a)||!pointOnBoard(b))return {next:prev.next,error:'outside'};
  let next=prev.next;
  const wall=Math.min(Infinity,...course.walls.map(c=>hitSquare(a,b,c)));
  const hits=course.gates.map((g,i)=>({i,t:i<next?Infinity:hitCircle(a,b,g)}))
    .filter(v=>Number.isFinite(v.t)).sort((l,r)=>l.t-r.t||l.i-r.i);
  for(const hit of hits){
    if(wall<=hit.t)return {next,error:'wall'};
    if(hit.i!==next)return {next,error:'order'};
    next++;
  }
  // Reaching the goal ends the trace at the actual collision point.
  if(next<course.gates.length&&wall!==Infinity)return {next,error:'wall'};
  return {next};
}
export function replayTrace(course:Course,path:readonly TracePoint[]):TraceProgress{
  if(!path.length)return {next:0,error:'start'};
  if(path.length>MAX_TRACE_POINTS)return {next:0,error:'limit'};
  let p=traceStart(course,path[0]);
  for(let i=1;i<path.length&&!p.error&&p.next<course.gates.length;i++)p=traceAdvance(course,p,path[i-1],path[i]);
  return p;
}
export const cannedTrace=(tier:number,seed:number):TracePoint[]=>{
  const c=rocketTrace(tier,seed),[s,a,b,z]=c.gates;
  return c.difficulty===0?[s,a,b]:c.difficulty===1?[s,a,b,z]
    :[s,{x:s.x,y:a.y},a,{x:b.x,y:a.y},b,{x:z.x,y:b.y},z];
};
