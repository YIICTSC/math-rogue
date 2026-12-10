import type { EarthPoint } from './atlas';
import type { VectorShape } from './vectorAtlas';
import { earthExpresswayMain, earthExpresswayRamp } from './expresswayGrades';

type Line = Extract<VectorShape, {type:'line'}>;
type Bounds = readonly number[];
type HeightAt = (point: EarthPoint) => Promise<number | undefined>;

const ROAD_GRID = 8;
const PROFILE_CELL = 16;
const SAMPLE_OFFSETS = [-PROFILE_CELL,0,PROFILE_CELL] as const;
const WEIGHTS = [1,2,1] as const;

// A shared world-grid base, not one DEM lookup under each asphalt column.
// Its median-limited interpolant suppresses secondary-road cuts, stream beds
// and raster spikes without treating missing source elevations as zero.
export async function earthExpresswaySurface(
  candidates: VectorShape[], bounds: Bounds, heightAt: HeightAt, width: (line:Line)=>number,
) {
  const lines = candidates.filter((s):s is Line=>{
    if(s.type!=='line'||!earthExpresswayMain(s)&&!earthExpresswayRamp(s))return false;
    if(Number(s.tags.layer)<0||/^(yes|true|1|building_passage|culvert)$/i.test(String(s.tags.tunnel)))return false;
    const [l,f,r,b]=s.bounds,pad=width(s)/2;
    return r+pad>=bounds[0]&&b+pad>=bounds[1]&&l-pad<=bounds[2]&&f-pad<=bounds[3];
  });
  const raw = new Map<string,Promise<number|undefined>>();
  const knots = new Map<string,Promise<number|undefined>>();
  const plans = new Map<Line, Map<number,Promise<number|undefined>>>();
  function at(x:number,z:number) {
    const key = x+','+z;
    if(!raw.has(key))raw.set(key,heightAt({x:x+.5,z:z+.5}).then(y=>y!==undefined&&Number.isFinite(y)&&y>-32000?y:undefined));
    return raw.get(key)!;
  }
  function knot(x:number,z:number){
    const key=x+','+z;
    if(!knots.has(key))knots.set(key,(async()=>{
      const samples=await Promise.all(SAMPLE_OFFSETS.flatMap((dx,g)=>SAMPLE_OFFSETS.map(async(dz,h)=>({
        y:await at(x+dx,z+dz),w:WEIGHTS[g]*WEIGHTS[h],
      }))));
      const valid=samples.filter((s):s is {y:number;w:number}=>s.y!==undefined).sort((a,b)=>a.y-b.y);
      if(valid.length<3)return undefined;
      const median=valid[valid.length>>1].y;
      const weighted=valid.reduce((sum,{y,w})=>sum+Math.max(median-2,Math.min(median+2,y))*w,0);
      return weighted/valid.reduce((sum,s)=>sum+s.w,0);
    })());
    return knots.get(key)!;
  }
  async function field(x:number,z:number){
    const gx=Math.floor(x/PROFILE_CELL)*PROFILE_CELL,gz=Math.floor(z/PROFILE_CELL)*PROFILE_CELL;
    const [a,b,c,d]=await Promise.all([knot(gx,gz),knot(gx+PROFILE_CELL,gz),knot(gx,gz+PROFILE_CELL),knot(gx+PROFILE_CELL,gz+PROFILE_CELL)]);
    if(a===undefined||b===undefined||c===undefined||d===undefined)return undefined;
    const fx=(x-gx)/PROFILE_CELL,fz=(z-gz)/PROFILE_CELL;
    return (a+(b-a)*fx)*(1-fz)+(c+(d-c)*fx)*fz;
  }
  const completed=new Map<Line,Map<number,number|undefined>>();
  for(const line of lines){
    const dx=line.b.x-line.a.x,dz=line.b.z-line.a.z,len=Math.hypot(dx,dz);
    if(!len)continue;
    const count=Math.ceil(len/ROAD_GRID),step=len/count;
    // Project the raster bounds onto the centerline: no sampling along the
    // distant ends of a documented long span just to load one 16×16 chunk.
    const ts=[bounds[0],bounds[2]].flatMap(x=>[bounds[1],bounds[3]].map(z=>((x-line.a.x)*dx+(z-line.a.z)*dz)/len));
    const start=Math.max(0,Math.min(count,Math.floor(Math.min(...ts)/step)));
    const end=Math.max(start,Math.min(count,Math.ceil(Math.max(...ts)/step)));
    const samples=new Map<number,Promise<number|undefined>>();
    for(let n=start;n<=end;n++){
      const t=n/count;samples.set(n,field(line.a.x+t*dx,line.a.z+t*dz));
    }
    plans.set(line,samples);
  }
  await Promise.all([...plans].map(async ([line,samples])=>{
    const resolved=new Map<number,number|undefined>();
    await Promise.all([...samples].map(async ([n,y])=>{resolved.set(n,await y);}));
    completed.set(line,resolved);
  }));
  return (line:Line,x:number,z:number)=>{
    const samples=completed.get(line);
    if(!samples)return undefined;
    const dx=line.b.x-line.a.x,dz=line.b.z-line.a.z,len=Math.hypot(dx,dz);
    const count=Math.ceil(len/ROAD_GRID);
    const n=Math.max(0,Math.min(count,((x-line.a.x)*dx+(z-line.a.z)*dz)/(len*len)*count));
    const a=samples.get(Math.floor(n)),b=samples.get(Math.ceil(n));
    return a===undefined||b===undefined?undefined:a+(b-a)*(n-Math.floor(n));
  };
}
