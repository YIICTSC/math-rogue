type Coord=readonly [number,number];
type BeamFailure='escape'|'hazard'|'loop'|'missing';
export type MirrorAction={kind:'toggle';index:number}|{kind:'emit'};
export type BeamCheck={lines:Coord[][];hits:Coord[];errors:BeamFailure[];passed:boolean};
export const MIRROR_W=5,MIRROR_H=4;
export const mirrorKey=([x,y]:Coord)=>x+','+y;
export function labMirrorCourse(tier:number,seed:number){
  const difficulty=tier<=1?0:tier===2?1:2, flip=Boolean(seed&16);
  const view=([x,y]:Coord):Coord=>[x,flip?MIRROR_H-1-y:y];
  const mirrorCells:Coord[]=[[1,2],[1,0]], sensorCells:Coord[]=difficulty===0?[[4,0]]:[[4,3]], hazardCells:Coord[]=[];
  if(difficulty>=1){mirrorCells.push([3,0],[3,3]);hazardCells.push([1,3]);}
  if(difficulty===1)hazardCells.push([2,2]);
  if(difficulty===2){mirrorCells.push([2,2]);sensorCells.push([4,2]);}
  const mirrors=mirrorCells.map(view), sensors=sensorCells.map(view), hazards=hazardCells.map(view);
  const emitter=view([0,2]), splitter=difficulty===2?view([2,0]):null;
  const mask=(1<<mirrors.length)-1;
  const solution=(difficulty===0?0:difficulty===1?0b01100:0b11100)^(flip?mask:0);
  let initial=((Math.imul(seed^0x9e37,2654435761)>>>13)&mask);
  if(initial===solution)initial^=1;
  return {difficulty,emitter,splitter,branchY:flip?-1:1,mirrors,sensors,hazards,initial,solution};
}
export type MirrorCourse=ReturnType<typeof labMirrorCourse>;

export function evaluateBeam(c:MirrorCourse,orientations:number):BeamCheck {
  const lines:Coord[][]=[],hits:Coord[]=[],errors:BeamFailure[]=[];
  const mirrors=new Map(c.mirrors.map((p,i)=>[mirrorKey(p),i]));
  const sensors=new Set(c.sensors.map(mirrorKey)),hazards=new Set(c.hazards.map(mirrorKey));
  const queues=[{from:c.emitter,dx:1,dy:0,seen:new Set<string>()}];
  let branch=false;
  for(let qi=0;qi<queues.length;qi++){
    let {from,dx,dy,seen}=queues[qi];
    const line=[from];lines.push(line);
    for(let n=0;n<=MIRROR_W*MIRROR_H*4;n++){
      const to:Coord=[from[0]+dx,from[1]+dy], [x,y]=to;
      line.push(to);
      if(x<0||x>=MIRROR_W||y<0||y>=MIRROR_H){errors.push('escape');break;}
      const key=mirrorKey(to), oriented=key+':'+dx+','+dy;
      if(seen.has(oriented)){errors.push('loop');break;}
      seen.add(oriented);
      if(hazards.has(key)){errors.push('hazard');break;}
      if(sensors.has(key)){if(!hits.some(p=>mirrorKey(p)===key))hits.push(to);break;}
      if(c.splitter&&key===mirrorKey(c.splitter)&&!branch){
        branch=true;queues.push({from:to,dx:0,dy:c.branchY,seen:new Set(seen)});
      }
      const mirror=mirrors.get(key);
      if(mirror!==undefined)[dx,dy]=(orientations&(1<<mirror))?[dy,dx]:[-dy,-dx];
      from=to;
    }
  }
  if(hits.length!==sensors.size)errors.push('missing');
  return {lines,hits,errors,passed:errors.length===0};
}
