import {NEST_PROP,henFacilities} from './livestock';
import {cellXY,canStand,propFor,shapeOf,waterDepth,yardSide} from './plot';
import type {Garden} from './state';

export type YardHen={cell:number;frame:0|1|2|3;height:number};
const distance=(a:number,b:number)=>{
 const p=cellXY(a),q=cellXY(b);
 return Math.abs(p.x-q.x)+Math.abs(p.y-q.y);
};
function face(cell:number,nest:number):YardHen['frame']{
 const p=cellXY(cell),q=cellXY(nest),x=q.x-p.x,y=q.y-p.y;
 // Sheet corners: southeast, southwest, northwest, northeast.
 return Math.abs(x)>=Math.abs(y)?x>0?0:2:y>0?1:3;
}
// Pure decorative placements, not livestock simulation. Preserve the owned
// flock count if the facilities are removed; hide the map actors until the
// player replaces them. A crowded yard can still show all birds in its panel.
export function yardHens(home:Garden,blocked:readonly number[]=[]):YardHen[]{
 const count=home.hens?.count??0,{capacity}=henFacilities(home);
 if(!Number.isInteger(count)||count<=0||count>2||!capacity||!home.plot)return [];
 const side=yardSide(home.plot);
 const nests=home.plot.flatMap((stack,i)=>propFor(stack.at(-1)??-1)?.id===NEST_PROP?[i]:[]);
 const candidates=Array.from({length:side**2},(_,i)=>i).filter(i=>
  !blocked.includes(i)&&!waterDepth(home.water,i)&&canStand(home.plot,i,home.water)&&
  // Wet ground, stairs, raised platforms and furniture are not hen perches.
  home.plot![i].every(piece=>shapeOf(piece)===0)
 );
 const selected:YardHen[]=[];
 for(let n=0;n<count;n++){
  const nest=nests[n%nests.length];
  candidates.sort((a,b)=>distance(a,nest)-distance(b,nest)||a-b);
  const cell=candidates.shift();
  if(cell===undefined)break;
  selected.push({cell,frame:face(cell,nest),height:home.plot[cell].length*5});
 }
 return selected;
}
