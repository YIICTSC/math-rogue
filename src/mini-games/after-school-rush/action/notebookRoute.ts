export type EdgeShape = 0|1|2;
export type Segment = { id: number; from: EdgeShape; to: EdgeShape; low: boolean };
export const edgeGlyph = ['●','▲','■'] as const;
export const ROUTE_START=51;
export type DropNote = 0|1|2|3|4|5;
export function notebookRoute(tier:number,seed:number) {
  const difficulty=tier<=1?0:tier===2?1:2;
  const e=(x:number)=>((x+(seed>>>4)%3)%3) as EdgeShape;
  const piece=(id:number,a:number,b:number,low=false)=>({id,from:e(a),to:e(b),low});
  const pieces=difficulty===0?[piece(0,0,1),piece(1,1,2)] :
    [piece(0,0,1),piece(1,1,0,true),piece(2,0,2),difficulty===1?piece(3,1,2):piece(3,1,0)];
  const rack=[...pieces];
  let random=(seed>>>0)^0x28a173;
  for(let i=rack.length-1;i>0;i--){
    random=(Math.imul(random,1664525)+1013904223)>>>0;
    const j=random%(i+1);[rack[i],rack[j]]=[rack[j],rack[i]];
  }
  return {difficulty,pieces,rack,count:difficulty===0?2:3,start:e(0),finish:e(2)};
}
export type NotebookRoute = ReturnType<typeof notebookRoute>;
export function routeCompletion(route:NotebookRoute, placed:readonly number[], candidate:number, slot:number):DropNote {
  if(!Number.isInteger(slot)||slot<0||slot>=route.count)return 1;
  if(slot!==placed.length)return 2;
  const part=route.pieces.find(p=>p.id===candidate);
  if(!part||placed.includes(candidate))return 1;
  const previous=route.pieces.find(p=>p.id===placed.at(-1));
  if(part.from!==(previous?.to??route.start))return 3;
  if(route.difficulty===2&&slot===1&&!part.low)return 4;
  const open=route.pieces.filter(p=>!placed.includes(p.id)&&p.id!==candidate);
  const finishable=(connect:EdgeShape,index:number,rack:readonly Segment[]):boolean=>index===route.count ? connect===route.finish
    : rack.some(p=>p.from===connect && (route.difficulty!==2||index!==1||p.low)
        && finishable(p.to,index+1,rack.filter(other=>other.id!==p.id)));
  return finishable(part.to,slot+1,open)?0:5;
}
