import { LAB_LIMITS, cellKey, gridCell, labError, type LabPosition } from './program';
import { count } from './runtime';

export const LAB_SHAPES = ['line','square','rectangle','triangle','polygon','circle','arc','cube','box','sphere','cylinder','cone',
  'pyramid','dome','spiral','stairs','road','bridge','wall','pillar'] as const;

export function labLine(start: LabPosition, end: LabPosition): LabPosition[] {
  const a=gridCell(start), b=gridCell(end);
  const steps=Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y),Math.abs(a.z-b.z));
  if(steps>=LAB_LIMITS.radius)labError('limit');
  const points=new Map<string,LabPosition>();
  for(let i=0;i<=steps;i++){
    const t=i/(steps||1);
    const point={x:Math.round(a.x+(b.x-a.x)*t),y:Math.round(a.y+(b.y-a.y)*t),z:Math.round(a.z+(b.z-a.z)*t)};
    points.set(cellKey(point),point);
  }
  return [...points.values()];
}

export function labBox(start: LabPosition, end: LabPosition) {
  const a=gridCell(start), b=gridCell(end);
  const nx=count(Math.abs(b.x-a.x)+1,1,LAB_LIMITS.radius);
  const ny=count(Math.abs(b.y-a.y)+1,1,LAB_LIMITS.radius);
  const nz=count(Math.abs(b.z-a.z)+1,1,LAB_LIMITS.radius);
  if(nx*ny*nz>LAB_LIMITS.buildCells)labError('limit');
  const origin={x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),z:Math.min(a.z,b.z)}, cells:LabPosition[]=[];
  for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)cells.push({x:origin.x+x,y:origin.y+y,z:origin.z+z});
  return cells;
}

/** Shapes are anchored at their lower corner. In the world Y always means height. */
export function labShape(kind: string, start: LabPosition, size: LabPosition, hollow: boolean, rotation = 0) {
  if(!LAB_SHAPES.some(value=>value===kind))labError('unsupported',kind);
  const origin=gridCell(start);
  const sx=count(size.x,1,24),sy=count(size.y,1,16),sz=count(size.z,1,24);
  if(kind==='line')return labLine(origin,{x:origin.x+sx-1,y:origin.y+sy-1,z:origin.z+sz-1});
  const width=kind==='square'||kind==='cube'?Math.min(sx,sz):kind==='pillar'?1:sx;
  const length=kind==='square'||kind==='cube'?width:kind==='pillar'||kind==='wall'?1:sz;
  const height=['circle','arc','triangle','polygon','rectangle','square','road','bridge'].includes(kind)?1:kind==='cube'?width:sy;
  if(width*length*height>2048)labError('limit');
  const points:LabPosition[]=[];
  const contains=(x:number,y:number,z:number) => {
    if(x<0||x>=width||y<0||y>=height||z<0||z>=length)return false;
    const u=(2*x+1-width)/width, v=(2*z+1-length)/length, h=(2*y+1-height)/height;
    const radius=u*u+v*v;
    switch(kind){
      case 'circle':
      case 'cylinder': return radius<=1;
      case 'arc': return radius<=1&&v<=0&&radius>=Math.max(0,1-4/Math.min(width,length));
      case 'cone': return radius<=(1-y/height)**2;
      case 'sphere': return radius+h*h<=1;
      case 'dome': return radius+(y/height)**2<=1;
      case 'pyramid': return Math.max(Math.abs(u),Math.abs(v))<=(1-y/height);
      case 'triangle': return Math.abs(u)<=(1-v)/2;
      case 'polygon': return Math.abs(u)<=.9&&Math.abs(v)+Math.abs(u)/2<=1;
      case 'stairs': return y<=(length>1?z*(height-1)/(length-1):0);
      case 'spiral': {
        const edge=Math.min(x,z,width-1-x,length-1-z);
        const along=z===0?x:x===width-1?width-1+z:z===length-1?2*width+length-3-x:2*(width+length-2)-z;
        return edge===0&&y<=Math.floor(along*height/Math.max(1,2*(width+length-2)));
      }
      default: return true;
    }
  };
  const flat=height===1;
  for(let y=0;y<height;y++)for(let z=0;z<length;z++)for(let x=0;x<width;x++){
    if(!contains(x,y,z))continue;
    if(hollow&&contains(x-1,y,z)&&contains(x+1,y,z)&&contains(x,y,z-1)&&contains(x,y,z+1)&&
      (flat||contains(x,y-1,z)&&contains(x,y+1,z)))continue;
    const [rx,rz]=[[x,z],[-z,x],[-x,-z],[z,-x]][rotation&3];
    points.push({x:origin.x+rx,y:origin.y+y,z:origin.z+rz});
  }
  if(!points.length||points.length>LAB_LIMITS.buildCells)labError('limit');
  return points;
}
